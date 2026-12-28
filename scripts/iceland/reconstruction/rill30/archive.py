"""Náttúrufræðistofnun observations of the southern trail and grass.
Read just the missing rows. Retain the affine solutions of swales.py,
which were obtained on a disjoint part of the same film, on the west.
"""

import hashlib
import json
import warnings
from pathlib import Path

import numpy as np
import rasterio as rio
from film import matrix
from geo import Ground
from PIL import Image
from strips import window

W = Path("work/rill30")
SCAN = W / "scans"
WEST = Path("pasture14/film")
KEYS = [3391, 3390, 949, 950]


def cut(k, **options):
    """Return only the original observed pixels and the local projection."""
    SCAN.mkdir(exist_ok=True, parents=True)
    out = SCAN / f"{k}.npz"
    if out.exists():
        return
    west = json.loads((WEST / f"{k}.json").read_text())
    M = np.array(west["affine"]) @ matrix(np.load(f"work/air/{k}/p.npy"))
    xyz = Ground(True).points(-123, 174, 288, 698, 3.0)
    q = xyz @ M[:, :3].T + M[:, 3]
    uv = q[:, :, :2] / q[:, :, 2:]
    x, y = np.floor(uv.min((0, 1)) - 31).astype(int)
    w, b = np.ceil(uv.max((0, 1)) + 31).astype(int)
    Image.MAX_IMAGE_PIXELS = 350000000
    src = WEST / f"source{k}.tif"
    raw = SCAN / f"source{k}.tif"
    with Image.open(src) as im:
        assert im.tag_v2[259] == 5 and im.tag_v2[278] == 1
        positions, sizes = im.tag_v2[273], im.tag_v2[279]
        assert x >= 0 and y >= 0 and b <= im.height and w <= im.width
    end = positions[b - 1] + sizes[b - 1]
    begin = positions[y]
    if options.get("dry"):
        print(k, x, y, w, b, round((end - begin) / 1e6, 2))
        return
    with src.open("rb") as f, raw.open("wb") as target:
        target.write(f.read(positions[0]))
        if begin < src.stat().st_size:
            target.seek(begin)
            f.seek(begin)
            target.write(f.read(end - begin))
    # The western shoulder survey may already have the neighbouring
    # rows of the same negative. Check the record before using them.
    current = max(begin, src.stat().st_size)
    if k == 3391:
        for name in (
            "west12/M3391-3970-4500",
            "west10/flight/M3391-4500-4800",
            "west10/flight/M3391-4800-5400",
        ):
            part = Path("refs", name)
            if not part.with_suffix(".raw").exists():
                continue
            desc = json.loads(part.with_suffix(".json").read_text())
            lo, hi = desc["bytes_half_open"]
            data = part.with_suffix(".raw").read_bytes()
            assert desc["source"] == west["url"] and len(data) == hi - lo
            assert hashlib.sha256(data).hexdigest() == desc["sha256"]
            if lo <= current < hi:
                with raw.open("r+b") as f:
                    f.seek(current)
                    f.write(data[current - lo : hi - lo])
                current = hi
    window(west["url"], raw, current, end)
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(raw) as im:
            block = im.read(1, window=rio.windows.Window(x, y, w - x, b - y))
    assert (
        block.shape == (b - y, w - x)
        and block.min() != block.max()
        and np.min(block.max(axis=1)) > 8
    )
    with raw.open("rb") as f:
        f.seek(begin)
        digest = hashlib.sha256(f.read(end - begin)).hexdigest()
    A = np.array([[1, 0, -x], [0, 1, -y], [0, 0, 1]]) @ M
    info = {
        "source": west["url"],
        "scanlines": [int(y), int(b)],
        "interval": [begin, end],
        "sha256": digest,
        "crop": list(map(int, [x, y, w, b])),
        "project": A.tolist(),
    }
    np.savez_compressed(out, image=block, M=A)
    out.with_suffix(".json").write_text(json.dumps(info, indent=1) + "\n")
    raw.unlink()
    print(k, out, block.shape, digest, flush=True)


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry", action="store_true")
    parser.add_argument("keys", type=int, nargs="*")
    args = parser.parse_args()
    for key in args.keys or KEYS:
        cut(key, dry=args.dry)
