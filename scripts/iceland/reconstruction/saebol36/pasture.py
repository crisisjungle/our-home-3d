"""The horse paddock and west entrance to Grundarfjörður.

Use a separate work folder. With --fetch read small windows from the same
PGC source strips as link.py. Pass the existing arctic2.tif with --mosaic.
Only relative corrections to the parent DEM are needed at runtime.
"""

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import warnings
import zlib

import numpy as np
import rasterio as rio
from scipy import ndimage as ndi

from registration import STRIPS, project, samples, strips
from yard import Ground, HERE, WEB, smooth
from approach import ground, slopes

E,N=np.meshgrid(np.arange(1200.,1681,2.),np.arange(-300.,-701,-2.))
SURVEY=json.loads((WEB/'map.json').read_bytes())
ROADS={k:rows for k,_,rows in SURVEY['roads']}
CONTROL=json.loads((HERE/'pasture-control.json').read_bytes())
# Rectangular arrays with one continuous grade where they meet at E1360.
BOUNDS=[('west',1220,-500,1360,-620),('east',1360,-360,1680,-700)]
EDGE=np.minimum.reduce([E-1220,1680-E,N+700,-360-N,
    np.hypot(np.maximum(E-1360,0),np.maximum(-500-N,0)),
    np.hypot(np.maximum(E-1360,0),np.maximum(N+620,0))])
UNIT=.025


def at(h,e,n):
    return Ground._at((2,1200,-300,1680,-700,h),e,n)


def observe(work,mosaic,fetch):
    folder=work/'stereo'
    if fetch:
        strips.WINDOW=(1140,-760,1740,-240)
        folder.mkdir(exist_ok=True)
        with ThreadPoolExecutor(3) as pool:
            list(pool.map(strips.download,[(folder,k,v) for k in STRIPS
                                          for v in ('dem','bitmask','matchtag')]))
    with rio.open(mosaic) as src:
        ref=ndi.map_coordinates(src.read(1),project(src,E,N),order=1,cval=np.nan)-64.6221466
    assert np.isfinite(ref).all()
    gy,gx=np.gradient(ndi.gaussian_filter(ref,1),2.)
    # Estimate a translation per acquisition against moderate slopes in
    # this crop. Require enough stationary, quality-tagged common ground.
    regs={}
    stack=[]
    for name in STRIPS:
        read=samples(folder,name,E,N)
        p=np.zeros(3)
        for _ in range(10):
            dz=read(p,1)-ref
            ok=np.isfinite(dz)&(ref>2)&(ref<46)&(np.hypot(gx,gy)<.6)
            if ok.sum()<6000:break
            m=ok&(abs(dz-np.median(dz[ok]))<5)
            design=np.stack([gx[m],-gy[m],np.ones(m.sum())],1)
            err=dz[m]
            wt=(1+(err/.6)**2)**-.5
            step=np.linalg.lstsq(design*wt[:,None],err*wt,rcond=None)[0]
            p+=np.clip(step,[-1.5,-1.5,-100],[1.5,1.5,100])
        if ok.sum()<6000:continue
        med=np.median(abs(dz[ok]))
        if med>.65 or abs(p[:2]).max()>10:continue
        regs[name]=[p.round(5).tolist(),int(ok.sum()),round(float(med),4)]
        stack.append(read(p,1))
    assert len(regs)>=5
    return ref,np.stack(stack).astype(float),regs


def observations(ref,stack):
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',RuntimeWarning)
        mid=np.nanmedian(stack,axis=0)
        mad=np.nanmedian(abs(stack-mid),axis=0)
        valid=(abs(stack-mid)<.52+np.minimum(.5,mad)*1.6)&(abs(stack-ref)<1.8)
        estimate=np.nanmedian(np.where(valid,stack,np.nan),axis=0)
    count=valid.sum(axis=0)
    w=smooth((count-2)/3)*np.exp(-np.nan_to_num(mad)**2/.36)
    return ref+.62*w*np.nan_to_num(estimate-ref),count


def distance(e,n,w,d,a,porch=0):
    c,s=np.cos(a),np.sin(a)
    u=(E-e)*c+(N-n)*s
    v=(N-n)*c-(E-e)*s
    return np.hypot(np.maximum(0,abs(u-porch/2)-(w+porch)/2),np.maximum(0,abs(v)-d/2))


def highway(h):
    # A smoothed longitudinal profile and a limited crossfall keep asphalt
    # and shoulder on the same bench. Fade towards the existing 20 m seams.
    rows=np.array(ROADS[372165162][-3:]+ROADS[543484977][1:])
    lengths=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(rows,axis=0),axis=1))]
    t=np.arange(0.,lengths[-1],1.)
    x,y=[np.interp(t,lengths,v) for v in rows.T]
    dx,dy=np.gradient(x),np.gradient(y)
    left=at(h,x-2*dy,y+2*dx)
    right=at(h,x+2*dy,y-2*dx)
    z=ndi.gaussian_filter1d((left+right+2*at(h,x,y))/4,7.)
    tilt=ndi.gaussian_filter1d(np.clip((left-right)/4,-.035,.035),12.)
    station=np.zeros_like(E)
    radius=np.full_like(E,1e4)
    for (e,n),(u,v),a,b in zip(rows,rows[1:],lengths,lengths[1:]):
        c,s=(u-e)/(b-a),(v-n)/(b-a)
        f=np.clip((E-e)*c+(N-n)*s,0,b-a)
        d=np.hypot(E-e-c*f,N-n-s*f)
        near=d<abs(radius)
        station[near]=a+f[near]
        radius[near]=np.copysign(d[near],((N-n)*c-(E-e)*s)[near])
    road=np.interp(station,t,z)-.092-.009*abs(radius)+radius*np.interp(station,t,tilt)
    return h+(road-h)*(1-smooth((abs(radius)-5.)/5.8))


def model(ref,stack,base):
    z,count=observations(ref,stack)
    # Remove former roof outlines and the updated eaves before filtering.
    # The corner by the existing red house crosses the northern boundary.
    roofs=CONTROL['roofs']
    gaps={key:distance(*row) for key,row in roofs.items()}
    ring=np.minimum.reduce(list(gaps.values()))
    gap=ring.copy()
    for _,e,n,w,d,a,*_ in SURVEY['houses']:
        if 1200<e<1680 and -700<n<-300:
            gap=np.minimum(gap,distance(e,n,w,d,a))
    h=ground(z,(count>=3)&(ref>1.5),gap)
    # Low terraces. Nearby empty ground supplies the level. A lower
    # central quantile limits contamination by raised backs and roof blur.
    levels={}
    slabs={}
    for key,row in roofs.items():
        tag='315' if key=='315b' else key
        g=distance(*row,porch=2.2 if key=='224' else 0)
        slabs[tag]=np.minimum(slabs.get(tag,g),g)
    for tag,g in slabs.items():
        outside=(g<=7)&(ring>=3)&(count>=3)
        assert outside.sum()>10
        level=round(float(np.percentile(z[outside],36)),2)
        levels[tag]=level
        h+=(level-h)*(1-smooth((g-2.9)/4.7))
    h=highway(h)
    # Leave the seafront and the boundary house alone. The hillsides are
    # observed across the internal L edge, not tapered back to the old mesh.
    w=smooth(EDGE/12)*smooth((base-2.4)/3.1)*smooth((np.hypot(E-1534.4,N+359.2)-14)/11)
    h=base+w*(h-base)
    delta=np.rint((h-base)/UNIT)
    assert np.max(abs(delta))<128 and not delta[EDGE<=0].any()
    return delta.astype('i1'),levels,gap,count


def emit(work,check,delta):
    records=[]
    for label,e,n,x,y in BOUNDS:
        patch=delta[(-300-n)//2:1+(-300-y)//2,(e-1200)//2:1+(x-1200)//2]
        ny,nx=patch.shape
        records.append(dict(kind='saebol-pasture-'+label,e=e,n=n,nx=nx,ny=ny,pitch=2,unit=UNIT,
            offsets=base64.b64encode(zlib.compress(patch.tobytes(),9)).decode()))
    payload=json.dumps(records,separators=(',',':'))+'\n'
    if check:
        assert records==json.loads((WEB/'saebol-pasture.json').read_bytes())
    else:
        (work/'saebol-pasture.json').write_text(payload)
    return len(payload)


def run(work,mosaic,fetch=False,check=False):
    work.mkdir(exist_ok=True,parents=True)
    ref,stack,regs=observe(work,mosaic,fetch)
    base=Ground._at(Ground().layers[1],E,N)
    delta,levels,gap,count=model(ref,stack,base)
    size=emit(work,check,delta)
    after=base+UNIT*delta
    grade=slopes(after)
    inside=np.zeros(grade.shape,dtype=bool)
    for _,e,n,x,y in BOUNDS:
        inside[(-300-n)//2:(-300-y)//2,(e-1200)//2:(x-1200)//2]=True
    assert grade[inside].max()<.6
    valid=(EDGE>12)&(gap>5)&(count>=4)&(base>6)
    def scores(err):
        return np.percentile(np.abs(err),[50,95]).round(4).tolist()
    traces=CONTROL['check']['traces']
    x,y,z=np.array([(e,n,float(k)) for k,rows in traces.items() for e,n in rows]).T
    checks=dict(registration=regs,levels=levels,bytes=size,changed=int((delta!=0).sum()),
        slope=np.percentile(grade[inside],[50,95,100]).round(4).tolist(),
        controls=len(z),contours=[scores(at(f,x,y)-z) for f in [base,after]],
        open_ground=int(valid.sum()),residuals=[scores((f-ref)[valid]) for f in [base,after]])
    # No municipal height lines on the slope seen from road views 458 and
    # 462. Rebuild from alternating strips, withholding both the other
    # scenes and the mosaic elevations. Registration is still shared,
    # so this measures consistency between acquisitions, not survey error.
    train=stack[::2]
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',RuntimeWarning)
        survey=np.nanmedian(train,axis=0)
    trial,_,_,support=model(np.where(np.isfinite(survey),survey,base),train,base)
    target=np.median(stack[1::2],axis=0)
    mask=(support>=3)&(gap>5)&(base>6)&(EDGE>=12)&(N<=-500)&np.isfinite(target)
    checks['south']=dict(fit=list(regs)[::2],held=list(regs)[1::2],samples=int(mask.sum()),
        residuals=[scores((f-target)[mask]) for f in (base,base+UNIT*trial)])
    (work/'pasture-checks.json').write_text(json.dumps(checks,indent=2)+'\n')
    print(checks)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--mosaic',required=True,type=Path)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    run(args.work,args.mosaic,args.fetch,args.check)
