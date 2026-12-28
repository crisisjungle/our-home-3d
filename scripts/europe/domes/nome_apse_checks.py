"""Fixed SS Nome altar camera, conch ornament and exposure checks.

With no flags: reproject the fitting points, plus 12 independent centres
read in Mattis 005 and Fczarnowski fc05, and the six frontal lights.
Pass --photos DIR --renders DIR [--previous DIR] for RGB checks. A
previous day rendering of fc05 is optional. The time of day in fc05 is
unknown. The warm setting is an interpretation of the lamp lighting.
"""

import argparse
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from navona_tower_checks import ROOT, VIEWS, project
from nome_metallo import HERE, read

(SHOT,) = json.loads((HERE / "nomein_15.json").read_text())
KEY = SHOT["key"]
c = SHOT["camera"]
VIEWS[KEY] = *SHOT["size"], c[:7] + c[8:11] + [0, 0]

# Raw Mattis 005 1920 x 2880 -> fc05 840 x 1120. Left and right,
# starting from the bottom and travelling up into the shadow.
CENTRES = np.array(
    [
        [678, 1470, 274, 279],
        [700, 1393, 289, 238],
        [736, 1327, 307, 202],
        [775, 1274, 331, 173],
        [817, 1232, 355, 153],
        [860, 1205, 380, 133],
        [1240, 1472, 594, 273],
        [1220, 1393, 581, 227],
        [1186, 1333, 564, 195],
        [1144, 1275, 538, 168],
        [1105, 1236, 513, 146],
        [1062, 1207, 489, 131],
    ],
    float,
)
FLAMES = np.array([[182, 713], [268, 717], [360, 717], [463, 720], [557, 717], [639, 706]])


# The scale of the frontal image is different from the scale of the
# crown. Set one camera for both. Do not solve for the independent marks.
def registration():
    points = []

    def mark(u, v, xyz):
        points.append((u, v, *xyz))

    def height(row):
        return 1.109 + (616 - row) * 0.01319

    face = 19.96 + 3.849
    for sx, sy, px, py, d in [
        (431, 145, 960, 1242, -0.049),
        (431, 98, 960, 1179, -0.049),
        (423, 245, 960, 1440, 0.113),
        (382, 201, 889, 1354, 0.092),
        (454, 201, 1031, 1354, 0.092),
        (366, 246, 838, 1440, 0.041),
        (489, 246, 1082, 1440, 0.041),
    ]:
        mark(sx, sy, [face - 0.418 - d, 7.764 + (1495 - py) * 0.00528, (px - 960) * 0.00528])
    for s, sx, uu in [(-1, 255, -112), (1, 603, 109)]:
        z = uu * 0.01319
        for py, sy in [(171, 371), (220, 443), (240, 475), (290, 543), (495, 858)]:
            mark(sx, sy, [face - 0.338, height(py), z])
        for u, v in [(height(440), 777), (height(440) + 1.272, 632)]:
            mark(421 + s * 49, v, [face - 0.468, u, s * 0.439])
        mark(419 + s * 151, 943, [face - 0.507, height(542), s * 1.186])
        mark(423 + s * 97, 269, [face - 0.329, 7.76, s * 0.723])
    mark(422, 537, [face - 0.334, height(290), 0])
    mark(421, 1056, [19.96 + 1.48, 1.552, 0])
    mark(420, 998, [face - 0.507, height(577), 0])
    points = np.array(points)
    assert len(points) == SHOT["marks"]
    return project(KEY, points[:, 2:]) - points[:, :2]


def geometry():
    code = """
const esbuild=require('esbuild')
const src=`
import {Carving} from './web/europe/domes/stonework.js'
import {nomeSanctuary} from './web/europe/domes/twin-altars.js'
const b=new Carving()
b.frame(19.96,0,0,()=>nomeSanctuary(b,5.11,4.42,9.12,2.555,13.08,.294))
const tile=[]
for(const {map,vertices,colors,indices,uvs} of b.batches.values()){
  if(![vertices,colors,uvs].every(a=>a.every(Number.isFinite)))throw Error('NaN '+map)
  if(map!=='nomeApse')continue
  if(uvs.some(v=>v<0||v>1))throw Error('UV '+map)
  for(let i=0;i<indices.length;i+=3){
    const t=[]
    for(let j=i;j<i+3;j++){
      const a=indices[j],v=(1-uvs[2*a+1])*2048
      if(v>=1168&&v<=1632)t.push([uvs[2*a]*1280+320,v-1168+1110,...vertices.slice(a*3,a*3+3)])
    }
    if(t.length===3)tile.push(t)
  }
}
console.log(JSON.stringify([tile,b.tapers]))
`
const script=esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,platform:'node',write:false,loader:{'.webp':'empty'}}).outputFiles[0].text
Function('require',script)(require)
"""
    triangles, flames = json.loads(
        subprocess.run(["node", "-e", code], cwd=ROOT, check=True, stdout=subprocess.PIPE).stdout
    )
    assert len(flames) == len(FLAMES)
    # Find the actual textured triangle for each point and recover its
    # 3-D position by barycentric interpolation. No re-fit here.
    t = np.array(triangles)
    uv = t[:, :, :2]
    basis = np.concatenate((uv, np.ones((*uv.shape[:2], 1))), axis=2)
    valid = abs(np.linalg.det(basis)) > 1e-6
    inverse = np.linalg.inv(basis[valid])
    xyz = t[valid, :, 2:]
    marks = []
    for u, v in CENTRES[:, :2]:
        weights = np.array([u, v, 1]) @ inverse
        (i,) = np.where(np.min(weights, axis=1) >= -1.0e-6)[0]
        marks.append(weights[i] @ xyz[i])
    return project(KEY, marks) - CENTRES[:, 2:], project(KEY, flames) - FLAMES


def stats(d):
    return {
        "marks": len(d),
        "axisRmsPx": round(float(np.sqrt((d * d).mean())), 3),
        "radiusRmsPx": round(float(np.sqrt((d * d).sum(axis=1).mean())), 3),
        "maxAbsPx": round(float(abs(d).max()), 3),
    }


# Outer cornice, moulding, stars, crown and gilded glory in the two
# wide shots. The close photograph starts below the cornice.
ZONES = {
    "nomein_1": [
        (162, 164, 338, 221),
        (176, 237, 324, 258),
        (149, 285, 344, 324),
        (188, 328, 309, 397),
        (178, 403, 321, 613),
    ],
    "nomein_0": [
        (377, 172, 640, 271),
        (349, 282, 681, 319),
        (348, 349, 672, 407),
        (413, 417, 601, 533),
        (383, 545, 630, 851),
    ],
    "nomein_2": [(138, 1, 369, 65), (161, 76, 323, 123), (124, 166, 344, 390)],
    KEY: [
        (200, 40, 630, 137),
        (250, 145, 364, 287),
        (508, 145, 604, 287),
        (335, 116, 511, 309),
        (307, 364, 509, 536),
        (375, 650, 474, 778),
    ],
}


def renders(photos, folder):
    files = {r["id"]: r for r in json.loads((HERE / "photographs.json").read_text())}
    size = {q["key"]: q["size"] for q in json.loads((HERE / "roman_stations.json").read_text())}
    size[KEY] = SHOT["size"]
    answer = {}
    for k, zones in ZONES.items():
        a = cv2.resize(read(photos, files[k + "-full"]), size[k], interpolation=cv2.INTER_AREA)
        names = [folder / "comparisons" / (k + "-model.jpg"), folder / (k + "-model.jpg")]
        if k == KEY:
            names.append(folder / ("view-" + k + "Night.jpg"))
        names.append(folder / ("view-" + k + ".jpg"))
        f = next((n for n in names if n.is_file()), None)
        if f is None and k == KEY:
            continue
        if f is None:
            raise FileNotFoundError(k)
        b = cv2.imread(str(f))
        assert b.shape == a.shape

        def compare(b, a=a, zones=zones):
            d = cv2.absdiff(a, b)
            values = [d[y:t, x:s].mean() for x, y, s, t in zones]
            return {
                "roiMean": round(float(np.mean(values)), 2),
                "perRoi": [round(float(x), 2) for x in values],
            }

        answer[k] = compare(b)
        day = folder / ("view-" + k + ".jpg")
        if k == KEY and day.is_file() and f != day:
            answer[k + "_day"] = compare(cv2.imread(str(day)))
    return answer


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for opt in ["photos", "renders", "previous"]:
        parser.add_argument("--" + opt, type=Path)
    opts = parser.parse_args()
    fit = stats(registration())
    assert abs(fit["axisRmsPx"] - SHOT["rmsPx"]) < 0.001
    bands, lamps = geometry()
    assert abs(bands).max() < 26 and abs(lamps).max() < 16
    result = {"registration": fit, "starAndFlower": stats(bands), "lights": stats(lamps)}
    if opts.photos:
        for key, f in [("previous", opts.previous), ("current", opts.renders)]:
            if f:
                result[key] = renders(opts.photos, f)
        if opts.renders:
            assert KEY in result["current"]
    print(json.dumps(result, indent=2))
