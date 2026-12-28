"""Repeat the photographic viewpoints with the pinhole camera available in Three."""

import json

import numpy as np
from survey import axes, here

sources = json.loads((here / "sources.json").read_text())
survey = json.loads((here / "survey.json").read_text())
survey["views"]["ch7-960.jpg"] = json.loads((here / "bishop.json").read_text())


def camera(tag, w, h):
    spec = survey["views"][tag]
    W, H = spec["frame"]
    c = np.array(spec["camera"])
    eye = c[:3]
    a, p, r, f, cx, cy, k = c[3:]
    target = eye + axes([a, p, r])[0] * 8.4
    return dict(
        camera=dict(eye=eye.round(6).tolist(), target=target.round(6).tolist()),
        fov=round(np.rad2deg(2 * np.arctan(H * 0.5 / f)), 6),
        roll=round(r, 8),
        hShift=round(1 - 2 * cx / W, 8),
        shift=round(1 - 2 * cy / H, 8),
    )


def pair(tag, key, title, read, w, h, stat):
    src = sources[tag]
    return dict(
        key=key,
        title=title,
        read=read,
        photo=src["photo"],
        credit=dict(author=src["author"], license=src["license"], page=src["url"]),
        frame=[w, h],
        options={**camera(tag, w, h), "stat": stat},
    )


def make():
    rows = [
        pair(
            "ca4.jpg",
            "catherineLow",
            "亚历山大里亚的圣加大肋纳 · 底部十二幅",
            "看最低一排的埋葬、殉道与天使。把这三排四列的内容和摄影原件逐块对齐，再看窗下的斜面。原图的吊杆阴影落在玻璃上。",
            960,
            636,
            "按 640 × 424 画面中的 32 个格角拟合，均方根偏差 2.53 像素。透视校正保留了玻璃实拍，场景相机略去了镜头畸变。",
        ),
        pair(
            "ca3.jpg",
            "catherineAngle",
            "从南横厅侧门仰看窗台",
            "沿内墙后退几步，五道浅色石板斜向玻璃。窗宽 3.93 米，高 22.54 米。高处花心被石框挡住大半，现有照片只能核对石圈和局部颜色。",
            720,
            1087,
            "640 × 966 画面中，34 个窗格点拟合的均方根偏差 1.89 像素。窗台标高、玻璃进深分别估计约 5.96 和 1.11 米。",
        ),
        pair(
            "ch15.jpg",
            "southEntrance",
            "从圣若望博诺堂侧看南门",
            "左边是圣母进殿祭坛，右边是圣若望博诺堂。两者之间能看见侧门的木格和疏散标志。照片中两侧门扇开启，模型按较晚的步行影片呈现闭合状态。",
            756,
            1008,
            "按 1008 × 1344 画幅拟合，26 个玻璃点、7 个门上标记和 12 个相邻祭坛点的均方根偏差分别为 1.37、2.46 和 4.51 像素。其余柱和高处雕饰没有纳入误差计算。",
        ),
        pair(
            "ch7-960.jpg",
            "mitre",
            "南门西侧 · 柱间持书石像",
            "石像在圣若望博诺堂和侧门之间，左手持书，右手摊开。仰头能看到多层托座底下的小花。两位摄影者的题注都没有说明人物身份。",
            810,
            1080,
            "在两张照片中对照 24 个部位，以正面近景反投影，斜拍原图中同名点的均方根偏差为 4.60 像素。像高和墙距均为推算，背后衣褶未拍到。",
        ),
    ]
    return rows


if __name__ == "__main__":
    (here / "pairs.json").write_text(json.dumps(make(), ensure_ascii=False, indent=2) + "\n")
    (here / "movie.json").write_text(
        json.dumps([dict(key="gate42", frame=[1107, 623], options=camera("33:42", 1107, 623))], indent=2)
        + "\n"
    )
