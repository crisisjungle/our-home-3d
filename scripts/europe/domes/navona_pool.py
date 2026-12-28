"""Reproject the mapped positions around the Fontana del Nettuno.

Input XML from https://api.openstreetmap.org/api/0.6/map?bbox=12.47150,41.89930,12.47410,41.90075
© OpenStreetMap contributors (ODbL 1.0). Run from the local photo cache:
    python .../navona_pool.py north.osm [--write]
Checks update compatibility with the existing street object instead of quietly
pairing a new inner line with an unrelated outline.
"""

import argparse
import json
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from streets import local

PLACE = Path(__file__).resolve().parents[3] / "web/europe/place"
OUTPUT = PLACE / "navona/site.json"
OBJECTS = {
    "nettuno": 2676800498,
    "horseSouth": 2676800448,
    "horseNorth": 2676800558,
    "nereidWest": 2676800495,
    "nereidEast": 2676800504,
    "maskSE": 6707488565,
    "maskSW": 6707488564,
    "fishNE": 6707488566,
    "fishNW": 6707488563,
}
LINES = {"fence": 661995330, "rim": 262032522, "outside": 1324094731, "lower": 262032515}


def extract(source):
    osm = ET.parse(source)
    nodes = {int(n.get("id")): n for n in osm.findall("node")}

    def coords(ids):
        geo = [{k: float(nodes[node].get(k)) for k in ("lon", "lat")} for node in ids]
        return local("agnese", {"geometry": geo})

    def ring(way):
        line = osm.find(f"way[@id='{way}']")
        ids = [int(p.get("ref")) for p in line.findall("nd")]
        if ids[-1] != ids[0]:
            raise ValueError(f"Open OSM ring {way}")
        return coords(ids[:-1])

    points = {}
    for label, node in OBJECTS.items():
        if nodes[node].find("tag[@k='artwork_type'][@v='sculpture']") is None:
            raise ValueError(f"Unconfirmed sculpture {node}")
        points[label] = {"node": node, "at": coords([node])[0]}
    pool = next(
        x
        for x in json.loads((PLACE / "street-objects.json").read_text())["agnese"]
        if x.get("id") == 5150432
    )
    rings = {k: ring(v) for k, v in LINES.items()}
    for name, boundary in [("outside", pool["inner"][0]), ("lower", pool["outer"])]:
        if not np.allclose(rings[name], boundary, rtol=0, atol=0.012):
            raise ValueError(f"Review {name} rim in street-objects.json")
    outer, inner = rings["outside"], rings["rim"]
    widths = np.linalg.norm(np.subtract(outer, inner), axis=1)
    if len(inner) != 45 or len(rings["fence"]) != 53 or min(widths) < 0.16 or max(widths) > 0.51:
        raise ValueError("Review the fountain rings and post locations")
    print(
        f"{len(points)} statues, {len(inner)} sections {widths.min():.3f}–{widths.max():.3f} m, {len(rings['fence'])} rail segments"
    )
    return {"objects": points, **{k: {"way": LINES[k], "path": rings[k]} for k in ("rim", "fence")}}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("xml", type=Path)
    cli.add_argument("--write", action="store_true")
    args = cli.parse_args()
    data = extract(args.xml)
    if args.write:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        lines = ["{", '  "objects": {']
        for k, v in data["objects"].items():
            lines.append(f'    "{k}": ' + json.dumps(v) + ",")
        lines[-1] = lines[-1][:-1]
        lines.append("  },")
        for name in ("rim", "fence"):
            v = data[name]
            lines.append(f'  "{name}": {{"way": {v["way"]}, "path": [')
            rows = [json.dumps(p) for p in v["path"]]
            lines.extend("    " + ", ".join(rows[j : j + 5]) + "," for j in range(0, len(rows), 5))
            lines[-1] = lines[-1][:-1]
            lines.append("  ]},")
        lines[-1] = lines[-1][:-1]
        OUTPUT.write_text("\n".join([*lines, "}", ""]))
    if data != json.loads(OUTPUT.read_text()):
        raise ValueError("Changed mapped data")


if __name__ == "__main__":
    main()
