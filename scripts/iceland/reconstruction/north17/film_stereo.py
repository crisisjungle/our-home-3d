"""Two-scale epipolar stereo in metre coordinates. No relief enters disparity selection."""

import gc
import itertools
import json
from functools import lru_cache
from time import perf_counter

import cv2
from common import OUT, Ground, Image, cams, np, preview
from depth import centre
from images import build
from scipy.spatial import cKDTree

cv2.setNumThreads(2)


@lru_cache(maxsize=3)
def photo(n):
    name = n[1:]
    q = np.array(Image.open(preview(name)).convert("L"))
    shot = cams[name]
    Q = np.asarray(shot["quicklook_projection"])
    mask = cv2.erode(np.uint8((q > 1) & (q < 254)) * 255, np.ones((15, 15), "uint8"))
    a = np.asarray(Image.open(build(name)))
    P = np.asarray(shot.get("crop_projection", shot["native_projection"]))
    return q, mask, Q, a, P


def remap(im, uv):
    return cv2.remap(
        im, np.ascontiguousarray(uv, np.float32) - 0.5, None, cv2.INTER_LINEAR
    )


def unit(x):
    return x / np.linalg.norm(x)


def geometry(i, j, pitch, region):
    l, r = (np.asarray(cams[k[1:]]["native_projection"]) for k in (i, j))
    a, b = centre(l), centre(r)
    X = unit(b - a)
    Y = unit(np.cross([0.0, 0.0, -1.0], X))
    Z = np.cross(X, Y)
    R = np.array([X, Y, Z])
    F = float(round(((a[2] + b[2]) * 0.5 - 350) / pitch))
    baseline = np.linalg.norm(a - b)
    pts = np.array(list(itertools.product(region[:2], region[2:4], region[4:6])))
    loc1 = (pts - a) @ R.T
    loc2 = (pts - b) @ R.T
    q = F * loc1[:, :2] / loc1[:, 2:]
    w = F * loc2[:, :2] / loc2[:, 2:]
    assert np.max(abs(q[:, 1] - w[:, 1])) < 1e-5
    x0, y0 = np.floor(q.min(0) - 48).astype(int)
    x1 = int(np.floor(w[:, 0].min() - 48))
    width = int(np.ceil(max(q[:, 0].max() - x0 + 48, w[:, 0].max() - x1 + 48)))
    height = int(np.ceil(q[:, 1].max() - y0 + 48))
    d = q[:, 0] - w[:, 0] - x0 + x1
    d0 = int(np.floor(min(d) - 6))
    ndisp = int(np.ceil((max(d) - d0 + 6) / 16)) * 16
    # Semi-global stereo drops a region along each edge. Reserve that area in both images.
    pad = ndisp + max(0, abs(d0) - ndisp) + 20
    return (
        a,
        b,
        F,
        baseline,
        R,
        x0 - pad,
        x1 - pad,
        y0,
        width + 2 * pad,
        height,
        d0,
        ndisp,
    )


def rect(k, R, F, l, t, w, h):
    _, mask, Q, img, P = photo(k)
    frame = np.zeros((h, w), "uint8")
    ok = np.zeros_like(frame)
    for off in range(0, h, 144):
        lim = min(off + 144, h)
        x, y = np.meshgrid(
            (np.arange(w) + l + 0.5) / F, (np.arange(off, lim) + t + 0.5) / F
        )
        U = np.stack((x, y, np.ones_like(x)), axis=-1) @ R

        def coords(P, U=U):
            uv = U @ P[:, :3].T
            return uv[:, :, :2] / uv[:, :, 2:]

        frame[off:lim] = remap(img, coords(P))
        ok[off:lim] = remap(mask, coords(Q))
    ok = cv2.erode(
        np.uint8((ok > 245) & (frame > 5) & (frame < 252)), np.ones((21, 21), "uint8")
    )
    return frame, ok


def hp(img):
    a = img.astype("f")
    a -= cv2.GaussianBlur(a, (0, 0), 4.2)
    return np.uint8(
        np.clip(
            128.0 + 41.0 * a / np.sqrt(14.0 + cv2.GaussianBlur(a * a, (0, 0), 5)),
            0,
            255,
        )
    )


def disparity(a, b, start, n, block):
    algo = cv2.StereoSGBM_create(
        minDisparity=start,
        numDisparities=n,
        blockSize=block,
        P1=8 * block**2,
        P2=62 * block**2,
        disp12MaxDiff=1,
        preFilterCap=55,
        uniquenessRatio=11,
        speckleWindowSize=32,
        speckleRange=2,
        mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY,
    )
    return algo.compute(a, b).astype("f") / 16.0


def sim(a, b):
    def box(t):
        return cv2.boxFilter(t, -1, (15, 15))

    l, r = a.astype("f"), b.astype("f")
    x, y = box(l), box(r)
    return (box(l * r) - x * y) / np.sqrt(
        np.maximum((box(l * l) - x * x) * (box(r * r) - y * y), 1)
    )


def solve(i, j, pitch, region):
    start = perf_counter()
    a, _b, F, B, R, x0, x1, y0, w, h, d0, num = geometry(i, j, pitch, region)
    print(i, pitch, "f", F, "frame", w, h, "disparities", d0, num, flush=True)
    assert w * h < 8200000 and num < 1200
    im, mask = rect(i, R, F, x0, y0, w, h)
    right, valid = rect(j, R, F, x1, y0, w, h)
    l, r = hp(im), hp(right)
    d = disparity(l, r, d0, num, 5)
    rev = disparity(r, l, 1 - d0 - num, num, 5)
    y, x = np.indices((h, w), dtype="f")
    xx = x - d

    def warp(arr):
        return cv2.remap(arr, xx, y, cv2.INTER_LINEAR)

    drift = np.abs(d + warp(rev))
    s1 = sim(l, warp(r))
    s2 = sim(im, warp(right))
    test = (
        (d > d0 + 2)
        & (d < d0 + num - 3)
        & (mask > 0)
        & (warp(valid) > 0)
        & (drift < 0.88)
        & (s1 > 0.40)
        & (s2 > 0.61)
    )
    u, v = x[test], y[test]
    world = (
        a
        + np.stack([(u + x0 + 0.5) / F, (v + y0 + 0.5) / F, np.ones_like(u)], axis=1)
        @ R
        * (B * F / (d[test] + x0 - x1))[:, None]
    )
    E, N, Z = world.T
    h0 = (
        (E >= region[0])
        & (E < region[1])
        & (N >= region[2])
        & (N < region[3])
        & (Z >= region[4])
        & (Z < region[5])
    )
    points = np.c_[world, s1[test], s2[test], drift[test], im[test], warp(right)[test]][
        h0
    ]
    print(
        i, "input candidates", len(points), "elapsed", round(perf_counter() - start, 2)
    )
    return points, {
        "pitch": pitch,
        "frame": [w, h],
        "focal": F,
        "start_disparity": d0,
        "range_px": num,
        "bias": int(x0 - x1),
        "accepted": len(points),
    }


REG = {
    "myrar": (-1060, -470, 160, 825, -10, 155),
    "whole": (-350, 880, -180, 2260, -15, 510),
    "ridge": (40, 490, 1210, 2090, 135, 510),
    "west": (-280, 274, 930, 2100, 10, 490),
    "falls": (-320, 300, -140, 360, -10, 128),
    "farm": (-360, 770, 140, 820, -10, 145),
    "top": (-310, 820, 1480, 2280, 5, 502),
    "north": (-330, 700, 1650, 2240, 10, 470),
}


def run(a, b, name):
    dest = OUT / "stereo"
    dest.mkdir(exist_ok=True)
    key = f"{a}-{b}-{name}"
    R = REG[name]

    pitch1, pitch2, distmax, rad = (0.71, 1.02, 1.6, 3.6)
    L, lf = solve(a, b, pitch1, R)
    gc.collect()
    C, cf = solve(a, b, pitch2, R)
    gc.collect()
    dist = cKDTree(C[:, :3]).query(L[:, :3], distance_upper_bound=distmax)[0]
    keep = (dist < distmax) & (L[:, 4] > 0.665) & (L[:, 3] > 0.46) & (L[:, 5] < 0.72)
    L = np.c_[L[keep], dist[keep]]
    print("dual support", len(L), flush=True)
    nbr = cKDTree(L[:, :3]).query_ball_point(L[:, :3], r=rad, return_length=True)
    T = L[nbr >= 8]
    G = Ground()
    e, n, z = T[:, :3].T
    dz = z - G.height(e, n)
    report = {
        "first": a,
        "second": b,
        "box": R,
        "images": "raw TIFF scan or crop",
        "fine": lf,
        "coarse": cf,
        "match_dist": distmax,
        "quick_support_count": len(L),
        "accepted": len(T),
        "region": {},
    }
    for cat, (x0, x1, y0, y1, z0, z1) in REG.items():
        h = (e >= x0) & (e < x1) & (n >= y0) & (n < y1) & (z > z0) & (z < z1)
        d = {"n": int(h.sum())}
        if h.any():
            for title, v in [
                ("dh_ground", dz),
                ("z", z),
                ("reverse", T[:, 5]),
                ("ncc", T[:, 4]),
                ("scale_diff_m", T[:, 8]),
            ]:
                d[title] = np.percentile(v[h], [10.0, 50.0, 90.0]).round(3).tolist()
            d["ground_abs"] = np.percentile(abs(dz[h]), [50, 90]).round(3).tolist()
        report["region"][cat] = d
        if cat == name:
            print(key, d, flush=True)
    (dest / (key + ".json")).write_text(json.dumps(report, indent=1))
    np.savez_compressed(
        dest / (key + ".npz"),
        xyz=T[:, :3].astype("f"),
        ncc_raw=T[:, 4].astype("f"),
        ncc_highpass=T[:, 3].astype("f"),
        reverse_px=T[:, 5].astype("f"),
        scale_checked_m=T[:, 8].astype("f"),
        gray=T[:, 6:8].astype("uint8"),
        dz_m=dz.astype("f"),
    )
    return report


def measure(full=False):
    for pair in [
        ("h7654", "h7655"),
        ("h7655", "h7656"),
        ("h7717", "h7726"),
        ("h7726", "h7725"),
        ("h7717", "h7725"),
    ]:
        zones = ["north", "west", "ridge"]
        if full and pair[0] in ("h7654", "h7655", "h7717") and pair[1] != "h7726":
            zones += ["farm", "falls"]
            if pair[0] != "h7655":
                zones += ["myrar"]
        # Widest 1975 pair does not have valid ridge support.
        if pair == ("h7717", "h7725"):
            zones.remove("ridge")
        for label in zones:
            run(*pair, label)
    photo.cache_clear()
