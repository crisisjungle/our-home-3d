"""Calibrated photographs and individual walk stops remain distinct.
The web renderer uses a rectilinear projection without radial distortion.
"""

import json

import numpy as np
from scipy.optimize import least_squares

from assembly import look, names
from glass import axes, here, render, rms
from patches import p, src, survey


def badge():
    # Local axes and world axes differ by pi around the vertical.
    # The four corners of the emblem and each cylindrical column are
    # visible. Cap projections in the photo lie forward of the shafts.
    controls = []
    for s in [-1, 1]:
        j = s > 0
        controls.extend(
            [
                [s * 0.256, 4.466, 0.240, [298, 708][j], 892],
                [s * 0.256, 5.453, 0.240, [321, 679][j], 337],
                [s * 0.396, 4.576, 0.431, [199, 814][j], 726],
                [s * 0.396, 5.399, 0.423, [218, 781][j], 271],
                [s * 0.396, 4.534, 0.441, [190, 835][j], 743],
                [s * 0.396, 4.466, 0.441, [181, 843][j], 783],
                [s * 0.396, 5.520, 0.456, [211, 793][j], 194],
                [s * 0.396, 5.581, 0.482, [207, 788][j], 151],
                [s * 0.494, 4.256, 0.441, [104, 922][j], 946],
                [s * 0.396, 4.256, 0.441, [169, 847][j], 945],
                [s * 0.297, 4.307, 0.432, [256, 737][j], 902],
                [s * 0.256, 5.694, 0.370, [310, 670][j], 156],
                [s * 0.256, 5.482, 0.370, [313, 674][j], 258],
                [s * 0.538, 5.966, 0.375, [121, 855][j], 33],
            ]
        )
    a = np.array(controls)
    guess = np.array([83.25, 1.64, 34.42, -0.01, 0.749, -0.003, 3950.0, 480, 523, 0.0])

    def delta(c):
        q = c.copy()
        q[0] = 83.2 - c[0]
        q[2] = 38.4 - c[2]
        q[3] += np.pi
        return render(a[:, :3], q) - a[:, 3:]

    def residual(c):
        return np.r_[
            delta(c).ravel() / 7.4,
            (c - guess) / [0.35, 0.139, 0.804, 0.099, 0.317, 0.065, 740.0, 14.0, 17.0, 0.004],
        ]

    c = least_squares(
        residual,
        guess,
        bounds=([-np.inf] * 2 + [26.0, *[-np.inf] * 7], [np.inf] * 2 + [34.47, *[np.inf] * 7]),
        x_scale="jac",
        loss="soft_l1",
    ).x
    c[-1] = 0.0
    return c, len(a), rms(delta(c))


def camera(tag):
    if tag == "tr31":
        return badge()
    item = survey["views"][tag]
    c = np.array(item["camera"])
    c[9] = 0.0
    if tag == "tr24":
        # The reconstructed column foot obstructs the original station.
        # Move the eye 28 cm towards the open aisle and refit orientation.
        q = c.copy()
        q[0], q[2] = 83.2 - 80.561, 38.4 - c[2]

        def error(a):
            q[3:9] = a
            return look(names.index(tag), p, q)[1]

        def fit(a):
            return np.r_[error(a).ravel(), (a - c[3:9]) / [0.073, 0.04, 0.013, 22.0, 3.1, 4.9]]

        a = least_squares(fit, c[3:9], x_scale="jac").x
        c[0] = 80.561
        c[3:9] = a
        return c, item["count"], rms(error(a))
    return c, item["count"], item["threeRms"]


def pair(tag, index, key, title, read, detail):
    c, n, r = camera(tag)
    item = src[tag]
    w, h = item["frame"]
    s = min(1.0, 1170 / w, 1312 / h)
    target = c[:3] + axes(c[3:6])[0] * 5.84
    k = "照片间的对应点" if tag in ["ja8", "ja9", "ja10"] else "定位点"
    state = f"以 {w} × {h} 像素图像为基准，{n} 个{k}的透视重投影均方根偏差为 {r:.2f} 像素。"
    fov = np.rad2deg(2 * np.arctan(h * 0.5 / c[6]))
    print(key, index, n, round(r, 2), c[:3].round(3))
    return {
        "key": key,
        "index": index,
        "title": title,
        "read": read,
        "photo": item["photo"],
        "credit": {"author": item["author"], "license": item["license"], "page": item["url"]},
        "frame": [round(w * s), round(h * s)],
        "options": dict(
            camera={"eye": c[:3].round(7).tolist(), "target": target.round(7).tolist()},
            roll=round(c[5], 8),
            shift=round(1 - 2 * c[8] / h, 8),
            hShift=round(1 - 2 * c[7] / w, 8),
            **({"hideExhibition": True} if index >= 195 else {}),
            fov=round(fov, 6),
            stat=state + detail,
        ),
    }


def make():
    return [
        pair(
            "tr33",
            190,
            "pioBay",
            "南横厅 · 从花砖看向庇护四世祭坛",
            "从白色菱形沿线往上看。铁栅正中略偏左，金十字架立在左前方，祭坛上方的窗向右偏。",
            "以 2016 年为准。花砖按实拍标定，沿用中殿石材。游客仅见于原片。",
        ),
        pair(
            "tr24",
            191,
            "pioNiches",
            "侧看三座空龛与四根大理石柱",
            "从侧面看两座小龛和中间的大龛。四根立柱突出于后壁，两道花石条贴在最外边。",
            "为避开柱脚，相机往东移了约 28 厘米，再重新拟合方向。铭牌左缘和后壁进深仍有偏差。2013 年照片左边未见后来的十字架。",
        ),
        pair(
            "tr22",
            192,
            "pioFrontal",
            "正面 · 红色石纹与六个托座",
            "看中间稍大的一座空龛，再往下数六只托座。祭桌的红纹从两角往上汇合。",
            "祭桌石纹取自 2013 年的斜拍。2007 年正面照反光强烈，左边未见后来的十字架。",
        ),
        pair(
            "tr31",
            193,
            "pioArms",
            "两根绿色立柱之间的博罗梅奥家徽",
            "沿着暗红色石板往下看。冠冕下可以认出 HUMILITAS，下面还有三个交叠的环。",
            "以徽板边界、柱脚和柱头定位。金色起伏依图估算，镜头焦距与柱子前后距离有关联。",
        ),
        pair(
            "tr36",
            194,
            "pioCross",
            "左前方的金色十字架 · 2018",
            "先辨认十字架下方三尊小像。两侧的小像有独立托座，正中像的袍脚落在圆形饰框上。",
            "拍摄照片同时用于描出镂空轮廓。支杆下段、雕件厚度与侧背为估计。",
        ),
        pair(
            "tr37",
            194,
            "pioCrossSide",
            "从西侧看枝叶和小像 · 2025",
            "换个方向看小像和十字架横梁。后面的浅色石牌从左边移到右边，祭坛只剩一根柱子。",
            "侧拍用于核对相对深度，人物仍使用 2018 年正面投影，背后保留素金。",
        ),
        pair(
            "ja11",
            195,
            "pioGiacomo",
            "圣雅各伯四联窗 · 从第一行到蓝色圆窗",
            "从窗底四个半身像往上看。人物故事分左右两组，穿过两面六球盾徽，最后到达蓝色圆窗。",
            "目录记载窗高 22.54 米、宽 3.93 米。格角误差不包含顶端花饰，山花遮住的底行仍有缺口。",
        ),
        pair(
            "ja9",
            196,
            "pioShields",
            "下半窗 · 两面六球盾徽与两侧题名",
            "中间两枚盾徽各有六个圆球。左边的题名以 PIVS 开头，右边可以辨认出 PONT MAX。",
            "对应点来自同日 70 号和 181 号实拍。两侧花格比中间两格低一行。",
        ),
        pair(
            "ja10",
            197,
            "pioMartyrdom",
            "上半窗 · 受洗、殉道和小天使",
            "看最高一组叙事画。左边是圣雅各伯为约西亚施洗，右边是两人殉道。再往上是蓝底小天使。",
            "对应点来自同日 70 号和 182 号实拍，石花轮廓和深度另按照片估算。",
        ),
    ]


if __name__ == "__main__":
    (here / "pairs.json").write_text(json.dumps(make(), ensure_ascii=False, indent=2) + "\n")
