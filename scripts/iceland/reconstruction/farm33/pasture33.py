"""Plane-sweep relative turf contrast on the south slope. No mesh editing."""

import base64
import itertools
import json
import os
import zlib
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from depth import centre, depth, frontal
from geo import axes
from scipy import ndimage
from scipy.spatial import cKDTree

cv2.setNumThreads(2)
S = Path(os.environ["FARM_BLOCK"])


def read(p):
    return json.loads(Path(p).read_bytes())


def save(p, data):
    Path(p).write_text(json.dumps(data, separators=(",", ":")) + "\n")


cfg = read("surface.json")
W = cfg["W"]
D = cfg["H"]
pitch = cfg["p"]
x0, y0 = cfg["x0"], cfg["y0"]
maps = np.fromfile("ground.bin", "<f4").reshape(D, W, 8)
e, n = np.meshgrid(
    x0 + pitch * (np.arange(W, dtype="f") + 0.5),
    y0 - pitch * (np.arange(D, dtype="f") + 0.5),
)
h = np.ascontiguousarray(maps[..., 0])
p = np.stack([e, n, h], axis=-1)
normal = frontal(p)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3.0 - 2 * t)


def blur(v, s):
    return cv2.GaussianBlur(np.float32(v), (0, 0), s)


def smooth(y, q, s):
    m = blur(q, s)
    v = blur(y * q, s)
    return v / np.maximum(0.00001, m), m


def sample(a, x, y, method=cv2.INTER_LINEAR):
    return cv2.remap(a, np.float32(x), np.float32(y), method)


def chart(a, x, y, method=cv2.INTER_LINEAR):
    return sample(a, (x - x0) / pitch - 0.5, (y0 - y) / pitch - 0.5, method)


def gray(rgb):
    return np.float32(rgb) @ np.float32([0.072, 0.715, 0.213])


films = read("sources.json")
v2 = read(S / "p2-cameras.json")
P2 = np.load(S / "p2.npz")


def key(k):
    return films[k[0]]["name"] + "_" + k[1:] + "Fall"


def rawPath(k):
    return films[k[0]]["source"]


def frame(k):
    return 14 + 30 * (int(k[1:]) - 1)


@lru_cache(2)
def picture(k):
    cap = cv2.VideoCapture(str(rawPath(k)))
    cap.set(1, frame(k))
    ok, a = cap.read()
    cap.release()
    assert ok and a.shape == (2160, 3840, 3)
    return a


def camera(k):
    a, b, w = v2[key(k)]
    assert a == b and w == 3
    return a


def matrix(a, width=3840, height=2160):
    x, y, z, t, u, v, fov, r, cx, cy = a
    R = axes(np.arctan2(t - x, u - y), np.arctan2(v - z, np.hypot(t - x, u - y)), -r)
    f = height * 0.5 / np.tan(np.radians(fov * 0.5))
    L = np.array([[f, 0, width * (0.5 + cx)], [0, f, height * (0.5 + cy)], [0, 0, 1.0]])
    return L @ R @ np.c_[np.eye(3), -np.array([x, y, z])]


def projection(k):
    P = matrix(camera(k))
    d = np.zeros(4)
    if k[0] in "AB":
        f, cx, cy, *coeff = P2["lens"]
        d = np.array(coeff)
        j = P2["tags"].tolist().index(k)
        L = 1.6 * np.array([[f, 0, cx], [0, f, cy], [0, 0, 1 / 1.6]])
        test = L @ P2["r"][j] @ np.c_[np.eye(3), -P2["eyes"][j]]
        assert abs(test - P).max() < 0.002, (k, abs(test - P).max())
    else:
        L = np.array(
            [
                [np.linalg.norm(P[0, :3] - 1920 * P[2, :3]), 0, 1920],
                [0, np.linalg.norm(P[1, :3] - 1080 * P[2, :3]), 1080],
                [0, 0, 1.0],
            ]
        )
    return P, L, d


def distort(u, v, L, d):
    if np.any(d):
        f = L[0, 0]
        cx = L[0, 2]
        cy = L[1, 2]
        x = (u - cx) / f
        y = (v - cy) / f
        k1, k2, p1, p2 = d
        s = x * x + y * y
        m = k1 * s + k2 * s * s
        u = u + f * (x * m + 2 * p1 * x * y + p2 * (s + 2 * x * x))
        v = v + f * (y * m + p1 * (s + 2 * y * y) + 2 * p2 * x * y)
    return u, v


def locate(k, xyz=p):
    P, L, d = projection(k)
    q = xyz @ P[:, :3].T + P[:, 3]
    x, y, z = np.moveaxis(q, -1, 0)
    u, v = distort(x / z, y / z, L, d)
    return np.float32(u - 0.5), np.float32(v - 0.5), np.float32(z)


def pathDist(x, y, line, half=0):
    d = np.full_like(x, 5.0e4)
    for u, v in itertools.pairwise(line):
        a, b = u[:2]
        dx = v[0] - a
        dy = v[1] - b
        t = np.clip(
            ((x - a) * dx + (y - b) * dy) / max(0.001, dx * dx + dy * dy), 0.0, 1.0
        )
        radius = half if len(u) == 2 else u[2] + t * (v[2] - u[2])
        d = np.minimum(d, np.hypot(x - a - dx * t, y - b - dy * t) - radius)
    return d


def dilate(a):
    return ndimage.distance_transform_edt(~a).astype("f") * pitch


def blocks():
    # Reproject trees, road and buildings as occluders only. Exclude stretched
    # silhouettes from every bearing, including the rear wall of both cabins.
    road = np.full_like(h, 100.0)
    for rid, w, line in cfg["selection"]:
        road = np.minimum(road, pathDist(e, n, line, 0.5 * w))
    road = np.minimum(road, dilate(maps[..., 1] > 6))
    sheds = np.zeros_like(h)
    for u, v, a, b, t in [
        (-89.7, 648.7, 9, 11, 7),
        (-66.1, 630.5, 10, 11, 7),
        (-71, 645.6, 10, 10, 4),
        (-93.2, 573.1, 6, 7, 5),
        (-156, 709, 18, 27, 12),
        (-159.8, 677.5, 10, 9, 6),
    ]:
        sheds = np.maximum(sheds, t * ((abs(e - u) < a) & (abs(n - v) < b)))
    crowns = np.float32((maps[..., 5] > 112) & (n > 660)) * 8.3
    wood = ((n > 666) & (n < 744) & (e < -41)) | ((n >= 692) & (e < 35))
    # Endpoints measured from the archive and the current tree lines.
    barrier = pathDist(
        e,
        n,
        [
            [-159, 686, 13],
            [-137, 685, 13],
            [-101, 692, 15],
            [-82, 699, 16],
            [-60, 706, 12],
            [-49, 721, 13],
            [-25, 727, 12],
            [-8, 720, 16],
            [14, 728, 12],
            [42, 748, 9],
        ],
    )
    trees = np.maximum(crowns, 11.6 * ((barrier < 0) & wood))
    forest = np.minimum(barrier, dilate(trees > 0.1))
    obstruction = np.maximum(trees, sheds)
    objectDist = np.minimum(dilate(sheds > 0), forest)
    foot = np.maximum(np.maximum(-60.0 - e, e - 64.0), n - 548)
    verge = np.full_like(h, 100.0)
    for line in cfg["bands"]:
        verge = np.minimum(verge, pathDist(e, n, line))
    edge = np.minimum.reduce([e + 150, 96.0 - e, n - 500.0, 740.0 - n, 90.0 - h])
    border = step(1.5, 15.5, edge) * step(3, 8, foot)
    border *= step(0.8, 4.2, objectDist) * step(0.66, 3.4, road)
    # Bright and dark lamp edges should not change the character of the lawn.
    border *= 1.0 - 0.31 * step(
        13.0, 187.0, np.maximum.reduce([maps[..., 3], maps[..., 4], maps[..., 6]])
    )
    return np.float32(border), np.float32(obstruction), np.float32(verge)


mask, blocking, verge = blocks()


def sparse():
    pts = P2["x"]
    u, v, w = pts.T
    pts = pts[(u > x0 + 0.4) & (u < 99) & (v > 493) & (v < 747)]
    u, v, w = pts.astype("f").T
    diff = w - chart(h, u, v).ravel()
    allowed = (abs(diff) < 2.0) & (chart(mask, u, v).ravel() > 0.2)
    print(
        "sparse",
        len(pts),
        allowed.sum(),
        "height",
        np.percentile(diff[allowed], [5, 25, 50, 75, 95]).round(3),
    )
    qs = np.stack([u[allowed], v[allowed]], -1)
    pd = diff[allowed]
    test = (qs[:, 0] // 16 + 5 * np.floor(qs[:, 1] / 13)) % 6 == 3

    def estimate(q, xy, d):
        tree = cKDTree(xy)
        out = []
        for r in np.array_split(q, 32):
            gap, ix = tree.query(r, k=21)
            values = d[ix]
            base = np.exp(-0.5 * (gap / 4.6) ** 2)
            vals = [np.median(values, axis=1)]
            for _ in range(4):
                wt = base / np.sqrt(0.213**2 + (values - vals[-1][:, None]) ** 2)
                vals.append((wt * values).sum(1) / np.maximum(0.0001, wt.sum(1)))
            val = vals[-1]
            dev = (np.abs(values - val[:, None]) * wt).sum(1) / np.maximum(
                0.0001, wt.sum(1)
            )
            strength = (
                step(12.3, 4.8, gap[:, 4])
                * step(8.0, 1.33, gap[:, 0])
                * step(0.58, 0.19, dev)
            )
            out.append(np.stack([val, strength, dev], -1))
        return np.float32(np.concatenate(out))

    valid = estimate(qs[test], qs[~test], pd[~test])
    err = pd[test]
    a, b, _ = valid.T
    for z in [0.0, 0.3, 0.65]:
        select = b > z
        print(
            "withheld",
            z,
            select.sum(),
            np.round(
                [
                    abs(err[select]).mean(),
                    abs(err[select] - a[select]).mean(),
                    np.mean(abs(err[select] - a[select]) < abs(err[select])),
                ],
                3,
            ),
        )
    grid = estimate(p[..., 0:2].reshape(-1, 2), qs, pd).reshape((*e.shape, 3))
    dz, wt, dev = grid.transpose(2, 0, 1)
    return blur(dz * wt, 1.3), wt, dev


groups = [
    ["A022", "A027"],
    ["A012", "A017"],
    ["A001", "A006"],
    ["B003", "B015", "B018"],
]
sourcekeys = list(itertools.chain.from_iterable(groups))


def rough(k):
    P, _, _ = projection(k)
    eye = centre(P)
    ray = eye - p
    cosine = ((ray * normal).sum(-1) / np.linalg.norm(ray, axis=-1)).astype("f")
    C = np.diag([0.625, 0.625, 1.0]) @ P
    u, v, z = np.moveaxis(p @ C[:, :3].T + C[:, 3], -1, 0)
    cover = p.copy()
    cover[:, :, 2] += blocking
    blocked = depth(cover, C, 2400, 1350)
    hit = sample(blocked, u / z - 0.5, v / z - 0.5)
    weight = step(19.0, 3.2, z - hit) * step(0.038, 0.166, cosine)
    x, y, _ = locate(k)
    edge = np.minimum.reduce([x, y, 3839.0 - x, 2159.0 - y])
    weight *= step(2.0, 27.0, edge)
    return np.float32(weight)


def sampleColor(k, dz, raw=None):
    q = p.copy()
    q[..., 2] += dz
    u, v, _ = locate(k, q)
    if raw is None:
        raw = cv2.GaussianBlur(picture(k), (0, 0), 0.82)
    return sample(raw, u, v, cv2.INTER_LINEAR)


def band(k, deltas):
    raw = cv2.GaussianBlur(cv2.cvtColor(picture(k), cv2.COLOR_BGR2GRAY), (0, 0), 0.95)
    w = rough(k)
    val = []
    for dz in deltas:
        a = sampleColor(k, dz, raw)
        val.append(np.log(13.0 + np.float32(a)))
    return np.stack(val), w


def photometric(group, deltas):
    u = np.zeros((len(deltas), D, W), "f")
    w = np.zeros_like(e)
    for k in group:
        v, t = band(k, deltas)
        print(k, np.round(np.mean(t[mask > 0.5]), 4), flush=True)
        u += v * t
        w += t
    return u / np.maximum(0.02, w), np.clip(w, 0.0, 1.0)


def costs(vals, weights):
    confidence = np.zeros_like(e)
    for i, j in itertools.combinations(range(len(weights)), 2):
        confidence += weights[i] * weights[j]

    def score(v):
        # Normalized contrast with a 1.7 metre spatial support.
        yc = []
        for a, w in zip(v, weights):
            m, _ = smooth(a, w, 4.35)
            y = a - m
            std, _ = smooth(y * y, w, 4.35)
            yc.append(np.clip(y / np.sqrt(0.00154 + std), -2.9, 2.9))
        f = np.zeros_like(confidence)
        for i, j in itertools.combinations(range(len(weights)), 2):
            a, b = yc[i], yc[j]
            # Angular separation and margin at partial coverage matter more
            # than repeated samples of a weakly textured grazing surface.
            wt = weights[i] * weights[j] * mask
            f += wt * (
                np.minimum(0.35, a * b * 0.32)
                - np.minimum(0.72, 0.233 * (a - b) ** 2)
                + 0.1
            )
        r = blur(f, 4.52) / np.maximum(0.238, blur(confidence * mask, 4.52))
        return r

    cost = np.stack([score(v) for v in zip(*vals)])
    return cost, confidence


def solve():
    steps = np.arange(-1.68, 1.69, 0.168, dtype="f")
    a, b = map(list, zip(*[photometric(group, steps) for group in groups]))
    coeff = np.load("sparse.npz")
    initial, wt = coeff["dz"], coeff["w"]
    cost, overlap = costs(a, b)
    del a
    per = steps[:, None, None]
    value = cost - 0.036 * (per**2 + 0.9 * wt * (per - initial) ** 2)
    best = value.max(0)
    gap = best - value[len(steps) // 2]
    likelihood = np.exp((value - best) * 51.0)
    mass = likelihood.sum(0)
    mean = (likelihood * per).sum(0) / mass
    spread = ((likelihood * (per - mean) ** 2).sum(0) / mass) ** 0.5
    precision = (
        step(0.474, 0.168, spread)
        * step(-0.108, 0.065, best)
        * step(0.38, 1.25, overlap)
    )
    alpha = precision * step(0.0, 0.144, mask)
    fused = blur(
        (mean * alpha + (1.0 - alpha) * 0.55 * initial) * step(0.0, 0.575, mask), 1.0
    )
    q = mask > 0.35
    for f in [overlap, best, gap, mean, precision, spread, fused]:
        print(np.round(np.percentile(f[q], [5, 25, 50, 75, 95]), 3))
    np.savez_compressed(
        "sweep.npz", dz=fused, confidence=alpha, overlap=overlap, gain=gap, score=best
    )
    return fused


def inside():
    upper = np.interp(
        e,
        [-156, -126, -90, -65, -50, -32, -8, 33, 58, 96],
        [660, 665, 672, 678, 685, 690, 693, 703, 719, 728],
    )
    obj = step(0.0, 8.0, upper - n)
    # New timber clusters at the edge of the playground. Follow measured
    # occlusion, without carrying their real winter shadows onto the ground.
    shade = dilate((maps[..., 5] > 125) & (maps[..., 3] > 45))
    return np.float32(mask * obj * step(0.15, 2.15, shade))


border = inside()


def robust(vals, weights, s):
    def avg(w):
        return (vals * w).sum(0) / np.maximum(0.001, w.sum(0))

    mean = avg(weights)
    for _ in range(4):
        err = vals - mean
        w = weights / np.sqrt(1 + (err / s) ** 2)
        mean = avg(w)
    return mean, w


def observe(dz):
    frames = []
    for k in sourcekeys:
        img = cv2.GaussianBlur(picture(k), (0, 0), 0.87)
        raw = sampleColor(k, dz, img).astype("f")
        y = gray(raw)
        b, g, _ = raw.transpose(2, 0, 1)
        wt = rough(k)
        wt *= (
            step(10.0, 21.0, y)
            * step(102.0, 77.0, y)
            * step(0.62, 0.2, (b - g) / np.maximum(29.0, g))
        )
        frames.append(np.stack([np.log(12.0 + y), wt]).astype("f2"))
    return np.stack(frames).astype("f").transpose(1, 0, 2, 3)


def measure(dz):
    y, w = observe(dz)
    # Fit one multiplicative response per photo on the same physical
    # cross-slope strip. Avoid equalizing the contrast between regions.
    area = (
        (border > 0.89)
        & (e > -23)
        & (e < 71)
        & (n > 557)
        & (n < 675)
        & ((w[: len(sourcekeys)] > 0.64).sum(0) >= 6)
    )
    means = np.array([np.median(a[area & (b > 0.6)]) for a, b in zip(y, w)])
    t = y - means[:, None, None] + np.median(means[: len(sourcekeys)])
    # Limit the influence of any group with nearly coincident view directions.
    shared = w.copy()
    j = 0
    for group in groups:
        v = shared[j : j + len(group)]
        v /= np.maximum(0.84, v.sum(0))[None, ...]
        j += len(group)
    intensity, weight = robust(t, shared, 0.081)
    confidence = step(1.05, 2.3, weight.sum(0)) * step(
        0.038, 0.336, blur((shared > 0.23).sum(0), 1.1)
    )
    edge = border * confidence

    return intensity, edge


def local(y, q):
    field = []
    for sig in [0.685, 3.3, 15.2, 38.8]:
        if sig > 17.0:

            def filt(a, sig=sig):
                return cv2.resize(
                    blur(
                        cv2.resize(a, (160, 160), interpolation=cv2.INTER_AREA), sig / 4
                    ),
                    (W, D),
                    interpolation=cv2.INTER_CUBIC,
                )

            r = filt(y * q) / np.maximum(0.001, filt(q))
        else:
            r = smooth(y, q, sig)[0]
        field.append(r)
    a, b, c, d = field
    return np.stack([a - b, b - c, c - d])


def compute(name):
    # Coarse stereo stabilizes registration. Never write these offsets
    # into the terrain, since the grass and the bare surface can differ.
    sparse_depth, confidence, _ = sparse()
    np.savez_compressed("sparse.npz", dz=sparse_depth, w=confidence)
    sweep = solve()
    a, mq = measure(sweep)
    b, r = measure(sparse_depth)
    c, t = measure(np.zeros_like(h))
    d = 0.61 * local(a, mq) + 0.29 * local(b, r) + 0.10 * local(c, t)
    q = 0.61 * mq + 0.29 * r + 0.10 * t
    w = smooth(a, mq, 37.5)[0]
    w -= np.median(w[mq > 0.75])
    # Explicit turf cuts already use the drive mask and raised lips.
    # Back away from both ribbons and south-facing tree silhouettes.
    q = q * step(-0.62, 1.43, verge)
    q *= step(0.8, 1.35, np.hypot((e + 31.1) / 3.3, (n - 672.0) / 5.7))
    fine = a - smooth(a, mq, 0.811)[0]
    zh = fine / (1.0 + 0.37 * (fine / 0.13) ** 2)
    v = 1.502 * d[0] + 0.793 * d[1] + 0.812 * d[2] + 0.845 * np.clip(w, -0.205, 0.116)
    v += 0.68 * zh * step(0.46, 0.95, mq)
    # The two ground cuts have their own 20 cm contours and raised edges.
    # Remove the displaced dark troughs before adding the grass contrast.
    away = step(0.924, 3.681, verge)
    surround = smooth(v, q * away, 8.2)[0]
    cut = step(-0.039, -0.151, v - surround)
    v += (surround - v) * cut * (1.0 - away)

    # Limit variations in frost and sun patches to plausible turf values.
    v = np.clip(v, -0.286, 0.277)
    q *= 0.83 + 0.17 * step(0.085, 0.557, blur(q, 5.1))
    q *= step(0.0, 0.74, blur(q, 7.8)) * 0.615 + 0.385
    q *= step(0.0, 0.86, blur(q, 16.2)) * 0.551 + 0.449
    a = np.uint8(16 + np.rint(np.clip(v * q * 56, -16.0, 15.0)))
    b = np.uint8(np.rint(q * 7.0))
    p = np.where((a != 16) & (b == 0), 1, b)
    val = np.uint8(a + 32 * p)
    packet = zlib.compress(val.tobytes(), 9)
    print(
        "intervals",
        np.percentile(v[q > 0.7], [1, 5, 25, 50, 75, 95, 99]),
        "area",
        int((p > 0).sum() * pitch**2),
        "packet",
        len(packet),
    )
    assert not np.any((p > 0) & ((border <= 0) | (maps[..., 1] > 6) | (blocking > 0.1)))
    save(name, {"bytes": base64.b64encode(packet).decode("ascii")})
