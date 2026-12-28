"""Create fixed exposure times for the existing survey harness."""

import os
from pathlib import Path

import numpy as np
from geo import Ground
from views24 import read, save

G = Ground(True)
R = Path(os.environ["R"])
src = (R / "scripts/iceland/survey.cjs").read_text()
slot = "[a,sky,4.3+i/fps]"
assert src.count(slot) == 1
src = src.replace(slot, "[a,sky,Number(name.split('_at')[1])+i/fps]")
Path("times.cjs").write_text(src)
allviews = read("fieldviews.json")
test = {}
for name in ("veranda", "south82", "south101", "close141", "summer108"):
    for sec in (4.3, 25.0, 60.0, 131.0, 203.0, 376.0, 584.0, 929.0):
        test[f"{name}_at{sec:g}"] = allviews[name]
for i in range(5):
    test[f"knoll{i}_at4.3"] = [*allviews["close141"][:2], i]
for i in range(5):
    test[f"field{i}_at4.3"] = [*allviews["summer108"][:2], i]
save("times.json", test)
paths = {
    "meadow": [
        [138.0, 139.0, 43.0, 225.0, 916.0, 124.0, 56.0],
        [142.0, 503.0, 57.0, 198.0, 879.0, 155.0, 56.0],
        2,
    ],
    "marks": [
        [32.0, 480.0, 55.0, 37.0, 529.0, 31.0, 55.0],
        [24.0, 525.0, 53.0, 45.0, 537.0, 34.0, 55.0],
        2,
    ],
    "bank": [
        [13.0, 498.0, 40.0, 37.0, 561.0, 37.0, 61.0],
        [27.0, 518.0, 42.0, 30.0, 535.0, 35.0, 61.0],
        2,
    ],
    "turn": [
        [52.0, 542.0, 55.0, 21.0, 496.0, 37.0, 55.0],
        [30.0, 486.0, 48.0, 43.0, 543.0, 39.0, 55.0],
        2,
    ],
    "slope": [
        [226.0, 681.0, 151.0, 223.0, 1383.0, 345.0, 54.0],
        [269.0, 855.0, 257.0, 224.0, 1286.0, 372.0, 54.0],
        2,
    ],
}
for key, (p, r, _) in paths.items():
    a = np.linspace(p, r, 191)
    clearance = a[:, 2] - G.height(a[:, 0], a[:, 1])
    print(key, "minimum clearance", clearance.min())
    assert clearance.min() > 2.0
save("path24.json", paths)
