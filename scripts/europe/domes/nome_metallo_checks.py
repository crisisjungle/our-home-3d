"""Nome dome: compare the extents of two ribs and one exposed field.

Run without options for near/far and geometric checks. --photos DIR
--renders DIR [--previous DIR] adds daytime RGB residuals in the three
panels in the middle of each photograph. The two modelling views and
two independent viewing directions all have different lighting. Do not interpret
these pixel residuals as a measurement of construction tolerances.
"""

import argparse
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from navona_tower_checks import ROOT, VIEWS, project
from nome_metallo import HERE, JASTROW, read

k1, k2, k3, k4 = "d2_10", "d2_3", "m6_1", "px_2"
for filename in ["views.json", "roman_stations.json"]:
    for row in json.loads((HERE / filename).read_text()):
        if row["key"] in {k1, k2, k3, k4, "m6_4", "d2_6"}:
            VIEWS[row["key"]] = (*row["size"], row["camera"][:7])

# scales, crop x and y origin in raw pixels, primary sector index
ORIGIN = {k1: (2, 444, 802, 5), k2: (4, 1130, 878, 4), k3: (2, 243, 542, 4), k4: (4.75, 2911, 472, 5)}
# exposed sheet at left, inner left arris, inner right arris, exposed right
TRACES = {
    k1: np.array(
        [
            [545, 218, 338, 591, 706],
            [504, 221, 343, 586, 700],
            [456, 228, 346, 584, 695],
            [409, 235, 352, 581, 689],
            [363, 243, 363, 577, 679],
            [320, 256, 373, 575, 672],
            [281, 274, 382, 571, 663],
            [240, 289, 392, 567, 652],
            [205, 313, 404, 559, 635],
            [175, 335, 414, 555, 620],
            [150, 358, 421, 550, 608],
            [126, 383, 426, 547, 594],
        ]
    ),
    k2: np.array(
        [
            [574, 276, 424, 731, 884],
            [518, 288, 428, 729, 879],
            [463, 294, 431, 727, 870],
            [407, 303, 443, 723, 865],
            [357, 319, 451, 719, 850],
            [310, 327, 458, 713, 838],
            [260, 348, 470, 707, 826],
            [216, 368, 480, 701, 810],
            [176, 389, 491, 695, 797],
            [138, 418, 510, 690, 776],
            [102, 452, 530, 684, 752],
            [81, 478, 547, 680, 738],
        ]
    ),
    k3: np.array(
        [
            [494, 378, 519, 807, 972],
            [443, 389, 525, 806, 967],
            [393, 399, 530, 804, 960],
            [350, 411, 537, 803, 948],
            [308, 428, 546, 800, 937],
            [268, 450, 563, 798, 922],
            [233, 474, 578, 795, 905],
            [202, 495, 592, 790, 889],
            [171, 526, 615, 787, 865],
            [148, 553, 634, 783, 845],
        ]
    ),
    # Hałun, 2014. These sections were taken after the leadwork was
    # fixed. Stop short of both the foreshortened crown and the plinth.
    k4: np.array(
        [
            [650, 290, 395, 594, 689],
            [615, 293, 395, 593, 687],
            [575, 296, 396, 592, 684],
            [540, 299, 400, 589, 678],
            [495, 304, 403, 584, 671],
            [462, 311, 406, 580, 663],
            [425, 321, 411, 573, 651],
            [395, 333, 417, 566, 641],
            [360, 347, 427, 557, 625],
            [329, 365, 438, 546, 610],
        ]
    ),
}

# Rows were read at full source size in the three daylight views and in
# the 3840 px dusk study. These rectangles sample the same location on
# either side of a change. The facade and windows are excluded.
REGIONS = {
    k1: [(230, 251, 221, 287), (443, 522, 158, 339), (674, 740, 210, 330)],
    k2: [(271, 319, 228, 306), (532, 663, 113, 302), (865, 950, 207, 309)],
    k3: [(394, 416, 277, 321), (626, 762, 179, 279), (972, 1004, 246, 308)],
    k4: [(277, 309, 356, 431), (439, 531, 353, 467), (651, 686, 399, 486)],
}


# Left and right limits of the central dark oculus. For the two street
# photos not used in the section fit, keep the measured diameter even
# though the window axes differ by 135 degrees.
SPAN = {
    # sector, raw-to-screen scale, left/right x in raw source pixels
    k1: (5, 2, 877, 950),  # y=1256
    k2: (4, 4, 1668, 1754),  # y=1336 on the 3840 px copy
    k3: (4, 2, 864, 947),  # y=933
    k4: (5, 4.75, 3372, 3433),  # y=1037
    "m6_4": (3, 2, 970, 1028),  # y=234
    "d2_6": (6, 4388 / 960, 2594, 2638),  # y=1487
}


# Centre of ledge. In each photograph the first line is the lead edge
# of the dome. Below it are the top and bottom of the stained frieze.
LEDGE = {k1: [1376, 1420, 1463], k2: [1478, 1531, 1578], k3: [1055, 1100, 1138], k4: [1142, 1178, 1214]}


def ledge_errors(key, pts):
    d = project(key, pts)[:, 1] - np.array(LEDGE[key]) / ORIGIN[key][0]
    # Compare the two drops and show the separate signed error of
    # the lip. A shift in camera elevation would change the latter.
    return {
        "heightRmsPx": round(float(np.sqrt(np.mean(np.diff(d) ** 2))), 3),
        "lipOffsetPx": round(float(d[0]), 3),
    }


def ledge(stations):
    result = {}
    for key in LEDGE:
        sector = ORIGIN[key][3]
        angle = sector * np.pi / 4
        previous = np.array(
            [
                [-7.09 + r * np.cos(angle), y, 65.7 + r * np.sin(angle)]
                for y, r in [(28.481, 10.661), (27.991, 11.72 * 0.991), (27.251, 11.72)]
            ]
        )
        current = np.array([stations[str(sector) + label] for label in ["lip", "top", "foot"]])

        old, now = ledge_errors(key, previous), ledge_errors(key, current)
        assert now["heightRmsPx"] < old["heightRmsPx"]
        result[key] = {"old": old, "current": now}
    return result


def actual():
    code = """
const esbuild=require('esbuild')
const src=`
import {Carving} from './web/europe/domes/stonework.js'
import {leadRoof} from './web/europe/domes/nome-lead.js'
import {dormers} from './web/europe/domes/nome-dormers.js'
import {nomeLantern} from './web/europe/domes/nome-lantern.js'
import {marianCupola} from './web/europe/domes/marian-cupola.js'
function collect(far){
 const output={}
 for(const [key,draw] of Object.entries({leadRoof,dormers,nomeLantern,marianCupola})){
   const b=new Carving()
   draw(b,far)
   const result=output[key]={vmin:100,vmax:-1,triangles:0,borders:{},openings:{},rim:{}}
   for(const {map,level,vertices,indices,uvs,colors} of b.batches.values()){
     if(![vertices,uvs,colors].every(a=>a.every(Number.isFinite)))throw Error('NaN '+key)
     if(map==='nomeMetallo'&&uvs.some(v=>v<0||v>1))throw Error('UV '+key)
     result.triangles+=indices.length/3
     if(key==='marianCupola')for(let i=0;i<indices.length;i+=3){
       const a=indices[i]*3,p=indices[i+1]*3,q=indices[i+2]*3
       const u=[0,1,2].map(k=>vertices[p+k]-vertices[a+k])
       const v=[0,1,2].map(k=>vertices[q+k]-vertices[a+k])
       const area=Math.hypot(...u.map((h,k)=>h*v[(k+1)%3]-v[k]*u[(k+1)%3]))/2
       if(!(area>1e-12))throw Error('invalid triangle '+key+' '+map+' '+i)
     }
     for(let j=0;j<vertices.length;j+=3){
       const y=vertices[j+1]
       result.vmin=Math.min(y,result.vmin)
       result.vmax=Math.max(y,result.vmax)
       if(key==='marianCupola'&&level===0&&y>26.6&&y<28.49){
         const x=vertices[j]-12.41,z=vertices[j+2]
         const angle=Math.atan2(z,x)*4/Math.PI,sector=Math.round(angle)
         if(Math.abs(sector-angle)<1e-7){
           const label=map==='nomeMetallo'&&y<28?(y<27?'foot':'top'):
             Math.abs(y-28.481)<1e-6&&Math.abs(Math.hypot(x,z)-10.661)<.001?'lip':''
           if(label)result.rim[(sector+8)%8+label]=[x-7.09,y,z+65.7]
         }
       }
       if(map!=='nomeMetallo'||level!==0)continue
       const u=uvs[j/3*2]*2048,v=uvs[j/3*2+1]
       if(key==='dormers'&&!far&&Math.abs(y-30.958)<1e-6&&u<512){
         const offset=(u-12)*219/488-110
         if(Math.abs(Math.abs(offset)-43)<1e-4){
           const x=vertices[j]-12.41,z=vertices[j+2],r=Math.hypot(x,z)
           const sector=(Math.round(Math.atan2(z,x)*4/Math.PI)+8)%8
           const id=sector+(offset<0?'L':'R')
           const prev=result.openings[id]
           if(!prev||prev.r<r)result.openings[id]={r,pt:[x-7.09,y,z+65.7]}
         }
       }
       if(key!=='leadRoof')continue
       const tile=Math.floor(u/352)
       const side=u%352
       if(tile>3||(side!==12&&side!==340)) continue
       const tag=String(tile+3)+(side===12?'L':'R')
       const section=result.borders[tag]||(result.borders[tag]={})
       section[v]=[vertices[j]-19.5,y,vertices[j+2]+65.7]
     }
   }
 }
 return output
}
console.log(JSON.stringify([collect(false),collect(true)]))
`
const script=esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,platform:'node',write:false,loader:{'.webp':'empty'}}).outputFiles[0].text
Function('require',script)(require)
"""
    near, far = json.loads(
        subprocess.run(["node", "-e", code], cwd=ROOT, check=True, capture_output=True).stdout
    )
    profiles = []
    for group, steps in [(near, 29), (far, 8)]:
        assert abs(group["nomeLantern"]["vmax"] - 52) < 0.002
        assert group["nomeLantern"]["vmin"] < group["leadRoof"]["vmax"]
        assert group["dormers"]["vmin"] < 28.68 and group["dormers"]["vmax"] > 32
        borders = group["leadRoof"].pop("borders")
        edges = {k: np.array([v[q] for q in sorted(v, key=float)]) for k, v in borders.items()}
        assert len(edges) == 8 and all(a.shape == (steps, 3) for a in edges.values())
        profiles.append(edges)
    for key, pts in profiles[0].items():
        assert np.allclose(pts[::4], profiles[1][key])
    counts = {
        name: {k: v["triangles"] for k, v in group.items()} for name, group in [("near", near), ("far", far)]
    }
    openings = near["dormers"]["openings"]
    assert len(openings) == 16
    diameters = {}
    for key, (sector, s, l, r) in SPAN.items():
        points = np.array([openings[str(sector) + side]["pt"] for side in "LR"])
        left, right = project(key, points)
        seen = (r - l) / s
        estimate = np.linalg.norm(right - left)
        diameters[key] = {
            "observedPx": round(seen, 3),
            "modelPx": round(float(estimate), 3),
            "residualPx": round(float(estimate - seen), 3),
        }
    assert max(abs(m["residualPx"]) for m in diameters.values()) < 2
    for key, pt in far["marianCupola"]["rim"].items():
        assert np.allclose(pt, near["marianCupola"]["rim"][key])
    return profiles[0], counts, diameters, ledge(near["marianCupola"]["rim"])


def former():
    # Prior mesh sampled exactly as built, including 22 chord segments.
    t = np.linspace(0, 1, 23)
    theta = np.arccos(3.065 / 10.347)
    r = 10.347 * np.cos(theta * t)
    y = 28.472 + (38.821 - 28.472) * np.sin(theta * t) / np.sin(theta)
    half = np.pi / 8 - (0.866 - 0.486 * t) / r
    edges = {}
    for i in (3, 4, 5, 6):
        for side, sign in [("L", 1), ("R", -1)]:
            a = i * np.pi / 4 + sign * half
            edges[f"{i}{side}"] = np.c_[-7.09 + r * np.cos(a), y, 65.7 + r * np.sin(a) * 1.032]
    return edges


def geometry(key, edges):
    scale, x, y, sector = ORIGIN[key]
    ids = [f"{sector + 1}R", f"{sector}L", f"{sector}R", f"{sector - 1}L"]
    marks = TRACES[key]
    traces = []
    for side in ids:
        screen = project(key, edges[side]) * scale - [x, y]
        traces.append(np.interp(marks[:, 0], screen[::-1, 1], screen[::-1, 0]))
    d = (np.column_stack(traces) - marks[:, 1:]) / scale

    def rms(v):
        return round(float(np.sqrt(np.mean(v**2))), 3)

    return {
        "ribWidthPx": rms(d[:, [1, 3]] - d[:, [0, 2]]),
        "fieldWidthPx": rms(d[:, 2] - d[:, 1]),
        "edgePx": rms(d),
    }


def photometry(key, image, folder):
    files = [
        folder / "comparisons" / (key + "-model.jpg"),
        folder / (key + "-model.jpg"),
        folder / ("view-" + key + ".jpg"),
    ]
    path = next((f for f in files if f.exists()), None)
    if not path:
        raise FileNotFoundError(f"No render of {key} under {folder}")
    render = cv2.imread(str(path))
    _, x, y, _ = ORIGIN[key]
    render = cv2.resize(render, image.shape[1::-1], interpolation=cv2.INTER_LINEAR)
    values = []
    for l, r, top, bottom in REGIONS[key]:
        box = np.s_[y + top : y + bottom, x + l : x + r]
        values.append(float(cv2.absdiff(image[box], render[box]).mean()))
    return {
        "rgbMaeByRegion": np.round(values, 2).tolist(),
        "meanOfRegions": round(float(np.mean(values)), 2),
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--photos", type=Path)
    p.add_argument("--renders", type=Path)
    p.add_argument("--previous", type=Path)
    a = p.parse_args()
    if (a.renders or a.previous) and not a.photos:
        p.error("RGB comparisons also require --photos")
    old = former()
    now, counts, diameters, eaves = actual()
    sources = {s["id"]: s for s in json.loads((HERE / "photographs.json").read_text())}
    result = {"triangles": counts, "oculi": diameters, "ledge": eaves}
    for key, src in [
        (k1, JASTROW),
        (k2, sources["d2_3-3840"]),
        (k3, sources["m6_1-full"]),
        (k4, sources["px_2-raw"]),
    ]:
        after = geometry(key, now)
        before = geometry(key, old)
        marks = {"sections": len(TRACES[key]), "old": before, "current": after}
        assert all(v < before[k] for k, v in after.items())
        if a.photos:
            photo = read(a.photos, src)
            for k, folder in [("previousRGB", a.previous), ("currentRGB", a.renders)]:
                if folder:
                    marks[k] = photometry(key, photo, folder)
        result[key] = marks
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
