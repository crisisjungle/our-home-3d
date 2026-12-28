"""Use the project's survey runner to inspect sampler counts and real vertices."""

import json
import os
import subprocess
import sys
from pathlib import Path

from core30 import HERE, B, R

source = (R / "scripts/iceland/survey.cjs").read_text()
instrument = (B / "peak23/instrument.js").read_text()
instrument = (
    instrument[: instrument.index("      const terrain=")]
    + (HERE / "audit30.js").read_text()
    + "\n    }\n  })"
)
instrument = instrument.replace(
    "samplers.includes('northPhoto')",
    "samplers.includes('northPhoto')||samplers.includes('mouthDepth')||samplers.includes('basalt')||samplers.includes('cloudVolume')||samplers.includes('harvestSky')",
)
source = source.replace(
    "  p.setDefaultTimeout(24000)", instrument + "\n  p.setDefaultTimeout(24000)"
)
source = source.replace(
    "  fs.writeFileSync(path.join(out,'survey.json')",
    """  const trajectories=JSON.parse(fs.readFileSync(process.env.TRACKS)).info
  const checks=Object.fromEntries(Object.entries(trajectories).map(([k,v])=>[k,v.cameraPath]))
  const measured=await p.evaluate(pts=>window.samplerBudget(pts),checks)
  fs.writeFileSync(path.join(out,'gl.json'),JSON.stringify(measured,null,2))
  fs.writeFileSync(path.join(out,'survey.json')""",
)
html, out = (Path(f).resolve() for f in sys.argv[1:3])
if R == out or R in out.parents:
    raise ValueError("Use a scratch path outside the project")
out.mkdir(parents=True, exist_ok=True)
tmp = out / "inspect30.cjs"
tmp.write_text(source)
env = dict(
    os.environ,
    WIDTH="960",
    SECONDS_PER="2.2",
    NODE_PATH=str(R / "node_modules"),
    EXTRA=str(HERE / "routes.json"),
)
subprocess.run(
    [
        "node",
        str(R / "scripts/iceland/survey.cjs"),
        html,
        out / "motion",
        "motion",
        ",".join(json.loads((HERE / "routes.json").read_text())),
    ],
    check=True,
    env=env,
)
env.update(
    WIDTH="1280", TRACKS=str(out / "motion/survey.json"), EXTRA=str(HERE / "poses.json")
)
subprocess.run(
    [
        "node",
        tmp,
        html,
        out / "audit",
        "still",
        "native173,native174,native175,real177,g132,rgrade,rsign,green,close141,crag",
    ],
    check=True,
    env=env,
)
tmp.unlink()
