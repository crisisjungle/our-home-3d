"""Ten grounded walk positions and separate, original-projection plates."""

from functools import lru_cache

import cv2 as cv
import numpy as np
from scipy.spatial.transform import Rotation

from baseline import QA, ROT, SILL, image, pose, project, read, room, source, write
from sources import credit


def walk(u, d, x, y, fov):
    return [room([u, 1.63 - SILL, d]).round(5).tolist(), room([x, y, 0.0]).round(5).tolist(), fov]


def vantage(i):
    if i == 3:
        return np.asarray(read("validation")["detail"]["camera"])
    return pose(i)


def location(i, x, y):
    p = vantage(i).copy()
    p[9] = 0
    return project(p, [x, y]).round().astype(int)


@lru_cache(maxsize=2)
def original(code):
    return image(source(code))


def comparison(code, key, area, size, destination=QA, exposure=1.0):
    p = vantage(code)
    raw = original(code)
    w, h = size
    if len(area) == 2:
        x, y = location(code, *area)
        W, H = w, h
        left, top = x - W / 2, y - H / 2
    elif area[0] == "centre":
        x, y = location(code, *area[1:3])
        W = area[-1]
        H = W * h / w
        left, top = x - W / 2, y - H / 2
    else:
        left, top, W = area
        H = W * h / w
    newF = p[6] * w / W
    # Rectification always centres on the photographic pupil.
    # Use the clear-side equivalent only in the three-dimensional camera.
    lens = pose(code)
    C = np.array([[lens[6], 0, lens[7]], [0, lens[6], lens[8]], [0, 0, 1.0]])
    newX = (p[7] + 0.5 - left) * w / W - 0.5
    newY = (p[8] + 0.5 - top) * h / H - 0.5
    K = C.copy()
    K[:2, 2] += np.array([0.5 - left, 0.5 - top])
    K[:2] *= w / W
    K[:2, 2] -= 0.5
    uv = cv.initUndistortRectifyMap(C, np.r_[lens[9], 0.0, 0.0, 0.0], None, K, (w, h), cv.CV_32FC2)[0]
    x, y = uv[..., 0], uv[..., 1]
    out = (x < 0) | (y < 0) | (x > raw.shape[1] - 1) | (y > raw.shape[0] - 1)
    assert out.sum() == 0, (key, int(out.sum()), x.min(), x.max(), y.min(), y.max())
    src = cv.remap(raw, uv, None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)
    if exposure != 1.0:
        src = cv.LUT(src, np.uint8(np.clip(np.arange(256) * exposure + 0.5, 0, 255)))
    assert cv.imwrite(str(destination / (key + ".jpg")), src, [1, 96])
    M = ROT @ Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    eye = room(p[:3])
    return {
        "camera": {"eye": eye.round(8).tolist(), "target": (eye - 10 * M[:, 2]).round(8).tolist()},
        "roll": float(p[5]),
        "hShift": round(1 - 2 * (newX + 0.5) / w, 8),
        "shift": round(1 - 2 * (newY + 0.5) / h, 8),
        "fov": round(float(np.degrees(2 * np.arctan(h * 0.5 / newF))), 7),
    }


TOUR = [
    (
        "southGospel",
        "南斜窗 · 《新约》全景",
        "从十二列画格往上看，两边各有两座小尖山。再往上，六对细长的尖拱托住大圆窗。",
        (1.52, 6.78, 0.17, 4.62, 59.1),
        29,
        [11, 100, 3240],
        [944, 1390],
    ),
    (
        "gospelRows",
        "从底排读起",
        "贝尔蒂尼工场从 1838 年起重做这组彩窗。堂内面向南斜窗时，从左下角开始，向右读完一排再看上一层。",
        (0.73, 6.13, 0, 2.67, 51.2),
        5,
        [5, 6, 4590],
        [1440, 958],
    ),
    (
        "gospelCrib",
        "报喜、往见和诞生",
        "底排第二格，天使面对跪着的圣母。第三格是相迎的两位女子。第四格的马槽上方，天使从云间探身。",
        (-2.89, 6.95, -3.18, 0.61, 17.9),
        5,
        ["centre", -3.17, 0.63, 1540],
        [1310, 620],
    ),
    (
        "gospelStar",
        "牧人与奉献圣婴",
        "第四格右边，牧人抬头望向空中的天使。再往右，襁褓和白发老人的衣袖几乎连成一片。",
        (0.49, 6.01, -0.12, 0.54, 19.9),
        5,
        ["centre", -0.15, 0.66, 1650],
        [1310, 610],
    ),
    (
        "gospelRiver",
        "约旦河边",
        "从左下角往上数第二层，左起第二格。耶稣低头站在水里，身旁一人抬手，白光从上方照进来。",
        (-2.91, 6.94, -3.25, 1.78, 18.25),
        5,
        ["centre", -3.18, 1.78, 1640],
        [1296, 647],
    ),
    (
        "gospelReturn",
        "归来的儿子",
        "看上排中间的白发老人。他俯身扶住一个跪着的年轻人。左边一格，年轻人坐在猪群旁，手掌撑着额头。",
        (-2.9, 6.9, -3.49, 3.49, 14.0),
        3,
        [274, 73, 3936],
        [1300, 966],
    ),
    (
        "gospelCenturion",
        "红袍与头盔",
        "第三层左起第二格。红袍人物的指尖抬到胸前，一名戴头盔的人在蓝色衣褶前低下头。黑色铅条绕过两张脸。",
        (-2.95, 7.01, -3.574, 2.92, 7.61),
        3,
        [1530, 1410, 1310],
        [930, 1162],
    ),
    (
        "gospelSpirals",
        "小尖山内的四叶花",
        "两个旋转的小圆花嵌在相邻尖山里。向上找十字形花顶，竖向窗梃从这里重新出现。",
        (3.28, 7.12, 3.13, 6.31, 18.2),
        32,
        ["centre", 3.09, 6.59, 1220],
        [1080, 1118],
    ),
    (
        "gospelCross",
        "十字架与山坡",
        "沿中央四列向上，在几顶高帽下方找到十字架。中间浅色的身影与左右两侧的人物分别占着细长的画格。",
        (1.05, 6.28, 0, 11.1, 10.9),
        32,
        ["centre", 0, 11.01, 1140],
        [1080, 662],
    ),
    (
        "gospelWheel",
        "红金窗心与八组卷叶",
        "八道细辐条穿过红金色小花。每瓣外侧都有一枚心形的石环，顺着边缘还能找到折回来的卷叶。",
        (11.78, 11.5, -0.11, 17.92, 14.8),
        65,
        ["centre", 0.42, 17.58, 1070],
        [969, 1260],
    ),
]


def note(i, key):
    if i == 3:
        off = read("validation")["detail"]["difference_px"][1]
        return f"2013 年 105 毫米特写，原片宽 4608 像素。近处廊柱会挡住推算的长焦机位，改从柱外投影到同一玻璃面。两种投影的中位差约 {off:.2f} 像素，机位高度为估计。"
    n, e, *_ = read("survey")["errors_px"][str(i)]["reserved"]
    width = original(i).shape[1]
    captions = {
        "southGospel": "2016 年从侧面拍摄，独立校对，不作玻璃材质。左右两组小尖山都在画面内。",
        "gospelRows": "2013 年照片，也用于下部画格。以铁档和石条交点为准，玻璃颜色受自然光和曝光影响。",
        "gospelCrib": "同一格在 2013、2016 和 2018 年实拍里都透出彩绘。走拍到 36 分 36 秒时呈白色，原因未确定。",
        "gospelStar": "取自 2013 年照片。深色画格的内容按实拍保留，没有用其他格子的图案填补。",
        "gospelRiver": "受洗题材参考米兰大教堂工场的《新约》下部图录，画格取自 2013 年实拍。",
        "gospelSpirals": "根据 2018 年外立面照片定位小尖山和花饰。2016 年室内照片记录了玻璃和横档上方的透光。",
        "gospelCross": "2016 年上部画格。六组尖拱的高度从两边向中间降低，画格保留原先的位置。",
        "gospelWheel": "2018 年从远处拍摄，左上方的管风琴画门与横跨回廊的铁杆遮住部分玻璃。同一扇窗在 2012 年拍到的画面用于补足遮挡。",
    }
    return captions[key] + f"原片宽 {width} 像素。留出的 {int(n)} 处框线投影偏差中位数为 {e:.2f} 像素。"


def stations():
    views = {}
    pairs = []
    tour = []
    for j, (key, title, description, xyz, code, crop, size) in enumerate(TOUR):
        views[key] = walk(*xyz)
        tour.append([250 + j, key, title, description])
        name = key + "Study"
        options = comparison(code, name, crop, size)
        options.update({"stat": note(code, key), "returnToView": True})
        pairs.append(
            {
                "key": name,
                "index": 250 + j,
                "title": title,
                "read": description,
                "photo": "milan/evangelists/" + name + ".jpg",
                "credit": credit(code),
                "frame": size,
                "options": options,
            }
        )
    write("views", views)
    write("tour", tour)
    write("pairs", pairs)


if __name__ == "__main__":
    stations()
