"""Train a compact lower-basin field on the two exposed rock faces.

Use only observed parts of the overhang, and never optimize against the
water. The pose of #68 is known but its pixels do not enter the fit. As in
elbow_splats, error is measured on the fixed, mutually visible interior.
The full-support point cloud is exported by fit, the game gets a subset.
"""

import json
from pathlib import Path

import cv2
import numpy as np
from bank_field import fuse, normalize, samples, write_field
from basin_color import coating, raster, smooth
from basin_samples import DIR, P, cameras, dims, pixels, radial
from basin_surface import DEST, PITCH, crest
from depth import backproject, depth
from fit import fit
from scipy.ndimage import binary_erosion, gaussian_filter

# The two diffuse exposures in 83 and 84 anchor the appearance. The
# shorter exposures contribute finer texture on the wet rock and ledges.
GAIN = {83: 1.04, 84: 1.31, 106: 1.08, 23: 0.47, 114: 0.72}
LOSS = {83: 1.0, 84: 1.1, 106: 1.18, 23: 0.71, 114: 0.57}
CHECK = 68
OUT = Path("models/basin")
ORIGIN = [46.0, -5.0, 0.0]


def patches(model, surface, support):
    views = []
    static = surface[support > 0.14]
    for k in (*GAIN, CHECK):
        p = cameras()[k]
        w, h = dims(k)
        A = P(k, p)
        q = static @ A[:, :3].T + A[:, 3]
        xy = q[:, :2] / q[:, 2:]
        l, t = np.maximum(xy.min(axis=0).astype(int) - 27, 0)
        r, b = np.minimum(xy.max(axis=0).astype(int) + 27, [w, h])
        A[:2] -= np.array([[l], [t]]) * A[2]
        A = A.astype("f")
        j, i = np.mgrid[t:b, l:r].astype("f")
        xy = radial(k, p, np.dstack((i + 0.5, j + 0.5))).astype("f")
        rgb = cv2.remap(pixels(k), xy - 0.5, None, cv2.INTER_LINEAR)[:, :, ::-1]
        red, g, blue = rgb.astype("f").transpose(2, 0, 1)
        grey = 0.27 * red + 0.55 * g + 0.18 * blue
        dry = smooth(-5, 9, np.minimum(red - blue + 5, g - blue + 2))
        dry *= (
            smooth(193.0, 132.0, grey)
            * smooth(4.0, 19.0, grey)
            * smooth(154.0, 95.0, blue)
        )
        if k == 114:
            dry *= smooth(167, 176, 126.0 + (xy[:, :, 1] - h * 0.5) * 448.0 / w)
        dry = gaussian_filter(dry, 1.16)
        D = depth(model, A, int(r - l), int(b - t))
        e, n, z = backproject(A, D).transpose(2, 0, 1)
        good = (
            (D < 120.0)
            & (e > 49.1)
            & (e < 62.5)
            & (z > 2.55)
            & (n > -0.69)
            & (n < 10.69)
            & (z < crest(n) - 0.034)
        )
        # Remove zones intermittently obscured by bright veils over rock.
        good &= ~((z > 5.74) & (n > 6.55) & (n < 7.68) & (red < blue + 8))
        good &= ~((n > 2.66) & (n < 3.83) & (z < 8.12) & (g < blue + 26))
        mask = dry * binary_erosion(good, iterations=3)
        ref = np.dstack([coating(k, rgb), mask]).astype("f")
        views.append(dict(key=k, M=A, ref=ref, depth=D))
        print("camera", k, D.shape, np.count_nonzero(mask > 0.35), flush=True)
    return views


def balance(frame, splats):
    """Remove slow variations of incident light on the training exposures.

    The winter and summer views are several years apart. Estimate a broad
    illumination residual against the fused colour on mutually visible
    rock, avoiding air, empty areas and glints. The test image is untouched.
    """
    from orthomosaic import blur

    alpha = splats[:, :, 3:]
    ref = frame[:, :, :3]
    error = ref - splats[:, :, :3] / np.maximum(0.67, alpha)
    weight = frame[:, :, 3] * smooth(0.71, 0.96, alpha[:, :, 0])
    weight /= 1.0 + (np.linalg.norm(error, axis=2) * 3.8) ** 2
    residual = blur(error * weight[:, :, None], 12.0)
    residual /= blur(weight, 12.0)[:, :, None] + 0.021
    ref[:] = np.clip(ref - 0.86 * np.clip(residual, -0.18, 0.18), 0.02, 0.81)


def init(density):
    cv2.setNumThreads(3)
    geo, G, support = raster(density)
    G = G.astype("f")
    geo[:, :, 2] = np.minimum(geo[:, :, 2], crest(geo[:, :, 1]))
    views = patches(geo, G, support)
    dv, du = np.gradient(G, axis=(0, 1))
    face = normalize(np.cross(dv, du))
    normal = normalize(0.42 * face + 0.58 * gaussian_filter(face, (1.05, 1.05, 0)))
    rgb, coverage = fuse(G, normal, views, GAIN)
    _, n, h = G.transpose(2, 0, 1)
    keep = (
        (coverage > 0.969)
        & (support > 0.163)
        & (n > -0.62)
        & (n < 10.65)
        & (h > 2.79)
        & (h < crest(n) - 0.049)
    )
    return samples(
        G,
        normal,
        du,
        dv,
        coverage,
        rgb,
        keep,
        PITCH / density,
        True,
        views,
        LOSS,
        DIR,
        balance,
    )


def pack(minimum=1.36):
    data = np.load(OUT / "layer.npz")["splats"]
    sample = np.load(DIR / "sample.npz")
    normal, confidence = sample["n"], sample["visibility"]
    if len(data) != len(normal):
        raise ValueError("Mixed lower basin caches")
    _, n, h = data[:, :3].T
    alpha = (
        data[:, 6]
        * smooth(-0.52, 0.15, n)
        * smooth(10.58, 9.91, n)
        * smooth(2.74, 4.49, h)
    )
    alpha *= smooth(0.04, 0.31, crest(n) - h) * smooth(0.93, 2.47, confidence)
    keep = np.all(np.isfinite(data), axis=1) & (confidence > minimum)
    credit = json.loads((DEST / "piers.json").read_text())["credit"]
    write_field(data, normal, alpha, keep, ORIGIN, credit, DEST / "pier-field.json")


if __name__ == "__main__":
    import sys

    if sys.argv[1] != "pack":
        fit("basin", int(sys.argv[2]), init(int(sys.argv[1])))
        pack()
    else:
        pack(*map(float, sys.argv[2:]))
