"""Fit local, anisotropic 3D Gaussians to registered, overlapping film views.

The scene is monochrome because the original engineering film is monochrome.
RGB relighting is a separate step. The last camera is held out from the
photometric fit and from stereo. Compare on an identical, fixed interior mask.
"""
import json,sys,time
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt,binary_erosion
from stereo import SITES,read_view,channel,coords,take
from depth import visibility,depth,frontal
from splat import render,write_ply

def initial_geometry(folder,site):
    data=np.load(folder/'mvs.npz')
    grid=data['grid'].copy()
    weight=gaussian_filter(data['weight'],1.8)
    delta=data['delta']
    # Constrain reprojection to the measured surface where occlusion or
    # missing coverage makes the parallax unreliable.
    dlim=1.8 if site=='falls' else 5.
    grid[:,:,2]+=np.clip(delta,-dlim,dlim)*np.clip(weight*1.65,0,1)
    n=frontal(grid)
    pitch=grid[0,1,0]-grid[0,0,0]
    valid=grid[...,2]>2.3
    if site=='falls':
        e,v,h=grid.transpose(2,0,1)
        valid&=(channel(grid)>1.35)&(np.abs(e+10+v*.35)>3.6)
    return grid,n,pitch,valid

def crop_view(key,grid,normal,mask,hi):
    M,img=read_view(key,hi)
    uv=coords(M,grid.reshape(-1,3))
    l,t=np.maximum(np.floor(uv.min(0)-6).astype(int),0)
    r,b=np.minimum(np.ceil(uv.max(0)+7).astype(int),img.shape[::-1])
    M[0]-=l*M[2];M[1]-=t*M[2]
    M=M.astype(np.float32)
    image=img[t:b,l:r].copy()/255.
    h,w=image.shape
    z=depth(grid,M,w,h)
    wt,x,y=visibility(grid,normal,M,z,epsilon=1.4 if key>=3374 and key<=3376 else 4.)
    grey=take(image,np.stack((x,y),-1))
    wt*=(grey>.04)&(grey<.98)
    # Backproject only the nearest point at each pixel, then apply the
    # fixed world mask, so the fitting procedure cannot hide a hard pixel.
    v,u=np.indices((h,w),np.float32)+.5
    xyz=(np.stack([u*z,v*z,z],-1)-M[:,3])@np.linalg.inv(M[:,:3]).T
    i=np.rint((xyz[:,:,0]-grid[0,0,0])/(grid[0,1,0]-grid[0,0,0])).astype(int)
    j=np.rint((xyz[:,:,1]-grid[0,0,1])/(grid[1,0,1]-grid[0,0,1])).astype(int)
    ok=(z<9000.)&(image>.04)&(image<.98)&(i>=0)&(i<mask.shape[1])&(j>=0)&(j<mask.shape[0])
    ok&=mask[j.clip(0,mask.shape[0]-1),i.clip(0,mask.shape[1]-1)]
    ok=binary_erosion(ok,iterations=2)
    ref=np.empty((h,w,4),np.float32)
    ref[:,:,:3]=image[:,:,None];ref[:,:,3]=ok
    return dict(key=key,M=M,ref=ref,grey=grey,weight=wt)

def init(folder,site,hi):
    G,n,pitch,use=initial_geometry(folder,site)
    keys=SITES[site]['views']
    views=[crop_view(k,G,n,use,hi) for k in keys]
    # Film density and exposure can drift along one flight line. Estimate
    # an affine correction from the same visible ground, never from a splat.
    # The validation frame remains raw for both reported scores.
    first=views[0]
    for v in views[1:-1]:
        common=(first['weight']>.5)&(v['weight']>.35)&use
        if common.sum()<500:continue
        a,b=np.percentile(v['grey'][common],[20,80])
        c,d=np.percentile(first['grey'][common],[20,80])
        scale=np.clip((d-c)/max(b-a,.01),.72,1.36);bias=c-a*scale
        v['grey']=np.clip(v['grey']*scale+bias,0.,1.)
        v['ref'][:,:,:3]=np.clip(v['ref'][:,:,:3]*scale+bias,0.,1.)
    W=sum(v['weight'] for v in views[:-1])
    I=sum(v['weight']*v['grey'] for v in views[:-1])/np.maximum(W,.01)
    empty=W<.02
    I[empty]=I[tuple(distance_transform_edt(empty,return_distances=False,return_indices=True)[:,empty])]
    return cloud(G,n,use,I[use,None],pitch,views)

def cloud(G,n,use,rgb,pitch,views):
    # Orient each covariance along the steepest tangent and the contour.
    normal=n[use]
    tangent=np.column_stack((normal[:,1],-normal[:,0],np.zeros(len(normal),np.float32)))
    tangent[np.linalg.norm(tangent,axis=1)<1e-5]=[1,0,0]
    tangent/=np.linalg.norm(tangent,axis=1)[:,None]
    slope=np.cross(normal,tangent)
    rot=np.stack([tangent,slope,normal],axis=1)
    scale=np.empty((len(rot),3),np.float32)
    scale[:]=pitch*np.array([.738,.738,.173])
    scale[:,1]/=np.clip(normal[:,2],.26,1.)
    anchors=G[use]
    p=np.zeros((len(anchors),10),np.float32)
    p[:,:3]=anchors
    p[:,3:6]=rgb
    p[:,6]=.84
    return p,rot,scale,pitch,views,G,use

def combine(p,rot,scale):
    s=np.empty((len(p),16),np.float32)
    s[:,:7]=p[:,:7]
    # Axis lengths are log-parameterised. The contour frame is fixed to
    # the measured normal. All three anisotropic widths adapt independently.
    s[:,7:]=(rot*(scale*np.exp(p[:,7:10]))[:,:,None]).reshape(-1,9)
    return s

def solve(s,v,opt=False):
    h,w=v['ref'].shape[:2]
    return render(s,v['M'],w,h,target=v['ref'] if opt else None,lowpass=.115,threads=6)

def score(s,v,path):
    img=solve(s,v)
    mask=v['ref'][:,:,3]>0
    diff=img[mask,:3]-v['ref'][mask,:3]
    mse=np.mean(diff.astype(float)**2)
    result=dict(photo=v['key'],pixels=int(mask.sum()),psnr=round(float(-10*np.log10(mse)),4),
                mae=round(float(np.mean(np.abs(diff))),5),alpha=round(float(img[mask,3].mean()),5))
    if mask.any():
        # A second measurement after subtracting local averages. Useful for
        # field photos taken in different cloud conditions. Always report both.
        a,b=(np.mean(t[:,:,:3],axis=2) for t in (img,v['ref']))
        m=mask.astype(np.float32)
        def contrast(src):
            mean=gaussian_filter(m*src,9.)/np.maximum(.01,gaussian_filter(m,9.))
            return (src-mean)[mask]
        ca,cb=contrast(a),contrast(b)
        den=np.sqrt(np.dot(ca,ca)*np.dot(cb,cb))
        result['detailCorrelation']=round(float(np.dot(ca,cb)/max(1e-6,den)),5)
    if path:
        ref=v['ref'][:,:,:3]
        valid=mask[:,:,None]
        both=np.hstack((np.where(valid,ref,.11),np.where(valid,img[:,:,:3],.11),
                        np.where(valid,np.abs(img[:,:,:3]-ref)*3,.11)))
        preview=Image.fromarray(np.uint8(255*np.clip(both,0,1)))
        preview.thumbnail((2304,1200));preview.save(path)
    return result

def fit(name,epochs=32,setup=None):
    site=name.split('-')[0]
    folder=Path('work')/name
    out=Path('models')/name
    out.mkdir(exist_ok=True,parents=True)
    p,rot,scale,pitch,views,G,use=setup if setup is not None else init(folder,site,name.endswith('-hd'))
    anchor=p.copy()
    def create():return combine(p,rot,scale)
    s=create()
    train,test=views[:-1],views[-1]
    stats=dict(samples=len(p),pitch=float(pitch),epochs=epochs,
               trainBefore=[score(s,v,None) for v in train],testBefore=score(s,test,out/'before.png'))
    print(name,stats,flush=True)
    rng=np.random.default_rng(1980)
    lr=np.array([.014*pitch]*3+[.013]*3+[.009]+[.017]*3,np.float32)
    # Keep the envelope of the measured surface, especially in steep banks
    # where changing a single scale can otherwise pull in hidden foreground.
    reg=np.array([.042/pitch**2]*3+[.18]*3+[.083]+[.035]*3,np.float32)
    moment=np.zeros_like(p);avg=np.zeros_like(p)
    g=np.empty_like(p)
    start=time.perf_counter()
    for k in range(epochs):
        if k%len(train)==0:order=rng.permutation(len(train))
        v=train[order[k%len(train)]]
        image,grad=solve(s,v,True)
        g[:,:7]=grad[:,:7]
        g[:,7:]=np.sum((grad[:,7:]*s[:,7:]).reshape(-1,3,3),axis=2)
        g+=reg*(p-anchor)
        # Adam with a decaying schedule and metric bounds on all offsets.
        moment*=.9;moment+=.1*g
        avg*=.99;avg+=.01*(g*g)
        rate=lr*(.075+.925*(1.-k/epochs)**1.4)*np.sqrt(1-.99**(k+1))/(1-.9**(k+1))
        p-=rate*moment/(np.sqrt(avg)+1e-7)
        np.clip(p[:,:3],anchor[:,:3]-.22*pitch,anchor[:,:3]+.22*pitch,out=p[:,:3])
        np.clip(p[:,3:6],.003,.997,out=p[:,3:6])
        np.clip(p[:,6],.12,.985,out=p[:,6])
        np.clip(p[:,7:],-.22,.22,out=p[:,7:])
        s=create()
        if (k+1)%8==0:print('step',k+1,'time',round(time.perf_counter()-start,2),flush=True)
    if not np.isfinite(s).all():raise ValueError('Invalid splats')
    stats.update(trainAfter=[score(s,v,None) for v in train],testAfter=score(s,test,out/'after.png'))
    print('final',stats,flush=True)
    (out/'scores.json').write_text(json.dumps(stats,indent=2)+'\n')
    np.savez_compressed(out/'layer.npz',splats=s,xyz=G,mask=use)
    write_ply(out/'point_cloud.ply',s)

if __name__=='__main__':fit(sys.argv[1],int(sys.argv[2]) if len(sys.argv)>2 else 32)

