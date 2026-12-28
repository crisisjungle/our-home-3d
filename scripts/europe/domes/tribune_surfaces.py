"""Profiles of the three secondary domes and the junction at the W oculus.

Read the Comune di Firenze 2023 half-metre MDS and MDT arrays already
produced by firenze.py. Nothing is downloaded. A rigid shift to each
dome is for checking the scan only, not a change in church coordinates.
The caps are numbered S, E, N in the JS tables.
"""
import argparse
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.optimize import least_squares

BASE = Path(__file__).resolve().parents[3]/'web/europe/domes'
C = np.cos(np.pi/8)
S = np.sin(np.pi/8)
R = np.array([.82,1.2,2,3,4,5,6,7,8,9,9.5,10,10.5,10.84])
# Medians in radial bins. The covered ends beneath the collar and behind
# the rail are extrapolated only to the upper and lower stone seat.
H = np.array([
    [42.032,41.882,41.586,41.195,40.793,40.225,39.494,38.548,37.363,36.048,35.159,33.987,32.505,31.58],
    [42.128,41.979,41.687,41.309,40.834,40.356,39.662,38.8,37.748,36.326,35.515,34.196,32.771,31.58],
    [42.257,42.194,41.911,41.50,41.063,40.46,39.673,38.721,37.583,36.201,35.237,34.312,32.522,31.58],
])


def table(k=0):
    r=np.linspace(R[0],R[-1],9200)
    h=PchipInterpolator(R,H[k])(r)
    s=np.r_[0.,np.cumsum(np.hypot(np.diff(r)*C,np.diff(h)))]
    return r,h,s


def courses(k=0):
    r,h,s=table(k)
    grid=np.linspace(0,s[-1],36)
    return np.stack([np.interp(grid,s,a) for a in (r,h)],axis=1).round(3)


def source():
    lines=['// Rings on the three secondary caps. Radius / height, in metres, from',
        '// scripts/europe/domes/tribune_surfaces.py. The order is S, E, N.',
        'export const caps=[']
    for i in range(3):
        vals=courses(i).tolist()
        lines.append('  [')
        for j in range(0,len(vals),6):
            lines.append('    '+','.join(f'[{r},{y}]' for r,y in vals[j:j+6])+',')
        lines.append('  ],')
    lines.append(']')
    return '\n'.join(lines)+'\n'


def scan(folder):
    from rasterio.warp import transform

    def utm(x,z):
        lon=11.2557+(.9997*x-.0248*z-7.35)/111320/np.cos(np.deg2rad(43.7731))
        lat=43.7731-(.0248*x+.9997*z-5.53)/111111
        return np.array(transform('EPSG:4326','EPSG:32632',[lon],[lat])).ravel()

    o=utm(0,0)
    mat=np.array([utm(1,0)-o,utm(0,1)-o])
    u,v=np.meshgrid(np.arange(681000.25,682000,.5),np.arange(4849499.75,4849000,-.5))
    x,z=((np.stack([u,v],axis=-1)-o)@np.linalg.inv(mat)).transpose(2,0,1)
    sel=(abs(x-108)<60)&(abs(z)<60)
    y=np.load(folder/'MDS.npy')[sel]
    # Same ground reference as the campanile. Report heights against
    # this common plane; an interpolated DTM within the nave is not flat.
    return x[sel],y-48.12,z[sel],y-np.load(folder/'MDT.npy')[sel]


def radial(x,z):
    a=np.arctan2(z,x)
    local=(a+np.pi/8)%(np.pi/4)-np.pi/8
    return np.hypot(x,z)*np.cos(local)/C,local


def fit_cap(X,Y,Z,index):
    # Initial reference from the eight-sided primary dome, then solve the
    # small in-plane shift, degree of rounding and quartic radial slope.
    a=[np.pi/2,0,-np.pi/2][index]
    r=29.39 if index==1 else 29.49
    xx,zz=107.507+r*np.cos(a),.664+r*np.sin(a)
    x=(X-xx)*np.cos(a)+(Z-zz)*np.sin(a)
    z=-(X-xx)*np.sin(a)+(Z-zz)*np.cos(a)
    select=(x>-2.4)&(x<12.4)&(abs(z)<12.4)&(Y>31.45)&(Y<43.15)
    x,y,z=x[select],Y[select],z[select]

    def rho(p):
        u,v=x-p[0],z-p[1]
        return radial(u,v)[0]*(1-p[2])+np.hypot(u,v)*p[2]

    def error(p):
        v=rho(p)
        return y-(p[5]-p[3]*v*v-p[4]*v**4)

    seed=np.array([0,0,.12,.04,.00025,42])
    mask=(rho(seed)<11.11)&(abs(error(seed))<2.8)
    def loss(p):
        return np.r_[error(p)[mask],(p-seed)*[.25,.25,.52,.1,.1,.35]]
    p=least_squares(loss,seed,loss='soft_l1',f_scale=.186).x
    r=rho(p)
    med=[np.median(y[mask&(abs(r-u)<.25)]) for u in R[1:-1]]
    assert np.max(np.abs(med-H[index,1:-1]))<.003
    # Compare on the same unrounded octagonal coordinates, excluding
    # uncertain end caps and points in the springing behind the screen.
    start=radial(x-p[0],z-p[1])[0]
    use=mask&(start>=1.2)&(start<=10.5)
    u=start[use]
    old=31.484+10.135*np.sqrt(np.maximum(0,1-(u/10.911)**2))
    now=np.interp(u,*courses(index).T)
    def err(v):
        return np.round(np.percentile(np.abs(v-y[use]),[50,90]),3)
    print('SEN'[index],use.sum(),'cells, median / P90 |height residual| m',
          err(old),'to',err(now),'in-plane offset',p[:2].round(3))


def primary(X,Y,Z):
    import json
    ribs=(BASE/'cupole.js').read_text().split('const ribs=')[1].split('\n]')[0].strip()[:-1]+']'
    src=np.array(json.loads(ribs))
    sel=(Y>56.5)&(Y<90)&(abs(X-108)<29)&(abs(Z)<29)
    x,y,z=X[sel],Y[sel],Z[sel]
    rr=np.interp(y,*src.T)
    def data(p):
        a,b,c,d,t=p
        xx,zz=(x-a)*c,(z-b)*d
        return radial(xx*np.cos(t)-zz*np.sin(t),xx*np.sin(t)+zz*np.cos(t))
    seed=np.array([108.,0,1,1,0])
    r,a=data(seed)
    keep=(abs(a)<.333)&(abs(r-rr)<1.874)
    def loss(p):
        return np.r_[(data(p)[0]-rr)[keep],(p-seed)*[.4,.4,7,7,7]]
    p=least_squares(loss,seed,loss='soft_l1',f_scale=.233).x
    print('Main survey',keep.sum(),'inlier cells, median radial residual m',
          round(float(np.median(abs((data(p)[0]-rr)[keep]))),3),
          'XY registration / scales / rotation',p.round(5))


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--survey',type=Path)
    cli.add_argument('--output',type=Path,default=BASE/'tribune-rings.js')
    opts=cli.parse_args()
    opts.output.write_text(source())
    if opts.survey:
        X,Y,Z,relative=scan(opts.survey)
        primary(X,relative,Z)
        for k in range(3):
            fit_cap(X,Y,Z,k)
        for a,b in [(79.2,80.55),(81.2,81.78)]:
            keep=(X>a)&(X<b)&(abs(Z)<4)
            print('Nave range',a,b,'height quartiles m',np.percentile(Y[keep],[25,50,75]).round(3))
