"""Bake only visibility. The sky and material response remain live in game."""

import base64
import json
import subprocess
import sys
import zlib
from pathlib import Path

import numpy as np
from geo import ROOT
from scipy.ndimage import distance_transform_edt, gaussian_filter

W = Path("work/town")
src = Path(__file__).resolve().parent
web = ROOT / "web/iceland"


def pack(array):
    return base64.b64encode(zlib.compress(array.astype(np.uint8).tobytes(), 9)).decode()


def bake():
    subprocess.run(["node", src / "overlook-mesh.cjs"], check=True)
    subprocess.run(
        [
            "clang++",
            "-O3",
            "-std=c++17",
            src / "overlook-light.cpp",
            "-o",
            W / "lookout",
        ],
        check=True,
    )
    sun = json.loads((web / "sun.json").read_text())
    subprocess.run([W / "lookout", *map(str, sun["day"] + sun["dusk"])], check=True)


def publish():
    top = np.fromfile(W / "deck.rgba", dtype=np.uint8).reshape(1024, 1536, 4)
    ground = np.fromfile(W / "soil.rgba", dtype=np.uint8).reshape(144, 192, 4)
    r = top[:, :, 3] > 0
    print("walkable top", round(float(np.sum(r)) / 1024.0, 2), "m2")
    print(
        "occlusion q50/85/98", np.percentile(top[r, :3], [50, 85, 98], axis=0).round(1)
    )
    print("ground occluded", np.count_nonzero(ground[:, :, 2] > 59))
    assert 177000 < np.sum(r) < 490000
    # Extending the nearest valid sample prevents albedo fringes at edges.
    distance, near = distance_transform_edt(~r, return_indices=True)
    t = top[tuple(near)].copy()
    for i, sigma in enumerate([0.51, 0.51, 0.84]):
        ch = gaussian_filter(t[:, :, i].astype("f"), sigma)
        t[:, :, i] = np.minimum(255, 6 * np.rint(ch / 6))
    t[distance > 5] = 0
    # Bury contact shadows at actual support points, not on the entire hill.
    for i, amount in enumerate([0.78, 0.61, 0.94]):
        gray = gaussian_filter(ground[:, :, i].astype("f"), 0.51)
        ground[:, :, i] = np.rint(gray * amount).clip(0, 255)
    out = {"nx": 1536, "ny": 1024, "cover": pack(t), "soil": pack(ground[:, :, :3])}
    geometry = json.loads((web / "alcove.json").read_text())
    wall = np.fromfile(W / "alcove.rgba", dtype=np.uint8).reshape(
        geometry["ny"], geometry["nx"], 4
    )
    response = gaussian_filter(wall[:, :, :3].astype("f"), (0.59, 0.57, 0))
    out["alcove"] = pack(np.clip(np.rint(response / 5) * 5, 0, 255))
    roots = (W / "fill.i16").read_bytes()
    count = len(roots) // 14
    field = np.fromfile(W / "scatter.rgba", dtype=np.uint8).reshape(count,4)
    out["seeds"] = base64.b64encode(zlib.compress(roots,9)).decode()
    out["scatter"] = pack(np.clip(np.rint(field[:,:3].astype('f')/7)*7,0,255))
    decoded = zlib.decompress(base64.b64decode(out["cover"]))
    assert np.array_equal(np.frombuffer(decoded, dtype=np.uint8), t.ravel())
    path = web / "overlook-shade.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print("deck light bytes", path.stat().st_size)


if __name__ == "__main__":
    if "pack-only" not in sys.argv:
        bake()
    publish()
