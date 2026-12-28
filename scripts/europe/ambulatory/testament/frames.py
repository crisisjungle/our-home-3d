"""Standpoints in the ambulatory and unwarped photographic comparisons.
The camera in a comparison preserves roll and principal-point shift.
Each walking view has an upright horizon and its own framing.
"""

import json
from functools import lru_cache

import cv2 as cv
import numpy as np
from scipy.spatial.transform import Rotation

from measure import HERE, QA, SILL, Z, camera, image, project, read, source, write

A = 0.739896981
SN, CS = np.sin(A), np.cos(A)
BASIS = np.array([[CS, 0, -SN], [0, 1.0, 0], [SN, 0, CS]])
ORIGIN = np.array([144.724 - Z * SN, SILL, -13.6825 + Z * CS])


def world(uvd):
    return ORIGIN + BASIS @ np.asarray(uvd)


def walk(u, d, target_x, target_y, fov, h=1.63):
    return [
        world([u, h - SILL, d]).round(5).tolist(),
        world([target_x, target_y, 0.0]).round(5).tolist(),
        fov,
    ]


def vantage(i):
    if i in (39, 7):
        return np.array(read("validation")[str(i)]["camera"])
    return camera(i)


def location(i, x, y):
    p = vantage(i).copy()
    p[9] = 0
    return project(p, [x, y]).round().astype(int)


@lru_cache(maxsize=2)
def original(code):
    return image(source(code))


def comparison(code, key, area, size):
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
    C = np.array([[p[6], 0, p[7]], [0, p[6], p[8]], [0, 0, 1.0]])
    newX = (p[7] + 0.5 - left) * w / W - 0.5
    newY = (p[8] + 0.5 - top) * h / H - 0.5
    K = np.array([[newF, 0, newX], [0, newF, newY], [0, 0, 1.0]])
    uv = cv.initUndistortRectifyMap(C, np.r_[p[9], 0.0, 0.0, 0.0], None, K, (w, h), cv.CV_32FC2)[0]
    x, y = uv[..., 0], uv[..., 1]
    out = (x < 0) | (y < 0) | (x > raw.shape[1] - 1) | (y > raw.shape[0] - 1)
    if out.sum() / out.size > 0.001:
        print("CROPPED", key, int(out.sum()))
    src = cv.remap(raw, uv, None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)
    cv.imwrite(str(QA / (key + ".jpg")), src, [1, 96])
    M = BASIS @ Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    eye = world(p[:3])
    return {
        "camera": {"eye": eye.round(8).tolist(), "target": (eye - 10 * M[:, 2]).round(8).tolist()},
        "roll": float(p[5]),
        "hShift": round(1 - 2 * (newX + 0.5) / w, 8),
        "shift": round(1 - 2 * (newY + 0.5) / h, 8),
        "fov": round(float(np.degrees(2 * np.arctan(h * 0.5 / newF))), 7),
    }


TOUR = [
    (
        "northStories",
        "北斜窗 · 《旧约》全景",
        "从窗台起数，十二列窗画两两围成一组。外围四组中间插进小尖山，中央四列一直升到大圆花下方。",
        (-2.114, 7.216, -0.16, 5.68, 57.3),
        64,
        [504, 358, 2100],
        [776, 1440],
    ),
    (
        "northInscription",
        "十字架上方的十二列",
        "左边是带山尖的石碑，右边是竖排铭文。沿斜窗台上缘找出十二列玻璃的起点。较远处的窗梃看上去更密。",
        (5.518, 9.85, 0, 3.214, 63.1),
        39,
        [25, 34, 3072],
        [918, 1428],
    ),
    (
        "edenGlass",
        "亚当与厄娃",
        "最下面一排，从左数第四至第六格。第一幅伸手拉起亚当。向右看，蛇在树上盘起，厄娃伸出手。",
        (-1.42, 6.92, -1.19, 0.601, 13.2),
        7,
        [7, 4, 946],
        [946, 486],
    ),
    (
        "fieldGlass",
        "耕作和祭献",
        "最下一排右半边，持锄者身后有深色树叶。向右一格，一名紫袍男子在石台前抬起双臂。",
        (2.12, 6.36, 2.52, 1.045, 17.2),
        153,
        [5, 1090, 1480],
        [1174, 670],
    ),
    (
        "isaacGlass",
        "亚巴郎与依撒格",
        "从下往上数第二排。年轻人俯身在石块上，老人一手握着短刀，一手指向天空。右边一格里，门洞边站着几个人。",
        (-0.94, 6.05, 0.286, 1.731, 11.1),
        40,
        ["centre", 0.17, 1.755, 970],
        [1030, 720],
    ),
    (
        "lawGlass",
        "梅瑟与两块法版",
        "第五排中央，右边的梅瑟向上接过两块法版。向左一格，穿黄衣的梅瑟把它们举过头顶。上面一排还能找到缠上长杆的铜蛇。",
        (-1.08, 6.16, -0.417, 5.742, 13.11),
        40,
        ["centre", -0.34, 5.74, 1050],
        [1130, 774],
    ),
    (
        "samsonGlass",
        "三松 · 狮子与石柱",
        "中央第七排的四格里反复出现紫色衣褶。从左边的狮子到右端两根柱子之间的身影，留意三松手臂的动作。",
        (-1.41, 6.31, 0.0, 7.598, 12.9),
        40,
        ["centre", 0, 7.58, 1300],
        [1210, 660],
    ),
    (
        "pineGlass",
        "小尖山里的旋转花窗",
        "靠左的两座小尖山下方，弧线在四片彩色玻璃之间旋转。尖山向上穿进蓝袍人物之间，顶端各有一道十字。",
        (-2.44, 6.95, -3.13, 6.3, 18.6),
        40,
        ["centre", -3.11, 6.31, 1110],
        [1024, 1036],
    ),
    (
        "tipsGlass",
        "依次降低的三叶窗",
        "从左缘往中间看。每对细尖拱共托一枚三叶饰，外侧两级较高，中间两组压在圆花下方。",
        (-2.12, 7.21, -1.411, 13.933, 11.67),
        40,
        ["centre", -1.4, 13.56, 1920],
        [1300, 722],
    ),
    (
        "wheelGlass",
        "八瓣窗心与旋转花叶",
        "中央的八瓣石框围着一圈金色玻璃。顺着最上方卷曲的石条向外找，末端折返，包住一枚小三叶。",
        (9.0, 12.24, 0.0, 17.35, 18.0),
        66,
        [570, 332, 3380],
        [1240, 990],
    ),
]


def credit(code):
    url = "https://commons.wikimedia.org/wiki/File:"
    if code in (54, 55):
        author = "Zairon"
        lic = "CC BY-SA 4.0"
        page = url + "Milano_Cattedrale_di_Santa_Maria_Nascente_Chorfenster_%s.jpg" % (code - 49)
    elif code in (64, 66):
        author = "Zairon · 2018"
        lic = "CC BY-SA 4.0"
        page = url + "Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chorfenster_%s.jpg" % (code - 60)
    elif code in (39, 40):
        author = "Darafsh · 2016"
        lic = "CC BY-SA 3.0"
        page = url + ("Interior_of_the_Duomo_(%s).jpg" % (code - 6))
    elif code == 153:
        author = "Picture by Giovanni Dall’Orto · 2007"
        lic = "Attribution"
        page = json.loads((HERE.parent / "sources.json").read_text())["da153"]["page"]
    elif code == 7:
        author = "Carlo Dell’Orto · 2013"
        lic = "CC BY-SA 3.0"
        page = url + "Milano,_Duomo,Vetrate_absidali_del_Vecchio_Testamento,_XIX_secolo_10.JPG"
    return {"author": author, "license": lic, "page": page}


def comment(code, key):
    data = read("survey")
    others = read("validation")
    if code == 39:
        n, med, _, _ = others["39"]["profiles"]["reserved"]
        return f"独立对照。2016 年的另一张照片只用于量测和比较。按该片单独恢复机位，留出的 {int(n)} 处窗框在 3264 像素宽原图上的偏差中位数为 {med:.2f} 像素。斜窗台厚度和墙面进深为估计。"
    if code == 7:
        d = read("genesis")
        f = 100 * d["6"]["coverage_of_visible_area"]
        return f"2013 年的局部照片经透视校正。三格玻璃分别与 2016 年实拍配准，机位按图像推算。第六格近照只覆盖约 {f:.0f}%，右侧沿用 2016 年同一格。"
    n, med, _, _ = data["errors_px"][str(code)]["reserved"]
    details = f"留出的 {int(n)} 处窗框投影偏差中位数为 {med:.2f} 像素。"
    if code == 64:
        return (
            "2018 年的整窗原片宽 3228 像素。"
            + details
            + "底排最左格使用了这张原片，主体取自 2016 年实拍。实体窗梃和尖拱的进深为照片估计。"
        )
    if code == 66:
        return f"2018 年照片宽 4472 像素，也用于窗心玻璃。以整窗和局部两片的相同部位校准机位，留出 {int(n)} 处的偏差中位数为 {med:.2f} 像素。石条据室内外照片重建，玻璃细节受原片抖动限制。"
    if code == 153:
        return f"2007 年原片宽 1536 像素。与 2016 年照片核对同一幅玻璃，留出 {int(n)} 处的偏差中位数为 {med:.2f} 像素。最右列下方四格来自本片。"
    note = {
        "pineGlass": "四座小尖山和小圆窗依据内外照片建模，未看清的枝叶只做轮廓。",
        "tipsGlass": "三叶窗分成三个高度。上方大圆窗使用 2018 年另一张照片。",
        "samsonGlass": "画格位置按原窗保留，未按经文另排行列。",
        "isaacGlass": "金属横档厚度由两次不同角度的照片估算。",
        "lawGlass": "这两格法版和上方铜蛇对照了教堂工场的《梅瑟的故事》。",
    }[key]
    return "2016 年实拍局部，也用于玻璃纹理。原片宽 3264 像素。" + details + note


def frames():
    poses = {}
    pairs = []
    tour = []
    for i, (key, title, description, xyz, code, box, size) in enumerate(TOUR):
        poses[key] = walk(*xyz)
        tour.append([240 + i, key, title, description])
        name = key + "Study"
        options = comparison(code, name, box, size)
        options["returnToView"] = True
        options["stat"] = comment(code, key)
        pairs.append(
            {
                "key": name,
                "index": 240 + i,
                "title": title,
                "read": description,
                "photo": "milan/testament/" + name + ".jpg",
                "credit": credit(code),
                "frame": size,
                "options": options,
            }
        )
    write("views", poses)
    write("tour", tour)
    write("pairs", pairs)


if __name__ == "__main__":
    frames()
