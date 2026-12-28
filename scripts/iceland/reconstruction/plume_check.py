"""Diagnose aeration & depth in Filippo's upper fall from the measured frames.

Luma thresholds are fixed in sRGB, not masks from the game. Dark rock and
motion blur both affect the counts. The original was used for tuning and
this is a photographic comparison, not a flow-meter measurement.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from jets_motion import frames
from jets_camera import AIR, CLIPS

BOX = {
    "throat": (149, 488, 192, 503),
    "shoulder": (155, 510, 229, 523),
    "apron": (174, 544, 244, 568),
    "blind": (167, 574, 213, 598),
    "boil": (231, 597, 279, 616),
    "wake": (270, 612, 339, 633),
    "downstream": (343, 615, 391, 657),
    "lee": (267, 653, 334, 679),
    "south": (65, 593, 127, 624),
    "tendril": (18, 583, 45, 626),
}
ROOT = Path("jets14")


def metrics(label):
    is_ref = label == "ref"
    path = AIR / "clips" / CLIPS["Filippo"] if is_ref else ROOT / label / "Filippo/survey.mp4"
    # Stabilize directly to frame 30. The previous registration on
    # selected static points saved similarity errors, not the transforms.
    x0,y0,x1,y1 = (15, 464, 406, 698)
    pictures=[]
    seq=frames(path,600,800)
    for pic in seq:
        pictures.append(pic[2*y0:2*y1,2*x0:2*x1].copy())
    q=pictures[30]
    mask = np.zeros_like(q)
    for x,y,w,h in [(81,474,70,41),(116,524,46,39),(330,484,68,69),(44,645,16,33),(170,617,44,27)]:
        mask[(y-y0)*2:(y-y0+h)*2,(x-x0)*2:(x-x0+w)*2] = 255
    pts=cv2.goodFeaturesToTrack(q,maxCorners=300,qualityLevel=.013,minDistance=9,mask=mask).reshape(-1,2)
    data=[]
    for pic in pictures[:108]:
        if is_ref:
            target, ok, err = cv2.calcOpticalFlowPyrLK(q,pic,pts,None,winSize=(23,23),maxLevel=2)
            good=(ok.ravel()>0)&(err.ravel()<14)
            m, keep=cv2.estimateAffinePartial2D(pts[good],target[good],method=cv2.RANSAC,ransacReprojThreshold=1.79)
            if keep.sum()<18:
                raise ValueError("Not enough static corners")
            pic=cv2.warpAffine(pic,m,(q.shape[1],q.shape[0]),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
        data.append(cv2.resize(pic,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
    scores={}
    seq=np.stack(data).astype("f")
    for region,(x,y,w,h) in BOX.items():
        z=seq[:,y-y0:h-y0,x-x0:w-x0]
        scores[region]=np.round([z.mean(),z.std(),(z>140).mean(),(z>180).mean(),z.std(0).mean()],4).tolist()
    stats={"source":str(path),"frames":len(seq),"columns":["mean","sd","over140","over180","temporalSD"],"scores":scores}
    (ROOT/f"data/{label}-foam.json").write_text(json.dumps(stats,indent=2)+"\n")
    return scores


if __name__=="__main__":
    tables={}
    for label in sys.argv[1:]:
        log=ROOT/f"data/{label}-foam.json"
        tables[label]=metrics(label) if not log.exists() else json.loads(log.read_text())["scores"]
    for region in BOX:
        print(region," | ".join("%3d %3.0f %3.0f %4.1f"%(a[0],100*a[2],100*a[3],a[4])
              for a in (s[region] for s in tables.values())))

