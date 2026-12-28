"""Separate the accessible route from the calibrated photographic views."""

from common import CHECK, load, save

stops = [
    (
        "gospelFold",
        "左下 · 披肩与叶托",
        "贴近左侧窗脚，第一尊石像一只手横在胸前，另一只手沿披风下垂。脚下的短托向内收成一束卷叶。",
        [138.54861, 1.63, 9.1724],
        15.28,
        29,
        [8, 3247, 441],
        [475, 782],
        3.8,
    ),
    (
        "gospelBent",
        "左二 · 向下伸出的手",
        "从左下往上数第二层。看人物倾侧的头、伸向前方的手和一直落到脚边的衣边。",
        [134.51, 1.63, 11.96],
        10.45,
        5,
        [193, 558, 564],
        [526, 790],
        6.2,
    ),
    (
        "gospelPalms",
        "左三 · 合起的手",
        "双手在胸前相合，左侧的袖口向外拱起。石座下垂的花盖朝着下一尊像的头顶。",
        [132.0, 1.63, 13.22],
        8.45,
        29,
        [478, 2014, 337],
        [514, 766],
        4.5,
    ),
    (
        "gospelKnee",
        "左四 · 方形物与衣摆",
        "左边第四尊托着一件方形物。顺着右侧衣摆往下看，露出一小截腿和脚尖。",
        [127.988, 1.63, 13.45],
        7.48,
        29,
        [648, 1598, 300],
        [507, 746],
        3.94,
    ),
    (
        "gospelTablet",
        "右下 · 斜托的方板",
        "右边最低处的人物把方板斜托在身前。衣纹从板下绕向膝边，脚边是较短的石托。",
        [141.69, 1.63, 6.06],
        14.86,
        29,
        [2758, 2265, 484],
        [484, 820],
        3.35,
    ),
    (
        "gospelMantle",
        "右二 · 折回的披风",
        "右侧第二层的头偏向窗心。一道突出的衣褶从肩头横穿胸前，向另一侧折回。",
        [142.12, 1.63, 5.92],
        11.34,
        29,
        [2550, 1479, 551],
        [529, 811],
        4.6,
    ),
    (
        "gospelRim",
        "右三 · 迎光的肩",
        "肩头一线亮边与衣袖相接，旁边深槽里的石面几乎落在阴影中。",
        [143.80, 1.63, 3.8],
        8.6,
        32,
        [2704, 1332, 469],
        [483, 732],
        4.5,
    ),
    (
        "gospelShade",
        "右四 · 逆光处的轮廓",
        "窗洞临近弯起的位置，第四尊像的肩线还能和尖拱分开。再往上只保留较粗的轮廓。",
        [142.55, 1.63, 2.28],
        7.51,
        32,
        [2587, 989, 380],
        [429, 614],
        4.7,
    ),
]


def assemble():
    from sources import credit
    from stations import comparison

    pairs = []
    tour = []
    views = {}
    registry = load("sections")
    for i, (key, title, caption, eye, fov, code, area, size, exposure) in enumerate(stops):
        section = registry["-1" if i < 4 else "1"][i % 4]
        target = section["centre"].copy()
        target[1] = round((section["ledge_y"] + section["head_y"]) * 0.5 - 0.092, 4)
        index = i + 264
        views[key] = [eye, target, fov]
        tour.append([index, key, title, caption])
        shot = key + "Study"
        options = comparison(code, shot, area, size, CHECK, exposure)
        light = (
            f"近照按原图亮度的 {exposure:g} 倍显示，便于查看背光石面。"
            if exposure != 1.0
            else "保留原图曝光。"
        )
        note = (
            "据不同视角交会估计，托板离地约 {:.2f} 米。浮雕、背面、衣纹与五官为近似，人物身份未定。".format(
                section["ledge_y"]
            )
        )
        if i == 4:
            note += "原片右缘未收全衣袖。"
        if i == 7:
            note += "这张照片只足以核对高处的外形和姿势。"
        options.update(stat=light + note, returnToView=True)
        pairs.append(
            {
                "key": shot,
                "index": index,
                "title": title,
                "read": caption,
                "photo": "milan/evangelists/figures/" + shot + ".jpg",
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
