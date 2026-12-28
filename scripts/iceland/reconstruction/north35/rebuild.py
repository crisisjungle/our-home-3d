"""Rebuild a constrained north-crest correction and its measured material.
Sources live in the external Kirkjufell survey cache, not the checkout.
Heights use the same east, north, up convention as reconstruction/geo.py.
"""

import argparse, base64, hashlib, json, os, sys, zlib
from pathlib import Path
from functools import lru_cache
from itertools import combinations

sys.dont_write_bytecode = True
p = argparse.ArgumentParser(description=__doc__)
p.add_argument("--repo", type=Path, default=Path.cwd())
p.add_argument("--cache", type=Path, required=True)
p.add_argument("--out", type=Path, required=True)
p.add_argument("mode", choices=["check", "geometry", "surface", "stereo", "all"])
args = p.parse_args()
R = args.repo.resolve()
K = args.cache.resolve()
OUT = args.out.resolve()
if OUT == K or OUT.is_relative_to(R):
    p.error("Set --out to a scratch directory outside the source tree.")
B = R / "scripts/iceland/reconstruction"
if not (B / "geo.py").is_file():
    p.error("Use --repo to point to home.")
OUT.mkdir(parents=True, exist_ok=True)
os.environ.update(
    OPENBLAS_NUM_THREADS="2",
    OMP_NUM_THREADS="2",
    VECLIB_MAXIMUM_THREADS="2",
    DEPTH_SO=str(OUT / "depth.so"),
)
sys.path.insert(0, str(B))
import cv2
import numpy as np
import scipy.ndimage as ndi
from scipy.ndimage import gaussian_filter, median_filter
from scipy.special import expit
from scipy.optimize import least_squares
import rasterio as rio
import depth as engine
from depth import depth, visibility, frontal
from geo import Ground

cv2.setNumThreads(2)
config = Path(__file__).resolve().parent
H = R / "web/iceland"
os.chdir(OUT)


def read(p):
    return json.loads(Path(p).read_bytes())


def write(p, o):
    Path(p).write_text(json.dumps(o, ensure_ascii=False, indent=1) + "\n")


def save(p, a, quality=95):
    assert cv2.imwrite(str(p), np.uint8(np.clip(a, 0, 255)), [1, quality])


def gray(a):
    return np.float32(a) @ np.float32([0.072, 0.715, 0.213])


def label(q, x, y, text, color=(25, 223, 251), font=0.57):
    cv2.putText(q, str(text), (int(x), int(y)), 0, font, (0, 0, 0), 3, cv2.LINE_AA)
    cv2.putText(q, str(text), (int(x), int(y)), 0, font, color, 1, cv2.LINE_AA)


src = read(config / "sources.json")
ids = [78, 93, 94, 166, 168, 170, 172, 65]
crop = {
    78: 49.0,
    93: 36.0,
    94: 54.0,
    65: 34.0,
    166: 23.0,
    168: 23.0,
    170: 20.0,
    172: 20.0,
}


@lru_cache
def path(series, id):
    meta = src[series][str(id)]
    f = K / meta["file"]
    with f.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != meta["sha256"]:
            raise ValueError(f"Source checksum changed: {f}")
    return f


@lru_cache
def ground():
    base = Ground()
    base.details([d for d in read(H / "detail.json") if d.get("kind") != "north-tooth"])
    a = base.layers[7]
    assert a[:3] == (0.5, 108, 1960)
    return base, a


def field(e, n):
    return ndi.map_coordinates(
        ground()[1][5],
        [(1960.0 - n) * 2, (e - 108.0) * 2],
        order=1,
        cval=100.0,
        output=float,
    )


def grid():
    return np.float32(ground()[0].points(126, 446, 1200, 1958, 0.5)[::-1]).copy()


def camera(id):
    P = np.array(src["photos"][str(id)]["P"])
    im = cv2.imread(str(path("photos", id)))
    c = -np.linalg.solve(P[:, :3], P[:, 3])
    return im, P, c


def proj(M, v):
    q = np.array(v) @ M[:, :3].T + M[:, 3]
    return q[..., :2] / q[..., 2:]


def projection(k):
    return np.array(src["aerial"][str(k)]["P"])


def storage(k):
    return path("aerial", k)


seasons = {
    1957: ([5631, 5632], 8.0),
    1959: ([3638, 3639], 8.5),
    1978: ([2991, 2992], 12.5),
    1991: ([7654, 7655, 7656], 5.0),
}


def calc(P, roi, g, scale=4):
    l, t, r, b = roi
    sx = scale
    R = np.diag([float(sx), float(sx), 1.0])
    R[:2, 2] = [-l * float(sx), -t * float(sx)]
    M = R @ P
    d = depth(g, M, (r - l) * sx, (b - t) * sx)
    idx = (d < 1.0e5).argmax(0)
    x = np.arange(d.shape[1])
    z = d[idx, x]
    uvz = np.column_stack([(x + 0.5) * z, (idx + 0.5) * z, z])
    xyz = (uvz - M[:, 3]) @ np.linalg.inv(M[:, :3]).T
    y = idx / sx + t
    y[z > 1.0e5] = np.nan
    return (x + 0.5) / sx + l, y, xyz


def directions(x, params):
    x0, H, fx, ys, yc, fy, t = params
    angle = (x - x0) / fx
    base = H + ys * np.sin(angle) + yc * np.cos(angle) + t * angle
    return angle, base, fy


def skyline(eye, params, xx, detail=False, c=0.0, return_points=False):
    ang, base, fy = directions(xx, params)
    d = (
        np.r_[
            np.arange(1.0, 38.0, 0.16),
            np.arange(38.0, 100.0, 0.32),
            np.arange(100.0, 413.0, 0.55),
        ]
        if detail
        else np.r_[
            np.arange(1.0, 29.0, 0.6),
            np.arange(29.0, 80.0, 1.1),
            np.arange(80.0, 398.0, 1.5),
        ]
    )
    e = eye[0] + np.sin(ang[:, None]) * d
    n = eye[1] + np.cos(ang[:, None]) * d
    h = field(e, n)
    z = (h - eye[2]) / d
    ix = z.argmax(1)
    p = np.arange(len(ix))
    y = base - fy * z[p, ix]
    if return_points:
        return y, np.column_stack([e[p, ix], n[p, ix], h[p, ix], d[ix]])
    return y


def sea_check(dz):
    id = 78
    x, v, obs, good, d = edge(id)
    A = np.array(src["photos"][str(id)]["mapP"])
    l = d["frame"][0]
    focus = (abs(x - l - 250) < crop[id]) & good
    guard = (abs(x - l - 250) < 160) & (abs(x - l - 250) > 60) & good
    g = grid()
    row = round((g[0, 0, 1] - N.max()) * 2)
    col = round((E.min() - g[0, 0, 0]) * 2)
    result = {}
    for name in ("before", "after"):
        if name == "after":
            g[row : row + N.shape[0], col : col + N.shape[1], 2] += np.float32(dz)
        xa, ya, _ = calc(A, d["frame"], g, 4)
        q = np.interp(x, xa, ya)
        result[name] = dict(
            focus=round(float(np.mean(abs(q[focus] - obs[focus]))), 4),
            guard=round(float(np.mean(abs(q[guard] - obs[guard]))), 4),
        )
    return result


def pano_check(dz):
    meta = src["pano"]
    f = K / meta["file"]
    if hashlib.sha256(f.read_bytes()).hexdigest() != meta["sha256"]:
        raise ValueError(f"Panorama changed: {f}")
    x, t = np.array(meta["samples"]).T
    row, col = round((1960.0 - N.max()) * 2), round((E.min() - 108.0) * 2)
    segment = ground()[1][5][row : row + N.shape[0], col : col + N.shape[1]]
    old = segment.copy()
    result = {}
    for name in ("all", "physical", "withheld"):
        eye, fit = meta[name]["eye"], meta[name]["fit"]
        y0 = skyline(eye, fit, x, True)
        try:
            segment[:] = old + dz
            y1 = skyline(eye, fit, x, True)
        finally:
            segment[:] = old
        result[name] = dict(
            before=(y0 - t).round(2).tolist(),
            after=(y1 - t).round(2).tolist(),
            mae=np.round([np.abs(y - t).mean() for y in (y0, y1)], 3).tolist(),
        )
    return result


def check_pgc(dz):
    with rio.open(K / src["pgc"]["file"]) as ds:
        t = ds.read(1, window=((190, 261), (612, 687)))
    y, x = np.nonzero(t > 0.0)
    if not y.size:
        raise ValueError("No covered PGC terrain in the validation window")
    from scipy.spatial import cKDTree

    tree = cKDTree(np.c_[-1040 + (612 + x) * 2.0, 2290 - (190 + y) * 2.0])
    dist = float(tree.query(np.stack([E, N], 2)[dz != 0])[0].min())
    if dist < 17.0:
        raise ValueError(f"Protected PGC sample too close: {dist}")
    return round(dist, 3)


@lru_cache
def frame_data(id):
    P = np.array(src["photos"][str(id)]["P"])
    l, t, r, b = src["photos"][str(id)]["frame"]
    image = cv2.imread(str(path("photos", id)))[t:b, l:r].copy()
    x, y, xyz = calc(P, (l, t, r, b), grid(), 4)
    xx = np.arange(r - l) + 0.5 + l
    v = np.interp(xx, x, y)
    samples = np.zeros((r - l, 7))
    samples[:, :2] = np.column_stack([xx, v])
    samples[:, 4:] = xyz[np.int32(np.floor((xx - l) * 4))]
    return dict(image=image, frame=[l, t, r, b], samples=samples, P=P)


@lru_cache
def edge(id):
    d = frame_data(id)
    clip = d["image"]
    l, t, r, b = d["frame"]
    s = d["samples"]
    xx, v = s[:, :2].T
    raw = gray(clip)
    img = ndi.gaussian_filter(raw, [1.12, 0.67])
    edge = img[3:] - img[:-3]
    use = (v > t + 52) & (v < b - 52)
    y0 = np.rint(np.where(use, v, t + 120) - t - 2.0)
    band = np.int32(y0[None]) + np.arange(-48, 49)[:, None]
    rr = np.arange(clip.shape[1])
    vals = edge[band, rr[None]]
    # Use gradient and dark rock versus sky. Some backlit rocks have bright glints.
    loc = (vals + 0.0025 * np.arange(-48, 49)[:, None] ** 2).argmin(0)
    nd = loc.clip(1, len(vals) - 2)
    v0, h0, k0 = [vals[nd + delta, rr] for delta in (-1, 0, 1)]
    aa = np.clip((v0 - k0) / np.maximum(0.01, 2.0 * (v0 + k0 - h0 * 2)), -0.5, 0.5)
    obs = y0 + loc - 48 + aa + t + 2.0
    smooth = median_filter(obs, size=5)
    valid = (
        (loc > 0)
        & (loc < len(vals) - 1)
        & (h0 < -7.0)
        & use
        & (np.abs(smooth - obs) < 2.0)
    )
    # Ignore narrow ridge-color false positives below the actual skyline.
    err = obs - medium(obs, 11)
    valid &= abs(err) < 4.8
    return xx, v, obs, valid, d


def medium(z, k):
    return median_filter(z, k)


@lru_cache
def align(id, extent=162.0, guard=57.0):
    xx, v, obs, valid, d = edge(id)
    l, t, r, b = d["frame"]
    X = xx - l - 250.0
    use = (abs(X) > guard) & (abs(X) < extent) & valid
    use &= np.isfinite(v) & (d["samples"][:, 6] > 306)
    x = xx[use]
    o = obs[use]

    def pred(p):
        dx, dy = p
        return np.interp(x - dx, xx, np.nan_to_num(v, nan=t + 210.0)) + dy - o

    scale = np.linalg.norm(d["P"][1, :3]) / (
        (d["P"][2, :3] @ [255, 1836, 450]) + d["P"][2, 3]
    )

    def res(p):
        return np.r_[pred(p) / max(0.72, scale), p / [scale * 2.0, scale * 1.5]]

    v0 = least_squares(res, [0.0, 0.0], loss="soft_l1", x_scale="jac", max_nfev=44)
    return v0.x, abs(pred([0.0, 0.0])), abs(pred(v0.x))


def grid_tooth():
    e, n = np.meshgrid(np.arange(235, 280.1, 0.5), np.arange(1856.0, 1811.9, -0.5))
    v = field(e, n)
    return e, n, v


def step(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def patch(dz, unit=0.05, folder=None):
    h = np.int8(np.clip(np.rint(dz / unit), -127, 127))
    p = dict(
        kind="north-tooth",
        parent=7,
        e=int(E[0, 0]),
        n=int(N[0, 0]),
        nx=int(E.shape[1]),
        ny=int(E.shape[0]),
        pitch=0.5,
        unit=unit,
        offsets=base64.b64encode(zlib.compress(h.tobytes(), 9)).decode(),
    )
    if folder is not None:
        Path(folder).mkdir(exist_ok=True)
        write(Path(folder) / "detail.json", p)
    return np.float64(h) * unit, p


def gaussian(x, s):
    return np.exp(-0.5 * (x / s) ** 2)


E, N, Z = grid_tooth()
# No accepted 2 m PGC consensus cell lies inside the fitted support.
valid = (
    step((E - 235.0) / 4.0)
    * step((280.0 - E) / 4.0)
    * step((N - 1812.0) / 4.0)
    * step((1856.0 - N) / 4.0)
)


def bound(id, raw=1.0, reg=0.0):
    x, v, obs, ok, d = edge(id)
    xshift, yshift = align(id)[0]
    P = d["P"]
    p = np.stack([E, N, Z], 2)
    q = p @ P[:, :3].T + P[:, 3]
    u, w = (q[:, :, :2] / q[:, :, 2:]).transpose(2, 0, 1)
    dz = (P[1, 2] - w * P[2, 2]) / q[:, :, 2]
    sky = np.interp(u, x, v)
    delta = np.interp(u + xshift, x, obs) - yshift
    raw0 = np.where(np.isfinite(sky), sky - w, -1.0e5)
    cam0 = np.where(np.isfinite(delta), delta - w, -1.0e5)
    return np.maximum(0.0, (raw * raw0 + reg * cam0) / dz)


def shaped(p):
    top, ct, nt, wt, ht, boost, ctoe, ntoe, wtoe, htoe, dx, crest, left = p
    # Raise locally measured crown and lip. Retain the upper cap as a broad planar cut.
    tip = top * gaussian(E - ct, wt) * gaussian(N - nt, ht)
    toe = (
        boost
        * expit((E - ctoe) / wtoe)
        * expit((262.74 - E) / dx)
        * gaussian(N - ntoe, htoe)
    )
    a = np.maximum(0.0, Z + tip + toe - crest)
    ret = tip + toe - a
    flank = left * gaussian(E - 273.0, 5.3) * gaussian(N - 1826.0, 4.1)
    return valid * (ret - flank)


def build(p, allow=0.6, clip=18.5, skid=1.0, ntoe=0.0):
    a = bound(65)
    b = bound(78, 1.0 - allow, allow)
    x, v, obs, ok, d = edge(78)
    P = d["P"]
    q = np.stack([E, N, Z], 2) @ P[:, :3].T + P[:, 3]
    u, w = (q[:, :, :2] / q[:, :, 2:]).transpose(2, 0, 1)
    dz = (P[1, 2] - w * P[2, 2]) / q[:, :, 2]
    c = np.maximum(0.0, (np.interp(u, x, obs) - clip - w) / dz)
    top = np.minimum(a, np.minimum(b, c))
    src = shaped(p)
    # Cull low confidence contributions far from the observed break.
    mask = step((N - 1826.0) / 4.0) * step((1850.0 - N) / 4.0) * step((E - 248.0) / 3.0)
    flank = skid * gaussian(E - 272.25, 5.85) * gaussian(N - 1828.0, 4.8)
    src = (src * mask - flank) * valid
    y = np.minimum(top, src)
    return np.minimum(gaussian_filter(y, 1.0, mode="constant"), top) * valid


def lip(z, scale, center, limit, amp):
    lip = (
        gaussian(N - center, 1.85) * step((E - 254.0) / 5.0) * step((263.25 - E) / 1.05)
    )
    cut = (
        step((E - 262.35) / 0.94)
        * step((266.75 - E) / 2.46)
        * step((N - 1836.0) / 2.96)
        * step((1848.0 - N) / 4.0)
    )
    extra = np.minimum(scale * lip, np.maximum(0.0, bound(78) + limit - z))
    return z + extra - np.maximum(z, 0.0) * amp * cut


def crest(s0, e0, n0, r, s, amplitude, zlimit=0.0):
    # Keep the shoulder plane tangent to the western guard direction.
    radius = np.hypot((E - e0) / r, (N - n0) / s)
    amp = amplitude * step((1.55 - radius) / 1.45)
    cap = bound(65) + zlimit
    u = s0 + np.minimum(amp, np.maximum(0.0, cap - s0))
    return u


@lru_cache
def tooth():
    # Broad break from the stereo comparison, then the short edge and
    # crest apparent in the northern photographs. Retain the quantized
    # intermediate surfaces used in the calibration comparisons.
    p = [
        3.6,
        254.0,
        1836.4,
        2.45,
        2.65,
        6.2,
        255.0,
        1839.5,
        1.15,
        3.7,
        0.50,
        451.2,
        0.0,
    ]
    a, _ = patch(build(p, 0.42, 14.5, 1.2))
    b, _ = patch(lip(a, 2.0, 1842.0, 0.35, 1.0))
    c, h = patch(crest(b, 253.4, 1836.7, 1.6, 1.8, 1.53))
    return c, h


def render(dz, plot=None):
    g = grid()
    a = round((g[0, 0, 1] - N.max()) * 2)
    b = round((E.min() - g[0, 0, 0]) * 2)
    g[a : a + N.shape[0], b : b + N.shape[1], 2] += np.float32(dz)
    result = []
    board = []
    for id in ids:
        u, v, obs, valid0, d = edge(id)
        l, t, r, b = d["frame"]
        roi = d["frame"]
        P = d["P"]
        x1, y1, xyz = calc(P, roi, g, 4)
        delta = np.interp(u, x1, y1) - v
        mask = valid0 & (abs(u - l - 250.0) < crop[id])
        shift = align(id)[0]
        optimized = np.interp(u - shift[0], u, v) + shift[1]
        bound = np.interp(u - shift[0], u, v + delta) + shift[1]
        obj = {}
        metrics = []
        for name, before, after in [("raw", v, v + delta), ("reg", optimized, bound)]:
            use = mask & np.isfinite(after) & np.isfinite(before)
            res = np.abs(np.column_stack([before[use], after[use]]) - obs[use, None])
            obj[name] = {
                "points": int(use.sum()),
                "mae": res.mean(0).round(4).tolist(),
                "rmse": np.sqrt((res**2).mean(0)).round(4).tolist(),
                "max": res.max(0).round(3).tolist(),
                "p90": np.percentile(res, 90, axis=0).round(3).tolist(),
            }
            metrics += obj[name]["mae"]
        obj["id"] = id
        obj["shift"] = shift.round(3).tolist()
        result.append(obj)
        if plot:
            print(
                id,
                "mae",
                np.round(metrics, 2).tolist(),
                "max",
                obj["raw"]["max"],
                "reg",
                obj["reg"]["max"],
            )
            panels = []
            for before, after in [(v, v + delta), (optimized, bound)]:
                im = cv2.resize(d["image"], None, fx=4, fy=4)
                for j, x0 in enumerate(u):
                    if x0 - l < 122.0 or x0 - l > 378.0:
                        continue
                    xx = int((x0 - l) * 4.0)
                    for zz, color in [
                        (before, [56, 44, 232]),
                        (after, [11, 215, 255]),
                        (obs, [70, 239, 111]),
                    ]:
                        if not np.isfinite(zz[j]):
                            continue
                        if zz is obs and not valid0[j]:
                            continue
                        yy = int((zz[j] - t) * 4.0)
                        im[yy : yy + 2, xx - 2 : xx + 2] = color
                sub = im[328:697, 676:1325].copy()
                label(sub, 12, 32, f"#{id} " + ("fixed" if before is v else "guard"))
                panels.append(sub)
            board.append(np.hstack(panels))
    if plot:
        save(plot + "-front.jpg", np.vstack(board[:4]))
        save(plot + "-check.jpg", np.vstack(board[4:]))
    return result


def distant(dz):
    # Lattice starts at N=1957.5. Adjust to even metres.
    b = grid()[1::2, ::2].copy()
    a = b.copy()
    i = round(b[0, 0, 1] - N.max())
    u = round(E.min() - b[0, 0, 0])
    diff = dz[::2, ::2]
    b[i : i + diff.shape[0], u : u + diff.shape[1], 2] += np.float32(diff)
    ret = {}
    for id in ids:
        x, v, obs, use, d = edge(id)
        left = d["frame"][0]
        cols = use & (abs(x - left - 250) < crop[id])
        data = []
        for r in [a, b]:
            u, y, _ = calc(d["P"], d["frame"], r, 4)
            q = np.interp(x, u, y)
            data.append(np.abs(q[cols] - obs[cols]).mean())
        print(id, np.round(data, 3))
        ret[id] = np.round(data, 4).tolist()
    write("lod.json", ret)


def window(k, pts):
    f = storage(k)
    m = projection(k)
    q = pts @ m[:, :3].T + m[:, 3]
    x, y = (q[:, :2] / q[:, 2:]).T
    x0, y0 = max(0, int(x.min()) - 42), max(0, int(y.min()) - 42)
    x1, y1 = int(x.max()) + 43, int(y.max()) + 43
    if f.suffix == ".tif":
        import warnings

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            with rio.open(f) as src:
                if x0 >= src.width or y0 >= src.height or x1 <= 0 or y1 <= 0:
                    return None, None
                img = src.read(
                    1, window=((y0, min(src.height, y1)), (x0, min(src.width, x1)))
                )
    else:
        img = np.load(f)["image"] if f.suffix == ".npz" else cv2.imread(str(f), 0)
        if x0 >= img.shape[1] or y0 >= img.shape[0] or x1 <= 0 or y1 <= 0:
            return None, None
        img = img[y0:y1, x0:x1].copy()
    P = m.copy()
    P[:2] -= np.array([x0, y0])[:, None] * m[2]
    return np.float32(img), P


def visible_photo(k, g, G, bias):
    pts = g[::17, ::17].reshape(-1, 3) + [0, 0, bias]
    img, P = window(k, np.vstack([pts - [0, 0, 13.0], pts + [0, 0, 13.0]]))
    if img is None:
        return None
    zero = g.copy()
    zero[:, :, 2] += np.float32(bias)
    scatter = G.copy()
    scatter[:, :, 2] += np.float32(bias)
    m = np.float32(P)
    grid = zero @ m[:, :3].T + m[:, 3]
    d = depth(scatter, m, img.shape[1], img.shape[0])
    w, u, v = visibility(zero, frontal(zero), m, d, epsilon=3.0, edge=17.0)
    return dict(img=img, P=m, Q=grid, w=w, k=k)


def flat(v, dz):
    q = v["Q"] + v["P"][:, 2] * np.float32(dz)
    p = q[:, :, :2] / q[:, :, 2:] - 0.5
    return cv2.remap(v["img"], p, None, cv2.INTER_LINEAR)


def camset(year, g, G):
    ids, bias = seasons[year]
    return [visible_photo(k, g, G, bias) for k in ids]


def corr(v, w, levels, side):
    def box(z):
        return cv2.boxFilter(z, cv2.CV_32F, (side, side))

    def measure(im):
        avg = box(im)
        sd = np.sqrt(np.maximum(0.0, box(im * im) - avg * avg) + 2.25)
        return avg, sd

    stack = []
    wt = []
    for dz in levels:
        a, b = flat(v, dz), flat(w, dz)
        ma, sa = measure(a)
        mb, sb = measure(b)
        c = (box(a * b) - ma * mb) / (sa * sb)
        vis = box(((a > 5.0) & (b > 5.0) & (a < 254.0) & (b < 254.0)).astype("f"))
        score = np.clip(c, -1.0, 1.0) * vis**2
        stack.append(score)
        wt.append(np.minimum(sa, sb))
    s = np.stack(stack)
    ds = np.stack(wt)
    i = s.argmax(0)
    j = np.clip(i, 1, len(levels) - 2)
    pick = lambda a, k: np.take_along_axis(a, k[None], axis=0)[0]
    a, b, c = [pick(s, j + t) for t in (-1, 0, 1)]
    step = float(levels[1] - levels[0])
    peak = levels[j] + step * np.clip(
        0.5 * (c - a) / np.maximum(2 * b - a - c, 0.001), -0.5, 0.5
    )
    # The second candidate must be a genuinely different match.
    for l in range(-round(1.8 / step), round(1.8 / step) + 1):
        np.put_along_axis(s, (j + l).clip(0, len(levels) - 1)[None], -1.0, axis=0)
    gap = b - s.max(0)
    sd = pick(ds, j)
    weight = np.sqrt(v["w"] * w["w"])
    ok = (
        weight
        * (i == j)
        * np.clip((gap - 0.035) / 0.151, 0.0, 1.0)
        * np.clip((b - 0.46) / 0.32, 0.0, 1.0)
        * np.clip((sd - 1.4) / 7.0, 0.0, 1.0)
    )
    return np.float32([peak, b, gap, weight, sd, ok])


def fields():
    g = ground()[0].points(175.0, 329.1, 1770.0, 1901.0, 0.35)[::-1].copy().astype("f")
    G = ground()[0].points(116.0, 505.0, 1580.0, 2010.0, 0.5)[::-1].copy().astype("f")
    return g, G


def solve_all():
    g, G = fields()
    lev = np.arange(-14.0, 12.01, 0.4, dtype=np.float32)
    for year, (keys, bias) in seasons.items():
        cams = camset(year, g, G)
        for u, v in combinations(cams, 2):
            if not u or not v:
                continue
            pair = str(u["k"]) + "-" + str(v["k"])
            residual = corr(u, v, lev, 25 if year in [1957, 1959] else 21)
            z, w = residual[0], residual[5]
            cap = (
                (g[:, :, 0] > 235)
                & (g[:, :, 0] < 274)
                & (g[:, :, 1] > 1818)
                & (g[:, :, 1] < 1855)
            )
            wt = cap & (w > 0.1)
            print(
                year,
                pair,
                int(wt.sum()),
                round(float(wt.sum() / cap.sum()), 3),
                np.percentile(z[wt], [10, 50, 90]).round(2).tolist()
                if wt.any()
                else [],
                flush=True,
            )
            # Half float only for QA caches, no source or geometry is quantized here.
            np.savez_compressed(
                pair + ".npz", samples=residual.astype(np.float16), year=year, bias=bias
            )


def adjust(
    z,
    w,
    E,
    N,
    Z,
    center=(257.0, 1836.0),
    inner=13.0,
    outer=40.0,
    param=None,
    train=None,
):
    e0, n0 = center
    rho = np.hypot(E - e0, (N - n0) * 0.82)
    zone = (rho > inner) & (rho < outer) & (w > 0.054) & (Z > 338) & (abs(z) < 12.9)
    if train is not None:
        zone &= train
    keep = np.flatnonzero(zone.ravel())[::6]
    e = E.ravel()[keep].astype(float)
    n = N.ravel()[keep].astype(float)
    obs = (z + Z).ravel()[keep].astype(float)
    wt = np.sqrt(w.ravel()[keep]).astype(float)

    def err(p, all=False):
        dx, dy, a, b, c = p
        if all:
            return (
                z
                + Z
                - field(E.astype(float) + dx, N.astype(float) + dy)
                - a
                - b * (E - e0)
                - c * (N - n0)
            )
        return obs - field(e + dx, n + dy) - a - b * (e - e0) - c * (n - n0)

    def res(p):
        return np.r_[wt * err(p), p / np.array([0.9, 0.9, 2.0, 0.004, 0.004])]

    if param is None:
        f = least_squares(
            res,
            np.array([0.0, 0.0, np.median(obs - field(e, n)), 0.0, 0.0]),
            loss="soft_l1",
            x_scale="jac",
            diff_step=1.0e-4,
            max_nfev=40,
        )
        param = f.x
    result = err(param, True)
    return result, param


def maps(inner=13.0, outer=40.0, hold=-1):
    g, G = fields()
    E, N, Z = g.transpose(2, 0, 1)
    e, n, h = E.astype(float), N.astype(float), Z.astype(float)
    train = (np.floor(E / 5) + 3 * np.floor(N / 5)) % 7 != hold if hold >= 0 else None
    out = {}
    for name in (
        "2991-2992",
        "3638-3639",
        "5631-5632",
        "7654-7655",
        "7654-7656",
        "7655-7656",
    ):
        f = Path(name + ".npz")
        u = np.load(f)
        a = np.float32(u["samples"])
        z, c, gap, vis, sd, w = a
        w *= np.clip((vis - 0.045) / 0.28, 0.0, 1.0)
        w *= np.clip((12.3 - z) / 1.2, 0.0, 1.0) * np.clip((z + 14) / 1.4, 0.0, 1.0)
        r, p = adjust(z, w, E, N, Z, inner=inner, outer=outer, train=train)
        # Put each sample into the common frame, retaining its confidence.
        u0, v0 = np.float32(np.meshgrid(np.arange(e.shape[1]), np.arange(e.shape[0])))
        u0 -= p[0] / 0.35
        v0 += p[1] / 0.35
        ww = cv2.remap(w, u0, v0, cv2.INTER_LINEAR)
        offset = cv2.remap(np.float32(r * w), u0, v0, cv2.INTER_LINEAR) / np.maximum(
            ww, 0.00001
        )
        out[f.stem] = [offset, ww, p]
    return out, E, N, Z


def quick():
    obs, e, n, h = maps()
    board = []
    for name, (z, w, p) in obs.items():
        g = (
            (np.hypot(e - 257, n - 1836) > 15)
            & (np.hypot(e - 257, n - 1836) < 32)
            & (w > 0.17)
        )
        close = (e > 254) & (e < 264) & (n > 1828) & (n < 1841) & (w > 0.17)
        print(
            name,
            "fit",
            np.round(p, 3),
            "reg",
            np.round(np.percentile(abs(z[g]), [50, 90]), 2),
            "signal",
            np.round(np.percentile(z[close], [10, 50, 90]), 2) if close.any() else None,
            flush=True,
        )
        image = np.zeros_like(z)
        mask = (e > 225) & (e < 290) & (n > 1809) & (n < 1866)
        rows, cols = np.nonzero(mask)
        y0, y1 = rows.min(), rows.max()
        x0, x1 = cols.min(), cols.max()
        t = np.clip(w / 0.42, 0.0, 1.0) ** 0.62
        m = cv2.applyColorMap(
            np.uint8(np.clip(z * 16.0 + 128.0, 0.0, 255.0)), cv2.COLORMAP_TURBO
        )
        m = np.uint8(26.0 + (m - 26.0) * t[:, :, None])[y0:y1, x0:x1]
        m = cv2.resize(m, (m.shape[1] * 2, m.shape[0] * 2))
        for E in [240, 250, 260, 270, 280]:
            x = round((E - e[y0, x0]) / 0.35 * 2)
            y = round((n[y0, x0] - 1836.0) / 0.35 * 2)
            cv2.drawMarker(m, (x, y), (255, 241, 221), cv2.MARKER_CROSS, 10, 1)
            label(m, x - 10, y + 21, E, font=0.41)
        label(m, 4, 22, name)
        board.append(m)
    save(
        "residual.jpg",
        np.vstack([np.hstack(board[i : i + 3]) for i in range(0, len(board), 3)]),
    )
    np.savez_compressed(
        "resid.npz",
        params=np.array([v[2] for v in obs.values()]),
        names=list(obs),
        rows=np.array([v[:2] for v in obs.values()]).astype(np.float16),
        E=e.astype("f"),
        N=n.astype("f"),
        Z=h.astype("f"),
    )


def meshes():
    g = grid()
    row, col = round((g[0, 0, 1] - N.max()) * 2), round((E.min() - g[0, 0, 0]) * 2)
    g[row : row + N.shape[0], col : col + N.shape[1], 2] += np.float32(tooth()[0])
    i, j = round((g[0, 0, 1] - 1910) * 2), round((188.0 - g[0, 0, 0]) * 2)
    return g[i : i + 2 * 330 + 1, j : j + 2 * 180 + 1].copy(), g


def gather(id, g, G):
    a, P, c = camera(id)
    u, v = proj(P, g).reshape(-1, 2).T
    w, h = a.shape[1], a.shape[0]
    l, t = max(0, int(u.min()) - 54), max(0, int(v.min()) - 54)
    r, b = min(w, int(u.max()) + 55), min(h, int(v.max()) + 55)
    clip = a[t:b, l:r]
    P[:2] -= np.array([l, t])[:, None] * P[2]
    d = engine.depth(G, P, r - l, b - t)
    vis, x, y = engine.visibility(g, engine.frontal(g), P, d, epsilon=4.0, edge=18.0)
    if id != 65:
        dx, dy = align(id)[0] if id not in [170, 172] else (0.0, 0.0)
        x += dx
        y += dy
    thickness = cv2.distanceTransform((d < 1.0e5).astype("uint8"), cv2.DIST_L2, 5)

    def at(a):
        return cv2.remap(a, np.float32(x - 0.5), np.float32(y - 0.5), cv2.INTER_LINEAR)

    if id in [93, 94, 78]:
        vis *= step((at(thickness) - 2.0) / 5.0)
    else:
        vis *= step((at(thickness) - 1.0) / 3.0)
    return np.float32(at(clip)), np.float32(vis)


def feature():
    g, G = meshes()
    records = {}
    panels = []
    print(g[0, 0], g[-1, -1])
    for id in ids:
        a, w = gather(id, g, G)
        name = "v" + str(id)
        records[name] = np.uint8(a)
        records[name + "w"] = np.uint8(w * 255.0)
        sel = (w > 0.12) & (g[:, :, 2] > 403)
        print(
            id,
            int(sel.sum()),
            np.round(np.percentile(a[sel], [5, 50, 95], axis=0), 1)
            if sel.any()
            else None,
            flush=True,
        )
        panel = np.uint8(a * step(w * 2.7)[:, :, None])
        label(panel, 5, 31, str(id))
        panels.append(panel)
    save(
        "visible.jpg",
        np.vstack([np.hstack(panels[i : i + 4]) for i in range(0, len(panels), 4)]),
    )
    np.savez_compressed("visible.npz", **records)


def aerial():
    g, G = meshes()
    records = {}
    panels = []
    for year, (keys, bias) in seasons.items():
        cams = camset(year, g, G)
        row = []
        for cam in cams:
            if not cam:
                continue
            a = flat(cam, 0.0)
            w = cam["w"]
            name = "h" + str(cam["k"])
            records[name] = np.uint8(a)
            records[name + "w"] = np.uint8(w * 255.0)
            sel = (w > 0.12) & (g[:, :, 2] > 403)
            if not sel.any():
                continue
            print(
                name,
                int(sel.sum()),
                np.round(np.percentile(a[sel], [5, 50, 95]), 1),
                flush=True,
            )
            q0, q1 = np.percentile(a[sel], [2, 98])
            im = np.clip((a - q0) / (q1 - q0), 0.0, 1.0) * step(w * 2.1)
            im = cv2.cvtColor(np.uint8(255.0 * im), cv2.COLOR_GRAY2BGR)
            label(im, 5, 21, name)
            row.append(im)
        while len(row) < 3:
            row.append(np.zeros_like(row[-1]))
        panels.append(np.hstack(row))
    save(
        "visible-air.jpg",
        np.vstack([np.hstack(panels[i : i + 2]) for i in range(0, len(panels), 2)]),
    )
    np.savez_compressed("visible-air.npz", **records)


def smooth(x, sig):
    return gaussian_filter(np.float32(x), sig)


def ratio(a, w, sig):
    den = smooth(w, sig)
    return smooth(a * w, sig) / np.maximum(den, 0.0001), den


def color(g):
    d = np.load("visible.npz")
    maps = []
    wg = []
    panels = []
    e, n, h = g.transpose(2, 0, 1)
    use = (e > 224) & (e < 348) & (h > 383) & (n > 1740.0)
    limits = {}
    for id in [78, 94, 166, 170, 93, 168, 172]:
        a = np.float32(d["v" + str(id)])
        v = np.float32(d["v" + str(id) + "w"]) / 255.0
        b, y, r = a.transpose(2, 0, 1)
        greenness = 0.64 * (y - r) + 0.36 * (y - b)
        m = (v > 0.15) & use
        low, high = np.percentile(greenness[m], [8.0, 86.0])
        limits[id] = [round(float(low), 4), round(float(high), 4)]
        green = np.clip((greenness - low) / (high - low), 0.0, 1.0)
        q = 1.0 - step((green - 0.167) / 0.563)
        # A small guard against sky-blue highlights along the skyline.
        v *= step((171.0 - gray(a)) / 32.0)
        v *= step((v - 0.03) / 0.17)
        sm, w = ratio(q, v, 2.1)
        maps.append(sm)
        wg.append(w)
        im = cv2.applyColorMap(
            np.uint8(np.clip(255.0 * sm, 0.0, 255.0)), cv2.COLORMAP_VIRIDIS
        )
        im = np.uint8(im * step(w[:, :, None] * 3.2))
        label(im, 8, 26, id)
        panels.append(im)

    def aggregate(i, j):
        w = np.stack(wg[i:j])
        t = np.stack(maps[i:j])
        z = np.sum(t * w, 0) / np.maximum(1.0e-6, w.sum(0))
        return z**0.8, step(w.sum(0) / 0.67)

    a, x = aggregate(0, 2)
    b, y = aggregate(2, 4)
    denom = x + y
    z = (a * x + b * y) / np.maximum(1.0e-5, denom)
    z, s = ratio(z, denom, 2.35)
    wt = step(s / 1.36)
    valid = (wt > 0.35) & use
    fresh = {}
    for i, id in enumerate([93, 168, 172]):
        keep = (wg[i + 4] > 0.13) & valid
        old = maps[i + 4][keep]
        prediction = z[keep]
        fresh[id] = {
            "n": int(keep.sum()),
            "r": round(float(np.corrcoef(old, prediction)[0, 1]), 3),
            "mae": round(float(np.abs(old - prediction).mean()), 3),
        }
        print("holdout", id, fresh[id])
    diff = (z - 0.5) * 2.0
    im = cv2.applyColorMap(
        np.uint8(np.clip(255.0 * z, 0.0, 255.0)), cv2.COLORMAP_VIRIDIS
    )
    im = np.uint8(im * wt[:, :, None])
    label(im, 8, 26, "joint")
    panels.append(im)
    save("color-field.jpg", np.vstack([np.hstack(panels[i : i + 4]) for i in [0, 4]]))
    write("photo-holdout.json", dict(limits=limits, holdout=fresh))
    return diff, wt


def air(g):
    d = np.load("visible-air.npz")
    estimates = []
    weights = []
    panels = []
    e, n, h = g.transpose(2, 0, 1)
    use = (e > 214.0) & (e < 346.0) & (n > 1594.0) & (n < 1895.0) & (h > 389.0)
    for year, (plates, bias) in seasons.items():
        values = []
        confidence = []
        for k in plates:
            a = np.float32(d["h" + str(k)])
            w = np.float32(d["h" + str(k) + "w"]) / 255.0
            w *= step((a - 15.0) / 51.0) * step((243.0 - a) / 38.0)
            # Keep only local differences. Avoid the shade of the ridge
            # passing into the daylight model even where steep faces are dark.
            mean, valid = ratio(a, w, 13.0)
            neutral = step((a - mean + 61.0) / 30.0) * step((mean - a + 69.0) / 31.0)
            q, den = ratio(a, w, 1.28)
            q = np.clip((q - mean) / np.maximum(22.0, 0.30 * mean), -1.0, 1.0)
            values.append(q)
            confidence.append(
                neutral * step((den - 0.062) / 0.34) * step((valid - 0.06) / 0.38)
            )
        wt = np.stack(confidence)
        residual = np.sum(np.stack(values) * wt, 0) / np.maximum(wt.sum(0), 0.01)
        # Each date is one vote.
        weight = np.clip(wt.sum(0) / len(plates), 0.0, 1.0)
        estimates.append(residual)
        weights.append(weight)
        im = cv2.cvtColor(
            np.uint8(np.clip((128.0 + 116.0 * residual) * weight, 0.0, 255.0)),
            cv2.COLOR_GRAY2BGR,
        )
        label(im, 8, 26, year)
        panels.append(im)
    wt = np.stack(weights)
    v = np.stack(estimates)
    avg = (v * wt).sum(0) / np.maximum(0.001, wt.sum(0))
    mass = np.sum(wt * ((v * avg) >= 0.0), 0)
    mask = step((mass - 1.02) / 0.92)
    band = avg * mask
    val = np.clip((wt.sum(0) - 0.74) / 1.56, 0.0, 1.0)
    freq = np.abs(avg) * val
    print(
        "aerial support",
        use.sum(),
        (mask[use] > 0.25).sum(),
        "band",
        np.round(np.percentile(band[use], [5, 50, 95]), 3),
    )
    im = cv2.cvtColor(
        np.uint8(np.clip(128.0 + 121.0 * band, 0.0, 255.0)), cv2.COLOR_GRAY2BGR
    )
    label(im, 8, 26, "joint")
    panels.append(im)
    save("air-field.jpg", np.hstack(panels))
    return band, mask


def fit():
    g, G = meshes()
    e, n, z = g.transpose(2, 0, 1)
    colorSignal, confidence = color(g)
    band, amplitude = air(g)
    soft = (
        step((e - 208.0) / 13.0)
        * step((352.0 - e) / 23.0)
        * step((n - 1596.0) / 24.0)
        * step((1897.0 - n) / 21.0)
        * step((z - 378.0) / 23.0)
    )
    # Quantize broadly enough that small measurement noise does not
    # turn into a field of independent flecks in the lit model.
    out = np.stack([colorSignal * confidence, band, -confidence], 2) * soft[:, :, None]
    # Keep the lattice in whole metres to share both summit LODs.
    x0, n0 = 203, 1900
    cols, rows = 154, 309
    sub = out[(1910 - n0) * 2 :: 2, (x0 - 188) * 2 :: 2][:rows, :cols]
    raw = np.int8(np.rint(sub * np.array([57.0, 100.0, 57.0])))
    payload = base64.b64encode(zlib.compress(raw.tobytes(), 9)).decode()
    print(
        "packed",
        raw.shape,
        len(payload),
        "channels",
        [(raw[:, :, j] != 0).sum() for j in range(3)],
    )
    write("tip-surface.json", dict(e=x0, n=n0, nx=cols, ny=rows, bytes=payload))


def local_rock():
    data = np.load("visible.npz")
    maps = []
    weights = []
    for id in [78, 94]:
        im = np.float32(data["v" + str(id)])
        w = np.float32(data["v" + str(id) + "w"]) / 255.0
        lum = gray(im)
        w *= step((149.0 - lum) / 29.0) * step((lum - 38.0) / 31.0)
        local, sup = ratio(lum, w, 1.32)
        step3, valid = ratio(lum, w, 6.06)
        base, broad = ratio(lum, w, 12.6)
        m = (
            step((sup - 0.067) / 0.216)
            * step((valid - 0.108) / 0.18)
            * step((broad - 0.084) / 0.17)
        )
        stripe = ((local - step3) + 0.56 * (step3 - base)) / np.maximum(
            8.0, 0.185 * base
        )
        maps.append(np.clip(stripe, -1.0, 1.0))
        weights.append(m)
    a, b = maps
    x, y = weights
    consensus = step((1.244 - abs(a - b)) / 0.841)
    direct = (a * x + b * y) / np.maximum(0.01, x + y)
    agree = np.sqrt(x * y) * consensus * step((a * b) / 0.017)
    return direct * agree, agree


def fit_refined():
    d = read("tip-surface.json")
    a = (
        np.frombuffer(zlib.decompress(base64.b64decode(d["bytes"])), np.int8)
        .reshape(d["ny"], d["nx"], 3)
        .copy()
    )
    z, confidence = local_rock()
    sub = z[20::2, 30::2][: d["ny"], : d["nx"]]
    old = a[:, :, 1].copy() / 100.0
    peaks = np.float32(a[:, :, 2]) / -57.0
    angle = step(0.43 + 0.52 * np.float32(a[:, :, 0]) / 57.0)
    cue = peaks * (0.541 + 0.459 * angle)
    refined = np.clip(old + 0.782 * sub * cue, -1.0, 1.0)
    a[:, :, 1] = np.rint(50.0 * refined).astype(np.int8)
    for k in [0, 2]:
        a[:, :, k] = np.rint(np.float32(a[:, :, k]) * 0.575)
    p = np.int32(a.shape[:2])
    packet = dict(
        e=d["e"],
        n=d["n"],
        nx=int(p[1]),
        ny=int(p[0]),
        pitch=1,
        bytes=base64.b64encode(zlib.compress(a.tobytes(), 9)).decode(),
    )
    print(
        "bytes",
        len(packet["bytes"]),
        "support",
        int(np.count_nonzero((np.abs(sub) > 0.07) & (cue > 0.06))),
    )
    save(
        "source-field.jpg",
        np.uint8(np.clip(128.0 + 112.0 * np.hstack([old, sub, refined]), 0.0, 255.0)),
    )
    write("head-grain.json", packet)


def verify(data):
    h = (
        np.frombuffer(
            zlib.decompress(base64.b64decode(data["offsets"])), np.int8
        ).reshape(N.shape)
        * data["unit"]
    )
    assert data["kind"] == "north-tooth" and data["parent"] == 7
    assert data["nx"] == 91 and data["ny"] == 89 and data["pitch"] == 0.5
    assert (data["e"], data["n"]) == (235, 1856)
    active = h != 0
    assert np.all(
        (E[active] >= 248)
        & (E[active] <= 279)
        & (N[active] >= 1815)
        & (N[active] <= 1849)
    )
    assert h.min() >= -1.21 and h.max() <= 6.16 and np.max(Z + h) < 451.5
    assert ground()[1][5].max() == 463.0
    print("North crest", np.count_nonzero(h), round(float((Z + h).max()), 3))
    return h


def run():
    if args.mode == "check":
        data = next(
            d for d in read(H / "detail.json") if d.get("kind") == "north-tooth"
        )
        verify(data)
        a = read(H / "head-grain.json")
        assert (
            len(zlib.decompress(base64.b64decode(a["bytes"]))) == 3 * a["nx"] * a["ny"]
        )
        return
    if args.mode in ["geometry", "surface", "all"]:
        dz, row = tooth()
        verify(row)
        write("north-tooth.json", row)
    if args.mode in ["geometry", "all"]:
        result = render(dz, "profiles")
        write("profiles.json", result)
        distant(dz)
        write(
            "cross-check.json",
            dict(map78=sea_check(dz), pano=pano_check(dz), pgc_distance=check_pgc(dz)),
        )
    if args.mode in ["stereo", "all"]:
        solve_all()
        quick()
    if args.mode in ["surface", "all"]:
        feature()
        aerial()
        fit()
        fit_refined()


if __name__ == "__main__":
    run()
