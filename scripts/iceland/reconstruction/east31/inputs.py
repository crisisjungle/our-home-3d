"""Fetch missing original files or published raster windows into the external cache."""

import argparse
import os
import sys
from pathlib import Path

from rebuild import check_files, manifest


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", type=Path, default=Path.cwd())
    p.add_argument("--cache", type=Path, required=True)
    p.add_argument(
        "--download",
        action="store_true",
        help="Fetch missing public inputs, never overwrite pre-existing sources",
    )
    args = p.parse_args()
    root = args.repo.resolve()
    cache = args.cache.resolve()
    if not args.download:
        check_files(cache)
        return
    if cache.is_relative_to(root):
        p.error("Keep source files outside the checkout")
    recon = root / "scripts/iceland/reconstruction"
    north = cache / "refs/north17"
    if not (recon / "north17/common.py").is_file():
        p.error("Invalid repository path")
    north.mkdir(parents=True, exist_ok=True)
    os.environ.update(
        N17_CACHE=str(north), N17_OUT=str(north), N17_DOWNLOAD="1", N17_RECON=str(recon)
    )
    sys.path[:0] = [str(recon / "north17"), str(recon)]
    from common import procure
    from heights import source
    from images import build

    for name, plate in manifest["aerial"]["plates"].items():
        if "gray_sha256" in plate:
            build(name)
        else:
            procure(
                plate["url"], cache / plate["file"], plate["sha256"], plate["bytes"]
            )
    for key, row in manifest["satellite"]["strips"].items():
        for field in row["sources"]:
            source(int(key), field)
    for photo in manifest["shore"].values():
        procure(photo["url"], cache / photo["file"], photo["sha256"], photo["bytes"])
    check_files(cache)


if __name__ == "__main__":
    main()
