"""Adjust three photographs to a common folded street elevation.

Use the world coordinates from the IPR 2023 cross sections and
the independently adjusted St Nicholas tower and dome landmarks.
The 2018 camera is frozen at the cupola.street157() value.
"""
import argparse
from pathlib import Path
import json
import sys
import numpy as np
from scipy.optimize import least_squares
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from roofline.registration import axes,project
from mala_terrain import Patch
from tram import observations,write_vehicle

def Z(u,h,d=0):
    start=np.array([-564.698,-94.327])
    delta=np.array([-557.448,-127.227])-start
    v=delta/np.linalg.norm(delta)
    q=start+u*v+d*v[::-1]*[-1,1]
    return np.array([q[0],h,q[1]])

def at(key):
    return {'t/1/end':[-563.,85.9488,-148.785],
        't/1/dial':[-563.077,66.2316,-145.364],
        't/1/arch':[-563.0705,62.2506,-145.653],
        'd/2/end':[-576.681,86.0494,-162.338],
        'd/2/sun':[-576.681,84.5926,-162.338]}[key]
C=np.array([-555.799206373812, 10.582110833475983, -44.202691651522855, -93.5596578055889, 1.9855736358029568, 1356.663402401639, 0.012692240954188558, 8.381859984827948, 353.5427351462121])
centers={27:np.array([535,802.5]),28:np.array([480,640]),157:np.array([480.,640.5])}
obs={
27:[
 [(169,879),(259,925),(336,963),(402,996),(457,1026),(504,1053),(537,1074),(570,1094),(594,1108)],
 [(168,1055),(259,1090),(336,1114),(402,1138),(457,1157),(504,1175),(538,1193),(569,1208),(594,1215)],
 [(167,1248),(259,1262),(336,1272),(402,1281),(457,1291),(499,1310)]],
28:[
 [(316,577),(339,566),(368,556),(400,542),(436,531),(479,514),(525,501),(579,485),(633,465)],
 [None,(340,650),(368,646),(400,641),(437,633),(479,624),(525,614),(580,604),(634,596)],
 [None,None,None,(400,731),(438,728),(483,741)]],
157:[
 [(370,740),(401,755),(428,769),(453,783),(475,793),(495,804),(508,817),(522,826),(533,831)],
 [(369,834),(400,847),(428,859),(452,869),(474,877),(495,885),(508,894),(521,900),(533,904)],
 [(369,934),(399,940),(426,944),(449,949),(471,953),(487,965)]]}
initial={
27:np.array([-550.89,11.44,-76.2,-115,12,1353.,0.,0.,0.]),
28:np.array([-543.12,12.84,-127.9,146.,9.,948.,0.,0.,0.])}
fixed={
27:[(at('t/1/end'),[565,151]),(at('t/1/dial'),[556,422]),(at('t/1/arch'),[556,501]),(at('d/2/end'),[396,344]),(at('d/2/sun'),[395,373]),([-557.264,22.751,-142.475],[676,1181])],
28:[(Z(34.89,27.76,.41),[815,208]),(Z(28.41,24.55,.49),[653,404])]}
# 2023 integrated mesh section. Measured normal distances have scatter
# of a few decimetres in the window strips. The wall bows at u~16.
a=np.array([2.952,6.194,9.397,12.633,15.874,19.037,22.014,25.131,27.771,22.62,18.84,14.86,.301,.667,.278])
scale=[.121]*9+[.124,.127,.159,.145,.166,.169]
def f(u,h,b):
 d=np.interp(u,[0,16.74,28.42],b[-3:])
 return Z(u,h,d)
def fit(holdout=False):
 z0=np.r_[a,initial[27],initial[28]]
 priors=np.r_[scale,[5,.62,9,21,17,323,2.5,17,140],[5.1,.64,8,32,16,407,3,14,115]]
 def unpack(z):
  return {27:z[15:24],28:z[24:33],157:C}
 def data(z):
  for k,p in unpack(z).items():
   points=[(f(z[i],z[9+j]-.48*(j==2 and i==5),z[:15]),px) for j,row in enumerate(obs[k])for i,px in enumerate(row)if px]
   xyz,pixels=zip(*(points+fixed.get(k,[])))
   yield k,project(p,xyz,centers[k])-np.array(pixels)
 def err(z):return np.concatenate([(z-z0)*3.1/priors]+[d.ravel() for k,d in data(z) if not holdout or k!=157])
 q=least_squares(err,z0,loss='soft_l1',f_scale=4.,max_nfev=270,x_scale='jac')
 b=q.x[:15]
 p=unpack(q.x)
 return b,p,dict(data(q.x))

def corner():
    # V28 also contains the near side of the 270/3 turret. Observe
    # the exposed arris and the two nearest jambs rather than a guessed
    # centre of a clipped window. Same geometry as oriel.js.
    radius=1.838
    def rim(deg,h):
        angle=np.deg2rad(deg)
        return [-539.196+radius*np.cos(angle),h,-125.499+radius*np.sin(angle)]
    da=np.rad2deg(.511/radius)
    a=236.30+da
    b=313.12-da
    return [
        ([-539.632,11.49,-126.289],[104,856]),([-539.632,16.175,-126.289],[102,597]),
        (rim(a,17.501),[121,486]),(rim(a,19.72),[121,339]),
        (rim(a,21.388),[124,247]),(rim(a,23.619),[125,102]),
        (rim(b,17.501),[42,474]),(rim(b,19.72),[48,321]),
        (rim(b,21.388),[51,223]),(rim(b,23.619),[54,73])]

def register28(b,p):
    # Fix both buildings to the shared adjustment. Only this one camera
    # changes. At roughly half the range the same surveying uncertainty
    # projects to more pixels on the foreground pier.
    first=[(f(b[i],b[9+j]-.48*(j==2 and i==5),b[:15]),px)
        for j,row in enumerate(obs[28])for i,px in enumerate(row)if px]+fixed[28]
    def error(q,points):
        xyz,uv=zip(*points)
        return project(q,xyz,centers[28])-uv
    second=corner()
    def residual(solution):
        q=solution[:9]
        car=observations(solution[9])
        reg=(q-p)*3/np.array([3.1,.65,5.,8.,5.,221.,.52,14.,51.])
        return np.r_[error(q,first).ravel(),.75*error(q,second).ravel(),.52*error(q,car).ravel(),reg]
    # The ground survey rises into an obstacle north of the exposure.
    # Keep a camera-width setback and check the chosen site in check.cjs.
    lower=np.full(10,-np.inf)
    lower[2]=-144.21
    initial=np.r_[p,154.483]
    q0=least_squares(residual,initial,bounds=(lower,np.inf),x_scale='jac',loss='soft_l1',f_scale=6.).x
    q,s=q0[:9],q0[9]
    vehicle=error(q,observations(s))
    print('V28 car controls',stats(vehicle),'track 1 at',s)
    before=error(p,second)
    a,c=error(q,first),error(q,second)
    print('V28 new foreground controls before/after',stats(before),stats(c))
    print('V28 original controls before/after',stats(error(p,first)),stats(a))
    assert stats(c)[1]<16 and stats(a)[1]<7.8 and stats(vehicle)[1]<15.1
    return q,a,c,vehicle,s

def camera(key,p):
    r,down,forward=axes(p)
    w,h=map(int,centers[key]*2)
    eye=p[:3]
    fov=round(float(np.rad2deg(2*np.arctan(.5*h/p[5]))),7)
    return dict(w=w,h=h,eye=eye.round(7).tolist(),target=(eye+20*forward).round(7).tolist(),
        up=(-down).round(8).tolist(),fov=fov,shift=round(-2*p[8]/h,8),hShift=round(-2*p[7]/w,8))

def stats(diff):
    d=np.linalg.norm(diff,axis=1)
    return len(d),round(float(np.sqrt(np.mean(d**2))),4),round(float(d.max()),4)

def scenes(tram_path=None):
    source=json.loads((HERE/'origins.json').read_text())
    b,params,err=fit()
    holdout=stats(fit(holdout=True)[2][157])
    print('V157 excluded from facade fit',holdout)
    assert holdout[1]<5 and holdout[2]<9
    print('survey intervals and vertical axes',b.round(4))
    assert abs(b-np.array([2.9507,6.1671,9.3808,12.6273,15.8446,19.0745,22.0395,25.1181,
        27.7681,22.5409,18.6366,14.8195,.1805,.7754,.6039])).max()<.0002
    params[28],old,near,car,station=register28(b,params[28])
    if tram_path:write_vehicle(tram_path,station)
    err[28]=np.vstack([old,near,car])
    top=Patch((-574.,-153.,-523.,-44.))
    for k,diff in err.items():
        n,rms,peak=stats(diff)
        print(k,n,rms,peak)
        assert rms<{27:4.1,28:11.9,157:2.9}[k]
        if k==157:continue
        p=params[k]
        shot=camera(k,p)
        w,h=shot.pop('w'),shot.pop('h')
        r,down,v=axes(p)
        eye=p[:3].copy()
        eye[1]=float(top.sample(eye[[0,2]]))+1.63
        target=p[:3]+27*(v-r*p[7]/p[5]-down*p[8]/p[5])
        photo={a:c for a,c in source['v'+str(k)].items()if a not in ('sha256','asset')}
        title='沿电车轨道望圣尼古拉钟楼' if k==27 else '回望金葡萄之家'
        text='从路口向北看九列窗洞、两座三角阁楼和转角门廊。' if k==27 else '转角的金葡萄标记下方有两座拱门，沿街立面在此转向广场。'
        extra={}
        stat=f'实拍缩至 {w} 像素宽。{n} 处拟合标记的均方根偏差为 {rms:.2f} 像素。两张实拍都参与了窗轴测量。'
        if k==28:
            groups=[dict(name=name,n=len(e),rms=stats(e)[1],peak=stats(e)[2])
                for name,e in [('金葡萄之家',old),('金钥匙之家转角',near),('7156 号电车',car)]]
            stat=(f'实拍缩至 {w} 像素宽。对街 {len(old)} 点均方根偏差 {stats(old)[1]:.2f} 像素，'
                  f'近景转角 {len(near)} 点 {stats(near)[1]:.2f} 像素，电车 {len(car)} 点 {stats(car)[1]:.2f} 像素。三组都参与了相机拟合。')
            text='右侧是金葡萄之家的双拱门，左侧金钥匙之家的圆窗塔悬挑在路口上方。20 路电车停在 2007 年照片中的弯道上。'
            extra['controlGroups']=groups
        yield dict(key='karmel'+str(k),title=title,read=text,frame=[w,h],**shot,n=n,rms=rms,peak=peak,
            photo=photo,fly=dict(eye=eye.round(7).tolist(),target=target.round(7).tolist(),up=shot['up'],fov=shot['fov']),
            stat=stat,**extra)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    parser.add_argument('--c157',type=Path)
    parser.add_argument('--tram',type=Path)
    args=parser.parse_args()
    rows=list(scenes(args.tram))
    if args.output:args.output.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
    if args.c157:args.c157.write_text(json.dumps(camera(157,C),indent=2)+'\n')
