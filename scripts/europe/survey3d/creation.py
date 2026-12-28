"""Depth of Gaspare Vismara's Creation of Eve in the curved west pediment.

Run in the survey directory adjacent to the milan/ source cache.
All reference images stay in the cache. Only the web's quantised depth
grid, the cameras, and the landmark comparison report are exported.
"""
from pathlib import Path
import cv2 as cv
import numpy as np
import base64,hashlib,json
from register import fit,match,project,Rotation,jsCamera
cv.setNumThreads(4)
cv.setRNGSeed(27)
corners={
    7:(775,[[146,261],[620,250],[643,380],[129,389]]),
    17:(3550,[[1192,913],[2351,913],[2351,1430],[1192,1430]]),
    4:(815, [[139,310],[749,302],[771,509],[105,515]]),
    8:(956,[[201,241],[711,260],[732,433],[186,417]]),
    9:(531,[[163,152],[389,136],[405,220],[162,237]]),
    10:(835,[[272,319],[566,319],[567,444],[269,444]]),
    13:(715,[[226,316],[491,316],[491,437],[227,436]])}
R=np.float32(corners[17][1])-[900,555]
W,H=1750,1120

def read(x):
    return cv.imread('../milan/portalCat%d-full.jpg'%x,0)

def warp(x,off=None):
    im=read(x)
    a,q=corners[x]
    pts=np.float32(q)*(im.shape[1]/a)
    src=cv.getPerspectiveTransform(pts,np.float32(R))
    if off is not None:src=off@src
    c=cv.warpPerspective(im,src,(W,H),flags=cv.INTER_CUBIC)
    return c,src
I=np.eye(3,dtype='f')

def geom(uv,h):
    return cv.perspectiveTransform(uv[None].astype('f'),h)[0]

def scale(im,w):
    return cv.resize(im,None,fx=w,fy=w,interpolation=cv.INTER_AREA)

def evals(k,a,b):
    x,y=a.T
    mask=(x>140)&(x<1590)&(y<997)
    reg=(x>311)&(x<1426)&(y>333)&(y<857)
    trim=(~reg)&mask&((x<668)|(x>1084)|(y>882))
    h,ok=cv.findHomography(b[trim],a[trim],cv.RANSAC,8,maxIters=5000)
    delta=geom(b,h)-a
    print(k,len(a),reg.sum(),ok.sum(),'/',trim.sum(),end=' ')
    print('delta px',np.percentile(delta[reg], [10,50,90],axis=0).round(1).ravel(),end=' ')
    print('med |err|',np.median(np.linalg.norm(delta[trim],axis=1)).round(1))
    return h

def collect():
    main,h=warp(17)
    cv.imwrite('main.jpg',main)
    for k in [4,8,9,10,13,7]:
        if k==7:cv.setRNGSeed(27)
        other,mat=warp(k)
        a,b=match(scale(main,.81),scale(other,.81),lambda x:x,.904,77)
        a/= .81;b/=.81
        h=evals(k,a,b)
        other,mat=warp(k,h)
        cv.imwrite('w%d.jpg'%k,other)
        np.savez('pair%d.npz'%k,src=a,b=geom(b,h),mat=mat)

def nominal(p,z):
    x,y=np.transpose(p)+np.array([[900.],[555.]])
    # The border at Z=1.909 anchors the perspective-corrected photograph.
    # The rays through it can have a different effective viewpoint to
    # the fit over the full height of door (see calibration notes).
    d=28.62;f=7933.1311
    x=-.034+(x-1762.21)*(d-z)/f
    y=1.353+(4505.56-y)*(d-z)/f
    return np.column_stack([x,y,0*x+z])

def point(p,z):
    q=nominal(p,1.909)
    centre=np.array([.05708,1.51499,24.76952])
    return q+(centre-q)*np.reshape(z-1.909,(-1,1))/(centre[2]-1.909)

def fitSec(k,ray=point):
    a=np.load('pair%d.npz'%k)
    p,r,h=a['src'],a['b'],a['mat']
    x,y=p.T
    # the narrow arabesque around the carving
    mask=(((x>160)&(x<263)|(x>1475)&(x<1580))&(y>348)&(y<867))|((x>256)&(x<1487)&(y>888)&(y<932))
    ok=(np.linalg.norm(r-p,axis=1)<12)&mask
    world=point(p[ok],1.909)
    xy=geom(r[ok],np.linalg.inv(h))
    H0,W0=read(k).shape
    f0={4:5200,7:5080,8:5050,9:7525,10:14000,13:31500}[k]
    K=np.array([[f0,0.,W0*.5],[0.,f0,H0*.5],[0.,0.,1.]])
    ret,R,t=cv.solvePnP(world,xy,K,None)
    m=cv.Rodrigues(R)[0].T
    rot=Rotation.from_matrix(m@np.diag([1,-1,-1])).as_rotvec()
    initial=np.r_[-m@t.ravel(),rot,f0,W0*.5,H0*.5]
    widths=np.array([3,3,17,.235,.185,.045,f0*.094,W0*.082,H0*.102])
    camera=fit(initial,list(zip(world,xy)),widths,'soft_l1')
    orig=point(p,1.909)
    zero=geom(project(camera,orig),h)
    new=geom(project(camera,ray(p,2.109)),h)
    delta=new-zero
    z=.2*np.sum((r-zero)*delta,1)/np.sum(delta**2,1)
    residual=np.linalg.norm((delta*(z/.2)[:,None]+zero)-r,axis=1)
    reg=(x>310)&(x<1442)&(y>368)&(y<836)&(residual<3.53)
    print(k,ok.sum(),camera[:3].round(2),int(camera[6]),'arrow',np.median(delta,0).round(1),'N',reg.sum(),'z',np.percentile(z[reg],[10,50,90]).round(3))
    return camera,h,p,z,residual

def calibrate():
    """Estimate the perspective centre of the rectified master for this relief.

    Match the same point seen in two oblique pictures. Depth inferred from each
    should agree along the corrected master ray. Exclude plates 7 and 9.
    """
    from scipy.optimize import least_squares
    from scipy.spatial import cKDTree
    pairs={}
    for k in [4,8,13]:
        cam,h,uv,zz,error=fitSec(k,nominal)
        x,y=uv.T
        mask=(x>319)&(x<1394)&(y>355)&(y<823)&(error<4.1)&(zz>-.52)&(zz<.17)
        measured=geom(np.load('pair%d.npz'%k)['b'],np.linalg.inv(h))
        pairs[k]=(cam,uv[mask],measured[mask])
    def depths(k,param):
        cam,uv,obs=pairs[k]
        q=nominal(uv,1.909)
        d,eyeY,eyeX=param
        v=(np.array([eyeX,eyeY,d])-q)/(d-1.909)
        start=project(cam,q)
        ray=(project(cam,q+.07*v)-project(cam,q-.46*v))/.53
        return np.sum((obs-start)*ray,axis=1)/np.sum(ray**2,axis=1)
    links=[]
    for i,j in [(4,8),(8,13),(4,13)]:
        ds,at=cKDTree(pairs[j][1]).query(pairs[i][1])
        ok=ds<7.595
        links.append((i,j,ok,at[ok]))
    def disagreement(param):
        z={k:depths(k,param) for k in pairs}
        cost=np.concatenate([z[i][ok]-z[j][m] for i,j,ok,m in links])
        return np.r_[cost,(param-[25.,1.46,-.059])*[.013,.089,.212]]
    r=least_squares(disagreement,[28.62,1.353,-.034],loss='soft_l1',f_scale=.021,
                    bounds=([19.,.81,-.3],[38.,2.13,.35]))
    print('coincident pairs',[len(item[3]) for item in links],'projector',r.x)
    return r.x

BASE=1.909
X0,Y0,STEP=279.,226.,4.
ROWS,COLS=169,301
def blur(a,k):
    return cv.GaussianBlur(np.float32(a),(0,0),k)
def field(k,camera,h,rect):
    src=point(rect,BASE)
    maps=[]
    for z in [BASE,BASE+.2,BASE-.44]:
        q=geom(project(camera,point(rect,z)),h)
        maps.append(q.astype('f'))
    return maps[0],(maps[1]-maps[2])/.64

def norm(a):
    # Camera JPEGs have very different colour temperatures and shadows.
    # Local high pass and two scales of contrast reduce their influence.
    def band(x,y):
        value=(blur(a,x)-blur(a,y))
        limit=1.6+np.sqrt(blur(value**2,y))
        return np.tanh(value/limit)
    return np.float32(np.dstack([band(2.45,12.8),band(5.51,26.),.65*band(1.41,5.5)]))
def plane_sweep(ids):
    yy,xx=np.mgrid[:ROWS,:COLS]
    pts=np.c_[X0+STEP*xx.ravel(),Y0+STEP*yy.ravel()]
    main=norm(cv.imread("main.jpg",0))
    count=69
    dz=np.linspace(-.481,.131,count)
    def at(im,p):
        return cv.remap(im,p.reshape(ROWS,COLS,2).astype('f'),None,cv.INTER_LINEAR)
    ref=at(main,pts)
    def sweep(k):
        camera,h,p,z,res=fitSec(k)
        zero,dy=field(k,camera,h,pts)
        other=norm(cv.imread("w%d.jpg"%k,0))
        cs=[]
        for depth in dz:
            t=zero+dy*depth
            diff=at(other,t)-ref
            error=np.sum(np.minimum(diff**2,.72),axis=-1)
            cs.append(.604*blur(error,1.46)+.396*blur(error,3.1))
        return np.stack(cs,-1)
    costs=[sweep(k) for k in ids]
    base=(costs[0]+costs[1])*.5
    photo3=np.minimum(costs[2],.329)
    combined=np.float32((.85*base+.15*photo3)+.063*(dz+.171)**2)
    # Smooth the cost volume along short paths, allowing discontinuities
    # where the nearer figures overlap the birds, robes and tree trunks.
    def propagate(v):
        x=v.copy()
        for i in range(1,len(x)):
            a=x[i-1]
            b=np.minimum(a,np.minimum(np.roll(a,1,axis=1)+.009,np.roll(a,-1,axis=1)+.009))
            b=np.minimum(b,np.minimum(np.roll(a,4,axis=1),np.roll(a,-4,axis=1))+.036)
            m=a.min(axis=1,keepdims=True)
            x[i]+=np.minimum(b-m,.139)*.86
        return x
    E=propagate(combined)+propagate(combined[::-1])[::-1]
    right=combined.transpose(1,0,2)
    E+=(propagate(right)+propagate(right[::-1])[::-1]).transpose(1,0,2)
    z=dz[E.argmin(axis=-1)]
    z=blur(cv.bilateralFilter(cv.medianBlur(np.float32(z),5),11,.093,3.8),1.27)
    cv.imwrite('surface.jpg',cv.applyColorMap(np.uint8(np.clip((z+.481)*416,0,255)),cv.COLORMAP_TURBO))
    np.save('stone-depth.npy',z)
    return z

def validate(z,keys):
    # Evaluate vectors directly in the original validation plate. The
    # camera is fit to the frame moulding only. Figure matches are tested
    # against a flat relief at its own optimised depth and against the mesh.
    results={}
    for k in keys:
        camera,h,p,x,res=fitSec(k)
        a=np.load('pair%d.npz'%k)
        uv=a['src']
        x,y=uv.T
        inside=(x>314)&(x<1429)&(y>349)&(y<831)&(res<4.3)
        xy=geom(a['b'],np.linalg.inv(h))
        guess=cv.remap(z,np.float32((x-X0)/STEP),np.float32((y-Y0)/STEP),
                       cv.INTER_LINEAR).ravel()
        def residual(z):
            r=project(camera,point(uv,BASE+z))-xy
            return np.linalg.norm(r[inside],axis=1)
        ref=np.linspace(-.4,.044,84)
        flat=ref[np.argmin([np.median(residual(q)) for q in ref])]
        print('median(px) %d n=%d plane=%.3f at %.3f relief=%.3f p85=%.3f'%(k,inside.sum(),np.median(residual(flat)),flat,np.median(residual(guess)),np.percentile(residual(guess),85)))

        size=read(k).shape[::-1]
        results[str(k)]={**jsCamera(camera,(0,0,*size)),
          'points':int(inside.sum()),'flat':round(float(np.median(residual(flat))),3),
          'relief':round(float(np.median(residual(guess))),3)}
    return results

def main():
    root=Path(__file__).resolve().parents[3]
    credits=json.loads((root/'scripts/europe/milan/facade.json').read_text())
    for k in corners:
        plate=credits['portalCat'+str(k)]
        f=Path('../milan')/plate['file']
        assert hashlib.sha256(f.read_bytes()).hexdigest()==plate['sha256'],f
    collect()
    assert np.allclose(calibrate(),[24.76952,1.51499,.05708],atol=.015)
    z=plane_sweep([4,8,13])
    packed=np.uint8(np.clip(np.rint((z+.492)/.0025),0,255))
    actual=packed.astype('f')*.0025-.492
    cameras=validate(actual,[7,9,4,8,13])
    for k in ['7','9','4','8']:
        assert cameras[k]['relief']<cameras[k]['flat']
    assert cameras['7']['points']>=42
    dest=root/'web/europe/milan/creation.json'
    data=dict(cols=COLS,rows=ROWS,step=STEP,x=X0+900,y=Y0+555,
              z=round(BASE-.492,4),quantum=.0025,
              grid=base64.b64encode(packed.tobytes()).decode())
    dest.write_text(json.dumps(data,separators=(',',':'))+'\n')
    Path(__file__).with_name('creation-cameras.json').write_text(json.dumps(cameras,indent=2)+'\n')

if __name__=='__main__':
    main()
