"""Fit the actual pinhole camera used by pilot.observe and the album.

A separate model is used to rectify textures. The figures exported here
are distances between corresponding points within the album frame, using
neither a calibrated distortion shader nor a projective view correction.
"""

import json
from math import atan, cos, degrees, sin, tan

import numpy as np
from calibrate import obs, proj
from damasceno import BARS, CLINICIANS
from plates import HERE
from scipy.optimize import least_squares

FRAMES = (
    (
        "teclaSouth",
        "tr19",
        (963, 680),
        "从南侧看圣德格拉祭坛",
        "看四根赭色石柱之间的间距，再将分界线移到中央女圣人和两头狮子。柱身和浮雕取自同一摄影师拍的两张祭坛实照。",
    ),
    (
        "teclaFront",
        "tr20",
        (1100, 862),
        "圣德格拉与狮子",
        "沿着栏杆上沿向上看，比较两侧立像、托架和狮子的起伏。浮雕的深度根据实拍推算，围栏后的暗部仍有差异。",
    ),
    (
        "damasceno",
        "hime2",
        (672, 896),
        "圣若望·达玛森的故事窗",
        "沿三列彩窗看横杆高度。两侧的小尖拱比中央低一格。玻璃颜色参考修复前后的不同影像，过曝和遮住的画面只能辨别部分色块。",
    ),
    (
        "physicians",
        "hime3",
        (896, 672),
        "彩窗中的六位医师",
        "先看左右两对肖像，再向上看中央一对。实拍也用于制作彩窗，石花格厚度和铅条在近处仍有差异。",
    ),
)


def landmarks(i, alignment):
    if i < 2:
        return [(obj, xy[i]) for _, obj, _, xy in obs(alignment["measures"]) if xy[i] is not None]
    rows = []
    for k, *heights in BARS:
        for j, y in enumerate(heights):
            if y is None:
                continue
            x = (267 - 0.039 * y, 334 - 0.008 * y, 401 + 0.0233 * y)[j]
            rows.append((j - 1, k * 1.14, x, y))
    return [
        ((u * 3.04 / 3, 5.476 + h, 0.041), (x, y)) for u, h, x, y in (rows if i == 2 else CLINICIANS)
    ]


def fit(i, frame, source, alignment):
    key, _, size, title, read = frame
    w, h = np.array(source["size"]) / (2 if i < 2 else 1)
    scale = size[0] / w
    assert abs(size[1] - h * scale) < 1e-4
    points = landmarks(i, alignment)
    initial = np.array(
        alignment["cams"][i][:9]
        if i < 2
        else [1.91, 1.628, 11.41, 0.03, 0.743, -0.023, 1300 if i == 2 else 3450, w * 0.5, h * 0.5]
    )

    def delta(p):
        c = [*p, 0, 1, 0, 0, 0]
        return np.array([np.subtract(proj(c, *obj), xy) for obj, xy in points])

    def residual(p):
        priors = (
            (p - initial)
            * 2.6
            / [1.55, 0.095, 4.65, 0.15, 0.15, 0.057, initial[6] * 0.373, 0.081 * w, 0.081 * h]
        )
        return np.r_[delta(p).ravel(), priors]

    # Keep the two telephoto lenses clear of the chapel enclosure. The
    # principal point may shift when a source is cropped or straightened.
    result = least_squares(
        residual,
        initial,
        bounds=(
            [-4 if i < 2 else 1.823, 1.477, 5.0, -1.5, 0.0, -0.245, 210, 0.207 * w, 0.207 * h],
            [4.0, 1.79, 16.45 if i < 2 else 15.88, 1.5, 1.5, 0.245, 9800, 0.793 * w, 0.793 * h],
        ),
    )
    assert result.success
    x, eye_y, d, yaw, pitch, roll, f, cx, cy = result.x
    rms = scale * np.sqrt(np.mean(np.sum(delta(result.x) ** 2, axis=1)))
    eye = [116.8 - d, eye_y, (-24 if i < 2 else -34.303) + x]
    target = np.add(eye, [cos(yaw), tan(pitch), sin(yaw)])
    author = source["author"] + (" · © 2006" if i > 1 else "")
    print(key, len(points), round(float(rms), 3), np.round(eye, 4))
    stat = f"按 {size[0]} 像素宽的画面计算，{len(points)} 个标记点的拟合均方根偏差为 {rms:.2f} 像素。"
    return {
        "key": key,
        "title": title,
        "read": read,
        "photo": "milan/tecla/" + source["file"],
        "credit": {"author": author, "license": source["license"], "page": source["url"]},
        "frame": size,
        "options": {
            "camera": {"eye": np.round(eye, 8).tolist(), "target": np.round(target, 8).tolist()},
            "fov": round(degrees(2 * atan(h * 0.5 / f)), 8),
            "roll": round(float(roll), 8),
            "hShift": round(float(1 - 2 * cx / w), 8),
            "shift": round(float(1 - 2 * cy / h), 8),
            "stat": stat,
        },
    }


def album():
    alignment = json.loads((HERE / "alignment.json").read_text())
    sources = json.loads((HERE / "sources.json").read_text())
    return [fit(i, row, sources[row[1]], alignment) for i, row in enumerate(FRAMES)]


if __name__ == "__main__":
    (HERE / "pairs.json").write_text(json.dumps(album(), ensure_ascii=False, indent=2) + "\n")
