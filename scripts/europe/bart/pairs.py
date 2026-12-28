"""Reproduce the verified views. The rear camera is moved into the walkable strip."""

import json

import numpy as np
from camera import Camera, here, source
from scipy.optimize import least_squares

angle = np.deg2rad(221.75)
cs, sn = np.cos(angle), np.sin(angle)
M = np.array([[cs, 0, sn], [0, 1, 0], [-sn, 0, cs]])
C = np.array([135.965, 1.932, 16.883])


def world(x):
    return np.array(x) @ M.T + C


def axes(r):
    a, e, b = r
    s, c = np.sin(a), np.cos(a)
    forward = np.array([s * np.cos(e), np.sin(e), c * np.cos(e)])
    right = np.array([-c, 0, s])
    up = np.cross(right, forward)
    return np.stack([forward, right * np.cos(b) + up * np.sin(b), up * np.cos(b) - right * np.sin(b)])


def project(worldpts, cam):
    yaw, pitch, roll, flen, cx, cy = cam[3:]
    z, x, y = (worldpts - cam[:3]).dot(axes([yaw, pitch, roll]).T).T
    return np.column_stack([cx + flen * x / z, cy - flen * y / z])


def initial(name, shape):
    q = 44 if name == "front" else 46
    c = Camera(q) if q == 44 else Camera(q, json.loads((here / "back.json").read_text())["46"])
    f, r, u = c.rotation[2] @ M.T, c.rotation[0] @ M.T, -c.rotation[1] @ M.T
    a = np.arctan2(f[0], f[2])
    b = np.arcsin(f[1])
    g = np.arctan2(r[1], u[1])
    return np.r_[world(c.eye), a, b, g, c.focal * shape[1] / c.h, np.array(shape) * 0.5]


def as_pair(q, key, title, read, frame, cam, stat):
    photo = source[str(q)]
    W, H = frame
    a, p, r, f, cx, cy = cam[3:]
    eye = cam[:3]
    target = eye + axes([a, p, r])[0] * 2.6
    return dict(
        key=key,
        title=title,
        read=read,
        photo="milan/bart/" + photo["file"],
        credit=dict(
            author="Giovanni Dall’Orto" if str(q).startswith("da") else photo["author"],
            license=photo["license"],
            page=photo["url"],
        ),
        frame=frame,
        options=dict(
            camera=dict(eye=eye.round(6).tolist(), target=target.round(6).tolist()),
            fov=round(np.rad2deg(2 * np.arctan(H * 0.5 / f)), 6),
            roll=round(r, 8),
            hShift=round(1 - 2 * cx / W, 8),
            shift=round(1 - 2 * cy / H, 8),
            stat=stat,
        ),
    )


def front_pair():
    frame = [720, 1080]
    cam = initial("front", frame)
    return as_pair(
        44,
        "bart2025",
        "圣巴多禄茂回到唱经席后方",
        "这张 2025 年 6 月 14 日的照片拍于修复和移位之后。留意左手书卷的倾角、右手下的垂带，以及脚边两行刻字。柱面和侧光按另外两张新址照片校准。",
        frame,
        cam,
        "22 张实拍联合标定，长边 1512 像素下平均重投影误差 0.86 像素。这个值只衡量匹配点，不代表整座雕像的尺寸精度。",
    )


def rms(d):
    return np.sqrt(np.mean(np.square(d).sum(1)))


# Crown, shoulder, triceps, hand and hanging strips. The rear has too few
# shared features for a completely automatic pose and is fitted separately.
reverse = [
    ([-0.021, 1.953, 0.0], 119, 78),
    ([-0.167, 1.60, -0.18], 144, 96),
    ([0.191, 1.56, -0.16], 81, 127),
    ([-0.301, 1.263, -0.21], 156, 136),
    ([-0.36, 0.936, -0.075], 182, 203),
    ([-0.301, 0.704, -0.063], 172, 255),
    ([0.225, 1.20, -0.235], 63, 187),
    ([0.226, 1.049, -0.198], 67, 209),
    ([0.36, 1.193, -0.01], 50, 206),
    ([0.251, 0.673, -0.13], 73, 269),
    ([0.247, 0.379, -0.094], 70, 337),
    ([-0.084, 0.567, -0.068], 139, 309),
    ([0.069, 0.625, 0.145], 104, 327),
]


def back_pair():
    W, H = frame = [628, 1080]
    cam = initial("back", frame)
    eye = np.array([137.81, 1.756, 17.34])
    p = world([q[0] for q in reverse])
    target = (np.array([q[1:] for q in reverse]) - [120, 200]) * H / 400 + [W / 2, H / 2]
    v = cam[3:].copy()

    def cost(q):
        return np.r_[
            (project(p, np.r_[eye, q]) - target).ravel(), (q - v) * [21, 21, 70, 0.012, 0.55, 0.55]
        ]

    result = least_squares(cost, v, x_scale="jac", loss="soft_l1", f_scale=18, max_nfev=300)
    cam = np.r_[eye, result.x]
    value = rms(project(p, cam) - target)
    return as_pair(
        46,
        "bartBack",
        "从后面看肩上的垂褶",
        "2025 年 6 月 4 日的照片从后方仰拍。看两肩之间的斜褶、手和下垂的长条。原相机紧贴斜壁，漫游机位往通道内移，背部和支撑石柱仍有估测区域。",
        frame,
        cam,
        f"按 {len(reverse)} 个轮廓点估算，长边 {H} 像素下均方根偏差约 {value:.1f} 像素。背面纹理来自背拍，照明和局部遮挡有差异。",
    )


def dragon_pair():
    W, H = frame = [726, 770]
    slope = 0.739896981
    c, s = np.cos(slope), np.sin(slope)
    spec = [[-3.259, 3.551], [-1.798, 3.551], [-1.798, 2.049], [-3.259, 2.049]]
    points = np.array([[136.781565 - c * u - s * 0.027, y, 19.2 + s * u - c * 0.027] for u, y in spec])
    target = np.array([[29, 33], [267, 31], [299, 296], [16, 304]]) * [W / 308, H / 326]
    guess = np.r_[136.88, 1.586, 15.49, 0.638, 0.53, 0, 964.0, W / 2, H / 2]

    def fun(q):
        return np.r_[
            (project(points, q) - target).ravel(),
            (q - guess) * [0.51, 4, 0.51, 1, 1, 8, 0.003, 0.12, 0.12],
        ]

    sol = least_squares(
        fun,
        guess,
        x_scale="jac",
        bounds=(
            [134, 1.28, 12, 0.15, 0.12, -0.3, 491, 297, 304],
            [138.44, 1.98, 17, 1.23, 1, 0.3, 1628, 430, 448],
        ),
    )
    cam = sol.x
    value = rms(project(points, cam) - target)
    return as_pair(
        "da179",
        "mondragone",
        "转角东面的龙纹铭牌",
        "先找盾牌上方的龙，再看底行的纪年和右下角的缺口。2007 年的这块石牌与 2025 年换位后的圣像左侧背景吻合。",
        frame,
        cam,
        f"对齐石牌四角，长边 {H} 像素下均方根偏差约 {value:.1f} 像素。刻字沿用实拍，浮雕的深度按影调估算。",
    )


def memorial_pair():
    W, H = frame = [904, 600]
    marks = [
        [-0.835, 4.62, 0.338, 79, 43],
        [0.835, 4.62, 0.338, 276, 58],
        [0.835, 2.65, 0.426, 310, 238],
        [-0.835, 2.65, 0.426, 66, 231],
        [1.083, 4.388, 0.396, 325, 106],
        [1.664, 4.388, 0.396, 383, 104],
        [1.664, 2.778, 0.408, 416, 241],
        [1.083, 2.778, 0.408, 360, 242],
        [0.94, 4.63, 0.776, 306, 45],
        [-0.94, 2.614, 0.776, 22, 267],
        [0.94, 2.614, 0.776, 352, 275],
    ]
    points = np.array([[133.05 - u, y, 19.2 - d] for u, y, d, *_ in marks])
    target = np.array([a[3:] for a in marks]) * [W / 435, H / 289]
    guess = np.r_[132.4, 1.446, 15.835, 0.186, 0.61, 0.015, 1040, W / 2, H / 2]

    def fun(q):
        return np.r_[
            (project(points, q) - target).ravel(),
            (q - guess) * [0.37, 9, 0.45, 3, 4, 11, 0.003, 0.083, 0.09],
        ]

    sol = least_squares(
        fun,
        guess,
        x_scale="jac",
        bounds=(
            [130, 1.18, 12, -0.8, 0.11, -0.3, 426, 344, 204],
            [134.5, 1.97, 17.65, 0.93, 1.22, 0.3, 2110, 551, 412],
        ),
    )
    cam = sol.x
    value = rms(project(points, cam) - target)
    return as_pair(
        "da182",
        "caracciolo",
        "黑色大理石墓上的卧像",
        "在圣巴多禄茂像西侧，卡拉乔洛枢机的卧像上方竖立着三尊立像。墓框与柱子单独建模，人物按近照起伏。照片未拍清的底部刻文没有补写。",
        frame,
        cam,
        f"按 {len(marks)} 个轮廓点拟合，长边 {W} 像素下均方根偏差约 {value:.1f} 像素。雕像进深和石材反光有差异。",
    )


if __name__ == "__main__":
    views = [front_pair(), back_pair(), dragon_pair(), memorial_pair()]
    for v in views:
        print(v["key"], v["options"])
    (here / "pairs.json").write_text(json.dumps(views, ensure_ascii=False, indent=2) + "\n")
