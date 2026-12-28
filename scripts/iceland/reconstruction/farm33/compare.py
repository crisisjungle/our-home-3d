"""Prepare or measure the same 15 fixed 1920x1080 views. Originals stay in the cache."""

import argparse
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
KEYS = [
    "A001",
    "A007",
    "A013",
    "A018",
    "A023",
    "A027",
    "B001",
    "B009",
    "B018",
    "C001",
    "C005",
    "C009",
    "D001",
    "D007",
    "D012",
]
RECORDS = json.loads((HERE / "sources.json").read_bytes())


def label(k):
    return RECORDS[k[0]]["name"] + "_" + k[1:] + "Fall"


def reference(m, k):
    # Rectify the optical distortion before downsampling. C/D use a pinhole model.
    _, L, d = m.projection(k)
    src = m.picture(k)
    if not np.any(d):
        return cv2.resize(src, (1920, 1080), interpolation=cv2.INTER_AREA)
    i, j = np.meshgrid(np.arange(1920, dtype="f"), np.arange(1080, dtype="f"))
    u, v = m.distort((i + 0.5) * 2, (j + 0.5) * 2, L, d)
    return m.sample(
        cv2.GaussianBlur(src, (0, 0), 0.68), u - 0.5, v - 0.5, cv2.INTER_CUBIC
    )


def region(m, k):
    P = m.matrix(m.camera(k), 1920, 1080)
    Z = m.depth(m.p, P, 1920, 1080)
    x, y = np.where(Z < 1.0e5)
    dx, dy = max(0, x.min() - 11), max(0, y.min() - 11)
    box = np.s_[dx : x.max() + 12, dy : y.max() + 12]
    hit = Z[box] < 1.0e5
    a, b = np.indices(hit.shape, dtype="f")
    pos = (
        np.stack([b + dy + 0.5, a + dx + 0.5, np.ones_like(b)], axis=-1)
        * Z[box][..., None]
        - P[:, 3]
    ) @ np.linalg.inv(P[:, :3]).T
    wt = m.chart(m.border * m.rough(k), pos[..., 0], pos[..., 1]) * hit
    valid = cv2.erode(np.uint8(wt > 0.61), np.ones((5, 5), np.uint8)) > 0
    return box, valid


def score(m, a, b, valid):
    p = m.gray(a)
    q = m.gray(b)

    def corr(x, y):
        return float(np.corrcoef(x[valid], y[valid])[0, 1])

    info = {
        "n": int(valid.sum()),
        "avg": q[valid].mean(),
        "yref": p[valid].mean(),
        "mae": np.mean(abs(p[valid] - q[valid])),
        "corr": corr(p, q),
    }
    for name, lo, hi in [("fine", 0.72, 2.5), ("mid", 2.5, 8.0), ("broad", 8.0, 25.0)]:
        x = m.blur(p, lo) - m.blur(p, hi)
        y = m.blur(q, lo) - m.blur(q, hi)
        info[name] = corr(x, y)
        info[name + "_std"] = y[valid].std()
        info[name + "_stdref"] = x[valid].std()
    return {k: round(float(v), 5) for k, v in info.items()}


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--root", type=Path, default=HERE.parents[3])
    parser.add_argument("--flight-a", type=Path)
    parser.add_argument("--measure", nargs=2, type=Path, metavar=("BEFORE", "AFTER"))
    args = parser.parse_args()
    cache = args.cache.resolve()
    root = args.root.resolve()
    out = args.destination.resolve()
    if root == out or root in out.parents:
        raise SystemExit("Choose a scratch directory outside the source tree")
    out.mkdir(exist_ok=True, parents=True)
    shots = json.loads((cache / "work/bench32/p2-cameras.json").read_bytes())
    choices = {label(k): shots[label(k)] for k in KEYS}
    (out / "views.json").write_text(json.dumps(choices, indent=1) + "\n")
    (out / "names.txt").write_text(",".join(choices))
    if not args.measure:
        print("15 views prepared in", out)
        return
    pairs = [folder.resolve() for folder in args.measure]
    for folder in pairs:
        report = json.loads((folder / "survey.json").read_text())
        if report["errors"] or (report["w"], report["h"]) != (1920, 1080):
            raise ValueError(f"Invalid render report {folder}")
        for name, (pose, _, sky) in choices.items():
            q = report["info"][name]
            if q["start"] != pose or q["sky"] != sky:
                raise ValueError(f"Mismatched station {name}")
    for k, rec in RECORDS.items():
        file = cache / rec["source"]
        if k == "A" and args.flight_a:
            file = args.flight_a.resolve()
        with file.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != rec["sha256"]:
                raise ValueError(file)
        rec["source"] = str(file)
    values = {}
    with TemporaryDirectory(dir=out, prefix="check-") as tmp:
        subprocess.run(
            ["node", HERE / "surface.cjs", tmp],
            env={**os.environ, "R": str(root)},
            check=True,
        )
        os.environ["DEPTH_SO"] = str(Path(tmp) / "depth.so")
        os.environ["FARM_BLOCK"] = str(cache / "work/bench32")
        sys.path.insert(0, str(root / "scripts/iceland/reconstruction"))
        previous = Path.cwd()
        try:
            os.chdir(tmp)
            Path("sources.json").write_text(json.dumps(RECORDS))
            import pasture33 as m

            for k in KEYS:
                box, valid = region(m, k)
                ref = reference(m, k)[box]
                values[k] = []
                for d in pairs:
                    candidate = cv2.imread(str(d / (label(k) + ".jpg")))
                    if candidate is None or candidate.shape != (1080, 1920, 3):
                        raise ValueError(d / label(k))
                    values[k].append(score(m, ref, candidate[box], valid))
        finally:
            os.chdir(previous)
    (out / "metrics.json").write_text(json.dumps(values, indent=2) + "\n")
    fields = ["yref", "avg", "mae", "corr", "fine", "mid", "broad"]
    print(fields)
    for keys in ["AB", "CD", "ABCD"]:
        for i in [0, 1]:
            rows = [
                [v[i][f] for f in fields] for k, v in values.items() if k[0] in keys
            ]
            print(keys, ("before", "after")[i], np.mean(rows, axis=0).round(4))


if __name__ == "__main__":
    run()
