"""Camera survey for V26. Distances in metres, measurements in upright source pixels."""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
MODEL = HERE.parents[2] / "web/europe/inside/borromeo"
sys.path.insert(0, str(HERE.parent / "southdoor"))
from survey import axes, render

WIDTH = 3.53
HEIGHT = 22.49

# View A, HiMeTop, Six Physicians Portraits 01, 672 x 896.
# X marks on the three mullions at a given height in the photograph.
A_BARS = [
    (225, 337, None, None),
    (275, 337, 352, 367),
    (315, 336, 352, 367),
    (384, 335, 351, 366),
    (420, 334, 350, 366),
    (455, 333, 350, 366),
    (565, 331, 348, 365),
    (598, 331, 346, 364),
    (647, 329, 347, 364),
    (672, 329, 346, 364),
]
# Y marks on iron ties and the cusps of the central lights. Widths are poorly
# resolved where the long exposure blows out one of the glass panels.
A_GLASS = [
    (0, 680, 682, 685, 687),
    (1, 648, 650, None, None),
    (2, None, 617, None, 620),
    (3, 586, None, None, 597),
    (4, None, None, None, None),
    (5, None, 528, None, None),
    (6, 498, None, None, 511),
    (7, None, 474, 479, None),
    (8, None, 445, None, None),
    (9, None, None, 425, 431),
    (10, None, None, 389, 397),
    (11, None, None, 368, 373),
    (12, None, 334, None, 350),
    (13, 302, None, None, None),
    (14, 281, None, None, 298),
    (15, None, None, None, None),
]
A_V25 = [277, 300.4, 324.2, 348.6, 374.4, 399.2, 425.4, 452, 480, 507.2, 534.2, 563, 593, 623]
# View B, Duomo Milano TV, pMrYYY6iv-U, 11:51, slide 13 left inset.
# Use only the inset, not the whole video. Origin (146,39) at a player
# resolution of 1107 x 623. The camera looks steeply upward. The two
# centre panels are absent. The lower edges of each bay, iron bars on the
# surviving lancets and the sloping sill can nevertheless be located.
B_BASE = [(48, 331), (88, 337), (92, 338), (131, 345), (137, 345), (173, 351), (178, 352), (208, 356)]
B_RAILS = [
    [(91, 295), (112, 298), (151, 305), (174, 310)],
    [(91, 259), (120, 264), (156, 272), (178, 276)],
    [(108, 230), (133, 237), (161, 243), (187, 249)],
    [(111, 202), (140, 215), (170, 220), (194, 225)],
    [(123, 183), (149, 192), (173, 197), (198, 207)],
    [(132, 167), (152, 173), (177, 179), (197, 186)],
]
# Window centre, setback, sill, lower lip, return half-width, pitch in
# plan and elevation. Last three are auxiliaries for the nearby V25.
START = np.r_[
    112.59,
    1.03,
    5.95,
    4.536,
    2.53,
    0.934,
    1.1874,
    -34.303,
    5.65,
    117.62,
    87.91,
    1.53,
    -12.71,
    2.407,
    0.359,
    0.015,
    956,
    336,
    448,
    -0.03,
    116.75,
    1.58,
    -33.52,
    3.91,
    0.836,
    0.015,
    312,
    232.5,
    243,
    0,
    115.206,
    3.78,
    0.347,
]
SIGMA = np.r_[
    0.25,
    0.152,
    0.25,
    0.135,
    0.113,
    0.0021,
    0.004,
    0.25,
    0.3,
    0.35,
    8,
    0.13,
    9,
    0.32,
    0.2,
    0.07,
    30,
    5,
    5,
    0.05,
    4,
    0.33,
    4,
    0.52,
    0.31,
    0.21,
    140,
    37,
    51,
    0.143,
    0.132,
    0.175,
    0.039,
]


def measurements(p):
    x, d, b, lip, rail, step, pitch, v25, y25, x25 = p[:10]
    g = WIDTH - 3 * step

    def glass(u, h):
        return [x + u, b + h, -38.4 - d]

    A = p[10:20]
    B = p[20:30]
    items = []

    def add(cam, key, xyz, aim, sd=1.3):
        items.append((cam, key, xyz, aim, sd))

    def barx(cam, key, left, right, y, cx, sigma):
        world = np.linspace(left, right, 9)
        uv = render(world, cam)
        u = np.interp(y, uv[::-1, 1], np.linspace(1.0, 0, 9))
        for _ in range(2):
            x0 = np.asarray(left) + u * (np.asarray(right) - left)
            p0, p1 = render(np.asarray([x0, x0 + 0.002 * (np.asarray(right) - left)]), cam)[:, 1]
            u += 0.002 * (y - p0) / (p1 - p0)
        add(cam, key, np.asarray(left) + u * (np.asarray(right) - left), [cx, None], sigma)

    for y, *axes_x in A_BARS:
        for j, u in enumerate(axes_x):
            if u is None:
                continue
            barx(A, "iron", glass((j - 1) * step, 0), glass((j - 1) * step, 20), y, u, 0.91)
    for n, *row in A_GLASS:
        for j, y in enumerate(row):
            if y is not None:
                add(A, "panels", glass((j - 1.5) * step, n * pitch), [None, y], 1.4 if n < 3 else 2.7)
    add(A, "panels", glass(step * 1.5 + g / 2, 0), [380.3, None], 1.1)
    add(A, "rose", glass(0, HEIGHT - 1.478), [352, 220], 4.5)
    add(A, "sill", [x + rail, lip, -38.25], [404, 723], 4.7)
    add(A, "sill", [x, lip, -38.25], [None, 719], 3.2)
    # For verification, not as assumed physical dimensions of the other
    # opening. Fit the actual V25 plane whether it is recessed in the
    # current model or not.
    for n, y in enumerate(A_V25):
        add(A, "east", [x25, y25 + 1.14 * (15 - n), v25], [None, y], 2.1)
    add(A, "east", [x25, y25 + 20.98, v25], [517, 199], 4.3)
    for yy, v in [(285, 517.2), (385, 524), (537, 531), (615, 534)]:
        barx(A, "east", [x25, y25, v25], [x25, y25 + 19, v25], yy, v, 3.72)
    # Tangent to the straight main shaft at X=107.2, Z=-28.8, not to
    # the engaged pier at the back of the bay.
    base = np.array([107.2, 0, -28.8])
    sight = base - A[:3]
    sight[1] = 0
    v = sight / np.linalg.norm(sight)
    alpha = 1.232 / np.linalg.norm(sight)
    for side, end in [(-1, [408.1, 409.7, 410.6, 412.1]), (1, [489.3, 497.6, 504.3, 511.1])]:
        tangent = base + 1.232 * (np.sqrt(1 - alpha**2) * side * np.cross(v, [0, 1, 0]) - alpha * v)
        for y, u in zip([264, 392, 565, 727], end):
            barx(A, "shaft", tangent, tangent + [0, 19, 0], y, u, 4.3)
    for j, xy in enumerate(B_BASE):
        add(B, "base", glass((j // 2 - 1.5) * step + (j % 2 - 0.5) * g, 0), xy, 1.94)
    for n, line in enumerate(B_RAILS):
        for i, xy in enumerate(line):
            add(B, "cross", glass((i - 1.5) * step, (n + 1) * pitch), [None, xy[1]], 2.8)
    add(B, "slope", [x + rail, lip, -38.25], [253, 405], 6.7)
    add(B, "slope", [x - rail, lip, -38.25], [None, 379], 6.7)
    add(B, "head", glass(0, HEIGHT - 1.47), [183, 90], 6.4)
    # Centres of the thirteen *visible* coats in the slide. The left edge
    # cuts through a coat. No count for a full heraldic frieze is assumed.
    for j, u in enumerate([7, 31, 56, 82, 105, 127, 149, 169, 189, 208, 227, 245, 265]):
        add(
            B,
            "shields",
            [p[30] + (j - 12) * p[32], p[31], -38.354],
            [u, 422 + (u - 7) * 22 / 258 if j in [0, 12] else None],
            1.85,
        )
    for j, xy in enumerate([(156, 176), (182, 181)]):
        add(B, "head", glass((j - 0.5) * step, 6 * pitch), xy, 6.3)
    return items


def evaluate(p, photo=True):
    if not photo:
        # Use the actual render coordinates, not the position of the
        # historical marker before the rounded model parameters. In
        # particular the rose hub in the 40% view is 299 px above the
        # last tie. The two crest marks in B are at the sixth bar.
        p = p.copy()
        p[:7] = p[:7].round(4)
        p[30:] = p[30:].round(5)
    rows = measurements(p)
    out = []
    for cam, slug in [(p[10:20], "A"), (p[20:30], "B")]:
        values = [t for t in rows if np.array_equal(t[0], cam)]
        pts = np.array([t[2] for t in values])
        if not photo:
            for i, (_, key, _, _, _) in enumerate(values):
                if key == "rose" or key == "head" and pts[i, 1] > 24:
                    pts[i, 1] = p[2] + 16 * p[6] + 299 * WIDTH / 523
                    pts[i, 2] = -38.4 - p[1] + 0.001
                elif key in ("sill", "slope"):
                    pts[i, 2] = -38.4 + 0.156
                elif key == "shields":
                    pts[i, 2] = -38.4 + 0.0507
                elif key in ("panels", "cross", "head", "base", "iron"):
                    pts[i, 2] += 0.002
        px = render(pts, cam if photo else np.r_[cam[:9], 0.0])
        for pos, xy, (_, key, _, aim, sd) in zip(pts, px, values):
            subset = np.array([k is not None for k in aim])
            err = xy[subset] - np.array(aim, float)[subset]
            out.append([slug, key, np.array(pos), aim, xy, sd, err])
    return out


def fit():
    def fun(p):
        raw = np.concatenate([dif / sd for *_, sd, dif in evaluate(p)])
        clear = min(0, np.hypot(p[10] - 88, p[12] + 9.6) - 3.055)
        return np.r_[
            raw / np.sqrt(np.sqrt(1 + ((raw / 3.7) ** 2))),
            (p - START) / SIGMA,
            clear / 0.031,
            max(0, p[30] - 115.315) / 0.026,
        ]

    return least_squares(fun, START, x_scale="jac", max_nfev=180).x


def report(p):
    # Keep the separately surveyed V25 out of the report on V26. V25
    # provides initial camera constraints only. The hero photograph is
    # shown with a pinhole camera, without artificial lens distortion.
    a = p[10:20]
    b = p[20:30]

    def camera(c, w, h):
        return {
            "camera": {
                "eye": np.round(c[:3], 7).tolist(),
                "target": np.round(c[:3] + 8 * axes(c[3:6])[0], 7).tolist(),
            },
            "roll": round(float(c[5]), 8),
            "shift": round(float(1 - 2 * c[8] / h), 8),
            "hShift": round(float(1 - 2 * c[7] / w), 8),
            "fov": round(float(np.degrees(2 * np.arctan(0.5 * h / c[6]))), 8),
        }

    errors = {}

    def numbers(e):
        return {
            "observations": len(e),
            "rms": round(float(np.sqrt(np.mean(np.square(e)))), 3),
            "max": round(float(np.max(np.abs(e))), 3),
        }

    for hist in (True, False):
        groups = {}
        for slug, key, xyz, aim, px, sd, dif in evaluate(p, hist):
            groups.setdefault(slug + "/" + key, []).extend(dif)
            if key not in ["east", "shaft"]:
                groups.setdefault(slug, []).extend(dif)
        errors["photo" if hist else "projection"] = {key: numbers(vals) for key, vals in groups.items()}
    data = {
        "local": np.round(p[:7], 7).tolist(),
        "row": np.round(p[30:], 7).tolist(),
        "photo": camera(a, 672, 896),
        "slide": camera(b, 465, 486),
        "errors": errors,
    }
    (HERE / "alignment.json").write_text(json.dumps(data, indent=2) + "\n")
    A = errors["projection"]["A"]
    options = {
        **data["photo"],
        "stat": f"基准为 672 × 896 像素。V26 共 {A['observations']} 项横纵坐标，透视重投影均方根偏差 {A['rms']:.2f} 像素，最大偏差约 {A['max']:.1f} 像素，出现在顶端玫瑰窗。原片窗下的临时围挡未留在模型里。色彩取自修复后的展图，人物轮廓参考 1911 年画稿。",
    }
    rec = {
        "key": "carloStudy",
        "index": 203,
        "title": "从北廊望向圣嘉禄彩窗",
        "read": "两根石柱之间，四列彩窗下方有一段向内倾斜的石板。留意中央两座小尖塔比两侧高一格。",
        "photo": "milan/tecla/hime-1.jpg",
        "credit": {
            "author": "HiMeTop contributors, Università Campus Bio-Medico di Roma",
            "license": "CC BY-SA 3.0",
            "page": "https://himetop.wikidot.com/six-physicians-portraits",
        },
        "frame": [672, 896],
        "options": options,
    }
    (HERE / "pairs.json").write_text(json.dumps([rec], indent=2, ensure_ascii=False) + "\n")
    # The inner glass has catalogue width. The outer stone opening is
    # measured separately in the exterior. Neither plane replaces the other.
    names = ["x", "back", "sill", "stage", "lip", "step", "pitch"]
    dims = {k: round(float(v), 4) for k, v in zip(names, p[:7])}
    dims["shields"] = np.round(p[30:], 5).tolist()
    (MODEL / "layout.json").write_text(json.dumps(dims, indent=2) + "\n")


if __name__ == "__main__":
    p = fit()
    print("parameters", p)
    for hist in (True, False):
        print("photo" if hist else "perspective")
        errors = {}
        for slug, key, xyz, aim, px, sd, dif in evaluate(p, hist):
            errors.setdefault(slug + "/" + key, []).extend(dif)
            if hist and np.linalg.norm(dif) > sd * 2:
                print(slug, key, aim, np.round(px, 2))
        for title, err in errors.items():
            print(title, len(err), round(np.mean(np.square(err)) ** 0.5, 2), round(np.max(np.abs(err)), 2))
    report(p)
