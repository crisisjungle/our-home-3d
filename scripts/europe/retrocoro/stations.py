"""Walking stops and historical plate inspections use separate cameras."""

import json
import math
import sys
from pathlib import Path

from stone import FOLIO, HERE, PAGE, rows

tour = [
    [
        296,
        "choirBirth",
        "回廊石屏 · 耶稣诞生",
        "从南琴柜旁沿回廊向东。诞生场景上方的小天使、两侧的托举像与带放射铁花的拱门可对照步行片 36 分 14 秒。",
    ],
    [
        297,
        "choirGate",
        "南段 · 铁花与翼形托座",
        "中央窗上方有三层小方格，两侧的铁条则向拱心汇拢。影像没有拍全下沿，低处的铁条间距据可见部分估计。",
    ],
    [
        298,
        "choirRite",
        "南转角 · 割礼",
        "沿弧形檐口抬头看。正中是圣婴行割礼，扶托檐石的四位天使各有不同的站姿。",
    ],
    [
        299,
        "choirEgypt",
        "东端 · 逃往埃及",
        "玛利亚带着圣婴骑在驴背上。这一段正对后殿东窗，左右各嵌一块细长的象征浮雕。",
    ],
    [
        300,
        "choirDoctors",
        "北转角 · 与经师辩论",
        "少年耶稣坐在正中，听讲者在前景转过身来。右侧的树和缎带在步行片 39 分 18 秒短暂入镜。",
    ],
    [
        301,
        "choirCana",
        "北段 · 迦拿婚宴",
        "桌边有人俯身托起水罐，人物身后是一列小拱。两侧窄框里的塔与泉水随石屏转向北琴。",
    ],
    [
        302,
        "choirTurn",
        "石屏与北琴 · 39 分 13 秒",
        "朝西望去，婚宴浮雕和三格木柜被一根束柱隔开。近处是黑石框，远处旧琴的石栏从木柜后面探出。",
    ],
    [
        303,
        "choirCross",
        "北琴下 · 十字架与哀悼",
        "左侧是倾斜的十字架。当中的哀悼场景与右侧复活显现各有独立黑石框。",
    ],
    [
        304,
        "choirCrown",
        "北旧琴 · 圣母加冕",
        "浮雕从左到右依次是圣母之死、升天和加冕。沿右侧抬头，可看见透光圆窗内的八角铁框。",
    ],
]
cameras = [
    [[134.15, 1.525, 15.59], [130.855, 3.669, 9.615], 39.95],
    [[130.37, 1.625, 14.97], [130.431, 1.818, 9.621], 46.26],
    [[141.17, 1.605, 11.765], [137.408, 3.74, 7.09], 43.66],
    [[146.612, 1.565, -0.084], [140.556, 3.866, 0], 41.25],
    [[141.249, 1.631, -11.927], [137.39, 3.73, -7.15], 40.85],
    [[130.438, 1.62, -15.721], [130.405, 3.763, -9.717], 42.52],
    [[137.23, 1.532, -15.709], [128.068, 4.462, -11.812], 38.62],
    [[121.439, 1.613, -16.483], [121.612, 4.039, -9.686], 44.2],
    [[112.014, 1.614, -18.93], [112, 3.938, -11.577], 36.1],
]
# Mid-elevation camera close to the normal of each developed plate.
# XY of the path, arc length to the south positive, gallery offsets.
levels = [
    (296, 15.371, 5.434, 3.087, 4.948, 6.86),
    (298, 7.938, 5.143, 3.087, 4.948, 7.66),
    (299, 0.0, 5.726, 3.087, 4.948, 6.831),
    (300, -7.938, 5.143, 3.087, 4.948, 7.66),
    (301, -15.371, 5.434, 3.087, 4.948, 6.88),
    (303, None, 6.961, 3.11, 4.921, 7.58),
    (304, None, 5.815, 3.082, 4.783, 7.51),
]


def stations(root):
    pairs = []
    for j, (index, a, w, lo, hi, dist) in enumerate(levels):
        p, x, r, y, z, b, t = rows[j]
        size = [r - x, (b - y + t - z) // 2]
        h = (lo + hi) / 2
        if index == 303:
            eye = [121.616, h, -9.53 - dist]
            target = [121.616, h, -9.53]
        elif index == 304:
            eye = [112, h, -11.368 - dist]
            target = [112, h, -11.368]
        else:
            angle = max(-math.pi / 2, min(math.pi / 2, a / 9.51))
            cx = 130.89 - max(0.0, abs(a) - 9.51 * math.pi / 2)
            target = [cx + 9.612 * math.cos(angle), h, 9.612 * math.sin(angle)]
            eye = [
                target[0] + dist * math.cos(angle),
                h,
                target[2] + dist * math.sin(angle),
            ]
        q = next(v for v in tour if v[0] == index)
        key = q[1] + "Plate"
        fov = math.degrees(
            2
            * math.atan(
                max((hi - lo) * 1.041, 1.028 * w * size[1] / size[0])
                * 0.5
                / (dist - 0.282)
            )
        )
        title = f"图版 {FOLIO[j]} · " + q[2].split(" · ")[-1]
        text = "。".join(q[3].split("。")[:2])
        credit = {
            "author": "Giuseppe Vallardi · 1871",
            "license": "公有领域 · Getty Research Institute",
            "page": PAGE + str(p - 1) + "/mode/1up",
        }
        photo = f"milan/retrocoro/row{j + 3}.jpg"
        assert (root / photo).is_file()
        stat = "据 1871 年刻图校直裁出，图中人物同样用作模型起伏的依据。立面图按平面展开，模型透视可见真实的转折。石雕背面与进深未实测。"
        options = {
            "camera": {"eye": eye, "target": target},
            "roll": 0,
            "hShift": 0,
            "shift": 0,
            "fov": fov,
            "stat": stat,
            "returnToView": True,
        }
        pairs.append(
            {
                "key": key,
                "index": index,
                "title": title,
                "read": text,
                "photo": photo,
                "credit": credit,
                "frame": size,
                "options": options,
            }
        )
    return {
        "tour": tour,
        "views": {v[1]: p for v, p in zip(tour, cameras)},
        "pairs": pairs,
    }


if __name__ == "__main__":
    content = stations(Path(sys.argv[1]))
    for k, data in content.items():
        (HERE / f"{k}.json").write_text(
            json.dumps(data, indent=2, ensure_ascii=False) + "\n"
        )
