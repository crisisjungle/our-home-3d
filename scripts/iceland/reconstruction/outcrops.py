"""Metric details for the summit, banks and low shoreline.

The data file is deliberately separate from the survey baseline. It includes
bounded stereo residuals and an artistic erosion band. Grid pitch is *not*
the resolution of the source measurements. Never change the summit anchor.
"""
import numpy as np
import json,zlib,base64
from pathlib import Path
from scipy.ndimage import gaussian_filter,map_coordinates
from PIL import Image
from geo import Ground,ROOT
from stereo import channel
from depth import frontal
from bake import WEB,footprint,step

def smooth(a,s):return gaussian_filter(a,s,mode='nearest')
def rough(rng,shape,sigma):
    x=smooth(rng.standard_normal(shape,dtype=np.float32),sigma)
    return x/x.std()

def stereo(E,site,hd):
    f=Path('work')/(site+('-hd' if hd else ''))/'mvs.npz'
    m=np.load(f)
    G=m['grid']
    # Reject outliers at the search limit; remove broad datum offsets.
    scale=G[0,1,0]-G[0,0,0]
    sig=6./scale
    conf=smooth(m['weight'],1.65)
    val=m['delta']
    base=smooth(val*conf,sig)/np.maximum(.035,smooth(conf,sig))
    result=(val-base)*step(.08,.69,conf)
    r,c=np.indices(val.shape,dtype=np.float32)
    margin=np.minimum.reduce([r,c,val.shape[0]-1-r,val.shape[1]-1-c])
    result*=step(1.,12./scale,margin)
    return footprint(E,result,G[0,0,0]-scale*.5,G[0,0,1]+scale*.5,scale)

def oblique(G):
    from drone import REGION,FOLDER
    left,right,bottom,top,d=REGION
    data=np.load(FOLDER/'stereo.npz')
    z=G[:,:,2]
    weight=footprint(G,data['weight'],left,top,d)
    delta=footprint(G,data['delta'],left,top,d)
    weight*=step(-1.,18.,top-G[:,:,1])
    # Keep a broad local estimate of the crest correction. A few metres
    # of baseline bias are possible, so taper it off near the summit mark.
    fine=np.clip(delta,-2.6,4.5)
    w=smooth(weight,2.)
    local=smooth(fine*weight,2.)/np.maximum(.035,w)
    field=smooth(weight,14.)
    avg=smooth(fine*weight,14.)/np.maximum(.012,field)
    support=step(.008,.095,field)
    shoulder=support*avg*step(271.,392.,z)
    return (.84*shoulder+.47*step(.014,.18,w)*(local-avg))*step(463.,443.,z)

def zone(g,kind,bounds,pitch,parent,hd):
    e,n,W,H=bounds
    G=g.points(e,e+W+.5*pitch,n-H,n+.5*pitch,pitch)[::-1].copy().astype(np.float32)
    X,Y,Z=G.transpose(2,0,1)
    N=frontal(G)
    slope=np.sqrt(np.maximum(1.-N[:,:,2]**2,0))
    rng=np.random.default_rng(589)
    if kind=='peak':
        station=stereo(G,'peak',hd)
        hill=step(108.,198.,Z)
        mantle=hill*step(.38,.73,slope)
        # Peaks in curvature identify a terrace edge. Sharpen those breaks,
        # preserving the measured grade on the lower grass and on the spine.
        high=Z-smooth(Z,1.3)
        edge=(Z-smooth(Z,5.))
        ledge=np.tanh(edge*.94)-np.tanh(edge*.23)*.68
        fringe=rough(rng,Z.shape,(1.45,.84))*.105+rough(rng,Z.shape,.4)*.074
        joints=rough(rng,Z.shape,(1.72,1.1))
        fissure=np.exp(-1.6*np.abs(joints))-.35
        noise=(fringe-.29*fissure)*(.5+step(.7,.95,slope))
        rgb=np.asarray(Image.open(WEB/'slope.webp').convert('L'),np.float32)/255.
        rock=footprint(G,rgb,-480.,2368.,.5)
        photo=np.clip((rock-smooth(rock,2.3))*2.1,-.22,.22)
        hydro=np.clip(.64*station,-1.1,1.1)*hill
        detail=(1.4*ledge+.51*np.tanh(high*2.2)+noise+photo)*mantle
        delta=np.clip((detail+hydro)*step(462.6,451.,Z),-1.94,1.95)
        delta+=oblique(G)
        delta=np.clip(delta,-3.,np.maximum(0.,np.minimum(4.95,462.92-Z)))
        unit=.04
    elif kind=='bank':
        station=stereo(G,'falls',hd)
        shore=step(.38,2.4,Z)*step(2.,7.,channel(G))
        mask=shore*step(4.,12.,np.abs(X+10+Y*.35))
        # Keep the same contact surface under every building and path.
        for _,w,way in json.loads((WEB/'map.json').read_text())['roads']:
            for (a,b),(c,d) in zip(way,way[1:]):
                radius=w*.5+2.7
                if min(a,c)>e+W+radius or max(a,c)<e-radius or min(b,d)>n+radius or max(b,d)<n-H-radius:continue
                u=np.clip(((X-a)*(c-a)+(Y-b)*(d-b))/max(.0001,(c-a)**2+(d-b)**2),0,1)
                dist=np.hypot(X-a-u*(c-a),Y-b-u*(d-b))
                mask*=step(w*.5+.76,radius,dist)
        delta=mask*np.clip(.64*station,-.32,.32)
        unit=.005
    else:
        # Bed contour below the foot of the waterfall. The very low tidal
        # zone can otherwise expose each diagonal of the four metre mesh.
        tide=step(-.64,.04,Z)*step(1.09,.14,Z)
        delta=(.41*(smooth(Z,2.8)-Z)+.043*rough(rng,Z.shape,1.69)+.021*rough(rng,Z.shape,.51))*tide
        delta*=step(13.,25.,channel(G))
        delta=np.clip(delta,-.19,.19)
        unit=.005
    r,c=np.indices(Z.shape,dtype=np.float32)
    margin=np.minimum.reduce([r,c,Z.shape[0]-1-r,Z.shape[1]-1-c])
    delta*=step(.01,5.,margin*pitch)
    quant=np.rint(delta/unit).clip(-127,127).astype('i1')
    payload=base64.b64encode(zlib.compress(quant.tobytes(),9)).decode()
    print(kind,quant.shape,len(payload),np.count_nonzero(quant),np.percentile(delta,[.05,1,50,99,99.95]).round(2))
    return dict(kind=kind,e=e,n=n,nx=Z.shape[1],ny=Z.shape[0],pitch=pitch,parent=parent,unit=unit,offsets=payload)

if __name__=='__main__':
    import sys
    import rim
    from resample import resample
    g=Ground()
    data=[resample(g),zone(g,'peak',(-50,1936,582,992),1,4,'peak' in sys.argv),
          zone(g,'bank',(-41,71,152,132),.5,3,'falls' in sys.argv),
          zone(g,'estuary',(56,120,148,148),.5,3,False)]
    data.append(rim.apply(g,data[1]))
    import northern
    data[1]=northern.extend(g,data[1])
    import cliffnorth
    initial=Ground()
    initial.details(data)
    data.append(cliffnorth.bench(initial))
    from scour import shape
    data.append(shape(g))
    import banks
    data=banks.apply(data)
    import terraces
    data=terraces.apply(data)
    if 'south' in sys.argv:
        import south_stereo
        data=south_stereo.apply(data)
    (WEB/'detail.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

