"""Independent observations for Staroměstské náměstí.

Read L3 camera metadata only. The six screen positions were read around
the globe group, working within 64-pixel cutouts enlarged to 357 pixels.
For source and video registration see scripts/europe/tyn/square.py.
"""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
from scipy.optimize import least_squares
from storch_register import HERE,ROOT,source,world,solve,project

def lamp_centres():
    rows=json.loads((HERE.parent/'tyn/square.json').read_text())
    boxes=np.array([[220,188],[219,211],[214,232],[208,255],[202,279],[196,304]])
    observed=boxes+np.array([[199,116],[185,118],[177,121],[178,122],[179,105],[177,93]])*64/357.
    assert [v['time'] for v in rows]==[5.,5.5,6.,6.5,7.,7.5]
    def screen(row,pt):
        eye=np.array(row['eye'])
        z=np.array(row['target'])-eye
        z/=np.linalg.norm(z)
        x=np.cross(z,row['up'])
        x/=np.linalg.norm(x)
        p=np.array([x,np.cross(z,x),z])@(pt-eye)
        f=row['h']*.5/np.tan(np.deg2rad(row['fov']*.5))
        return p[:2]/p[2]*f+np.array([row['w'],row['h']])*.5
    def residual(pt):
        return np.asarray([screen(v['projection'],pt)for v in rows])-observed
    # 4.85 m luminous centre above the surveyed ground in globes.js.
    actual=np.array([722.32,12.343,-107.2])
    before=np.array([720.54,12.343,-107.16])
    def rms(x):return np.sqrt(np.mean(np.sum(x*x,axis=1)))
    print('L3 103979 at 640x360')
    for r,res in zip(rows,residual(actual)):
        print(r['time'],'s signed pixel residual',np.round(res,2).tolist())
    print('planimetric inventory, adopted lamp RMS',round(rms(residual(before)),3),round(rms(residual(actual)),3))
    for h in [12.2,12.343,12.4]:
        sol=least_squares(lambda p:residual(np.array([p[0],h,p[1]])).ravel(),actual[::2])
        print('conditional fit at Y',h,sol.x.round(3))
    if rms(residual(before))<=rms(residual(actual)):raise RuntimeError('Recheck lamp registrations')

def canvas():
    cc,_=solve()
    # World eye and d put all four 550 feet on the same line. The
    # centre pins of 549 are observed in the adjoining restaurant.
    sill=[[1.013,5.42,10.214,142,1240],[5.397,5.42,10.179,234,1241],
          [7.904,5.42,10.159,297,1241],[12.26,5.42,10.124,431,1243]]
    for u,d,h,x,y in sill:
        px=project(19,cc[19],world(2,u,h,d))
        print('A19 550 post',u,'xy residual',np.round(px-[x,y],2))
    for u,d,h,x,y in [(2.317,6.022,10.966,584,1180),
                      (5.289,5.606,10.914,767,1179),
                      (2.317,2.409,11.01,714,1190)]:
        px=project(19,cc[19],world(3,u,h,d))
        print('A19 549 apex',u,'xy residual',np.round(px-[x,y],2))

def courses(q):
    # Measured direction of the ribs and the stagger between rows.
    x=cv2.cvtColor(q[269:474,256:792],cv2.COLOR_BGR2GRAY).astype('f4')
    ft=x-cv2.GaussianBlur(x,(0,0),4.3)
    def corr(dx,dy):
        a,b=ft[8:158,28:490],ft[8+dy:158+dy,28+dx:490+dx]
        return np.sum(a*b)/np.maximum(.0001,np.sqrt(np.sum(a*a)*np.sum(b*b)))
    ac=max((corr(i,j),i,j)for i in range(12,23)for j in range(-4,3))
    down=max((corr(i,j),i,j)for i in range(-6,12)for j in range(18,31))
    return ac[1:],down[1:],round(float(np.std(ft)),2)

def compare(folder):
    a=cv2.resize(cv2.imread(str(ROOT/'corrected/row90.jpg')),(1280,720),interpolation=cv2.INTER_AREA)
    q=cv2.imread(str(folder/'row90.jpg'))
    if q is None or q.shape!=a.shape:raise ValueError('Render row90 with storch_capture.cjs first')
    print('V90 source, model course dx/dy and high frequency sigma',courses(a),courses(q))
    for name,u,v,w,h in [('551',296,288,740,395),('550',629,673,1089,713),('553',589,71,741,176)]:
        z=[np.median(im[v:h,u:w,::-1].reshape(-1,3),axis=0)for im in [a,q]]
        print(name,'sampled RGB, source and model',np.int32(z).tolist())

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--images',type=Path)
    args=parser.parse_args()
    for k in [10,19,33,90,101,110]:source(k)
    lamp_centres()
    canvas()
    if args.images:compare(args.images)
