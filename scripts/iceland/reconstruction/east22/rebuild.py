"""Regenerate the eastern chart and terrain trim. Keep all generated assets in --out."""

import argparse
import json
import os
import shutil
import subprocess
import sys
from contextlib import redirect_stdout
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent


def parse():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--cache", type=Path, help="base of the image survey, with refs/ and work/"
    )
    p.add_argument("--out", type=Path, required=True)
    p.add_argument(
        "--root",
        type=Path,
        default=Path.cwd(),
        help="project directory containing web/iceland",
    )
    p.add_argument(
        "--native",
        action="store_true",
        help="rebuild rectilinear inputs from original CC0 files",
    )
    p.add_argument(
        "--download",
        action="store_true",
        help="download missing CC0 or CC BY controls to --out/downloads",
    )
    p.add_argument(
        "--pgc", type=Path, help="optional consensus.tif to audit anchor coordinates"
    )
    p.add_argument(
        "--geometry-only", action="store_true", help="skip the CC0 image bake"
    )
    p.add_argument(
        "--stereo", action="store_true", help="replay the ten-pair stereo diagnosis"
    )
    p.add_argument(
        "--verify-runtime",
        action="store_true",
        help="compare the resulting fields with installed assets",
    )
    m = p.add_mutually_exclusive_group()
    m.add_argument(
        "--survey",
        nargs=2,
        type=Path,
        metavar=("BASE_HTML", "NEW_HTML"),
        help="render both actual browser builds",
    )
    m.add_argument(
        "--replay", type=Path, help="existing base, trial and nogs frame folders"
    )
    p.add_argument(
        "--motion",
        action="store_true",
        help="with --survey, render both 540-frame flights",
    )
    a = p.parse_args()
    if a.motion and not a.survey:
        p.error("--motion needs --survey")
    for k in ("cache", "out", "root", "pgc", "replay"):
        if getattr(a, k):
            setattr(a, k, getattr(a, k).resolve())
    if a.survey:
        a.survey = [p.resolve() for p in a.survey]
    return a


def audit_controls(anchors, pgc):
    import rasterio

    from chart import manifest

    assert sha256(pgc.read_bytes()).hexdigest() == manifest["pgc"]
    e, n = np.meshgrid(np.arange(262, 325, 2), np.arange(1242, 1179, -2))
    pts = np.c_[e.ravel(), n.ravel()]
    with rasterio.open(pgc) as dataset:
        z = np.array(list(dataset.sample(pts)))
    rows = np.c_[pts, z[:, 1], z[:, 3]][z[:, 1] > 0]
    assert np.array_equal(np.round(rows, 5), np.array(anchors))
    print("PGC support centres", len(rows))


def browser(a):
    from validate import validate

    survey = a.root / "scripts/iceland/survey.cjs"
    env = os.environ | {
        "R": str(a.root),
        "EXTRA": str(HERE / "views.json"),
        "WIDTH": "1280",
        "NODE_PATH": str(a.root / "node_modules"),
    }

    def run(*args, **extra):
        subprocess.run(args, env=env | extra, check=True)

    for f in ("instrument.js", "tracks.json"):
        shutil.copyfile(HERE / f, f)
    run(sys.executable, HERE / "budget.py")
    names = ",".join(json.loads((HERE / "views.json").read_bytes()))
    for tag, html in zip(("original", "candidate"), a.survey):
        run(
            "node",
            "budget.cjs",
            html,
            "budget-" + tag,
            "still",
            "ridgeArc2,eastPass3,shelfLift2,south82,south99,bay168",
            WIDTH="960",
            SPLAT="1",
        )
        run(
            "node",
            survey,
            html,
            "base" if tag == "original" else "trial",
            "still",
            names,
            SPLAT="1",
        )
    run(
        "node",
        survey,
        a.survey[0],
        "nogs",
        "still",
        ",".join(json.loads((HERE / "cam.json").read_bytes())),
        SPLAT="0",
    )
    validate()
    if not a.motion:
        return
    for tag, html in zip(("before", "after"), a.survey):
        run(
            "node",
            survey,
            html,
            tag,
            "motion",
            "ridgeArc,eastPass,shelfLift",
            EXTRA=str(HERE / "tracks.json"),
            WIDTH="1120",
            SECONDS_PER="6",
            SPLAT="1",
        )
    assert (
        Path("before/survey.json").read_bytes()
        == Path("after/survey.json").read_bytes()
    )
    run(
        "ffmpeg",
        "-nostdin",
        "-y",
        "-v",
        "error",
        "-i",
        "before/survey.mp4",
        "-i",
        "after/survey.mp4",
        "-filter_complex",
        "[0:v][1:v]hstack=inputs=2[v]",
        "-map",
        "[v]",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        "east-pair.mp4",
    )


def diagnose(a):
    from compare import compare, report
    from outline import collect, trial
    from source import original

    from chart import names, settings

    Path("photo").mkdir(exist_ok=True)
    for k in names:
        if a.replay:
            for tag in ("base", "trial", "nogs"):
                Path(tag).mkdir(exist_ok=True)
                f = Path(tag, k + ".jpg")
                src = a.replay / f
                if f.resolve() != src.resolve():
                    shutil.copyfile(src, f)
        u, v, w, h = settings[k]["region"]
        mat = np.array(
            [
                [1600.0 / w, 0, -1600.0 * u / w],
                [0, 900.0 / h, -900.0 * v / h],
                [0, 0, 1.0],
            ]
        )
        shot = cv2.warpPerspective(
            original(k)[:, :, ::-1], mat, (1600, 900), flags=cv2.INTER_CUBIC
        )
        assert cv2.imwrite("photo/" + k + ".jpg", shot, [cv2.IMWRITE_JPEG_QUALITY, 96])
    roots = ["photo", "base", "nogs", "trial"]
    result = {k: compare(k, roots) for k in names}
    assert all(
        v["count"]["rock"] > 250 and v["count"]["turf"] > 230 for v in result.values()
    )
    Path("photometry.json").write_text(json.dumps(result, indent=1))
    report(result, roots)
    projections = {k: v for k in names if (v := collect(k)) is not None}
    np.savez_compressed("sil.npz", **projections)
    trial()


def main():
    a = parse()
    if not (a.root / "web/iceland").is_dir():
        raise ValueError("Set --root to the home project")
    sys.path.insert(1, str(a.root / "scripts/iceland/reconstruction"))
    a.out.mkdir(parents=True, exist_ok=True)
    os.chdir(a.out)
    os.environ.setdefault("DEPTH_SO", str(a.out / "depth.so"))
    os.environ["EAST_CACHE"] = str(a.cache or a.out)
    os.environ["EAST_NATIVE"] = "1" if a.native else "0"
    os.environ["EAST_FETCH"] = "1" if a.download else "0"
    from outline import bounds

    from chart import layers, manifest, read, web
    from ledge import process

    archive = HERE / "ledge-data.json"
    assert sha256(archive.read_bytes()).hexdigest() == manifest["archive_sha256"]
    observations = read(archive)
    if a.pgc:
        audit_controls(observations["anchors"], a.pgc)
    process(observations)
    terrain = Path("east-turn.json")
    assert sha256(terrain.read_bytes()).hexdigest() == manifest["relief_sha256"]
    if a.verify_runtime:
        assert read(terrain) == layers["east-turn"]
    with Path("projection.txt").open("w") as log, redirect_stdout(log):
        bounds()
    if not a.geometry_only:
        from bedding import fuse

        rgba = fuse()
        assert sha256(rgba.tobytes()).hexdigest() == manifest["chart_rgba_sha256"]
        name = "eastern-bench.webp"
        Image.fromarray(rgba).save(name, lossless=True, method=5, exact=True)
        assert np.array_equal(np.asarray(Image.open(name)), rgba)
        if a.verify_runtime:
            assert np.array_equal(np.asarray(Image.open(web / name)), rgba)
        print(
            "RGBA checked. Encoded WebP sha256",
            sha256(Path(name).read_bytes()).hexdigest(),
        )
    if a.stereo:
        from east_stereo import collect, report

        with Path("stereo-report.txt").open("w") as log, redirect_stdout(log):
            collect()
            report()
    if a.survey:
        browser(a)
    if a.survey or a.replay:
        diagnose(a)


if __name__ == "__main__":
    main()
