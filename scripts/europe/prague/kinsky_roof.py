"""Register the 78900 masonry, hipped roof and the two south elevations.

Run next to nodes.json and kin/src/ via the Prague sources.py environment.
The old kinsky_match and kinsky_art registrations remain untouched because
they describe the *source mosaics*, before the 2023 masonry setback.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

from kinsky_ipr import FACADES, ROOT, STEP, ORIGIN
from kinsky_match import W, SPAN, FIRST, LAST, basis, controls, pose, project, solve, xyz
from photos import decompress
from sources import MeshData, visible

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[2]/'web/europe/prague'
EDGE=np.array([*FACADES['north'],*FACADES['main'][1:],*FACADES['south'][1:]])
length=np.linalg.norm(np.diff(EDGE,axis=0),axis=1)
tangent=np.diff(EDGE,axis=0)/length[:,None]
normal=tangent[:,::-1]*[-1,1]
# Before the 12 cm mean plaster / reveal offset. Inset is negative.
BACK=np.array([[-.945,-1.036],[-1.25,-1.25],[-.997,-1.077],[-1.077,-1.255],[-1.603,-1.603],[-1.329,-1.073]])


def cloud():
    cache=ROOT/'frontReal.npz'
    if cache.is_file():return np.load(cache)['pts']
    model=MeshData()
    nodes=json.loads(Path('nodes.json').read_text())
    try:
        levels=[]
        for i,key in enumerate(('fine','detail','closeup')):
            src=[n for n in nodes[key] if visible(n,(710,-184,747,-137))]
            sample=[]
            for _,pts,_,_,_ in decompress(model.read,src):
                x,y,z=pts.T
                sample.append(pts[(x>710)&(x<747)&(y>5.87)&(y<34)&(z>-184)&(z<-137)])
            q=np.unique(np.vstack(sample).round(4),axis=0)
            levels.append(np.column_stack((q,np.full(len(q),i))))
        pts=np.vstack(levels)
        np.savez_compressed(cache,pts=pts)
        return pts
    finally:
        model.close()


def setback():
    x,y,z,l=cloud().T
    diff=np.stack((x,z),axis=1)[:,None,:]-EDGE[None,:-1,:]
    u=(diff*tangent[None]).sum(-1)
    d=(diff*normal[None]).sum(-1)
    for k in range(6):
        valid=(l>0)&(y>7.88)&(y<21.89)&(u[:,k]>.19)&(u[:,k]<length[k]-.21)&(np.abs(d[:,k]+1.)<.65)
        if k in [1,4]:
            q=d[valid&(y>13.8),k]
            print(k,'chamfer',len(q),'high marks',q.round(3).tolist())
            continue
        if k in [2,3]:
            s=u[:,k]+(length[2] if k==3 else 0)
            valid&=(s>1.55)&(s<39.3)
            zone=(np.abs(s-(11.7 if k==2 else 29.02))<4.41).astype(float)
        else:
            zone=np.zeros_like(x)
        valid&=(y<11.5)|(y>13.92)
        if k==0:valid&=u[:,k]<12.2
        if k==5:valid&=u[:,k]>1.7
        def residual(q):
            fit=q[0]+q[1]*(u[:,k]/length[k])+q[2]*zone
            return (fit-d[:,k])[valid]
        r=least_squares(residual,[-1.,0.,0.],loss='cauchy',f_scale=.126)
        ends=np.cumsum(r.x[:2])
        print(k,int(valid.sum()),'envelope',ends.round(3),'order',round(r.x[2],3))
        if np.max(abs(ends-BACK[k]-.12))>.048:raise ValueError('Re-fit elevation '+str(k))


def flues():
    heights=np.load(ROOT/'height.npz')['cm']*.01
    # Rectangles in the 4 cm IPR raster. Isolate the four caps from the
    # inclined tiled roof. The counts of openings come from K36, not DSM.
    for i,(x,y,r,b,cap) in enumerate([(438,295,549,372,33.25),(548,557,622,630,32.82),
                                      (552,629,637,735,32.95),(630,898,721,985,32.8)]):
        a=heights[y:b,x:r]
        v,u=np.where(a>cap)
        points=np.column_stack((u+x+.5,v+y+.5))*STEP+ORIGIN
        centre,extent,angle=cv2.minAreaRect(points.astype('float32'))
        print('chimney',i+1,'Y',round(a.max(),3),'centre',np.round(centre,3),
              'size',np.round(extent,3),'degrees',round(angle,2))


def front(k):
    points,obs,start=controls(k)
    for j,(x,h,z) in enumerate(points):
        dx=x-EDGE[3,0]
        dz=z-EDGE[3,1]
        a,b=FIRST if dx*FIRST[0]+dz*FIRST[1]<0 else LAST
        u,d=W+dx*a+dz*b,dz*a-dx*b
        if h>=22.62:continue
        mid=16<u<25
        base=(-.997-.08*u/W if u<W else -1.077-.178*(u-W)/(SPAN-W))
        if abs(d)<.141 and h>7.14:
            # Outer edge of the jamb rather than the recessed glass.
            base+=.112+(.094 if 7<u<16.2 or 24.6<u<33.57 else .0)
            h={21.68:21.744,21.70:21.744,19.39:19.446,16.59:16.521,16.6:16.521,
               10.33:10.125 if mid else 10.205,8.04:8.12 if mid else 8.25}.get(h,h)
        if u<1.:u+=.835*(1-u/2.195)
        if u>39.:u-=1.024*(1-(SPAN-u)/2.195)
        points[j]=xyz(u,h,d+base)
    if k==28:
        # Read the actual outer tips of the projecting gutter, not the
        # cornice shadow. The centres of the two oculi use the curved wall.
        points[64:66]=[xyz(0,22.77,.15),xyz(SPAN,22.77,.15)]
        obs[64:66]=[[258,900],[3648,910]]
    if k in (28,36,22):
        # Shared fit to the white arrises under the two tiled crowns,
        # and to the intersection of the muntins at the two oculi.
        idx=68 if k==28 else 39
        points[idx:idx+4]=[xyz(11.670,26.080,.042),xyz(29.021,25.987,-.061),
                            xyz(4.533,25.550,-1.327),xyz(36.131,25.523,-1.306)]
        obs[idx:idx+4]={28:[[1215,635],[2663,643],[692,743],[3209,747]],
                        36:[[804,1065],[1573,1185],[590,1034],[1976,1251]],
                        22:[[1003,1186],[2370,956],[661,1324],[3146,922]]}[k]
    return points,obs,start


def south(k):
    # K36 observations are held out of the tower fit.
    if k==36:
        obs=[(2269,1475),(2331,1435),(2399,1397),(2450,1355),
             (2272,1615),(2332,1568),(2398,1524),(2449,1488)]
    else:
        obs=[(1000,685),(1061,711),(1122,735),(1172,752),
             (1000,768),(1060,784),(1121,803),(1171,821),
             (1001,867),(1061,885),(1120,901),(1171,916),
             (1001,979),(1061,990),(1120,999),(1171,1006)]
    pts=[]
    for h in [21.68,19.39,16.59,13.75][:len(obs)//4]:
        for x in [4.66,7.28,10.4,13.08]:
            u=x-length[4]
            d=-1.209+.256*u/length[5]
            a,b=EDGE[5]+tangent[5]*u+normal[5]*d
            pts.append((a,h,b))
    return np.asarray(pts),np.asarray(obs)


def rms(diff):
    return float(np.sqrt((diff**2).sum(-1).mean()))


def rear_caps():
    # Ridge of the same palace, across the courtyard. In K36 the
    # northern end cap and first eight stacks are visible before the
    # adjoining slate roof intervenes. Distances along and across the
    # ridge are measured in the IPR elevation raster, in metres.
    stations=np.array([[.03,.86,30.76],[4.77,-.14,30.02],[8.54,-.10,30.02],
        [11.71,-.10,30.08],[15.79,-.05,29.94],[19.19,-.13,30.01],
        [26.15,-.16,30.05],[30.06,-.17,30.04],[31.84,-.18,30.04]])
    pixels=np.array([[1596,392],[1766,424],[1893,432],[2005,434],[2145,443],
                     [2259,450],[2520,462],[2659,469],[2731,472]])
    v=np.array([15.45,37.95])/np.hypot(15.45,37.95)
    x,z=([767.,-209.8]+stations[:,:1]*v+stations[:,1:2]*v[::-1]*[-1,1]).T
    return np.c_[x,stations[:,2],z],pixels


def align(k):
    points,obs,start=front(k)
    q,_=solve(k)
    if k==36:
        # Depth check. A frontage-only fit puts the second row of
        # stacks over 60 pixels to the left. Move to the nearest clear
        # line of sight on the northeast face of the IPR tower gallery.
        q[:3]=[659.52,50.43,-64.47]
        rear,uv=rear_caps()
        points=np.vstack([points,rear])
        obs=np.vstack([obs,uv])
        def loss(x):
            return (project(np.r_[q[:3],x],k,points)-obs).ravel()
        q=np.r_[q[:3],least_squares(loss,q[3:],loss='soft_l1',f_scale=8.).x]
    else:
        def loss(x):
            return np.r_[(project(x,k,points)-obs).ravel(),
                         (x-start)*np.array([.1,18.,.1,.1,.1,.005,.6])]
        q=least_squares(loss,q,loss='soft_l1',f_scale=9.).x
    error=rms(project(q,k,points)-obs)
    camera=dict(**pose(q,k),anchors=len(obs),rms=round(error,2))
    print(k,'front',len(obs),round(error,2),'pose',q.round(3))
    if k==36:
        pts,side=south(k)
        error=rms(project(q,k,pts)-side)
        print('K36 south check',len(pts),round(error,2))
        camera['check']={'count':len(pts),'rms':round(error,2)}
    return camera


def bell():
    # Reference only. Do not alter either the survey or house 79642.
    survey=json.loads((WEB/'stoneBell/survey.json').read_text())
    q=survey['windows']
    lo,hi=survey['levels'][1::2]
    y,z,w,d,t=survey['bands']
    h=11.99
    marks=[[.045,lo,p] for p in q[0]]+[[.045,hi,p] for p in q[1]]
    marks.extend([[-.13,y,h+.023],[-.13,z,h+.023],[0,w,h],[-.4,d,h],
                  [-.432,t,h],[-.432,t,-.638],[7.0422,38.164,4.2450],
                  [7.0205,38.124,7.9520],[.03,7.334,h-.083],
                  [-.06,survey['entry'][1],survey['entry'][0]]])
    pixels=[[1271,862],[1376,851],[1494,842],[1274,678],[1378,662],[1495,643],
            [1596,960],[1596,747],[1596,566],[1598,533],[1598,468],[1166,547],
            [1417,326],[1539,296],[1595,1214],[1366,1022]]
    a=np.arctan2(5.1,10.85)
    s,c=np.sin(a),np.cos(a)
    rotation=np.array([[c,0,-s],[0,1,0],[s,0,c]])
    return np.array(marks)@rotation+[737.35,0,-145.6],np.array(pixels)


def k86_front():
    pixels=[[289,828],[309,824],[339,812],[366,800],[395,792],[449,774],[486,769],[531,757],
            [591,736],[643,722],[697,715],[781,693],[853,677],
            [288,878],[308,873],[338,861],[365,856],[394,850],[448,835],[486,830],[529,821],
            [592,805],[642,797],[696,786],[780,772],[852,757],
            [284,954],[307,950],[337,942],[365,938],[394,929],[446,919],[484,912],[529,906],
            [588,898],[637,891],[692,886],[777,873],[850,863],
            [236,804],[905,599],[349,696],[625,595],[820,552]]
    points=front(86)[0]
    head=points[:13].copy()
    head[:,1]=21.744
    shared=front(28)[0]
    return np.vstack([head,points[:26],shared[[64,65,68,69,71]]]),np.array(pixels)


def k86_fit(ay=.12):
    groups=[k86_front(),south(86),bell()]
    start=np.array([705.,8.92,-119.,-42.,2.,1330.,0.,0.,410.,1.])
    sigma=np.array([15.,.12,15.,17.,.43,640.,.32,230.,260.,ay])
    def errors(q):
        out=[]
        for points,pixels in groups:
            a=(points-q[:3])@basis(q).T
            b=a[:,:2]/a[:,2:]*[q[5],q[5]*q[9]]+[960+q[7],719.5+q[8]]
            out.append(b-pixels)
        return out
    def loss(q):
        return np.concatenate([(q-start)/sigma]+[(a/h).ravel() for a,h in zip(errors(q),[4,5,5])])
    q=least_squares(loss,start,loss='soft_l1',f_scale=2.).x
    diff=errors(q)
    print('K86',q.round(4),'residual by face',[round(rms(a),3) for a in diff])
    return q,diff


def camera_return():
    q,diff=k86_fit()
    size=(1920,round(1439/q[9]))
    original=json.loads((HERE/'kinsky_media.json').read_text())['86']
    # This photograph has undergone vertical perspective correction.
    # Match its pixel aspect in one dimension only. No crops or local warps.
    src=cv2.imread(original['file'])
    if src is None or list(src.shape[:2][::-1])!=original['size']:
        raise ValueError('Missing original K86')
    out=ROOT/'corrected/k86.jpg'
    out.parent.mkdir(exist_ok=True)
    cv2.imwrite(str(out),cv2.resize(src,size,interpolation=cv2.INTER_CUBIC),[1,97])
    marks=np.vstack(diff)
    ref={**original,'file':str(out),'sourceSize':original['size'],'size':list(size)}
    photo=dict(key='ksk86',label='金斯基宫南窗与石钟之家的尖拱',**pose(q[:7],86,size[0]/size[1]),
               hShift=round(-q[7]/960,7),shift=round(-q[8]/719.5,7),
               anchors=len(marks),rms=round(rms(marks),2),photo=ref,
               frame=[1200,round(1200*size[1]/size[0])])
    right,down,forward=basis(q)
    centre=forward-right*q[7]/q[5]-down*(q[8]/q[5]/q[9])
    photo['walk']=dict(eye=photo['eye'],target=(q[:3]+16*centre).round(5).tolist(),fov=56)
    return photo


def update(write=False):
    pairs=json.loads((HERE/'palaceCameras.json').read_text())
    targets=[align(k) for k in (28,36)]
    for meta,camera in zip(pairs,targets):meta.update(camera)
    ret=camera_return()
    views={'K28':pairs[0],'K36':pairs[1],'K22':align(22),'KCT':align('CT'),'KNG':align('NG')}
    views={name:{**v,'w':1280,'h':round(1280/ratio)} for (name,v),ratio in zip(
            views.items(),[1.5,1.5,1.5,1318/743,524/350])}
    views['K86']={**ret,'w':ret['frame'][0],'h':ret['frame'][1]}
    views['Kwalk']={**ret['walk'],'foot':True,'w':1280,'h':854}
    views['Knight']={**views['KNG'],'night':1}
    (ROOT/'cals.json').write_text(json.dumps(views,ensure_ascii=False,indent=2)+'\n')
    if write:
        for name,data in [('palaceCameras',pairs),('kinskyReturn',ret)]:
            (HERE/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--write',action='store_true',help='Update the two camera registrations')
    args=parser.parse_args()
    setback()
    flues()
    update(args.write)
