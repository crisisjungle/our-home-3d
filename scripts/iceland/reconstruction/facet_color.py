"""Fuse dry static details on the actual east face of Kirkjufellsfoss.

Only a common material is estimated. At flight time it receives the
current sunlight, shadow and wetness. The broad tone uses all visible
training cameras. The finest texture octave favours sharper direct views
so the same lichen does not appear twice at long-baseline transitions.
No spray, people, platform, image of the sky or water is projected.
"""

import cv2
import numpy as np
from banks import smooth
from chute_cloud import image
from depth import backproject, centre, triangle_depth
from elbow import mesh
from elbow_color import albedo, chart, surface
from elbow_color import project as base_project
from elbow_splats import frames as originals
from facet_views import DIR, cameras, distort, margin
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter


# Correct neutral rock, retaining warm streaks and yellow/white lichens.
def pigment(k, t):
    if k == 32:
        col = t * (np.array([1.08, 1.051, 0.967], "f") / 255.0)
    elif k == 99:
        col = 0.014 + t * (np.array([0.97, 1.046, 1.196], "f") / 255.0)
    else:
        return albedo(k, t)
    return np.clip(col, 0.026, 0.946)


SOURCES = {32: (410, 817, 1246, 1878), 99: (-94, 2008, 661, 3457)}
GAIN = {76: 1.14, 135: 0.98, 84: 0.37, 145: 1.27, 32: 2.84, 99: 3.46}


def load_model(model):
    fixed = originals(model)
    out = fixed[:-1]
    for k, (x, y, r, b) in SOURCES.items():
        rows, cols = b - y, r - x
        p = cameras()[k].copy()
        p[:2] -= np.array([[x], [y]]) * p[2]
        p = p.astype("f")
        j, i = np.mgrid[y:b, x:r]
        st = (
            distort(k, np.stack([i + 0.5, j + 0.5], 2).reshape(-1, 2))
            .reshape(rows, cols, 2)
            .astype("f")
        )
        rgb = cv2.remap(image(k), st - 0.5, None, cv2.INTER_CUBIC)[:, :, ::-1]
        d = triangle_depth(model, p, cols, rows)
        e, n, h = backproject(p, d).transpose(2, 0, 1)
        good = (
            (d < 169.0)
            & (n > -18.51)
            & (n < -11.34)
            & (e > 1.5)
            & (e < 4.75)
            & (h > 13.4)
            & (h < 20.58)
        )
        conf = smooth(3.1, 13.8, margin(k, st)) * binary_erosion(good, iterations=2)
        ref = np.dstack([pigment(k, rgb), conf]).astype("f")
        out.append({"key": k, "M": p, "ref": ref, "depth": d})
    out.append(fixed[-1])
    return out


def limit(k, p):
    if k == 145:
        return smooth(-14.41, -12.71, p[..., 1])
    if k in SOURCES:
        return (
            smooth(-18.14, -17.56, p[..., 1])
            * smooth(-11.44, -11.96, p[..., 1])
            * smooth(13.88, 14.21, p[..., 2])
        )
    return 1.0


def blur(rgb, radius):
    return cv2.GaussianBlur(rgb, (0, 0), radius)


def gather(views, p, n):
    total = np.zeros(p.shape[:2], "f")
    fine = np.zeros_like(total)
    image = np.zeros_like(p)
    high = np.zeros_like(p)
    best = np.zeros_like(total)
    for v in views[:-1]:
        k, A = v["key"], v["M"]
        ray = centre(A) - p
        norm = np.linalg.norm(ray, axis=-1)
        cos = np.sum(n * ray, axis=-1) / norm
        q = p @ A[:, :3].T + A[:, 3]
        st = (q[..., :2] / q[..., 2:] - 0.5).astype("f")
        d = cv2.remap(v["depth"], st, None, cv2.INTER_NEAREST)
        obs = cv2.remap(v["ref"], st, None, cv2.INTER_CUBIC)
        exposure = smooth(0.087, 0.009, abs(q[..., 2] - d)) * np.clip(
            obs[..., 3], 0.0, 1.0
        )
        exposure *= smooth(0.096, 0.67, cos) * limit(k, p)
        if k == 145:
            exposure *= smooth(-0.125, 0.49, n[..., 1])
        # Larger footprint and better incidence for fine lichen detail.
        # Keep high frequency contributions local even in steep relief.
        scale = GAIN[k] * exposure**1.92
        best = np.maximum(best, exposure)
        detail = scale**2.87
        raw = obs[:, :, :3]
        low = blur(raw, 2.74)
        band = raw - low
        image += low * scale[..., None]
        total += scale
        high += band * detail[..., None]
        fine += detail
        print("material", k, int(np.count_nonzero(exposure > 0.34)))
    rgb = image / np.maximum(0.0007, total[..., None])
    band = high / np.maximum(0.00015, fine[..., None])
    return np.clip(rgb + 1.52 * band, 0.019, 0.97), best


def pack(rgb, weight):
    dist, ids = distance_transform_edt(weight < 0.116, return_indices=True)
    rgb = rgb.copy()
    rgb[dist > 0] = rgb[tuple(ids)][dist > 0]
    raw = np.dstack([rgb[:, :, ::-1], weight])[::-1]
    return np.rint(np.clip(raw, 0.0, 1.0) * 255).astype("u1")


def paint():
    cv2.setNumThreads(4)
    g = chart()
    p, n, border = surface(g, (g.shape[0] - 1) * 9, (g.shape[1] - 1) * 9)
    _e, y, h = p.transpose(2, 0, 1)
    region = (
        smooth(-19.14, -17.31, y)
        * smooth(-10.68, -11.61, y)
        * smooth(11.97, 13.53, h)
        * border
    )
    faces = mesh()
    front, w = base_project(p, n, faces)
    flank, v = gather(load_model(faces), p, n)
    direct = smooth(0.011, 0.52, gaussian_filter(w, 1.24)) * region
    oblique = smooth(0.011, 0.52, gaussian_filter(v, 1.24)) * region
    # Preserve a common slow falloff across the stone. Keep some
    # low-frequency chroma in the two views to retain the iron stains.
    low = blur(front, 6.72)
    high = blur(flank, 6.72)
    both = np.minimum(direct, oblique)
    support = smooth(0.48, 0.93, blur(both, 7.6))[..., None]
    bias = np.clip(high - low, -0.115, 0.115) * support
    a = (
        front
        + 0.87 * (front - blur(front, 1.61))
        + 0.22 * (front - blur(front, 4.47))
        + 0.14 * bias
    )
    b = flank - 0.19 * bias
    main = pack(a, direct)
    side = pack(b, oblique)
    # Remove transparent texels only. No new texture unit or draw call.
    l = main[:1424, 144:1680]
    r = side[:1424, 224:1568]
    for original, cut in [(main, l), (side, r)]:
        if np.count_nonzero(original[:, :, 3]) != np.count_nonzero(cut[:, :, 3]):
            raise ValueError("Coverage outside compact chart")
    atlas = np.hstack([l, r])
    path = DIR / "paired.webp"
    if not cv2.imwrite(str(path), atlas, [cv2.IMWRITE_WEBP_QUALITY, 95]):
        raise ValueError(path)
    print("shape,bytes", atlas.shape, path.stat().st_size)


if __name__ == "__main__":
    paint()
