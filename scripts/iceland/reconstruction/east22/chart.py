"""Metric controls in the scene's east, north and height coordinates."""

import json
from functools import lru_cache
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from depth import depth
from geo import ROOT, Ground
from source import HERE
from source import sources as meta


def read(f):
    return json.loads(Path(f).read_bytes())


names = list(meta)
manifest = read(HERE / "manifest.json")
settings = read(HERE / "cam.json")
web = ROOT / "web/iceland"
# Select the surveyed layers that preceded the east relief. Later additive layers
# must not be baked twice. Refuse changed terrain until controls are revisited.
assert sha256((web / "relief.json").read_bytes()).hexdigest() == manifest["terrain"]
layers = {q["kind"]: q for q in read(web / "detail.json")}
baseline = []
for q in manifest["base_details"]:
    record = layers[q["kind"]]
    assert sha256(record["offsets"].encode()).hexdigest() == q["offsets"]
    baseline.append(record)
g = Ground()
g.details(baseline)


def normals(e, n, span=2):
    de = (g.height(e + span, n) - g.height(e - span, n)) / (2 * span)
    dn = (g.height(e, n + span) - g.height(e, n - span)) / (2 * span)
    nn = np.stack([-de, -dn, np.ones_like(de)], axis=-1)
    return nn / np.linalg.norm(nn, axis=-1, keepdims=True)


def masks(points, normal=None):
    e, n, h = points.T
    a, _b, up = (normals(e, n) if normal is None else normal).T
    loc = (e >= 302) & (e <= 362) & (n >= 1174) & (n <= 1262)
    rock = loc & (h >= 292) & (h <= 320) & (up < 0.42) & (a > 0.43)
    turf = loc & (h >= 327) & (h <= 345) & (up > 0.56)
    return rock, turf


def proj(y, P):
    q = y @ P[:, :3].T + P[:, 3]
    return np.c_[q[:, :2] / q[:, 2, None], q[:, 2]]


def viewport(k):
    p = meta[k]
    P = np.array(p["P"])
    if p.get("crop"):
        x, y, w, h = p["crop"]
        return np.array([[w / 1600.0, 0, x], [0, h / 900, y], [0, 0, 1.0]]) @ P
    return P


def sample_chart(lo=1150.0, hi=1300.0, bottom=264.0, top=368.0, step=0.5):
    n = np.arange(lo, hi + step / 2.0, step)
    z = np.arange(top, bottom - step / 2.0, -step)
    east = np.arange(443.0, 181.0, -0.25)
    vals = g.height(*np.meshgrid(east, n))
    e = np.zeros((len(z), len(n)))
    valid = e.copy().astype(bool)
    for k, row in enumerate(vals):
        v = np.maximum.accumulate(row)
        e[:, k] = np.interp(z, v, east)
        valid[:, k] = (z >= v[0]) & (z <= v[-1])
    q = np.stack([e, *np.meshgrid(n, z)], axis=-1)
    return q, valid


@lru_cache
def raster22():
    return g.points(118.0, 580.0, 770.0, 1700.0, 0.5)[::-1].copy().astype("f")


def shot(k):
    terrain = raster22()
    # Project the 0.5m base onto a tight, landscape-oriented viewport.
    params = settings[k]
    M = np.array(params["P"])
    d = depth(terrain, M, 1600, 900)
    return M, d


def remap(im, uv):
    return cv2.remap(
        im,
        np.asarray(uv[:, :, :2] - 0.5, np.float32),
        None,
        cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT,
    )
