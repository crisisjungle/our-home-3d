"""Rebuild the local crown relief and check the measured silhouette residuals."""

import argparse
import base64
import hashlib
import json
import os
import sys
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(path):
    return json.loads(Path(path).read_bytes())


def check(actual, expected, name):
    if actual != expected:
        raise ValueError(f"{name}: {actual} differs from {expected}")


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def scores(samples, profile):
    import numpy as np

    result = {}
    for group in ("train", "hold", "guard"):
        records = []
        for key in samples[group]:
            a = np.array(profile[key]["rows"])
            delta = np.abs(a[:, 4:5] - a[:, 5:7])
            records.append(delta)
        pairs = np.vstack(records)
        result[group] = {
            "n": len(pairs),
            "median": np.median(pairs, 0).tolist(),
            "p90": np.round(np.percentile(pairs, 90, axis=0), 3).tolist(),
            "mae": np.round(pairs.mean(0), 4).tolist(),
        }
    return result


def elevations(a, control, samples, patch):
    from types import SimpleNamespace

    import numpy as np
    from geo import Ground
    from profile_fit import digest, fit, inputs, report, smooth, spec

    raw = read(a.repo / "web/iceland/detail.json")
    startup = [p for p in raw if p["kind"] != spec["kind"]]
    active = [p for p in raw if p["kind"] == spec["kind"]]
    if active:
        check(active, [patch], "installed south-shoulder layer")
    check({k: v for k, v in patch.items() if k != "offsets"}, spec, "patch extents")
    points, dist, shape = inputs(samples)
    delta = np.frombuffer(
        zlib.decompress(base64.b64decode(patch["offsets"])), dtype="i1"
    ).reshape(shape)
    report_info = report(points, dist, shape, delta * spec["unit"])
    check(report_info["nodes"], 5446, "updated samples")
    check(report_info["anchors"], 63, "PGC observations")
    check(report_info["source_sha"], control["grid"]["before"], "prior terrain")
    g = Ground()
    g.details(startup)
    peakh = g.height(238, 1452).item()
    check(peakh, 463.0, "prior elevation")
    g.details([patch])
    check(g.height(238, 1452).item(), peakh, "new summit elevation")
    after = g.height(*points[:, :2].T)
    check(
        digest(after.astype("<f4")), control["grid"]["after"], "surface versus browser"
    )
    check(
        int(np.count_nonzero(np.not_equal(after, points[:, 2]) & (dist == 0))),
        0,
        "moved PGC cells",
    )
    check(float(g.layers[7][5].max()), 463.0, "maximum crown elevation")
    if a.action == "all":
        settings = SimpleNamespace(cap=7.2, fade=6.0, side=5.0, slope=1.2, curve=0.31)
        rawfit = fit(points, dist, shape, samples, settings)
        height = smooth(points, dist, shape, rawfit, samples)
        field = np.rint(height / spec["unit"]).astype("i1")
        check(int(np.count_nonzero(field != delta)), 0, "non-identical fitted cells")
        replay = dict(
            spec,
            offsets=base64.b64encode(zlib.compress(field.tobytes(), 9)).decode("ascii"),
        )
        (a.out / "south-shoulder.json").write_text(
            json.dumps(replay, separators=(",", ":"))
        )
    return {"installed": bool(active), "summit": peakh, "profile": report_info}


def verify_pgc(path, samples):
    import numpy as np
    import rasterio

    x, y = np.meshgrid(np.arange(244, 294, 2), np.arange(1426, 1339, -2))
    xy = np.c_[x.ravel(), y.ravel()]
    with rasterio.open(path) as src:
        count = np.array(list(src.sample(xy, indexes=2)))[:, 0]
    check(
        np.c_[xy, count.astype(int)][count > 0].tolist(),
        samples["anchors"],
        "accepted strip centres",
    )
    print("PGC centres match", sha(path) == samples["pgc"])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", type=Path, default=Path.cwd())
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--pgc", type=Path, help="optional north17 pgc/consensus.tif")
    p.add_argument("action", choices=["check", "all"])
    a = p.parse_args()
    a.out = a.out.resolve()
    a.repo = a.repo.resolve()
    if a.out.is_relative_to(a.repo):
        raise ValueError("Use an output directory outside the repository")
    a.out.mkdir(parents=True, exist_ok=True)
    sys.path.insert(1, str(a.repo / "scripts/iceland/reconstruction"))
    for var in ("VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS"):
        os.environ[var] = "2"
    control = read(HERE / "control.json")
    for label, name in zip(
        ("patch", "samples", "profile", "survey", "tracks"),
        ("south-shoulder", "samples", "validation", "views", "tracks"),
    ):
        check(sha(HERE / (name + ".json")), control[label], name)
    samples = read(HERE / "samples.json")
    if a.pgc:
        verify_pgc(a.pgc, samples)
    result = elevations(a, control, samples, read(HERE / "south-shoulder.json"))
    result["observations"] = scores(samples, read(HERE / "validation.json"))
    result["action"] = a.action
    print(json.dumps(result["observations"]))
    (a.out / "check.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
