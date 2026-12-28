#!/usr/bin/env python3
"""Calibrated sparse control for side relief. Requires pycolmap 4.2.1.
Build in an empty external working directory with da*.jpg originals, i.e.
cd /.../europe/milan/choirWalls
python /.../scripts/europe/ambulatory/resect.py S 195 196 197 198 199
python /.../scripts/europe/ambulatory/resect.py N 127 128 129 130 131
The two-view low relief solution in sfN/model/1 is degenerate. Never
use the small error on those nearly coincident viewpoints as precision.
"""
import sys,json,os
from pathlib import Path
import numpy as np
from PIL import Image
import pycolmap as pc,cv2 as cv
side=sys.argv[1]
loc=Path('sf'+side);imgs=loc/'src';out=loc/'model';db=loc/'sparse.db'
for d in imgs,out:d.mkdir(exist_ok=True,parents=True)
files=sorted(Path().glob('da*.jpg'))
focals={}
for f in files:
 k=int(f.stem[2:])
 if k not in [int(v) for v in sys.argv[2:]]:continue
 a=cv.imread(str(f),0)
 if a is None:continue
 focal=Image.open(f).getexif().get_ifd(34665).get(37386,18)
 w,h=Image.open(f).size
 g=cv.createCLAHE(2.35,(14,14)).apply(a)
 cv.imwrite(str(imgs/f),g,[cv.IMWRITE_JPEG_QUALITY,96])
 focals[f.name]=2048*float(focal)/22.7
if not db.exists():
 opt=pc.ImageReaderOptions(camera_model="SIMPLE_RADIAL")
 fe=pc.FeatureExtractionOptions(num_threads=3)
 fe.sift.max_num_features=7100
 fe.sift.peak_threshold=.004
 pc.extract_features(db,imgs,camera_mode=pc.CameraMode.PER_IMAGE,reader_options=opt,extraction_options=fe,device=pc.Device.cpu)
 cc=pc.Database.open(db)
 for im in cc.read_all_images():
  cam=cc.read_camera(im.camera_id)
  cam.focal_length=focals[im.name];cam.has_prior_focal_length=True
  cc.update_camera(cam)
 cc.close()
 ma=pc.FeatureMatchingOptions(num_threads=3,guided_matching=True)
 ma.sift.max_ratio=.814
 pc.match_exhaustive(db,matching_options=ma,device=pc.Device.cpu)
opt=pc.IncrementalPipelineOptions(num_threads=3,random_seed=26)
opt.min_model_size=3;opt.min_num_matches=17;opt.max_model_overlap=2
opt.mapper.init_min_num_inliers=31
opt.mapper.init_min_tri_angle=4
opt.mapper.abs_pose_min_num_inliers=18
opt.mapper.abs_pose_min_inlier_ratio=.136
opt.mapper.abs_pose_max_error=5
result=pc.incremental_mapping(db,imgs,out,options=opt)
for k,r in result.items():
 print('model',k,len(r.points3D),r.compute_mean_reprojection_error())
 for im in r.images.values():print(im.name,im.num_points3D,focals[im.name],im.camera.params.round(3),im.projection_center().round(3))

def references(path):
    p=Path(path)
    return {int(k):v for p in json.loads((p/'vestry.json').read_text()) for k,v in p['frames'].items()}
def triangulate(model,poses):
    stations=[]
    order=[]
    for id,im in model.images.items():
        key=int(im.name.replace('da','').replace('.jpg',''))
        if key not in poses:continue
        cam=poses[key]
        c=np.array(cam['centre'])
        o=float(cam['width'])/im.camera.width
        px=np.asarray([pt.xy for pt in im.points2D])*o
        du,dv,k=cam['lens']
        a=(px-[cam['width']/2+du,cam['height']/2+dv])/[cam['f'],-cam['f']]
        b=a
        for _ in range(5):b=a/(1+k*(b*b).sum(axis=1,keepdims=True))
        ray=np.c_[b,-np.ones(len(b))]@np.reshape(cam['basis'],(3,3))
        d=ray/np.linalg.norm(ray,axis=1,keepdims=True)
        stations.append((key,c,d,cam['f']))
        order.append(id)
    result=[]
    for idx,pt in model.points3D.items():
        sel=[(order.index(el.image_id),el.point2D_idx) for el in pt.track.elements if el.image_id in order]
        if len(sel)<2:continue
        C=np.array([stations[i][1] for i,p in sel])
        D=np.array([stations[i][2][p] for i,p in sel])
        F=np.array([stations[i][3] for i,p in sel])
        base=np.max(np.linalg.norm(D-D.mean(axis=0),axis=1))
        if base<.115:continue
        A=np.eye(3)-np.einsum('ij,ik->ijk',D,D)
        r=np.linalg.solve(A.sum(axis=0),np.einsum('ijk,ik->j',A,C))
        dist=np.linalg.norm(r-C,axis=1)
        perp=np.linalg.norm(np.cross(r-C,D),axis=1)
        err=np.mean(perp*F/dist)
        if err<5.1 and .0<r[2]<.68:result.append([*r,err,len(sel),base])
    return np.asarray(result)

if side not in ('N','S'):
    print('Use monumentCloud.py for the other wall frames.')
    sys.exit(0)
here=Path(__file__).resolve().parent
frames=references(here)
a=triangulate(pc.Reconstruction(out/'0'),frames)
np.savetxt(here/('relief'+side+'.csv'),a,fmt=['%.4f','%.4f','%.4f','%.3f','%d','%.4f'],delimiter=',',header='u metres,y metres,projection metres,pixel error,views,angular span')
print(side,len(a))
