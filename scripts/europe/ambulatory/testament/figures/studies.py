"""Independently framed route and camera-matched photographs of the V21 figures."""

import cv2 as cv
import numpy as np
from scipy.spatial.transform import Rotation

from common import BASIS, CHECK, absolute, camera, capture, credit, load, plate, save

stops = [
    (
        "testamentSleeve",
        "左下 · 垂手与长衣",
        "从左侧窗脚往上看。石像的手垂在衣侧，肩上的亮边与沿膝斜落的衣褶在暗处接起来。",
        [141.69, 1.63, -6.06],
        14.86,
        64,
        [340, 594],
        1.86,
    ),
    (
        "testamentCuff",
        "左二 · 腰边的手",
        "第二尊穿着较短的外衣。靠窗的手收在腰边，另一边的手肘略向外张。",
        [142.12, 1.63, -5.92],
        11.34,
        64,
        [317, 548],
        1.65,
    ),
    (
        "testamentPages",
        "左三 · 胸前展开的两页",
        "第三尊头顶有一道尖棱，胸前托着形似书页的物件。沿两边翘起的轮廓找中间的折线。",
        [143.8, 1.63, -3.8],
        8.6,
        40,
        [418, 644],
        3.7,
    ),
    (
        "testamentCollar",
        "左四 · 领口的斜线",
        "第四尊的手臂从一侧抬到领口。外衣在膝下收住，露出一截小腿。",
        [142.55, 1.63, -2.28],
        7.51,
        40,
        [356, 546],
        4.54,
    ),
    (
        "testamentRod",
        "右下 · 伸手与长杆",
        "从右边最低一尊伸向窗心的手往下看。一根细杆斜向脚边，末端在石托前缘隐入阴影。",
        [138.54861, 1.63, -9.1724],
        15.28,
        39,
        [556, 826],
        3.52,
    ),
    (
        "testamentLift",
        "右二 · 举过头顶的手",
        "一条手臂举过头顶，在暗色的龛壁前留出弧形空隙。另一条手臂朝彩窗伸出。",
        [134.51, 1.63, -11.96],
        10.45,
        39,
        [492, 753],
        4.29,
    ),
    (
        "testamentPleats",
        "右三 · 弯起的肘",
        "仰看右侧第三尊，手肘在肩下折出一个亮角。短衣的下摆向身后翻起。",
        [132.0, 1.63, -13.22],
        8.45,
        40,
        [396, 564],
        3.45,
    ),
    (
        "testamentForearm",
        "右四 · 横在胸前的衣袖",
        "最高一处能辨认姿势的石像，袖口在胸前弯成亮弧。再往上，只有石托的边线还看得清。",
        [127.988, 1.63, -13.45],
        7.48,
        40,
        [350, 510],
        2.65,
    ),
]


def comparison(s, j, code, key, size, exposure):
    p = camera(code)
    raw = plate(code)
    w, h = size
    with np.load(CHECK / f"study{s}_{j}.npz") as f:
        ideal = p.copy()
        ideal[9] = 0.0
        xy = capture(ideal, f["w"])
    a, b = xy.min(0), xy.max(0)
    W = max((b[0] - a[0]) * 1.38, (b[1] - a[1]) * 1.43 * w / h)
    H = W * h / w
    left, top = np.clip((a + b - [W, H]) * 0.5, [6.0, 6.0], [raw.shape[1] - W - 7, raw.shape[0] - H - 7])
    assert np.all(a >= [left, top]) and np.all(b <= [left + W, top + H]), (s, j)
    newF = p[6] * w / W
    C = np.array([[p[6], 0, p[7]], [0, p[6], p[8]], [0, 0, 1.0]])
    newX = (p[7] + 0.5 - left) * w / W - 0.5
    newY = (p[8] + 0.5 - top) * h / H - 0.5
    K = np.array([[newF, 0, newX], [0, newF, newY], [0, 0, 1.0]])
    uv = cv.initUndistortRectifyMap(C, np.r_[p[9], 0.0, 0.0, 0.0], None, K, (w, h), cv.CV_32FC2)[0]
    assert uv.min() > 4 and np.all(uv < [raw.shape[1] - 5, raw.shape[0] - 5])
    src = cv.remap(raw, uv, None, cv.INTER_LANCZOS4)
    light = cv.LUT(src, np.uint8(np.clip(np.arange(256) * exposure, 0.0, 255.0)))
    assert cv.imwrite(str(CHECK / (key + ".jpg")), light, [1, 96])
    M = BASIS @ Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    eye = absolute(p[:3])
    return {
        "camera": {"eye": eye.round(8).tolist(), "target": (eye - 10 * M[:, 2]).round(8).tolist()},
        "roll": float(p[5]),
        "hShift": round(1 - 2 * (newX + 0.5) / w, 8),
        "shift": round(1 - 2 * (newY + 0.5) / h, 8),
        "fov": round(float(np.degrees(2 * np.arctan(h * 0.5 / newF))), 7),
    }


def assemble():
    pairs = []
    tour = []
    views = {}
    registry = load("sections")
    for i, (key, title, caption, eye, fov, code, size, exposure) in enumerate(stops):
        s, j = (-1 if i < 4 else 1), i % 4
        section = registry[str(s)][j]
        target = section["centre"].copy()
        target[1] = round((section["ledge_y"] + section["head_y"]) * 0.5 - 0.092, 4)
        index = i + 272
        views[key] = [eye, target, fov]
        tour.append([index, key, title, caption])
        shot = key + "Study"
        options = comparison(s, j, code, shot, size, exposure)
        light = f"近照按原图亮度的 {exposure:g} 倍显示，便于查看背光石面。"
        note = "托板离地约 {:.2f} 米，按照片和窗格估计。背面、衣褶与五官近似，人物身份未定。".format(
            section["ledge_y"]
        )
        if i == 2:
            note += "展开处没有可辨读的文字。"
        if i in [6, 7]:
            note += "仰角和背光限制了对手部的判断。"
        options.update(stat=light + note, returnToView=True)
        pairs.append(
            {
                "key": shot,
                "index": index,
                "title": title,
                "read": caption,
                "photo": "milan/testament/figures/" + shot + ".jpg",
                "credit": credit(code),
                "frame": size,
                "options": options,
            }
        )
    save("pairs", pairs)
    save("views", views)
    save("tour", tour)


if __name__ == "__main__":
    assemble()
