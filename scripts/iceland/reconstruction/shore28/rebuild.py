"""Rebuild the western foreshore from the two native photographs."""

import argparse
import hashlib
import os
import sys
import tempfile
import urllib.request
from contextlib import chdir
from pathlib import Path

import numpy as np
import rasterio

from line28 import main as measure
from profile28 import pack, run
from stereo28 import match, realign, solution
from world28 import HERE, B, R, read


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def sources(meta, cache, dem, download):
    for item in meta["photos"]:
        i = item["idx"]
        if i not in (170, 172):
            continue
        name = f"{i}.jpg"
        paths = [cache / "refs/video/clips/phone" / name, cache / name]
        found = next((p for p in paths if p.is_file()), None)
        if found:
            data = found.read_bytes()
        elif download:
            req = urllib.request.Request(
                item["url"],
                headers={
                    "User-Agent": "KirkjufellLandscape/1.0 (local geographic reconstruction study)"
                },
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read(12000000)
        else:
            raise FileNotFoundError(paths)
        if digest(data) != item["sha256"]:
            raise ValueError("Unexpected original " + name)
        Path(name).write_bytes(data)
    target = Path("arctic2.tif")
    if dem.is_file():
        target.symlink_to(dem)
    elif download:
        import certifi

        sys.path.insert(0, str(B.parent))
        from fetch import region

        with rasterio.Env(
            GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
            CURL_CA_BUNDLE=certifi.where(),
            GDAL_HTTP_TIMEOUT="35",
            GDAL_HTTP_MAX_RETRY="2",
        ):
            region(target, meta["dem"]["url"], meta["dem"]["bounds"])
    else:
        raise FileNotFoundError(dem)
    with rasterio.open(target) as f:
        if digest(f.read().tobytes()) != meta["dem"]["raster_sha256"]:
            raise ValueError("DEM sample mismatch")


def make(folder, refit):
    fit = read(HERE / "fit.json")
    P, Q, w = [np.asarray(fit[k]) for k in ("P", "Q", "w")]
    t = fit["transform"]

    def change(M):
        return (M - np.asarray(t["c0"])) @ np.asarray(t["J"]).T * t[
            "alpha"
        ] + np.asarray(t["c"])

    if refit:
        p, q, k, *_ = solution(inspect=True)
        a, b, align = realign(p, q, k)
        print(
            "Maximum calibration coefficient changes",
            *(np.max(abs(v - u)) for u, v in zip((P, Q, w), (p, q, k))),
        )
        test = np.array([[1248, -425, 1.0], [1274, -430, 3.0]])
        print("Datum check (metres)", np.max(abs(align(test) - change(test))))
    pts, rgb, left, right = match(P, Q, w, save=False)
    np.savez(
        "block.npz",
        M=change(pts.astype("f")).astype("f"),
        C=rgb,
        l=left.astype("f"),
        r=right.astype("f"),
    )
    run(folder)
    pack(folder)
    measure(folder)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--cache", type=Path, default=os.environ.get("K", "/tmp/ai-runs/home/kirk-real")
    )
    p.add_argument(
        "--dem",
        type=Path,
        default=Path(os.environ.get("I", "/tmp/ai-runs/home/iceland"))
        / "geo/arctic2.tif",
    )
    p.add_argument("--download", action="store_true")
    p.add_argument(
        "--refit",
        action="store_true",
        help="Check the sparse camera fit before using the frozen calibration.",
    )
    p.add_argument("--verify-runtime", action="store_true")
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    out = a.out.resolve()
    out.mkdir(exist_ok=True, parents=True)
    meta = read(HERE / "sources.json")
    cache, dem = a.cache.resolve(), a.dem.resolve()
    with tempfile.TemporaryDirectory(prefix="shore28-", dir=out) as work:
        with chdir(work):
            sources(meta, cache, dem, a.download)
            make(out, a.refit)
    asset = (out / "foreshore.json").read_bytes()
    print(
        "SHA-256",
        digest(asset),
        "archived bytes match",
        digest(asset) == meta["output_sha256"],
    )
    if a.verify_runtime and asset != (R / "web/iceland/foreshore.json").read_bytes():
        raise ValueError("Runtime asset differs")


if __name__ == "__main__":
    main()
