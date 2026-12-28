"""Three Prague 1 photographs, DSC 5754, 5755 and 1974 respectively.

Joint bundle using architectural datums, common vertical window spacing
and the surveyed positions of the city's lamps. Lower tall windows in
the two February photographs are for checking the fit only. Units are
local metres and pixels of the published images. No source pixels used.
"""

import numpy as np, json, sys
from pathlib import Path
from scipy.optimize import least_squares
from arsenal import wall, axis
from registration import project

a = [-78.2, 21.968, -256.9]
b = [-93.7, 21.968, -257.50]
s = [-576.681, 77.62, -162.338]
t = [-563, 76.591, -148.785]


def W(k, u, y):
    start, stop = wall[k]
    e, n, L = axis(start, stop)
    xz = start + np.asarray(u)[..., None] * e
    return np.stack(np.broadcast_arrays(xz[..., 0], y, xz[..., 1]), axis=-1)


def lamp(k, y):
    x, z = {
        241: (-69.26, -268.56),
        243: (-34.71, -263.95),
        244: (-28.31, -280.82),
        245: (-42.46, -289.18),
    }[k]
    return [x, y, z]


def uv0(*points):
    return np.array(points) * 1.2 + [1000, 640]


postsA = uv0([414, 282], [526, 257], [582, 247], [642, 234], [712, 219], [801, 197], [926, 169])
postsB = np.array([[326, 329], [445, 320], [489, 312], [538, 306], [600, 298], [688, 291]])


def uv2(pts):
    return np.array(pts) * (1522 / 986) + [1038, 385]


ab = np.array([2.92, 5.39, 10.31, 14.8, 18.21, 21.36, 24.53, 27.67, 31.2, 35.21])
adj = np.array([1.08, 4.047, 7.64, 10.55])
db = [
    (0, [2, 4, 5, 6, 7, 8, 9], postsA, 4),
    (1, [2, 5, 6, 7, 8, 9], postsB, 2),
    (
        2,
        [2, 3, 4, 5, 6, 7],
        uv2([[242, 266], [345, 258], [433, 252], [524, 248], [627, 240], [740, 232]]),
        3,
    ),
]
lower = [
    (0, [2, 4, 5, 6, 7], uv0([415, 381], [526, 372], [580, 364], [642, 360], [713, 352]), 6),
    (
        1,
        [0, 1, 2, 3, 5, 6, 7],
        [[270, 392], [286, 392], [324, 394], [367, 395], [446, 395], [486, 395], [536, 396]],
        2,
    ),
    (
        2,
        [0, 1, 2, 3, 4, 5, 6, 7, 8],
        uv2(
            [
                [106, 375],
                [148, 375],
                [242, 376],
                [344, 377],
                [432, 378],
                [524, 380],
                [623, 380],
                [736, 377],
                [891, 375],
            ]
        ),
        3,
    ),
]
ends = [
    (0, [0, 1, 2, 3], np.array([[1066, 1105], [1129, 1104], [1214, 1103], [1280, 1103]]), 4),
    (1, [0, 1, 2, 3], [[69, 380], [106, 380], [159, 383], [195, 385]], 2),
]
base = [
    [
        (a, [842, 593], 6),
        (b, [996, 696], 8),
        (s, [1192, 868], 6),
        (t, [1136, 869], 6),
        ([-78.2, 4.0, -256.9], [842, 1154], 10),
        (lamp(241, 3.741), [1140, 1147], 8),
        (lamp(244, 3.459), [1593, 1185], 8),
        (lamp(245, 3.67), [2324, 1109], 8),
        (W("A1", 0, 9.71), [1371, 967], 10),
        (W("A1", 0, 3.82), [1375, 1132], 12),
        (W("A4", 0, 9.71), [2206, 733], 9),
        (W("A4", 0, 3.71), [2216, 1110], 7),
    ],
    [
        (W("A1", 0, 9.71), [250, 311], 4),
        (W("A1", 0, 3.82), [251, 409], 4),
        (W("A4", 0, 9.71), [744, 245], 4),
        (W("A4", 0, 3.71), [743, 438], 3),
        (s, [144, 257], 3),
        (t, [112, 261], 3),
        (lamp(245, 3.67), [852, 454], 4),
        (lamp(241, 3.741), [115, 418], 3),
    ],
    [
        (W("A1", 0, 9.71), uv2([61, 238]), 7),
        (W("A1", 0, 3.82), uv2([60, 418]), 6),
        (lamp(241, 3.74), [963, 1033], 12),
        (lamp(243, 3.423), [173, 1333], 10),
    ],
]


def adjust():
    def projection(q, V, i):
        _, F, U = project(q, a)
        d = V - q[:3]
        return [[1280, 848], [607.5, 405], [1280, 887.5]][i] + q[-1] * (
            d @ np.stack([np.cross(F, U), -U]).T
        ) / (d @ F)[:, None]

    init0 = np.array([-16.528, 4.151, -281.093, -99.362, 7.852, -2.118, 2051.415])
    init1 = np.array([-27.018, 5.333, -278.796, -72.769, -1.303, 0.266, 827.957])
    init2 = np.array([-21, 5.23, -269, -82.0, 3.0, 0.15, 2800.0])
    x = np.r_[init0, init1, init2, ab, adj, 8.17, 4.877, 5.43, 1.84, 4.81]
    x[7] = -26.0
    x[1] = 4.27

    weight = np.r_[
        14,
        0.68,
        20,
        9,
        4,
        1.2,
        270,
        8,
        0.36,
        10,
        9,
        4,
        1.2,
        142,
        12,
        0.55,
        18,
        24,
        11,
        1.5,
        420,
        np.full(10, 0.248),
        np.full(4, 0.167),
        0.122,
        0.12,
        0.172,
        0.19,
        0.191,
    ]
    P = [np.array([p for p, _, _ in group]) for group in base]
    T = [np.array([u for _, u, _ in group]) for group in base]
    E = [np.array([e for _, _, e in group])[:, None] for group in base]

    def r(y, report=False):
        cam = y[:21].reshape(-1, 7)
        U = y[21:31]
        V = y[31:35]
        h, l, g, win, lampH = y[35:]
        loss = [(y - x) / weight]
        for i, q in enumerate(cam):
            d = projection(q, P[i], i) - T[i]
            loss.append((d / E[i]).ravel())
            if report:
                print(i, "base", np.round(d).astype(int).T)
        for i, ls in enumerate(
            [
                [(244, 3.459, 1583, 344, 10), (241, 3.74, 1139, 980, 9), (245, 3.67, 2310, 762, 9)],
                [(245, 3.67, 859, 253, 8), (241, 3.74, 115, 316, 5)],
                [(243, 3.419, 189, 227, 14), (241, 3.74, 961, 793, 11)],
            ]
        ):
            for j, tj, xj, yj, err in ls:
                loss.append((projection(cam[i], np.array([lamp(j, tj + lampH)]), i)[0] - [xj, yj]) / err)
        for k, groups in enumerate([db, ends, lower]):
            for i, ids, pts, e in groups:
                X = W("Y2" if k == 1 else "A1", (V if k == 1 else U)[ids], [h, g, l][k])
                d = projection(cam[i], X, i) - pts
                if k < 2 or i == 2:
                    loss.append((d / e).ravel())
                if report:
                    print(
                        i,
                        "group",
                        k,
                        "med/max",
                        np.round(np.percentile(np.linalg.norm(d, axis=1), [50, 100]), 2),
                    )
        for i in range(2):
            anchors = [[4, 5, 6, 7], [5, 6, 7, 9]][i]
            X = W("A1", U[anchors], h + np.array([[0.5], [-0.5]]) * win)
            actual = (
                np.array([[215, 198, 182, 159], [279, 269, 256, 239]]) * 1.2 + 640
                if i == 0
                else np.array([[302, 291, 284, 264], [338, 335, 332, 318]])
            )
            d = projection(cam[i], X.reshape(-1, 3), i)[:, 1].reshape(2, -1) - actual
            loss.append((d / [5.2, 3.4][i]).ravel())
        return np.concatenate(loss)

    sol = least_squares(r, x, loss="soft_l1", max_nfev=155)
    assert sol.success
    r(sol.x, True)
    return sol.x


def benches(directory, raw):
    q = raw[:7]

    def pv(Q, i, X):
        return project(Q, X)[0] + [768, 560]

    # Seats on DSM components 70 and 80. Each support position follows
    # the triangulated paving, including the shorter back legs on the slope.
    points = np.array(
        [
            [87, 1329],
            [611, 1329],
            [206, 1311],
            [705, 1313],
            [1160, 1337],
            [1917, 1329],
            [1212, 1317],
            [1899, 1308],
        ]
    )
    top = np.array([[83, 1147], [616, 1129], [699, 1126], [1159, 1117], [1915, 1089], [1898, 1091]])
    field = json.loads((directory / "parkField.json").read_text())
    y = np.cumsum(field["change"]).reshape(field["rows"], field["cols"]) * 0.001

    def surf(x, z):
        u = (np.asarray(x) - field["x"]) / field["pitch"]
        v = (np.asarray(z) - field["z"]) / field["pitch"]
        i, j = u.astype(int), v.astype(int)
        s = u - i
        t = v - j
        a = y[j, i]
        c = y[j, i + 1]
        d = y[j + 1, i]
        e = y[j + 1, i + 1]
        return np.where(t <= s, a + (c - a) * s + (e - c) * t, a + (e - d) * s + (d - a) * t)

    a0 = np.array([-23.166, -277.89, 0.107, -22.963, -280.578, 0.119, 1.74, 0.468, 0.477])

    def vertices(p):
        x, z, r, a, b, v, l, w, h = p
        sides = [[-1, 1], [1, 1], [-1, -1], [1, -1]]
        rows = []
        tops = []
        for k, (x_, z_, r_) in enumerate([(x, z, r), (a, b, v)]):
            e = np.array([np.sin(r_), -np.cos(r_)])
            n = np.array([np.cos(r_), np.sin(r_)])
            V = np.array([[x_, z_] + e * s * l * 0.5 + n * t * w * 0.5 for s, t in sides])
            H = surf(*V.T)
            rows.extend(np.column_stack([V[:, 0], H, V[:, 1]]))
            tops.extend(np.column_stack([V[:, 0], np.ones(4) * (surf(x_, z_) + h), V[:, 1]])[[0, 1, 3]])
        return np.array(rows), np.array(tops)

    def joint():
        V = np.array([*q, *a0])
        K = V.copy()
        K[1] += 0.131

        def res(yy, check=False):
            Q = yy[:7]
            p = yy[7:]
            v, t = vertices(p)
            row = pv(Q, 0, v) - points
            up = pv(Q, 0, t) - top
            old = np.array([(pv(Q, 0, P) - pt) / e for P, pt, e in base[0]])
            u = raw[21:31][db[0][1]]
            wins = pv(Q, 0, W("A1", u, raw[35])) - db[0][2]
            doors = pv(Q, 0, W("A1", raw[21:31][lower[0][1]], raw[36])) - lower[0][2]
            lights = pv(Q, 0, lamp(244, 3.459 + raw[-1])) - [1583, 344]
            if check:
                print("cam", Q.round(5), "bench", p.round(4))
                for a in [row, up, wins, doors]:
                    print(np.round(np.percentile(np.linalg.norm(a, axis=1), [50, 100]), 2), end=" ")
                print("base", np.round(old.T, 1))
            sig = [
                1,
                0.26,
                0.67,
                1.5,
                0.75,
                0.67,
                69,
                0.085,
                0.123,
                0.023,
                0.096,
                0.117,
                0.023,
                0.078,
                0.025,
                0.037,
            ]
            return np.r_[
                (row / 6).ravel(),
                (up / 6).ravel(),
                (old).ravel(),
                (wins / 6).ravel(),
                lights / 10,
                (yy - V) / sig,
            ]

        p = least_squares(res, K, loss="soft_l1").x
        res(p, True)
        return p

    return joint()


if __name__ == "__main__":
    v = adjust()
    layout = benches(Path(sys.argv[1]), v)
    v[:7] = layout[:7]
    views = {}
    for i, (q, k, w, h) in enumerate(
        zip(v[:21].reshape(3, -1), ["5754", "5755", "1974"], [2560, 1215, 2560], [1696, 810, 1775])
    ):
        _, F, U = project(q, a)
        views[k] = dict(
            eye=q[:3].round(6).tolist(),
            target=(q[:3] + F * 20).round(6).tolist(),
            up=U.round(7).tolist(),
            fov=round(float(np.degrees(2 * np.arctan(0.5 * h / q[-1]))), 6),
            w=w,
            h=h,
        )
    print("joint fit", v.round(4))
    (Path(sys.argv[1]) / "winterViews.json").write_text(json.dumps(views, separators=(",", ":")) + "\n")
