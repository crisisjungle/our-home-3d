"""Recover the western runout and metric chart in a scratch directory."""

import argparse
import hashlib
import json
import os
import runpy
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(path):
    return Path(path).read_bytes()


def load(path):
    return json.loads(read(path))


def sha(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def hashgrid(samples):
    return hashlib.sha256(samples.astype("<f4").tobytes()).hexdigest()


def require(value, expected, name):
    if value != expected:
        raise ValueError(f"{name} changed. Found {value}, expected {expected}.")


def note(path, data):
    Path(path).write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    parser.add_argument(
        "--cache", type=Path, help="north17 source archive, containing west/65.jpg"
    )
    parser.add_argument(
        "--survey", type=Path, help="rebuilt north17 film, stereo and pgc directories"
    )
    parser.add_argument(
        "--air10",
        type=Path,
        help="directory with original3639.tif for optional matched views",
    )
    parser.add_argument(
        "--before", type=Path, help="original survey-compatible game preview"
    )
    parser.add_argument(
        "--after", type=Path, help="updated survey-compatible game preview"
    )
    parser.add_argument(
        "--out", type=Path, required=True, help="external scratch directory"
    )
    parser.add_argument(
        "steps",
        nargs="+",
        choices=[
            "check",
            "terrain",
            "train",
            "cross",
            "bake",
            "views",
            "compare",
            "motion",
            "all",
        ],
    )
    a = parser.parse_args()
    repo = a.repo.resolve()
    recon = repo / "scripts/iceland/reconstruction"
    out = a.out.resolve()
    cache = (a.cache or out / "cache").resolve()
    survey = (a.survey or cache).resolve()
    air = (a.air10 or cache.parent / "air10").resolve()
    old = a.before.resolve() if a.before else None
    new = a.after.resolve() if a.after else None
    if not (recon / "geo.py").is_file():
        parser.error("Pass the checkout root with --repo.")
    if out.is_relative_to(repo) or out in (cache, survey, air):
        parser.error("The output must be separate from the source checkout and inputs.")
    if not (recon / "north17/sources.json").is_file():
        parser.error("Install the north17 module first.")
    out.mkdir(parents=True, exist_ok=True)
    os.chdir(out)
    sys.dont_write_bytecode = True
    sys.path.insert(1, str(recon))
    os.environ.update(
        W18_CACHE=str(cache),
        W18_SURVEY=str(survey),
        W18_AIR10=str(air),
        DEPTH_SO=str(out / "work/depth.so"),
        SPLAT_SO=str(out / "work/project.so"),
        OMP_NUM_THREADS="2",
        OPENBLAS_NUM_THREADS="2",
        VECLIB_MAXIMUM_THREADS="2",
    )
    import numpy as np
    import rasterio as rio
    from PIL import Image

    from field18 import Ground, original_layers
    from grade import gully, readr

    controls = load(HERE / "control.json")
    shots = load(recon / "north17/sources.json")
    patch = load(HERE / "western-runout.json")
    require(sha(HERE / "western-runout.json"), controls["patch_sha256"], "packed patch")
    steps = ["check", "terrain", "train", "bake"] if "all" in a.steps else a.steps
    if "terrain" not in steps:
        Path("runout.json").write_bytes(read(HERE / "western-runout.json"))
    if set(steps) & {"terrain", "bake"}:
        with rio.open(survey / "pgc/consensus.tif") as f:
            require(
                hashgrid(f.read([1, 2, 3, 5])),
                controls["survey_samples_f32"],
                "consensus array",
            )
    if set(steps) & {"bake", "views", "compare"}:
        require(
            sha(cache / "west/65.jpg"),
            shots["ground_photo"]["file"]["sha256"],
            "65.jpg",
        )
    if set(steps) & {"train", "cross", "bake", "views", "compare"}:
        for n in controls["aerial_chips"]:
            path = survey / f"film/{n}-chip.tif"
            with Image.open(path) as im:
                require(
                    hashlib.sha256(np.asarray(im).tobytes()).hexdigest(),
                    shots["aerial"]["plates"][n]["original"]["crop_sha256"],
                    path,
                )
    for step in steps:
        print("Step", step, flush=True)
        if step == "check":
            layers = load(repo / "web/iceland/detail.json")
            installed = [p for p in layers if p["kind"] == patch["kind"]]
            if installed:
                require(installed, [patch], "installed western-runout")
                if layers.index(installed[0]) < layers.index(gully):
                    raise ValueError("Keep western-runout after western-gullies.")
            g = Ground(True)
            y, x = np.mgrid[1936:1247:-1, -50:109]
            z = g.height(x, y)
            require(hashgrid(z), controls["baseline_1m_f32"], "baseline grid")
            g.details([patch])
            v = g.height(x, y)
            require(hashgrid(v), controls["corrected_1m_f32"], "corrected grid")
            require(float(g.height(238, 1452)), 463.0, "summit")
            mask = readr(gully, x, y) != 0.0
            require(np.count_nonzero(mask), 1644, "measured gully cells")
            require(np.count_nonzero((v - z)[mask]), 0, "overwritten cells")
            require(np.count_nonzero(v - z), 75076, "corrected cells")
            note(
                "check.json",
                {
                    "summit_m": 463,
                    "corrected": 75076,
                    "preserved": 1644,
                    "installed": bool(installed),
                },
            )
        elif step == "terrain":
            from runout import proposal

            result, report = proposal()
            require(result, patch, "western-runout reconstruction")
            Path("runout.json").write_text(json.dumps(result, separators=(",", ":")))
            note("grade.json", report)
            Path("blend.json").write_text(
                json.dumps([*original_layers(), result], separators=(",", ":")) + "\n"
            )
        elif step in ("train", "cross"):
            from gs18 import train

            if step == "train":
                train(7655)
            else:
                for dense in (False, True):
                    for n in (7655, 7654, 7656):
                        train(n, dense)
        elif step == "bake":
            from bake18 import make

            require(
                load(repo / "web/iceland/sun.json"),
                controls["sky_vectors"],
                "light directions",
            )
            make()
            with Image.open("flank.webp") as tex:
                require(
                    list(tex.size), controls["texture_dimensions"], "chart dimensions"
                )
            digest = sha("flank.webp")
            note(
                "texture.json",
                {
                    "sha256": digest,
                    "same_as_reference": digest == controls["texture_sha256"],
                },
            )
        elif step in ("views", "compare"):
            plate = controls["aerial_holdout"]
            require(
                sha(air / plate["full_local"]), plate["sha256"], "1959 control image"
            )
            runpy.run_path(str(HERE / "views18.py"))
            require(load("views18.json"), load(HERE / "views.json"), "survey cameras")
        if step in ("compare", "motion"):
            if not old or not new:
                parser.error("Use --before and --after for WebGL comparison.")
            views = load(HERE / "views.json")
            is_motion = step == "motion"
            mode = "motion" if is_motion else "still"
            keys = (
                "westTrack"
                if is_motion
                else ",".join(k for k in views if k != "westTrack")
            )
            settings = {
                **os.environ,
                "WIDTH": "1280" if is_motion else "1600",
                "EXTRA": str(HERE / "views.json"),
                "SECONDS_PER": "8",
            }
            for path, folder in ((old, "base"), (new, "updated")):
                subprocess.run(
                    [
                        "node",
                        str(recon.parent / "survey.cjs"),
                        str(path),
                        folder + "-flight" if is_motion else folder,
                        mode,
                        keys,
                    ],
                    env=settings,
                    check=True,
                )
            if is_motion:
                require(
                    load("base-flight/survey.json"),
                    load("updated-flight/survey.json"),
                    "identical track",
                )
                subprocess.run(
                    [
                        "ffmpeg",
                        "-loglevel",
                        "error",
                        "-y",
                        "-i",
                        "base-flight/survey.mp4",
                        "-i",
                        "updated-flight/survey.mp4",
                        "-filter_complex",
                        "[0:v][1:v]hstack=inputs=2[v]",
                        "-map",
                        "[v]",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "medium",
                        "-crf",
                        "16",
                        "-pix_fmt",
                        "yuv420p",
                        "-movflags",
                        "+faststart",
                        "-an",
                        "west.mp4",
                    ],
                    check=True,
                )
            else:
                from score18 import evalpairs

                note("comparison.json", evalpairs("base", ["base", "updated"]))
    print("Finished", out, flush=True)


if __name__ == "__main__":
    main()
