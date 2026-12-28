"""Local multi-angle measurements of the park exit west of Hálsaból.

Kirkjufellsfoss work directory, after grid.cjs and frames.py --hold.
The drone poses share an absolute-height uncertainty with the first bundle.
Do not use the two splayed edges to estimate the centre of the through road.
"""

import json
from pathlib import Path

import carpark
import municipal
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares

W = Path("work/air29")
MUNI = np.asarray(municipal.params["solution"])
P = json.loads((W / "world.json").read_text())
EN = np.array([P["e"], P["n"]])
R = np.array([[P["de"], P["dn"]], [P["dn"], -P["de"]]])
RAW = np.fromfile(W / "grade.bin", "<f").reshape(P["ny"], P["nx"])
CAM = {
    j + 1: np.diag([1.6, 1.6, 1.0]) @ v["M"]
    for j, v in enumerate(json.loads(Path("refs/air14/data/c20.json").read_text()))
}


def elevation(en):
    x, y = np.moveaxis((np.array(en) - [P["west"], P["south"]]) / P["step"], -1, 0)
    return map_coordinates(
        RAW, [y.ravel(), x.ravel()], order=1, mode="nearest"
    ).reshape(y.shape)


def lane(pt):
    return (np.array(pt)[..., :2] - EN) @ R.T


def at(uv, above=0.0):
    en = np.asarray(uv) @ R + EN
    return np.concatenate((en, (elevation(en) + above)[..., None]), axis=-1)


def see(k, xyz):
    x = np.asarray(xyz).reshape(-1, 3)
    if k in CAM:
        m = CAM[k]
        q = x @ m[:, :3].T + m[:, 3]
        uv = q[:, :2] / q[:, 2:]
    else:
        uv = municipal.shot(MUNI, k, x)
    return uv.reshape(np.shape(xyz)[:-1] + (2,))


def hit(k, uv, above=0.0):
    obs = np.asarray(uv).reshape(-1, 2)
    if k in CAM:
        m = CAM[k]
        eye = -np.linalg.solve(m[:, :3], m[:, 3])
        ray = np.c_[obs, np.ones(len(obs))] @ np.linalg.inv(m[:, :3]).T
    else:
        eye = municipal.extr(MUNI, k)[0]
        ray = municipal.ray(MUNI, k, obs)
    h = 15.0
    for _ in range(18):
        pt = eye + ray * ((h - eye[2]) / ray[:, 2])[:, None]
        h = elevation(pt[:, :2]) + above
    return pt.reshape(np.shape(uv)[:-1] + (3,))


# 4K source pixels. 74 is a check of the painted face only, since the
# camera has already risen too far to see the base of the post.
TEETH = np.array(
    [
        [[566, 2020], [609, 2020], [651, 2020], [696, 2021], [734, 2021], [779, 2021]],
        [[573, 2130], [614, 2131], [657, 2131], [700, 2131], [741, 2132], [784, 2132]],
    ]
)
SIGN = np.array([[892.0, 1934.0], [898.0, 2045.0], [903.0, 2148.0]])
STREET = np.array(
    [[[55.0, 1957.0], [1099.0, 1953.0]], [[61.0, 2059.0], [1105.0, 2054.0]]]
)


def sign_pair():
    # Fitted pose of carpark.py, re-estimated using the western lot.
    p = np.array(
        [
            23.43957,
            111.3178422,
            88.7354673,
            -0.9210408,
            -0.6881052,
            -0.0192218,
            5903.8686313,
            0.0918206,
            -0.0785318,
        ]
    )
    results = []
    for a, b in [([1230, 592], [884, 3088]), ([1258, 521], [882.5, 3060])]:

        def residual(x, wide=a, close=b):
            return np.r_[
                carpark.project(p, x) - [6560, 258] - wide, see(809, x) - close
            ]

        fit = least_squares(residual, [-38, 282, 15])
        results.append(fit.x)
        print("municipal point, residual px", fit.x.round(3), fit.fun.round(2))
    return np.array(results)


def check():
    roots = sign_pair()
    print("municipal observed height", np.diff(roots[:, 2]))
    print("game pole and face", at([2.22, 6.61]), at([2.22, 6.61], 2.075))
    print("shared frame disagreement at foot m", roots[0] - at([2.22, 6.61]))
    tooth = np.array([[-5.73 + i * 1.025, 5.85 + 0.035 * i] for i in range(6)])
    for k, picks in enumerate(TEETH, 1):
        uv = lane(hit(k, picks))
        road = lane(hit(k, STREET[k - 1], 0.092))
        print(
            k, "pitch m", np.diff(uv[:, 0]).mean(), "crossfall reference", road.round(3)
        )
        print(k, "native teeth residuals", np.round(see(k, at(tooth)) - picks, 2))
    for k, obs in enumerate(SIGN, 1):
        face = at([2.22, 6.61], 2.155)
        face[:2] -= 0.061 * np.array([np.sin(0.468), np.cos(0.468)])
        print(k, "plate residual at 4K", np.round(see(k, face) - obs, 2))


if __name__ == "__main__":
    check()
