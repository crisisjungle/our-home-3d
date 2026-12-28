"""Rebuild the measured eastern slope outside the source tree. No network access."""

import argparse
import hashlib
import json
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
manifest = json.loads((HERE / "sources.json").read_text())
sys.dont_write_bytecode = True


def check_files(cache):
    import cv2
    import rasterio

    def checksum(path, record):
        if "sha256" in record:
            with path.open("rb") as f:
                test = hashlib.file_digest(f, "sha256").hexdigest()
            expect = record["sha256"]
        elif "gray_sha256" in record:
            data = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
            if data is None:
                raise FileNotFoundError(path)
            test = hashlib.sha256(data.tobytes()).hexdigest()
            expect = record["gray_sha256"]
        else:
            with rasterio.open(path) as f:
                if (
                    f.crs.to_epsg() != 3413
                    or list(f.transform)[:6] != record["transform"]
                    or [f.width, f.height] != record["size"]
                ):
                    raise ValueError(path)
                test = hashlib.sha256(f.read(1).tobytes()).hexdigest()
            expect = record["array_sha256"]
        if test != expect:
            raise ValueError(f"Source mismatch at {path}: {test}")

    records = [*manifest["aerial"]["plates"].values(), *manifest["shore"].values()]
    for s in manifest["satellite"]["strips"].values():
        records.extend(
            {**v, "transform": s["transform"], "size": s["window"][2:]}
            for v in s["sources"].values()
        )
    for r in records:
        checksum(cache / r["file"], r)
    print("Verified", len(records), "local inputs", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    parser.add_argument(
        "--cache", required=True, type=Path, help="kirk-real cache containing refs/"
    )
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument(
        "--profiles",
        action="store_true",
        help="Also test seven oblique stereo profiles",
    )
    parser.add_argument(
        "--verify-runtime",
        action="store_true",
        help="Check the packed assets installed under web/iceland/",
    )
    parser.add_argument("--inputs-only", action="store_true")
    args = parser.parse_args()
    repo, cache, out = (
        x.expanduser().resolve() for x in (args.repo, args.cache, args.out)
    )
    B = repo / "scripts/iceland/reconstruction"
    A = cache / "refs/north17"
    if not (B / "geo.py").is_file():
        parser.error("Missing scripts/iceland/reconstruction in --repo")
    if out.is_relative_to(repo) or out.is_relative_to(cache / "refs"):
        parser.error("--out must be outside the checkout and source collection")
    for k in ["OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS"]:
        os.environ[k] = "2"
    check_files(cache)
    if args.inputs_only:
        return
    out.mkdir(exist_ok=True, parents=True)
    sys.path[:0] = [
        str(d) for d in [HERE, B, B / "north17", B / "north19", B / "lower26"]
    ]
    from verify import validate_assets, validate_measurements

    with TemporaryDirectory(dir=out, prefix="scratch-") as sandbox:
        scratch = Path(sandbox)
        os.environ.update(
            B=str(B),
            K=str(cache),
            A=str(A),
            I=str(cache.parent / "iceland"),
            N19_CACHE=str(A),
            EAST_CACHE=str(cache),
            EAST_NATIVE="1",
            EAST_FETCH="0",
            N17_CACHE=str(A),
            N17_RECON=str(B),
            N17_OUT=str(scratch),
            N17_DOWNLOAD="0",
            DEPTH_SO=str(scratch / "depth.so"),
        )
        prev = Path.cwd()
        try:
            os.chdir(scratch)
            import cover
            import elevation

            elevation.reconstruct()
            cover.reconstruct(profiles=args.profiles)
        finally:
            os.chdir(prev)
        for p in scratch.glob("*.json"):
            p.replace(out / p.name)
    validate_measurements(out)
    validate_assets(out)
    if args.verify_runtime:
        validate_assets(repo / "web/iceland", installed=True)
    print("Validated", out)


if __name__ == "__main__":
    main()
