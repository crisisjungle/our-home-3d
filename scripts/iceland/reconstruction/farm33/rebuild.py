"""Recompute only the A/B material packet, always outside the source tree."""

import argparse
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--root", type=Path, default=HERE.parents[3])
    parser.add_argument("--flight-a", type=Path, help="override the 34476928 file path")
    parser.add_argument(
        "--check",
        action="store_true",
        help="also compare decoded samples to the installed packet",
    )
    args = parser.parse_args()
    cache = args.cache.resolve()
    root = args.root.resolve()
    out = args.destination.resolve()
    if root == out or root in out.parents:
        raise SystemExit("Choose a scratch directory outside the source tree")
    out.mkdir(exist_ok=True, parents=True)
    records = json.loads((HERE / "sources.json").read_bytes())
    for k in "AB":
        q = records[k]
        src = cache / q["source"]
        if k == "A" and args.flight_a:
            src = args.flight_a.resolve()
        with src.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != q["sha256"]:
                raise ValueError(f"Unexpected source {src}")
        q["source"] = str(src)
    with TemporaryDirectory(dir=out, prefix="grass-") as tmp:
        env = {**os.environ, "R": str(root)}
        subprocess.run(["node", HERE / "surface.cjs", tmp], env=env, check=True)
        os.environ["DEPTH_SO"] = str(Path(tmp) / "depth.so")
        sys.path.insert(0, str(root / "scripts/iceland/reconstruction"))
        old = Path.cwd()
        try:
            os.chdir(tmp)
            os.environ["FARM_BLOCK"] = str(cache / "work/bench32")
            Path("sources.json").write_text(json.dumps(records))
            import pasture33

            dst = out / "halsabol.json"
            pasture33.compute(dst)
            print("packet", dst, hashlib.sha256(dst.read_bytes()).hexdigest())
            if args.check:
                import base64
                import zlib

                def unpack(file):
                    return zlib.decompress(
                        base64.b64decode(json.loads(file.read_bytes())["bytes"])
                    )

                if unpack(dst) != unpack(root / "web/iceland/halsabol.json"):
                    raise ValueError("Measured samples differ")
                print("409600 samples identical")
        finally:
            os.chdir(old)


if __name__ == "__main__":
    run()
