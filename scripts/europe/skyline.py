"""Plane fitting for the moving southern panorama. Run after tracking.py.
The polys are control points picked on frame 118 of Mixkit 44880 (1024x576).
They select surfaces of the actual 2023 IPR scan. Reconstruct the corresponding
planes from projective depth. Do not copy source video into the scene.
"""
import json,cv2 as cv,numpy as np
from tracking import (here,depthmap,forward,params,up,right,ray,project)
z=depthmap()
# left-to-right edges of each measured plane and a conservative depth gate.
# Store values three orders larger than disparity for numerical conditioning.
regions={
 'near':([654,471,1050,512,1038,585,522,586],[97,121]),
 'left':([209,480,334,505,221,578,46,565],[138,155]),
 'mid':([299,522,459,546,429,588,203,580],[96,106]),
 'red':([412,497,615,519,549,551,373,525],[115,137]),
 'black':([366,432,437,430,474,505,330,495],[136,145]),
 'farLeft':([14,330,155,328,159,375,0,381],[348,372]),
 'farLeftB':([158,331,324,326,396,371,162,380],[347,399]),
 'wallLeft':([3,385,161,381,159,468,0,469],[347,359]),
 'wallLeftB':([162,383,361,370,343,459,163,468],[348,380]),
 'gold':([419,349,547,350,540,406,382,394],[339,353]),
 'redTop':([553,368,705,368,709,406,546,397],[333,349]),
 'cream':([366,408,686,408,684,464,363,466],[332,349]),
 'white':([789,423,968,422,969,484,777,461],[266,273]),
}
results={}
def solve(name,pts,thresholds):
    mask=np.zeros(z.shape,np.uint8)
    cv.fillPoly(mask,[np.array(pts).reshape(-1,2).astype(np.int32)*2],1)
    y,x=np.nonzero((mask==1)&(z>1/thresholds[1])&(z<1/thresholds[0]))
    target=z[y,x]*1000
    design=np.stack([x*.5-512,y*.5-288,np.ones(len(y))],axis=1)
    inliers=np.ones(len(x),bool)
    for l in range(5):
        k=np.linalg.lstsq(design[inliers],target[inliers],rcond=None)[0]
        depth=1000/(design@k)
        err=np.abs(depth-1000/target)
        inliers=(err<max(.14,np.median(err)*1.88))
    corners=np.array(pts).reshape(-1,2)
    phi=lambda uv:1000/((uv-[512,288])@k[:2]+k[2])
    print(name, 'depths', *(round(v,1)for v in phi(corners)), 'fit %2.2f m'%np.median(err),'inliers',int(inliers.sum()),'/',len(x))
    results[name]=list(k.round(9))
for name,(pts,lim) in regions.items():solve(name,pts,lim)
cores=[
 (106,518),(135,512),(193,482),(235,480),(303,513),(334,493),(348,508),(415,488),(490,508),(536,468),
 (586,463),(586,506),(451,532),(514,534),(691,464),(777,473),(938,488),(992,490),(425,358)]
out=[]
for x,y in cores:
    a=z[2*y-7:2*y+8,2*x-6:2*x+7]
    d=float(np.round(1/np.median(a),3));out.append([x,y,d])
print('stacks',out)
(here.parents[1]/'web/europe/fabric/planes.json').write_text(json.dumps({'planes':results,'stacks':out},indent=2)+'\n')
