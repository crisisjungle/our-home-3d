"""Joint adjustment of the bank, the arcades and two original street photos.
Run square.py from the directory holding the temporary IPR survey.
No network access. --photos PATH rechecks the common plane against
the archive's e2.jpg and u0.jpg. --write updates two camera rows and
the shared architectural controls. All lengths are local IPR metres.
"""

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

P = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(P))
from mostecka_match import pose, project, station

# Camera seeds held fixed so regenerating the output cannot change the fit.
# x,y,z, azimuth, elevation, focal px, roll, principal point delta x,y
SEED = {
    "u0": [1920, -512.49455, 12.2403, -159.39517, 69.056738, 11.071001, 2712.340021, 0.630701, 0.0, 0.0],
    "e2": [3840, -513.52474, 12.135, -145.82631, 48.085808, 9.153816, 3918.990543, 0.028898, 0.0, 0.0],
}
# 521 surviving matches. The second observation of a facade aperture is
# a transferred point on this plane, not an independent photo measurement.
E2 = np.array(
    [
        [0.49209635516121597, -0.23941129043358866, 1676.608336918891],
        [-0.6559849844033264, 1.432711738595183, 301.8676546715806],
        [-0.00032377868249730025, -0.0001064854223306717, 0.9100393340000645],
    ]
)
marks = {
    "u0": dict(
        crop=(310, 962, 1),
        h=1440,
        front=[
            [145, 196],
            [286, 109],
            [412, 195],
            [494, 198],
            [635, 101],
            [796, 194],
            [902, 192],
            [1047, 88],
            [1200, 187],
        ],
        jamb=[[374, 296, -1], [739, 266, -1], [1070, 253, -1]],
        plates=[[846, 152], [551, 212], [1042, 302]],
        windows=[
            [[375, 842, 949], [438, 843, 953]],
            [[390, 627, 720], [452, 629, 724]],
            [[405, 430, 515], [464, 432, 517]],
        ],
    ),
    "e2": dict(
        crop=(1550, 1290, 2290 / 1250),
        h=2560,
        front=[
            [157, 242],
            [254, 157],
            [352, 243],
            [439, 240],
            [575, 127],
            [710, 224],
            [822, 222],
            [993, 98],
            [1170, 202],
        ],
        jamb=[[531, 337, 1], [895, 290, 1], [1104, 281, -1]],
        plates=[[763, 177], [474, 251], [1077, 350]],
        windows=[
            [[1668, 1205, 1389], [1771, 1203, 1386]],
            [[1674, 837, 992], [1771, 828, 989]],
            [[1679, 497, 639], [1775, 484, 633]],
        ],
    ),
}
arches = [
    [0.559, 5.681, 13.661, 15.057],
    [7.391, 12.438, 13.598, 15.024],
    [14.103, 18.521, 13.601, 14.977],
]
signs = [[13.27, 14.164, -0.244], [8.677, 13.363, -0.719], [14.206, 12.094, 5.272 - 0.131]]
jambs = [[1.207, 4.308, 12.177], [8.704, 11.535, 12.555], [14.659, 17.225, 12.791]]


def read(key):
    s = marks[key]
    w = SEED[key][0]
    h = s["h"]
    ctr = np.array([w / 2, h / 2])
    q0 = np.asarray(SEED[key][1:])
    X, Y, K = s["crop"]

    def pair(cat):
        return np.array([[X + x * K, Y + y * K] for x, y, *_ in s[cat]])

    A = [
        station(u, v, pier(u) - 0.168)
        for l, c, y, z in arches
        for u, v in [(l, y), ((l + c) / 2, z), (c, y)]
    ]
    B = [station(u, y, d + (pier(u) if d < 1 else 0)) for u, y, d in signs]
    C = [station(j[0] if k[2] < 0 else j[1], j[2], 5.272) for j, k in zip(jambs, s["jamb"])]
    angles = np.deg2rad(108.86 + np.arange(6) * 45)
    org = np.array([-1.438, 0.905]) + np.c_[np.cos(angles), np.sin(angles)] * 1.576
    centre = (org[3:5] + org[4:6]) / 2
    D = [
        (station(u, y, d), (x, t))
        for row, (lo, hi) in zip(s["windows"], [(17.387, 19.31), (21.431, 23.226), (25.268, 27.019)])
        for (u, d), (x, a, b) in zip(centre, row)
        for y, t in [(lo, b), (hi, a)]
    ]
    d, dp = zip(*D)
    samples = dict(
        arch=(A, pair("front")), jamb=(C, pair("jamb")), sign=(B, pair("plates")), oriel=(d, np.array(dp))
    )
    return w, h, ctr, q0, samples


def residual(q, k, d):
    w, _h, ctr, _q0, samples = d
    xyz, t = samples[k]
    r = (project(q[:7], xyz, ctr + q[7:]) - t) * 1200 / w
    if k == "jamb":
        r[:, 1] = 0
    return r


def rms(r):
    return np.sqrt((r * r).sum(axis=1).mean()).round(3)


J = cv2.getPerspectiveTransform(
    np.float32([[0, 0], [1000, 0], [0, 1000], [1000, 1000]]),
    np.float32([[505, 349], [1536, 153], [412, 1409], [1628, 1407]]),
)
levels = [[92, 180], [295, 400], [515, 617]]
panes = [
    [123, 187.5, 353, 419.5, 524, 592.5, 720.5, 788.5, 893, 965],
    [129.5, 191.5, 357.5, 422, 528.5, 596.5, 721, 784, 894.5, 962.5],
    [129, 193.5, 357, 419.5, 528.5, 596, 720, 785, 894.5, 963],
]


def transform(H, M):
    p = np.c_[M, np.ones(len(M))] @ H.T
    return p[:, :2] / p[:, 2:]


# IPR 2023 level 16, y=16.2, 19.4, 21.3, 23, 25.5 and 26.8.
# The survey envelope follows the roof edge rather than the brick face.
# The ground-floor pier noses recede from east to west along the square.
bc = [-488.437, -130.047]
pc = 0.762


def pier(u):
    return 0.491 - 0.0174 * u


dd = {k: read(k) for k in marks}
pts = np.array([(u, v) for (a, b), cols in zip(levels, panes) for u in cols for v in (a, b)])
mtx = {"u0": J, "e2": E2}
obs = {k: transform(mtx[k], pts) for k in marks}


def pos(coef, p=pts):
    x, y = p.T * 0.001
    L, T, LR, TR, D, E = coef
    skew = 1 + x * D + y * E
    X = (x * (19.676 * (1 + D) + LR) + L + y * T) / skew
    Y = 27.96 + (TR - y * (17.96 * (1 + E))) / skew
    return np.array([-487.83, 0, -118.96]) + np.c_[X, Y, np.full(len(x), pc - 0.114)] @ np.array(
        [[-0.9881697, 0, -0.153294], [0, 1, 0], [-0.153294, 0, 0.9881697]]
    )


def flat(poses, coef, k):
    w, _h, ctr, _seed, _ = dd[k]
    q = poses[k]
    return (project(q[:7], pos(coef), ctr + q[7:]) - obs[k]) * 1200 / w


mask = {k: (obs[k][:, 1] > 16) & (obs[k][:, 0] < dd[k][0] - 5) for k in marks}


def part(k):
    return mask[k] & (np.arange(len(pts)) % 5 != 1)


def deq(v):
    return {"u0": v[:9], "e2": v[9:18]}, v[18:24]


# [height, radius] priors from E2, U0, P18 and IPR horizontal sections.
# Compare the projected right tangent, not a fixed 3D point on the barrel.
rims = np.array(
    [
        [14.626, 1.148],
        [14.963, 1.096],
        [18.35, 1.099],
        [18.87, 1.371],
        [19.796, 1.294],
        [22.48, 1.13],
        [23.235, 1.274],
        [24.165, 1.173],
        [24.735, 0.979],
        [27.04, 1.251],
    ]
)


def bank(q, k, rings=rims, centre=bc):
    _w, _h, c, _, _ = dd[k]
    a = np.linspace(0.732, 4.284, 57)
    y, r = rings[:, :, None].transpose(1, 0, 2)
    z = np.stack([centre[0] + r * np.cos(a), y * np.ones_like(a), centre[1] + r * np.sin(a)], axis=-1)
    p = project(q[:7], z.reshape(-1, 3), c + q[7:]).reshape(len(rings), len(a), 2)
    i = p[:, :, 0].argmax(axis=1)
    return p[np.arange(len(i)), i]


targetBank = {
    "u0": np.array(
        [
            [130, 1035],
            [126, 1012],
            [148, 755],
            [173, 721],
            [173, 648],
            [174, 465],
            [196, 407],
            [189, 337],
            [171, 297],
            [221, 142],
        ]
    ),
    "e2": np.array(
        [
            [978, 1559],
            [969, 1512],
            [999, 1088],
            [1022, 1029],
            [1019, 912],
            [1003, 577],
            [1035, 488],
            [1023, 374],
            [1003, 315],
            [1057, 35],
        ]
    ),
}
ar0 = np.asarray(arches)
screen = np.asarray(signs)


# The two levels left out of the barrel fit follow the elevation changes
# of the mouldings at the foot of each. Neither has a free correction.
def split(V):
    pose, coef = deq(V)
    arch = ar0 + V[24:36].reshape(-1, 4)
    jamb = np.array(jambs)
    jamb[:, 0] += V[36:39]
    jamb[0:2, 1] += V[39:41]
    plates = screen.copy()
    plates[:, :2] += V[41:47].reshape(-1, 2)
    rings = rims.copy()
    rings[:, 0] += V[[47, 47, 48, 49, 50, 51, 52, 53, 53, 54]]
    base = bc + V[55:57]
    return pose, coef, arch, jamb, plates, rings, base


def delta(V):
    pose, coef, A, B, C, R, b = split(V)
    xyz = np.array(
        [
            station(u, v, pier(u) - 0.168)
            for l, c, y, z in A
            for u, v in [(l, y), ((l + c) / 2, z), (c, y)]
        ]
    )
    plaque = np.array([station(u, y, d + (pier(u) if d < 1 else 0)) for u, y, d in C])
    arr = {}
    for k, q in pose.items():
        d = dd[k]
        w, _h, ctr, _seed, samples = d
        post = [station(j[0] if s[2] < 0 else j[1], j[2], 5.272) for j, s in zip(B, marks[k]["jamb"])]

        def err(cat, loc):
            return (project(q[:7], loc, ctr + q[7:]) - samples[cat][1]) * 1200 / w

        arr[k] = dict(
            front=err("arch", xyz),
            jamb=err("jamb", post)[:, :1],
            sign=err("sign", plaque),
            sash=residual(q, "oriel", d),
            bank=(bank(q, k, R, b) - targetBank[k]) * 1200 / w,
            upper=flat(pose, coef, k),
        )
    return arr


def kept(k, err):
    return dict(
        front=err["front"],
        jamb=err["jamb"],
        sign=err["sign"],
        sash=err["sash"][[0, 1, 2, 3, 8, 9, 10, 11]],
        upper=err["upper"][part(k)],
        bank=err["bank"][[0, 2, 3, 4, 5, 6, 7, 9]],
    )


# Weak priors for lens/crop metadata. Olympus SP-500UZ 6.3 mm
# (nominal 38 mm equivalent at 6.3 mm) and Canon EOS 400D at 19 mm.
# The registered versions can have different crops and principal points.
def fitting(V):
    z, t, A, _B, _C, _R, _c = split(V)
    out = [
        (t - [0.03, -0.03, -0.255, 0.687, 0.012, -0.009]) * np.array([20, 17, 15, 19, 217, 241]),
        (
            A
            - [
                [0.436, 5.626, 13.749, 15.294],
                [7.32, 12.322, 13.727, 15.27],
                [14.027, 18.258, 13.794, 15.244],
            ]
        ).ravel()
        * np.tile([29, 30, 39, 42], 3),
        V[36:41] * 50,
        V[41:47] * 49,
        V[47:55] * 23,
        V[55:57] * 73,
    ]
    for k, err in delta(V).items():
        q = z[k]
        d = dd[k]
        for a, h in dict(front=2.25, jamb=2.34, sign=2.1, sash=2.106, bank=1.09, upper=0.756).items():
            r = kept(k, err)[a]
            out.append(r.ravel() * h)
        out.append((q - d[3]) * [0.4, 9, 0.35, 0.46, 0.57, 0.002, 3, 0.066, 0.081])
        out.append([(q[5] - ({"u0": 2108, "e2": 3286}[k])) * 0.03])
    return np.hstack(out)


def limits(i):
    def c(k):
        w, h, _, seed, _ = dd[k]
        x, _y, z, a, b, fo, r, _, _ = seed
        return np.r_[
            x + 12 * i,
            12.213 if i < 0 else 12.887,
            z + 14 * i,
            a + 9 * i,
            b + 9 * i,
            fo * (1 + 0.36 * i),
            r + 3 * i,
            i * w * 0.093,
            i * h * 0.132,
        ]

    return np.r_[
        c("u0"),
        c("e2"),
        i * np.array([0.62, 0.66, 0.77, 0.94, 0.065, 0.071]),
        i * np.tile([0.39, 0.378, 0.276, 0.306], 3),
        np.full(5, 0.309 * i),
        np.full(6, 0.372 * i),
        np.full(8, 0.461 * i),
        np.full(2, 0.218 * i),
    ]


def fit():
    x0 = np.clip(np.r_[dd["u0"][3], dd["e2"][3], np.zeros(39)], limits(-1), limits(1))
    return least_squares(fitting, x0, loss="soft_l1", f_scale=6, bounds=(limits(-1), limits(1))).x


def recheck(folder):
    cv2.setNumThreads(2)
    sift = cv2.SIFT_create(contrastThreshold=0.01)

    def photo(k):
        return cv2.imread(str(folder / (k + ".jpg")), 0)

    a, b = photo("u0"), photo("e2")
    form = np.float32([[505, 349], [1536, 153], [412, 1409], [1628, 1407]])
    uv = np.float32([[0, 0], [1000, 0], [0, 1000], [1000, 1000]])
    J = cv2.getPerspectiveTransform(uv, form)
    source = np.float32(
        [
            [576, 954],
            [1540, 879],
            [483, 1038],
            [1564, 1016],
            [516, 501],
            [1276, 394],
            [506, 350],
            [1442, 617],
            [650, 713],
        ]
    )
    target = np.float32(
        [
            [1988, 1361],
            [3776, 1078],
            [1840, 1549],
            [3832, 1401],
            [1866, 635],
            [3240, 147],
            [1834, 392],
            [3539, 512],
            [2078, 921],
        ]
    )
    K = cv2.findHomography(source, target, 0)[0]

    def get(m, w):
        x = cv2.warpPerspective(m, np.linalg.inv(w), (1024, 673), flags=cv2.INTER_LINEAR)
        f, v = sift.detectAndCompute(x, np.pad(np.full((622, 975), 255, np.uint8), ((34, 17), (17, 32))))
        return np.array([k.pt for k in f]), v

    def run(K):
        pa, p = get(a, J)
        pb, q = get(b, K @ J)
        found = [m for m, n in cv2.BFMatcher().knnMatch(p, q, k=2) if m.distance < 0.709 * n.distance]
        print("found", len(found))
        x = pa[[m.queryIdx for m in found]]
        y = pb[[m.trainIdx for m in found]]
        H, mask = cv2.findHomography(
            x, y, cv2.USAC_MAGSAC if hasattr(cv2, "USAC_MAGSAC") else cv2.RANSAC, 2.6
        )
        mask = mask.astype(bool).ravel()
        print(mask.sum(), np.percentile(x[mask], [0, 50, 100], axis=0).round(2))
        return K @ J @ H @ np.linalg.inv(J), x[mask]

    for _ in range(3):
        K, _uvs = run(K)

    diff = transform(K @ J, pts) - transform(E2, pts)
    print("matched plane, corner displacement (px)", np.linalg.norm(diff, axis=1).max())
    assert np.linalg.norm(diff, axis=1).max() < 1.5


def camera(k, q, err):
    w, h, *_ = dd[k]
    t, b, r = np.deg2rad(q[[3, 4, 6]])
    up = np.array([-np.cos(t) * np.sin(b), np.cos(b), -np.sin(t) * np.sin(b)]) * np.cos(r) - np.array(
        [-np.sin(t), 0, np.cos(t)]
    ) * np.sin(r)
    result = pose(q[:7], w, h)
    result.pop("roll")
    fitted = np.hstack([np.linalg.norm(a, axis=1) for a in kept(k, err).values()])
    checked = np.vstack([err["upper"][mask[k] & ~part(k)], err["sash"][4:8], err["bank"][[1, 8]]])
    print(
        k,
        "1200px",
        {a: rms(points) for a, points in kept(k, err).items()},
        "other points",
        len(checked),
        rms(checked),
    )
    assert rms(checked) < 6 and np.sqrt(np.mean(fitted**2)) < 5.25
    return dict(
        **result,
        up=up.round(8).tolist(),
        hShift=round(-2 * q[7] / w, 8),
        shift=round(-2 * q[8] / h, 8),
        anchors=len(fitted),
        rms=round(float(np.mean(fitted**2) ** 0.5 * w / 1200), 3),
        check=len(checked),
        checkRms=float(rms(checked)),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="compare both fitted outputs to the runtime files")
    mode.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if args.photos:
        recheck(args.photos)
    result = fit()
    shots, surface, arch, jamb, plates, drum, origin = split(result)
    path = P / "arcadeCameras.json"
    book = json.loads(path.read_text())
    errors = delta(result)
    for item in book:
        key = item["key"]
        if key in shots:
            item.update(camera(key, shots[key], errors[key]))
    controls = dict(
        surface=surface.round(8).tolist(),
        arch=arch.round(4).tolist(),
        jamb=jamb.round(4).tolist(),
        plates=plates.round(4).tolist(),
        drum=drum.round(4).tolist(),
        origin=origin.round(4).tolist(),
    )
    if args.write or args.check:

        def dump(a):
            return json.dumps(a, ensure_ascii=False, separators=(",", ":"))

        text = "[\n  " + ",\n  ".join(map(dump, book)) + "\n]\n"
        out = P.parents[2] / "web/europe/prague/mostecka/square.json"
        geometry = "{\n  " + ",\n  ".join(dump(k) + ":" + dump(v) for k, v in controls.items()) + "\n}\n"
        for file, content in [(path, text), (out, geometry)]:
            if args.write:
                file.write_text(content)
            elif file.read_text() != content:
                raise ValueError(f"dated projection changed in {file}")


if __name__ == "__main__":
    main()
