"""North ambulatory organ. Fit the 2007 candelabrum photo separately
from the walkthrough video. Generate one rights-cleared photo comparison.
The local camera faces south. Its axes are (112-X, Y, -Z).
"""

from pathlib import Path
import sys, hashlib, json
import cv2 as cv
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
root = Path(sys.argv[1])
qa = root / "milan/northOrgan"
qa.mkdir(exist_ok=True)
sys.path.insert(0, str(here.parent / "ambulatory"))
from visconti import project

# The lights below are aids to camera registration only. They are
# not used to estimate absolute heights of modern work on the case.
measurements = []


def mark(xyz, px, w, label):
    measurements.append((xyz, px, w, label))


for y, u, v in [
    (584, 427, 1063),
    (506, 438, 899),
    (429, 444, 742),
    (307, 456, 513),
    (196, 465, 315),
    (75, 474, 138),
    (39, 475, 60),
]:
    mark([14.4, 0.966 + 4 / 632 * (704 - y), 29.5], [u, v], 9, "shaft")
for x, y, s, pair in [
    (257, 265, 1.04, [2, 381, 958, 350]),
    (166, 162, 0.80, [180, 240, 777, 199]),
    (81, 89, 0.69, [332, 137, 619, 110]),
]:
    for n in range(2):
        mark(
            [
                14.4 + (2 * n - 1) * x * 4 / 632,
                0.966 + 4 / 632 * (704 - y) + s * 0.158,
                29.5,
            ],
            pair[n * 2 : n * 2 + 2],
            14,
            "cup",
        )
for x, y, d, u, v in [
    (14.4, 29.46, -38.4, 643, 623),
    (14.4, 40.016, -38.4, 642, 456),
    (14.4, 21.62, -43.65, 644, 740),
    (14.4, 12.84, -43.65, 645, 864),
    (9.74, 29.46, -38.4, 568, 623),
    (19.06, 29.46, -38.4, 715, 623),
]:
    mark([x, y, d], [u, v], 8, "south")
# Half-width coordinates in the original plate. The far left crop makes
# the lintel and pillar less certain than the illuminated round window.
for label, xyz, px, w in [
    ("oculus", [2.10, 5.829, 11.524], [14.0, 786.0], 2.4),
    ("foot", [3.36, 9.734, 11.609], [92.0, 595.0], 8),
    ("rail", [4.141, 8.405, 12.648], [104.0, 649.0], 6),
    ("edge", [4.11, 7.094, 12.61], [98.0, 707.0], 6),
]:
    mark(xyz, px, w, label)
XYZ = np.array([q[0] for q in measurements])
xy = np.array([q[1] for q in measurements])
weights = np.array([q[2] for q in measurements])[:, None]


def errors(p):
    return project(p, XYZ) - xy


def loss(p):
    e = [*(errors(p) / weights).ravel()]
    # Tangents to the two projecting rings on the pulpit.
    for h, r, le, ri in [
        (6.122, 2.513, [86, 792], [287, 810]),
        (4.855, 2.42, [80, 840], [277, 863]),
        (8.93, 2.824, [104, 654], [302, 696]),
    ]:
        a0 = np.arctan2(p[2] - 9.6, p[0] - 4.8)
        da = np.arccos(r / np.hypot(p[2] - 9.6, p[0] - 4.8))
        a = np.r_[a0 + da, a0 - da]
        view = project(
            p,
            np.stack(
                [4.8 + r * np.cos(a), np.full_like(a, h), 9.6 + r * np.sin(a)], axis=1
            ),
        )
        e.extend((view[view[:, 0].argmin()] - le) / 14)
        e.extend((view[view[:, 0].argmax()] - ri) / 14)
    e.extend([(p[1] - 1.59) / 0.28, (p[7] - 480) / 20, (p[8] - 722) / 20, p[9] / 0.06])
    return e


def study():
    p0 = np.array([15.02, 1.831, 32.866, 0.16, 0.24, 0.043, 1178, 480, 722, -0.035])
    p = least_squares(loss, p0, loss="soft_l1").x
    err = np.linalg.norm(errors(p), axis=1)
    detail = {
        "resolution": [960, 1445.5],
        "projection": p.round(8).tolist(),
        "all_median_px": float(np.median(err).round(4)),
        "organ_residuals_px": {
            row[-1]: float(q.round(4)) for row, q in zip(measurements[-4:], err[-4:])
        },
    }
    page = json.loads((here.parent / "plates.json").read_text())["can60L"]
    path = root / "reference/can60L.jpg"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == page["sha256"]
    # These are observed pixels in IMG 6849, not a perspective rendering
    # of the historical watercolor. Keep them at native resolution.
    raw = cv.imread(str(path))
    assert raw.shape[:2] == (2891, 1920)
    # The lit aperture can be isolated in the original image, away from
    # the much brighter lectern and candle fixture. Project the convex
    # boundary on the recessed north reveal, at D=11.517 m. Repeat with
    # different levels to expose the uncertainty of the dark rim.
    matrix = Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    f, cx, cy = np.array(p[6:9]) * 2
    circles = []
    for threshold in [35, 45, 55, 60]:
        iy, ix = np.where(raw[1525:1619, :60].mean(axis=2) > threshold)
        ideal = (np.stack([ix, iy + 1525], 1) - [cx, cy]) / [f, -f]
        xy = ideal.copy()
        for _ in range(3):
            xy = ideal / (1 + p[9] * (xy * xy).sum(axis=1, keepdims=True))
        rays = np.c_[xy, -np.ones(len(xy))] @ matrix.T
        points = p[:3] + rays * (11.517 - p[2]) / rays[:, 2:]
        hull = cv.convexHull(np.float32(points[:, :2]))
        center, axes, angle = cv.fitEllipse(hull)
        circles.append([threshold, *center, *axes])
    detail["oculus_threshold_u_h_width_height"] = np.array(circles).round(5).tolist()
    assert 0.485 < np.mean(np.array(circles)[:, 3:]) < 0.516
    print(detail)
    (here / "plate.json").write_text(json.dumps(detail, indent=2) + "\n")
    left, top, w, h = 10, 1000, 467, 764
    K = np.array([[f, 0, cx], [0, f, cy], [0, 0, 1.0]])
    target = K.copy()
    target[:2, 2] -= [left, top]
    uv = cv.initUndistortRectifyMap(
        K, np.r_[p[9], 0.0, 0.0, 0.0], None, target, (w, h), cv.CV_32FC2
    )[0]
    assert uv.min() > 1 and np.all(uv < [1918, 2889])
    src = cv.remap(raw, uv, None, cv.INTER_CUBIC)
    # The photograph is dark. Give the frame a monotone gamma lift,
    # applying the same curve in each channel.
    bright = cv.LUT(
        src, np.uint8(np.clip(244.0 * (np.arange(256) / 169.0) ** 0.629, 0, 255))
    )
    shot = "northCandleStudy"
    assert cv.imwrite(str(qa / (shot + ".jpg")), bright, [1, 95])
    basis = np.diag([-1.0, 1.0, -1.0])
    R = basis @ Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    eye = np.array([112.0, 0, 0]) + basis @ p[:3]
    title = "北琴右缘 · 透光圆窗"
    read = "沿圆窗的黑色横格往上看，外挑的石栏和金色柱脚在烛枝下方。右边的金色圆台是讲道台。"
    camera = {
        "eye": eye.round(8).tolist(),
        "target": (eye - 10 * R[:, 2]).round(8).tolist(),
    }
    stat = "取自 2007 年烛台照片的左缘，已提亮暗部并校正镜头。只核对右端。琴箱高处、石托纹饰及遮挡处仍有估算。画门按较新的实拍开度，未复原画面。"
    options = {
        "camera": camera,
        "roll": float(p[5]),
        "fov": round(float(np.degrees(2 * np.arctan(h * 0.5 / f))), 7),
        "hShift": round(1 - 2 * (cx - left + 0.5) / w, 8),
        "shift": round(1 - 2 * (cy - top + 0.5) / h, 8),
        "stat": stat,
        "returnToView": True,
    }
    pair = {
        "key": shot,
        "index": 291,
        "title": title,
        "read": read,
        "photo": "milan/northOrgan/" + shot + ".jpg",
        "credit": {k: page[k] for k in ("author", "license", "page", "terms")},
        "frame": [w, h],
        "options": options,
    }
    (here / "pairs.json").write_text(
        json.dumps([pair], ensure_ascii=False, indent=2) + "\n"
    )


if __name__ == "__main__":
    study()
