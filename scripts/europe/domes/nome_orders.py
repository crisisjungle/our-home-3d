"""Reproject the actual SS Nome order, altar cloth, rail, and icon.

No network. Run from the repository root. Supply --photos and --renders
for comparisons with the original files (Sixtus, Mattis 005/006, fc05).
With --plates the only output is a temporary check.cjs plate list.
Do not overwrite the public camera registrations.
"""
import argparse
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from navona_tower_checks import ROOT, VIEWS, project
from nome_metallo import HERE, read


def stations():
    for f in ("roman_stations", "nomein_15", "bernardo"):
        for row in json.loads((HERE / (f + ".json")).read_text()):
            if row["id"] == "nome" and row["inside"]:
                yield row


SHOTS = {r["key"]: r for r in stations()}
for key, row in SHOTS.items():
    c = row["camera"]
    VIEWS[key] = (*row["size"], c[:7] + (c[8:11] + [0, 0] if len(c) > 7 else []))


def plates():
    rows = list(SHOTS.values())
    for key, v in [
        ("door", [2.12, 1.63, 0.04, 22.36, 5.91, 0, 70]),
        ("axis", [16.98, 1.63, 0, 23.28, 4.71, 0, 70]),
        ("carving", [19.771, 3.01, 0, 23.37, 4.41, 0, 56]),
        ("oblique", [12.67, 1.63, -4.84, 20.43, 6.2, 0, 72]),
        ("rail", [16.54, 1.63, 1.15, 21, 2.6, 0, 63]),
        ("gallery", [12.41, 1.63, 0, 16.98, 9.7, 4.44, 65]),
    ]:
        rows.append(dict(key=key, camera=v, size=[1120, 760], id="nome", inside=True, walkable=False))
    for r in rows:
        yield r
    for r in rows:
        c = r["camera"]
        night = c[7] if len(c) > 7 else 0
        yield dict(r, camera=c[:7] + [1 - night] + c[8:], key=r["key"] + ("_day" if night else "_night"))


# Identify the source material before atlas batching, then read the
# world coordinates it emitted. No renderer, source files or WebGL needed.
MESH = """
const esbuild=require('esbuild')
const src=`
import * as T from 'three'
import {insideNome} from './web/europe/domes/rome-inside.js'
import {Carving} from './web/europe/domes/stonework.js'
import {regions} from './web/europe/domes/photos.js'
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const emit=Carving.prototype.surface
const found={pier:[],cloth:[],rail:[],icon:[]}
Carving.prototype.surface=function(points,m,...args){
  emit.call(this,points,m,...args)
  if(!['redN','gloriaN','railN','virginN'].includes(m.map))return
  const page=regions[m.map]?.[0]??m.map
  const v=this.batches.get(page+this.level).vertices
  const start=v.length-3*points.length
  const q=points.map((_,j)=>v.slice(start+3*j,start+3*j+3))
  if(m.map==='redN' && q.every(([x,y,z])=>x>19&&x<20&&Math.abs(z)>2.5&&Math.abs(z)<4.1)
      && Math.max(...q.map(p=>p[2]))-Math.min(...q.map(p=>p[2]))>.62)found.pier.push(...q)
  if(m.map==='gloriaN' && q.every(([x,y])=>x>21.34&&x<21.52&&y>1&&y<1.6))found.cloth.push(...q)
  if(m.map==='railN' && q.every(([x])=>x<20.5))found.rail.push(...q)
  if(m.map==='virginN')found.icon.push(...q)
}
insideNome().then(room=>{
  if(!Object.values(found).every(rows=>rows.length&&rows.flat().every(Number.isFinite)))throw Error('missing profile')
  console.log(JSON.stringify(found))
  room.dispose()
})
`
const script=esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,platform:'node',
  write:false,loader:{'.webp':'empty','.bin':'empty'}}).outputFiles[0].text
Function('require',script)(require)
"""


def geometry():
    raw = subprocess.run(["node", "-e", MESH], cwd=ROOT, check=True, stdout=subprocess.PIPE)
    groups = json.loads(raw.stdout)
    out = {}
    for k, v in groups.items():
        pts = np.asarray(v)
        for top in (True, False) if k in ("pier", "icon") else (True,):
            h = (np.max if top else np.min)(pts[:, 1])
            at = pts[np.abs(pts[:, 1] - h) < 1e-5]
            edges = []
            for sign in (-1, 1):
                side = at[at[:, 2] * sign > 0]
                i = (np.argmin if k in ("pier", "rail") else np.argmax)(np.abs(side[:, 2]))
                edges.append(side[i])
            out[k + ("Top" if top else "Foot")] = edges
    return out


# Measured at the registered sizes. Paired left and right inner arrises
# of the pink giant order, the short outer ends of the white altar cloth,
# the gap in the communion rail, and the outline of the dark icon frame.
# An earlier gate and portable furnishings obscure part of the lower view.
TARGETS = {
    0: {
        "pierTop": (250, 157, 776, 167), "pierFoot": (190, 1071, 814, 1075),
        "clothTop": (376, 1053, 622, 1056), "railTop": (441, 1102, 561, 1103),
        "iconTop": (467, 759, 538, 759), "iconFoot": (467, 857, 538, 857),
    },
    1: {
        "pierTop": (70, 150, 431, 150), "pierFoot": (58, 731, 441, 731),
        "clothTop": (176, 725, 327, 725), "iconTop": (229, 542, 272, 542),
        "iconFoot": (229, 605, 272, 605),
    },
    2: {
        "clothTop": (138, 606, 359, 606), "railTop": (200, 642, 302, 642),
        "iconTop": (210, 342, 275, 342), "iconFoot": (210, 439, 275, 439),
    },
    15: {"iconTop": (366, 635, 477, 635), "iconFoot": (366, 769, 477, 769)},
}


def profiles():
    pts = geometry()
    summary = {}
    for i, features in TARGETS.items():
        key = "nomein_" + str(i)
        q = [p for k in features for p in pts[k]]
        d = project(key, q) - np.array(list(features.values())).reshape(-1, 2)
        summary[key] = {
            "points": len(q),
            "radialRmsPx": round(float(np.sqrt((d**2).sum(axis=1).mean())), 3),
            "pairsDeltaPx": dict(zip(features, d.reshape(-1, 4).round(2).tolist())),
        }
    return summary


AREAS = {
    "galleries": [(0, 28, 121, 447), (909, 28, 1000, 447)],
    "piers": [(91, 41, 240, 1070), (777, 41, 914, 1070)],
    "glory": [(365, 545, 639, 962)],
}


def pixels(photos, folder):
    files = {r["id"]: r for r in json.loads((HERE / "photographs.json").read_text())}
    report = {}
    for i in TARGETS:
        key = "nomein_" + str(i)
        w, h = SHOTS[key]["size"]
        a = cv2.resize(read(photos, files[key + "-full"]), (w, h), interpolation=cv2.INTER_AREA)
        f = folder / (key + "-model.jpg")
        b = cv2.imread(str(f if f.is_file() else folder / ("view-" + key + ".jpg")))
        assert b.shape == a.shape
        diff = cv2.absdiff(a, b)
        scores = {"full": round(float(diff.mean()), 3)}
        if i == 0:
            for name, boxes in AREAS.items():
                samples = np.concatenate([diff[y:v, x:u].ravel() for x, y, u, v in boxes])
                scores[name] = round(float(samples.mean()), 3)
        report[key] = scores
    return report


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--plates", action="store_true")
    for item in ("photos", "previous", "renders"):
        cli.add_argument("--" + item, type=Path)
    opt = cli.parse_args()
    if opt.plates:
        print(json.dumps(list(plates()), ensure_ascii=False))
    else:
        out = {"mesh": profiles()}
        for k, d in (("previous", opt.previous), ("current", opt.renders)):
            if d:
                if not opt.photos:
                    cli.error("RGB checks require --photos")
                out[k] = pixels(opt.photos, d)
        print(json.dumps(out, indent=2))
