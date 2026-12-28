"""Local camera bundle and dry ground heights under the Kirkjufellsfoss decks.

Run from the reconstruction cache. Manual marks on the Jan 2026 municipal
photographs, the 1:500 plan, the existing bridge and skyline give a rough pose.
Cross-season ground is a soft prior. The third view has no measured GPS or
gimbal pose. Both oblique photographs solve independently for radial distortion,
and the edited portrait also for its principal point. The near vertical photo
is linked to both by features on initial terrain orthorectifications.

No pixels from these photographs are exported. A terrain-matching residual
or a residual between the cameras is NOT an absolute survey accuracy.
"""

import itertools
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from geo import Ground
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

W = Path("work/town")
Q = Path("refs/field13/municipal")
params = json.loads(Path(__file__).with_name("municipal.json").read_text())
ks = 806, 809, 822
src = {806: (8064, 4536), 809: (4536, 6804), 822: (8064, 4536)}
J = {k: i for i, k in enumerate(ks)}
B = np.array(params["base"])
g = Ground(True)
origin = np.array([-10.38, -1.935])


def marks(k):
    rows = [
        (row[0], row[J[k] + 1], key)
        for key, row in params["plan"].items()
        if len(row) > J[k] + 1
    ]
    xyz, obs, keys = zip(*rows)
    uv = np.array(obs)
    return np.array(xyz), uv[:, :2], uv[:, 2], keys


plates = {k: marks(k) for k in ks}
anchors = {
    int(k): (np.array(d)[:, :3], np.array(d)[:, 3:5], np.array(d)[:, 5])
    for k, d in params["landmarks"].items()
}


def extr(v, k):
    j = J[k]
    p = v[j * 9 : j * 9 + 9]
    return p[:3], Rotation.from_rotvec(p[3:6]).as_matrix() @ B[j], p[6], p[7:9]


def centre(v, k):
    return np.array(src[k]) * 0.5 + (v[30:32] if k == 809 and len(v) > 30 else 0.0)


def shot(v, k, X):
    c, R, f, d = extr(v, k)
    u = (X - c) @ R.T
    uv = u[:, :2] / u[:, 2:]
    r = np.sum(uv * uv, axis=1, keepdims=True)
    return uv * f * (1.0 + r * (d[0] + d[1] * r)) + centre(v, k)[None, :]


def ray(v, k, uv):
    _c, R, f, d = extr(v, k)
    k0 = (uv - centre(v, k)[None, :]) / f
    x = k0
    for j in range(3):
        r = np.sum(x * x, axis=1, keepdims=True)
        x = k0 / (1 + r * (d[0] + d[1] * r))
    return np.c_[x, np.ones(len(x))] @ R


def cross(v, ka, kb, left, right):
    ca, Ra, fa, _da = extr(v, ka)
    cb, Rb, fb, _db = extr(v, kb)
    l = ray(v, ka, left)
    r = ray(v, kb, right)
    t = (cb - ca) / np.linalg.norm(cb - ca)
    n = np.cross(t, l)
    m = np.cross(r, t)
    slope = np.sqrt(
        np.sum(((n @ Rb.T)[:, :2] / fb) ** 2 + ((m @ Ra.T)[:, :2] / fa) ** 2, axis=1)
    )
    return np.sum(n * r, 1) / slope


def rays3(v, ka, kb, left, right):
    da, db = ray(v, ka, left), ray(v, kb, right)
    c0, c1 = extr(v, ka)[0], extr(v, kb)[0]
    offset = c1 - c0
    axis = np.cross(da, db)
    den = np.sum(axis * axis, 1)
    t = np.stack(
        [
            (np.cross(offset, db) * axis).sum(1) / den,
            (np.cross(offset, da) * axis).sum(1) / den,
        ],
        1,
    )
    p, q = da * t[:, 0, None] + c0, db * t[:, 1, None] + c1
    return (p + q) * 0.5, np.linalg.norm(p - q, axis=1)


def orient(v, enu):
    ma = np.array([[np.cos(v[32]), np.sin(v[32])], [-np.sin(v[32]), np.cos(v[32])]])
    return (np.asarray(enu) - origin) @ ma * (1 + v[33]) + origin


def pts(v, k):
    X = plates[k][0].copy()
    m = X[:, 2] > 0
    X[m, :2] = orient(v, X[m, :2])
    X[:, 2] = np.r_[24.1, v[27:30]][X[:, 2].astype(int)]
    return X


def repro(v, k):
    return shot(v, k, pts(v, k)) - plates[k][1]


def run(k):
    f = W / f"raw{k}.npz"
    if f.exists():
        z = np.load(f)
        return z["xy"], z["v"]
    image = cv2.imread(str(Q / f"DJI-0{k}-000.jpg"), cv2.IMREAD_REDUCED_GRAYSCALE_2)
    im = cv2.createCLAHE(2.4, (12, 12)).apply(image)
    sift = cv2.SIFT_create(
        nfeatures=15800, nOctaveLayers=4, contrastThreshold=0.015, edgeThreshold=12
    )
    kp, x = sift.detectAndCompute(im, None)
    xy = (np.asarray([p.pt for p in kp]) + 0.5) * 2
    v = np.sqrt(x / (np.sum(x, 1, keepdims=True) + 1e-7))
    np.savez(f, xy=xy, v=v)
    return xy, v


def match_far(a, b):
    pa, da = run(a)
    pb, db = run(b)
    fl = cv2.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 64})
    qa = fl.knnMatch(da, db, k=2)
    qb = fl.knnMatch(db, da, k=2)

    def pairs(df):
        return [
            (u.queryIdx, u.trainIdx) for u, v in df if u.distance < v.distance * 0.828
        ]

    pr = list(set(pairs(qa)) & {(b, a) for a, b in pairs(qb)})
    if len(pr) < 15:
        print(a, b, len(pr))
        return
    q, r = np.array(pr).T
    u, v = pa[q], pb[r]
    F, mask = cv2.findFundamentalMat(u, v, cv2.USAC_MAGSAC, 3.0, 0.9999, 30000)
    H, hom = cv2.findHomography(
        u, v, cv2.USAC_MAGSAC, 3.0, confidence=0.999, maxIters=20000
    )
    print(a, b, len(pr), mask.sum(), hom.sum(), flush=True)
    np.savez(
        W / f"pair{a}-{b}.npz",
        x=u,
        y=v,
        F=F,
        H=H,
        mask=mask[:, 0] > 0,
        hom=hom[:, 0] > 0,
    )


def near(v, eye, region, pitch, plane, eq=True):
    l, r, t, d = region
    nx, ny = round((r - l) / pitch), round((t - d) / pitch)
    img = cv2.imread(str(Q / f"DJI-0{eye}-000.jpg"), 0)
    out = np.zeros((ny, nx), np.uint8)
    for j in range(0, ny, 96):
        n, e = np.meshgrid(
            t - pitch * (0.5 + np.arange(j, min(ny, j + 96))),
            l + pitch * (np.arange(nx) + 0.5),
            indexing="ij",
        )
        xyz = np.c_[e.ravel(), n.ravel(), plane(e, n).ravel()]
        uv = shot(v, eye, xyz).reshape(n.shape + (2,)).astype(np.float32)
        out[j : j + 96] = cv2.remap(img, uv - 0.5, None, cv2.INTER_CUBIC)
    if eq:
        out = cv2.createCLAHE(2.4, (12, 12)).apply(out)
    return out


def features(v, eye, region, spacing, plane):
    pic = near(v, eye, region, spacing, plane)

    sift = cv2.SIFT_create(
        nfeatures=12500, nOctaveLayers=5, contrastThreshold=0.014, edgeThreshold=15
    )
    kp, x = sift.detectAndCompute(pic, None)
    pos = (np.asarray([p.pt for p in kp]) + 0.5) * spacing
    e, n = region[0] + pos[:, 0], region[2] - pos[:, 1]
    u = shot(v, eye, np.c_[e, n, plane(e, n)])
    w = np.sqrt(x / (np.sum(x, 1, keepdims=True) + 1e-7))
    return u, w, np.c_[e, n]


def match_near(v, f, k1, k2):
    pa, da, tx = f[k1]
    pb, db, ty = f[k2]
    fl = cv2.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 64})
    qa = fl.knnMatch(da, db, k=2)
    qb = fl.knnMatch(db, da, k=2)

    def pairs(df):
        return {
            (u.queryIdx, u.trainIdx): u.distance / v.distance
            for u, v in df
            if u.distance < v.distance * 0.893
        }

    first = pairs(qa)
    second = pairs(qb)
    pr = [
        (i, j, max(s, second[(j, i)]))
        for (i, j), s in first.items()
        if (j, i) in second and np.linalg.norm(tx[i] - ty[j]) < 4.8
    ]
    q, r, t = np.array(pr).T
    u, w = pa[q.astype(int)], pb[r.astype(int)]
    a2 = ray(v, k1, u)
    b2 = ray(v, k2, w)
    offset = extr(v, k2)[0] - extr(v, k1)[0]
    axis = np.cross(a2, b2)
    sep = np.abs(axis @ offset) / np.linalg.norm(axis, axis=1)
    keep = sep < 1.15
    print(
        k1,
        k2,
        len(pr),
        keep.sum(),
        np.percentile(sep, [10, 25, 50, 75, 90]).round(3),
        flush=True,
    )
    np.savez(
        W / f"mid{k1}-{k2}.npz", x=u[keep], y=w[keep], ratio=t[keep], sep=sep[keep]
    )


def extract():
    cv2.setRNGSeed(725)
    match_far(806, 809)
    cv2.setRNGSeed(758)
    v = np.array(params["rectify"])
    f = {k: features(v, k, (-22, 53, -9, -52), 0.043, g.height) for k in ks}
    for ka, kb in itertools.combinations(ks, 2):
        match_near(v, f, ka, kb)


def tie():
    d = np.load(W / "pair806-809.npz")
    return d["x"][d["mask"]], d["y"][d["mask"]]


def tieset():
    d = {}
    for ka, kb in itertools.combinations(ks, 2):
        res = np.load(W / f"mid{ka}-{kb}.npz")
        f = res["ratio"] < 0.875
        pa, pb = res["x"][f], res["y"][f]
        use = np.arange(len(pa)) % 2 == 0
        d[ka, kb] = pa[use], pb[use], pa[~use], pb[~use]
    return d


def residual(v, amount=1.0):
    parts = []
    for k in ks:
        _X, _u, s, _keys = plates[k]
        parts.append((repro(v, k) / s[:, None]).flatten())
        if k in anchors:
            x, y, r = anchors[k]
            parts.append(((shot(v, k, x) - y) / r[:, None]).flatten())
        _c, _R, f, d = extr(v, k)
        if len(v) > 30 and k == 809:
            parts.append(v[30:32] / [83.0, 420.0])
        parts.append(np.r_[d / [0.016, 0.025], (f - 5790) / (540 if k == 809 else 192)])
    parts.append(
        np.r_[
            (v[6] - v[24]) / 33.0,
            (v[27] - 21.38) / 0.49,
            (v[27] - v[28] - 1.67) / 0.21,
            (v[28] - v[29] - 1.44) / 0.24,
        ]
    )
    parts.append(amount * cross(v, 806, 809, a[split], b[split]) / 6.0)
    return np.concatenate(parts)


def score(v):
    print("levels", v[27:30].round(4))
    for k in ks:
        c, _R, f, d = extr(v, k)
        diff = repro(v, k)
        print(k, "C", c.round(3), "f", round(f, 2), "d", d.round(4))
        print(
            "stats",
            np.percentile(np.linalg.norm(diff, axis=1), [25, 50, 75, 90, 100]).round(2),
        )
    print(
        "epi",
        np.percentile(
            abs(cross(v, 806, 809, a[~split], b[~split])), [10, 50, 80, 90, 98]
        ),
    )


def control(v):
    for (ka, kb), (a1, b1, ta, tb) in pairs.items():
        q = abs(cross(v, ka, kb, ta, tb))
        pts, sep = rays3(v, ka, kb, ta, tb)
        dz = pts[:, 2] - g.height(pts[:, 0], pts[:, 1])
        print(
            ka,
            kb,
            len(ta),
            "epi",
            np.percentile(q, [25, 50, 90]).round(3),
            "dz",
            np.percentile(dz, [10, 50, 90]).round(2),
            "sep",
            np.percentile(sep, [50, 90]).round(3),
        )
    X, sep = rays3(v, 806, 809, a[~split], b[~split])
    d = abs(cross(v, 806, 809, a[~split], b[~split]))
    e, n, h = X.T
    dz = h - g.height(e, n)
    for title, mask in [
        ("near", (n > -150) & (n < 80)),
        ("middle", (n >= 80) & (n < 230)),
        ("meadow", (n >= 230) & (n < 900)),
        ("mountain", (n >= 900) & (n < 2000)),
        ("all", (n > -150) & (n < 900)),
    ]:
        q = mask & (d < 3) & (e > -300) & (e < 360)
        if q.sum():
            print(
                title,
                int(q.sum()),
                "gapZ",
                np.percentile(dz[q], [5, 20, 50, 80, 95]).round(2),
                "sep",
                np.percentile(sep[q], [50, 90]).round(2),
            )


def maskter(v):
    left, right = a[split], b[split]
    X, sep = rays3(v, 806, 809, left, right)
    D = X - extr(v, 809)[0]
    d = np.linalg.norm(D, axis=1, keepdims=True)
    base = np.cross(D / d, np.array([-0.158, 0.987, 0]))
    u = (d[:, 0] ** 2) / ((100 * 5800) * np.maximum(0.03, np.linalg.norm(base, axis=1)))
    sigma = 0.61 + 0.0017 * d[:, 0] + 0.71 * u
    use = (
        (X[:, 1] > -145.0)
        & (X[:, 1] < 2450)
        & (X[:, 0] > -500)
        & (X[:, 0] < 1210)
        & (sep < 1.3)
    )
    use &= (X[:, 1] > 44) | (X[:, 0] < -14) | (X[:, 0] > 115) | (X[:, 1] < -37)
    return left[use], right[use], np.maximum(0.52, sigma[use])


def terrain(v, ka, kb, left, right):
    X, _sep = rays3(v, ka, kb, left, right)
    e, n, _h = X.T
    use = (
        ((e < -11.0) & (n < -12.0))
        | ((e > 36.0) & (n < -21.0))
        | ((n < -36.0) & (n > -51.0))
    )
    # Exclude severe relief, approaches, steps and bed.
    val = g.height(e, n)
    use &= (np.abs(val - g.height(e + 1, n)) < 0.4) & (
        np.abs(val - g.height(e, n + 1)) < 0.4
    )
    return left[use], right[use]


def setup(v):
    trainA, trainB, sig = maskter(v)
    pieces = []
    for (ka, kb), (a0, b0, _, _) in pairs.items():
        lp, rp = terrain(v, ka, kb, a0, b0)
        print("ground control", ka, kb, len(lp))
        pieces.append((ka, kb, lp, rp))

    def cost(x, rat):
        X, _sep = rays3(x, 806, 809, trainA, trainB)
        dz = X[:, 2] - g.height(X[:, 0], X[:, 1])
        priors = np.r_[
            x[32] / 0.028,
            x[33] / 0.013,
            (x[7:9] - x[25:27]) / [0.007, 0.011],
            (x[6] - x[24]) / 18.0,
            (x[7:9] - x[16:18]) / [0.015, 0.023],
        ]
        parts = [residual(x, 4.8), 1.75 * dz / sig, priors]
        for (ka, kb), (a0, b0, _, _) in pairs.items():
            parts.append(cross(x, ka, kb, a0, b0) * rat / 1.82)
        for ka, kb, lp, rp in pieces:
            X, _sep = rays3(x, ka, kb, lp, rp)
            parts.append((X[:, 2] - g.height(X[:, 0], X[:, 1])) / 0.56)
        return np.concatenate(parts)

    return cost


def cost(v):
    residual0 = setup(v)

    def fun(x, k0, k1):
        errors = residual0(x, k0)
        loss = errors * np.sqrt(2.0 / (np.sqrt(1.0 + (errors / k1) ** 2) + 1.0))
        det = np.r_[
            x[7:9] / [0.02, 0.034],
            (x[7:9] - x[25:27]) / [0.005, 0.008],
            (x[7:9] - x[16:18]) / [0.009, 0.022],
            (x[6] - x[15]) / 86.0,
            x[30] / 63,
            x[31] / 425,
        ]
        return np.r_[loss, det]

    return fun


def solve(v):
    fun = cost(v)
    step = np.r_[
        np.tile([0.00007] * 3 + [0.0000008] * 3 + [0.002, 0.000009, 0.000009], 3),
        [0.00011] * 3,
        0.008,
        0.008,
        0.000002,
        0.000002,
    ]
    for weight, scale in [(0.43, 3.5), (1.0, 1.45), (1.0, 1.08)]:

        def r(x, weight=weight, scale=scale):
            return fun(x, weight, scale)

        def jac(x):
            y = r(x)
            return (
                (np.stack([r(x + dx) for dx in np.diag(step)]) - y[None, :])
                / step[:, None]
            ).T

        start = time.time()
        s = least_squares(r, v, x_scale="jac", jac=jac, max_nfev=59)
        v = s.x
        print(
            "solve",
            round(time.time() - start, 2),
            s.cost,
            s.nfev,
            s.optimality,
            "offset",
            v[30:],
            flush=True,
        )
        score(v)
        control(v)
        print(
            "bridge projections",
            repro(v, 806)[:4].round(1).tolist(),
            repro(v, 809)[:4].round(1).tolist(),
        )
    return v


def prepare(v, k, lo=False):
    im = cv2.imread(
        str(Q / f"DJI-0{k}-000.jpg"), cv2.IMREAD_REDUCED_GRAYSCALE_2 if lo else 0
    )
    radius = {806: 0.7, 809: 1.04, 822: 1.65}[k]
    if lo:
        radius *= 0.5
    im = cv2.GaussianBlur(im, (0, 0), radius)
    C, R, f, d = extr(v, k)
    div = 2 if lo else 1
    return im, C, R, f / div, d, centre(v, k) / div


def scan(obj, e, n):
    im, C, R, f, d, uv = obj
    e = e - C[0].astype("f")
    n = n - C[1].astype("f")
    a, b, c = [
        row[0] * e + row[1] * n - row[2] * np.float32(C[2]) for row in R.astype("f")
    ]
    coeff = R.astype("f")[:, 2]
    u, v = uv.astype("f")
    k, j = d.astype("f")

    def render(z):
        inv = 1.0 / (c + coeff[2] * z)
        x = (a + coeff[0] * z) * inv
        y = (b + coeff[1] * z) * inv
        r = x * x + y * y
        g = (1.0 + (k + r * j) * r) * np.float32(f)
        px = x * g + u - 0.5
        py = y * g + v - 0.5
        return cv2.remap(im, px, py, cv2.INTER_LINEAR).astype("f")

    return render


def ncc(a, b, size):
    def filt(x):
        return cv2.blur(x, (size, size))

    A, B = filt(a), filt(b)
    aa = filt(a * a) - A * A
    bb = filt(b * b) - B * B
    ab = filt(a * b) - A * B
    ok = (aa > 7.0) & (bb > 7.0) & (a > 1) & (b > 1)
    return np.where(
        ok, ab / np.sqrt(np.maximum(aa, 0.0) * np.maximum(bb, 0.0) + 200.0), -1.0
    )


def grid(v, anchor, target, box, step, floor, ceil, dz, name, window=13):
    e0, e1, n0, n1 = box
    m = round((e1 - e0) / step) + 1
    w = round((n1 - n0) / step) + 1
    e, n = np.meshgrid(
        e0 + step * np.arange(m, dtype="f"), n1 - step * np.arange(w, dtype="f")
    )
    h = g.height(e, n)
    r1 = scan(prepare(v, anchor), e, n)
    r2 = scan(prepare(v, target), e, n)
    zs = np.arange(floor, ceil, dz, dtype="f")
    scores = []
    start = time.time()
    for i, z in enumerate(zs):
        a, b = r1(z), r2(z)
        s = 0.63 * ncc(a, b, window) + 0.37 * ncc(a, b, (window // 2) | 1)
        scores.append((np.clip(s, -1.0, 1.0) * 126.0).round().astype(np.int8))
        if i % 50 == 0:
            print(name, i, len(zs), round(time.time() - start, 2), flush=True)
    S = np.array(scores)
    del scores
    idx = np.argmax(S, 0)
    row, col = np.indices(h.shape)

    def score(i):
        return S[i.clip(0, len(zs) - 1), row, col].astype("f") / 126.0

    l, t, r = score(idx - 1), score(idx), score(idx + 1)
    offset = 0.5 * (r - l) / np.maximum(1e-3, 2.0 * t - l - r)
    xyz = zs[idx] + offset.clip(-0.5, 0.5) * dz
    # Runner-up outside the winning peak
    for i in range(-round(0.34 / dz), round(0.34 / dz) + 1):
        S[(idx + i).clip(0, len(zs) - 1), row, col] = -127
    margin = t - S.max(0).astype("f") / 126.0
    stable = cv2.medianBlur(xyz, 5)
    reliable = (
        (t > 0.59)
        & (margin > 0.081)
        & (abs(stable - xyz) < 0.18)
        & (idx > 2)
        & (idx < len(zs) - 3)
    )
    print(
        name,
        "stable",
        int(reliable.sum()),
        "of",
        len(xyz.ravel()),
        np.percentile(t[reliable], [10, 50, 90]).round(2),
        flush=True,
    )
    np.savez_compressed(
        W / f"grid-{name}.npz", x=e, y=n, z=xyz, c=t, d=margin, m=reliable
    )


def report(v):
    score(v)
    control(v)
    print("levels in metres", v[27:30].round(3))
    print(
        "bridge residuals (pixels)",
        {k: repro(v, k)[:4].round(1).tolist() for k in ks[:2]},
    )


if __name__ == "__main__":
    cv2.setNumThreads(2)
    W.mkdir(parents=True, exist_ok=True)
    action = sys.argv[1] if len(sys.argv) > 1 else "report"
    if action == "match":
        extract()
    elif action in ("refit", "report"):
        a, b = tie()
        # Sample only a third of the wide ties and half of the near ties.
        # Others were used for initial geometric filtering only.
        split = np.arange(len(a)) % 3 == 0
        pairs = tieset()
        if action == "refit":
            v = solve(np.r_[np.array(params["start"]), 0.0, 0.0])
            np.save(W / "refit.npy", v)
        else:
            v = np.array(params["solution"])
        report(v)
    elif action in ("stereo", "stereo-refit"):
        v = (
            np.load(W / "refit.npy")
            if action == "stereo-refit"
            else np.array(params["solution"])
        )
        box = (-14, 54, -44, -8)
        grid(v, 822, 809, box, 0.05, 8.0, 25.0, 0.056, "a")
        grid(v, 822, 806, box, 0.05, 8.0, 25.0, 0.056, "b", 19)
    else:
        raise SystemExit("Choose match / report / refit / stereo / stereo-refit")
