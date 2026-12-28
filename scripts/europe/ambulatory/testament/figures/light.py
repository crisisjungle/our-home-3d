"""Bake photo luminance onto the stone. A plate may contribute only on
its own sculpture and on the visible side of the reconstructed folds.
"""

import cv2 as cv
import numpy as np

from common import CHECK, DST, camera, capture, load, plate, save
from projector import zbuffer

# 21 was registered to check the location and frame. Its deep shadows
# have no reliable stone illumination. The north ledge occludes part
# of the second statue to the left in 39. The lowest right figure in
# 40 is completely outside the sensor. 64 captures the visible staff.
use = {
    -1: [
        [(64, 1.0), (39, 0.97)],
        [(64, 0.91), (39, 0.8), (40, 1.14)],
        [(64, 0.73), (39, 0.93), (40, 1.14)],
        [(64, 0.61), (39, 0.98), (40, 1.23)],
    ],
    1: [
        [(39, 1.3), (64, 0.32)],
        [(39, 1.3), (40, 0.82), (64, 0.26)],
        [(39, 0.99), (40, 1.32), (64, 0.26)],
        [(39, 0.92), (40, 1.37), (66, 0.24)],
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
    from model import normals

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
        if s < 0 and (j == 1 and code == 39):
            # Bright oblique shelf from the nearby wall occludes the
            # bottom of this body. Reject it and its narrow halo.
            visible *= np.clip((w[:, 1] - 4.79) / 0.122, 0.0, 1.0)
        if s > 0 and code in (64, 66):
            # Stained glass and the rim on either side of the staff.
            visible *= np.clip((incidence - 0.18) * 3, 0.0, 1.0)
        ix, iy = np.maximum(0, np.floor(px.min(0)) - 12).astype(int)
        X, Y = np.ceil(px.max(0) + 13).astype(int)
        patch = image[iy:Y, ix:X]
        uv = px - [ix, iy]
        # Exposure affects the reading. Remove chroma from stained glass
        # at a silhouette and grain from poorly exposed photographs.
        fine = cv.bilateralFilter(patch, 5, 9.4 if code in (39, 40) else 8.1, 2.1)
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
        if s > 0 and code in (64, 66):
            # Streaks across 64/66 are motion blur in the plate. The
            # brightest patches are already clipped in this exposure.
            protect *= np.clip((194 - L) / 70.0, 0.0, 1.0)
        score = visible * factor * protect
        gain += score * exposure
        weight += score
        evidence[code] = int(np.sum(score > 0.11))
    assert evidence, (s, j)
    # The masonry in the recesses is several stops below the glass. Do
    # not lift every shadow to a common grey. Use the measured tonal falloff
    # between shoulders and hems to retain the direction of transmitted light.
    level, contrast = {
        -1: [(75.0, 1.04), (68.0, 1.18), (81.0, 1.02), (91.0, 0.92)],
        1: [(91.0, 0.95), (94.0, 1.08), (85.0, 1.07), (94.0, 1.04)],
    }[s][j]
    tone = np.clip(
        level * np.exp2(contrast * gain / (0.115 + weight)) * np.clip(1.34 - 0.76 * field(occ), 0.74, 1.12),
        23.0,
        236.0,
    )
    warm = np.clip(1.0 - (tone - 85.0) * 0.0044, 0.22, 1.11)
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
    from model import spread

    W, H = load("layout")["size"]
    reports = {}
    a = np.zeros((H, W, 3), np.uint8)
    for s in (-1, 1):
        for j in range(4):
            xy, C, result = illuminate(s, j)
            a[xy[:, 1], xy[:, 0]] = np.uint8(C + 0.5)
            reports[("L" if s < 0 else "R") + str(j + 1)] = result
    B = spread(a, a[:, :, 1] > 0)
    assert cv.imwrite(str(DST / "reveal.webp"), B, [cv.IMWRITE_WEBP_QUALITY, 91])
    save("coverage", reports)


if __name__ == "__main__":
    bake()
