"""Rebuild the east landing without replacing unrelated cached geometry.

Use the source layers and contact map of the original bank atlas. The
higher resolution lower-fall exposure was added for a different mesh.
Run with the Iceland cache as the working directory. Both comparison
files are written below work/trail34 unless a separate output is supplied.
"""

import argparse
import base64
import hashlib
import json
import zlib
from pathlib import Path

import numpy as np
from banks import COVE, WEB
from orthomosaic import BASE, NORTH, PITCH, WEST, build
from PIL import Image
from riparian import ambient

SOURCE = "b7f258fd452b6967fb9233b9ec37bc016ba2a381cc5491d50a49243a180a0b86"
ANCHORS = "df5376dab320ca7ee3171cee8438498a7cf9409c271f3e4903127a57c915cf03"
BEFORE = "3257985671dcbce66392cff92e3cedfa299092aeb3bd271642172b892ff9ad21"
AFTER = "62ab750ca48b68e6f8820faf6180aa6c81e3c8b0857bc2583f07e98e3c24a876"
LAYERS = [
    "coast",
    "valley",
    "falls-probe",
    "lower-probe",
    "falls-check",
    "lower-detail",
    "cove",
    "east-verge",
]


def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def shadow():
    # Before the subsequent cove alignment. Preserve only this legacy
    # footprint in the atlas, leaving current rock and collision data intact.
    filename = WEB / "shore.json"
    assert sha(filename) == ANCHORS
    stored = json.loads(filename.read_text())
    points = np.frombuffer(
        zlib.decompress(base64.b64decode(stored["points"])), "<i2"
    ).reshape(-1, 7)
    first = [18.04, 12.58, 12.33, 0.474, 0.892, 0.442, -0.404, 0.23]
    plan = dict(COVE, island=[first, *COVE["island"][1:]])
    return ambient(3584, 4096, WEST, NORTH, PITCH, points=points, stone_plan=plan)


def report(a, b):
    assert a.shape == b.shape == (4096, 4096, 4)
    assert np.array_equal(a[:, :, 3], b[:, :, 3])
    diff = np.max(abs(a[:, :, :3].astype("i2") - b[:, :, :3]), axis=2)
    E = WEST + (np.arange(4096) + 0.5) * PITCH
    N = NORTH - (np.arange(4096) + 0.5) * PITCH
    zone = (E >= 85) & (E <= 97) & ((N[:, None] >= -1) & (N[:, None] <= 10))
    result = {"changed": int((diff > 0).sum()), "alpha_changes": 0}
    iy, ix = np.nonzero(diff)
    result["bounds_en"] = [
        round(float(t), 4) for t in [E[ix.min()], E[ix.max()], N[iy.max()], N[iy.min()]]
    ]
    for key, d in [("inside", diff[zone]), ("outside", diff[~zone])]:
        result[key] = dict(
            pixels=int(d.size),
            mean_abs_max=round(float(d.mean()), 6),
            peak=int(d.max()),
            above_12=int((d > 12).sum()),
        )
    for label, x, y in [("north", 95.11, 6.20), ("south", 94.6, 4.81)]:
        rr = (E - x) ** 2 + (N[:, None] - y) ** 2 < 0.32**2
        result[label] = [
            round(float((v[rr, :3] @ [0.31, 0.53, 0.16]).mean()), 3) for v in [a, b]
        ]
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("out", nargs="?", type=Path, default=Path("work/trail34/bake"))
    p.add_argument(
        "--verify",
        action="store_true",
        help="require the original encoder and exact output digests",
    )
    args = p.parse_args()
    folder = args.out.resolve()
    if folder.is_relative_to(WEB.parent.parent):
        raise ValueError("run in the external Iceland cache")
    folder.mkdir(exist_ok=True, parents=True)
    assert sha(BASE) == SOURCE
    active = sha(WEB / "bank.webp")
    prior, target = folder / "previous.webp", folder / "bank.webp"
    weights = shadow()
    raw = []
    for path, new in [(prior, False), (target, True)]:
        raw.append(build(layers=LAYERS, occlusion=weights, output=path, clear_east=new))
    checks = dict(previous=sha(prior), current=sha(target), raw=report(*raw))
    del raw
    checks["decoded"] = report(
        *[np.asarray(Image.open(name).convert("RGBA")) for name in [prior, target]]
    )
    print(json.dumps(checks, indent=1))
    (folder / "changes.json").write_text(json.dumps(checks, indent=1) + "\n")
    assert sha(WEB / "bank.webp") == active and sha(WEB / "shore.json") == ANCHORS
    # The low-frequency terrain filter spreads a small halo outside the correction box.
    assert checks["raw"]["outside"]["peak"] <= 8
    assert checks["raw"]["outside"]["mean_abs_max"] < 0.001
    assert checks["decoded"]["outside"]["mean_abs_max"] < 0.8
    assert checks["decoded"]["outside"]["peak"] <= 20
    if args.verify:
        assert checks["previous"] == BEFORE and checks["current"] == AFTER


if __name__ == "__main__":
    main()
