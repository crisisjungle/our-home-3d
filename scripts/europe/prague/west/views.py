"""Fit the western frontage at 960 px, with matched floor and eye levels.

Run from the Prague photo cache holding stern/ and west/. The .webp
proofs are written to the requested output directory only. The mast
tips on S23 are clipped. Use the visible gold balls instead.
"""
import argparse
import json
from pathlib import Path
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
import letenska as junction
from mala_terrain import patch
from vitus_west_match import rotation,project
from photographs import BOOK,source

# Surveyed pier and tower positions, followed by the photographic
# cornice, lantern and gable controls. Last two columns are pixels.
PTS=np.float64([
 [-559.908,16.27,-233.616,118,507],
 [-558.459,16.27,-233.432,152,507],
 [-555.126,16.19,-233.053,221,508],
 [-552.704,16.17,-232.771,281,509],
 [-547.478,16.14,-232.208,395,509],
 [-544.548,16.13,-232.047,464,509],
 [-541.279,16.15,-231.912,535,509],
 [-540.111,16.15,-231.86,564,509],
 [-536.867,16.14,-231.691,636,509],
 [-535.682,16.14,-231.663,663,509],
 [-532.441,16.13,-231.514,736,510],
 [-531.275,16.13,-231.472,764,510],
 [-527.998,16.12,-231.358,831,510],
 [-526.10,34.35,-231.4,865,112],
 [-563.85,34.35,-234.4,37,113],
 [-526.10,39.29,-231.4,865.4,16.1],
 [-563.85,39.29,-234.4,39.5,14.1],
 [-526.119,17.69,-230.174,887.8,474.6],
 [-558.459,13.895,-233.432,152,567],
 [-555.126,13.692,-233.053,221,569],
 [-552.704,13.498,-232.771,281,576],
 [-547.478,13.15,-232.208,395,579],
 [-544.548,12.927,-232.047,464,583],
 [-541.279,12.725,-231.912,535,587],
 [-540.111,12.642,-231.86,564,590],
 [-536.867,12.448,-231.691,636,596],
 [-535.682,12.368,-231.663,663,596],
 [-532.441,12.131,-231.514,736,599],
 [-531.275,12.101,-231.472,764,601],
 [-545.231,33.432,-231.928,448,126],[-545.202,35.837,-232.469,448,72],
 [-526.1,37.813,-231.4,865,45],[-563.85,37.813,-234.4,39,44],
 [-525.15,17.68,-231.054,901,474],[-527.399,17.69,-230.381,857,475],
])

def smir23():
    p0=np.array([-546.,14.115,-207.,1.653,.015,0.,570.,547.])
    frame=(960,641)
    def residual(p):
        delta=project(p,frame,PTS[:,:3])-PTS[:,3:]
        # The street corner of #75652 is a strong depth constraint.
        # A fit to the nearly coplanar facade alone occludes a turret.
        edge=project(p,frame,[[-558.9,16.,-226.3],[-558.9,31.,-226.3]])[:,0]-25
        return np.r_[delta.ravel(),edge,(p-p0)/[4,.57,7,.14,.057,.01,138,53]*1.9]
    p=least_squares(residual,p0,loss='soft_l1',f_scale=4.).x
    d=np.linalg.norm(project(p,frame,PTS[:,:3])-PTS[:,3:],axis=1)
    return p,frame,d


# Interior S29. Lower points only. Four of the jamb records have
# impost elevations, so their floor heights are taken from the terrain.
INTERIOR=np.array([
    [-540.135,12.98,-237.016,135.,975.],
    [-538.690,12.85,-236.932,293.,924.],
    [-537.062,12.8,-237.136,369.,870.],
    [-537.035,12.74,-236.645,432.,877.],
    [-535.135,12.75,-236.483,519.,830.],
    [-536.793,0,-233.276,915.,932.],
    [-535.635,0,-233.224,908.,901.],
    [-532.374,0,-233.078,894.,839.],
    [-531.224,0,-233.014,892.,823.],
    [-540.116,12.99,-237.321,85.,965.],
    [-532.172,12.76,-236.962,556.,780.],
])


def smir29():
    points=INTERIOR.copy()
    points[5:9,1]=patch().sample(points[5:9,[0,2]])
    frame=(960,1280)
    p0=np.array([-544.25,14.59,-233.98,2.83,-.015,0,1028.,640])
    def residual(p):
        delta=project(p,frame,points[:,:3])-points[:,3:]
        return np.r_[delta.ravel(),(p-p0)/[2,.31,.7,.15,.036,.017,93,41]*5]
    p=least_squares(residual,p0,loss='soft_l1',f_scale=5).x
    d=np.linalg.norm(project(p,frame,points[:,:3])-points[:,3:],axis=1)
    return p,frame,d


def plate(key,src,pose,title,read,dest):
    p,(w,h),error=pose
    mat=rotation(p)
    look=p[:3]+mat[2]*35.
    fov=round(float(np.rad2deg(2*np.arctan(.5*h/p[6]))),6)
    def vec(x):return x.round(7).tolist()
    pad=max(1.63+float(patch().sample(p[[0,2]]))-p[1],0)
    lift=np.array([0.,pad,0.])
    if key=='smir29':
        # Allow for the walking radius behind the near pier. The
        # photographic comparison retains the calibrated eye.
        lift[0]+=.218
        lift[2]-=.246
    info=BOOK[src]
    photo={k:info[k] for k in ('source','author','license','date')}
    photo['file']=f'prague/west/{src}.jpg'
    a=source(Path('west'),src)
    k=min(1,1440/max(a.shape[:2]))
    if k<1:a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    if not cv2.imwrite(str(dest/f'{key}.webp'),a,[cv2.IMWRITE_WEBP_QUALITY,93]):
        raise OSError(dest)
    return dict(key=key,title=title,read=read,frame=[w,h],n=len(error),
        eye=vec(p[:3]),target=vec(look),up=vec(-mat[1]),fov=fov,
        shift=round(float(1-2*p[7]/h),8),rms=round(float(np.sqrt(np.mean(error**2))),3),
        peak=round(float(max(error)),3),photo=photo,
        fly=dict(eye=vec(p[:3]+lift),target=vec(look+lift+mat[1]*(h*.5-p[7])*35./p[6]),
                 up=vec(-mat[1]),fov=fov))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    views=[
      plate('smir23','s23',smir23(),'斯米日茨基宫的双塔和七道拱',
            '从左往右数，第三道拱最宽。再看右边四道，浅绿拱带和里面白色拱顶之间隔着一段墙。',args.out),
      plate('stern16','b16',junction.stern()['stern16'],'施滕贝格宫的石栏杆',
            '左侧两道拱托着石栏杆，上层窗户退到露台后面。右边四道拱和楼上的墙面则几乎齐平。',args.out)]
    views.append(plate('smir29','s29',smir29(),'拱廊里的石板和斜门',
        '沿着砖缝往里走，左手边的红门前有一对斜放的地窖门。门口的小方石与长廊里交错排列的长石板方向不同。',args.out))
    for q in views:print(q['key'],q['n'],q['rms'],q['peak'])
    (args.out/'views.json').write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')


if __name__=='__main__':
    main()
