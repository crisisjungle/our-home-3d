"""Recheck Loreto's measured floor strip and two auxiliary viewpoints.

No downloads. The permanent cameras include architectural marks used to
rebuild the sanctuary. The two auxiliary cameras use no floor marks, no
movable furniture, and no bottom-of-rail points. Results are reprojection
residuals in upright frames, not survey tolerances in the building.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from roman_stations import pair, loreto_h, levels, residual
from loreto_stones import CIRCLES, OCTAGONS, STRIPS
from loreto_bays import verify_plan

HERE=Path(__file__).resolve().parent
# Horizontal traces at the centre of the aisle. In both frames the lower
# strip is the one nearest the lens. No location on the far bank of pews
# is inferred from its reflection. The distant stations only resolve a
# subset of the lines and disks.
BANDS=[659,641,622,613,600,592,586,575.75,573.5,569,566.75,559,557]
CENTRES=[CIRCLES[0][0],CIRCLES[1][0],OCTAGONS[1][0],OCTAGONS[3][0]]
READINGS={5:[581,564,552,542.5],0:[444,437,433,None],
          12:[585,573,566,561],8:[579,574,570,566]}


def control(i):
    def choose(a,b):
        return a if i==12 else b
    m=levels(25.569,0,[(loreto_h(245),*choose((474,310),(481,353)))])
    m+=pair(25.569,loreto_h(282),1.53,*choose((419,528,335),(430,531,376)))
    m+=pair(25.621,loreto_h(332),101/120,*choose((449,499,366),(456,509,406)))
    m+=pair(25.621,loreto_h(465),101/120,*choose((449,499,434),(456,509,473)))
    m+=pair(25.696,loreto_h(314),1.141,*choose((433,515,355),(439,524,397)))
    m+=pair(25.696,loreto_h(483),1.141,*choose((434,515,447),(439,524,479)))
    m+=pair(20.724,.911,.559,*choose((446,504,518),(457,505,531)))
    m+=pair(16.867,1.715,2.392,*choose((324,630,475),(346,616,494)))
    m+=pair(25.228,1.788,1.807,*choose((406,544,469),(418,538,495)))
    return np.array(m)


def rms(delta):
    return round(float(np.linalg.norm(delta)/np.sqrt(len(delta))),4)


def auxiliary(i):
    m=control(i)
    size=[960,638 if i==12 else 655]
    start=[7.8,1.51,-.1,.01,.19,640] if i==12 else [3.3,1.41,.0,.0,.149,745]
    def loss(q):
        return np.r_[residual(m,size,q).ravel()/3.5,(q-start)/[2.15,.29,.15,.046,.089,110]]
    q=least_squares(loss,start,x_scale='jac',loss='soft_l1',f_scale=1.715).x
    x,y,z,a,b,f=q
    camera=[x,y,z,x+40*np.cos(a),y+40*np.tan(b),z+40*np.sin(a),
            np.degrees(2*np.arctan2(size[1]/2,f))]
    return dict(id='loreto',key='checkLoreto'+str(i),inside=True,walkable=True,size=size,
                camera=np.round(camera,8).tolist(),marks=len(m),rmsPx=rms(residual(m,size,q)))


def pixels(row,xx):
    x,y,z,X,Y,Z,fov=row['camera'][:7]
    w,h=row['size']
    a=np.arctan2(Z-z,X-x)
    b=np.arctan2(Y-y,np.hypot(X-x,Z-z))
    q=[x,y,z,a,b,.5*h/np.tan(fov*np.pi/360)]
    p=np.array([[u,.0034,0,0,0] for u in xx])
    return residual(p,[w,h],q)[:,1]


def vertical(row,x,observations):
    keep=np.array([v is not None for v in observations])
    yy=pixels(row,x)
    delta=yy[keep]-np.array(observations,dtype=float)[keep]
    return dict(measuredY=observations,projectedY=yy.round(2).tolist(),
                count=len(delta),rmsY=rms(delta),maxY=round(float(np.max(abs(delta))),3))


def analyse(cache):
    stations=json.loads((HERE/'roman_stations.json').read_text())
    src={s['id']:s for s in json.loads((HERE/'photographs.json').read_text())}
    # At the side doorway the uniform opening ends between y=336 and
    # y=354 of the embedded plan. A centre value of 343 is an estimate.
    def X(v):
        return round(10+(523-v)*7.36/123.5,4)
    xy=[X(354),X(343),X(336)]
    assert xy[0] < 20.724 < xy[-1]
    print('Plan neck start, estimate, end',xy,'model 20.724')
    results=[]
    for i in (5,0,12,8):
        code='loretoin_'+str(i)
        row=auxiliary(i) if i in (12,8) else next(p.copy() for p in stations if p['key']==code)
        row['source']=code+('-full' if i in (5,8) else '')
        source=src[row['source']]
        if cache:
            digest=hashlib.sha256((cache/(source['id']+'.jpg')).read_bytes()).hexdigest()
            if digest!=source['sha256']:
                raise ValueError('Wrong original for '+source['id'])
        row['credit']={k:source[k] for k in ['page','title','author','license']}
        row['centres']=vertical(row,CENTRES,READINGS[i])
        if i==5:
            row['strips']=vertical(row,[v[0]for v in STRIPS],BANDS)
            print('Strip centres',row['strips'])
            if row['strips']['rmsY']>1:
                raise ValueError('Recheck axial stripe registration')
        print(code,row['marks'],'marks RMS',row['rmsPx'],'px, centre rows',row['centres'])
        results.append(row)
    return results


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--photos',type=Path)
    parser.add_argument('--plan',type=Path)
    parser.add_argument('--plates',type=Path,help='write optional diagnostic stations to a scratch file')
    args=parser.parse_args()
    if args.plan:
        verify_plan(args.plan)
    rows=analyse(args.photos)
    if args.plates:
        for j,camera in enumerate([[15.51,1.638,.47,18.051,.23,0,75],
                    [16.8,1.62,.31,21.406,.53,-.09,53],[18.26,1.613,.78,21.87,.578,-.38,68],
                    [15.32,9,.03,15.32,.06,0,76],[20.29,1.63,1.58,17.91,0,-.76,72]]):
            rows.append(dict(id='loreto',key='loretoFloor'+str(j),inside=True,
                             walkable=j!=3,size=[890,640],camera=camera))
        args.plates.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    main()
