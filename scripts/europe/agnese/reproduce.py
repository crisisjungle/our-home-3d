"""Check 19 licensed originals and reproduce the two surveys and seven album
cameras. Build the eleven derived material files under the scratch directory
and compare bytes without rewriting the shipped data or the reference cache.
Use --fetch to retrieve missing registered editions explicitly.
"""

import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

import agnese
import beretta
import busti
import fit
import glazing
import marmi
import pairs
import panel
import presentation
from common import ROOT, read, source


def verify(work, fetch=False):
    credits = (ROOT / "CREDITS.txt").read_text()
    rows = read("sources.json")
    for key, row in rows.items():
        f = work / row["file"]
        if not f.is_file() and not fetch:
            raise FileNotFoundError(f"{f} missing from study cache. Use --fetch to retrieve.")
        source(work, key)
        assert row["url"] in credits, key
    print(len(rows), "photographs verified")
    for study in [agnese, busti]:
        assert fit.measure(study) == read(study.__name__ + ".json"), study.__name__
    assert pairs.album() == read("pairs.json")
    with TemporaryDirectory(dir=work, prefix="verify-") as folder:
        temporary = Path(folder)
        previous = panel.ROOT, glazing.ROOT
        try:
            panel.ROOT = glazing.ROOT = temporary
            for item in [beretta, presentation, glazing, marmi]:
                item.bake(work)
            outputs = sorted(temporary.iterdir())
            assert len(outputs) == 11
            for f in outputs:
                assert (ROOT / f.name).read_bytes() == f.read_bytes(), f.name
                print("match", f.name)
        finally:
            panel.ROOT, glazing.ROOT = previous


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument(
        "--fetch", action="store_true", help="download missing source files to the scratch folder"
    )
    args = parser.parse_args()
    verify(args.work, args.fetch)
