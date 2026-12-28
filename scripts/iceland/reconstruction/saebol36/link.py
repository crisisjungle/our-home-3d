"""Route 54 from Kirkjufellsá to the cattle grid, metres along the OSM plan.

Kjarrval's car views constrain the spacing and shape of the marks. Derive
the horizontal alignment from narrow bright ridges in the municipal aerial.
Use up to eight quality-filtered observations and the median of the
previously processed PGC mosaic to estimate the road deck. No photographic
pixels, web tiles or source strip data are needed when playing.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json
import warnings
import subprocess
import sys
import hashlib
import argparse
import rasterio as rio
import cv2
import numpy as np
from scipy import ndimage as ndi
from pyproj import Transformer

HERE=Path(__file__).resolve().parent
SITE=HERE.parents[3]/'web/iceland'
sys.path[:0]=[str(HERE.parent/'south36'),str(HERE.parents[1])]
import strips
from register import samples as stereo, STRIPS, project

cv2.setNumThreads(1)
survey=json.loads((SITE/'map.json').read_text())
lat,lon=survey['origin'][:2]
local=f'+proj=aeqd +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=m +no_defs'
earth=Transformer.from_crs(local,3857,always_xy=True)
def tile(e,n):
    x,y=earth.transform(e,n)
    k=2**18/20037508.3427892
    return (2**18+x*k),(2**18-y*k)

def line(key):
    return next(p for i,_,p in survey['roads'] if i==key)

axis=np.array(line(372165162))
p=np.diff(axis,axis=0)
lens=np.linalg.norm(p,axis=1)
S=np.linalg.norm(np.diff(line(372165161),axis=0))/2+np.r_[0,np.cumsum(lens)]
U,V=(p/lens[:,None]).T
L=round(S[-1])
stations=np.arange(L+1)
def loc(s,r):
    i=np.maximum(0,np.minimum(len(lens)-1,np.searchsorted(S,s)-1))
    return axis[i,0]+U[i]*(s-S[i])-V[i]*r,axis[i,1]+V[i]*(s-S[i])+U[i]*r

def extract(work,fetch):
    tiles=json.loads((HERE/'link-tiles.json').read_text())
    ds=.13
    s,r=np.meshgrid(np.arange(0,S[-1]+ds,ds),np.arange(30,-30,-ds))
    a,b=tile(*loc(s,r))
    out=np.zeros((*s.shape,3),np.uint8)
    used=np.zeros(s.shape,bool)
    base=work/'gru'
    base.mkdir(exist_ok=True)
    for x,y,digest in tiles:
        file=base/f'{x}_{y}.png'
        if fetch and not file.exists():
            url=f'https://storage.googleapis.com/gru_ortho2025/tiles/19/{x}/{y}.png'
            subprocess.run(['curl','-fsSL','--retry','2',url,'-o',str(file)],check=True)
        if hashlib.sha256(file.read_bytes()).hexdigest()!=digest:
            raise RuntimeError(f'Municipal source changed: {file}')
        pixels=cv2.imread(str(file))
        k=np.where((a>=x)&(a<x+1)&(b>=y)&(b<y+1))
        out[k]=pixels[((b[k]-y)*256).astype(int),((a[k]-x)*256).astype(int)]
        used[k]=True
    assert used.all()
    return out

def samples(strip):
    ds=.13
    rr=(30-ds*np.arange(strip.shape[0]))
    y=np.mean(strip.astype('f'),axis=2)
    ink=ndi.gaussian_filter1d(y,.5,axis=0)-ndi.gaussian_filter1d(y,3.05,axis=0)
    feat=ndi.gaussian_filter1d(np.clip(ink-6,0,44),.82,axis=0)
    Y=ndi.gaussian_filter1d(feat,4.,axis=1,mode='nearest')[:,np.int32(stations/ds)]
    # Wide, soft search bands constrain the labelling across missing paint.
    # Offsets read by eye from the same municipal strip, in metres.
    marks=np.array([[0,0],[60,-.5],[109,-2.78],[148,-2.41],[186,-1.48],[245,-.76],
             [260,-1.25],[326,-1.2],[378,-.87],[431,-1.1],[467,-2.3],[517,-3.27],
             [557,-3.30],[580,-2.95],[631,-2.84],[689,-2.1],[708,-1.9],[758,-1.7],
             [788,-2.44],[839,-1.83],[864,-1.18],[907,-1.56],[952,-.6],[972,-.53],
             [1026,-3.0],[1076,-2.95],[1104,-1.76],[1145,-1.2]])
    known=np.interp(stations,*marks.T)
    def xline(Y,prior):
        out=[Y]
        for k in [-1,1]:
           out.append(np.maximum.reduce([np.roll(Y,t*k,axis=0) for t in [21,22,23,24,25]]))
        prob=(out[0]+.55*(out[1]+out[2]))
        score=(rr[:,None]-prior)**2*2.6-np.minimum(26,prob)
        ind=np.nonzero((rr<2)&(rr>-6))[0]
        track=rr[ind]
        delta=(track[:,None]-track)**2*182
        cols=score[ind,:].copy()
        back=np.zeros(cols.shape,int)
        for i in range(1,cols.shape[1]):
            z=delta+cols[:,i-1]
            back[:,i]=np.argmin(z,axis=1)
            cols[:,i]+=np.min(z,axis=1)
        seq=[np.argmin(cols[:,-1])]
        for i in range(cols.shape[1]-1,0,-1):
            seq.append(back[seq[-1],i])
        return track[seq[::-1]]
    bias=xline(Y,known)
    hints=np.zeros((3,len(bias)))
    strength=np.zeros_like(hints)
    for row,k in enumerate([-1,0,1]):
        target=bias+2.98*k
        ok=np.abs(rr[:,None]-target)<.50
        ii=np.argmax(ok*Y,axis=0)
        strength[row,:]=Y[ii,stations]
        wt=Y*np.exp(-.5*((rr[:,None]-rr[ii])/.158)**2)
        hints[row]=np.sum(wt*rr[:,None],axis=0)/(np.sum(wt,axis=0)+1e-6)
    return bias,hints,strength,known


def smooth(x):
    return np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))

def horizontal(strip,check=False):
    b,a,w,_=samples(strip)
    # Keeping the last 35 metres as a transition matches the tangent
    # of the older bridge and that of the adjacent, eastbound road.
    s=np.arange(-20,L+50)
    bias=np.interp(s,stations,b)
    d=smooth((s-40)/38)*smooth((S[-1]-s)/42)
    nominal=np.stack(loc(s,0))
    target=ndi.gaussian_filter1d(np.stack(loc(s,bias)),6.7,axis=-1)
    xy=(nominal+d*(target-nominal))[:,20:20+L+9]
    xy[:,L-3:]=nominal[:,20+L-3:20+L+9]
    unit=np.gradient(xy,axis=1)
    unit/=np.linalg.norm(unit,axis=0)
    cross=np.stack((-unit[1],unit[0]))
    # Agreement with the sharp white centreline where there is one,
    # using the same source as the fit. Exclude transition sections.
    xy0=xy[:,:L+1]
    mask=(w[1]>6)&(stations>=80)&(stations<1100)
    mark=np.stack(loc(stations,a[1]))
    delta=np.abs(np.sum((mark-xy0)*cross[:,:L+1],axis=0))
    stats=dict(n=int(mask.sum()),before=error(a[1,mask]),after=error(delta[mask]))
    if check:
        # The cubic knots are packed every eight metres. Verify the final
        # t,u interpolation of the clipped road facets, including bends.
        built=json.loads(subprocess.check_output(['node',str(HERE/'linecheck.cjs')]))
        offset=(mark[:,80:1100]-np.array(built).T)*cross[:,80:1100]
        stats['mesh']=error(np.sum(offset,axis=0)[mask[80:1100]])
        print('Mesh median / p95 / max',stats['mesh'])
    return xy,cross,stats


def error(x):
    return [round(float(v),4) for v in np.percentile(np.abs(x),[50,95,100])]


def register(work,fetch):
    store=work/'stereo'
    store.mkdir(exist_ok=True)
    if fetch:
        strips.WINDOW=(310,-675,1510,100)
        with ThreadPoolExecutor(3) as pool:
            list(pool.map(strips.download,[(store,k,c) for k in STRIPS for c in ('dem','bitmask','matchtag')]))
    E,N=np.meshgrid(np.arange(330,1496,3.),np.arange(80,-661,-3.))
    def reference(e,n):
        with rio.open(work.parent.parent/'south/arctic2.tif') as src:
            return ndi.map_coordinates(src.read(1),project(src,e,n),order=1,cval=np.nan,mode='constant')-64.6221466
    pgc=reference(E,N)
    gy,gx=np.gradient(ndi.gaussian_filter(pgc,1),3.)
    records={}
    for name in STRIPS:
        sampler=stereo(store,name,E,N)
        p=np.zeros(3)
        for _ in range(9):
            dz=sampler(p,1)-pgc
            ok=np.isfinite(dz)&(pgc>2)&(pgc<90)&(np.hypot(gx,gy)<.85)
            if ok.sum()<4500:break
            sel=ok&(np.abs(dz-np.median(dz[ok]))<6)
            J=np.array([gx[sel],-gy[sel],np.ones(sel.sum())]).T
            y=dz[sel]
            weight=1/np.sqrt(1+(y/.92)**2)
            p+=np.clip(np.linalg.lstsq(J*weight[:,None],y*weight,rcond=None)[0],[-1.5,-1.5,-120],[1.5,1.5,120])
        if ok.sum()<4500:continue
        med=float(np.median(abs(dz[ok])))
        if max(abs(p[:2]))>11.5 or med>.98:continue
        records[name]=[p.tolist(),int(ok.sum()),round(med,4)]
    return reference,records


def observe(work,xy,cross,fetch):
    ref,regs=register(work,fetch)
    offsets=np.arange(-16,16.5,.5)
    E,N=xy[:,:,None]+cross[:,:,None]*offsets
    layer=ref(E,N)
    strips0=np.stack([stereo(work/'stereo',name,E,N)(reg[0],1) for name,reg in regs.items()])
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',RuntimeWarning)
        centre=np.nanmedian(strips0,axis=0)
        good=np.abs(strips0-centre)<1.2
        z=np.nanmedian(np.where(good,strips0,np.nan),axis=0)
    count=good.sum(0)
    valid=(count>=3)&(np.abs(z-layer)<2.2)
    observed=np.where(valid,.70*z+.30*layer,layer)
    props=dict(registration=regs,accepted=int(good.sum()),support=int(valid.sum()))
    np.savez(work/'section.npz',offsets=offsets,ref=layer,source=strips0,z=observed,count=count,xy=xy,cross=cross)
    return observed,props

def elevation(z):
    road=ndi.gaussian_filter1d(np.median(z[:,28:37],axis=1),5.5)
    # The source is a stereo surface. Suppress single-sample spikes
    # from vehicles and limit the crossfall inferred from its edges.
    y=ndi.gaussian_filter1d(ndi.median_filter(road,13),10.7)
    tilt=(np.median(z[:,35:38],axis=1)-np.median(z[:,27:30],axis=1))/4
    tilt=ndi.gaussian_filter1d(np.clip(tilt,-.045,.045),14.)
    return y,tilt


def run(work,fetch=False,check=False):
    work.mkdir(parents=True,exist_ok=True)
    xy,cross,report=horizontal(extract(work,fetch),check)
    field,info=observe(work,xy,cross,fetch)
    h,r=elevation(field)
    report.update(info)
    # The rendered carriageway sits 92 mm above the embankment.
    heights=np.stack([h-.092,r])
    values=np.vstack([xy,heights]).T
    table=[[round(float(e),3),round(float(n),3),round(float(z),3),round(float(k),4)]
           for e,n,z,k in values[32::8]]
    # Mean cross sections of the armoured sea bank every eight metres.
    # Heights are relative to the deck, at transverse 4,6,...16 metres.
    bank=ndi.gaussian_filter1d(field[:,40:65:4]-h[:,None],4.,axis=0)
    sea=[[round(float(v),3) for v in row] for row in bank[32::8]]
    payload=json.dumps(dict(start=32,pitch=8,data=table,sea=sea),separators=(',',':'))+'\n'
    target='saebol-link.json'
    (work/target).write_text(payload)
    (work/'link-stats.json').write_text(json.dumps(report,indent=2)+'\n')
    if check:
        assert (SITE/target).read_text()==payload
    print(report['n'],report['before'],report['after'],report['support'],len(table))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    run(args.work.resolve(),args.fetch,args.check)
