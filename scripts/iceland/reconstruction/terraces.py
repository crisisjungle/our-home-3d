"""Slope breaks at observed resistant beds. All distances are in metres.

Use the estimated top of each bench, the width of its outcrop from the
land cameras and the DEM grade. Compress the distance between the two
sides of a cliff, releasing the displaced slope onto the grassy benches.
The broad surface and the summit anchor stay fixed. Never interpret this
interpolation as a new measurement of block size or joint orientation.
"""
from pathlib import Path
import numpy as np
import cv2,json,zlib,base64
from geo import Ground,ROOT
from albedo import ramp
from benches import solve

WEB=ROOT/'web/iceland'
# Additional contacts below and above the common field of the two cameras.
# z at the upper edge, vertical thickness, strength of local scarp.
OBSERVED=[(213.,8.,.74),(232.,6.,.57),(255.,8.,.59),(296.,10.,.69),
          (308.,5.,.42),(366.,4.,.52),(431.,7.,.60),(457.,10.,.85)]
EYE=[(418,4.,.48),(410,4.,.53),(401,8.1,.96),(384,6.2,1.),(375,4.8,.88),
     (355,5.8,.79),(326,10.6,1.)]
def beds(g):
    measured=solve(g)
    actual={a['prior']:a['median'] for a in measured['lines']}
    return sorted(OBSERVED+[(round(actual[z],2),w,gain) for z,w,gain in EYE])
def blur(x,s):
    return cv2.GaussianBlur(x,(0,0),s)
def grain(shape,s,seed):
    r=np.random.default_rng(seed).standard_normal(shape,dtype=np.float32)
    r=blur(r,s)
    return r/r.std()
def relief(G,step,lines):
    E,N,Z=G.transpose(2,0,1)
    grade=blur(Z,1.75/step)
    dn,de=np.gradient(grade,step)
    slope=np.sqrt(dn*dn+de*de)
    # Weak eastward rise, then weather the contact surfaces independently
    # in the north, east and south. Some bands die away around the east face.
    rock=ramp(.31,.786,slope)*ramp(163.,225.,Z)
    rock*=ramp(465.,456.,Z)
    z=blur(Z,.68/step)
    wave=grain(Z.shape,4.8/step,8626)
    fold=grain(Z.shape,16./step,5701)
    cracks=grain(Z.shape,.81/step,6715)
    boulders=grain(Z.shape,.39/step,1755)
    weather=.65*wave+.32*fold+.16*cracks
    fault=.0065*(E-260.)+.0017*(N-1360.)+.53*weather
    diff=np.zeros_like(Z)
    interest=np.zeros_like(Z)
    for i,(upper,thickness,gain) in enumerate(lines):
        zone=abs(Z-upper)<thickness*1.9+8.
        a,b=np.where(zone)
        if not len(a):continue
        crop=np.s_[a.min():a.max()+1,b.min():b.max()+1]
        u,v=E[crop],N[crop]
        corr=.74*np.sin(.0521*u+.034*v+.73*i)+.36*np.cos(.074*v-.031*u+.47*i)
        slump=.77+.22*np.sin(.022*u-.046*v+.89*i)+.107*wave[crop]
        # Match a bed half way down its measured face. The compressive
        # and expansive parts share the same support, with no height step
        # at an artificial contour or discontinuity at a sheet boundary.
        width=thickness*(.84+.19*slump)
        t=z[crop]-upper-fault[crop]-corr+.51*width
        f=width*.115+.225
        shift=t/np.sqrt(t*t+f*f)
        fade=np.exp(-(t/(width*1.26+1.))**2)
        height=.514*width*gain*np.clip(slump+.194,.19,1.07)
        diff[crop]+=shift*fade*height
        strength=height*fade/np.sqrt(t*t+f*f)
        interest[crop]=np.maximum(interest[crop],strength)
    # Shallow runnels preserve trace continuity while breaking up the
    # occasional long straight segments of interpolated terrain.
    chips=(.145*cracks+.076*boulders-.138*np.exp(-abs(1.4*weather)))*ramp(.43,1.35,interest)
    sharp=diff+(z-Z)*.32+chips
    delta=rock*np.clip(sharp,-4.83,4.83)
    return np.clip(delta,-5.,np.maximum(0.,462.91-Z))

def make(g,kind,parent,bounds,step,lines):
    east,north,width,height=bounds
    points=g.points(east,east+width+.5*step,north-height,north+.5*step,step)[::-1].copy().astype('f')
    extra={}
    if kind=='crown':
        from eastern import eastern
        # Keep the west/south microrelief on its original lattice and
        # extend the same half-metre sheet beyond the eastern cliff edge.
        previous=np.zeros(points.shape[:2],np.float32)
        west=points[112:,:561]
        base=relief(west,step,lines)
        previous[112:,:561]=base*ramp(388.,369.,west[:,:,0])*ramp(1904.,1888.,west[:,:,1])
        dz,field=eastern(points,step,previous)
        extra=dict(insets=[5],cover=base64.b64encode(zlib.compress(field.tobytes(),9)).decode())
    else:
        dz=relief(points,step,lines)
    y,x=np.indices(dz.shape,'f')
    border=np.minimum.reduce([x,y,dz.shape[0]-1-y,dz.shape[1]-1-x])*step
    if kind=='escarpment':
        # Suppress coarse deformation under the higher resolution inset.
        q=np.minimum.reduce([points[:,:,0]-108,612-points[:,:,0],points[:,:,1]-1112,1960-points[:,:,1]])
        dz*=1.-ramp(2.,15.,q)
    from cliffnorth import coverage
    dz*=1.-coverage(*points.transpose(2,0,1))
    dz*=ramp(.12,13.,border)
    unit=.085 if kind=='crown' else .04
    assert np.max(abs(dz))<=127*unit
    W=np.rint(dz/unit).astype('i1')
    assert not any(a.any() for a in [W[:,0],W[:,-1],W[0],W[-1]])
    print(kind,points.shape,'nonzero',np.sum(W!=0),'delta',dz.min(),dz.max())
    return dict(kind=kind,parent=parent,pitch=step,e=east,n=north,nx=W.shape[1],ny=W.shape[0],
                unit=unit,offsets=base64.b64encode(zlib.compress(W.tobytes(),9)).decode(),**extra)

def apply(data):
    rows=[r for r in data if r['kind'] not in ('escarpment','crown','foothills','myrarhyrna')]
    grid=Ground()
    grid.details(rows)
    assert len(grid.layers)==7 and rows[-1]['kind']=='inlet'
    lines=beds(grid)
    outer=make(grid,'escarpment',5,(-50,1936,582,992),1,lines)
    fine=make(grid,'crown',4,(108,1960,504,848),.5,lines)
    (WEB/'beds.json').write_text(json.dumps(lines,separators=(',',':'))+'\n')
    import foothills,west
    return west.apply(foothills.apply(rows+[outer,fine]))

if __name__=='__main__':
    f=WEB/'detail.json'
    f.write_text(json.dumps(apply(json.loads(f.read_text())),separators=(',',':'))+'\n')
