import os
from pathlib import Path

R = Path(os.environ["R"])
src = (R / "scripts/iceland/survey.cjs").read_text()
src = src.replace(
    "  p.setDefaultTimeout(24000)",
    Path("instrument.js").read_text() + "\n  p.setDefaultTimeout(24000)",
).replace(
    "  fs.writeFileSync(path.join(out,'survey.json')",
    "  fs.writeFileSync(path.join(out,'budget.json'),JSON.stringify(await p.evaluate(points=>window.samplerBudget(points),Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('tracks.json','utf8'))).map(([k,q])=>[k,Array.from({length:181},(_,i)=>pose(q[0],q[1],q[3],i/180))]))),null,2))\n  fs.writeFileSync(path.join(out,'survey.json')",
)
Path("budget.cjs").write_text(src)
