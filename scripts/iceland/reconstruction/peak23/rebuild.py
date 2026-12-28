"""Build a registered local-contrast chart and optionally audit camera flights."""

import os
import sys
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent


def parse():
    p = ArgumentParser(description=__doc__)
    p.add_argument(
        "--root",
        type=Path,
        default=Path.cwd(),
        help="home project containing web/iceland",
    )
    p.add_argument(
        "--out", type=Path, required=True, help="temporary output outside the project"
    )
    p.add_argument("--cache", type=Path, help="survey root containing refs/ and work/")
    p.add_argument(
        "--native",
        action="store_true",
        help="use native CC0 inputs and rerun lens undistortion",
    )
    p.add_argument(
        "--download",
        action="store_true",
        help="allow three missing, checksum-pinned CC0 photographs",
    )
    p.add_argument(
        "--verify-runtime",
        action="store_true",
        help="compare all reconstructed pixels to installed WebP",
    )
    p.add_argument(
        "--no-bake", action="store_true", help="skip WebP when replaying surveys"
    )
    p.add_argument(
        "--optical", action="store_true", help="replay the 66-frame camera alignment"
    )
    p.add_argument(
        "--pgc", type=Path, help="check supported cells from the north17 consensus.tif"
    )
    g = p.add_mutually_exclusive_group()
    g.add_argument(
        "--survey",
        nargs=2,
        type=Path,
        metavar=("OLD_HTML", "NEW_HTML"),
        help="capture both browser scenes",
    )
    g.add_argument(
        "--replay", type=Path, help="parent of existing scene capture folders"
    )
    p.add_argument(
        "--motion",
        action="store_true",
        help="with --survey, record 28-second paired flight",
    )
    p.add_argument(
        "--measure",
        action="store_true",
        help="measure registered images using all reference files",
    )
    a = p.parse_args()
    if a.motion and not a.survey:
        p.error("--motion needs --survey")
    if a.no_bake and a.verify_runtime:
        p.error("--verify-runtime requires a bake")
    if a.measure and not (a.survey or a.replay):
        p.error("--measure requires --survey or --replay")
    if (a.measure or a.optical) and not a.cache:
        p.error("--measure/--optical require the local survey --cache")
    for k in ("out", "root", "cache", "replay", "pgc"):
        if getattr(a, k):
            setattr(a, k, getattr(a, k).resolve())
    if a.survey:
        a.survey = [p.resolve() for p in a.survey]
    return a


def compare_heights(path):
    # Soil, rock ledges and overhangs may differ between a DSM and a matched silhouette.
    import json

    import rasterio
    from chart import G, manifest

    assert sha256(path.read_bytes()).hexdigest() == manifest["pgc_sha256"]
    rows = {}
    with rasterio.open(path) as d:
        for west, east, south, north in [
            (196, 230, 1410, 1490),
            (208, 226, 1446, 1472),
            (214, 224, 1452, 1468),
        ]:
            pts = np.stack(
                np.meshgrid(np.arange(west, east, 2), np.arange(south, north, 2)),
                axis=-1,
            ).reshape(-1, 2)
            obs = np.array(list(d.sample(pts)))
            height = G.height(*pts.T)
            delta = obs[:, 0] - obs[:, 4] - height
            supported = obs[:, 1] > 0
            assert np.max(np.abs(delta[supported] - obs[supported, 3])) < 0.005
            bins = {}
            for lo in (430, 440, 450, 460):
                inside = (height >= lo) & (height < lo + 10)
                good = inside & supported
                if not np.any(good):
                    continue
                bins[lo] = {
                    "points": int(inside.sum()),
                    "supported": int(good.sum()),
                    "delta_m": np.round(
                        np.percentile(delta[good], [10, 50, 90]), 3
                    ).tolist(),
                    "median_epochs": float(np.median(obs[good, 1])),
                }
            rows[west] = {"half_open_bounds": [west, east, south, north], "bins": bins}
            print("PGC window", west, bins.get(440))
    Path("pgc.json").write_text(
        json.dumps(rows, indent=1, separators=(",", ":")) + "\n"
    )


def main():
    a = parse()
    repo = a.root / "scripts/iceland/reconstruction"
    if not (repo / "east22/source.py").is_file():
        raise ValueError("Set --root to the home project with east22 installed.")
    sys.path.insert(1, str(repo))
    a.out.mkdir(parents=True, exist_ok=True)
    os.chdir(a.out)
    os.environ.setdefault("DEPTH_SO", str(a.out / "depth.so"))
    os.environ["EAST_CACHE"] = str(a.cache or a.out)
    os.environ["EAST_NATIVE"] = "1" if a.native else "0"
    os.environ["EAST_FETCH"] = "1" if a.download else "0"
    if not a.no_bake:
        from chart import bake, manifest

        rgba = bake()
        digest = sha256(rgba.tobytes()).hexdigest()
        assert digest == manifest["rgba_sha256"], digest
        path = Path("crown-grain.webp")
        Image.fromarray(rgba).save(path, lossless=True, method=5, exact=True)
        assert np.array_equal(np.asarray(Image.open(path)), rgba)
        if a.verify_runtime:
            assert np.array_equal(
                np.asarray(Image.open(a.root / "web/iceland" / path)), rgba
            )
        print("RGBA checked", digest)
        print("WebP", path.stat().st_size, sha256(path.read_bytes()).hexdigest())
    if a.pgc:
        compare_heights(a.pgc)
    if a.optical:
        from align import replay

        replay(a.cache)
    if a.survey or a.replay:
        from check import audit

        audit(a)


if __name__ == "__main__":
    main()
