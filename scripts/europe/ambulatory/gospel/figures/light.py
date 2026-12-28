"""Bake photo luminance onto the stone. A plate may contribute only on
its own sculpture and on the visible side of the reconstructed folds.
"""

import cv2 as cv
import numpy as np

from common import CHECK, DST, camera, capture, load, plate, save
from model import normals, spread
from projector import zbuffer

# 17 sees the lower left row through paintings, 18 shows the opposite
# side of the left return. The right reveal in 65 is behind a pillar.
use = {
    -1: [
        [(29, 1.18), (65, 0.93), (5, 0.43), (18, 0.32), (17, 0.22)],
        [(29, 0.72), (65, 1.0), (32, 1.11), (5, 0.72), (18, 0.25), (17, 0.2)],
        [(29, 0.84), (65, 0.86), (32, 0.94), (18, 0.27), (17, 0.17)],
        [(29, 0.59), (65, 1.31), (32, 0.48), (18, 0.26)],
        [(18, 0.62), (32, 0.34), (29, 0.27)],
    ],
    1: [
        [(5, 0.75), (29, 1.11)],
        [(5, 0.91), (29, 0.65), (32, 0.56)],
        [(32, 1.0), (29, 0.71)],
        [(32, 0.97), (29, 0.8)],
        [(32, 0.54), (29, 0.41)],
    ],
}


def colour(src, uv):
    return np.vstack(
        [
            cv.remap(src, m[:, None, :].astype("f"), None, cv.INTER_CUBIC)[:, 0]
            for m in np.array_split(uv, max(1, (len(uv) + 21999) // 22000))
        ]
    ).astype("f")


def illuminate(s, j):
    geo = np.load(CHECK / f"study{s}_{j}.npz")
    chart = np.load(CHECK / f"chart{s}_{j}.npz")
    v, t, occ = geo["w"], geo["t"], geo["occ"]
    xy, k, b = chart["xy"], chart["k"], chart["b"]
    w = np.einsum("ijk,ij->ik", v[k], b)

    def field(x):
        return np.einsum("ij,ij->i", x[k], b)

    N = normals(v, t)
    gain = np.zeros(len(w), "f")
    weight = np.zeros(len(w), "f")
    evidence = {}
    for code, factor in use[s][j]:
        p = camera(code)
        image = plate(code)
        px = capture(p, w)
        a = np.minimum(px, [image.shape[1] - 1, image.shape[0] - 1] - px).min(1)
        if not np.any(a > 3):
            continue
        z, l, r, _, _ = zbuffer(code, v, t, 1190)
        xi, yi = np.round((px - l) * r).astype("i").T
        dz = np.linalg.norm(w - p[:3], axis=1) - z[yi, xi]
        incidence = field(np.sum(N * (p[:3] - v), axis=1) / np.linalg.norm(p[:3] - v, axis=1))
        visible = (
            np.clip(1.37 - dz * 34, 0, 1)
            * np.clip(incidence + 0.07, 0, 1) ** 0.81
            * np.clip((a - 2) * 0.16, 0, 1)
        )
        if code == 17:
            # Horizontal bottom of the hanging cloth at the left of 17.
            visible *= np.clip((px[:, 1] - 0.16 * px[:, 0] - 1128) / 20, 0, 1)
        if code == 65:
            visible *= np.clip((px[:, 1] - 1906) / 24.0, 0, 1)
        ix, iy = np.maximum(0, np.floor(px.min(0)) - 12).astype(int)
        X, Y = np.ceil(px.max(0) + 13).astype(int)
        patch = image[iy:Y, ix:X]
        uv = px - [ix, iy]
        # Exposure affects the reading. Remove chroma from stained glass
        # at a silhouette and grain from poorly exposed photographs.
        fine = cv.bilateralFilter(patch, 5, 8.6 if code in (5, 18, 17) else 6.5, 2.1)
        picked = colour(fine, uv)
        balance = (picked.min(1) + 6) / (picked.max(1) + 6)
        matrix = np.float32([0.173, 0.588, 0.239])
        L = picked @ matrix
        good = (visible > 0.145) & (balance > 0.32) & (L > 5.4) & (L < 246)
        if good.sum() < 220:
            continue
        lo, mid, hi = np.percentile(L[good], [4, 47, 96])
        if hi - lo < 7.0:
            continue
        wide = colour(cv.GaussianBlur(fine, (0, 0), 1.92), uv) @ matrix
        contour = np.log2((L + 6.5) / (wide + 6.5))
        base = np.log2((L + 5.5) / (mid + 5.5))
        exposure = np.clip(base, -1.82, 1.86) + np.clip(contour, -0.53, 0.51) * 1.12
        protect = (
            np.clip((balance - 0.19) / 0.34, 0, 1)
            * np.clip((L - 2.1) / 8, 0, 1)
            * np.clip((254.0 - L) / 11, 0, 1)
        )
        score = visible * factor * protect
        gain += score * exposure
        weight += score
        evidence[code] = int(np.sum(score > 0.11))
    assert evidence, (s, j)
    tone = np.clip(
        112.0 * np.exp2(0.768 * gain / (0.136 + weight)) * np.clip(1.34 - 0.76 * field(occ), 0.74, 1.12),
        34.0,
        236.0,
    )
    warm = np.clip(1.0 - (tone - 91.0) * 0.0044, 0.22, 1.13)
    rgb = np.stack([tone * (1.0 - warm * 0.221), tone * (1.0 - warm * 0.104), tone], axis=1)
    report = {
        "covered": round(float(np.mean(weight > 0.11)), 5),
        "pixels": len(weight),
        "byPhoto": evidence,
        "tone": np.round(np.percentile(tone, [5, 50, 95]), 2).tolist(),
    }
    print(s, j, report, flush=True)
    return xy, rgb, report


def bake():
    W, H = load("layout")["size"]
    reports = {}
    a = np.zeros((H, W, 3), np.uint8)
    for s in (-1, 1):
        for j in range(5):
            xy, C, result = illuminate(s, j)
            a[xy[:, 1], xy[:, 0]] = np.uint8(C + 0.5)
            reports[("L" if s < 0 else "R") + str(j + 1)] = result
    B = spread(a, a[:, :, 1] > 0)
    assert cv.imwrite(str(DST / "reveal.webp"), B, [cv.IMWRITE_WEBP_QUALITY, 91])
    save("coverage", reports)


if __name__ == "__main__":
    bake()
