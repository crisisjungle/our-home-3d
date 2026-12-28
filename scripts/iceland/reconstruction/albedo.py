"""Recover a diffuse terrain field from intersecting ground-level photographs.

Accumulate only one coherent view at a pixel where possible. A soft max
on pixel density and incidence avoids ghosting the parallel rock shelves.
The broad cloud exposure is attenuated, not projected onto the landscape.
"""
from pathlib import Path
import json
import numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
from PIL import Image
from depth import depth,centre
from splat import render

def ramp(a,b,x):
    x=np.clip((x-a)/(b-a),0.,1.)
    return x*x*(3-2*x)

def shrink(a,s):
    n=max(1,int(s*.26))
    if n==1:return gaussian_filter(a,s)
    small=gaussian_filter(a[::n,::n],s/n,truncate=3.4)
    y,x=np.indices(a.shape,np.float32)
    return map_coordinates(small,[y/n,x/n],order=1,mode='nearest')

def signals(rgb,Z,idx):
    r,g,b=rgb.transpose(2,0,1)
    l=.34*r+.51*g+.15*b
    good=(Z<6000.)&(l>.024)&(l<.95)
    margin=distance_transform_edt(good).astype(np.float32)
    sky=(b>r+.063)&(b>g+.058)
    # Suppress artifacts near skylines and trees, not blue-grey shadow.
    wt=ramp(6,34,margin)*np.where(sky,.45,1.)
    hue=(g-b)/np.maximum(.09,g+.31*b)
    h0,h1=(.035,.32) if idx in (81,82,98,99,100,101,65) else (-.049,.2)
    herbs=ramp(h0,h1,hue)
    valid=np.where(good,l,0.)
    mid=shrink(valid,18.)/np.maximum(shrink(good.astype(np.float32),18.),.01)
    base=shrink(valid,126.)/np.maximum(shrink(good.astype(np.float32),126.),.01)
    fine=np.log((l+.08)/(shrink(l,2.05)+.08))
    relief=np.log((l+.078)/(mid+.078))
    area=np.log((mid+.08)/(base+.08))
    # The distribution of vegetation is stable across exposures. Fine
    # contrast identifies column joints, erosional furrows and talus.
    bright=.85*relief+.30*fine+.58*area
    return np.stack((np.tanh(bright*1.86),herbs,wt),axis=-1).astype(np.float32)

def geomask(e,n,z):
    # Never imprint the village, car park or a helicopter sky into terrain.
    boundary=ramp(19.,53.,z)*ramp(362.,575.,n)
    return boundary*ramp(.83,1.17,((e+75.)/167.)**2+((n-680.)/96.)**2)

def combine(E,N,entries):
    output=np.zeros(E.shape[:2]+(4,),np.float32)
    proxy=np.ascontiguousarray(E[::2,::2])
    for entry in entries:
        idx=entry['id']
        im=np.asarray(Image.open(entry['file']).convert('RGB'),np.float32)/255.
        h,w=im.shape[:2]
        P=np.array(entry['P'],np.float32)
        C=centre(P)
        Z=depth(proxy,P,w,h)
        tex=signals(im,Z,idx)
        f=np.linalg.norm(np.cross(P[0,:3],P[2,:3]))
        for start in range(0,len(E),128):
            I=slice(start,start+128)
            e,n,z=E[I].transpose(2,0,1)
            q=E[I]@P[:,:3].T+P[:,3]
            d=q[:,:,2]
            x=q[:,:,0]/np.maximum(d,.01)
            y=q[:,:,1]/np.maximum(d,.01)
            prox=C-E[I]
            cos=np.sum(N[I]*prox,axis=-1)/np.linalg.norm(prox,axis=-1)
            iz=map_coordinates(Z,[y-.5,x-.5],order=0)
            depth_error=np.abs(d-iz)*np.maximum(.085,cos)
            geometry=geomask(e,n,z)
            valid=(d>40.)&(depth_error<6.)&(cos>.047)&(geometry>0.)
            if not np.any(valid):continue
            read=lambda a:map_coordinates(a,[y[valid]-.5,x[valid]-.5],order=1)
            detail,meadow,inside=[read(a) for a in tex.transpose(2,0,1)]
            edge=ramp(.0,.021*w,np.minimum.reduce([x,y,w-x,h-y])[valid])
            incidence=ramp(.04,.57,cos[valid])
            quality=incidence*inside*edge*ramp(5.,.65,depth_error[valid])*geometry[valid]
            src=entry['gain']*np.clip(f/d[valid],.15,4.)
            score=(quality*src)**1.85
            tmp=output[I]
            tmp[:,:,0][valid]+=score
            tmp[:,:,1][valid]+=score*detail
            tmp[:,:,2][valid]+=score*meadow
            tmp[:,:,3][valid]=np.maximum(tmp[:,:,3][valid],quality)
        print('survey',idx,flush=True)
        del im,Z,tex
    conf=output[:,:,3].copy()
    result=output[:,:,1:3]/np.maximum(.001,output[:,:,:1])
    # Fill only uncertainty gaps no more than a few ground samples wide.
    alpha=gaussian_filter(conf,1.8)
    for k in range(2):
        q=result[:,:,k]
        approx=gaussian_filter(q*conf,1.8)/np.maximum(alpha,.05)
        result[:,:,k]=q*conf+approx*(1-conf)
    return np.dstack((result,np.minimum(1.,alpha*1.42)))

def terrain_poses():
    entries=json.loads(Path(__file__).with_name('terrain-cameras.json').read_text())
    improved={e['id']:e['P'] for e in json.loads(Path('work/tie/south.json').read_text())}
    # These two refinements are valid on the mountain, not in the foreground.
    for e in entries:
        if e['id'] in (82,99):e['P']=improved[e['id']]
    return entries

def south_plates():
    # 98 supplies pose-only observations and image scores. Never add it
    # to the diffuse texture, the stereo pairs or the colour fit.
    views={int(k):v for k,v in json.loads(Path('work/cross11/raw.json').read_text()).items()}
    return [{**row,**views.get(row['id'],{})} for row in terrain_poses() if row['id']!=98]

def splat_view(E):
    # South-facing orthographic pass from the optimised 3D field. A
    # sloping projection retains the detail on steep, nearly vertical rock.
    cloud=np.load('models/face-crags/layer.npz')
    s=cloud['splats']
    scale=2.8
    base=100000.
    w,h=1536,2920
    M=np.array([[scale,0,0,scale*34.],[0,-scale*.36,-scale,scale*1031.],
                [0,1./base,-.36/base,1.]])
    I=render(s,M,w,h,lowpass=.10,limit=32.)
    a=I[:,:,3]
    colour=I[:,:,:3]/np.maximum(a[:,:,None],.1)
    mask=ramp(.88,.997,a)*ramp(1.,21.,distance_transform_edt(a>.79).astype(np.float32))
    D=depth(cloud['xyz'],M,w,h)
    sig=signals(colour,D,82)
    out=np.empty(E.shape[:2]+(3,),np.float32)
    for j in range(0,len(E),192):
        I=slice(j,j+192)
        q=E[I]@M[:,:3].astype(np.float32).T+M[:,3].astype(np.float32)
        x,y=(q[:,:,:2]/q[:,:,2:]).transpose(2,0,1)
        read=lambda a:map_coordinates(a,[y-.5,x-.5],order=1)
        eps=np.abs(read(D)-q[:,:,2])*base
        out[I]=np.stack([read(sig[:,:,0]),read(sig[:,:,1]),read(mask)*ramp(7.,1.5,eps)],axis=2)
    return out

