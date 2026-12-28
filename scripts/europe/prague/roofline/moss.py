"""Register the second August photograph and recover the field of tiles.

Run beside height.npz and the tower/ photographs with the roofline output
directory as the argument. IPR geometry is measured in the local city grid.
Source hashes and licensing for the two seasons are in CREDITS.txt. The fill
in shadowed parts uses recorded adjacent courses from the very same roof.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from hearth import v19, v29
from PIL import Image
from scipy.optimize import least_squares

O = np.array([-386.15, 0, -108.6])
U = np.array([5.45, 0, 1.1])
U /= np.linalg.norm(U)
D = np.array([-U[2], 0, U[0]])


def lo(X):
    return np.stack([(X - O) @ U, (X - O) @ D, X[..., 1]], -1)


def world(u, d, h):
    return (
        O
        + np.asarray(u)[..., None] * U
        + np.asarray(d)[..., None] * D
        + np.asarray(h)[..., None] * [0, 1, 0]
    )


knots = np.array([0.89, 2.92, 4.74, 6.284, 7.09, 9.06])


def basis(u, d):
    u, d = np.broadcast_arrays(u, d)
    t = u - 3.625
    weights = np.zeros((*u.shape, len(knots)))
    for i in range(len(knots) - 1):
        choose = ((i == 0) | (d >= knots[i])) & (
            (i + 2 == len(knots)) | (d < knots[i + 1])
        )
        f = (d - knots[i]) / (knots[i + 1] - knots[i])
        weights[..., i] += (1 - f) * choose
        weights[..., i + 1] += f * choose
    return (
        weights[..., None] * np.stack([np.ones_like(u), t, t * t], -1)[..., None, :]
    ).reshape(*u.shape, -1)


def survey():
    measured = np.load("height.npz")
    J, I = np.indices((346, 297))
    idx = np.stack([I + 2270, J + 1287], -1)
    xy = (idx + 0.5) * 0.034 + [-466, -153]
    X = xy - O[[0, 2]]
    u, d = np.moveaxis(X @ np.stack([U[[0, 2]], D[[0, 2]]], -1), -1, 0)
    y = measured["y"][idx[..., 1], idx[..., 0]] * 0.001
    valid = measured["v"][idx[..., 1], idx[..., 0]]
    panel = (
        (u > 0.066 * d + 0.104)
        & (u < 6.608 + 0.066 * d)
        & (d > 0.59)
        & (d < 8.605 + 0.087 * u)
        & (valid > 0)
    )
    # Exclude the projections of the red hoods, raised stacks and flashing
    for a, b, c, e in [
        [0, 1.18, 0, 2.06],
        [2.377, 3.85, 0, 1.17],
        [5.13, 7.23, 0, 0.94],
        [2.91, 4.91, 1.36, 4.33],
        [1.238, 3.195, 4.38, 7.41],
        [5.11, 7.13, 4.46, 7.79],
    ]:
        panel &= ~((u > a) & (u < b) & (d > c) & (d < e))
    # Omit entire 60 cm blocks from the fit
    test = (np.floor(u / 0.6) + 3 * np.floor(d / 0.6)) % 5 == 0
    train = panel & ~test
    A = basis(u, d)
    des = A[train]
    ref = y[train]

    # In the strip between the two front windows the eastern half is
    # occluded. Constrain its transverse curve by the measured courses
    # above and below instead of fitting the lip of the dormers.
    def residual(v):
        B = v.reshape(-1, 3)
        return np.r_[
            des @ v - ref,
            np.tile((B[3, 1:] - (B[2, 1:] + B[4, 1:]) * 0.5) * [1.45, 9.5], 413),
        ]

    res = least_squares(
        residual,
        np.linalg.lstsq(des, ref, rcond=None)[0],
        loss="soft_l1",
        f_scale=0.009,
    )
    coeff = res.x

    for k in [train, panel & test]:
        err = np.abs((A @ coeff)[k] - y[k])
        print(
            "tiles", len(err), 1000 * np.percentile(err, [50, 90, 95, 99, 100]).round(5)
        )
        assert np.median(err) < 0.006 and np.quantile(err, 0.9) < 0.021
    return coeff


def transform(p, H):
    return cv.perspectiveTransform(
        np.array(p, dtype=float).reshape(-1, 1, 2), H
    ).reshape(-1, 2)


def fit01(v0, v1):
    cv.setNumThreads(1)
    cv.setRNGSeed(41)
    S = cv.SIFT_create(nfeatures=11500, contrastThreshold=0.016)
    P = v0
    Q = v1
    u, A = S.detectAndCompute(P, None)
    v, B = S.detectAndCompute(Q, None)
    pairs = cv.BFMatcher().knnMatch(A, B, k=2)
    c = np.array(
        [
            [*u[a.queryIdx].pt, *v[a.trainIdx].pt]
            for a, b in pairs
            if a.distance < 0.693 * b.distance
        ]
    )
    mask = cv.findHomography(c[:, :2], c[:, 2:], cv.USAC_MAGSAC, 2.9)[1].ravel() == 1
    print(
        "all T0/T1 matches",
        len(c),
        "consensus",
        sum(mask),
        "with y>1750",
        sum(mask & (c[:, 1] > 1750)),
    )
    # Hide the region of the actual roof in V1. Train on all other foreground matches.
    lower = c[:, 1] > 1750
    reserve = lower & (c[:, 2] > 1250) & (c[:, 3] > 2300)
    h = c[lower & ~reserve]
    H = cv.findHomography(h[:, :2], h[:, 2:], cv.USAC_MAGSAC, 2.9)[0]
    q = c[reserve]
    err = np.linalg.norm(q[:, 2:] - transform(q[:, :2], H), axis=1)
    print(
        "independent V1 lower right",
        len(q),
        "including mismatches",
        np.percentile(err, [50, 85, 90, 95]).round(3),
    )
    print("under 1.5px,3px", sum(err < 1.5), sum(err < 3.0))
    assert np.median(err) < 0.69 and np.mean(err < 1.5) > 0.86
    h = c[lower & mask]
    return cv.findHomography(h[:, :2], h[:, 2:], 0)[0]


def read(id, digest, mono=False):
    path = Path("tower") / (id + ".jpg")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest
    return cv.imread(str(path), 0 if mono else 1)


def tex(im, xy):
    return cv.remap(
        im, xy.astype("f4"), None, cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE
    )


def roof48(v, l, P, H):
    # Work in course coordinates, x along the eave, y down the pitch.
    x, y = np.meshgrid(np.arange(768) + 0.5, np.arange(1024) + 0.5)
    u = x * 0.01
    d = (y + x * 0.083) * 0.01
    xyz = world(u, d, basis(u, d) @ P).reshape(-1, 3)
    raw = transform(v19(xyz), H).reshape(*y.shape, 2)
    aug = tex(v, raw)
    spring = tex(l, v29(xyz).reshape(*y.shape, 2))

    # The upper 2.9 m are cut off by the August frame. White balance at
    # the transition using the same broad diffuse tile, avoiding the hoods.
    def tone(a, b):
        return np.median(b, axis=(0, 1)) / np.median(a, axis=(0, 1))

    scale = tone(spring[80:141, 112:617], aug[389:433, 112:617])
    spring = np.clip(spring * scale, 0, 255).astype(np.uint8)

    # Reprojection leaves a 12-14 cm offset in the courses above the
    # dormers. Correct only the sample, not the IPR coordinates.
    def remap(a, b, c):
        return tex(a, np.stack([b - 0.5, c - 0.5], -1))

    sy = y - (5.68 + 0.013 * (x - 300))
    apr = remap(spring, x, sy)
    # Wedges on V1 cut at the joint between zinc and clay.
    seen = np.ones_like(x, np.uint8) * 255

    def block(poly):
        cv.fillPoly(seen, [np.array(poly, np.int32)], 0)

    block(
        [
            [0, 0],
            [767, 0],
            [767, 334],
            [510, 330],
            [510, 371],
            [338, 371],
            [270, 344],
            [0, 339],
        ]
    )
    block([[0, 0], [57, 0], [59, 448], [129, 875], [55, 890], [0, 891]])
    block([[0, 500], [262, 425], [368, 547], [322, 628], [253, 688], [0, 669]])
    block(
        [
            [128, 629],
            [659, 411],
            [766, 516],
            [722, 689],
            [608, 688],
            [427, 677],
            [252, 688],
        ]
    )
    seen[
        (raw[..., 0] > 1910) | (raw[..., 1] > 2876) | (y > 842) | (x > 624 + y * 0.135)
    ] = 0
    # Use spring only where the seam, flue cheeks and the red return
    # don't intervene. The rest is extended by integer course offsets.
    april = (
        (sy > 62)
        & (sy < 281)
        & (x > 123 + np.maximum(0, 157 - sy) * 0.68)
        & (x < 653 + 0.11 * sy)
        & ((sy < 144) | (x > 449 + 0.72 * (sy - 175)) | (sy < 240 - 0.30 * x))
        & (sy < 257)
    )
    # In the unobserved area under the dormers retain the two-course
    # stagger and the actual width. No texture from any other building.
    bx = 279 + (x - 279) % 301
    by = 78 + (y - 78) % 47.8
    base = remap(apr, bx, by)
    upper = remap(aug, 401 + (x - 401) % 239, 370 + (y - 370) % 48.15)
    low = remap(aug, 268 + (x - 268) % 428, 725 + (y - 725) % 96.9)
    base[y >= 271] = upper[y >= 271]
    base[y >= 675] = low[y >= 675]

    def keep(a, b, mask, margin):
        r = np.clip(
            (cv.distanceTransform(mask.astype(np.uint8), cv.DIST_L2, 3) - 2.0) / margin,
            0,
            1,
        )
        return (a + (b.astype("f4") - a) * r[..., None]).round().astype(np.uint8)

    tile = keep(keep(base, apr, april, 5), aug, seen, 8)
    # Last course against the zinc gutter. Map 14.4 cm of edge bias
    # over the last 2.4 m rather than stretch one joint.
    return remap(tile, x, np.where(y < 604, y, 604 + (y - 604) * 0.951))


def roof47(v):
    # V1 east face. Nine rows, the lower return to the right obscured by
    # the roof in front. Extend from the same tiles farther left on that row.
    x, y = np.meshgrid(np.arange(617) + 0.5, np.arange(191) + 0.5)
    t = np.clip((y - 9) / 172, 0, 1)
    s = 1308.7 + np.clip(x - 8, 0, 591) + 4.24 * t
    r = 2323.6 + t * (171.3 - 4.1 * (s - 1308) / 559)
    edge = np.minimum(1802, 1812.5 - (r - 2349) * 1.744)
    edge = np.where(r > 2473, 1583 - (r - 2473) * 1.16, edge)
    s = np.where(s > edge, s - ((s - edge) // (132 + 8 * t) + 1) * (132 + 8 * t), s)
    s = np.where((s < 1358) & (t > 0.709), s + 140, s)
    s = np.where((s > 1453) & (r > 2477), 1363 + (s - 1363) % 87, s)
    return tex(v, np.stack([s, r], -1))


def profile(x, z, r, a, T):
    U = np.array([np.cos(a), np.sin(a)])
    D = U[::-1] * [1, -1]
    G = np.arange(-1, 1.05, 0.042)[:, None]
    d = np.arange(0.00, 3.42, 0.01)[None, :]
    P = np.array([x, z]) + U * (r * G[..., None]) + D * d[..., None]
    return cv.remap(
        T, ((P + [466, 153]) / 0.034 - 0.5).astype("f4"), None, cv.INTER_LINEAR
    )


def valley(dormers):
    T = np.load("height.npz")["y"] * 0.001
    rows = []
    for x, z, y, r, h, a in dormers:
        t = profile(x, z, r, a, T)
        seq = t[18:31].max(0)
        from scipy.optimize import least_squares

        d = np.arange(len(seq)) * 0.01

        def fit(w, d=d, seq=seq):
            z, m, d0, c = w
            return (z + d * m + c * np.maximum(0, d - d0) - seq)[11:286]

        P = least_squares(fit, [y, 0, 2.2, 0.59], loss="soft_l1", f_scale=0.008).x
        print(x, P.round(4), np.percentile(np.abs(fit(P)), [50, 90]).round(4))
        rows.append([float(P[1].round(6)), float(P[2].round(4))])
    return rows


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    out = parser.parse_args().out
    out.mkdir(parents=True, exist_ok=True)
    P = survey()
    v0 = "70c93c51834b90f7316bdbe7b3fb8034bece83c3ec4897963ec99c19d1a06894"
    v1 = "64b697a5f16d44ec4a7b471fa10e98b96f7c4b6124263beb2da000df8ed5173b"
    H = fit01(read("v0", v0, True), read("v1", v1, True))
    aug = read("v1", v1)
    spring = read(
        "l29", "023e6a57f3cd29d014857b03ae86f7f533efc0f9a2c3c6890efefb961b730d60"
    )
    atlas = np.full((1024, 1536, 3), 77, np.uint8)
    atlas[:, :768] = roof48(aug, spring, P, H)
    atlas[:191, 777:1394] = roof47(aug)
    atlas[208:828, 776:] = aug[2266:2886, 1160:]
    Image.fromarray(atlas[:, :, ::-1]).save(out / "moss.webp", quality=97, method=6)
    (out / "moss.json").write_text(
        json.dumps(
            {
                "course": np.column_stack([knots, P.reshape(-1, 3)]).round(8).tolist(),
                "rise": valley(
                    json.loads((out / "hearth.json").read_text())["dormers"]
                ),
            },
            indent=1,
        )
        + "\n"
    )


if __name__ == "__main__":
    run()
