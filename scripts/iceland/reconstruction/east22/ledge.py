"""Sub-metre silhouette fit with immovable ArcticDEM sample centres."""

import base64
import json
import zlib
from hashlib import sha256
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, minimum_filter

from chart import g

spec = {
    "e": 262,
    "n": 1242,
    "nx": 125,
    "ny": 125,
    "pitch": 0.5,
    "parent": 7,
    "kind": "east-turn",
    "unit": 0.015,
}
fit = ["bay97", "bay168", "bay170"]
hold = ["bay166", "bay172", "south98", "south99", "south82", "caio2_001"]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def process(data):
    E, N = np.meshgrid(np.arange(262, 324.1, 0.5), np.arange(1242, 1179.9, -0.5))
    Z = g.height(E, N)
    a = np.array(data["anchors"])
    ix = (2 * (a[:, 0] - 262)).astype(int)
    iy = (2 * (1242 - a[:, 1])).astype(int)
    assert np.all(Z == g._at(g.layers[7], E, N))
    w = np.minimum.reduce(
        [
            smooth(262, 276, E),
            smooth(317, 309, E),
            smooth(1180, 1195, N),
            smooth(1242, 1222, N),
            smooth(318, 333, Z),
            smooth(356, 345, Z),
        ]
    )
    # Require multiple directions before using negative outline offsets.
    weight = np.zeros_like(E)
    target = np.zeros_like(E)
    for k in fit:
        v = np.array(data["views"][k]["samples"])
        use = (
            (v[:, 4] >= 327)
            & (v[:, 4] <= 352)
            & (v[:, 14] > 2.55)
            & (abs(v[:, 11]) < 5.5)
        )
        v = v[use]
        pos = v[:, 2:4]
        gain = v[:, 14]
        want = (v[:, 8] - v[:, 7]) / gain
        want = want.clip(-0.88, 2.27)
        source = np.zeros_like(w)
        area = np.zeros_like(w)
        for (e, n), d in zip(pos, want):
            dist = ((E - e) / 5.4) ** 2 + ((N - n) / 5.4) ** 2
            r = np.exp(-0.5 * dist)
            source += d * r
            area += r
        valid = smooth(0.19, 14.0, area)
        avg = source / np.maximum(0.01, area)
        target += avg * valid
        weight += valid
    sig = target / np.maximum(0.01, weight)
    scale = 0.78 * smooth(0.35, 1.8, weight) + 0.22 * smooth(0.95, 2.36, weight)
    amount = np.clip((sig - 0.27) * 0.86, 0.0, 1.62) * w * scale
    limit = np.full_like(Z, 7.0)
    for x, y in zip(ix, iy):
        limit = np.minimum(limit, 0.19 * np.hypot(E - E[y, x], N - N[y, x]))
    trim = np.minimum(limit, amount)
    for i in range(5):
        trim = np.minimum(np.minimum(limit, w * 1.62), gaussian_filter(trim, 1.27))
    for i in range(24):
        trim = np.minimum(trim, minimum_filter(trim, size=3) + 0.084)
    # Quantization can only reduce the proposed update.
    dz = -np.floor(trim / spec["unit"] + 0.0001).astype("i1")
    delta = dz.astype(float) * spec["unit"]
    affected = delta != 0
    anchors = delta[iy, ix]
    print(
        affected.sum(),
        "vertices",
        delta.min(),
        "min, median",
        np.median(delta[affected]),
        "anchors",
        np.count_nonzero(anchors),
        "/",
        len(a),
        "max slope",
        np.max(np.hypot(*np.gradient(delta, 0.5))),
    )
    assert not anchors.any() and len(anchors) == 425
    for k in fit + hold:
        v = np.asarray(data["views"][k]["samples"])
        if v.size < 5:
            continue
        u = v[(v[:, 4] > 327) & (v[:, 4] < 352)]
        if len(u) < 10:
            continue
        y = map_coordinates(delta, [(1242 - u[:, 3]) * 2, (u[:, 2] - 262) * 2], order=1)
        err = u[:, 7] - u[:, 8]
        ref = err - y * u[:, 14]
        print(
            k,
            len(u),
            np.round(np.percentile(abs(err), [50, 85]), 1),
            "=>",
            np.round(np.percentile(abs(ref), [50, 85]), 1),
        )
    raw = zlib.compress(dz.tobytes(), 9)
    patch = spec | {"offsets": base64.b64encode(raw).decode()}
    Path("east-turn.json").write_text(json.dumps(patch, separators=(",", ":")))
    print("sha256", sha256(raw).hexdigest())
