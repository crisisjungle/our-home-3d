"""Project independent film families and shore stations onto a common metric chart."""

import base64
import json
import zlib
from functools import lru_cache
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np
from depth import centre, depth, frontal, visibility
from elevation import expand, save, smooth
from field19 import blur, observe, step
from lower26 import projection as pj
from peak23.chart import basis
from scipy import ndimage

cv2.setNumThreads(2)
pairs = [(3639, 3638), (7726, 7725), (7655, 7656)]
ground = ["bay97", "bay166", "bay170"]
spec = {"e": 279, "n": 1880, "nx": 385, "ny": 916}


def plane(k=spec):
    q = basis()
    q.details([json.loads(Path("eastern-gullies.json").read_bytes())])
    p = q.points(
        k["e"], k["e"] + k["nx"] - 0.4, k["n"] - k["ny"] + 1, k["n"] + 0.6, 1.0
    )
    assert p.shape == (k["ny"], k["nx"], 3)
    p = p[::-1].astype("f").copy()
    assert tuple(p[0, 0, :2]) == (k["e"], k["n"])
    mom = q.points(106, 824, 735, 2181, 1.0)[::-1].astype("f").copy()
    return p, mom


def filtered(src, wt):
    a, b, c, d = [smooth(src, wt, t)[0] for t in [0.57, 2.24, 9.0, 24.0]]
    return np.stack([a - b, b - c, c - d], -1)


def stations():
    p, mom = plane()
    _e, n, h = p.transpose(2, 0, 1)
    normal = frontal(p)
    test = (
        (h >= 112) & (h <= 205) & (n >= 1150) & (n <= 1750) & (normal[:, :, 2] > 0.597)
    )
    return p, mom, normal, test


def band(val):
    return np.percentile(val, [10, 50, 90]).round(3)


def exposure(y, wt, normal, ref):
    # Separate observations of the same material in a different sun azimuth.
    # Attenuate only the linear terms predicted by local slope departures.
    L = np.log(y + 17)
    mask = wt * step(22.0, 57.0, y) * step(249.0, 232.0, y)
    raw = filtered(L, mask)
    xx = np.stack([filtered(a, mask) for a in normal.transpose(2, 0, 1)], -1)
    fit = ref & (mask > 0.6)
    out = []
    for i in range(3):
        A = xx[:, :, i, :][fit].astype(float)
        b = raw[:, :, i][fit].astype(float)
        w = np.ones_like(b)
        for _ in range(4):
            M = A.T * w
            q = np.linalg.solve(M @ A + 0.00032 * len(b) * np.eye(3), M @ b)
            w = np.minimum(1.0, 0.041 / np.maximum(0.001, np.abs(b - A @ q)))
        out.append(raw[:, :, i] - np.clip(0.903 * xx[:, :, i] @ q, -0.29, 0.29))
    return np.stack(out, -1).astype("f"), mask, raw


def measure():
    p, mom, normal, ref = stations()
    shifts = {
        d["plate"]: np.float32(d["xyz"])
        for d in json.loads(Path("align.json").read_bytes())
    }
    rr = []
    ww = []
    cc = []
    for group in pairs:
        offset = shifts[group[0]]
        for k in group:
            y, vis, _cos = observe(k, mom - offset, p - offset, normal).transpose(
                2, 0, 1
            )
            res, quality, _raw = exposure(y, vis, normal, ref)
            valid = ref & (quality > 0.47)
            print(
                k, valid.sum(), band(y[valid]), res[valid].std(0).round(3), flush=True
            )
            rr.append(res)
            ww.append(quality)
    for k in ground:
        mask, y, s1, s2, s3, sat = pj.upper(
            p, normal, k, np.float32(normal[:, :, 2] > 0.29)
        )
        res = np.stack([s1, s2, s3], -1)
        rr.append(res)
        ww.append(mask)
        cc.append(sat)
    vals = np.stack(rr)
    wt = np.stack(ww)
    # Preserve float16 and uint8 rounding of the original measurement cache.
    quantized = np.uint8(wt.clip(0, 1) * 255 + 0.5)
    return (
        vals.astype("f2").astype("f"),
        quantized.astype("f") / 255,
        np.stack(cc).astype("f2").astype("f"),
    )


def layer():
    vals, wt, sat = measure()
    p, _, normal, ref = stations()
    e, n, h = p.transpose(2, 0, 1)

    # Frequency is resolved in world metres. Exclude strong bright and shadow transitions.
    # Adjacent observations of the same year contribute at most one vote.
    def family(i):
        w0, w1 = wt[i], wt[i + 1]
        v0, v1 = vals[i], vals[i + 1]
        denom = np.maximum(w0 + w1, 0.01)
        mean = (v0 * w0[:, :, None] + v1 * w1[:, :, None]) / denom[:, :, None]
        err = np.abs(v1 - v0)
        same = step(0.2, 0.5, np.minimum(w0, w1))
        quality = np.maximum(w0, w1) * (0.51 + 0.49 * same)
        return mean, quality[:, :, None] * (
            1.0 - 0.72 * same[:, :, None] * step(0.034, 0.144, err)
        )

    air, weight = map(np.stack, zip(*[family(k) for k in (0, 2, 4)]))
    air *= np.float32([1.0, 0.51, 0.91])[:, None, None, None]
    # Consistent changes of sign persist in two or more sets of film,
    # including years with markedly different incident light.
    A = np.tanh(air * np.float32([10.0, 8.7, 8.1]))
    q = np.zeros_like(A)
    for i in range(3):
        for j in range(i):
            r = weight[i] * weight[j]
            agreement = step(-0.041, 0.146, A[i] * A[j])
            match = 0.855 * agreement + 0.145 * step(0.19, 0.018, np.abs(A[i] - A[j]))
            joint = np.sqrt(r) * match
            np.maximum(q[i], joint, out=q[i])
            np.maximum(q[j], joint, out=q[j])
    mean = np.sum(A * q, axis=0) / np.maximum(0.83, np.sum(q, axis=0))
    confidence = np.max(q, axis=0)
    consistent = mean * step(0.083, 0.65, confidence)
    air_l = consistent @ np.float32([0.168, 0.057, 0.014])
    # Surface material. The two oblique ground stations provide green/
    # ochre variation and local contrast. They do not supply a sun direction.
    g = wt[6:]
    base = g[0]
    oblique = np.maximum(g[1], g[2])
    shore = np.sqrt(base * oblique)
    common = step(0.08, 0.49, shore)
    ground_w = g.copy()
    ground_w[1:] /= np.maximum(0.69, g[1] + g[2])

    def robust(a, s):
        x = np.tanh(a / s)
        mean = (x * ground_w).sum(0) / np.maximum(0.2, ground_w.sum(0))
        var = ((x - mean) ** 2 * ground_w).sum(0) / np.maximum(0.2, ground_w.sum(0))
        return mean * step(0.397, 0.037, var) * (0.18 * base + 0.82 * common)

    earth = robust(sat, 0.076)
    mid = robust(vals[6:, :, :, 1], 0.091)
    coarse = robust(vals[6:, :, :, 2], 0.079)
    soil = -0.56 * earth - 0.26 * mid - 0.17 * coarse
    iron = step(0.071, 0.275, -air_l)
    gray = (1.0 + 0.13 * iron) * air_l + 0.067 * mid + 0.027 * coarse
    # Taper coverage before unreliable sampling and the lower film handoff.
    edge = (
        step(284.0, 338.0, e)
        * step(657.0, 583.0, e)
        * step(982.0, 1099.0, n)
        * step(1875.0, 1797.0, n)
    )
    edge *= (
        step(71.0, 112.0, h) * step(264.0, 231.0, h) * step(0.17, 0.48, normal[:, :, 2])
    )
    keep = step(
        0.31,
        0.72,
        np.max(
            [
                weight[0, :, :, 0] * weight[2, :, :, 0],
                np.minimum(weight[0, :, :, 0], weight[1, :, :, 0]),
                np.minimum(weight[1, :, :, 0], weight[2, :, :, 0]),
            ],
            axis=0,
        ),
    )
    gray *= keep
    soil = keep * (0.56 * soil + 0.26 * iron)
    # Quantized, signed macroscale photo measure and moisture suspicion.
    # No absolute colour values, coordinates or light maps are stored.
    result = np.stack([gray, soil], -1) * edge[:, :, None]
    result = np.clip(
        np.rint(result * np.float32([78.0, 23.0])), [-26, -13], [26, 19]
    ).astype("i1")
    use = (edge * keep) > 0.385
    print(
        "quantiles",
        np.percentile(result[use], [1, 10, 50, 90, 99], axis=0).round(2),
        "std",
        result[ref].std(0).round(2),
        "nonzero",
        np.any(result, axis=2).sum(),
        "active",
        np.sum(use),
    )
    # Interleaved signed 8-bit values, row-major, then deflate.
    enc = result

    raw = zlib.compress(enc.tobytes(), 9)
    packet = spec | {"data": base64.b64encode(raw).decode()}
    save("eastern-cover", packet)
    print("bytes", len(packet["data"]))


def strip(n0=1050, n1=1860, z0=105, z1=270, scale=2):
    g = basis()
    g.details([json.loads(Path("eastern-gullies.json").read_bytes())])
    z, n = np.mgrid[z1 : z0 : -1.0 / scale, n0 : n1 : 1.0 / scale].astype("f")
    low = np.full_like(n, 309)
    high = np.full_like(n, 687)
    for _ in range(16):
        e = 0.5 * (low + high)
        heights = g.height(e, n)
        low = np.where(heights >= z, e, low)
        high = np.where(heights >= z, high, e)
    ok = abs(g.height(e, n) - z) < 0.126
    return np.stack([e, n, z], -1), ok


@lru_cache(None)
def panel(k):
    return pj.ptab(k)


def gain(k, xyz, dx=0, dy=0, dz=None, scale=2):
    im, P = panel(k)
    if dz is None:
        dz = pj.shifts[k]
    obs = xyz + np.float32([dx, dy, dz])
    raw = pj.project_raw(obs, im, P)
    val = np.log(pj.local_lum(raw) + 12.0)
    return blur(val, 0.62 * scale) - blur(val, 5.312 * scale)


def project(k, q, ok, qnormal, levels, shift=None, scale=2):
    if shift is None:
        shift = pj.shifts[k]
    # Apply registration only to image values. Test visibility against actual scene depth.
    M = np.array(pj.cams[k]["P"])
    z = None
    for grid in levels:
        z = depth(grid, M, 1600, 900, z)
    view, _x, _y = visibility(q, qnormal, M, z, 9.0, 5.0)
    front = centre(M) - q
    cosine = (front * qnormal).sum(-1) / np.linalg.norm(front, axis=-1)
    val = gain(k, q, dz=shift, scale=scale)
    w = step(0.046, 0.37, view) * step(0.157, 0.346, cosine) * ok
    return val, w


def make(scale=2):
    q, ok = strip(scale=scale)
    e, n, _h = q.transpose(2, 0, 1)
    g = pj.G
    normal = np.stack(
        [
            g.height(e - 0.55, n) - g.height(e + 0.55, n),
            g.height(e, n - 0.55) - g.height(e, n + 0.55),
            np.full_like(e, 1.1),
        ],
        -1,
    )
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    levels = pj.surfaces()
    tags = ground
    vals, wt = map(
        np.stack, zip(*[project(k, q, ok, normal, levels, scale=scale) for k in tags])
    )
    return q, ok, normal, vals, wt


def measured(q, ok, normal, vals, wt):
    _e, _n, _h = q.transpose(2, 0, 1)
    dark = np.maximum(0.0, -vals)
    s, c, l = dark[:3]
    a, b, d = wt[:3]
    south = np.maximum(c * b, l * d)
    mean = (c * b + l * d) / np.maximum(0.47, b + d)
    score = np.sqrt(s * a * (0.68 * mean + 0.32 * south))
    edge = step(0.057, 0.239, score) * step(0.066, 0.143, s) * step(0.044, 0.153, south)
    v = np.minimum(a, np.maximum(b, d))
    return score, edge, v


def contacts():
    p = make()
    q, ok, normal, vals, wt = p
    e, n, h = q.transpose(2, 0, 1)
    _score, edge, view = measured(*p)
    # Include only corroborated clusters longer than a single image element.
    # The far northerly skyline and the previous lower rock survey stay separate.
    support = (n >= 1068) & (n <= 1650) & (h >= 152) & (h <= 260)
    support |= (n >= 1663) & (n <= 1776) & (h > 122) & (h < 162)
    support &= (normal[:, :, 0] > 0.18) & (e >= 332) & (e <= 601)
    blur0 = blur(np.float32(edge * support), 1.31)
    labels, _count = ndimage.label(blur0 > 0.206, np.ones((3, 3)))
    roi = np.zeros_like(edge)
    nr = 0
    for i, region in enumerate(ndimage.find_objects(labels)):
        a, b = region
        mask = labels[region] == i + 1
        if (
            mask.sum() < 28
            or b.stop - b.start < 7
            or ((b.stop - b.start) < 0.56 * (a.stop - a.start) and mask.sum() < 75)
        ):
            continue
        roi[region][mask] = 1
        nr += 1
    active = cv2.dilate(np.uint8(roi), np.ones((3, 3), "u1"))
    masked = blur(np.float32(edge * support * active), 1.43)
    segment = step(0.064, 0.598, masked)
    contour = (
        step(1068.0, 1091.0, n)
        * step(1776.0, 1712.0, n)
        * step(261.0, 238.0, h)
        * step(121.0, 136.0, h)
    )
    segment *= contour
    hold = []
    levels = pj.surfaces()
    for k in ["bay168", "bay172"]:
        val, w = project(k, q, ok, normal, levels)
        idx = (segment > 0.31) & (w > 0.14)
        hold.append(
            {
                "key": k,
                "count": int(idx.sum()),
                "negative": round(float((val[idx] < -0.027).mean()), 4),
                "delta": np.percentile(val[idx], [10, 50, 90]).round(4).tolist(),
            }
        )
    print("clusters", nr, "chart cells", int((segment > 0.25).sum()))
    g, _, ng, _ = stations()
    a, b, c = g.transpose(2, 0, 1)
    registered = cv2.remap(
        np.float32(segment),
        np.float32((b - 1050) * 2),
        np.float32((270.0 - c) * 2),
        cv2.INTER_LINEAR,
    )
    registered *= (
        step(0.143, 0.517, ng[:, :, 0]) * step(320.0, 375.0, a) * step(616.0, 589.0, a)
    )
    doc = {"clusters": nr, "cellsOver25": int(np.sum(registered > 0.25)), "held": hold}
    save("contacts", doc)
    print(doc)
    # Do not turn isolated pale rock into bare grass. Compare both sides of
    # a contact only within the existing bands above it, on the same face.
    clear = step(-0.12, -0.013, vals[0]) * step(
        -0.119, -0.024, np.maximum(vals[1] * wt[1], vals[2] * wt[2])
    )
    clear *= step(0.14, 0.58, view) * step(0.18, 0.64, normal[:, :, 0])
    near = ndimage.maximum_filter(segment, size=(66, 22)) * (
        1.0 - step(0.12, 0.273, blur(segment, 3.0))
    )
    snowfree = (
        clear
        * near
        * step(1150.0, 1203.0, n)
        * step(1604.0, 1497.0, n)
        * step(160.0, 171.0, h)
        * step(222.0, 208.0, h)
    )
    area = blur(np.float32(snowfree), 2.31)
    apron = step(
        0.129,
        0.645,
        cv2.remap(
            area,
            np.float32((b - 1050) * 2),
            np.float32((270.0 - c) * 2),
            cv2.INTER_LINEAR,
        ),
    )
    apron *= (
        step(0.431, 0.678, ng[:, :, 0]) * step(321.0, 376.0, a) * step(576.0, 546.0, a)
    )
    return registered, apron


def prepare():
    field, apron = contacts()
    f = Path("eastern-cover.json")
    packet = json.loads(f.read_bytes())
    d = (
        np.frombuffer(zlib.decompress(base64.b64decode(packet["data"])), dtype="i1")
        .reshape((*field.shape, 2))
        .copy()
    )
    target = np.clip(d[:, :, 1], -5.0, 10.0)
    target = np.where(apron > 0.082, np.rint(11.0 + 18.0 * apron), target)
    d[:, :, 1] = np.where(field > 0.087, np.rint(-7.0 - 23.0 * field), target)
    packet["data"] = base64.b64encode(zlib.compress(d.tobytes(), 9)).decode()
    save("eastern-cover", packet)


features = [
    ("face", 1118, 1152, 192.6, 6.3),
    ("apron", 1269, 1366, 205.3, 8.0),
    ("rift", 1398, 1428, 178.0, 6.0),
    ("shoulder", 1468, 1512, 163.2, 7.6),
    ("slot", 1526, 1566, 168.0, 8.0),
    ("cap", 1237, 1368, 255.2, 6.0),
    ("tongue", 1664, 1683, 137.0, 10.0),
]


def grid(label, n0, n1, z, d):
    p, ok = strip(n0 - 6, n1 + 6, z - d - 6, z + d + 6)
    _e, n, h = p.transpose(2, 0, 1)
    return p, ok & (n >= n0) & (n <= n1) & (abs(h - z) < 0.55 * d)


def section(k, p):
    im, P = panel(k)
    xyz = p.copy()
    xyz[:, :, 2] += pj.shifts[k]
    cam = xyz @ P[:, :3].T + P[:, 3]
    steps = np.arange(-5.5, 5.51, 0.5)
    stack = []
    for de in steps:
        uv = cam + P[:, 0] * de
        val = cv2.remap(
            im, np.float32(uv[:, :, :2] / uv[:, :, 2:] - 0.5), None, cv2.INTER_CUBIC
        )
        stack.append(np.log(11 + pj.local_lum(val)))
    return np.stack(stack), steps


def evaluate():
    from lower26.stereo import correlate

    x, y, h, z, c, m, _t = expand()
    rec = {}
    for spec in features:
        label, n0, n1, hh, d = spec
        p, mask = grid(*spec)
        e, _n, _g = p.transpose(2, 0, 1)
        base, steps = section("bay97", p)
        lower = gain("bay97", p) < -0.052
        mask &= lower
        out = {}
        for k in ("bay166", "bay170", "bay168", "bay172"):
            ss, _ = section(k, p)
            score = correlate(base, ss, 2)
            cc = score[:, mask].mean(axis=1)
            j = cc.argmax()
            out[k] = {
                "offset": round(float(steps[j]), 2),
                "base": round(float(cc[len(cc) // 2]), 3),
                "fit": round(float(cc[j]), 3),
            }
        region = (
            (x > 325) & (x < 632) & (y >= n0) & (y <= n1) & (abs(h - hh) <= d * 0.6)
        )
        known = region & (c >= 4) & (m < 0.52)
        variance = (
            np.percentile(z[known] - h[known], [10, 50, 90]).round(2).tolist()
            if np.any(known)
            else []
        )
        record = {
            "section": list(spec),
            "area": int(mask.sum()),
            "easting": list(np.percentile(e[mask], [10, 50, 90]).astype(float)),
            "tally": int(known.sum()),
            "pot": int(region.sum()),
            "survey": variance,
            "views": out,
        }
        print(
            label,
            mask.sum(),
            np.round(record["easting"]).astype(int),
            known.sum(),
            region.sum(),
            np.round(variance, 2),
            "|",
            [(v["offset"], v["fit"]) for v in out.values()],
        )
        rec[label] = record
    Path("profiles.json").write_text(json.dumps(rec, indent=1) + "\n")


def reconstruct(profiles=False):
    # The lower26 visibility pass uses its original support, then tests
    # contacts again with the locally corrected terrain.
    pj.surfaces.cache_clear()
    layer()
    pj.surfaces.cache_clear()
    g = basis()
    g.details([json.loads(Path("eastern-gullies.json").read_bytes())])
    try:
        with patch.object(pj, "G", g):
            prepare()
            if profiles:
                evaluate()
    finally:
        pj.surfaces.cache_clear()
        panel.cache_clear()
