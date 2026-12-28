"""Verify WebGL sampler usage and changes to the exact terrain and vegetation grids."""

import base64
import json
import sys
import zlib
from pathlib import Path

import numpy as np


def read(p):
    return json.loads(Path(p).read_bytes())


def validate(base="budget-original", trial="budget-candidate", out="budget.json"):
    a = read(Path(base, "budget.json"))
    b = read(Path(trial, "budget.json"))
    diff = read("east-turn.json")
    obs = read(Path(__file__).with_name("ledge-data.json"))
    ag = a.pop("grids")
    bg = b.pop("grids")
    anchors = np.asarray(obs["anchors"])
    row = (2 * (1242 - anchors[:, 1])).astype(int)
    col = (2 * (anchors[:, 0] - 262)).astype(int)
    steps = np.frombuffer(
        zlib.decompress(base64.b64decode(diff["offsets"])), dtype="i1"
    ).reshape(125, 125)
    goal = steps.astype(float) * diff["unit"]
    delta = (np.asarray(bg["elevation"]) - np.asarray(ag["elevation"])).reshape(
        125, 125
    )
    layout = (np.asarray(bg["layout"]) - np.asarray(ag["layout"])).reshape(125, 125)
    assert a["summit"] == b["summit"] == 463
    for records in (a, b):
        assert (
            records["check"]["open"] == 0
            and records["check"]["maxHeight"] < 1.0e-5
            and records["check"]["maxNormal"] < 1.0e-4
        )
        assert records["check"]["maxCentre"] < 1.0e-5
        assert max(x["count"] for x in records["variants"]) <= 16
        assert min(x["min"] for x in records["clearance"].values()) > 70
    assert [k["count"] for k in b["variants"] if k["flags"] == "KIRKJUFELL_EAST"] == [
        16
    ]
    assert (
        sum(q["tiles"] for k, q in b["meshes"].items() if "KIRKJUFELL_EAST" in k) == 18
    )
    assert np.max(abs(layout)) == 0
    assert np.max(abs(delta - goal)) < 0.00002
    assert np.max(abs(delta[row, col])) == 0
    for col in ["verts", "triangles", "tiles"]:
        assert sum(q[col] for q in a["meshes"].values()) == sum(
            q[col] for q in b["meshes"].values()
        )
    report = {
        "anchor_count": len(row),
        "anchor_error": 0,
        "changed_vertices": int(np.count_nonzero(delta)),
        "min": float(delta.min()),
        "max": float(delta.max()),
        "layout_error": float(np.max(abs(layout))),
        "max_cast_error": float(np.max(abs(delta - goal))),
        "base": a,
        "trial": b,
    }
    print({k: v for k, v in report.items() if k not in ("base", "trial")})
    Path(out).write_text(json.dumps(report, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    validate(*sys.argv[1:])
