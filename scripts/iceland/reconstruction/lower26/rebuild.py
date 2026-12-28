"""Recompute Kirkjufell's low eastern rock strips in a separate output directory."""

import argparse
import json
import os
import sys
from hashlib import sha256
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument(
        "--cache", type=Path, help="Image survey folder containing refs and work"
    )
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument(
        "--native",
        action="store_true",
        help="Repeat rectification of original CC0 files",
    )
    parser.add_argument(
        "--download",
        action="store_true",
        help="Use existing checksum-pinned Wikimedia downloads for missing files",
    )
    parser.add_argument(
        "--stereo",
        action="store_true",
        help="Replay the offset diagnostics with four image pairs",
    )
    parser.add_argument(
        "--survey", nargs=2, type=Path, metavar=("BASE_HTML", "NEW_HTML")
    )
    parser.add_argument(
        "--motion",
        action="store_true",
        help="Also record both trajectories using --survey",
    )
    parser.add_argument("--verify-runtime", action="store_true")
    args = parser.parse_args()
    root = args.root.resolve()
    out = args.out.resolve()
    if root in out.parents or out == root:
        parser.error("Use a separate temporary output folder outside the project")
    if args.motion and not args.survey:
        parser.error("--motion needs --survey")
    survey = [v.resolve() for v in args.survey or []]
    B = root / "scripts/iceland/reconstruction"
    sys.path.insert(1, str(B))
    sys.dont_write_bytecode = True
    out.mkdir(parents=True, exist_ok=True)
    os.environ.update(
        B=str(B),
        R=str(root),
        EAST_CACHE=str(args.cache.resolve() if args.cache else out / "input"),
        EAST_NATIVE="1" if args.native else "0",
        EAST_FETCH="1" if args.download else "0",
        DEPTH_SO=str(out / "depth.so"),
    )
    os.chdir(out)
    from cover import chart

    chart(out)
    x = Path("lower-cover.json").read_bytes()
    expected = "b88fe920f37f66d3680dcb490649f2dbe928a97f6b5d170b5416073abd33925b"
    if sha256(x).hexdigest() != expected:
        raise ValueError("Cover bytes differ from the reference build")
    if args.verify_runtime and json.loads(x) != json.loads(
        (root / "web/iceland/lower-cover.json").read_bytes()
    ):
        raise ValueError("Installed map differs")
    if args.stereo:
        from stereo import scan

        scan(False)
        scan(True)
    if survey:
        from audit import run

        run(survey, args.motion)
    print("Verified", out / "lower-cover.json")


if __name__ == "__main__":
    main()
