"""Rectify the Castle church precinct, in the original Prague coordinates.

Folders and source ids follow vitus_provost_ipr.py. Only the missing
high-resolution I3S patches for these particular facades are fetched.
"""
import argparse
from pathlib import Path
import json
import numpy as np
import cv2
from photos import Bake
from sources import visible,refine_window,MeshData

BASE=Path('vri/monastic')
# name, southwest-to-northeast square boundary, metres per pixel
SITES={
    'apseLane':(-622.,-542.,-595.,-516.,.035),
    'george':(-668.,-545.,-609.,-500.,.05),
    'cloister':(-683.,-555.,-628.,-518.,.05),
    'span':(-751.,-482.,-735.,-462.,.04),
    'palaceWing':(-783.,-439.,-726.,-382.,.065),
    'palace':(-755.,-505.,-658.,-410.,.08),
}
WALLS={
    'george':[
        ('chapelLeft',[-621.60,-520.0],[-614.45,-522.75],85.,68.,.92),
        ('chapelFlank',[-614.45,-522.75],[-614.70,-523.75],85.,68.,.64),
        ('terraceGable',[-626.7,-540.45],[-620.8,-542.4],86.75,74.8,.94),
        ('terraceSide',[-620.8,-542.4],[-615.60,-544.1],86.75,74.8,.94),
        ('terraceLower',[-629.35,-535.5],[-614.3,-540.3],78.2,69.3,.87),
        ('terraceTurn',[-614.3,-540.3],[-615.60,-544.1],78.2,69.3,.87),
        ('georgeE',[-621.60,-537.35],[-618.30,-528.80],91.,68.,.86),
        ('chapelE',[-617.45,-529.3],[-614.55,-528.25],85.,68.,.79),
        ('chapelE2',[-614.55,-528.25],[-613.60,-525.80],85.,68.,.83),
        ('chapelE3',[-613.60,-525.80],[-614.70,-523.75],85.,68.,.76),
        ('georgeW',[-663.9,-525.],[-655.65,-502.75],99.,68.,1.21),
        ('south',[-655.65,-502.75],[-613.6,-525.8],97.,68.,2.41),
        ('adamW',[-629.70,-521.50],[-627.4,-515.45],111.,68.,1.52),
        ('evaW',[-636.5,-539.2],[-634.5,-534.35],111.,68.,1.52),
        ('adamS',[-627.4,-515.45],[-620.85,-517.95],111.,68.,1.52),
        ('evaN',[-631.05,-541.45],[-636.5,-539.2],111.,68.,1.52),
    ],
    'apseLane':[
        ('terraceEast',[-610.75,-543.15],[-605.70,-530.2],83.2,68.1,.94),
        ('terraceRear',[-615.6,-544.1],[-605.55,-547.4],81.6,68.1,.74),
    ],
    'cloister':[
        ('cloisterW',[-668.30,-535.15],[-663.90,-525.00],87.,68.,1.67),
        ('cloisterN',[-632.,-543.14],[-665.,-530.81],89.,68.,3.31),
    ],
    'palaceWing':[
        ('westWing',[-740.45,-428.70],[-773.05,-391.95],93.,70.,4.61),
    ],
    'palace':[
        ('eastCorner',[-708.65,-488.45],[-714.85,-486.35],89.,69.,1.73),
        ('eastStreet',[-691.7,-495.90],[-708.85,-489.05],91.,69.,1.56),
        ('eastNW',[-750.15,-461.8],[-736.60,-468.8],93.,70.,2.41),
        ('eastEnd',[-736.60,-468.80],[-728.35,-453.70],93.,70.,2.91),
        ('palaceWest',[-750.15,-461.8],[-737.95,-438.8],93.,70.,3.61),
    ],
    'span':[
        ('spanW',[-747.55,-477.1],[-742.65,-465.7],85.,70.5,1.02),
        ('spanE',[-738.75,-467.7],[-743.60,-478.7],85.,70.5,1.02),
    ],
}
def sample(key,fetch):
    if Path.cwd().is_relative_to(Path(__file__).resolve().parents[3]):
        raise SystemExit('Run in the Prague scratch directory')
    BASE.mkdir(exist_ok=True,parents=True)
    nodes=json.load(open('nodes.json'))
    config=SITES[key]
    x,z,x1,z1,step=config
    sc=MeshData()
    tex=Bake()
    try:
        if not fetch:sc.download=sc.read
        refine_window(sc,nodes,config[:4])
        for level,bias in [('core',1.7),('fine',.8),('detail',.12),('closeup',0.)]:
            areas=[n for n in nodes[level]if visible(n,config[:4])]
            print(key,level,len(areas),flush=True)
            tex.add(sc.download if fetch else sc.read,areas,bias)
        img,depth,_=tex.overhead(x,z,step,round((x1-x)/step),round((z1-z)/step))
        cv2.imwrite(str(BASE/(key+'Top.png')),img)
        np.save(BASE/(key+'TopY'),depth)
        if key=='george':
            # Unroll the east wall one narrow tangent strip at a time.
            # Centre and radius fit the Y=75..80.6 m section of the apse.
            r=4.403
            strips=120
            width=5
            scale=r*2.76/(width*strips)
            h=round(14./scale)
            patches=[]
            for i in range(strips):
                a=-np.arctan2(3.3,8.55)+2.76*((i+.5)/strips-.5)
                dx,dz=np.cos(a),np.sin(a)
                x=-620.674+r*dx+.5*width*scale*dz
                z=-532.219+r*dz-.5*width*scale*dx
                patches.append(([x,82.,z],[-dz,0,dx],[0,-1,0],[dx,0,dz],
                                scale,scale,.734,i*width,0,width,h))
            pic,dist=tex.sample(width*strips,h,patches)
            cv2.imwrite(str(BASE/'georgeApse.png'),pic)
            np.save(BASE/'georgeApseDepth',dist)
        for name,a,b,top,base,reach in WALLS.get(key,[]):
            distance=np.linalg.norm(np.array(a)-b)
            dx,dz=(np.array(b)-a)/distance
            scale=.035
            w,h=round(distance/scale),round((top-base)/scale)
            patch=([a[0],top,a[1]],[dx,0,dz],[0,-1,0],[-dz,0,dx],scale,scale,reach,0,0,w,h)
            pic,dist=tex.sample(w,h,[patch])
            cv2.imwrite(str(BASE/(name+'.png')),pic)
            np.save(BASE/(name+'Depth'),dist)
    finally:
        tex.close()
        sc.close()
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('sites',nargs='*')
    args=parser.parse_args()
    for key in args.sites or SITES:
        sample(key,args.fetch)
