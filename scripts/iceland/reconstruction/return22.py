"""Bake the lower fall's east return from cached RoMa pairs, the original
splat chart and the current runtime mesh. Run in the source work area:

  matcher/bin/python "$SRC/return22_match.py"
  venv/bin/python "$SRC/return22_points.py"
  venv/bin/python "$SRC/return22.py"

SRC is scripts/iceland/reconstruction. Requires the original cataract
surface, registration and cliff-pair splats, basin15 rig/support/chart,
orthomosaics and hashed original photos. RETURN_DIR selects the match
cache. Nothing is written to the source tree. The three files in the
assets folder are a unit. controls.json checks the table in falls-rock.js.
"""

from pathlib import Path
import argparse, json, hashlib, numpy as np, re, subprocess, tempfile
from geo import ROOT
import wall, basin_color
from return22_depth import controls, solve
from return22_paint import pack, screen
from return22_rays import report


def bake(out):
    out.mkdir(parents=True, exist_ok=True)
    assets = out / "assets"
    assets.mkdir(exist_ok=True)
    grid = controls()
    (out / "controls.json").write_text(json.dumps(grid, indent=1))
    game = (ROOT / "web/iceland/falls-rock.js").read_text()
    current = re.search(r"const bankSections\s*=\s*(\[[\s\S]*?\n\s*\])", game)
    if current is None or json.loads(re.sub(r",\s*\]", "]", current.group(1))) != grid["east_cm"]:
        raise ValueError("Update the north section control table before projection")
    raw, rgba = wall.bake(raw_chart=True)
    chart, counts, q = solve(raw)
    np.save(out / "evidence.npy", q)
    board = json.dumps(chart, separators=(",", ":")) + "\n"
    (assets / "sill.json").write_text(board)
    with tempfile.TemporaryDirectory(dir=out) as cache:
        work = Path(cache)
        (work / "sill.json").write_text(board)
        tool = Path(__file__).with_name("return22_mesh.cjs")
        subprocess.run(["node", tool, ROOT, work], check=True)
        screen(work, rgba)
        pack(work, basin_color.paint(raw_chart=True))
        for key in ["sill.webp", "piers.webp"]:
            (work / key).replace(assets / key)
        checks = report(work)
    checks["depth"] = counts
    checks["sha256"] = {
        key: hashlib.sha256((assets / key).read_bytes()).hexdigest()
        for key in ["sill.json", "sill.webp", "piers.webp"]
    }
    (out / "evidence.json").write_text(json.dumps(checks, indent=1) + "\n")
    print(checks["sha256"])


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--out", type=Path, default=Path("work/return22/bake"))
    bake(cli.parse_args().out.resolve())
