"""Fuse dry-bank stereo with the original 0.5 m DTM under the 2026 walk.

A previous trail was cut through the hill below the lower steel deck. In
this area use the DTM before that cut. Summer pool, channel and shingle
boundaries are still taken from the 2021 survey. Exclude ice, shadows and
metal from new terrain estimates. No photographic colour is exported.
"""

import base64
import itertools
import json
import zlib
from pathlib import Path

import numpy as np
from alcove_hill import height_field
from alcove_profile import cut
from banks import limits, smooth
from geo import ROOT, Ground
from scipy.ndimage import gaussian_filter
from shapely import Polygon, contains_xy, distance, points

W = Path("work/town")
web = ROOT / "web/iceland"
plan = json.loads((web / "overlook.json").read_text())
base = Ground(False)
graded = Ground(True)
west, north = -15, -4
pitch = 0.5
x, y = np.meshgrid(np.arange(west, 55.1, pitch), np.arange(north, -46.1, -pitch))
coords = points(x, y)
current = graded.height(x, y)
raw = base.height(x, y)


def field(name):
    poly = Polygon(plan[name])
    return distance(poly, coords)


def blend(z, target, a):
    return z + (target - z) * a


def dry_sample():
    # Compare the two independent oblique projections of the same nadir
    # image. Matching patches overlap and share one reference, so count
    # supported terrain vertices separately from all passing pixels.
    A, B = [np.load(W / f"grid-{q}.npz") for q in ("a", "b")]
    e, n, h = A["x"], A["y"], A["z"]
    d = abs(h - B["z"])
    dual = A["m"] & B["m"] & (d < 0.29)
    conf = dual & (A["c"] > 0.64) & (B["c"] > 0.62)
    single = A["m"] & (A["c"] > 0.735) & (A["d"] > 0.146)
    da = base.height(e, n)
    # A dense run of height observations in a blind spot on the east
    # verge is as much as one metre above the original DTM. Reject
    # unlikely peaks on the dark, relatively featureless water.
    wet = np.interp(
        e,
        *np.array(
            json.loads(Path(__file__).with_name("river-edge.json").read_text())["south"]
        ).T,
    )
    land = (n < wet - 3.0) & (e > 7.5) & (n < -12) & (n > -40)
    land &= (abs(h - da) < 1.6) & (h > 11.7)
    for name, verts in plan.items():
        if name in ("source", "landing", "levels", "exit"):
            continue
        land &= ~contains_xy(Polygon(verts).buffer(0.56), e, n)
    use = land & (conf | single)
    # Split whole 2 m neighbourhoods for checking. The split is spatial,
    # not a random selection of adjacent pixels from a single patch.
    ix = np.rint((e - west) / pitch).astype(int)
    iy = np.rint((north - n) / pitch).astype(int)
    trial = (ix // 4 + 3 * (iy // 4)) % 7 == 3

    def surface(mask):
        where = (iy[mask] * x.shape[1] + ix[mask]).ravel()
        delta = h[mask] - da[mask]

        def group(value):
            return np.bincount(where, weights=value, minlength=x.size).reshape(x.shape)

        q = np.where(conf[mask], 1.0, 0.52)
        high = group(q * delta)
        count = group(q)
        mean = high / np.maximum(1.0, count)
        std = np.sqrt(
            np.maximum(0.0, group(q * delta**2) / np.maximum(1.0, count) - mean**2)
        )
        agree = (std < 0.285) & (count > 6)
        weight = agree * np.minimum(count / 25.0, 1.0)

        def blur(f):
            return gaussian_filter(f, 1.44)

        density = blur(weight)
        correction = blur(mean * weight) / np.maximum(0.025, density)
        return correction, smooth(0.016, 0.22, density), agree

    fit, density, _ = surface(use & ~trial)
    test = use & trial & conf
    val = fit[iy[test], ix[test]]
    covered = density[iy[test], ix[test]] > 0.27
    delta = h[test] - da[test]
    print(
        "cross-pair",
        dual.sum(),
        "strong",
        conf.sum(),
        "dry pixels",
        use.sum(),
        "check",
        covered.sum(),
    )
    for title, error in [("original DTM", delta), ("corrected", delta - val)]:
        print(
            title,
            "absolute height residual q50,80,95",
            np.percentile(abs(error[covered]), [50, 80, 95]).round(3),
        )
    corr, w, accepted = surface(use)
    print(
        "supported lattice nodes",
        int(accepted.sum()),
        "correction",
        np.percentile(corr[accepted], [5, 50, 95]).round(3),
    )
    return corr, w


def along(points):
    d = 100.0 + np.zeros_like(x)
    h = np.zeros_like(x)
    for (u, v, a), (r, s, b) in itertools.pairwise(points):
        de = r - u
        dn = s - v
        u0 = np.clip(((x - u) * de + (y - v) * dn) / (de * de + dn * dn), 0.0, 1.0)
        rad = np.hypot(x - u - u0 * de, y - v - u0 * dn)
        h = np.where(rad < d, a + u0 * (b - a), h)
        d = np.minimum(d, rad)
    return d, h


def relief():
    corr, conf = dry_sample()
    _, south = limits(x)
    dry = (
        smooth(2.9, 6.6, south - y) * smooth(-45.0, -37.0, y) * smooth(-11.0, -17.0, y)
    )
    strength = smooth(7.0, 15.6, x) * smooth(54.0, 43.0, x) * dry
    # Preserve a steep outcrop below the upper steel platform. The photographed
    # overhang itself lives on independent 3-D geometry, not on a regular grid.
    z = blend(current, np.maximum(10.92, raw + 0.12 + conf * corr), strength)
    z = cut(x, y, height_field(x, y, z))
    u, m, c = plan["levels"]
    pad = plan["landing"]
    # Compact the sloping link from the old bridge first.
    approach = 23.24 + (u - 23.24) * np.clip(
        ((x + 9.2) * 0.28 - (y + 5.97) * 0.96) / 20.0, 0, 1
    )
    gap = field("approach_concrete")
    near = smooth(1.43, 0.26, gap) * smooth(
        3.83, 5.73, -(y + 1.935) + (x + 10.38) * 0.2924
    )
    z = blend(z, approach - 0.115, near)
    # Approach to the path southeast of the lower platform.
    d, h = along(plan["exit"])
    t = smooth(2.18, 0.75, d) * smooth(28.4, 30.7, x) * smooth(54.0, 49.0, x)
    z = blend(z, h - 0.055 + 0.013 * np.sin(x * 4.82 + y * 3.21), t)
    # Blend the gravel backing into each concrete apron, leaving the
    # steel deck above the uneven natural ground where it projects.
    for f, lev, depth in [
        ("upper_concrete", u, 0.141),
        ("upper_bench", u, 0.145),
        ("middle_bench", m, 0.183),
        ("lower_bench", c, 0.21),
        ("lower_concrete", c, 0.16),
    ]:
        r = field(f)
        z = blend(z, lev - depth, smooth(1.56, 0.35, r))
    for f, level in [("upper_steel", u), ("middle_steel", m), ("lower_steel", pad)]:
        r = field(f)
        z = blend(z, np.minimum(z, level - 0.36), smooth(1.12, 0.3, r))
    # The middle of the second flight is a level landing after five rises.
    for j, (tag, high, low) in enumerate(
        [("upper_stair", u, m), ("lower_stair", m, c)]
    ):
        q = plan[tag]
        top = np.mean(q[1:3], axis=0)
        end = np.mean([q[0], q[3]], axis=0)
        dx, dn = end - top
        L = np.hypot(dx, dn)
        s = np.clip(((x - top[0]) * dx + (y - top[1]) * dn) / L, 0.0, L)
        a = (
            s / L
            if not j
            else 0.5 * np.minimum(1.0, s / 1.4) + 0.5 * np.maximum(0.0, (s - 3.5) / 1.4)
        )
        z = blend(
            z,
            np.minimum(z, high + (low - high) * a - 0.46),
            smooth(1.16, 0.36, field(tag)),
        )
    # Contact with the final approach. Retain the headwater abutments and do
    # not modify a single vertex in the previously fitted plunge pool.
    z = blend(
        current,
        z,
        smooth(0.82, 2.14, south - y)
        * smooth(3.96, 5.23, -(y + 1.935) + (x + 10.38) * 0.2924),
    )
    # The surveyed waterline crosses *under* a raised abutment here.
    # Only shave protruding dry shoulder vertices. Never fill the opening.
    cap = smooth(1.03, 0.51, gap) * smooth(21.9, 22.43, z)
    z += cap * np.minimum(0.0, approach - 0.092 - z)
    # Cap the influence of the open steelwork on the backfilled side of
    # the first two path sections. Four inferred shoulder levels at and
    # below the concrete return. Preserve the original soffit clearance
    # at y >= -30.5, the two step heights and the centreline stations.
    for e, n, drop in [
        (29.0, -31.5, 0.16), (29.5, -31.5, 0.16),
        (29.5, -31.0, 0.24), (30.0, -31.0, 0.22),
    ]:
        at = (x == e) & (y == n)
        z[at] = np.maximum(z[at], c - drop)
    diff = z - current
    print(
        "changed >5cm",
        int((abs(diff) > 0.05).sum()),
        "delta",
        round(float(diff.min()), 3),
        round(float(diff.max()), 3),
    )
    for e, n in [(33, -29), (36, -27), (40, -23), (46, -21), (18, -27), (-7, -17)]:
        i, j = int((north - n) / pitch), int((e - west) / pitch)
        print(e, n, round(float(current[i, j]), 2), "->", round(float(z[i, j]), 2))
    rows, cols = z.shape
    assert not np.any(np.abs(diff[[0, -1]]) > 0.001)
    assert not np.any(np.abs(diff[:, [0, -1]]) > 0.001)
    assert np.max(abs(diff)) < 7.6
    unit = 0.005
    data = np.rint(diff / unit).astype("<i2").tobytes()
    return {
        "e": west,
        "n": north,
        "pitch": pitch,
        "nx": cols,
        "ny": rows,
        "unit": unit,
        "correction": base64.b64encode(zlib.compress(data, 9)).decode(),
    }


if __name__ == "__main__":
    r = relief()
    path = web / "overlook-bank.json"
    path.write_text(json.dumps(r, separators=(",", ":")) + "\n")
    print(path.name, path.stat().st_size)
