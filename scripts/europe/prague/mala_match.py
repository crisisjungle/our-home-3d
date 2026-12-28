"""Bundle 2014 and 2023 station photographs onto both official streets.

Control points are read in the cited sizes. The y axis is relative to the
river. Steel head curves are a cross-check independent of building corners.
Keep passengers, parked cars, timetables and advertisements out of geometry.
"""
from mala_rails import fitted,normals,HEAD_OFFSET,HERE,TEMP,BASE
from mala_terrain import patch
from vitus_west_match import rotation,project
from scipy.optimize import least_squares
from pathlib import Path
from functools import lru_cache
import cv2,json
import numpy as np

# Northern gable of 75429 (not the much higher 75106 to the west).
# Check both high strips of the 2023 mesh against the city roof axes.
MARKS={
 'a':[-491.8,29.84,-229.1],'b':[-496.51,27.46,-229.54],'c':[-487.28,27.47,-228.83],
 'd':[-498.15,23.57,-229.75],'e':[-485.58,23.88,-228.53],
 'g':[-498.15,9.91,-229.4],'h':[-491.8,23.82,-229.19],
 'p':[-482.75,25.05,-218.55],'q':[-486.35,25.05,-185.75],
 'P':[-482.75,9.41,-218.55],'Q':[-486.35,9.65,-185.75],
 'm':[-498.43,10.04,-208.1]
}
OBS={
 't35':{'a':[303,989],'b':[151,1056],'c':[448,1074],'d':[92,1176],'e':[498,1184],'g':[84,1608],
        'h':[305,1185],'p':[719,1063],'q':[1510,734],'Q':[1599,1632],
        'k':[355,1649],'K':[351,1459],'I':[969,2450],'J':[937,650]},
 't9':{'a':[108,490],'c':[236,594],'h':[104,684],'e':[280,700],
       'p':[548,569],'P':[611,1118],'k':[722,1165],'K':[712,842],'m':[336,1135]}}
SIZES={'t35':(1920,2673),'t9':(960,1280)}
CAMS={'t35':[-515.60,12.54,-162.505,2.2059,.078,-.021,2163.,1336.5],
      't9':[-513.23,12.12,-187.96,2.3129,.259,-.034,1360.,640.]}
# Curves in image space. Points are on the running head, not centreline.
CURVES={
 't35':[
    [[25,1711],[202,1781],[406,1862],[805,2018],[1120,2133],[1370,2231]],
    [[13,1662],[201,1713],[437,1772],[713,1848],[1100,1961],[1400,2047]],
    [[131,1652],[201,1663],[510,1724],[808,1777],[1110,1832],[1498,1900],[1884,1963]],
    [[214,1647],[398,1664],[750,1710],[1154,1767],[1481,1813],[1810,1870]]],
 't9':[
    [[36,1247],[161,1272]],
    [[12,1189],[98,1212],[278,1240],[446,1267]],
    [[169,1154],[212,1174],[347,1194],[602,1217],[896,1248]],
    [[265,1152],[343,1169],[542,1189],[806,1206]]]}
HEIGHT=[-513.22,-165.75,-502.32,-196.98,3.31]
def anchors(d):
    x,z,u,v,h=d
    return {**MARKS,'I':[x,10.89,z],'J':[x,10.89+h,z],'k':[u,10.395,v],'K':[u,10.395+h,v]}

def xyz(xz,y):
    a,b=xz.T
    return np.column_stack([a,y,b])

@lru_cache
def head(i,side):
    f,_=fitted(i)
    s=np.arange(38,110,.045)
    xz=f(s)+normals(f(s,1))*side*HEAD_OFFSET
    return xyz(xz,patch().sample(xz))

def lines(key,p):
    for i,obs in enumerate(CURVES[key]):
        points=head(i//2,2*(i%2)-1)
        good=points[:,2]<p[2]-.5
        yield project(p,SIZES[key],points[good]),np.array(obs)

def distances(key,p):
    for q,v in lines(key,p):
        # Nearest-point signed distance to the projected curve.
        e=q[None]-v[:,None]
        j=np.clip(np.argmin((e*e).sum(-1),axis=1),1,len(q)-2)
        n=normals(q[j+1]-q[j-1])
        yield ((q[j]-v)*n).sum(1)

@lru_cache
def fit(verbose=False):
    def obj(z,show=False):
        anchors0=anchors(z[-5:])
        residual=list((z[-5:]-HEIGHT)/[.102,.18,.135,.18,.057])
        for i,(key,obs)in enumerate(OBS.items()):
            size=SIZES[key]
            p=z[i*8:i*8+8]
            sig=[1.14,.137,1.7,.115,.071,.026,.041*size[0],.007*size[1]]
            xy=project(p,size,[anchors0[k] for k in obs])
            error=xy-np.array(list(obs.values()))
            e=error.copy()
            for j,k in enumerate(obs):
                e[j]/=size[0]*(.0022 if k in 'IJ' else .0042 if k in 'kK'else .0067)
            residual.extend((p-CAMS[key])/sig)
            residual.extend(e.ravel())
            if show:
                print(key,p.round(5),round(p[1]-float(patch().sample(p[[0,2]])),4))
                print('facade median',np.median(np.linalg.norm(error,axis=-1)),{k:q.round(1).tolist() for k,q in zip(obs,error)})
            for k,d in enumerate(distances(key,p)):
                residual.extend(d/(size[0]*.0044))
                if show:print('path',k,d.round(2))
        return residual
    result=least_squares(obj,np.r_[CAMS['t35'],CAMS['t9'],HEIGHT],loss='soft_l1',f_scale=1.4)
    z=result.x
    if verbose:
        print('staffs',z[-5:].round(5))
        obj(z,True)
    return {k:z[i*8:i*8+8]for i,k in enumerate(OBS)},z[-5:]

def picture(key):
    return cv2.imread(str(TEMP/'refs'/f'{key}-{SIZES[key][0]}.jpg'))

def proof():
    cams,d=fit(True);a=anchors(d)
    for key,p in cams.items():
        img=picture(key)
        for k,q in zip(a,project(p,SIZES[key],list(a.values()))):
            if abs(q).max()>4000:continue
            cv2.circle(img,np.int32(q),4,(0,158,255),-1)
            cv2.putText(img,k,np.int32(q)+[4,8],0,.8,(25,60,255),2,cv2.LINE_AA)
        for i,(q,ref)in enumerate(lines(key,p)):
            cv2.polylines(img,[np.int32(np.clip(q,-4000,4000)*16)],False,(32,96+30*i,251),1,cv2.LINE_AA,4)
            for x,y in ref:cv2.circle(img,(int(x),int(y)),3,(54,229,144),-1)
        cv2.imwrite(str(TEMP/f'fit{key}.jpg'),img,[1,96])
if __name__=='__main__':proof()

def export():
    out=[];scores={};media={}
    cams,d=fit()
    refs=anchors(d)
    for k,p in cams.items():
        w,h=SIZES[k]
        name='m'+k.upper()
        obj=json.loads((TEMP/'refs'/f'{k}-{w}.json').read_text())
        obj['date']='2014-07-28' if k=='t35' else '2023-05-06'
        media[name]=obj
        r=rotation(p);target=p[:3]+r[2]*45.
        fov=round(float(np.rad2deg(np.arctan(.5*h/p[6]))*2),7)
        e=project(p,SIZES[k],[refs[j]for j in OBS[k]])-list(OBS[k].values())
        d0=np.concatenate(list(distances(k,p)))
        e1=np.linalg.norm(e,axis=1)
        scores[name]=dict(facade=len(e),rms=round(float(np.sqrt(np.mean(e1**2))),3),
            curve=len(d0),normalMedian=round(float(np.median(abs(d0))),3),normalPeak=round(float(max(abs(d0))),3))
        vec=lambda x:np.round(x,7).tolist()
        lift=np.array([0.,1.63+float(patch().sample(p[[0,2]]))-p[1],0.])
        look=target+45.*r[1]*(h*.5-p[7])/p[6]
        out.append(dict(key=name,w=w,h=h,n=len(e),eye=vec(p[:3]),target=vec(target),up=vec(-r[1]),
          fov=fov,hShift=0.,shift=round(float(1-p[7]*2/h),8),rms=scores[name]['rms'],
          peak=round(float(max(e1)),2),photo={j:obj[j]for j in ('file','source','author','license')},
          fly=dict(eye=vec(p[:3]+lift),target=vec(look+lift),up=vec(-r[1]),fov=fov)))
    for path,items in [('mala_views',out),('mala_media',media),('mala_check',dict(staff=d.round(5).tolist(),scores=scores))]:
        (HERE/f'{path}.json').write_text(json.dumps(items,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':export()
