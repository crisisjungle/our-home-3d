"""Reconstruct low escarpments from a long lens and a square aerial.

Run at the reconstruction root. Only manual observations from the oblique
aerial are inputs. Band positions are independent of the initial camera
fit, but the terrain and house locations are also used in that fit.
"""
from pathlib import Path
import json, base64, zlib
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from geo import Ground,ROOT,axes,project
from albedo import terrain_poses
from tie import camera
from benches import crossing

SRC=json.loads(Path(__file__).with_suffix('.json').read_text())
MAPPING=json.loads((ROOT/'web/iceland/map.json').read_text())
OUT=Path('work/foothills')
SIDE=1448

def project_crop(p,X):
    return project(p,X,SIDE,SIDE)-[0,708]

def line(xy,z=None):
    xy=np.array(xy)
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(xy,axis=0),axis=1))]
    t=np.arange(0,d[-1],2.)
    e,n=[np.interp(t,d,u) for u in xy.T]
    return np.stack((e,n,z(e,n)),axis=1)

def pose(g):
    route=next(xy for k,w,xy in MAPPING['roads'] if k==13690530)
    road=line([x for x in route if -3300.<x[0]<30.],lambda e,n:np.maximum(5.5,g.height(e,n)))
    coast=line(next(p for k,p in MAPPING['shores'] if k==1560785126),lambda e,n:np.full_like(e,1.4))
    data=np.asarray(SRC['points'])
    def deviation(uv,p,X):
        x=project_crop(p,X)
        _,k=cKDTree(x).query(uv)
        tangent=x[np.minimum(k+4,len(x)-1)]-x[np.maximum(0,k-4)]
        tangent/=np.maximum(.01,np.linalg.norm(tangent,axis=1,keepdims=True))
        d=x[k]-uv
        return d[:,0]*tangent[:,1]-d[:,1]*tangent[:,0]
    def fixed(p):
        err=(project_crop(p,data[:,:3])-data[:,3:5])/data[:,5:]
        horizon=SIDE*.5+p[-1]*np.tan(p[4])-708.
        return np.r_[err.flatten(),(horizon-120)/14,p[5]/.024,(p[6]-955)/365.]
    seed=least_squares(fixed,[235.,-110.,288.,-.34,.09,0.,941.]).x
    def err(p):
        return np.r_[fixed(p),deviation(SRC['road'],p,road)/4.,deviation(SRC['coast'],p,coast)/8.]
    p=least_squares(err,seed,loss='soft_l1',f_scale=1.4,x_scale='jac',max_nfev=106).x
    return p,dict(points=(project_crop(p,data[:,:3])-data[:,3:5]).round(3).tolist(),
                  road=deviation(SRC['road'],p,road).round(3).tolist(),
                  coast=deviation(SRC['coast'],p,coast).round(3).tolist())

def crop(M,info,wh):
    (w,h),(x,y)=info['size'],info['origin']
    return np.array([[w/wh[0],0,-x],[0,h/wh[1],-y],[0,0,1.]])@M

def solve(g):
    p,errors=pose(g)
    view=[*p[:3],*(p[:3]+axes(*p[3:6])[2]*1248.),np.rad2deg(2*np.arctan(SIDE*.5/p[6])),-p[5]]
    output=dict(view=view,pose=p.tolist(),errors=errors,lines=[])
    A=crop(np.array(next(t for t in terrain_poses() if t['id']==82)['P']),SRC['ground'],[3840,2563])
    B=crop(camera(p,(SIDE,SIDE)),SRC['aerial'],[SIDE]*2)
    print('camera',np.round(p,4))
    for row in SRC['traces']:
        X=crossing(A,B,row,(12.,275.))
        e,n,z=X.T
        dz=z-g.height(e,n)
        Y=np.column_stack((X,dz))
        ok=(abs(dz)<13.)&(n>425.)&(n<1320.)
        print(row['name'],len(X),'accepted',int(ok.sum()))
        if not ok.any():continue
        print(np.percentile(Y[ok],[5,50,95],axis=0).round(2))
        output['lines'].append(dict(name=row['name'],measurements=Y[ok].round(3).tolist()))
    return output

# Approximate widths and interruptions seen on camera 82. Between two
# visible ends, preserve grassy saddles rather than closing a cliff ring.
# Horizontal positions are in the ground photo crop in foothills.json.
PROFILES={
    'knoll':(6.7,[(795,903,1.)]),
    'arc':(4.9,[(387,614,1.),(712,851,.72),(871,991,.9),(1120,1217,.64)]),
    'front':(6.3,[(230,318,.54),(447,625,.88),(809,925,.71),(946,1015,.71),
                  (1071,1239,.86),(1277,1456,1.)]),
    'pocket':(3.5,[(824,1012,.8)]),
    'lower':(3.9,[(102,421,.77),(510,688,.42)])
}

def make(grid,solution):
    """Blend the triangulated lip into the DEM without imposing its datum.

    At this range a small roll error still moves both contours by metres.
    Broad offsets have limited influence. An asymmetric slope break,
    the adjacent scree apron and short-range erosion share a single mask.
    """
    from terraces import grain,ramp
    west,north,pitch=96,1040,.5
    points=grid.points(west,520.25,408.,north+.25,pitch)[::-1].copy().astype('f')
    E,N,Z=points.transpose(2,0,1)
    H,W=E.shape
    r,c=np.indices((H,W),'f')
    border=ramp(.05,13.,np.minimum.reduce([r,c,H-1-r,W-1-c])*pitch)
    face=np.zeros_like(Z)
    clasts=np.zeros_like(Z)
    correction=np.zeros_like(Z)
    blend=np.zeros_like(Z)
    delta=np.zeros_like(Z)
    wave=grain(Z.shape,5.6,54127)
    fracture=grain(Z.shape,1.8,35770)
    chips=grain(Z.shape,.66,3962)
    fold=grain(Z.shape,16.2,87124)
    cam=crop(np.array(next(t for t in terrain_poses() if t['id']==82)['P']),SRC['ground'],[3840,2563])
    for row in solution['lines']:
        pts=np.asarray(row['measurements'])
        size,runs=PROFILES[row['name']]
        # Smooth along the contact, never across the step.
        e,n,z,_=gaussian_filter1d(pts,6.,axis=0,mode='nearest').T
        length=np.r_[0,np.cumsum(np.hypot(np.diff(e),np.diff(n)))]
        samples=np.arange(.0,length[-1],.35)
        e,n,z=(np.interp(samples,length,s) for s in (e,n,z))
        de,dn=np.gradient(e),np.gradient(n)
        norm=np.maximum(np.hypot(de,dn),.001)
        xy=np.column_stack((e,n))
        q=np.column_stack((xy,z))@cam[:,:3].T+cam[:,3]
        u=q[:,0]/q[:,2]
        active=np.zeros_like(u)
        for start,end,weight in runs:
            active=np.maximum(active,ramp(-31.,11.,np.minimum(u-start,end-u))*weight)
        dz=z-grid.height(e,n)
        candidate=(E>e.min()-70)&(E<e.max()+70)&(N>n.min()-70)&(N<n.max()+70)
        ii,jj=np.nonzero(candidate)
        R,IX=cKDTree(xy).query(np.column_stack((E[candidate],N[candidate])))
        use=R<63.
        R,ix=R[use],IX[use]
        sel=(ii[use],jj[use])
        # Signed distance is positive on the uphill side.
        signed=((N[sel]-n[ix])*de[ix]-(E[sel]-e[ix])*dn[ix])/norm[ix]
        edge=ramp(-1.,12.,np.minimum(samples[ix],length[-1]-samples[ix]))
        fringe=.78*wave[sel]+.26*fracture[sel]+.61*fold[sel]
        strength=np.clip(active[ix]*(.89+.13*wave[sel]+.12*fold[sel])+.061,.035,1.07)
        mix=edge*ramp(48.,21.,R)
        fringe*=strength
        a=signed+fringe+.31*size
        # Some contacts are heavily weathered. Do not carve a full-height
        # wall through intervening grass where no rock is visible.
        scale=strength*size
        lip=.5*(np.tanh(a/(.78+.21*strength)) - np.tanh(a/(size*1.64)))
        rock=mix*strength*np.exp(-(a/(1.22+.31*size))**2)
        apron=mix*strength*np.exp(-((a+3.9)/(.91*size+1.5))**2)
        weight=edge*np.exp(-(R/(25. if row['name']=='front' else 16.))**2)
        contact=np.clip(.68*gaussian_filter1d(dz,14.),-2.6,5.7)[ix]
        correction[sel]+=weight*(contact-.248*scale)
        blend[sel]+=weight
        delta[sel]+=mix*scale*lip
        face[sel]=np.maximum(face[sel],rock*(.93+.173*fracture[sel]))
        clasts[sel]=np.maximum(clasts[sel],apron*(.82+.27*wave[sel]+.23*fracture[sel]))
    # Blur the small steps of the nearest-line query. Add back the broken
    # edges below one metre, after smoothing.
    delta+=correction/np.maximum(.98,blend)
    delta=cv2.GaussianBlur(delta,(0,0),1.03)
    delta+=face*(.27*fracture+.135*chips)+clasts*(.115*chips+.153*wave)
    unit=.064
    fine=np.rint(np.clip(delta,-5.1,7.92)*border/unit).astype('i1')
    weights=np.stack([face,clasts],-1)*border[:,:,None]
    mask=np.rint(np.clip(weights,0.,1.)*255.).astype('u1')
    assert not np.any(fine[[0,-1]]) and not np.any(fine[:,[0,-1]])
    assert mask.shape==(H,W,2)
    pack=lambda a:base64.b64encode(zlib.compress(a.tobytes(),9)).decode()
    print('Low escarpments',fine.shape,np.count_nonzero(fine),np.count_nonzero(mask[:,:,0]))
    return dict(kind='foothills',parent=2,insets=[4,5],pitch=pitch,e=west,n=north,nx=W,ny=H,
                unit=unit,offsets=pack(fine),cover=pack(mask))

def apply(data):
    OUT.mkdir(exist_ok=True,parents=True)
    out=solve(Ground())
    (OUT/'projection.json').write_text(json.dumps(out,indent=1)+'\n')
    tail=[t for t in data if t['kind']=='myrarhyrna']
    data=[t for t in data if t['kind'] not in ('foothills','myrarhyrna')]
    grid=Ground()
    grid.details(data)
    return data+[make(grid,out)]+tail

if __name__=='__main__':
    path=ROOT/'web/iceland/detail.json'
    path.write_text(json.dumps(apply(json.loads(path.read_text())),separators=(',',':'))+'\n')
