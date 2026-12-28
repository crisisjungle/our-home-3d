"""Fuse the oblique static samples onto the actual browser triangles.

CC BY-SA 4.0. The input observations, materials and pigment data are
independent of the lighting program. 24 and 83 are not colour sources.
Use the same masking and radiometric convention for the splat objective.
"""

import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from alcove_match import IMAGES, check
from banks import smooth
from depth import triangle_depth, visibility
from elbow import DIMS, MODELS, OUT, WEB, P, mesh
from pool_views import warp
from scipy.ndimage import distance_transform_edt, gaussian_filter

TOWN = Path("work/town")
# No deck, people, spray, rails or moving water. Pixel outlines are
# conservative. The four photographs contain different vegetation.
BORDERS = {
    # The 2025 photograph sees the north side of the flake. A narrow
    # stripe of falling water at its foot is outside this polygon.
    145: np.array(
        [
            [3499, 954],
            [3620, 932],
            [3743, 978],
            [3803, 1013],
            [3854, 1085],
            [3961, 1139],
            [3930, 1206],
            [3912, 1266],
            [3886, 1329],
            [3857, 1376],
            [3812, 1479],
            [3778, 1582],
            [3693, 1574],
            [3661, 1514],
            [3541, 1464],
            [3493, 1331],
        ]
    ),
    76: np.array(
        [
            [50, 68],
            [158, 58],
            [254, 98],
            [373, 119],
            [530, 146],
            [622, 172],
            [688, 200],
            [718, 222],
            [736, 291],
            [730, 336],
            [748, 409],
            [744, 449],
            [767, 472],
            [804, 530],
            [792, 557],
            [804, 595],
            [777, 622],
            [779, 682],
            [775, 809],
            [761, 832],
            [623, 874],
            [450, 935],
            [398, 943],
            [379, 849],
            [363, 722],
            [341, 625],
            [356, 560],
            [318, 493],
            [293, 451],
            [267, 403],
            [238, 383],
            [168, 340],
            [121, 322],
            [75, 288],
        ]
    )
    + [320, 1360],
    135: np.array(
        [
            [4, 1281],
            [138, 1310],
            [259, 1344],
            [412, 1297],
            [601, 1331],
            [741, 1337],
            [908, 1389],
            [1083, 1437],
            [1196, 1487],
            [1240, 1579],
            [1312, 1611],
            [1306, 1721],
            [1353, 1787],
            [1325, 1899],
            [1302, 2076],
            [1271, 2156],
            [1236, 2345],
            [1167, 2542],
            [1032, 2664],
            [776, 2676],
            [611, 2604],
            [285, 2531],
            [105, 2452],
            [3, 2433],
        ]
    ),
    84: np.array(
        [
            [1135, 1675],
            [1257, 1669],
            [1381, 1661],
            [1557, 1706],
            [1620, 1744],
            [1761, 1776],
            [1892, 1816],
            [1989, 1873],
            [1974, 1945],
            [1924, 2013],
            [1891, 2103],
            [1654, 2103],
            [1468, 2094],
            [1408, 2031],
            [1392, 1984],
            [1241, 1944],
            [1160, 1903],
        ]
    ),
}


def source(k):
    image = cv2.imread(str(check(*IMAGES[k])))
    w, h = DIMS[k]
    assert image.shape == (h, w, 3)
    mask = np.zeros((h, w), np.uint8)
    cv2.fillPoly(mask, [BORDERS[k].astype("i4")], 1)
    border = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    return image[:, :, ::-1], border


def albedo(k, color):
    a = np.asarray(color, dtype=np.float32) / 255.0
    if k == 76:
        a = a * np.array([0.94, 1.0, 1.095], "f")
        a = 0.041 + 0.956 * np.power(a, 0.858)
    elif k == 135:
        a = a * np.array([0.96, 1.035, 1.13], "f")
        a = 0.034 + 1.83 * a - 0.53 * a * a
    elif k == 84:
        a = a * np.array([1.22, 1.165, 1.158], "f") + 0.049
    elif k == 145:
        a = a * np.array([1.059, 1.0, 0.923], "f") * 0.907 + 0.033
    return np.clip(a, 0.035, 0.955)


def surface(grid, ny, nx):
    # Exact position on the correct diagonal. Use filtered normals only
    # in the image selection weights, never in the depth test.
    sy, sx = grid.shape[:2]
    j, i = np.mgrid[:ny, :nx].astype("f")
    u = (i + 0.5) * ((sx - 1) / nx)
    v = (j + 0.5) * ((sy - 1) / ny)
    x = u.astype(int)
    y = v.astype(int)
    a = grid[y, x]
    b = grid[y, x + 1]
    c = grid[y + 1, x]
    d = grid[y + 1, x + 1]
    du = (u - x).astype("f")[:, :, None]
    dv = (v - y).astype("f")[:, :, None]
    p = (
        a
        + du * (b - a)
        + dv * (c - a)
        + np.maximum(du + dv - 1.0, 0.0) * (d + a - b - c)
    )
    # Match interpolated vertex normals at the material seam.
    dy, dx = np.gradient(gaussian_filter(grid, (1.17, 1.17, 0)), axis=(0, 1))
    face = np.cross(dx, dy)
    if np.nanmedian(face[:, :, 0]) < 0:
        face = -face
    n = cv2.remap(face, u, v, cv2.INTER_LINEAR)
    n /= np.maximum(1.0e-8, np.linalg.norm(n, axis=-1, keepdims=True))
    border = smooth(0.0, 2.5, np.minimum.reduce([u, v, sx - 1 - u, sy - 1 - v]))
    return p, n, border


def write(name, rgb, valid):
    dist, ids = distance_transform_edt(valid < 0.12, return_indices=True)
    rgb[dist > 0] = rgb[tuple(ids)][dist > 0]
    raw = np.rint(np.clip(np.dstack((rgb, valid))[::-1], 0.0, 1.0) * 255).astype("u1")
    tmp = OUT / (name + ".png")
    if not cv2.imwrite(
        str(tmp), raw[:, :, [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 1]
    ):
        raise ValueError("material buffer failed")
    try:
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-q",
                "94",
                "-m",
                "6",
                "-alpha_q",
                "93",
                "-o",
                str(WEB / (name + ".webp")),
                str(tmp),
            ],
            check=True,
        )
    finally:
        tmp.unlink()
    print(
        name,
        "texels",
        np.count_nonzero(valid > 0.22),
        "bytes",
        (WEB / (name + ".webp")).stat().st_size,
        flush=True,
    )


def infill():
    """A tile of stone grain from dry surfaces, for unobserved faces.

    Only the fine relief and pigment of this material are used. They are
    not labelled as observed albedo or further camera correspondences.
    """
    # The central dry block is entirely inside each of these rectangles.
    raws = []
    for k, x, y, w in ((135, 291, 1530, 882), (76, 628, 1601, 400)):
        raw = cv2.imread(str(check(*IMAGES[k])))[y : y + w, x : x + w, ::-1]
        a = cv2.resize(albedo(k, raw), (960, 960), interpolation=cv2.INTER_LANCZOS4)
        mono = np.mean(a, axis=-1, keepdims=True)
        broad = cv2.GaussianBlur(mono, (0, 0), 23.0)[:, :, None]
        # Remove broad exposure differences between the two dates.
        a = (a + 0.018) * np.clip(0.286 / (broad + 0.019), 0.55, 2.05)
        raws.append(a)
    rgb = 0.735 * raws[0] + 0.265 * raws[1]
    rgb += 0.25 * (raws[1] - cv2.GaussianBlur(raws[1], (0, 0), 4.3))
    # The top/bottom and left/right strips overlap across the texture
    # boundary. Sample triplanarly at runtime, away from planar UV seams.
    for _ in range(2):
        a = rgb[:-160].copy()
        a[:160] += smooth(160.0, 0.0, np.arange(160))[:, None, None] * (
            rgb[-160:] - a[:160]
        )
        rgb = a.transpose(1, 0, 2).copy()
    write("fissures", rgb, np.ones(rgb.shape[:2], "f"))


def chart():
    dims = json.loads((TOWN / "elbow.json").read_text())
    return np.fromfile(TOWN / "elbow.bin", dtype="<f4").reshape(
        dims["height"], dims["width"], 3
    )


def returned():
    dims = json.loads((WEB / "alcove.json").read_text())
    g = np.fromfile(TOWN / "alcove.bin", dtype="<f4").reshape(dims["ny"], dims["nx"], 6)
    g = g[: dims["front"] + 1, :, :3][:, :, [0, 2, 1]].copy()
    g[:, :, 0] *= -1
    return g


def project(p, n, triangles, views=(84, 135, 76, 145)):
    best = np.zeros(p.shape[:2], "f")
    rgb = np.zeros_like(p)
    count = np.zeros_like(best)
    for k in views:
        image, margin = source(k)
        w, h = DIMS[k]
        A = P[k].astype("f")
        z = triangle_depth(triangles, A, w, h)
        occ, x, y = visibility(p, n, A, z, epsilon=0.086)
        # Restore lens distortion in sensor space only.
        if k in MODELS:
            x, y = warp(k, MODELS[k], np.dstack((x, y))).astype("f").transpose(2, 0, 1)

        def grab(a):
            return cv2.remap(a, x - 0.5, y - 0.5, cv2.INTER_LINEAR)

        mask = smooth(3.5, 23.0, grab(margin))
        weight = smooth(0.022, 0.791, occ) * mask
        if k == 145:
            weight *= smooth(-14.1, -12.69, p[:, :, 1]) * smooth(
                -0.02, 0.44, n[:, :, 1]
            )
        color = albedo(k, grab(image))
        # The direct view covers the dark eastern recess. The June view is
        # much sharper on the lichen. Limit fall-back to the distant view
        # where the oblique views give an unambiguous observation.
        gain = {84: 0.28, 135: 1.0, 76: 2.42, 145: 1.93}[k]
        strength = weight**2 * gain
        rgb += color * strength[:, :, None]
        count += strength
        best = np.maximum(best, weight * (0.79 if k == 84 else 1.0))
        print(k, "projected support", np.count_nonzero(weight > 0.27), flush=True)
    rgb /= np.maximum(1.0e-7, count[:, :, None])
    return rgb, best


def paint():
    cv2.setNumThreads(3)
    tris = mesh()
    g = chart()
    p, n, border = surface(g, (g.shape[0] - 1) * 9, (g.shape[1] - 1) * 9)
    rgb, weight = project(p, n, tris)
    e, y, h = p.transpose(2, 0, 1)
    region = (
        smooth(-19.14, -17.31, y) * smooth(-10.68, -11.61, y) * smooth(11.97, 13.53, h)
    )
    # Extend through tiny uncovered triangles but not across the outline
    # of a cliff or the intersection with the upper turf.
    valid = smooth(0.011, 0.52, gaussian_filter(weight, 1.24)) * border * region
    write("elbow", rgb, valid)


def shoulder(grid, rgb, valid):
    # Only the wing of the return that actually faces the other camera
    # participates in this blend. Leave the north-facing detail intact.
    g = grid[: valid.shape[0] // 6 + 1, :128]
    ny = valid.shape[0]
    nx = (g.shape[1] - 1) * 6
    p, n, border = surface(g, ny, nx)
    v, cover = project(p, n, mesh(), (135, 76))
    amount = smooth(-20.23, -17.36, p[:, :, 1]) * smooth(0.039, 0.62, n[:, :, 0])
    amount *= border * smooth(0.021, 0.74, cover)
    rgb[:, :nx] += (v - rgb[:, :nx]) * amount[:, :, None]
    valid[:, :nx] = np.maximum(valid[:, :nx], amount)


if __name__ == "__main__":
    infill()
    paint()
