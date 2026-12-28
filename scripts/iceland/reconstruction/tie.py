"""Refine ground cameras against common rock features, using only training images.

Register in a perspective image of camera 100 to avoid the extreme warp of a
horizontal orthomosaic on a cliff. The image labelled 98 stays out of the
tie points, pose updates and photometric fitting. Input positions are local
estimates. These checks measure registration, never absolute GPS accuracy.
"""
from pathlib import Path
import cv2,json,sys
import numpy as np
from scipy.optimize import least_squares
from geo import Ground,axes,decompose
from film import coords
from depth import depth,centre
from PIL import Image

OUT=Path('work/tie')
def camera(p,size):
    R=axes(*p[3:6])
    K=np.array([[p[6],0,size[0]*.5],[0,p[6],size[1]*.5],[0,0,1.]])
    return K@np.column_stack((R,-R@p[:3]))

def pose(M):
    C=centre(M);R=M[:,:3].copy()
    R[:2]-=(R[:2]@R[2])[:,None]*R[2]
    f=np.linalg.norm(R[0])
    R[:2]/=f
    return np.r_[C,decompose(R),f]

def grayscale(path):
    return cv2.imread(path,0)

def load(item):
    im=grayscale(item['file'])
    M=np.array(item['P'])
    shape=im.shape[::-1]
    params=pose(M)
    assert np.abs(camera(params,shape)-M).max()<.12
    return im,shape,params

def gather(X,Z,base,other,M,spacing=22,r=23,search=24,min_height=81.,min_score=.54):
    q=X@M[:,:3].T+M[:,3]
    u,v=(q[:,:,:2]/q[:,:,2:]).transpose(2,0,1).astype('f')
    image=cv2.remap(other,u-.5,v-.5,cv2.INTER_LINEAR)
    safe=(Z<2600)&(X[:,:,2]>min_height)&(X[:,:,2]<459.)&(image>2)&(image<253)
    dist=cv2.distanceTransform(safe.astype(np.uint8),cv2.DIST_L2,3)
    h,w=Z.shape
    rows=[]
    def sig(p):
        q=cv2.GaussianBlur(p.astype(np.float32),(0,0),1.8)
        mid=cv2.GaussianBlur(q,(0,0),13.)
        return (q-mid)/(mid+48.)
    src,tgt=sig(base),sig(image)
    def match(a,b):
        m=cv2.matchTemplate(a,b,cv2.TM_CCOEFF_NORMED)
        _,score,_,(x,y)=cv2.minMaxLoc(m)
        if score<min_score or min(x,y,m.shape[0]-1-y,m.shape[1]-1-x)<1:return None
        def peak(l,t,r):return .5*(r-l)/max(2*t-l-r,.0001)
        dx=x-search+peak(*m[y,x-1:x+2])
        dy=y-search+peak(*m[y-1:y+2,x])
        m[max(0,y-4):y+5,max(0,x-4):x+5]=-1.
        if score<m.max()+.043:return None
        return dx,dy,score
    pad=search+r
    for y in range(pad,h-pad,spacing):
        for x in range(pad,w-pad,spacing):
            if dist[y,x]<r*.91:continue
            val=match(tgt[y-pad:y+pad+1,x-pad:x+pad+1],src[y-r:y+r+1,x-r:x+r+1])
            if val is None:continue
            dx,dy,confidence=val
            a,b=int(np.rint(x+dx)),int(np.rint(y+dy))
            reverse=match(src[y-pad:y+pad+1,x-pad:x+pad+1],tgt[b-r:b+r+1,a-r:a+r+1])
            if reverse is None or np.hypot(reverse[0]+dx-(a-x),reverse[1]+dy-(b-y))>1.1:continue
            if not safe[b,a]:continue
            qx,qy=x+dx,y+dy
            val=lambda img:float(cv2.getRectSubPix(img,(1,1),(float(qx),float(qy)))[0,0])
            du,dv=val(u)-u[y,x],val(v)-v[y,x]
            if np.hypot(du,dv)>min(210,5.4*np.hypot(dx,dy)+5.):continue
            rows.append([*X[y,x],u[y,x]+du,v[y,x]+dv,confidence,dx,dy])
    return np.array(rows),image

def align(base,other,G,save_name):
    im,wh,p0=load(base)
    second,dims,params=load(other)
    M=camera(p0,wh)
    Z=depth(G,M,*wh)
    ys,xs=np.where(Z<4000)
    top=max(0,ys.min()-3);left=max(0,xs.min()-3)
    crop=np.s_[top:min(wh[1],ys.max()+3),left:min(wh[0],xs.max()+3)]
    im,Z=im[crop],Z[crop]
    v,u=np.indices(im.shape,dtype='f')+.5
    X=(np.stack([(u+left)*Z,(v+top)*Z,Z],axis=-1)-M[:,3])@np.linalg.inv(M[:,:3]).T
    X=X.astype('f')
    p=params.copy()
    out=[]
    for it,(spacing,r,search) in enumerate([(29,32,41),(22,26,21),(18,18,12)]):
        hits,image=gather(X,Z,im,second,camera(p,dims).astype('f'),spacing,r,search)
        if len(hits)<16:raise ValueError((save_name,'not enough matches',len(hits)))
        test=np.arange(len(hits))%6==2
        xyz=hits[:,:3]
        uv=hits[:,3:5]
        wt=hits[:,5]
        def resid(t):return coords(camera(t,dims),xyz)-uv
        def fit(t):
            prior=(t-params)/[12.,14.,2.5,.012,.014,.013,params[6]*.021]
            ground=float(dem.height(t[0],t[1]))
            level=(t[2]-ground-1.8)/2.6
            return np.r_[(resid(t)*wt[:,None]**2)[~test].ravel(),np.tile(np.r_[prior,level],12)]
        before=resid(p)
        adj=least_squares(fit,p,loss='cauchy',f_scale=4.6 if it==0 else 1.75,x_scale='jac',max_nfev=80)
        p=adj.x
        after=resid(p)
        def quant(A):return np.percentile(np.linalg.norm(A[test],axis=1),[25,50,90]).round(3).tolist()
        row=dict(count=len(hits),check=int(test.sum()),ncc=float(np.median(wt)),before=quant(before),after=quant(after),params=p.tolist())
        print(save_name,it,row['count'],row['before'],row['after'],p.round(4),flush=True)
        out.append(row)
        np.save(OUT/(save_name+str(it)+'.npy'),hits)
    result={**other,'P':camera(p,dims).tolist()}
    (OUT/(save_name+'.json')).write_text(json.dumps(out,indent=1)+'\n')
    return result

if __name__=='__main__':
    cv2.setNumThreads(4)
    dem=Ground()
    OUT.mkdir(exist_ok=True,parents=True)
    cfg=Path(__file__).with_name('south-cameras.json')
    fotos={j['id']:j for j in json.loads(cfg.read_text())}
    G=dem.points(-236,708,458,1830,1.)[::-1].copy().astype('f')
    for key in [99,82]:
        fotos[key]=align(fotos[100],fotos[key],G,'100-'+str(key))
    (OUT/'south.json').write_text(json.dumps(list(fotos.values()),ensure_ascii=False,indent=1)+'\n')

