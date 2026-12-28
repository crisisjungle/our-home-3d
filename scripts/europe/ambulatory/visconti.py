"""Measure the Visconti east window. The 12 x 10 address space
uses column boundaries from the north reveal and a vertical step of
one 1.20 m row from the sill. Four gables interrupt the outer groups.
"""
from pathlib import Path
import numpy as np,cv2 as cv,json,sys,hashlib
from scipy.optimize import least_squares
from scipy.signal import find_peaks
from scipy.ndimage import gaussian_filter1d
here=Path(__file__).resolve().parent
root=Path(sys.argv[1])/'milan'
qa=root/'study-axial'
qa.mkdir(exist_ok=True)
cv.setNumThreads(4)
def image(i,w=0):
    paths=([root/f'choirWalls/da{i}.jpg'] if i>=150 else [root/f'choir{i}-{s}.jpg'for s in ['full',1920,1280]]+[root/f'choir{i}.jpg'])
    path=next(p for p in paths if p.exists())
    a=cv.imread(str(path))
    if w and w!=a.shape[1]:a=cv.resize(a,(w,round(w*a.shape[0]/a.shape[1])),interpolation=cv.INTER_AREA)
    return a
def proj(H,q):
    s=np.shape(q)
    Q=np.asarray(q).reshape(-1,2)
    t=np.c_[Q,np.ones(len(Q))]@H.T
    return (t[:,:2]/t[:,2:]).reshape(s)
def H0(P):
    return cv.getPerspectiveTransform(np.float32([[0,0],[12,0],[12,10],[0,10]]),np.float32(P))
corners=np.array([[91.,969.],[1168.,956.],[923.,250.],[352.,254.]])
def R(q):return float(np.sqrt(np.mean(np.square(q))))
def grid(H,source,W=1200,Ht=1000,y=10.):
    Y,X=np.indices((Ht,W),dtype='f')
    xy=np.stack([(X+.5)*12./W,y-(Y+.5)*10./1000],-1)
    p=proj(H,xy)
    return cv.remap(source,np.float32(p),None,cv.INTER_LINEAR)
def minima(y,k=4.):
    y=gaussian_filter1d(np.array(y,'f'),k)
    peaks,_=find_peaks(-y,distance=63,prominence=13)
    return list(zip(peaks.tolist(),y[peaks].round(1).tolist()))
def preview(H,src=None):
    if src is None:src=image(62,1280)
    A=grid(H,src,Ht=1160,y=11.12)
    cv.imwrite(str(qa/'proof.jpg'),A)
    G=np.sqrt(A.max(2).astype('f')*255.)
    for y0,y1 in [(115,332),(545,657),(775,1104)]:
        print(y0,np.array(minima(G[y0:y1].mean(0))).round(0).astype(int).T)
    for x0,x1 in [(0,370),(438,758),(826,1188)]:
        print(x0,np.array(minima(G[:,x0:x1].mean(1),2.33)).round().astype(int).T)
floorH=json.loads((here.parents[2]/'web/europe/inside/ambulatory/opening.json').read_text())
width,bottom,glass=floorH['width'],floorH['sill'],floorH['z']-1.28
seed=H0([[91,967],[1165,954],[928,264],[347,268]])
def samples(H,src):
    # Aggregate through separate contiguous sections of each iron. Five
    # bars on the two flanks are interrupted at the tops of the gables.
    ans=[]
    for dim,ranges in enumerate([
        [(j,row+.5)for j in range(1,12)for row in range(10)if 4<=j<=8 or row<=3 or row>=7],
        [(c+.5,j)for j in range(1,11)for c in range(12)if (4<=c<8 or j<=4 or j>=8)]
    ]):
        a,b=np.asarray(ranges).T
        x=np.stack((a,b),axis=-1)
        u=np.linspace(-.31,.31,241)
        v=np.linspace(-.344,.344,54)
        st=np.stack(np.meshgrid(u,v,indexing='ij'),-1)
        grid=x[:,None,None,:]+st[None,:,:,::1-2*dim]
        pos=proj(H,grid.reshape(-1,54,2))*src.shape[1]/1280
        raw=cv.remap(src,np.float32(pos),None,cv.INTER_LINEAR).max(2)
        raw=raw.reshape(grid.shape[:-1]).astype('f')
        signal=gaussian_filter1d(np.mean(np.minimum(1.,raw/90.),axis=2),2.2,axis=1)
        for row,(s,q)in enumerate(zip(signal,x)):
            # Sides of the dark interval give sub-pixel positions.
            W=(.183 if int(q[0])%2==0 else .114) if not dim else .082
            weight=np.exp(-np.square(u/.152))*(np.clip(.89-s,0,.71)**1.66)
            if weight.sum()<1.5:continue
            # Fit a low plateau bordered by brighter lights. The outer
            # edges of a few of the medieval panes are ragged.
            q0=np.argmin(gaussian_filter1d(s,5)+.22*(u/.19)**2)
            l=r=q0
            threshold=float(np.clip((s[q0]+.88)*.5,.489,.663))
            while l>0 and s[l]<threshold:l-=1
            while r<len(s)-1 and s[r]<threshold:r+=1
            if l<2 or r>len(s)-3 or u[r]-u[l]<W*.324:continue
            center=(u[l]+u[r])*.5
            left=s[l-2];right=s[r+2]
            if abs(center)>.165:continue
            inner=np.min(s[l:r])
            if inner>.462:continue
            obs=q.copy();obs[dim]+=center
            px=proj(H,obs)
            normal=proj(H,q+np.eye(2)[dim]) - proj(H,q)
            normal=normal/np.linalg.norm(normal)
            # Only measure offsets across, never along an unmarked bar.
            ans.append([dim,*q,center,u[r]-u[l],*px,*normal])
    return np.array(ans)
def precise(H,src,repeat=2):
    for _ in range(repeat):
        obs=samples(H,src)
        dim=obs[:,0].astype(int)
        x=obs[:,1:3]
        p=obs[:,5:7]
        n=obs[:,7:]
        def fun(z):
            M=np.r_[z,1.].reshape(3,3)
            return ((proj(M,x)-p)*n).sum(1)
        H=np.r_[least_squares(fun,H.flatten()[:8],loss='soft_l1',f_scale=1.7).x,1].reshape(3,3)
    return H,samples(H,src)
def inspect(H,obs):
    print('projection',H.round(4))
    print('N',len(obs))
    for axis in (0,1):
        d=obs[obs[:,0]==axis]
        print('axis',axis)
        res=[]
        for j in range(1,12-axis):
            rows=d[d[:,1+axis]==j]
            res.append([j,len(rows),np.median(rows[:,3])*100,np.percentile(abs(rows[:,3]),75)*100,np.median(rows[:,4])*100])
        print(np.array(res).round(1).T)
from scipy.spatial.transform import Rotation
def light(q):
    return np.column_stack(((q[:,0]-6)*width/12,bottom+q[:,1]*1.2,np.full(len(q),glass)))
def project(p,xyz):
    # Coordinates (u,v,D), same system as dedication.py.
    M=Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    cam=(np.atleast_2d(xyz)-p[:3])@M
    uv=cam[:,:2]/(-cam[:,2:])
    if len(p)>9:
        r=np.sum(uv**2,axis=-1)[:,None]
        uv*=1.+p[9]*r
    return uv*[p[6],-p[6]]+p[7:9]
def calibrate(obs,source=62,camera=None,log=True):
    # Horizontal/vertical 1-D residuals. Measurements on clips at the
    # turns of the gables and the heavily cropped end row are excluded.
    nrm=obs[:,7:]
    world=light(obs[:,1:3])
    norm=np.where(obs[:,0:1]==0,1.6,1.1)
    off=np.where(obs[:,0]==1,.022,np.where(np.mod(obs[:,1],2)==0,.146,.079))
    rough=camera if camera is not None else np.r_[.025,1.58,7.354,.008,.88,.006,987.,640.,490.,0.]
    spread=np.r_[.9,.13,.998,.095,.101,.038,118.,19.,19.,.031]
    def loss(p):
        return ((project(p,world)-obs[:,5:7])*nrm).sum(1)
    def stats(a):
        return [len(a),round(R(a),3),round(np.median(abs(a)),3),round(np.max(abs(a)),3)]
    keep=np.arange(len(obs))%5!=1
    def fit(keep):
        def objective(p):
            return np.r_[loss(p)[keep],2.2*(p-rough)/spread]
        return least_squares(objective,rough,loss='soft_l1',f_scale=1.65).x
    A=fit(keep)
    if log:
        print(A.round(6),'\nall',stats(loss(A)[keep]),'held',stats(loss(A)[~keep]))
        for dep in [0,.3,1.0]:
            world[:,2]=glass+dep*off
            p=fit(keep)
            print('depth',dep,p[:3].round(3),'fit',stats(loss(p)[keep]),'test',stats(loss(p)[~keep]))
    return A
def take(p,src,U,Y,D=glass,scale=1280,chunk=90):
    # U,V and D may be grids rather than scalar values. Split projection
    # into short rows so a full negative never needs a second full-size copy.
    W=src.shape[1]
    A=np.empty((*U.shape,3),'u1')
    for i in range(0,len(U),chunk):
        f=np.s_[i:i+chunk]
        Z=np.broadcast_to(D,U.shape)[f]
        B=np.stack((U[f],Y[f],Z),-1)
        xy=project(p,B.reshape(-1,3)).reshape(*U[f].shape,2)
        P=(xy+.5)*W/scale-.5
        A[f]=cv.remap(src,np.float32(P),None,cv.INTER_LANCZOS4)
    return A
def plate(no,p,ww=1180,hh=2400,step=1280,u=width,v=23.7,y=0):
    U,Y=np.meshgrid(np.linspace(-u/2,u/2,ww),bottom+y+np.linspace(v,0,hh))
    A=take(p,image(no),U,Y,scale=step)
    cv.imwrite(str(qa/('flat%d.jpg'%no)),A,[1,98])
    return A
