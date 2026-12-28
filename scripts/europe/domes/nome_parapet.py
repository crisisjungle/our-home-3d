"""Nome diagonal terrace. Measure visible cross sections of the generated
exterior, using the fixed gallery cameras. Raw annotations are dark grooves
between balusters. Only spacing is compared, not absolute camera centring.
The third photo is withheld from the spacing and the shape fit.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image

from navona_tower_checks import ROOT, VIEWS, project

HERE = Path(__file__).parent
# Opposite sides of the portal. Sector, raw JPEG row, raw x positions, RGB boxes.
READINGS = {
    "d2_10": (5, 2097, [833,849,865,881,897,912,928,943,959], [(350,1012,555,1105)]),
    "m6_4": (3, 778, [1040,1057,1076,1093], [(398,348,635,446)]),
    "m6_1": (5, 1836, [341,351,360,370,382], [(126,882,240,965),(591,855,829,970)]),
}
DISTANCE = (12.38 + 13.18 / 2) / np.sqrt(2)


def mesh():
    # Stop just before creating the distant proxy and the browser materials.
    runner = """
const src=`
import {Carving} from './web/europe/domes/stonework.js'
import {createNome} from './web/europe/domes/baroque.js'
const done=Symbol()
Carving.prototype.distant=function(){
  const faces=[]
  for(const {vertices:p,indices:id,uvs,colors} of this.batches.values()){
    if(![p,uvs,colors].every(a=>a.every(Number.isFinite))) throw Error('invalid mesh')
    for(let i=0;i<id.length;i+=3){
      const points=id.slice(i,i+3).map(j=>p.slice(j*3,j*3+3))
      if(points.some(q=>q[1]<15.6)&&points.some(q=>q[1]>13.55)) faces.push(points)
    }
  }
  process.stdout.write(JSON.stringify(faces))
  throw done
}
try{createNome()}catch(e){if(e!==done)throw e}
`
const code=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},
 platform:'node',bundle:true,loader:{'.webp':'empty','.bin':'empty'},write:false}).outputFiles[0].text
Function('require',code)(require)
"""
    return np.asarray(json.loads(subprocess.check_output(["node", "-e", runner], cwd=ROOT)))


def strips(triangles, sector, height):
    """Union of opaque triangle intersections along the width of a diagonal."""
    a = sector * np.pi / 4
    x,y,z = (triangles - [12.41, 0, 0]).transpose(2,0,1)
    u, r = x*np.sin(a)-z*np.cos(a), x*np.cos(a)+z*np.sin(a)-DISTANCE
    mask = (r.min(1)>-.61) & (r.max(1)<.94) & (y.min(1)<height) & (y.max(1)>height)
    v, t = u[mask], y[mask]-height
    j,k = np.where((t<0) != (np.roll(t,1,axis=1)<0))
    f = t[j,k]/(t[j,k]-t[j,k-1])
    cuts = ((1-f)*v[j,k]+f*v[j,k-1]).reshape(-1,2)
    result = []
    for left,right in sorted(map(sorted,cuts)):
        if right < -2.88 or left > 2.88:
            continue
        if result and left <= result[-1][1]+1e-7:
            result[-1][1] = max(result[-1][1], right)
        else:
            result.append([left, right])
    assert len(result)==15, (sector,height,result)
    spans = np.array(result)
    assert np.array_equal(np.flatnonzero(spans[:,1]-spans[:,0]>.55),[2,12])
    assert (spans[1:,0]-spans[:-1,1]).min() > .009
    return spans.mean(1)[3:12]


def pitch(key, sector, centers, depth, level):
    a = sector*np.pi/4
    r = DISTANCE+depth
    xyz = np.c_[-7.09+r*np.cos(a)+centers*np.sin(a), centers*0+level,
                65.7+r*np.sin(a)-centers*np.cos(a)]
    return np.diff(project(key,xyz)[:,0]).mean()


def check(sources, compare):
    triangles = mesh()
    archive = {r["id"]:r for r in json.loads((HERE/"photographs.json").read_text())}
    for fn in ("views.json","roman_stations.json"):
        for q in json.loads((HERE/fn).read_text()):
            if q["key"] in READINGS:
                VIEWS[q["key"]] = (*q["size"],q["camera"][:7])
    for sector in (3,5):
        for height in np.linspace(13.89,14.852,55):
            strips(triangles,sector,height)
    print("2 faces, 110 horizontal sections with 13 turned stones and 2 piers")
    for key,(sector,row,marks,boxes) in READINGS.items():
        if sources:
            name = key+"-full"
            p = sources/(name+".jpg")
            assert hashlib.sha256(p.read_bytes()).hexdigest()==archive[name]["sha256"]
            print(key,"row",row,"luminance",np.asarray(Image.open(p).convert("L"))[row,marks])
        observed = np.polyfit(np.arange(len(marks)),np.array(marks)*.5,1)[0]
        old_width = (12.38 - 13.18/2)*np.sqrt(2)
        previous = (np.arange(10)-4.5)*old_width/round(old_width*1.92)
        old = pitch(key,sector,previous,.18,14.)
        current = pitch(key,sector,strips(triangles,sector,14.33),.141,14.33)
        assert abs(current-observed) < abs(old-observed)
        print(f"{key}: photo {observed:.2f}, earlier {old:.2f}, now {current:.2f} px")
        if compare:
            ref = ROOT/"web/europe/photographs/loreto"/(key+".webp")
            for rect in boxes:
                def patch(path):
                    return np.asarray(Image.open(path).convert("RGB").crop(rect),float)
                print(rect,*[round(np.abs(patch(d/(key+"-model.jpg"))-patch(ref)).mean(),2)
                             for d in compare])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sources", type=Path)
    parser.add_argument("--compare", type=Path, nargs=2, metavar=("BEFORE", "AFTER"))
    args = parser.parse_args()
    check(args.sources, args.compare)
