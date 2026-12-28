"""Match native image crops, then fit local corrections at the measured bridge."""

import argparse
import functools
import json
import operator
from itertools import combinations, product

import numpy as np
from alcove_views import sam, single
from elbow_views import cross
from scipy.optimize import least_squares
from stations19 import IMAGES, A, W, cams, cases, crop_camera, lens, screen, size

PACK = A / "dense"
PACK.mkdir(exist_ok=True)
boxes = {
    "abut": [(-13.3, -8.7), (-5.8, 6.0), (19.27, 24.32)],
    "north": [(-11.2, -4.2), (2.45, 7.8), (19.38, 23.41)],
    "south": [(-7.6, -0.18), (-12.6, -5.41), (19.37, 23.31)],
    "edge": [(-1.49, 3.35), (-15.3, -10.32), (18.69, 21.8)],
}
views = {
    "abut": [32, 36, 76, 106, 135, 83, 84, 114, 68],
    "north": [32, 36, 76, 99, 106, 135],
    "south": [32, 36, 76, 106, 135, 83, 84, 68, 114],
    "edge": [32, 36, 76, 106, 135, 83, 84, 68, 114, 145],
}


def crop(k, box):
    a = np.array(list(product(*box)))
    xy = lens(k, screen(cams[k], a))
    wh = size(k)
    mid = (xy.max(0) + xy.min(0)) / 2
    span = max(np.ptp(xy[:, 0]), np.ptp(xy[:, 1]) * 1.5) * 1.062 + 0.08
    lo = np.maximum([0, 0], mid - span * np.array([0.5, 1 / 3]))
    hi = np.minimum(wh, mid + span * np.array([0.5, 1 / 3]))
    if np.min(hi - lo) < 55:
        return None
    return np.rint(np.r_[lo, hi]).astype(int).tolist()


def pairs():
    for group, ks in views.items():
        for i, j in combinations(ks, 2):
            if i in [114, 68, 83, 84] and j in [114, 68, 83, 84]:
                continue
            if (
                i in [32, 36, 76, 99]
                and j in [106, 83, 84, 68, 114]
                and group != "abut"
            ):
                continue
            if j in [114, 68] and i not in [106, 135]:
                continue
            if group == "abut" and j not in [106, 135] and i != 106:
                continue
            if group == "edge" and j == 145 and i not in [106, 135, 84]:
                continue
            if group == "edge" and i == 32 and j in [36, 76]:
                continue
            u, v = crop(i, boxes[group]), crop(j, boxes[group])
            if u is None or v is None:
                continue
            yield i, j, u, v, PACK / f"{group}-{i}-{j}.npz"


def table(step=2.54, cut=0.22, thr=1.34):
    for i, j, u, v, f in pairs():
        if not f.exists():
            continue
        with np.load(f) as d:
            q = np.c_[d["xy"], d["certainty"], d["fb"]]
        q = single(q[(q[:, 4] > cut) & (q[:, 5] < thr)], step).astype("d")
        if not len(q):
            continue
        q[:, :2] = lens(i, q[:, :2], True)
        q[:, 2:4] = lens(j, q[:, 2:4], True)
        yield i, j, q, f.name.split("-")[0]


def pos(k, m=cams):
    return -np.linalg.inv(m[k][:, :3]) @ m[k][:, 3]


def collect(m=cams):
    rows = []
    for a, b, q, g in table():
        P = m[a]
        B = m[b]
        x = cross(q, P, B)
        e, n, z = x.T
        u = pos(a, m) - x
        v = pos(b, m) - x
        angle = np.linalg.norm(np.cross(u, v), axis=1) / np.maximum(
            1e-7, np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1)
        )
        err = (
            np.linalg.norm(screen(P, x) - q[:, :2], axis=1)
            + np.linalg.norm(screen(B, x) - q[:, 2:4], axis=1)
        ) / 2
        scl = (
            np.linalg.norm(P[1, :3]) / np.linalg.norm(u, axis=1)
            + np.linalg.norm(B[1, :3]) / np.linalg.norm(v, axis=1)
        ) * 0.5
        meter = err / scl
        w = (
            (np.clip(angle / 0.246, 0.15, 1) ** 1.47)
            * q[:, 4] ** 1.18
            * np.exp(-((meter / 0.014) ** 2))
        )
        good = (
            (meter < 0.038)
            & (q[:, 4] > 0.248)
            & (angle > 0.052)
            & (e > -14.92)
            & (e < 4.31)
            & (n > -17.5)
            & (n < 9.16)
            & (z > 18.38)
            & (z < 24.72)
        )
        rows.append(
            np.c_[
                x,
                w,
                angle,
                err,
                q[:, 4:6],
                np.full(len(x), a),
                np.full(len(x), b),
                q[:, :4],
            ][good].astype("f")
        )
        strong = ((w > 0.081) & (angle > 0.094) & good).sum()
        print(
            f"{g:>6} {a:3} {b:3} candidates {len(q):6} accepted {good.sum():6} strong {strong:6} median error {np.median(err):.2f} px"
        )
    return np.vstack(rows)


# Hand picks on 548 px west-facing panorama crops.
marks = {
    32: [[184, 32], [187, 64], [361, 54], [363, 81]],
    36: [[197, 44], [198, 74], [385, 60], [385, 84]],
    76: [[203, 36], [205, 67], [348, 51], [352, 74]],
    99: [None, None, [365, 53], [365, 79]],
    106: [[140, 38], [140, 67], [430, 49], [428, 76]],
    135: [[174, 39], [174, 68], [407, 50], [407, 76]],
    84: [[146, 38], [146, 67], [432, 54], [432, 81]],
    83: [[129, 29], [130, 57], [441, 61], [441, 87]],
    68: [[142, 38], [143, 65], [430, 51], [430, 77]],
    114: [[143, 52], [143, 77], [430, 50], [430, 75]],
}
controls = np.array(
    [
        [-7.53, -5.484, 24.075],
        [-7.53, -5.484, 23.24],
        [-9.89, 2.587, 24.075],
        [-9.89, 2.587, 23.24],
    ]
)


def shifted(k, m=None):
    m = cams[k].copy() if m is None else m.copy()
    m[:, 3] -= m[:, :3] @ np.array([1.26, 0.033, -0.286])
    return m


ids = list(marks)
a = np.array([shifted(k) for k in ids])
ref = np.zeros((len(ids), 4, 2))
for j, k in enumerate(ids):
    _, o, s = crop_camera(cams[k], *cases["open"])
    for i, pt in enumerate(marks[k]):
        if pt is not None:
            ref[j, i] = o + s * np.array(pt) * W / 548.0
cent = np.array([screen(m, np.array([[-10.38, -1.935, 22.1]]))[0] for m in a])
scale = np.array(
    [
        np.linalg.norm(m[1, :3] - np.dot(m[1, :3], m[2, :3]) * m[2, :3])
        / (m[2] @ [-10.38, -1.935, 22.1, 1])
        for m in a
    ]
)


def out(du):
    q = du.reshape(len(ids), 4)
    g = a[:, :2] - cent[:, :, None] * a[:, 2:3]
    p = a.copy()
    p[:, :2] += (
        q[:, :2, None] * scale[:, None, None] * a[:, 2:3] + g * q[:, 2, None, None]
    )
    p[:, 0] -= q[:, 3, None] * g[:, 1]
    p[:, 1] += q[:, 3, None] * g[:, 0]
    return p


def setup():
    rows = []
    rr = np.random.default_rng(1235)
    for i, j, q, g in table(4.5, 0.42, 0.96):
        if i not in ids or j not in ids or len(q) < 12:
            continue
        ii, jj = ids.index(i), ids.index(j)
        x = cross(q, a[ii], a[jj])
        good = (
            (x[:, 0] > -18)
            & (x[:, 0] < 1.7)
            & (x[:, 1] > -13.8)
            & (x[:, 1] < 9.5)
            & (x[:, 2] > 18.8)
            & (x[:, 2] < 24.54)
        )
        if g == "edge":
            good &= x[:, 0] < -0.5
        if good.sum() < 9:
            continue
        limit = 235 if g == "abut" else 130
        t = rr.permutation(q[good])
        t = t[: min(len(t), limit * 2)]
        rows.append((ii, jj, t))
    return rows


def metrics(p, rows, idx=0):
    # fast vectorized symmetric epipolar correction in pixels of sensor B
    rr = []
    for i, j, t in rows:
        q = t[idx::2]
        rr.append(sam(q, p[i], p[j]) / scale[j])
    return np.concatenate(rr)


def landmarks(p):
    return np.stack([(screen(m, controls) - r) / s for m, r, s in zip(p, ref, scale)])


def fit():
    rows = setup()
    v = np.zeros((len(ids), 4))
    reg = np.array([0.14, 0.094, 0.011, 0.008])

    def error(q):
        p = out(q)
        return np.r_[
            metrics(p, rows),
            (landmarks(p)[ref > 0] * 0.81).repeat(38),
            (0.015 * q.reshape(v.shape) / reg).ravel(),
        ]

    for scale0 in [0.084, 0.029, 0.013, 0.009]:
        q = least_squares(
            error, v.ravel(), x_scale="jac", loss="soft_l1", f_scale=scale0, max_nfev=6
        ).x
        v = q.reshape(v.shape)
        print(
            "median and 90% EP held-out",
            np.round(np.percentile(abs(metrics(out(v), rows, 1)), [50, 90]), 4),
        )
    p = out(v)
    for i, k in enumerate(ids):
        print(k, v[i].round(4), landmarks(p)[i][ref[i] > 0].round(3))
    m = cams.copy()
    m.update(dict(zip(ids, p)))
    return m


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--match",
        action="store_true",
        help="cache correspondences with local RoMa weights on CPU",
    )
    args = parser.parse_args()
    if args.match:
        from alcove_match import check, model, save

        photos = {
            i: check(*IMAGES[i])
            for i in set(functools.reduce(operator.iadd, views.values(), []))
        }
        net = model("cpu", size=(336, 504), up=(448, 672))
        for i, j, u, v, f in pairs():
            if not f.exists():
                save(net, f, photos[i], photos[j], u, v)
        return
    files = [path for *_, path in pairs()]
    absent = [f.name for f in files if not f.exists()]
    if absent:
        raise SystemExit(
            f"Missing {len(absent)} pairs. First run register19.py --match."
        )
    m = fit()
    (A / "aligned.json").write_text(
        json.dumps({int(k): v.tolist() for k, v in m.items()})
    )
    d = collect(m)
    np.save(A / "dense.npy", d)
    print(
        "candidates",
        len(d),
        "strong",
        np.count_nonzero((d[:, 3] > 0.081) & (d[:, 4] > 0.094)),
    )


if __name__ == "__main__":
    main()
