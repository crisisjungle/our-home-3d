"""Prepare the same station matrices and six paths for two weather states."""

import json
import os
from pathlib import Path

import numpy as np
from geo import Ground

B = Path(os.environ["B"])


def read(path):
    return json.loads(path.read_bytes())


base = read(B / "sky24/views.json") | read(B / "slope24/added.json")


def save(name, data):
    Path(name).write_text(json.dumps(data, indent=1, separators=(",", ":")) + "\n")


a = read(B / "sky24/controls.json")
save("controls.json", a)
save("fieldposes.json", a | read(B / "slope24/controls.json"))
names = (
    "close141",
    "Yar",
    "bay166",
    "bay168",
    "bay170",
    "bay172",
    "ship78",
    "south81",
    "west65",
)
for label, i in [("low", 2), ("sun", 5)]:
    save("poses-" + label + ".json", {k: [*base[k][:2], i] for k in names})
checks = (
    "close141",
    "summer108",
    "bay170",
    "veranda",
    "above",
    "ship78",
    "ridge",
    "cabin",
)
comparison = {k + "x" + str(i): [*base[k][:2], i] for i in range(5) for k in checks}
save("guard.json", comparison)
journey = {
    "aboveFalls": [
        [41.0, -67.0, 28.0, 27.0, -7.0, 17.0, 59.0],
        [12.0, -12.0, 26.0, 6.0, 9.0, 13.0, 55.0],
    ],
    "lowHill": [
        [33.0, 465.0, 50.0, 213.0, 1231.0, 257.0, 51.0],
        [12.0, 541.0, 51.0, 194.0, 1224.0, 224.0, 50.0],
    ],
    "front": [
        [132.0, 727.0, 170.0, 216.0, 1271.0, 325.0, 46.0],
        [314.0, 915.0, 289.0, 228.0, 1327.0, 365.0, 47.0],
    ],
    "arc": [
        [405.0, 1213.0, 442.0, 219.0, 1331.0, 431.0, 51.0],
        [372.0, 1491.0, 498.0, 222.0, 1331.0, 438.0, 53.0],
    ],
    "wide": [
        [807.0, 702.0, 138.0, 205.0, 1380.0, 183.0, 47.0],
        [1031.0, 1233.0, 106.0, 223.0, 1407.0, 202.0, 46.0],
    ],
    "bay": [
        [960.0, 1292.0, 21.0, 236.0, 1346.0, 173.0, 43.0],
        [1143.0, 1522.0, 86.0, 206.0, 1434.0, 217.0, 42.0],
    ],
}
g = Ground(True)
for key, (a, b) in journey.items():
    v = np.linspace(a, b, 251)
    clearance = v[:, 2] - g.height(*v[:, :2].T)
    print(key, "clearance", round(float(min(clearance)), 3))
    assert min(clearance) > 3
for label, i in [("low", 2), ("sun", 5)]:
    save("route-" + label + ".json", {k: [*v, i] for k, v in journey.items()})
