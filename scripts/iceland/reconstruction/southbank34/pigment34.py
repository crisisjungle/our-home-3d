"""Multi-view, visibility-tested pigment on the exact tilted 5 cm grid.

Leave the fourth *colour* camera (137) untouched except for evaluation.
Camera 35 contributes geometry only. The release does not include the
photo masks, water, or surround from any camera.
"""

import subprocess

import cv2
import numpy as np
from bank_field import fuse
from correspond import annotation
from depth import backproject, triangle_depth
from elbow_color import surface
from geometry34 import RIG, dims, full, image, radial
from relief34 import W, chart, mesh, smooth
from rig34 import matrices
from scipy.ndimage import distance_transform_edt, gaussian_filter

COLOUR = (83, 84, 68)
TEST = 137
TEST_POLYGON = [
    (58, 229),
    (125, 204),
    (213, 185),
    (349, 190),
    (393, 204),
    (409, 233),
    (414, 258),
    (465, 275),
    (470, 319),
    (455, 380),
    (467, 448),
    (447, 509),
    (253, 508),
    (152, 496),
    (83, 445),
    (84, 382),
]
GAIN = {
    83: ([1.02, 1.066, 1.12], [0.029, 0.034, 0.031]),
    84: ([1.064, 1.035, 1.08], [0.018, 0.019, 0.018]),
    68: ([0.912, 0.919, 0.987], [0.012, 0.013, 0.012]),
}
WEIGHT = {83: 1.58, 84: 1.0, 68: 0.55}


def mask(k):
    if k != TEST:
        a = annotation(k)
        result = np.uint8((a == 1) | (a == 3))
        # Exclude blades protruding from the foreground, especially the
        # streaks against the black recess on the right-hand exposure.
        if k in (84, 68):
            y = 370 if k == 84 else 90
            p = (
                [(0, 336), (115, 434), (194, 479), (293, 549), (402, 606)]
                if k == 84
                else [(0, 208), (360, 340), (478, 393), (621, 458), (760, 551)]
            )
            q = full(k, np.array(p + [(1000, 920), (0, 920)]) + [0, y])
            cv2.fillPoly(result, [np.rint(q - 0.5).astype("i")], 0)
        return result
    p = full(k, np.array(TEST_POLYGON) + [0, 315])
    out = np.zeros(dims(k)[::-1], "u1")
    cv2.fillPoly(out, [np.rint(p - 0.5).astype("i")], 1)
    return out


def albedo(k, rgb):
    c = rgb.astype("f") / 255.0
    if k == TEST:
        return c
    gain, black = GAIN[k]
    return np.clip(c * np.array(gain, "f") + np.array(black, "f"), 0.038, 0.79)


def frames(model, scale=1.0):
    out = []
    cameras = matrices()
    for k in (*COLOUR, TEST):
        region = mask(k)
        x, y, nx, ny = cv2.boundingRect(region)
        x0, y0 = max(x - 57, 0), max(y - 57, 0)
        width, height = np.rint([(x + nx + 57 - x0) * scale, (y + ny + 57 - y0) * scale]).astype(
            int
        )
        m = cameras[k].copy()
        m[:2] -= np.array([[x0], [y0]]) * m[2]
        m[:2] *= scale
        m = m.astype("f")
        j, i = np.mgrid[:height, :width].astype("f")
        xy = (
            radial(k, RIG[k], np.dstack([(i + 0.5) / scale + x0, (j + 0.5) / scale + y0])).astype(
                "f"
            )
            - 0.5
        )
        view = cv2.remap(image(k), xy, None, cv2.INTER_LINEAR)[:, :, ::-1]
        static = cv2.remap(region, xy, None, cv2.INTER_NEAREST)
        margin = cv2.distanceTransform(static, cv2.DIST_L2, 5)
        keep = smooth(3.1 * scale, 12.0 * scale, margin)
        # Long exposures of the stream let glints bleed across its edges.
        keep *= smooth(191.0, 125.0, np.min(view, axis=2).astype("f"))
        d = triangle_depth(model, m, width, height)
        loc = backproject(m, d)
        s, v, _ = chart(loc)
        keep *= smooth(-1.14, -0.93, s) * smooth(5.87, 5.55, s) * smooth(8.88, 8.59, v)
        keep *= smooth(2.31, 3.04, loc[:, :, 2])
        keep *= cv2.erode(np.uint8(d < 120), np.ones((3, 3), "u1"))
        ref = np.dstack([albedo(k, view), keep]).astype("f")
        print(k, "pixels", ref.shape, np.count_nonzero(keep > 0.5))
        out.append({"key": k, "M": m, "ref": ref, "depth": d})
    return out


def export(rgb, valid):
    # Pad invisible texels before compression and mipmap generation.
    dist, ids = distance_transform_edt(valid < 0.14, return_indices=True)
    rgb[dist > 0] = rgb[tuple(ids)][dist > 0]
    raw = np.rint(255 * np.clip(np.dstack([rgb[:, :, ::-1], valid])[::-1], 0.0, 1.0)).astype("u1")
    tmp = W / "sod.png"
    if not cv2.imwrite(str(tmp), raw, [cv2.IMWRITE_PNG_COMPRESSION, 1]):
        raise OSError("material")
    subprocess.run(
        [
            "cwebp",
            "-quiet",
            "-q",
            "96",
            "-m",
            "6",
            "-sharp_yuv",
            "-alpha_q",
            "91",
            str(tmp),
            "-o",
            str(W / "sod.webp"),
        ],
        check=True,
    )
    cv2.imwrite(str(W / "material.jpg"), np.uint8(raw[:, :, :3] * raw[:, :, 3:4].astype("f") / 255))


def project(size=1536):
    cv2.setNumThreads(3)
    grid, faces = mesh()
    views = frames(faces)
    # A full-res field even at grazing angles. Operate on the final
    # triangle diagonal so the capped corners do not swim.
    pts, n, edge = surface(grid.astype("f"), size, size)
    rgb, seen = fuse(pts, n, views, WEIGHT)
    print("coverage", np.count_nonzero(seen > 0.54), np.count_nonzero(seen > 1.3))
    conf = smooth(0.04, 0.47, seen) * edge
    visible = gaussian_filter(conf, 1.74)
    blurred = gaussian_filter(rgb * conf[:, :, None], (1.74, 1.74, 0))
    fill = blurred / np.maximum(0.012, visible[:, :, None])
    fine = rgb - gaussian_filter(rgb, (1.41, 1.41, 0))
    alpha = smooth(0.06, 0.83, conf)[:, :, None]
    rgb = fill + (rgb + 0.49 * fine * alpha - fill) * alpha
    quality = np.maximum(conf, smooth(0.16, 0.89, visible))
    fade = cv2.distanceTransform(np.uint8(quality > 0.08), cv2.DIST_L2, 5)
    # The boundary of a camera mask cannot turn into a seam in the
    # shaded undercut. The measured face above it keeps its sharper edge.
    shade = smooth(5.79, 3.67, pts[:, :, 2])
    quality *= smooth(0.1, 7.0 + 43.0 * shade, fade)
    r, g, b = rgb.transpose(2, 0, 1)
    moss = (
        smooth(0.016, 0.083, np.minimum(r, g) - b)
        * smooth(0.052, 0.21, g)
        * smooth(-0.098, -0.012, g - r)
    )
    seed = np.dstack([moss * quality, quality])
    reduced = cv2.resize(seed, (grid.shape[1], grid.shape[0]), interpolation=cv2.INTER_AREA)
    np.save(W / "brow.npy", np.rint(np.clip(reduced, 0.0, 1.0) * 255).astype("u1"))
    export(rgb, quality)


if __name__ == "__main__":
    project()
