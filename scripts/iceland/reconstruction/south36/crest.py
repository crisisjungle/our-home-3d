"""Constrain a small south-facing rock crest using registered skyline traces.

Only geometric samples are inputs. The original front shoulder, the 463 m
summit and the axes of the comparison cameras stay fixed. Rebuild the old
surface first so that a second invocation never adds the correction twice.
"""
import argparse
import base64
import json
import sys
import zlib
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from geo import Ground, ROOT, axes

ASSETS = ROOT / "web/iceland"
CAMERAS = HERE.parents[1] / "compare/views.json"
SECTIONS = HERE / "summit-sections.json"
E, N = np.meshgrid(np.arange(254, 264.51, .5), np.arange(1409, 1393.9, -.5))
UNIT = .03


def profiles():
    routes = json.loads(CAMERAS.read_bytes())
    for record in json.loads(SECTIONS.read_bytes()):
        key = record["name"]
        if "P" in record:
            P = np.array(record["P"])
        else:
            name, frame = key.rsplit("_", 1)
            e, n, z, x, y, h, fov, roll = routes[name][3][int(frame) - 1]
            f = 540 / np.tan(np.radians(fov * .5))
            rotation = axes(np.arctan2(x-e, y-n), np.arctan2(h-z, np.hypot(x-e, y-n)), -roll)
            P = np.array([[f, 0, 960], [0, f, 540], [0, 0, 1.]]) @ rotation @ np.c_[np.eye(3), -np.array([e, n, z])]
        samples = np.arange(len(record["scene"])) + record["x0"]
        yield key, P, samples, np.array(record["scene"]), np.array(record["photo"]), record["offsets"], record.get("corner")


def surface():
    g = Ground()
    g.details(json.loads((ASSETS / "detail.json").read_bytes()))
    assert g.layers[7][:3] == (.5, 108, 1960) and g.height(238, 1452) == 463.
    return g.height(E, N).astype(float)


def project(P, xyz):
    q = P[:, :3] @ xyz.reshape(-1, 3).T + P[:, 3:]
    return q[:2] / q[2:]


def ceiling(original, views):
    # Use the first forbidden step in a column. Neither registration nor a
    # second surface behind the observed lip may raise this bound again.
    rise = np.arange(0, 3.61, .05)
    grid = np.stack(np.broadcast_arrays(E[..., None], N[..., None],
                                        original[..., None] + rise), axis=-1)
    ok = grid[..., 2] <= 462.9
    for _, P, x, old, photo, shifts, _ in views:
        u, v = project(P, grid)
        model = np.interp(u, x, old)
        for dx, dy in shifts:
            y = np.interp(u + dx, x, photo) - dy
            ok &= ((u + dx >= x[0]) & (u + dx <= x[-1]) & (v >= np.minimum(model, y))).reshape(ok.shape)
    return rise[np.maximum(0, np.logical_and.accumulate(ok, axis=-1).sum(axis=-1) - 1)]


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t*t*(3-2*t)


def relief(original, limit):
    # Estimate the sheltered face connecting the existing ridge to the
    # observed front corner. Fade out to the west and towards the plateau.
    d = E - 259.8 + .067 * (N - 1398)
    ledge = 458.35 + .195 * (N - 1398) - .228 * np.abs(d) - .87 * np.maximum(d, 0)
    weight = (ramp(d, -4.75, -1.1) * ramp(d, 3.1, .64)
              * ramp(N, 1394.4, 1397.5) * ramp(N, 1407.7, 1401)
              * ramp(N, 1394, 1395.5) * ramp(E, 255, 256.5))
    # Leave three 5 cm steps for quantisation, filtering and the long
    # diagonal of the one-metre distant mesh.
    cap = np.clip(limit - .15, 0, 3.38) * weight
    q = np.clip(ledge - original, 0, cap)
    for _ in range(2):
        blur = gaussian_filter(q, .42)
        q = np.minimum(cap, np.clip(q, blur, blur + .14))
    codes = np.rint(q / UNIT).astype("i1")
    assert np.all(codes >= 0) and np.all(codes * UNIT <= limit + 1.e-6)
    return codes


def envelope(P, columns, pts):
    # The renderer indexes each quad across SW–NE. Include all edges,
    # including the diagonal. A vertex-only test misses thin protrusions.
    k = np.arange(pts.size // 3).reshape(pts.shape[:2])
    pairs = [(k[1:], k[:-1]), (k[:, 1:], k[:, :-1]), (k[:-1, 1:], k[1:, :-1])]
    a, b = np.concatenate([np.column_stack([s.ravel(), t.ravel()]) for s, t in pairs]).T
    x, y = project(P, pts)
    start = np.maximum(0, np.searchsorted(columns, np.minimum(x[a], x[b])))
    stop = np.minimum(columns.size, np.searchsorted(columns, np.maximum(x[a], x[b]), side="right"))
    result = np.full(columns.shape, np.inf)
    for offset in range(max(stop - start)):
        keep = start + offset < stop
        i = start[keep] + offset
        s, t = a[keep], b[keep]
        ratio = (columns[i] - x[s]) / (x[t] - x[s] + 1.e-15)
        np.minimum.at(result, i, y[s] + (y[t] - y[s]) * ratio)
    return result


def measure(original, delta, views, stride):
    # Both endpoints of the installed grid lie on whole metres. Use
    # whole-metre vertices for the distant mesh as in distantCrown().
    cells = np.s_[::stride, ::stride]
    points = [np.stack([E, N, h], axis=-1)[cells] for h in (original, original+delta)]
    scores, guards = [], {}
    for key, P, x, old, photo, shifts, corner in views:
        columns = np.linspace(x[0], x[-1], (len(x) - 1)*4 + 1)
        prior = np.interp(columns, x, old)
        previous, new = [np.minimum(prior, envelope(P, columns, grid)) for grid in points]
        changed = previous - new > 1.e-5
        excess = 0.
        for dx, dy in shifts:
            ref = np.interp(columns + dx, x, photo) - dy
            excess = max(excess, np.max((np.minimum(previous, ref) - new)[changed], initial=0.))
        guards[key] = [round(float(np.max(previous - new)), 4), round(float(excess), 4)]
        if corner is None:
            continue
        dx, dy = shifts[0]
        target = np.interp(x + dx, x, photo) - dy
        change = (previous - new)[::4]
        def score(y):
            sm = gaussian_filter1d(y, .95)
            angle = np.arctan((np.roll(sm, -8)-sm)/8) - np.arctan((sm-np.roll(sm, 8))/8)
            return [np.rad2deg(angle[np.abs(x + dx - corner) < 8].max()),
                    np.mean(np.abs(y-target)[np.abs(x + dx - corner) < 6])]
        scores.append([score(y) for y in (target, old, old-change)])
    values = np.array(scores)
    assert values.shape == (62, 3, 2)
    assert all(guards[k][0] < .01 for k in ("Bei", "bay168", "bay170"))
    return dict(angles=np.median(values[..., 0], axis=0).round(3).tolist(),
                mae=values[..., 1].mean(axis=0).round(4).tolist(),
                improved=int(np.sum(values[:, 1, 1] > values[:, 2, 1])),
                excess=max(v[1] for v in guards.values()), changes=guards)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    obs = list(profiles())
    z = surface()
    h = relief(z, ceiling(z, obs))
    mask = h > 0
    anchors = json.loads((HERE.parent / "shoulder/samples.json").read_bytes())["anchors"]
    dist = cKDTree(np.array(anchors)[:, :2]).query(np.c_[E[mask], N[mask]])[0]
    assert dist.min() > 1 and mask.any()
    assert not (mask[[0, -1], :].any() or mask[:, [0, -1]].any())
    assert np.all((E[mask] > 255) & (E[mask] < 282) & (N[mask] < 1416) & (N[mask] > 1350))
    datum = dict(kind="crest-tip", parent=7, e=254, n=1409, pitch=.5,
                 nx=E.shape[1], ny=E.shape[0], unit=UNIT,
                 offsets=base64.b64encode(zlib.compress(h.tobytes(), 9)).decode())
    if args.check:
        assert json.loads((ASSETS / "crest-tip.json").read_bytes()) == datum
        g = Ground(True)
        assert np.allclose(g.height(E,N), z+h*UNIT, rtol=0, atol=.00004)
        assert g.height(238,1452) == 463.
    report = dict(changed=int(mask.sum()), raise_max=float(h.max()*UNIT),
                  min_anchor_distance=float(dist.min()), max_height=float((z+h*UNIT).max()),
                  near=measure(z, h*UNIT, obs, 1), far=measure(z, h*UNIT, obs, 2))
    for key in ("near", "far"):
        m = report[key]
        print(key, {k: v for k,v in m.items() if k != "changes"})
        assert m["excess"] < .005 and m["improved"] >= 58
    for file, data in [("crest-tip", datum), ("crest-check", report)]:
        (args.out / (file + ".json")).write_text(json.dumps(data, indent=2) + "\n")
    print({k:v for k,v in report.items() if k not in ("near", "far")})


if __name__ == "__main__":
    main()

