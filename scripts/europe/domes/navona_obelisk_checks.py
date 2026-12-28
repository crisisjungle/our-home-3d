"""Two measured silhouettes of the Agonale obelisk, not an as-built survey.

Run with no operands for the geometry regression. Optional --renders
accepts a compare.cjs output directory or check.cjs --plates directory.
Screens are reported in the study frames (1200x800 and 1230x820).
The photographic marks were consulted to choose the taper.
"""

import argparse
import json
import re
import subprocess
from pathlib import Path

import cv2
import numpy as np
from navona_tower_checks import ROOT, VIEWS, project

# End faces, in viewing order W/N/E/S in the scene. The mean of the
# four OSM corners (way 525728185) is 2.4 cm from the existing axis.
OSM = np.array([[-27.42, 18.42], [-27.45, 16.41], [-29.56, 16.42], [-29.54, 18.44]])

# Horizontal intervals read directly on the originals at the indicated y.
# Jean-Pol GRANDMONT 3888 x 2592 and Fallaner 3840 x 2560.
OBS = {
    "d3_2": np.c_[
        np.arange(105, 480, 25),
        [
            901.5,
            904.6,
            908.3,
            911.7,
            915.1,
            918.8,
            921.9,
            925.3,
            928.7,
            931.8,
            934.6,
            938.3,
            941.4,
            944.4,
            946.6,
        ],
        [
            934.6,
            939.5,
            944.8,
            950.0,
            955.2,
            960.5,
            965.4,
            970.7,
            975.6,
            980.6,
            985.5,
            990.1,
            995.1,
            1001.2,
            1005.9,
        ],
    ],
    "d3_6": np.c_[
        np.arange(364, 515, 15),
        np.full(11, 941.4),
        [953.6, 954.2, 954.9, 955.2, 955.8, 956.5, 957.1, 957.4, 958.1, 958.4, 959.0],
    ],
}
POSE = json.loads(Path(__file__).with_name("navona_oblique.json").read_text())
VIEWS["d3_2"] = (*POSE["size"], POSE["camera"][:7] + POSE["camera"][8:] + [POSE["hShift"], POSE["shift"]])


def model():
    code = """
const esbuild=require('esbuild')
const source=`
import {Carving} from './web/europe/domes/stonework.js'
import {obelisk} from './web/europe/domes/navona-obelisk.js'
function capture(far){
  const b=new Carving()
  obelisk(b,far)
  const list=Array.from(b.batches.values())
  for(const {map,vertices,uvs,colors} of list){
    if(![vertices,uvs,colors].every(a=>a.every(Number.isFinite)))throw Error(map)
    if(map==='obelisco'&&uvs.some(v=>v<0||v>1))throw Error('bad UV')
  }
  const {vertices}=list.find(g=>g.map==='obelisco')
  return [vertices,Math.max(...list.flatMap(v=>v.vertices.filter((_,j)=>j%3===1)))]
}
console.log(JSON.stringify([capture(false),capture(true)]))
`
const script=esbuild.buildSync({stdin:{contents:source,resolveDir:process.cwd()},platform:'node',bundle:true,loader:{'.webp':'empty'},write:false}).outputFiles[0].text
Function('require',script)(require)
"""
    src = (ROOT / "web/europe/domes/rivers.js").read_text()
    x, z = map(float, re.search(r"const cx=([-\d.]+),cz=([-\d.]+)", src).groups())
    assert np.linalg.norm([x, z] - OSM.mean(0)) < 0.03
    raw = json.loads(subprocess.run(["node", "-e", code], cwd=ROOT, capture_output=True, check=True).stdout)
    sides = []
    for points, crown in raw:
        assert 30 < crown < 30.25
        p = np.reshape(points, (-1, 3))
        rows = []
        for y in [12.02, 27.73]:
            corners = np.unique(p[np.isclose(p[:, 1], y)].round(7), axis=0)
            assert len(corners) == 4
            rows.append(corners)
        assert np.allclose(np.ptp(rows[0], axis=0), [1.3462, 0, 1.3462])
        sides.append(np.vstack(rows) + [x, 0, z])
    assert np.allclose(sides[0], sides[1])
    old = np.array(
        [
            [x + u * r, y, z + v * r]
            for y, r in [(12.02, 0.813), (27.97, 0.532)]
            for u in [-1, 1]
            for v in [-1, 1]
        ]
    )
    return old, sides[0]


def silhouette(key, corners):
    a, b = project(key, corners).reshape(2, 4, 2)
    d = b - a
    x = a[:, 0] + (OBS[key][:, :1] - a[:, 1]) * d[:, 0] / d[:, 1]
    return np.c_[x.min(1), x.max(1)]


def screen(folder, key, shape):
    files = [folder / "comparisons" / (key + "-model.jpg"), folder / ("view-" + key + ".jpg")]
    image = cv2.imread(str(next(f for f in files if f.exists())))
    w, h, _ = VIEWS[key]
    image = cv2.resize(image, (w, h), interpolation=cv2.INTER_CUBIC).astype(float)
    widths = []
    # The two lowest bands in Grandmont have masonry behind both
    # edges. Test those geometrically only, never threshold them as sky.
    for (y, _, _), (a, b) in zip(OBS[key], shape):
        if key == "d3_2" and y > 405:
            continue
        c = round((a + b) / 2)
        row = image[round(y) - 1 : round(y) + 2].mean(0)
        # Shaft granite has a positive R-B value in both daytime frames.
        profile = row[:, 2] - row[:, 0]
        threshold = 0.5 * (
            np.median(profile[c - 2 : c + 3]) + np.median(profile[[round(a) - 6, round(b) + 6]])
        )
        assert profile[c] > threshold
        i = c
        j = c
        while i > 0 and profile[i] > threshold:
            i -= 1
        while j < w - 1 and profile[j] > threshold:
            j += 1
        left = i + (threshold - profile[i]) / (profile[i + 1] - profile[i])
        right = j - (threshold - profile[j]) / (profile[j - 1] - profile[j])
        widths.append([left, right])
    return np.array(widths)


def scores(key, projection):
    d = projection - OBS[key][: len(projection), 1:]

    def rms(v):
        return float(np.sqrt(np.mean(v**2)).round(2))

    return {"sections": len(d), "widthRmsPx": rms(d[:, 1] - d[:, 0]), "axisRmsPx": rms(d.mean(1))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--renders", type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    old, now = model()
    output = {}
    for key in OBS:
        shape = silhouette(key, now)
        row = {"old": scores(key, silhouette(key, old)), "current": scores(key, shape)}
        assert row["current"]["widthRmsPx"] < row["old"]["widthRmsPx"] * 0.25
        if args.previous:
            row["previousRender"] = scores(key, screen(args.previous, key, silhouette(key, old)))
        if args.renders:
            row["render"] = scores(key, screen(args.renders, key, shape))
            assert row["render"]["widthRmsPx"] < row["old"]["widthRmsPx"]
        output[key] = row
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
