"""Compare occupied wall area in plan. The OSM outlines also informed the fit."""

import json
import subprocess
from pathlib import Path

import numpy as np
from geo import ROOT
from rasterio.warp import transform
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

foot = json.loads(Path(__file__).with_name("footprints.json").read_bytes())
town = json.loads((ROOT / "web/iceland/map.json").read_bytes())["houses"]
code = (ROOT / "web/iceland/coastal-houses.js").read_text()
plans = json.loads(
    subprocess.check_output(
        ["node", "--input-type=module"],
        input=code + "\nconsole.log(JSON.stringify(Object.fromEntries(coastalPlan)))",
        text=True,
    )
)
table = []
for item in foot["ways"]:
    id = item["id"]
    _, e, n, w, d, o = next(row for row in town if row[0] == id)
    x, y = transform("EPSG:4326", foot["crs"], *np.array(item["points"]).T)
    c, s = np.cos(o), np.sin(o)
    observed = Polygon((np.array((x, y)).T - [e, n]) @ np.array([[-c, -s], [-s, c]]))
    old = box(-0.5 * w, -0.5 * d, 0.5 * w, 0.5 * d)
    new = unary_union([box(l, u, r, v) for l, r, u, v, *_ in plans[str(id)]])
    result = [observed.area, old.area, new.area]
    for shape in [old, new]:
        result.append(observed.intersection(shape).area / observed.union(shape).area)
    table.append(result)
    print(id, np.array(result).round(3))
total = np.array(table)
print("areas m²", total[:, :3].sum(axis=0).round(2))
print("mean IoU", total[:, 3:].mean(axis=0).round(4))
