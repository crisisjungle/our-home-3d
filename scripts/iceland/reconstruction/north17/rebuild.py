"""Recreate the local measurements in an output directory outside the source tree."""

import argparse
import os
import sys
from pathlib import Path


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--repo", type=Path, default=Path.cwd(), help="home project checkout"
    )
    p.add_argument(
        "--cache",
        type=Path,
        required=True,
        help="public source cache, original path refs/north17",
    )
    p.add_argument(
        "--out",
        type=Path,
        required=True,
        help="new output directory, never the source checkout or cache",
    )
    p.add_argument(
        "--ortho",
        type=Path,
        help="Iceland reference area containing geo/ and ortho/ for refit",
    )
    p.add_argument(
        "--download",
        action="store_true",
        help="retrieve missing public inputs via exact URLs in sources.json",
    )
    p.add_argument(
        "--full",
        action="store_true",
        help="include the waterfall and farm stereo windows",
    )
    p.add_argument(
        "steps",
        nargs="+",
        choices=[
            "check",
            "film",
            "refit",
            "stereo",
            "heights",
            "proposal",
            "all",
            "west-photo",
        ],
    )
    a = p.parse_args()
    recon = (a.repo / "scripts/iceland/reconstruction").resolve()
    if not (recon / "geo.py").is_file():
        p.error("Use --repo to point to the root of the home project.")
    out = a.out.resolve()
    cache = a.cache.resolve()
    if out.is_relative_to(a.repo.resolve()) or out == cache:
        p.error("Write results to a separate temporary directory.")
    if a.download and cache.is_relative_to(a.repo.resolve()):
        p.error("Use an external cache for downloaded data.")
    out.mkdir(parents=True, exist_ok=True)
    os.environ.update(
        N17_RECON=str(recon),
        N17_OUT=str(out),
        N17_CACHE=str(cache),
        N17_DOWNLOAD="1" if a.download else "0",
        OPENBLAS_NUM_THREADS="2",
        OMP_NUM_THREADS="2",
        VECLIB_MAXIMUM_THREADS="2",
    )
    if a.ortho:
        os.environ["I"] = str(a.ortho.resolve())
    sys.dont_write_bytecode = True
    from common import Ground, cams, checked, hashlib, note, np, procure, read, sources
    from images import build

    steps = (
        ["check", "film", "stereo", "heights", "proposal"]
        if "all" in a.steps
        else a.steps
    )
    for step in steps:
        print("Step", step, flush=True)
        if step == "check":
            g = Ground(details=True)
            y, x = np.mgrid[1778:1661:-1, -40:25:1]
            reference = read("reference-checks.json")
            checked(
                hashlib.sha256(g.height(x, y).astype("<f4").tobytes()).hexdigest(),
                reference["patch_base_f32"],
                "Patch baseline",
            )
            p = read("western-gullies.json")
            before = g.height(x, y)
            g.details([p])
            dz = g.height(x, y) - before
            checked(
                int(np.count_nonzero(dz)),
                read("advisory.json")["vertices"],
                "Patch support",
            )
            checked(float(g.height(238, 1452)), 463.0, "Summit height")
            assert np.max(np.abs(dz)) < 0.741 and np.max(dz) == 0.0
            for n in ("7654", "7655", "7656", "7717"):
                f = cams[n]
                assert np.allclose(
                    np.array(f["quicklook_to_native"]) @ f["quicklook_projection"],
                    f["native_projection"],
                )
            note(
                out / "preflight.json",
                {
                    "peak": float(g.height(238, 1452)),
                    "changed": int(np.count_nonzero(dz)),
                    "minimum_m": float(dz.min()),
                },
            )
        elif step == "film":
            for n in ("7654", "7655", "7656", "7717"):
                print(n, build(n), flush=True)
        elif step == "west-photo":
            rec = sources["ground_photo"]
            meta = rec["file"]
            procure(rec["url"], cache / "west/65.jpg", meta["sha256"], meta["size"])
        elif step == "refit":
            if not a.ortho:
                p.error("refit requires --ortho with both 1991 ortho reference crops.")
            from registration import calibrate

            calibrate()
        elif step == "stereo":
            from film_stereo import measure

            measure(a.full)
        elif step == "heights":
            from heights import evaluate

            evaluate()
        elif step == "proposal":
            from propose import propose

            propose()
    print("Finished", out, flush=True)


if __name__ == "__main__":
    main()
