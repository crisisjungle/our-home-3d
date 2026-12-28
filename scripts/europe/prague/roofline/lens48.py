"""A second August view, restricted to the two tiled roofs beside the tower.

Use the full-resolution V1 measurements. Anchor the camera to the original
V0 solution and fit the residue on 11 points. The last 7 projected targets
use only the final geometry. The red dormers were themselves constrained
by V0 and survey data. These checks are not independent ground truth.
"""

import json
from pathlib import Path

import numpy as np
from angles import PLATE19, camera, view_rays
from hearth import R19
from moss import basis, fit01, lo, read, transform
from registration import project
from scipy.optimize import brentq, least_squares

PHOTO = {
    **PLATE19,
    "source": "https://commons.wikimedia.org/wiki/File:20190817_Widok_z_Wie%C5%BCy_Ma%C5%82ostra%C5%84skiej_w_Pradze_1508_5571_DxO.jpg",
    "file": "prague/roofline/tower/v1.jpg",
    "sha256": "64b697a5f16d44ec4a7b471fa10e98b96f7c4b6124263beb2da000df8ed5173b",
}
center = np.array([960, 1444])
crop = np.array([1242, 2286, 1920, 2864])


def refs(P, dormers, rakes):
    L = []

    def pt(name, w, x, y, c=True):
        L.append((name, [float(a) for a in w], [x, y], c))

    # Adopt the two ends of the street edge of the tiled gable and
    # the near end of the higher ridge. Recheck against roof47.js.
    pt("ridge47", [-391.19193, 25.34669, -101.38178], 1303, 2316)
    pt("lip47", [-389.0964, 23.873, -100.81591], 1313, 2497)
    pt("finial47", [-391.1614, 25.35, -100.95303], 1264, 2304, False)
    pt("left", [-387.32729, 22.16138, -99.83844], 1284, 2675, False)
    pt("right", [-380.68499, 22.12542, -97.88705], 1298, 2879)
    for i, (x, z, y, r, h, a) in enumerate(dormers):
        U = np.array([np.cos(a), 0.0, np.sin(a)])
        D = U[::-1] * [1, 0, -1]
        C = np.array([x, y, z])

        def plane(v):
            u, d, _ = lo(v)
            return basis(u, d) @ P

        def f(u, d=0, H=0, C=C, U=U, D=D):
            return C + U * u + D * d + [0, H, 0]

        rise = rakes[i][0]

        def run(u, k, rise=rise, y=y, f=f, plane=plane):
            return brentq(lambda d: plane(f(u, d)) - y + k - rise * d, 0, 3.5)

        cap = run(0, 0)
        side = run(r, h)
        X, Y, J, A, _ = [
            (1814, 2326, 1827, 2387, 2483),
            (1471, 2487, 1478, 2547, 2632),
            (1489, 2586, 1497, 2648, 2748),
        ][i]
        pt("cap" + str(i), f(0, 0, 0.012), X, Y)
        pt("eave" + str(i), f(r, 0, -h), J, A)
        w = r - 0.082
        G = f(w, 0.111)
        G[1] = plane(G) - 0.016
        pt("step" + str(i), G, *[(1839, 2473), (1487, 2610), (1507, 2746)][i], False)
        if i > 0:
            pt(
                "join" + str(i),
                f(0, cap, cap * rise),
                *[(1696, 2482), (1737, 2581)][i - 1],
            )
            pt(
                "flank" + str(i),
                f(r, side, side * rise - h),
                *[(1606, 2549), (1650, 2653)][i - 1],
                False,
            )
    return L


def solve(w, q, train, H):
    # Build a prior for the telephoto lens by transferring a regular
    # angular grid from the wide view, then allow a small change of eye.
    full = R19.copy()
    full[5] *= 1.655
    weights = np.array(
        [
            1 / 0.3,
            1 / 0.24,
            1 / 0.21,
            1 / 0.05,
            1 / 0.07,
            0.03778,
            1 / 0.125,
            1 / 20,
            1 / 24,
        ]
    )
    pv = np.mgrid[1100:1910:46, 2120:2878:45].reshape(2, -1).T
    pts = R19[:3] + 52 * view_rays(R19, transform(pv, np.linalg.inv(H)))
    A = least_squares(
        lambda a: np.r_[(project(a, pts, center) - pv).ravel(), (full - a) * weights],
        full,
    ).x

    def params(z):
        return np.r_[(project(z, w, center) - q)[train].ravel() / 6, (A - z) * weights]

    return least_squares(params, A).x


def measure(folder):
    data = json.loads((folder / "moss.json").read_text())
    P = np.array(data["course"])[:, 1:].ravel()
    dormers = json.loads((folder / "hearth.json").read_text())["dormers"]
    H = fit01(read("v0", PLATE19["sha256"], True), read("v1", PHOTO["sha256"], True))
    marks = refs(P, dormers, data["rise"])
    w = np.array([row[1] for row in marks])
    q = np.array([row[2] for row in marks])
    train = np.array([row[3] for row in marks])
    lens = solve(w, q, train, H)
    d = np.linalg.norm(project(lens, w, center) - q, axis=1)
    for (name, _, _, use), r in zip(marks, d):
        print(name, "fit" if use else "check", round(r, 3))

    def rms(v):
        return np.sqrt(np.mean(v**2))

    a, b = rms(d[train]), rms(d[~train])
    peak = np.max(d)
    print("V1 RMS / reserved / max", a, b, peak)
    assert a < 14.3 and b < 12.5 and peak < 31
    lo, hi = crop[:2], crop[2:]
    C = (hi - lo) * 0.5
    lens[7:] += center - C - lo
    conf = camera(lens, *map(int, hi - lo), C, 7.4, 3.45)
    return {
        "key": "roof48",
        "title": "圆头瓦和三扇红屋窗",
        "photo": PHOTO,
        "crop": crop.tolist(),
        "read": "先看左边九排瓦上的苔斑和红挂件，再移向三道红窗侧板。两座屋顶的瓦缝和坡度不同。",
        "stat": f"2019 年 8 月的照片局部，宽 {int(2 * C[0])} 像素。11 点定位偏差 {a:.2f} 像素，另 7 点复查 {b:.2f} 像素，均为均方根。檐角偏差最大约 {peak:.0f} 像素。遮挡处用同坡相邻瓦排补足。",
        **conf,
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.write_text(
        json.dumps(measure(args.folder), indent=1, ensure_ascii=False) + "\n"
    )
