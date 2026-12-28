"""Recover a metric south-side rig, matching the same-day sequence.
Use indirect (DEM-guided) patch ties across large changes of angle,
SIFT between the two co-located exposures, and a silhouette prior.
The 31 mm pose is resected only after freezing all training poses.
The final fit is relative to the terrain. Camera heights are not
accurate enough to put a pilot on the ground at a survey station.
"""

import json

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

from depth import backproject, depth
from geo import Ground, axes, project
from rim import column_samples
from south import OUT as out
from south import dims, files, ids, poses, raw, rectified, size
from tie import camera, gather

train = ids[:-1]


def initial():
    return poses("initial")


def presets():
    return poses("prior")


def reference():
    # Never reuse a mesh corrected from this solve as the initial prior.
    # outcrops.py saves the uncorrected height patches on its south pass.
    baseline = out / "input.json"
    model = Ground()
    model.details(json.loads(baseline.read_text()) if baseline.exists() else None)
    return model


def undist(p, k, u):
    x = (u - size[k] * 0.5) / 960.0
    r = (x * x).sum(-1, keepdims=True)
    return u + 960.0 * x * r * (p[7] + p[8] * r)


def project_to(p, k, X):
    t = project(p[:7], X, *size[k])
    a = t
    for i in range(3):
        a = t + a - undist(p, k, a)
    return a


def line(p, k, u):
    a = (undist(p, k, u) - size[k] * 0.5) / p[6]
    return np.c_[a, np.ones(len(a))] @ axes(*p[3:6])


def build(k, p, G):
    w, h = [round(x) for x in size[k]]
    Z = depth(G, camera(p[:7], size[k]), w, h)
    X = backproject(camera(p[:7], size[k]), Z)
    mask = (Z < 3800) & (X[:, :, 2] > 19) & (X[:, :, 1] > 376) & (X[:, :, 1] < 1930)
    mask = cv2.dilate(mask.astype("uint8"), np.ones((59, 59), "uint8"))
    r, c = np.where(mask > 0)
    im = cv2.imread(files[k], 0)
    scale = dims[k][0] / 1920.0
    x, y = int(scale * c.min()), int(scale * r.min())
    right, bottom = int(scale * (c.max() + 1)), int(scale * (r.max() + 1))
    M = cv2.resize(mask, tuple(dims[k].astype(int)), interpolation=cv2.INTER_NEAREST)
    roi = np.s_[y:bottom, x:right]
    m = cv2.createCLAHE(2.25, (27, 19)).apply(im[roi])
    sift = cv2.SIFT_create(43500, 3, 0.014, 12, 1.6, True)
    pts, F = sift.detectAndCompute(m, M[roi])
    xy = np.array([q.pt for q in pts]) + [x + 0.5, y + 0.5]
    U = xy / scale
    F = np.sqrt(F / np.maximum(1.0, F.sum(1, keepdims=True)))
    idx = np.int32(np.clip(U, [0, 0], [w - 1, h - 1]))
    xyz = X[idx[:, 1], idx[:, 0]]
    print(k, im.shape, roi, len(U), flush=True)
    return U, xyz, F


def link(k, l, L, T, p, q):
    a, x, F = L
    b, y, D = T
    matcher = cv2.FlannBasedMatcher(dict(algorithm=1, trees=4), dict(checks=72))

    def inds(a, b):
        v = matcher.knnMatch(a, b, k=2)
        return np.int32([i[0].trainIdx for i in v]), np.array(
            [i[0].distance / max(0.0001, i[1].distance) for i in v]
        )

    m, r = inds(F, D)
    n, t = inds(D, F)
    ok = (n[m] == np.arange(len(m))) & (r < 0.86) & (t[m] < 0.86)
    i = np.where(ok)[0]
    j = m[i]
    left = np.linalg.norm(a[i] - project_to(p, k, y[j]), axis=1)
    right = np.linalg.norm(b[j] - project_to(q, l, x[i]), axis=1)
    d = np.minimum(left, right)
    tolerance = 18.0 if k == 99 and l == 100 else 75.0
    m = d < tolerance
    print(k, l, len(i), m.sum(), (d < 12.0).sum(), np.round(np.percentile(d, [1, 10, 50]), 2), flush=True)
    arr = np.c_[a[i], b[j], r[i], t[j], left, right, x[i], y[j]][m]
    np.save(out / f"m{k}-{l}.npy", arr)


def sample(G, state, k, l, n, wide=True):
    p, q = state[k], state[l]
    w = {99: 4800, 100: 4800, 82: 4012, 81: 4200, 98: 4800}[k]
    scale = w / 1920.0
    im = rectified(p, k, w)
    h = im.shape[0]
    b = rectified(q, l, int(dims[l][0]))
    M = np.diag([scale, scale, 1]) @ camera(p[:7], size[k])
    L = np.diag([dims[l][0] / 1920.0, dims[l][0] / 1920.0, 1]) @ camera(q[:7], size[l])
    Z = depth(G, M, w, h)
    y, x = np.where(Z < 4100)
    i, j = max(0, y.min() - 5), max(0, x.min() - 5)
    C = np.s_[i : y.max() + 6, j : x.max() + 6]
    D = Z[C].copy()
    u, v = np.indices(D.shape, dtype="f") + 0.5
    X = ((np.stack([(v + j) * D, (u + i) * D, D], -1) - M[:, 3]) @ np.linalg.inv(M[:, :3]).T).astype("f")
    ok = (
        (X[:, :, 0] > -54)
        & (X[:, :, 0] < 654.0)
        & (X[:, :, 1] > 425.0)
        & (X[:, :, 1] < 1750.0)
        & (X[:, :, 2] > 22.0)
    )
    D[~ok] = 1.0e6
    H, _ = gather(
        X,
        D,
        im[C],
        b,
        L.astype("f"),
        spacing=(28 if wide else 19),
        r=(26 if wide else 20),
        search=72 if wide else 24,
        min_score=0.52,
        min_height=22.0,
    )
    a = project_to(p, k, H[:, :3])
    tar = H[:, 3:5] * 1920.0 / dims[l][0]
    c = raw(q, l, tar, 1920.0)
    r = np.c_[a, c, H[:, 5], H[:, :3], H[:, 6:] / scale]
    print(k, l, len(r), np.round(np.percentile(H[:, 5], [25, 50, 90]), 2), flush=True)
    np.save(out / f"c{n}_{k}-{l}.npy", r)


def extract(state, n=0):
    g = reference()
    G = g.points(-230, 811, 321, 1952, 0.84)
    for k, l in [(99, 82), (100, 82), (82, 81), (99, 81), (100, 81), (98, 99), (98, 82), (98, 81)]:
        sample(G, state, k, l, n, n == 0)


def sky(g, S, k, refit=False):
    p = S[k]
    w, h = np.int32(np.rint(size[k]))
    M = camera(p[:7], size[k])
    G = g.points(-358.0, 880.0, 273.0, 2117.0, 0.81)
    Z = depth(G, M, w, h)
    blue = rectified(p, k, 1920, True)[:, :, 0]
    f, top, points, match = column_samples(G, M, blue)
    x = np.arange(w)
    P = backproject(M, Z)[top, x]
    dx = np.gradient(gaussian_filter1d(points, 4))
    a = (
        (match > 0.86)
        & (P[:, 2] > 50)
        & (Z[top, x] < 6900)
        & (abs(points - top) < (16 if refit else 28))
        & (abs(dx) < 2.55)
    )
    uv = raw(p, k, np.c_[x + 0.5, points + 0.5], 1920)
    W = np.c_[-dx, np.ones_like(x)] / np.sqrt(1.0 + dx**2)[:, None]
    return np.c_[P, uv, W][a][::6]


def outline(p, k, T):
    return ((project_to(p, k, T[:, :3]) - T[:, 3:5]) * T[:, 5:]).sum(-1)


DIFF = {
    99: [0.42, 0.62, 0.58, 0.007, 0.006, 0.004, 11.0, 0.012, 0.009],
    100: [0.42, 0.62, 0.6, 0.007, 0.006, 0.004, 13.0, 0.012, 0.009],
    81: [44.0, 45.0, 3.0, 0.035, 0.022, 0.012, 82.0, 0.026, 0.02],
    82: [28.0, 40.0, 4.0, 0.029, 0.021, 0.014, 99.0, 0.017, 0.016],
    98: [15.0, 24.0, 3.4, 0.025, 0.017, 0.011, 46.0, 0.02, 0.014],
}
houses = np.array([[-93.1, 650.5, 25.4], [-66.1, 630.5, 28.5]])
pin = {
    99: np.array([[875, 585], [914, 580]]),
    100: np.array([[918, 525], [962, 518]]),
    98: np.array([[511.25, 825.0], [555.0, 819.0]]),
}


def anchors(g, p, k, P, T):
    terms = [(p - P[k]) / DIFF[k]]
    if k in pin:
        terms.append(((project_to(p, k, houses) - pin[k]) / [5.0, 2.7]).ravel())
    if k in (81, 82, 98):
        terms.append(np.atleast_1d((p[2] - 1.65 - g.height(*p[:2])) / 1.82))
    terms.append(outline(p, k, T) / (2.1 if k != 82 else 3.7))
    return np.concatenate(terms)


links = [(99, 82), (100, 82), (99, 81), (100, 81), (82, 81)]
query = [(98, 99), (98, 82), (98, 81)]


def load_cross(n, k, l, tc=False):
    a = np.load(out / f"c{n}_{k}-{l}.npy")
    mid = a[:, 5:8]
    keep = (a[:, 4] > 0.59) & (mid[:, 2] > 25) & (mid[:, 2] < 455)
    dist, ii = cKDTree(a[:, :2]).query(a[:, :2], 7)
    resid = np.linalg.norm(a[:, 8:10] - np.median(a[ii, 8:10], 1), axis=-1)
    keep &= resid < (7.8 if n == 0 else 3.9)
    a = a[keep]
    if len(a) > 500:
        a = a[np.random.default_rng(541).choice(len(a), 500, replace=False)]
    return a


def tri(p, q, k, l, U):
    u, v = line(p, k, U[:, :2]), line(q, l, U[:, 2:4])
    h = q[:3] - p[:3]
    uu = (u * u).sum(1)
    vv = (v * v).sum(1)
    uv = (u * v).sum(1)
    a, b = u @ h, v @ h
    den = uu * vv - uv * uv
    s = (vv * a - uv * b) / den
    t = (uv * a - uu * b) / den
    A = p[:3] + s[:, None] * u
    B = q[:3] + t[:, None] * v
    midpoint = 0.5 * (A + B)
    lens = 1.0 / ((s / p[6]) ** 2 + (t / q[6]) ** 2) ** 0.5
    cross = np.cross(u, v)
    epipolar = (cross @ h) / np.sqrt(np.maximum(den, 1.0e-8))
    return midpoint, epipolar * lens


def rel(p, q, k, l, U, g):
    X, err = tri(p, q, k, l, U)
    z = g.height(*X[:, :2].T)
    return err, X[:, 2] - z


def dual(p, q, T):
    u = line(p, 99, T[:, :2])
    v = line(q, 100, T[:, 2:4])
    return (
        1310.0
        * (u / np.linalg.norm(u, axis=1, keepdims=True) - v / np.linalg.norm(v, axis=1, keepdims=True))[
            :, :2
        ].ravel()
    )


def evaluate(states, group, g, n):
    for k, l in group:
        T = load_cross(n, k, l)
        terms = rel(states[k], states[l], k, l, T, g)
        out = []
        for v in terms:
            out.append([*np.round(np.percentile(np.abs(v), [50, 90]), 2), np.round(np.median(v), 2)])
        print(k, l, len(T), np.asarray(out).round(3).tolist(), flush=True)


def refine(g, start, n, check=False):
    group = query if check else links
    P = presets()
    keys = [98] if check else list(train)
    T = {k: np.load(out / f"sky{k}.npy") for k in keys}
    track = {(k, l): load_cross(n, k, l) for k, l in group}
    close = np.load(out / "m99-100.npy")
    close = close[np.maximum(close[:, 4], close[:, 5]) < 0.64][::24]
    unpack = lambda u: {**start, **dict(zip(keys, u.reshape(-1, 9)))}
    x = np.array([start[k] for k in keys]).ravel()
    for it in range(3):
        state = unpack(x)
        data = []
        for (k, l), a in track.items():
            e, z = rel(state[k], state[l], k, l, a, g)
            keep = (np.abs(e) < (24.0, 5.0, 2.5)[it]) & (np.abs(z) < (97.0, 45.0, 27.0)[it])
            data.append((k, l, a[keep]))

        def loss(w):
            Q = unpack(w)
            terms = [anchors(g, Q[k], k, P, T[k]) for k in keys]
            if not check:
                terms.extend([dual(Q[99], Q[100], close) / 0.18, (Q[99][:3] - Q[100][:3]) / 0.065])
            for k, l, a in data:
                e, z = rel(Q[k], Q[l], k, l, a, g)
                wt = (a[:, 4] / 0.83) ** 2
                if k == 98 and l == 99:
                    wt *= 0.69
                terms.extend([e * wt / [1.25, 0.53, 0.35][it], z * wt / [6.2, 4.1, 3.4][it]])
            return np.concatenate(terms)

        def jacobian(u):
            # Local block differences without repeated terrain lookups
            Q = unpack(u)
            blocks = []
            index = {k: slice(9 * i, 9 * i + 9) for i, k in enumerate(keys)}

            def diff(f, p):
                r = f(p)
                J = np.empty((len(r), 9))
                for i, h in enumerate(
                    (0.0006, 0.0006, 0.0006, 2.0e-7, 2.0e-7, 2.0e-7, 0.00032, 2.0e-7, 2.0e-7)
                ):
                    t = p.copy()
                    t[i] += h
                    J[:, i] = (f(t) - r) / h
                return J

            def part(f, ks):
                D = np.zeros((len(f(Q)), len(u)))
                for k in ks:
                    if k in index:
                        D[:, index[k]] = diff(lambda t: f({**Q, k: t}), Q[k])
                blocks.append(D)

            for k in keys:
                part(lambda V: anchors(g, V[k], k, P, T[k]), [k])
            if not check:
                part(lambda V: dual(V[99], V[100], close) / 0.18, [99, 100])
                part(lambda V: (V[99][:3] - V[100][:3]) / 0.065, [99, 100])
            for k, l, a in data:
                wt = (a[:, 4] / 0.83) ** 2
                if k == 98 and l == 99:
                    wt *= 0.69

                def residual(V):
                    e, z = rel(V[k], V[l], k, l, a, g)
                    return np.r_[e * wt / [1.25, 0.53, 0.35][it], z * wt / [6.2, 4.1, 3.4][it]]

                part(residual, [k, l])
            return np.vstack(blocks)

        sol = least_squares(
            loss,
            x,
            jac=jacobian,
            loss="soft_l1",
            f_scale=[2.8, 1.9, 1.5][it],
            x_scale="jac",
            max_nfev=34,
            ftol=5.0e-6,
        )
        x = sol.x
        print("stage", it, [len(c[2]) for c in data], sol.nfev, round(sol.cost, 1), flush=True)
    state = unpack(x)
    for k in keys:
        p = state[k]
        print(
            k,
            p.round(5),
            "above",
            np.round(p[2] - g.height(*p[:2]), 2),
            "sky",
            np.round(np.percentile(abs(outline(p, k, T[k])), [50, 90]), 2),
            flush=True,
        )
    evaluate(state, group, g, n)
    return state


def run(n=0):
    g = reference()
    S = initial()
    start = (
        presets()
        if not n
        else {int(k): np.array(v) for k, v in json.load(open(out / f"poses{n - 1}.json")).items()}
    )
    for group in [links, query]:
        evaluate(S, group, g, n)
    V = refine(g, start, n)
    W = refine(g, V, n, True)
    (out / f"poses{n}.json").write_text(json.dumps({k: v.tolist() for k, v in W.items()}, indent=2))
    return W


if __name__ == "__main__":
    cv2.setNumThreads(4)
    cv2.setRNGSeed(7665)
    out.mkdir(parents=True, exist_ok=True)
    g = reference()
    S = initial()
    G = g.points(-225.0, 773.0, 300.0, 1943.0, 1.0)
    # Both the random sequence and input order for FLANN are fixed.
    features = {k: build(k, p, G) for k, p in S.items() if k in (99, 100)}
    link(99, 100, features[99], features[100], S[99], S[100])
    for k in S:
        np.save(out / f"sky{k}.npy", sky(g, S, k))
    for n in (0, 1):
        extract(S, n)
        S = run(n)
