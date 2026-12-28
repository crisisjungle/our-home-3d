"""Fit pinhole views for the live 3D album. These are training residuals,
not a survey, and do not include the nonlinear rectifier used on marble."""

import json
from math import atan, cos, degrees, sin, tan

import agnese
import busti
import numpy as np
from common import HERE, proj, read, snap
from glazing import H, K, W, master, registers
from scipy.optimize import least_squares

SHOTS = (
    (
        "agnesSouth",
        "tr26",
        "圣依搦斯祭坛的四根石柱",
        "先看四根彩石柱的柱础，再对齐两侧立像和中央浮雕。这张照片用于核对尺寸，柱面纹理取自另一组近照。栏杆和立像进深仍为推算。",
    ),
    (
        "agnesPanel",
        "tr27",
        "圣依搦斯殉道",
        "从两侧托架看到浮雕上方的天使。中央银灰色石面来自这张近照，浮雕的前后层次根据阴影与轮廓估算。",
    ),
    (
        "bustiFront",
        "pr11",
        "《圣母进殿》祭坛全景",
        "看栏杆、三角山花和上方的雕像，再比较背后的圣马丁窗。祭坛的立面比例参考《新年鉴》的测绘图。",
    ),
    (
        "bustiSteps",
        "pr9",
        "走上九级石阶的女孩",
        "女孩走向台阶顶端的祭司，左右两群人围在下方。照片也用于制作石面，阶梯有独立踏面，人物背部和衣褶依据轮廓近似。",
    ),
    (
        "martinTransept",
        "sg61",
        "圣马丁生平彩窗",
        "先看上半部三列连续画格，再看错层的先知像。玻璃取自多次实拍，祭坛和雕像遮住的下缘没有补画。",
    ),
    (
        "martinProphets",
        "sg22",
        "六位先知的窄窗",
        "这里的横杆不贯穿三列。左右两对先知像比中央一对低一格。实拍也用于制作玻璃表面，细铅条仍保留在影像中。",
    ),
    (
        "agnesFront",
        "chabe13",
        "圣依搦斯祭坛全景",
        "先看山花上方六尊雕像的姿态，再对齐铁栅的四根主柱。这张正面照也用于石材取样。栅栏后的祭台浮雕仅复现能够辨认的部分。",
    ),
)


def inputs(key, w, h):
    if key in ("sg61", "sg22"):
        rows = master() if key == "sg61" else registers()["sg22"]
        points = [([u * W / 3, 5.476 + k * H / K, 0.041], (x, y)) for u, k, x, y in rows]
        p = (
            [0.28, 1.614, 9.6, -0.044, 0.779, -0.019, 988, w * 0.5, h * 0.5]
            if key == "sg61"
            else [-0.67, 1.649, 10.75, 0.089, 0.717, -0.01, 3250, w * 0.5, h * 0.5]
        )
        return 34.303, p, points
    module = agnese if key.startswith(("tr", "chabe")) else busti
    rec = read(module.__name__ + ".json")
    i = module.NAMES.index(key)
    points = [
        (obj, xys[i]) for _, obj, _, xys in module.landmarks(rec["measures"]) if xys[i] is not None
    ]
    return 24 if module is agnese else 33.6, rec["views"][key]["lens"][:9], points


def pose(shot, ref):
    tag, key, title, intro = shot
    size = np.array(ref["size"], dtype=float)
    w, h = size * 832 / size.max()
    # All 2-D marks are in this original aspect with long edge=832.
    width, height = map(round, (w, h))
    z, p0, points = inputs(key, w, h)
    glass = key.startswith("sg")
    prior = np.array(p0)
    near = [-3, 1.43, 4.33, -0.97, 0.0, -0.24, 174, w * 0.264, h * 0.264]
    far = [3, 1.81, 15.83 if glass else 11.61, 0.97, 1.41, 0.24, 8100, 0.736 * w, 0.736 * h]

    def delta(p):
        lens = [*p, 0, 1, 0, 0, 0]
        return np.array([np.subtract(proj(lens, *obj), xy) for obj, xy in points])

    def residual(p):
        dev = [1.28, 0.123, 4.1 if glass else 1.9, 0.15, 0.16, 0.061, p0[6] * 0.32, 0.084 * w, 0.084 * h]
        return np.r_[delta(p).ravel(), 2.6 * (p - prior) / dev]

    sol = least_squares(residual, np.clip(prior, near, far), bounds=(near, far))
    assert sol.success
    x, ey, d, yaw, pitch, roll, f, cx, cy = sol.x
    eye = [116.8 - d, ey, z + x]
    target = eye + np.array([cos(yaw), tan(pitch), sin(yaw)])
    rms = np.sqrt(np.mean(np.sum(delta(sol.x) ** 2, axis=1)))
    message = f"按照片长边 832 像素计算，{len(points)} 个标记点的拟合均方根偏差为 {rms:.2f} 像素。"
    print(tag, len(points), round(float(rms), 3), np.round(eye, 4), np.round(sol.x[3:9], 3))
    return {
        "key": tag,
        "title": title,
        "read": intro,
        "photo": "milan/agnese/" + ref["file"],
        "credit": {"author": ref["author"], "license": ref["license"], "page": ref["url"]},
        "frame": [width, height],
        "options": {
            "camera": {"eye": snap(eye), "target": snap(target)},
            "fov": round(degrees(2 * atan(0.5 * h / f)), 8),
            "roll": round(float(roll), 8),
            "hShift": round(float(1 - 2 * cx / w), 8),
            "shift": round(float(1 - 2 * cy / h), 8),
            "stat": message,
        },
    }


def album():
    sources = read("sources.json")
    return [pose(shot, sources[shot[1]]) for shot in SHOTS]


if __name__ == "__main__":
    (HERE / "pairs.json").write_text(json.dumps(album(), ensure_ascii=False, indent=2) + "\n")
