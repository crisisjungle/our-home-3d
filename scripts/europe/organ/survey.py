"""Southern 16th-century organ seen from the ambulatory in Milan Cathedral.
Survey units are metres. X=0 is the centreline between the two crossing
piers at 107.2 and 116.8. Z grows into the ambulatory. Pixel observations
are on photographs with EXIF rotation applied and width W.
"""
import json
import sys
from pathlib import Path
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
from functools import lru_cache

here=Path(__file__).resolve().parent
milan=Path(sys.argv[1])/'milan'
root=milan/'organ'
sys.path.insert(0,str(here.parent/'ambulatory'))
from visconti import project

W={56:1000,95:650,165:864,84:1060,69:604,70:604,81:800,82:800,83:960,65:500,72:750,73:1000,68:1200}
def image(i,w=None):
    path=root/f'{65 if i==165 else i}-full.jpg' if i!=65 else milan/'choir65-full.jpg'
    a=cv.imread(str(path))
    if w is None:w=W[i]
    if w and a.shape[1]!=w:a=cv.resize(a,(w,round(w*a.shape[0]/a.shape[1])),interpolation=cv.INTER_AREA)
    return a

def rays(p,px):
    uv=(np.atleast_2d(px)-p[7:9])/[p[6],-p[6]]
    q=uv.copy()
    for j in range(8):q=uv/(1+p[9]*np.sum(q*q,axis=1,keepdims=True))
    return np.c_[q,-np.ones(len(uv))]@Rotation.from_euler('YXZ',p[3:6]).as_matrix().T

def back(p,px,d,axis=2):
    r=rays(p,px)
    return p[:3]+r*((np.atleast_1d(d)-p[axis])/r[:,axis])[:,None]

def eastEye():
    a=json.loads((here.parent/'ambulatory/gospel/survey.json').read_text())['cameras']['65']
    p=np.array(a)
    # Adapt the oblique glass survey to this church frame.
    A=Rotation.from_euler('Y',np.pi+.7757)
    p[:3]=A.apply(p[:3])+[144.475-112,5.699661,14.264]
    p[3:6]=(A*Rotation.from_euler('YXZ',p[3:6])).as_euler('YXZ')
    p[6:9]*=W[65]/2772
    return p

# Survey targets in the same order as the shaft and entablature records.
# At each horizontal we take both ends. Missing observations are zero.
# Hinge positions are measured on the side of the canvas facing the organ.
records=[
    # positions from ground up, clockwise from left
    ("westPost",  [3.48,.02,12.05], [0,0,0,0],[0,0,0,0],[112,831,424,825]),
    ("portal",    [.981,.02,11.51], [0,0,0,0],[292,851,0,0],[238,825,305,825]),
    ("jamb",      [.981,2.63,11.51], [345,943,457,943],[294,760,360,760],[240,726,305,726]),
    ("southDoor", [2.41,2.46,11.56],[232,960,572,958],[229,770,430,771],[165,737,375,737]),
    ("frieze",    [3.42,3.39,12.12], [151,880,655,879],[180,723,480,724],[111,689,425,690]),
    ("niche",     [2.21,4.2,11.59], [266.5,817.5,542,817.5],[246,688,412,688],[185,653,358,653]),
    ("shelf",     [3.42,5.02,12.06],[165,763,644,763],[185,656,474,656],[120,616,423,618]),
    ("oculi",     [2.04,5.71,11.54],[276.5,704.5,528,702.5],[251,616,407,616],[191,575,353,578]),
    ("window",    [.861,6.45,11.54],[346,652,452,650],[295,583,362,582],[239,543,307,544]),
    ("cornice",   [3.69,6.44,12.86],[143,613,658,611],[171,564,487,561],[108,519,436,524]),
    ("rail",      [3.59,7.51,12.83],[153,545,649,540],[176,517,481,513],[114,468,433,477]),
    ("pilasters", [2.91,8.19,11.48],[220,505,581,501],[216,486,441,482],[152,437,390,444]),
    ("capital",   [2.91,16.5,11.48],[244,262,551,261],[228,314,426,312],[165,255,377,264]),
    ("flues",     [2.38,8.17,10.7],[267,516,527,516],[249,495,407,493],[187,446,353,451]),
    ("shell",     [2.38,15.41,10.7],[290,296,511,296],[255,339,401,339],[194,287,347,291]),
    ("arch",      [4.06,18.8,11.47],[202,183,598,174],[198,269,457,258],[142,194,409,218]),
]
# lower hinge then outer end, upper hinge then outer end on each wing
wings={
    81:[[207,500,62,434,237,224,116.4,173.6],[588,500,683,404,562,227,632.4,130.4]],
    69:[[204,484,0,0,223,298,0,0],[450,480,0,0,433,296,0,0]],
    70:[[0,0,0,0,0,0,0,0],[401,447,0,0,385,258,0,0]],
}
# Approximate lower corner and the high crossing of the top section.
# Allow the card thickness to show in the lateral observation.
def corners(a):
    w,x,d,y,h,A,B=a
    out=[]
    for s,t in [(-1,A),(1,B)]:
        dx=x*s+w*np.cos(t)*s
        dz=d+w*np.sin(t)
        for j in [y,y+h]:out.extend([[x*s,j,d],[dx,j,dz]])
    return np.array(out)

C0={
    81:np.array([.016,1.513,26.81,0.,.511,0.,874.,400.,540.,-.003]),
    69:np.array([-.554,1.56,30.28,-.007,.45,-.008,697.,302.,456.,-.049]),
    70:np.array([1.726,1.55,29.8,.04,.416,.018,697.,302.,456.,-.049]),
}
def initial():
    return np.r_[np.ravel(list(C0.values())),3.32,3.45,11.545,9.765,8.37,1.141,1.348,np.ravel([a[1] for a in records])]
def decode(a):
    return dict(zip(C0,a[:30].reshape(-1,10))),a[30:37],a[37:].reshape(-1,3)
def errors(a,show=False):
    C,F,P=decode(a)
    X=P.repeat(2,axis=0);X[::2,0]*=-1
    er=[]
    Q=corners(F)
    q=project(eastEye(),Q)
    er.extend((q[1]-[57.5,56])/[3.4,3.4])
    er.extend((q[5]-[206.5,342.8])/[2.0,2.6])
    er.extend([(q[4,0]-7)/6,(q[4,1]-328)/3.1])
    if show:print('east',q[[1,4,5]].round(2))
    x={r[0]:row for r,row in zip(records,P)}
    for j,(i,c) in enumerate(C.items()):
        O=np.array([r[j+2] for r in records]).reshape(-1,2)
        y=project(c,X)
        r=np.where(O==0,0,y-O)
        z=np.array(wings[i]).reshape(-1,2)
        t=project(c,Q)
        b=np.where(z==0,0,t-z)
        e=c-C0[i]
        er.extend(e/[1.25,.14,1.93,.11,.043,.028,20 if i==81 else 20,19 if i==81 else 5,22 if i==81 else 5,.014 if i==81 else .036])
        er.extend(r.ravel()/(2.25 if i==81 else 1.86))
        if i==81:
            b[[0,2,4,6]]*=.47
            b[[1,3,5,7]]*=1.6
        er.extend(b.ravel()/(3 if i==81 else 5.5))
        if show:print(i,c.round(4),'\n',r.reshape(-1,4).T.round(1),'\nshutters',t.T.round(1))
    er.extend((C[69][6:]-C[70][6:])/[3.,1.,1.,.004])
    er.extend((F-initial()[30:37])/[.58,.42,.41,.79,1.19,.43,.34])
    er.extend([(F[0]-F[1]+.059)/.097])
    for k,b in enumerate(P):
        er.extend((b-records[k][1])/[.48,.018 if k<2 else 1.57,.47])
    for k,h in [('portal','jamb'),('jamb','southDoor'),('portal','window'),('oculi','jamb'),('frieze','shelf'),('pilasters','capital'),('flues','shell')]:
        m=x[k]-x[h]
        er.append(m[2]/.107)
        if k=='portal' and h=='jamb' or k in ('frieze','pilasters','flues'):er.append(m[0]/.029)
    return np.array(er)

def rough(show=False):
    a=least_squares(errors,initial(),ftol=1e-7).x
    if show:
        errors(a,True);print(a[30:37].round(4));print(decode(a)[2].round(3))
    return a

# Use neighbouring stonework and the floor as independent ties between
# the wider frames. Scale space uses a RootSIFT descriptor on luminance.
@lru_cache(maxsize=3)
def features(i):
    path=root/f'features{i}.npz'
    if path.exists():
        with np.load(path) as z:return z['pix'],z['desc']
    w=2300
    I=image(i,w)
    L=cv.cvtColor(I,cv.COLOR_BGR2GRAY)
    L=cv.createCLAHE(1.92,(14,18)).apply(L)
    keys,desc=cv.SIFT_create(12400,contrastThreshold=.034).detectAndCompute(L,None)
    desc=np.sqrt(desc/(.01+desc.sum(1)[:,None]))
    pix=(np.float64([k.pt for k in keys])+.5)*W[i]/w
    np.savez(path,pix=pix,desc=desc)
    return pix,desc

@lru_cache(maxsize=None)
def cross(i,j):
    save=root/f'pair{i}-{j}.npz'
    if save.exists():
        with np.load(save) as z:return z['a'],z['b']
    P,A=features(i)
    Q,B=features(j)
    M=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=66))
    p,q=np.array([(m.queryIdx,m.trainIdx)for m,n in M.knnMatch(A,B,k=2) if m.distance<n.distance*.775]).T
    a,b=P[p],Q[q]
    F,mask=cv.findFundamentalMat(a,b,cv.USAC_MAGSAC,3.1,.999,12000)
    a,b=a[mask.ravel()>0],b[mask.ravel()>0]
    np.savez(save,a=a,b=b)
    return a,b

def tri(p,q,x,y):
    u,v=rays(p,x),rays(q,y); D=q[:3]-p[:3]
    n=np.cross(u,v)
    z=((np.cross(D,v)*n).sum(1)/(n*n).sum(1))
    return p[:3]+z[:,None]*u

def epi(p,q,x,y):
    u,v=rays(p,x),rays(q,y)
    n=np.cross(u,q[:3]-p[:3])
    return (n*v).sum(1)/np.linalg.norm(n,axis=1)*q[6]

@lru_cache(maxsize=1)
def epipoints():
    data=[]
    C,F,P=decode(rough())
    for i,j in ((69,70),(81,69),(81,70)):
        x,y=cross(i,j)
        A=tri(C[i],C[j],x,y)
        z=epi(C[i],C[j],x,y)
        mask=(np.abs(z)<3.)&(A[:,2]>8.9)&(A[:,2]<20.)
        # One tie in a neighbourhood, with separate holdout by cell.
        m=np.where(mask)[0]
        a=(x[m]//[17,17]).astype('i')
        m=m[np.unique(a[:,0]+a[:,1]*100,return_index=True)[1]]
        data.append((i,j,x[m],y[m],(np.arange(len(m))%4!=0)))
    return data

def check(a):
    C,F,P=decode(a)
    print('panels',F.round(4))
    for i,c in C.items():print(i,c.round(4))
    print('east',project(eastEye(),corners(F))[[1,4,5]].round(1))
    for i,j,x,y,m in epipoints():
        e=epi(C[i],C[j],x,y)
        print(i,j,len(x),np.percentile(np.abs(e[m]),[50,90]).round(3),len(x[~m]),np.percentile(np.abs(e[~m]),[50,90]).round(3))
    print(P.round(3))
def solve():
    a=rough()
    m=np.arange(len(a))
    def run(z):
        C,F,P=decode(z)
        err=list(errors(z))
        for i,j,x,y,k in epipoints():
            t=epi(C[i],C[j],x[k],y[k])
            err.extend(np.arctan(t/.68))
        return np.array(err)
    def fast(z):
        if np.array_equal(z[:30],a[:30]):return np.r_[errors(z),base]
        return run(z)
    for level in range(2):
        base=run(a)[len(errors(a)):]
        a=least_squares(fast,a,ftol=2e-7,max_nfev=40).x
    return a

def mapUV(p,X,Y,Z):
    r=Rotation.from_euler('YXZ',p[3:6]).as_matrix().astype('f')
    x=X-float(p[0]);y=Y-float(p[1]);z=Z-float(p[2])
    d=-1/(x*r[0,2]+y*r[1,2]+z*r[2,2])
    u=(x*r[0,0]+y*r[1,0]+z*r[2,0])*d
    v=(x*r[0,1]+y*r[1,1]+z*r[2,1])*d
    f=float(p[6])*(1+float(p[9])*(u*u+v*v))
    return u*f+float(p[7]),-v*f+float(p[8])
def sample(c,i,im,X,Y,Z,mode=cv.INTER_LINEAR):
    u,v=mapUV(c,X,Y,Z)
    k=im.shape[1]/W[i]
    return cv.remap(im,np.float32(u*k-.5),np.float32(v*k-.5),mode,borderMode=cv.BORDER_REPLICATE)

def xy(rect,res):
    x,y,X,Y=rect
    a,b=np.meshgrid((np.arange(round((X-x)*res),dtype='f')+.5)/res,(np.arange(round((Y-y)*res),dtype='f')+.5)/res)
    return x+a,Y-b

def xyz(p,i,x,y,z):
    a,b=mapUV(p,x,y,z)
    q=rays(p,np.stack([a,b],-1).reshape(-1,2)).astype('f')
    return (q/q[:,2:]).reshape(x.shape+(3,))

def sweep(C,rect,res,name,planes,base=81):
    # Plane sweep on the reference rays. Vary depth only, keeping the
    # coordinate system on the surface of a reference plate.
    ref=11.7
    X,Y=xy(rect,res)
    rays81=xyz(C[base],base,X,Y,ref)
    plates={i:cv.cvtColor(image(i,0),cv.COLOR_BGR2GRAY).astype('f')for i in C}
    def g(i,a,b,z):
        return sample(C[i],i,plates[i],a,b,z)
    def blur(v):return cv.boxFilter(v,-1,(11,11),borderType=cv.BORDER_REFLECT)
    A=g(base,X,Y,ref)
    U=blur(A);s=np.maximum(blur(A*A)-U*U,6)
    best=np.zeros_like(X)-4
    depth=np.empty_like(X)
    right=left=prev=best.copy()
    for k,z in enumerate(planes):
        x=X+rays81[:,:,0]*(z-ref)
        y=Y+rays81[:,:,1]*(z-ref)
        V=0
        for i in plates:
            if i==base:continue
            B=g(i,x,y,z)
            M=blur(B)
            t=np.maximum(blur(B*B)-M*M,6)
            V=V+(blur(A*B)-M*U)/np.sqrt(t*s)
        V=V/(len(C)-1)
        if k>0:right=np.where(depth==planes[k-1],V,right)
        m=V>best
        depth[m]=z;best[m]=V[m]
        left=np.where(m,prev,left)
        prev=V
    dz=planes[1]-planes[0]
    depth+=.5*dz*np.clip((right-left)/np.maximum(.000001,2*best-right-left),-1,1)
    X+=rays81[:,:,0]*(depth-ref)
    Y+=rays81[:,:,1]*(depth-ref)
    np.savez(root/(name+'.npz'),x=X,y=Y,z=depth,k=best,r=A)
    preview=np.uint8(np.stack([np.clip((depth-10.7)*101,0,255),np.clip(best,0,1)*255,A],axis=-1))
    cv.imwrite(str(root/(name+'.jpg')),preview)
    return X,Y,depth,best,A


@lru_cache(maxsize=None)
def points81(a):
    D={}
    for name in ('marble','cases'):
        with np.load(root/(name+'.npz')) as src:
            D[name]={k:src[k] for k in 'zk'}
    return D

def at(p,pts):
    xyz=back(p,pts,11.7)
    Z=np.full(len(pts),11.6)
    conf=np.zeros(len(pts))
    for name,data in points81(0).items():
        ymax=8.7 if name=='marble' else 19.65
        u=np.rint(151*(xyz[:,0]+4.4)-.5).astype('i')
        v=np.rint(151*(ymax-xyz[:,1])-.5).astype('i')
        h,w=data['z'].shape
        m=np.where((u>2)&(u<w-4)&(v>2)&(v<h-4))[0]
        v,u=v[m],u[m]
        z=data['z'][v,u];k=data['k'][v,u]
        b=k>conf[m]
        Z[m[b]]=z[b];conf[m[b]]=k[b]
    return back(p,pts,Z),conf

def more(p,i,log=False):
    x,y=cross(81,i)
    X,s=at(p,x)
    good=(s>.66)&(np.abs(X[:,0])<4.02)
    X=X[good];y=y[good]
    # Upward pitch, focal length, first estimate of principal point.
    a,f,v={
        82:(.48,1.417,.676),83:(.631,1.327,.386),84:(.316,1.648,.372),
        68:(.53,1.48,.331),72:(.401,1.007,.666),73:(.79,2.79,.666),
        165:(.593,1.784,.747),95:(.5,2.32,1.04)
    }[i]
    w=W[i]
    init=p.copy()
    init[4]=a
    init[6:]=[f*w,.5*w,v*w,0.]
    if i==72:init[2]=30.41
    if i==95:init[2]=40.
    # Two earlier oblique photos were made on a different day and with
    # different optics. The newer close views were taken in succession.
    width=w*(.034 if i not in (95,) else .17)
    scale=[.45,.14,.53,.12,.127,.045,.043*w,width,width,.028]if i in(82,83,84)else[3.,.18,4.,.3,.38,.081,.18*w,width,width,.049]
    if i==95:scale[2]=17.
    def cost(z,j):
        return np.r_[((project(z,X[j])-y[j])*850./w).ravel(),(z-init)/scale*1.3]
    zz=init.copy()
    U=len(y)
    m=np.arange(U)%4!=0
    for lim in (11,6,3.5,2.8):
        zz=least_squares(cost,zz,args=(m,),loss='cauchy',f_scale=lim*.67).x
        e=np.linalg.norm(project(zz,X)-y,axis=-1)*850/w
        m=(np.arange(U)%4!=0)&(e<lim)
    if log:print(i,U,sum(m),np.percentile(e[[k for k in range(0,U,4)]],[50,90]).round(3),zz.round(4))
    return zz

def reference():
    with (here/'survey.json').open() as f:stats=json.load(f)
    return {int(i):np.array(c)for i,c in stats['cameras'].items()},np.array(stats['shutters'])

def extract(C):
    for y,Y,name,d,z in [(1.,8.7,'marble',11.04,13.15),(8.2,19.65,'cases',10.28,12.55)]:
        sweep(C,(-4.4,y,4.4,Y),151,name,np.arange(d,z,.019,dtype='f'))

def run():
    cv.setRNGSeed(20241005)
    a=solve()
    check(a)
    C,F,P=decode(a)
    extract(C)
    # Different opening states in other years. Do not solve for a
    # shutter angle from those photos. They still help with the portal.
    out=dict(C)
    for i in (82,83,84,72,73):out[i]=more(C[81],i,True)
    out[65]=eastEye()
    measurements(a,out)
def measurements(a,out):
    C,F,P=decode(a)
    obs={}
    for i,j,x,y,m in epipoints():
        t=epi(C[i],C[j],x,y)
        obs[f'{i}/{j}']={
            'training':int(sum(m)),'test':int(sum(~m)),
            'test_distances_px_at_Wj':np.percentile(np.abs(t[~m]),[50,90]).round(4).tolist()
        }
    rec={
        'pixel_widths':{i:W[i]for i in out},'cameras':{i:c.round(10).tolist() for i,c in out.items()},
        'ties':obs,'shutters':F.round(6).tolist(),
        'points':{r[0]:p.round(5).tolist()for p,r in zip(P,records)},
        'anchors65':project(out[65],corners(F))[[1,4,5]].round(2).tolist()
    }
    (here/'survey.json').write_text(json.dumps(rec,indent=2)+'\n')

if __name__=='__main__':
    if '--recalibrate' in sys.argv:run()
    else:
        C,F=reference()
        extract({i:C[i] for i in C0})
