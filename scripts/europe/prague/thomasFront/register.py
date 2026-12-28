"""Photo checks for the western and southern fronts of St Thomas.

Run in the same Prague reference directory as letenska.py. Only stationary
architecture is marked. Residuals describe the pose using these controls,
not independent survey accuracy. The two 2016 photographs have a 10 mm
lens and the older Josefská photograph is a 36 mm equivalent.
"""
from pathlib import Path
from argparse import ArgumentParser
import json
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from vitus_west_match import project,rotation
from mala_terrain import Patch

A=np.array([-452.8,-251.0])
D=np.array([-451.25,-237.65])-A
D/=np.linalg.norm(D)
R=np.array([D,[-D[1],D[0]]])
MEDIA=json.loads((HERE.parent/'letenska_media.json').read_text())
FRAMES={28:(960,1440),30:(960,639),14:(960,1280),29:(500,750)}
# U along the western front, height over datum, positive depth west.
W={
  "ball":(-1.36,69.64,-5.55), "towerNW":(-5.67,43.56,-.597),
  "towerSW":(2.91,43.56,-.61), "towerSE":(2.968,43.56,-10.45),
  "towerW":(-1.37,40.62,-.94), "towerS":(2.55,40.971,-5.55),
  "westSillL":(2.79,9.42,.641), "westSillR":(10.184,9.42,.602),
  "capitalL":(2.79,17.43,.641), "capitalR":(10.184,17.43,.602),
  "gableCap":(7.04,34.19,.557), "gableEye":(7.04,32.06,-.143),
  "endBlock":(13.49,32.633,.901),"endCap":(13.50,30.894,.897),
  "hood":(6.82,28.384,.376),"sill":(6.82,20.476,-.41),
  "arc":(6.446,12.75,-.552),"pediment":(6.446,14.111,-.31),
  "augustine":(6.446,15.677,-.089),"niche":(6.446,19.073,-.328),
  "wingGlass":(14.87,14.882,-.389),"wingSill":(14.87,10.465,-.095),
  "wingTop":(14.87,19.223,-.381),"wingCap":(14.87,16.379,.117),
}
# Length along Letenská, height, distance from tower-side datum.
S={
  "pierL":(8.08,18.708,20.763),"pierR":(9.581,18.708,20.763),
  "blindTop":(5.437,16.935,19.171),"blindBase":(5.437,11.014,19.171),
  "grilleTop":(12.27,16.935,19.302),"grilleBase":(12.27,11.014,19.302),
  "grilleArch":(12.27,15.922,19.076),"grilleFoot":(12.27,11.93,19.076),
  "roundW":(3.481,19.018,18.943),"roundP":(7.454,19.018,18.952),
  "roundL":(11.085,19.018,19.055),"roundR":(13.506,19.018,19.063),
  "lightW":(6.094,26.841,13.52),"lightP":(12.706,26.841,13.52),
  "lightC":(19.382,28.615,14.212),"lightE":(32.355,26.841,13.52),
  "navePeak":(19.382,32.108,14.35),"southCross":(19.024,23.383,19.48),
  "shutter":(19.024,10.793,19.083),"southNiche":(19.024,15.661,19.281),
  "southLintel":(19.024,11.292,19.352),"southPeak":(19.024,12.292,19.546),
  "southBase":(19.024,7.89,19.083),"thomas":(19.024,13.376,19.457),
  "southLeft":(15.731,17.312,20.119), "southRight":(22.317,17.312,20.119),
  "leftFoot":(15.731,8.6,20.119),"rightFoot":(22.317,8.6,20.119),
}
ANCHORS={**W,**{key:(u,h,-s)for key,(s,h,u)in S.items()}}
POINTS={
 28:{"ball":(358,235),"towerNW":(194,496),"towerSW":(307,376),"towerW":(254,492),
     "westSillL":(134,1359),"westSillR":(431,1371),"capitalL":(194,956),"capitalR":(439,845),
     "gableCap":(356,430),"gableEye":(370,495),"endBlock":(527,300),"endCap":(552,313),
     "hood":(352,559),"sill":(348,797),"arc":(326,1158),"pediment":(315,1088),
     "augustine":(323,998),"niche":(328,862),"wingGlass":(753,912),"wingSill":(802,1260),
     "wingTop":(714,672),"wingCap":(721,804)},
 30:{"ball":(397,48),"towerSW":(325,205),"towerSE":(425,206),"pierL":(314,330),"pierR":(349,330),
     "blindTop":(240,397),"blindBase":(216,557),"grilleTop":(432,400),"grilleBase":(427,557),
     "grilleArch":(431,424),"grilleFoot":(427,533),"roundW":(199,346),"roundP":(304,350),
     "roundL":(401,350),"roundR":(463,351),"lightW":(331,286),"lightP":(452,290),
     "lightC":(572,258),"lightE":(789,301),"navePeak":(566,207),"southCross":(596,255),
     "shutter":(629,583),"southNiche":(618,430),"southLintel":(627,559),"southPeak":(624,533),
     "thomas":(620,491),"southLeft":(522,378),"southRight":(706,382),"leftFoot":(538,634),"rightFoot":(746,636)},
 14:{"ball":(429,80),"towerSW":(321,414),"towerSE":(482,403),"towerS":(402,456),
    "pierL":(323,786),"pierR":(361,786),"grilleTop":(444,846),"grilleBase":(444,1011),
    "grilleArch":(444,873),"grilleFoot":(442,984),"roundP":(313,788),"roundL":(414,786),"roundR":(481,785),
    "lightW":(338,636),"lightP":(495,629),"lightC":(660,578),"navePeak":(655,500),
    "southCross":(642,652),"southBase":(647,1136),"southPeak":(644,983),"southNiche":(645,876),
    "southLintel":(643,1007),"shutter":(645,1034),"thomas":(644,938),
    "southLeft":(534,829),"southRight":(748,828)},
}
START={
 28:[17.71,9.94,8.54,.883,.435,-.031,686.,886.],
 30:[34.73,9.36,-13.62,.031,.278,-.001,436.,463.],
 14:[62.12,9.54,-21.72,-.193,.348,.019,1274.,621.],
 29:[43.,9.39,-19.5,-.19,.24,0.,487.,474.],
}
# A separate orientation check in v29. The view also informs the
# overdoor proportions. The following eight clicks are held out from
# the pose solve only and must not be cited as independent survey data.
POINTS[29]={
    'ball':(205,95),'towerSW':(145,265),'towerSE':(234,251),'towerS':(187,286),
    'navePeak':(333,276),'lightW':(145,371),'lightP':(236,356),'lightC':(338,321),
    'roundW':(49,460),'roundP':(119,453),'roundL':(181,448),'roundR':(224,444),
    'blindTop':(83,491),'blindBase':(66,598),'grilleTop':(201,486),'grilleBase':(201,600),
    'southLeft':(264,469),'southRight':(408,452),'southCross':(328,348),'pierL':(111,445),'pierR':(140,444)}
UNUSED={
    'southBase':(344,689),'southPeak':(339,576),'southLintel':(339,595),'shutter':(337,611),
    'southNiche':(336,499),'thomas':(338,544),'grilleArch':(201,505),'grilleFoot':(201,582)}


def world(p):
    x,z=A+np.asarray(p)[[0,2]]@R
    return np.array([x,p[1],z])


def solve(i,verbose=False):
    p0=np.array(START[i])
    size=FRAMES[i]
    refs=POINTS[i]
    fixed=np.array([ANCHORS[k]for k in refs])
    clicks=np.asarray(list(refs.values()))
    spread=np.array([3.2,.452,3.2,.097,.189,.029,.132*p0[6],size[1]*.168])
    def reprojection(p):
        return project(p,size,fixed)-clicks
    def residual(p):
        # The opposite façade (IPR 75723) joins W(2.569,6.490) to
        # W(17.449,8.821). Its diagonal is constrained independently
        # of the church. A fit through that corner obscures the portal.
        clearance=6.490+(p[0]-2.569)*2.331/14.88-p[2]
        penalty=260*max(0,.348-clearance) if i==28 else 0.
        return np.r_[reprojection(p).ravel(),(p-p0)*3.2/spread,penalty]
    p=least_squares(residual,p0,loss='soft_l1',f_scale=5.5,max_nfev=128).x
    e=reprojection(p)
    d=np.linalg.norm(e,axis=1)
    if verbose:
        print(i, 'fit', np.round(p,4),'RMS',round(np.sqrt(np.mean(d*d)),2),'median',round(np.median(d),2))
        print(' '.join(f"{name} ({x:.1f},{y:.1f})" for name,(x,y) in zip(refs,e) if abs(x)+abs(y)>6))
    return p,d

COPY={
 28:("圣多马堂 · 西门的圣奥古斯丁","沿柱脚向上看，主教手中的牧杖伸出拱龛，上层的断山花分开，露出中央长窗。门楣和雕像也取材于近景照片。"),
 30:("圣多马堂 · 莱滕斯卡街的南门","从左向右看，两扇红框窗中第一扇封着灰泥，第二扇有铁栅。侧门上是手持长矛的圣多马。"),
 14:("圣多马堂 · 约瑟夫街的冬日视角","沿街看向南门，十字架和两道弧形檐口在中央红框高窗前交叠。原照中的积雪和车辆未在漫游中复原。")
}


def record(i,terrain,photos=None):
    key=f'tom{i}'
    p,d=solve(i,True)
    w,h=FRAMES[i]
    source=MEDIA[key]
    image=cv2.imread(str(Path(source['file']).relative_to('prague')))
    if image is None or abs(image.shape[0]*w/image.shape[1]-h)>1:
        raise ValueError(f"Unexpected photograph {key}")
    if photos:
        photos.mkdir(parents=True,exist_ok=True)
        k=min(1,1440/max(image.shape[:2]))
        if k<1:
            image=cv2.resize(image,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
        if not cv2.imwrite(str(photos/f'{key}.webp'),image,[cv2.IMWRITE_WEBP_QUALITY,93]):
            raise IOError(f"Could not export {key}")
    r=rotation(p)
    eye=world(p[:3])
    face=world(p[:3]+35*r[2])
    up=world(p[:3]-r[1])-eye
    fov=round(float(np.rad2deg(2*np.arctan(.5*h/p[6]))),6)
    floor=float(terrain.sample(eye[[0,2]]))
    if not np.isfinite(floor):
        raise ValueError(f"Camera outside terrain query, {key}")
    lift=np.array([0,max(0,floor+1.63-eye[1]),0])
    title,read=COPY[i]
    vec=lambda v:v.round(7).tolist()
    dst=face+lift-up*(h*.5-p[7])*35./p[6]
    preview=dict(eye=vec(eye+lift),target=vec(dst),up=vec(up),fov=fov)
    return dict(key=key,title=title,read=read,frame=[w,h],n=len(d),
                eye=vec(eye),target=vec(face),up=vec(up),fov=fov,
                shift=round(float(1-2*p[7]/h),8),
                rms=round(float(np.sqrt(np.mean(d*d))),3),peak=round(float(d.max()),3),
                photo={k:source[k]for k in ['source','file','author','license','date','terms']if k in source},
                fly=preview)


if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("--photos",type=Path)
    parser.add_argument("--out",type=Path,default=HERE/'views.json')
    args=parser.parse_args()
    terrain=Patch((-468,-260,-397,-173))
    shots=[record(i,terrain,args.photos)for i in COPY]
    p,d=solve(29,True)
    check=project(p,FRAMES[29],np.array([ANCHORS[k]for k in UNUSED]))-np.array(list(UNUSED.values()))
    print('v29 8 held-out clicks, RMS at 500 px', round(float(np.sqrt(np.mean((check*check).sum(1)))),3))
    args.out.write_text(json.dumps(shots,ensure_ascii=False,indent=2)+'\n')
