"""Rebuild the snow weights and the measured road profile into a scratch directory."""

import argparse
import os
from contextlib import chdir
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen

import numpy as np
import rasterio

from core30 import HERE, R, read, region, save, sha
from cover30 import encode
from cross30 import profile
from source30 import env, sentinel


def original(meta, cache, allow, include_check=False):
    for row in meta["photos"]:
        i = row["idx"]
        if i not in (173, 174) and not (include_check and i == 175):
            continue
        name = f"{i}.jpg"
        choices = [
            cache / name,
            cache / "refs/video/clips/phone" / name,
            cache / "shore28/photos" / name,
            cache / "north19/south21/confirm/photo" / name,
        ]
        f = next((p for p in choices if p.is_file()), None)
        if f:
            data = f.read_bytes()
        elif allow:
            req = Request(
                row["url"],
                headers={
                    "User-Agent": "KirkjufellLandscape/1.0 (local geographic reconstruction)"
                },
            )
            with urlopen(req, timeout=60) as source:
                data = source.read(12000000)
        else:
            raise FileNotFoundError(choices)
        if sha(data) != row["sha256"]:
            raise ValueError("Photo bytes changed: " + name)
        Path(name).write_bytes(data)


def snow(meta, source, allow):
    dest = Path("source")
    dest.mkdir()
    for q in meta["satellite"]:
        k = q["key"]
        name = k + ".npz"
        p = dest / name
        if (source / name).is_file():
            p.symlink_to(source / name)
        elif allow:
            sentinel(k)
        else:
            raise FileNotFoundError(source / name)
        with np.load(p, allow_pickle=False) as tile:
            for key in ["rgb", "scl"]:
                if sha(tile[key].tobytes()) != q["sha256"][key]:
                    raise ValueError("Satellite raster changed: " + k)


def terrain(meta, paths, allow):
    for row in meta["dem"]:
        p = Path(row["file"])
        if (paths / p).is_file():
            p.symlink_to(paths / p)
        elif allow:
            with env():
                region(p, row["url"], row["bounds"])
        else:
            raise FileNotFoundError(paths / p)
        with rasterio.open(p) as src:
            if sha(src.read().tobytes()) != row["raster_sha256"]:
                raise ValueError("DEM raster changed: " + str(p))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("--cache", type=Path, default=Path("."))
    parser.add_argument("--source", type=Path, default=Path("source"))
    parser.add_argument("--dem", type=Path, default=Path("geo"))
    parser.add_argument("--download", action="store_true")
    parser.add_argument(
        "--verify-runtime", type=Path, nargs="?", const=R / "web/iceland"
    )
    args = parser.parse_args()
    meta = read(HERE / "sources.json")
    out, cache, source, dem = [
        x.resolve() for x in (args.out, args.cache, args.source, args.dem)
    ]
    if out == R or R in out.parents:
        raise ValueError("Use a scratch directory outside the project")
    live = args.verify_runtime.resolve() if args.verify_runtime else None
    out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out, prefix="calibration-") as folder, chdir(folder):
        os.environ["DEPTH_SO"] = str(Path(folder) / "depth.so")
        original(meta, cache, args.download)
        snow(meta, source, args.download)
        terrain(meta, dem, args.download)
        encode(out)
        e, h = profile()
        road = list(map(float, np.round(h, 3)))
        save(
            out / "profile.json",
            {"start": int(e[0]), "step": int(e[1] - e[0]), "height": road},
        )
        data = (out / "western-snow.json").read_bytes()
        print("Snow sha256", sha(data))
        if live:
            if (
                sha(data) != meta["runtime_sha256"]
                or data != (live / "western-snow.json").read_bytes()
            ):
                raise ValueError("Snow weights differ")
            body = (
                (live / "fellsendi-road.js")
                .read_text()
                .split("const profile=[", 1)[1]
                .split("]", 1)[0]
            )
            if [float(x) for x in body.split(",")] != road:
                raise ValueError("Profile differs")
            print("Verified both runtime assets")


if __name__ == "__main__":
    main()
