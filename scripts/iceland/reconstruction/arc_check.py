"""Clearance of the full southern spill against the surveyed cliff.

Run arc-scan.cjs first. The envelope is a 6 mm raster of rock faces as
viewed from upstream of the impact. All input triangles and water parcels
are expressed in local east, north, height coordinates. The result is
directional clearance of samples, not a continuous collision certificate.
"""

import json
from pathlib import Path

import numpy as np
from plunge_depth import raster
from scipy.ndimage import map_coordinates

DIR = Path("work/arc28/measurement")
ORIGIN = np.array([-16.8, 10.35])
PITCH = 0.006
LEVEL = 10.86


def margin(east, north, height, bed):
    u, v = (north - ORIGIN[0]) / PITCH, (height - ORIGIN[1]) / PITCH
    if u.min() < 0 or v.min() < 0 or u.max() >= bed.shape[1] or v.max() >= bed.shape[0]:
        raise ValueError("Extend cliff raster to include all samples")
    return east - map_coordinates(bed, [v, u], order=1, mode="nearest")


def sheet(stage, bed, subdivisions=6):
    base = DIR / f"wing{stage}"
    meta = json.loads(base.with_suffix(".json").read_text())
    tri = np.fromfile(base.with_suffix(".tri"), "<u4").reshape(-1, 3)
    points = np.fromfile(base.with_suffix(".pos"), "<f4").reshape(
        -1, meta["vertices"], 3
    )
    assert len(points) == len(meta["times"]) and np.isfinite(points).all()
    u, v = np.triu_indices(subdivisions + 1)
    weights = np.c_[u, subdivisions - v, v - u].astype("f") / subdivisions
    total = hits = 0
    closest = []
    for frame in points:
        q = (weights @ frame[tri]).reshape(-1, 3)
        # Inspect the airborne portions above the waterline at the rock
        # projection, including the lee envelope behind the main ribbon.
        q = q[(q[:, 2] > LEVEL) & (q[:, 1] < -10.5)]
        d = margin(*q.T, bed)
        total += len(d)
        hits += int(np.sum(d < 0))
        closest.append(float(np.min(d)))
    i = int(np.argmin(closest))
    return {
        "frames": len(points),
        "vertices": meta["vertices"],
        "triangles": len(tri),
        "samples": total,
        "behind": hits,
        "minEastM": closest[i],
        "worstClock": meta["times"][i],
    }


def spray(stage, bed, kind):
    jets = np.fromfile(DIR / f"{kind}{stage}.bin", "<f4").reshape(-1, 7)
    s = np.linspace(0, 1, 65)[None, :]
    closest = []
    residual = 0.0
    for i in range(0, len(jets), 2000):
        e, n, h, de, dn, duration, speed = jets[i : i + 2000].T[:, :, None]
        t = duration * s
        y = h + t * (speed - 4.905 * t)
        x = e + de * s
        z = n + dn * s
        # The shader gust is bounded by 0.16 m/s in each direction.
        # Hold east at the least favourable bound and sweep north.
        if kind == "fall":
            w = 0.16 * t
            d = np.minimum.reduce(
                [margin(x - w, z + a * w, y, bed) for a in np.linspace(-1, 1, 9)]
            )
        else:
            d = margin(x, z, y, bed)
        residual = max(residual, float(np.max(np.abs(y[:, -1] - LEVEL))))
        closest.extend(d.min(axis=1))
    return {
        "trajectories": len(closest),
        "behind": int(np.sum(np.asarray(closest) < 0)),
        "minEastM": float(min(closest)),
        "endHeightErrorM": residual,
    }


def main():
    bed = raster(DIR / "rocks.bin", ORIGIN, PITCH, 1800, 1680)
    results = {}
    for stage in [1, 2]:
        results[stage] = {
            "sheet": sheet(stage, bed),
            "fall": spray(stage, bed, "fall"),
            "rise": spray(stage, bed, "rise"),
        }
    report = json.dumps(results, indent=2) + "\n"
    (DIR / "clearance.json").write_text(report)
    print(report)
    for parts in results.values():
        for kind, part in parts.items():
            if (
                part["behind"]
                or part["minEastM"] <= 0
                or part.get("endHeightErrorM", 0) > 0.00001
            ):
                raise ValueError(f"Invalid trace for {kind}")


if __name__ == "__main__":
    main()
