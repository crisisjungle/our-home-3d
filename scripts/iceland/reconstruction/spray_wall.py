"""Measure the spray-side rim on the southern wall in east/north/up.

Reject all points outside the polygons, bright moving water, weak
baselines and poor two-way correspondences. Tighten the former blind
return at 16.34–18.46 m only. The visible edges are approximate. The
colour score used to exclude moss in registration is deliberately broad.
The subsequent paint pass is more selective to avoid orange rock.
"""

import base64
import json
import zlib
from functools import lru_cache

import cv2
import numpy as np
from banks import smooth
from depth import centre
from facet_depth import operator
from facet_views import DIR as source
from facet_views import cameras, distort, undistort
from nose_views import cross, sam, screen, single
from scipy.ndimage import gaussian_filter, maximum_filter
from spray_match import SITES, D, pairs

# Outline of dry and moss-covered static parts in 360x540 crops.
# Kept inside visible rock; never take spray or water for static detail.
LIMIT = {
    32: [
        (0, 200),
        (24, 200),
        (58, 217),
        (114, 227),
        (129, 226),
        (165, 248),
        (203, 252),
        (247, 261),
        (277, 264),
        (298, 266),
        (322, 305),
        (345, 326),
        (365, 301),
        (386, 278),
        (447, 286),
        (461, 257),
        (476, 192),
    ],
    36: [
        (0, 227),
        (55, 223),
        (80, 235),
        (113, 226),
        (146, 232),
        (169, 259),
        (183, 250),
        (207, 247),
        (237, 256),
        (253, 239),
        (295, 242),
        (360, 236),
        (378, 225),
        (403, 210),
        (436, 192),
        (470, 167),
    ],
    99: [
        (0, 170),
        (46, 166),
        (84, 185),
        (128, 182),
        (152, 203),
        (188, 221),
        (200, 212),
        (218, 211),
        (251, 219),
        (268, 200),
        (308, 194),
        (342, 193),
        (379, 189),
        (434, 191),
        (482, 183),
    ],
    76: [
        (0, 164),
        (58, 159),
        (95, 182),
        (124, 174),
        (146, 192),
        (184, 224),
        (207, 218),
        (216, 210),
        (246, 223),
        (263, 197),
        (303, 201),
        (361, 206),
        (394, 198),
        (429, 208),
        (461, 179),
    ],
    135: [
        (0, 210),
        (43, 208),
        (72, 240),
        (99, 241),
        (154, 220),
        (180, 209),
        (228, 225),
        (275, 200),
        (351, 187),
        (436, 177),
    ],
    84: [(0, 321), (77, 308), (145, 289), (187, 257), (211, 237), (235, 214)],
}


def local(k, xy):
    a = np.array(SITES[k])
    return (xy - a[:2]) * (np.array([360.0, 540.0]) / (a[2:] - a[:2]))


def distance(k, raw):
    x, y = local(k, raw).T
    corners = np.array(LIMIT[k])
    d = np.interp(y, corners[:, 0], corners[:, 1]) - x
    return np.minimum.reduce([d, x, corners[-1, 0] - y, y])


def grade(k, t, foliage=False):
    b, g, r = t.astype("f").T
    bias = {
        32: (0.964, 1.019, 1.0),
        36: (0.91, 1.0, 1.22),
        99: (1.19, 1.02, 0.94),
        76: (1.0, 1.043, 1.0),
        135: (1.16, 1.0, 1.0),
        84: (0.94, 1.0, 1.0),
    }[k]
    g *= bias[1]
    r *= bias[2]
    b *= bias[0]
    sat = g - b - 0.18 * np.maximum(0, b - r)
    v = 0.22 * r + 0.68 * g + 0.1 * b
    if foliage:
        sat -= 0.33 * np.maximum(0, r - g)
        sat *= {36: 0.49, 32: 1.16, 99: 0.78}.get(k, 1.0)
        return np.clip(
            np.minimum(sat / 22, sat / np.maximum(11, v * 0.41)), 0.0, 1.4
        ), v
    return np.clip(np.minimum(sat / 14, sat / np.maximum(11, v * 0.38)), 0.0, 1.4), v


@lru_cache
def colors(k):
    from chute_cloud import image

    a, b, c, d = SITES[k]
    return cv2.GaussianBlur(image(k)[b:d, a:c], (5, 5), 0.914)


def pick(k, raw, foliage=False):
    a, b, c, d = SITES[k]
    ij = (raw - [a, b]).astype(int).clip([0, 0], [c - a - 1, d - b - 1])
    return grade(k, colors(k)[ij[:, 1], ij[:, 0]], foliage)


def measure():
    M = cameras()
    samples = []
    for a, b, u, v, f in pairs():
        with np.load(f) as z:
            assert np.array_equal(z["a"], u) and np.array_equal(z["b"], v)
            x, c, r = z["xy"], z["certainty"], z["fb"]
        ok = (c > 0.242) & (r < 1.11)
        ok &= (distance(a, x[:, :2]) > 3.1) & (distance(b, x[:, 2:]) > 3.1)
        if ok.sum() < 32:
            continue
        q = single(np.c_[x[ok], c[ok], r[ok]], 1.02).astype(float)
        ca, ya = pick(a, q[:, :2])
        cb, yb = pick(b, q[:, 2:4])
        q[:, :2] = undistort(a, q[:, :2])
        q[:, 2:4] = undistort(b, q[:, 2:4])
        y = cross(q, M[a], M[b])
        ep = np.sqrt(
            (sam(q, M[a], M[b]) ** 2 + sam(q[:, [2, 3, 0, 1]], M[b], M[a]) ** 2) * 0.5
        )
        e, n, h = y.T
        va, vb = (y - centre(M[k]) for k in (a, b))
        cos = np.sum(va * vb, axis=1) / (
            np.linalg.norm(va, axis=1) * np.linalg.norm(vb, axis=1)
        )
        sn = np.sqrt(np.maximum(0.000001, 1.0 - cos * cos))
        take = (
            (e > 1.14)
            & (e < 3.9)
            & (n > -13.69)
            & (n < -10.76)
            & (h > 11.94)
            & (h < 18.25)
            & (ep < 1.44)
            & (sn > 0.054)
            & (ya < 166)
            & (yb < 179)
        )
        conf = (
            q[:, 4] * np.exp(-0.53 * (ep**2 + q[:, 5] ** 2)) * np.minimum(1, sn * 3.2)
        )
        score = np.minimum(ca, cb)
        print(
            a,
            b,
            int(take.sum()),
            int((take & (score > 0.78)).sum()),
            round(np.median(ep[take]), 3) if np.any(take) else 0,
        )
        samples.append(
            np.column_stack(
                [
                    y,
                    np.full(len(y), a),
                    np.full(len(y), b),
                    conf,
                    ca,
                    cb,
                    ya,
                    yb,
                    score,
                    ep,
                    sn,
                ]
            )[take]
        )
    return np.vstack(samples)


def overhang(g, p):
    # Use refined poses. #99 supports depth, but does not vote on the outline.
    xyz = g.reshape(-1, 3).astype(float)
    e, n, h = xyz.T
    gate = (
        smooth(-12.73, -12.25, n)
        * smooth(-11.05, -11.4, n)
        * smooth(16.34, 16.925, h)
        * smooth(18.46, 18.08, h)
    )
    M = cameras()

    def signed(k, x):
        a = local(k, distort(k, screen(M[k], x)))
        return a[:, 0] - np.interp(a[:, 1], *np.array(LIMIT[k]).T)

    errors = []
    eps = np.array([0.018, 0.0, 0.0])
    for k in (32, 36, 76, 99):
        d = signed(k, xyz)
        jac = (signed(k, xyz + eps) - d) / eps[0]
        errors.append(d / np.clip(jac, 31.0, 125.0))
    robust = np.median(errors[:3], axis=0)
    # Identify nodes with dense, reliable rock support within 6cm.
    good = (
        (p[:, 5] > 0.127) & (p[:, 10] < 0.52) & (p[:, 11] < 0.74) & (p[:, 12] > 0.097)
    )
    a = operator(g, p[good])
    gap = p[good, 0] - a @ e
    hits = a.T @ (np.abs(gap) < 0.06).astype(float)
    need = (
        np.clip(robust - 0.009, 0.0, 0.39)
        * gate
        * (1.0 - 0.98 * smooth(0.2, 2.71, hits))
    )
    d = need.reshape(g.shape[:2])
    rounded = 0.61 * d + 0.39 * gaussian_filter(maximum_filter(d, size=2), 0.87)
    keep = gate.reshape(g.shape[:2]) > 0
    move = np.maximum(0.0, np.minimum(rounded, 0.4)) * keep
    print("Moved", int((move > 0.001).sum()), round(float(move.max()), 4))
    out = g.copy()
    move = np.rint(move * 600) / 600
    out[:, :, 0] -= move
    for k in (32, 36, 76, 99):
        for v in (g, out):
            diff = signed(k, v.reshape(-1, 3))[gate > 0.56]
            print(
                k,
                int((diff > 3).sum()),
                np.percentile(np.maximum(0.0, diff), [75, 90, 99, 100]).round(1),
            )
    return out, move


def run():
    # Use the export of the fitted R26 mesh as input. Refuse to apply a second correction.
    previous = json.loads((source / "elbow.json").read_text())
    if "facets" not in previous or "returnCut" in previous:
        raise ValueError(
            "Expected the first refinement of the wall, exported by facet_depth.py"
        )
    g = np.fromfile(D / "input.bin", dtype="<f4").reshape(164, 196, 3)
    cloud = measure().astype("f")
    print("Retained image pair observations", len(cloud))
    np.save(D / "cloud.npy", cloud)
    out, move = overhang(g, cloud)
    np.save(D / "scallop.npy", out)
    raw = np.rint(move * 600).astype("u1").tobytes()
    previous["returnCut"] = base64.b64encode(zlib.compress(raw, 9)).decode()
    (D / "elbow.json").write_text(json.dumps(previous, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    run()
