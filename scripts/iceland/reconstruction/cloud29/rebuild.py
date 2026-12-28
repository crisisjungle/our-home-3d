"""Reconstruct a moving cumulus volume from five ground photographs."""

import argparse
import hashlib
import os
import tempfile
import urllib.request
from contextlib import chdir
from pathlib import Path

from angles29 import extract
from sight29 import HERE, ROOT, prepare, read
from volume29 import Work


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def originals(meta, cache, download, verify, refit):
    keys = []
    for row in meta["photos"]:
        i = row["idx"]
        if i == 177:
            continue
        use = row["role"] == "sky mask" or verify
        if not use and not (refit and i == 170):
            continue
        name = f"{i}.jpg"
        places = [
            cache / name,
            cache / "refs/video/clips/phone" / name,
            cache / "shore28/photos" / name,
            cache / "north19/south21/confirm/photo" / name,
        ]
        path = next((p for p in places if p.is_file()), None)
        if path:
            raw = path.read_bytes()
        elif download:
            req = urllib.request.Request(
                row["url"],
                headers={
                    "User-Agent": "KirkjufellLandscape/1.0 (local geographic reconstruction study)"
                },
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read(13000000)
        else:
            raise FileNotFoundError(places)
        if sha(raw) != row["sha256"]:
            raise ValueError("Unexpected original " + name)
        Path(name).write_bytes(raw)
        if use:
            keys.append(i)
    return keys


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out", type=Path, help="Temporary directory for cumulus.json")
    p.add_argument("--cache", type=Path, default=Path(os.getenv("K", ".")))
    p.add_argument(
        "--download",
        action="store_true",
        help="Download missing originals from Wikimedia Commons",
    )
    p.add_argument(
        "--refit",
        action="store_true",
        help="Recheck the two additional camera orientations, also needs photo 170",
    )
    p.add_argument(
        "--holdout",
        action="store_true",
        help="Check silhouette errors on seven extra photographs",
    )
    p.add_argument(
        "--verify-runtime",
        nargs="?",
        const=ROOT / "web/iceland/cumulus.json",
        type=Path,
        help="Compare with the asset from the current build or a named file",
    )
    args = p.parse_args()
    dest = args.out.resolve()
    cache = args.cache.resolve()
    if dest == ROOT or ROOT in dest.parents:
        raise ValueError("Use a scratch output directory outside the project")
    dest.mkdir(parents=True, exist_ok=True)
    meta = read(HERE / "sources.json")
    with tempfile.TemporaryDirectory(dir=dest) as tmp, chdir(tmp):
        keys = originals(meta, cache, args.download, args.holdout, args.refit)
        if args.refit:
            prepare()
        extract(keys)
        Work().encode(dest)
    asset = (dest / "cumulus.json").read_bytes()
    print("asset", len(asset), "sha256", sha(asset))
    if args.verify_runtime:
        ref = args.verify_runtime.read_bytes()
        if asset != ref:
            raise ValueError("Asset mismatch. Expected " + sha(ref))
        print("Byte-identical to", args.verify_runtime)


if __name__ == "__main__":
    main()
