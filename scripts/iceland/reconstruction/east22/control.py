"""Audit terrain support and reconstruct the archived edge measurements."""

import argparse
import base64
import json
import sys
import zlib
from hashlib import sha256
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent


def replay(survey, table):
    from chart import read, settings
    from ledge import fit, hold

    projected = np.load(survey)
    views = {}
    for k in fit + hold:
        p = projected[k]
        e, n, z = p[:, 2:5].T
        ok = (e > 258) & (e < 328) & (n > 1178) & (n < 1246) & (z > 321) & (z < 357)
        views[k] = {"P": settings[k]["P"], "samples": np.round(p[ok], 5).tolist()}
    old = read(HERE / "ledge-data.json")["views"]
    summary = {}
    for k, obs in views.items():
        want = np.asarray(old[k]["samples"])
        got = np.asarray(obs["samples"])
        summary[k] = {
            "actual": len(got),
            "recorded": len(want),
            "matches": bool(np.array_equal(want, got)),
        }
    table["outline"] = summary


def norms(g, e, n):
    de = (g.height(e + 2, n) - g.height(e - 2, n)) / 4
    dn = (g.height(e, n + 2) - g.height(e, n - 2)) / 4
    vector = np.stack([-de, -dn, np.ones_like(de)], axis=-1)
    return vector / np.linalg.norm(vector, axis=-1, keepdims=True)


def samples(pgc, residual):
    from geo import Ground

    from chart import baseline, g, manifest, masks, read, web
    from ledge import process

    field_path = web / "rock-field.json"
    assert sha256(field_path.read_bytes()).hexdigest() == manifest["rock_field"]
    field = read(field_path)
    raw = (
        np.frombuffer(zlib.decompress(base64.b64decode(field["bytes"])), np.uint8)
        .reshape(-1, field["count"])
        .astype(float)
    )
    e = (raw[0] + 256 * raw[1]) / 80.0 - 164.0
    n = (raw[2] + 256 * raw[3]) / field.get("northScale", 48) + field.get(
        "northOrigin", 800
    )
    points = np.stack([e, n, g.height(e, n)], axis=-1)
    rock, turf = masks(points)
    terrain = g.points(302.0, 362.0, 1174.0, 1262.0, 0.5).reshape(-1, 3)
    stone, grass = masks(terrain)
    summary = {
        "scene_splats": field["count"],
        "rock": {"grid": int(stone.sum()), "splat": int(rock.sum())},
        "turf": {"grid": int(grass.sum()), "splat": int(turf.sum())},
    }
    if residual:
        confidence = np.load(residual)["confidence"]
        ix = (terrain[:, 0] * 2).astype(int)
        iy = ((1590 - terrain[:, 1]) * 2).astype(int)
        for name, zone in [("rock", stone), ("turf", grass)]:
            summary[name]["high_confidence_stereo"] = int(
                (confidence[iy[zone], ix[zone]] > 0.35).sum()
            )
    if pgc:
        import rasterio
        from rebuild import audit_controls

        audit_controls(read(HERE / "ledge-data.json")["anchors"], pgc)
        xy = terrain[np.all(terrain[:, :2] % 2 == 0, axis=1)]
        with rasterio.open(pgc) as ds:
            data = np.array(list(ds.sample(xy[:, :2])))
        for name, zone in zip(("rock", "turf"), masks(xy)):
            summary[name]["arctic_support"] = int(((data[:, 1] > 0) & zone).sum())
            summary[name]["arctic_nodes"] = int(zone.sum())
    process(read(HERE / "ledge-data.json"))
    new = Ground()
    new.details(baseline + [read("east-turn.json")])
    near = (e >= 259) & (e <= 327) & (n >= 1177) & (n <= 1245)
    moved = np.abs(new.height(e, n) - points[:, 2])
    normal_a = norms(g, e[near], n[near])
    normal_b = norms(new, e[near], n[near])
    delta = np.rad2deg(np.arccos(np.clip((normal_a * normal_b).sum(-1), -1.0, 1.0)))
    summary["anchors"] = {
        "near": int(near.sum()),
        "changed": int((moved > 0.00001).sum()),
        "largest_vertical_shift_m": float(moved.max()),
        "largest_normal_change_deg": float(delta.max()),
        "p95_normal_change_deg": float(np.percentile(delta, 95)),
    }
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument(
        "--sil", type=Path, help="edge observations from rebuild.py --survey"
    )
    parser.add_argument("--pgc", type=Path)
    parser.add_argument("--residual", type=Path, help="crown_stereo.py residual.npz")
    args = parser.parse_args()
    sys.path.insert(1, str(args.root.resolve() / "scripts/iceland/reconstruction"))
    import os

    args.out = args.out.resolve()
    args.out.mkdir(exist_ok=True, parents=True)
    inputs = [p.resolve() if p else None for p in (args.pgc, args.residual, args.sil)]
    os.chdir(args.out)
    result = samples(*inputs[:2])
    if inputs[2]:
        replay(inputs[2], result)
    Path("support.json").write_text(json.dumps(result, indent=1))
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
