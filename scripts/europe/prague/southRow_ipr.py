"""IPR 80254. Reproject only the surveyed block north of Celetná.

Read the existing I3S cache from the Prague scratch directory. The
0.04 m pitch denotes image sampling, not building survey accuracy.
"""
import json
from pathlib import Path
import cv2
import numpy as np
from sources import MeshData,visible
from photos import Bake
from southRow_match import seg,LINES,W,OUT

DIR=Path('south')

def check_roof(image,depth):
    # IPR 2023 maxima over the four caps. Keep the neighbouring chimney
    # over the next address out of the calibration. The first cap is
    # visible above the setback in S7, at (2575,411) on the 3840px image.
    for i,(l,t,r,b,crown) in enumerate([
        (570,705,639,763,30.057), (737,674,801,733,30.866),
        (581,453,651,511,30.073), (691,200,744,322,29.49)]):
        y=float(depth[t:b,l:r].max())
        print('Flue',i,round(y,3))
        if abs(y-crown)>.035:raise ValueError('Recheck the cap')
    # Light apertures measured directly on top.png. Check the frame
    # rotation, sampling origin (pixel centre) and retained contrast.
    marks=[
        (347.59,420.14), (388.42,524.52), (432.11,654.60),
        (551.71,329.19), (638.66,297.07), (662.21,375.62),
        (715.09,363.36), (624.40,451.50), (630.22,503.01),
        (669.74,859.78), (654.63,724.77)]
    grey=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY)
    for i,(col,row) in enumerate(marks):
        k=0 if i<9 else 3
        a,b=LINES[k]
        x,z=np.array([740,-128])+.04*(np.array([col,row])+.5)-a
        e,s=(b-a)/W[k]
        u,v=e*x+s*z,e*z-s*x
        l,t=round(col),round(row)
        signal=grey[t-6:t+6,l-6:l+6]
        print('Roof light',i,'K',k,'u,v',round(u,3),round(v,3))
        if signal.std()<4:raise ValueError('Missing aperture texture')

def survey():
    records=json.loads(Path('nodes.json').read_text())
    model=MeshData()
    tex=Bake()
    try:
        for level,bias in [('core',1.7),('fine',.8),('detail',.12),('closeup',0.)]:
            tex.add(model.read,[n for n in records[level] if visible(n,(742,-132,791,-78))],bias)
        image,depth,_=tex.overhead(740,-128,.04,1240,1130)
        cv2.imwrite(str(DIR/'top.png'),image)
        check_roof(image,depth)
        for k,(a,b) in enumerate(LINES):
            x,z=(b-a)/W[k]
            cols,rows=round((W[k]+5)/.025),round(26/.025)
            patch=([a[0]-x*2.5,32,a[1]-z*2.5],[x,0,z],[0,-1,0],[-z,0,x],.025,.025,2,0,0,cols,rows)
            panel,_=tex.sample(cols,rows,[patch])
            cv2.imwrite(str(DIR/f'wall{k}.png'),panel)
            # The rasteriser returns an unsigned distance with a normal
            # penalty. Translate the sampling plane to recover the sign.
            planes=np.arange(-1.21,.41,.05)
            scores=[]
            cols,rows=round(W[k]/.055),round(17/.055)
            for shift in planes:
                patch=([a[0]-z*shift,25,a[1]+x*shift],[x,0,z],[0,-1,0],[-z,0,x],.055,.055,1.7,0,0,cols,rows)
                _,score=tex.sample(cols,rows,[patch])
                scores.append(score)
            offsets=planes[np.argmin(scores,axis=0)]
            print('Face',k,'median distance on the 18.52 and 20.64 m cuts',
                [round(float(np.median(offsets[round((25-y)/.055)])),3) for y in [18.52,20.64]])
        for k,xs in [(0,[3.075,9.25,15.189]),(2,[3.59])]:
            for x in xs:
                u,d=np.meshgrid(np.arange(x-.18,x+.19,.02),np.arange(-.53,.37,.045))
                p=seg[k](0,0)
                xyz=p+(seg[k](1,0)-p)*u[...,None]+(seg[k](0,0,1)-p)*d[...,None]
                ij=np.rint((xyz[...,[0,2]]-[740,-128])/.04-.5).astype(int)
                y=depth[ij[...,1],ij[...,0]].max()
                print('Parapet',k,x,round(float(y),3))
                if abs(y-(27.87 if k==0 else 29.53))>.15:
                    raise ValueError('Recheck the parapet profile')
    finally:
        model.close()
        tex.close()

if __name__=='__main__':
    if Path.cwd().is_relative_to(OUT.parents[3]):
        raise ValueError('Run from scratch')
    DIR.mkdir(exist_ok=True)
    survey()
