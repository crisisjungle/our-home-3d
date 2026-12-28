"""Generate Three.js inspection cameras from measured ENU projection matrices.

The two new clips enter via resection against a *fixed* SfM reconstruction.
They are not part of the baseline bundle, terrain textures or splat fitting.
Selected views informed local features such as the two road junctions.
Do not claim the whole region is held out from all visual adjustment.
The inspection camera, including its roll, applies to any build of the game.
"""
import json
from pathlib import Path
import numpy as np


def pose(row):
    p = np.array(row["M"])
    centre = np.array(row["centre"])
    axis = p[2,:3]
    assert abs(np.linalg.norm(axis)-1.) < 1.e-7
    right = p[0,:3]-1200.*axis
    f = np.linalg.norm(right)
    horizon = np.cross(axis,[0.,0.,1.])
    horizon /= np.linalg.norm(horizon)
    up = np.cross(horizon,axis)
    roll = np.arctan2(right @ up,right @ horizon)
    values = np.r_[centre,centre+650.*axis,np.degrees(2.*np.arctan(675./f)),roll]
    return np.round(values,8).tolist()


def assemble(directory):
    data = Path("work/sfm/metric.json")
    flights = json.loads(data.read_text())["views"]
    poses = {}
    for k in (20,24):
        flights.extend(json.loads((directory / f"c{k}.json").read_text()))
    for group in ("caio","caio2","caio20","caio24"):
        track = []
        for row in sorted(flights,key=lambda r:r["name"]):
            name = Path(row["name"]).stem
            if not name.startswith(group+"_"):
                continue
            camera = pose(row)
            poses[name] = [camera,camera,2]
            poses[name+"Fall"] = [camera,camera,3]
            track.append(camera)
        poses[group] = [track[0],track[-1],2,track]
        poses[group+"Fall"] = [track[0],track[-1],3,track]
        print(group,len(track),"samples",len(track)-1,"intervals",track[0])
    return poses


if __name__=="__main__":
    directory = Path("refs/air14/data")
    path = Path("work/holdout.json")
    path.write_text(json.dumps(assemble(directory),separators=(",",":"))+"\n")
