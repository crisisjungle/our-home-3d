"""Projective cameras for the two source photographs."""

import json

import numpy as np

from alignment import HALF, HERE, axes, residual, solve
from glazing import compare
from panels import table
from transoms import fit


def write(name, value):
    (HERE / f"{name}.json").write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def windows():
    (eye, target, fov), size = compare()
    p, _ = fit(38)
    _, err = fit(38, p[:2].round(3))
    rms = np.sqrt(np.mean(err**2))
    return {
        "key": "fonteSails",
        "index": 219,
        "title": "两条船之间的红袍人",
        "read": "两侧的帆船夹着中间低一截的小尖拱。往下看，左边的石柱挡住了一小条玻璃。上方同一圈内还嵌着三个圆形花饰。",
        "photo": "milan/fonte/fonteLight.jpg",
        "credit": {
            "author": "Miguel Hermoso Cuesta",
            "license": "CC BY-SA 4.0",
            "page": "https://commons.wikimedia.org/wiki/File:Duomo_nave_izquierda_02.JPG",
        },
        "frame": size,
        "options": {
            "camera": {"eye": eye, "target": target},
            "roll": 0,
            "shift": 0,
            "hShift": 0,
            "fov": fov,
            "stat": f"2015 年实拍，经畸变校正后截取上半窗。原片 5184 × 3456 像素，27 个交点的横纵坐标均方根误差 {rms:.2f} 像素。前景石柱的轮廓约束了相机位置。图像也用于玻璃表面。窗梃进深和花饰为估算，柱后及下半窗仅按可见轮廓与色块复原。",
        },
    }


def framing():
    c = solve()
    layout = table(c)
    entries = []
    for side, tag, title, read in [
        (
            0,
            "redMarbleWest",
            "八使徒 · 左侧四人",
            "留意左边两人转头的方向和垂下的衣角。第二、三人之间有两根细柱，下面接着一块三瓣托座。",
        ),
        (
            1,
            "redMarbleEast",
            "八使徒 · 右侧四人",
            "左侧两位把书托在手中，上下石带都有刻字。最右边一位持两把钥匙。",
        ),
    ]:
        width = layout["width"] - layout["split"] if side else layout["split"]
        xyz = np.array(
            [
                16 + (HALF + (layout["gap"] - width) * 0.5) * (side * 2 - 1),
                layout["bottom"],
                layout["front"],
            ]
        )
        cam = c[side * 10 : side * 10 + 10]
        eye = xyz + cam[:3]
        aim = eye + axes(cam[3:6])[0] * 8
        w, h = 1560, 1040
        points = residual(c, side)
        rms = np.sqrt(np.mean(points**2))
        stat = f"拟合 2015 年实拍，按 1560 × 1040 像素核对外角和中央接缝，6 点的横纵坐标均方根误差 {rms:.2f} 像素。两张历史图版辅助估计进深。原片的镜头畸变、临时布线和拍摄时的侧光没有完全复现。"
        credit = {
            "author": "Miguel Hermoso Cuesta",
            "license": "CC BY-SA 4.0",
            "page": f"https://commons.wikimedia.org/wiki/File:Duomo_nave_izquierda_0{3 + side}.JPG",
        }
        frame = {
            "camera": {"eye": eye.round(7).tolist(), "target": aim.round(7).tolist()},
            "roll": round(float(cam[5]), 8),
            "shift": round(float(1 - 2 * cam[8] / h), 8),
            "hShift": round(float(1 - 2 * cam[7] / w), 8),
            "fov": round(float(np.rad2deg(2 * np.arctan2(h / 2, cam[6]))), 7),
            "stat": stat,
        }
        entries.append(
            {
                "key": tag,
                "index": 211 + side,
                "title": title,
                "read": read,
                "photo": f"milan/fonte/ln{33 + side}.jpg",
                "credit": credit,
                "frame": [w, h],
                "options": frame,
            }
        )
    write("pairs", entries + [windows()])
    write(
        "views",
        {
            "westFour": [[14.179, 1.649, -23.861], [13.931, 3.267, -28.45], 27.6],
            "eastFour": [[17.906, 1.629, -23.814], [17.984, 3.267, -28.45], 27.6],
            "keys": [[18.22, 1.69, -23.52], [18.974, 3.811, -28.43], 11.3],
            "support": [[18.157, 1.687, -25.284], [17.576, 2.541, -28.46], 15.3],
            "mixed": [[16, 1.625, -22.78], [16, 9.665, -29.311], 49],
            "abraham": [[17.575, 1.66, -22.986], [16.856, 7.34, -29.311], 14.92],
            "anointing": [[12.314, 1.658, -14.411], [15.144, 13.381, -29.311], 5.68],
            "mother": [[11.967, 1.672, -14.262], [16, 16.867, -29.311], 4.5],
            "sails": [[11.764, 1.661, -14.19], [16, 19.132, -29.311], 9.74],
            "carpi": [[6.641, 1.629, -14.16], [6.4, 11.415, -29.311], 45.33],
            "offer": [[6.005, 1.666, -19.954], [6.4, 8.264, -29.311], 35.45],
            "lozenge": [[6.848, 1.635, -12.528], [6.4, 19.752, -29.311], 6.85],
            "existing": [[16.115, 1.6, -22.139], [16, 3.25, -28.4], 44.8],
            "angled": [[19.908, 1.559, -26.681], [16, 3.24, -28.46], 36],
            "low": [[13.213, 1.61, -26.902], [13.265, 2.439, -28.46], 24],
        },
    )
    write(
        "tour",
        [
            [211, "westFour", entries[0]["title"], entries[0]["read"]],
            [212, "eastFour", entries[1]["title"], entries[1]["read"]],
            [
                213,
                "keys",
                "圣伯多禄手中的钥匙",
                "最右侧的人物一手抱书，一手握住两把钥匙。齿口朝外，两个匙环在指间交叠。",
            ],
            [
                214,
                "support",
                "卷叶托座与石刻铭文",
                "脚下石带仍能看到残存的刻字。接缝下方有三道卷叶，相邻的托座上有两道。",
            ],
            [
                215,
                "mixed",
                "洗礼亭背后的三联窗",
                "从下往上数，中间的小尖顶比旁边高一格。上半采用实拍，下半和左侧遮挡处以轮廓及色块标注。",
            ],
            [
                216,
                "abraham",
                "亚巴郎为撒辣购墓地 · 轮廓研究",
                "右列从下数第二格，树荫下坐着一位戴红帽的人。按十六世纪原作记录铅线和衣褶，脸上的彩绘细节留空。",
            ],
            [
                217,
                "anointing",
                "撒慕尔给达味傅油",
                "第七层左侧，戴冠的撒慕尔倾斜手中的角，达味跪在身前。左边受石柱遮挡，脚下局部藏在小尖顶后面。",
            ],
            [
                218,
                "mother",
                "复活的基督向母亲显现",
                "第十层中央，圣母跪在读经台旁。右边的基督披着红袍，一手举起，另一手扶着长柄。",
            ],
            [
                219,
                "sails",
                "两条船之间的红袍人",
                "两条帆船分居外侧，红袍人站在中间。抬头可以看到尖拱下三个圆形花饰。",
            ],
            [
                220,
                "carpi",
                "北侧第一跨 · 达味生平",
                "阿尔多·卡尔皮的这套窗画在洗礼亭以西。三列窗梃与横档按实拍校准，玻璃用色块表示。",
            ],
            [
                221,
                "offer",
                "达味生平 · 下层铅线研究",
                "下层中间是一圈琥珀色的拱。上面一排蓝衣人举起手臂。以两幅不同曝光的图核对大块玻璃和分格，细小的人物彩绘尚未复原。",
            ],
            [
                222,
                "lozenge",
                "四道弧线与菱形花心",
                "第一跨圆窗的四道弧线在中央围出一枚菱形。下方两侧的小菱形比中间的高。颜色参考整窗缩图。",
            ],
        ],
    )


if __name__ == "__main__":
    framing()
