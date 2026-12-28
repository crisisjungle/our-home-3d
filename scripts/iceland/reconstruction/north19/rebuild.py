"""Replay the northern apron, tide line, material and matched survey cameras."""

import argparse
import hashlib
import json
import os
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(path):
    return json.loads(Path(path).read_bytes())


def write(path, record):
    Path(path).write_text(
        json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


def sha(path):
    with Path(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def array(values):
    return hashlib.sha256(values.tobytes()).hexdigest()


def verify(a, b, what):
    if a != b:
        raise ValueError(f"{what} differs from the source record: {a} != {b}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd(), help="checkout root")
    parser.add_argument(
        "--root",
        type=Path,
        help="external archive containing refs/{native,air10,north17}",
    )
    parser.add_argument("--cache", type=Path, help="north17 raw pgc/ and west/ cache")
    parser.add_argument(
        "--survey", type=Path, help="north17 rebuild output with calibrated film/ crops"
    )
    parser.add_argument(
        "--iceland", type=Path, help="external local archive containing ortho/"
    )
    parser.add_argument(
        "--out", type=Path, required=True, help="external scratch folder"
    )
    parser.add_argument(
        "--before", type=Path, help="survey-compatible baseline game preview"
    )
    parser.add_argument(
        "--after", type=Path, help="survey-compatible updated game preview"
    )
    parser.add_argument(
        "--download",
        action="store_true",
        help="allow listed public stills and ortho inputs to be retrieved if missing",
    )
    parser.add_argument(
        "steps",
        nargs="+",
        choices=[
            "check",
            "terrain",
            "bake",
            "views",
            "compare",
            "motion",
            "budget",
            "all",
        ],
    )
    args = parser.parse_args()
    repo = args.repo.resolve()
    B = repo / "scripts/iceland/reconstruction"
    out = args.out.resolve()
    K = (args.root or out / "archive").resolve()
    cache = (args.cache or K / "refs/north17").resolve()
    survey = (args.survey or cache).resolve()
    I = (args.iceland or K.parent / "iceland").resolve()
    before = args.before.resolve() if args.before else None
    after = args.after.resolve() if args.after else None
    if not (B / "north17/sources.json").is_file():
        parser.error("Expected --repo with north17 and west18 installed.")
    if out.is_relative_to(repo) or out in (K, cache, survey, I):
        parser.error("Use an external scratch folder separate from source data.")
    if args.download and any(p.is_relative_to(repo) for p in (K, cache, survey, I)):
        parser.error("Use external caches for --download.")
    out.mkdir(parents=True, exist_ok=True)
    os.chdir(out)
    sys.dont_write_bytecode = True
    sys.path.insert(1, str(B))
    os.environ.update(
        K=str(K),
        A=str(survey),
        B=str(B),
        I=str(I),
        N19_CACHE=str(cache),
        DEPTH_SO=str(out / "work/depth.so"),
        OMP_NUM_THREADS="2",
        OPENBLAS_NUM_THREADS="2",
        VECLIB_MAXIMUM_THREADS="2",
    )
    import numpy as np
    import rasterio as rio
    from PIL import Image

    from field19 import Ground

    Image.MAX_IMAGE_PIXELS = 320000000
    sources = read(HERE / "sources.json")
    refs = read(B / "north17/sources.json")
    control = read(HERE / "control.json")
    for name, expected in control["sha256"].items():
        verify(sha(HERE / name), expected, name)
    layers = read(repo / "web/iceland/detail.json")
    records = [
        read(HERE / name) for name in ("northern-shingle.json", "northern-cape.json")
    ]
    kinds = [r["kind"] for r in records]
    installed = [r for r in layers if r["kind"] in kinds]
    if installed:
        verify(installed, records, "installed layers or their order")
    steps = list(
        dict.fromkeys(
            action
            for item in args.steps
            for action in (["check", "terrain", "bake"] if item == "all" else [item])
        )
    )
    for name in ("views19.json", "tracks19.json"):
        shutil.copyfile(HERE / name, name)
    if "terrain" not in steps:
        for kind, name in zip(kinds, ["tidepatch.json", "capepatch.json"], strict=True):
            shutil.copyfile(HERE / (kind + ".json"), name)
    need = set(steps)
    if args.download:
        from acquire19 import fetch

        fetch(sources, refs, K, cache, I, need)
    if "terrain" in need:
        for k in sources["pgc_shift"]:
            for kind, rec in refs["satellite"]["strips"][k]["sources"].items():
                file = cache / f"pgc/w{int(k):02d}-{kind}.tif"
                with rio.open(file) as f:
                    verify(array(f.read(1)), rec["array_sha256"], file)
    if need & {"terrain", "bake"}:
        for name, row in sources["ortho"].items():
            with rio.open(I / "ortho" / name) as f:
                verify(array(f.read()), row["array_sha256"], name)
                verify(list(f.bounds), row["bounds"], name)
    if need & {"terrain", "bake", "views"}:
        for rec in sources["historical"]:
            if (rec["purpose"] == "reference" and "views" in need) or (
                rec["purpose"] == "bake" and need & {"terrain", "bake"}
            ):
                f = K / "refs/air10" / rec["full_local"]
                verify(sha(f), rec["sha256"], f)
    if need & {"bake", "views"}:
        for rec in sources["native"]:
            if rec["purpose"] == "bake" or "views" in need:
                f = K / rec["file"]
                verify(sha(f), rec["sha256"], f)
        ids = sources["survey_chips"]["bake"] + (
            sources["survey_chips"]["reference"] if "views" in need else []
        )
        for k in ids:
            f = survey / f"film/{k}-chip.tif"
            with Image.open(f) as im:
                verify(
                    array(np.asarray(im)),
                    refs["aerial"]["plates"][str(k)]["original"]["crop_sha256"],
                    f,
                )
        if "views" in need:
            verify(
                sha(cache / "west/65.jpg"),
                refs["ground_photo"]["file"]["sha256"],
                "west photo",
            )

    def execute(name):
        runpy.run_path(str(HERE / name), run_name="__main__")

    def render(src, target, mode, script=None):
        if src is None or not src.is_file():
            parser.error("Provide --before and --after for rendered checks.")
        motion = mode == "motion"
        file = out / ("tracks19.json" if motion else "views19.json")
        names = (
            ",".join(read(file))
            if script is None
            else "ship78,east,fan,head,nwWide,west2,controlWest,controlFalls"
        )
        env = {
            **os.environ,
            "EXTRA": str(file),
            "WIDTH": ("1280" if motion else "1600"),
            "SECONDS_PER": "8",
            "NODE_PATH": str(repo / "node_modules"),
        }
        subprocess.run(
            [
                "node",
                str(script or B.parent / "survey.cjs"),
                str(src),
                target,
                mode,
                names,
            ],
            env=env,
            check=True,
        )

    for step in steps:
        print("Step", step, flush=True)
        if step == "check":
            g = Ground(True)

            def grid(g=g):
                return array(
                    g.points(-640, 682, 2160, 2942, 2.0)[:, :, 2].astype("<f4")
                )

            verify(grid(), control["original"], "pre-coast samples")
            keep = g.height(
                np.array([-201.0, -22.0, 238.0, -18.0]),
                np.array([2148.0, 1699.0, 1452.0, 2016.0]),
            )
            g.details(records)
            verify(grid(), control["refined"], "coast samples")
            verify(float(g.height(238.0, 1452.0)), 463.0, "summit m")
            assert np.all(
                keep
                == g.height(
                    np.array([-201.0, -22.0, 238.0, -18.0]),
                    np.array([2148.0, 1699.0, 1452.0, 2016.0]),
                )
            )
            if installed:
                verify(
                    sha(repo / "web/iceland/northern.webp"),
                    control["texture"]["sha256"],
                    "installed texture",
                )
            write(
                "check.json",
                {"summit_m": 463, "installed": bool(installed), "samples": grid()},
            )
        elif step == "terrain":
            execute("tide19.py")
            execute("coast19.py")
            execute("cape19.py")
            for kind, name in zip(
                kinds, ["tidepatch.json", "capepatch.json"], strict=True
            ):
                verify(sha(name), control["sha256"][kind + ".json"], name)
        elif step == "bake":
            execute("bake19.py")
            verify(sha("northern.webp"), control["texture"]["sha256"], "texture")
        elif step == "views":
            execute("survey19.py")
            verify(
                sha("views19.json"), control["sha256"]["views19.json"], "survey cameras"
            )
        elif step == "compare":
            if not Path("ref/ship93.jpg").exists():
                parser.error("Run views before compare in the same folder.")
            render(before, "base", "still")
            render(after, "result", "still")
            from score19 import compare

            write("comparison.json", compare(["result"]))
        elif step == "budget":
            src = (B.parent / "survey.cjs").read_text()
            marker = "  p.setDefaultTimeout(24000)"
            finish = "  fs.writeFileSync(path.join(out,'survey.json')"
            verify(src.count(marker), 1, "browser init hook")
            verify(src.count(finish), 1, "browser report hook")
            script = out / "work/budget.cjs"
            script.parent.mkdir(parents=True, exist_ok=True)
            src = src.replace(
                marker, (HERE / "instrument.js").read_text() + "\n" + marker
            )
            script.write_text(
                src.replace(
                    finish,
                    "  fs.writeFileSync(path.join(out,'budget.json'),JSON.stringify(await p.evaluate(()=>window.samplerBudget()),null,2))\n"
                    + finish,
                )
            )
            render(before, "budget-old", "still", script)
            render(after, "budget-new", "still", script)
            report = read("budget-new/budget.json")
            verify(report["check"]["open"], 0, "dry unpaired edges")
            assert (
                report["check"]["maxHeight"] < 1e-5
                and report["check"]["maxCentre"] < 1e-5
            )
            assert report["check"]["maxNormal"] < 1e-5
            variants = [
                v["count"]
                for v in report["variants"]
                if "KIRKJUFELL_NORTH" in v["flags"]
            ]
            assert len(variants) >= 2 and max(variants) <= 16
        elif step == "motion":
            render(before, "before", "motion")
            render(after, "after", "motion")
            verify(
                read("before/survey.json"),
                read("after/survey.json"),
                "identical flight parameters",
            )
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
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
                    "17",
                    "-pix_fmt",
                    "yuv420p",
                    "-movflags",
                    "+faststart",
                    "-an",
                    "北坡同轨.mp4",
                ],
                check=True,
            )


if __name__ == "__main__":
    main()
