"""Inspect the deployed WebGL mesh and optionally record the 27 fixed routes."""

import argparse
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from verify import read, require, validate_replay

HERE = Path(__file__).resolve().parent
ROUTES = HERE / "routes.json"
STILLS = HERE / "poses.json"
FOCUS = "slot,front,ledgeWide,wide,close141,west,join,stones,apron,aurora,sunset,autumn,closeautumn,harvest,closeharvest"
BENCH = "angle,front,ledge,vein,slot,stones,apron,reverse,below,wide"


def probe(scripts, target):
    original = (scripts / "survey.cjs").read_text()
    common = (scripts / "reconstruction/peak23/instrument.js").read_text()
    common = common[: common.index("      const terrain=")]
    body = (HERE / "audit31.js").read_text()
    hook = (
        common
        + body
        + "\n      return inspectEasternTiles(points,hardware,variants)\n    }\n  })"
    )
    a = "  p.setDefaultTimeout(24000)"
    b = "  fs.writeFileSync(path.join(out,'survey.json')"
    require(
        original.count(a) == 1 and original.count(b) == 1,
        "Inspect survey.cjs integration",
    )
    launch = """
  const routes=JSON.parse(fs.readFileSync(process.env.EAST_ROUTES))
  const checks=Object.fromEntries(Object.entries(routes).map(([name,[a,b,,track]])=>
    [name,Array.from({length:66},(_,i)=>pose(a,b,track,i/65))]))
  const measured=await p.evaluate(pts=>window.samplerBudget(pts),checks)
  fs.writeFileSync(path.join(out,'gl.json'),JSON.stringify(measured,null,2))
"""
    target.write_text(original.replace(a, hook + "\n" + a).replace(b, launch + b))


def run(repo, html, out, a, prior=False):
    scripts = repo / "scripts/iceland"
    if not html.is_file():
        raise FileNotFoundError(html)
    out.mkdir(exist_ok=True, parents=True)
    env = os.environ.copy()
    for key in ("SPLAT", "FLOW", "AMOUNT", "ZONE", "HISTORIC_BANK", "SAMPLE_SECONDS"):
        env.pop(key, None)
    env.update(
        NODE_PATH=str(repo / "node_modules"),
        EAST_ROUTES=str(ROUTES),
        EXTRA=str(STILLS),
        WIDTH="960",
        HEIGHT="540",
        SECONDS_PER="2.2",
        SAMPLES="24",
    )

    def capture(script, mode, path, views):
        subprocess.run(
            ["node", str(script), str(html), str(path), mode, views],
            check=True,
            cwd=repo,
            env=env,
        )
        d = read(path / ("bench.json" if mode == "bench" else "survey.json"))
        require(not d["errors"], str(d["errors"]))
        return d

    with TemporaryDirectory(dir=out) as temp:
        augmented = Path(temp) / "inspect.cjs"
        probe(scripts, augmented)
        capture(augmented, "still", out, FOCUS)
    if a.all_stills:
        env.update(WIDTH="1280", HEIGHT="720")
        capture(scripts / "survey.cjs", "still", out / "stills", ",".join(read(STILLS)))
    env.update(EXTRA=str(ROUTES))
    if a.bench:
        env.update(WIDTH="1280", HEIGHT="720")
        capture(scripts / "survey.cjs", "bench", out / "bench", BENCH)
    if a.motion:
        env.update(WIDTH="960", HEIGHT="540")
        d = capture(
            scripts / "survey.cjs", "motion", out / "motion", ",".join(read(ROUTES))
        )
        require(
            d["frame"] == 1782 and len(d["info"]) == 27 and d["fps"] == 30,
            "Incomplete motion",
        )
        for name, r in d["info"].items():
            require(
                len(r["cameraPath"]) == 66
                and len({tuple(v) for v in r["cameraPath"]}) == 66,
                name,
            )
    if not prior:
        validate_replay(out)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", type=Path, default=Path.cwd())
    p.add_argument("--html", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument(
        "--previous",
        type=Path,
        help="Optional pre-east31 build with otherwise identical content",
    )
    p.add_argument("--all-stills", action="store_true")
    p.add_argument("--bench", action="store_true")
    p.add_argument("--motion", action="store_true")
    a = p.parse_args()
    repo, html, out = [q.resolve() for q in [a.repo, a.html, a.out]]
    if out.is_relative_to(repo):
        p.error("Use a capture directory outside the checkout")
    current = out / "current"
    run(repo, html, current, a)
    if a.previous:
        prior = out / "previous"
        run(repo, a.previous.resolve(), prior, a, prior=True)
        validate_replay(current, prior)
        if a.motion:
            results = [read(r / "motion/survey.json") for r in [current, prior]]
            require(
                results[0] == results[1], "Recorded camera paths or image sizes differ"
            )


if __name__ == "__main__":
    main()
