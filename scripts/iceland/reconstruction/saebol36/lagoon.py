"""Shallow pool south of Route 54. Run after link.py, with the same work folder.

The 2025 Grundarfjörður ortho (gru_ortho2025/tiles/19) separates exposed
gravel, damp fines and grass. The two water edges are inferred inside those
limits from the low parts of the filtered ArcticDEM profiles and the visible
pool in Kjarrval's 2855610 frames 425, 427, 430, 433 and 434 (2019-06-19).
Neither orbital stereo nor a single orthophoto measures submerged depth.
"""
import argparse
import base64
import json
from pathlib import Path
import warnings
import zlib

import numpy as np
from scipy import ndimage as ndi
from scipy.interpolate import CubicHermiteSpline

from link import SITE, register, stereo

E,N = np.meshgrid(np.arange(656.,941.),np.arange(-260.,-481.,-1.))
EDGE = np.minimum.reduce([E-656,940-E,-260-N,N+480])
LEVEL, UNIT = .65, .02

# Metres along the adjusted road from mid-bridge. Distances on the mountain
# side are positive here. The JS data use signed offsets, positive to sea.
# s, toe of dry gravel, dark tide mark, near/far water, landward grass edge.
BANDS = np.array([
    [420, 12.6, 18, 24, 24, 24],
    [423, 13.4, 17.4, 22.5, 25.5, 33],
    [428, 13.7, 17, 20, 30.5, 38],
    [434, 13.9, 16.3, 19.5, 33.5, 42.5],
    [440, 13.6, 16.3, 19, 32.5, 44],
    [447, 13.4, 16.8, 18.5, 34, 45],
    [455, 13.5, 16.4, 17.8, 36.5, 45.5],
    [462, 13, 16, 17.7, 37.5, 45.5],
    [470, 12.9, 15.3, 17.5, 37, 44],
    [476, 12.8, 15.6, 17.5, 37.7, 43.5],
    [481, 12.7, 15.1, 17, 36.5, 43],
    [489, 12.8, 15.5, 17, 34, 42.2],
    [497, 12.6, 15.6, 16.9, 35.5, 42],
    [503, 12.8, 15.7, 17, 36.7, 41.4],
    [509, 12.8, 15.7, 17.3, 33.2, 40.8],
    [514, 12.5, 15.8, 17.7, 31, 36.7],
    [520, 12.4, 15.9, 17.9, 29, 32.4],
    [526, 12.4, 15.9, 18, 27.5, 30.4],
    [533, 12.3, 15.7, 18, 26.5, 30.1],
    [540, 12.2, 15.5, 17.4, 26.4, 31.2],
    [545, 12.2, 15.3, 17.1, 28.9, 34.2],
    [550, 12.1, 15.2, 16.7, 31.9, 41.5],
    [555, 11.8, 15.1, 16.8, 35.3, 42.3],
    [562, 11.8, 15, 16.5, 37.6, 43],
    [570, 11.6, 14.8, 15.9, 38, 44.1],
    [578, 11.3, 14.4, 15.4, 38.1, 44.3],
    [586, 11, 13.7, 15, 37.6, 44.5],
    [594, 10.9, 13.6, 15, 37, 44],
    [602, 11.1, 13.8, 15.3, 37.3, 43.5],
    [609, 11.3, 14, 15.6, 38.3, 42],
    [615, 11.5, 14.2, 15.8, 36.9, 40],
    [620, 11.7, 14.3, 16, 34.7, 37.5],
    [625, 11.9, 14.3, 16.3, 28.1, 34.3],
    [630, 12.1, 14.6, 17, 23.7, 30.7],
    [634, 12.2, 14.8, 20, 20, 26.7],
    [638, 12.4, 15.1, 20.5, 20.5, 21.2],
    [642, 12.8, 15.6, 16, 16, 16],
],float).T
# Dark runs only where clearly traceable. The ortho does not establish
# whether there are open culverts at either end.
RUNS = [
    [(433.8,31),(437.6,41.2),(438.8,50),(437,61.2)],
    [(548.8,30.8),(552,39),(550,47),(547.3,57.3)],
]


def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)


def coordinates():
    """Same centred tangent and transverse sign as road-profile.js."""
    route=json.loads((SITE/'saebol-link.json').read_bytes())
    pitch=route['pitch']
    points=np.array(route['data'])[:,:2]
    t=route['start']+np.arange(len(points))*pitch
    path=CubicHermiteSpline(t,points,np.gradient(points,pitch,axis=0))
    s=np.interp(E,points[:,0],t)
    for _ in range(6):
        x,y=path(s).transpose(2,0,1)
        a,b=path(s,1).transpose(2,0,1)
        s+=((E-x)*a+(N-y)*b)/(a*a+b*b)
    return s,((E-x)*b-(N-y)*a)/np.hypot(a,b)


def observed(work):
    ref,regs=register(work,False)
    layer=ref(E,N).astype(float)
    stack=np.stack([stereo(work/'stereo',key,E,N)(v[0],1) for key,v in regs.items()])
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',RuntimeWarning)
        centre=np.nanmedian(stack,axis=0)
        ok=np.abs(stack-centre)<1.2
        z=np.nanmedian(np.where(ok,stack,np.nan),axis=0)
    valid=(ok.sum(axis=0)>=3)&(abs(z-layer)<2.2)
    result=np.where(valid,.7*z+.3*layer,layer)
    assert np.all(np.isfinite(result))
    return ndi.gaussian_filter(result,.74),dict(zip(regs,ok))


def grade(s,d,z):
    c,f,g=[np.interp(s,BANDS[0],v) for v in BANDS[3:]]
    # Preserve the parent under the road, beyond the grass verge and at all
    # four joins. Only the west/east tips taper towards the farm tracks.
    blend=smooth(5.1,8,d)*smooth(g+15,g+4,d)*smooth(405,419,s)*smooth(655,636,s)
    blend*=smooth(0,6,EDGE)*smooth(5.08,4.86,z)
    # Two shallow, narrow damp runs, not cuts into a new body of water.
    for run in RUNS:
        x,y=np.array(run).T
        thalweg=np.interp(d,y,x)
        z=z-.14*np.exp(-.5*((s-thalweg)/1.04)**2)*smooth(y[0],y[0]+4,d)*smooth(y[-1],y[-1]-4,d)
    # Reconcile a single water plane with the stereo surface. Constrain only
    # the wet margin. Towards the middle retain broad low spots, where the
    # stereo consensus is useful as a guide but is not true bathymetry.
    dist=np.maximum.reduce([c-d,d-f,420-s,s-634])
    dist=ndi.gaussian_filter(dist,.59)
    bank=smooth((c+f)/2+1,(c+f)/2-1,d)
    slope=.065+.10*bank
    shelf=LEVEL+dist*slope
    inside=np.clip(z,.065,.45)
    outside=np.maximum(z,LEVEL+.042*np.minimum(5,dist))
    w=smooth(0,2.8,abs(dist))
    height=shelf+w*(np.where(dist<0,inside,outside)-shelf)
    return height,blend


def run(work,check=False):
    s,d=coordinates()
    z,ok=observed(work)
    height,blend=grade(s,d,z)
    active=blend>0
    assert np.all((height[active]>0)&(height[active]<255*UNIT))
    assert np.all(blend[(EDGE==0)|(d<=5.1)]==0)
    mask=(s>=444)&(s<=602)&(d>=18)&(d<=30)
    support={k:int(v[mask].sum()) for k,v in ok.items()}
    assert np.min(np.sum(list(ok.values()),axis=0)[mask])>=3
    packed=np.rint(np.stack([np.where(active,height/UNIT,0),blend*255])).astype(np.uint8)
    wet=(packed[0]*UNIT<LEVEL)&(packed[1]>0)
    assert np.all(packed[1][wet]==255)
    assert np.all((s[wet]>414)&(s[wet]<644)&(d[wet]>12)&(d[wet]<49))
    assert ndi.label(wet)[1]==1
    encoded=base64.b64encode(zlib.compress(packed.tobytes(),9)).decode()
    data=dict(e=int(E.min()),n=int(N.max()),nx=E.shape[1],ny=E.shape[0],unit=UNIT,
              bands=(BANDS.T*[1,-1,-1,-1,-1,-1]).tolist(),data=encoded)
    payload=json.dumps(data,separators=(',',':'))+'\n'
    if check:
        assert (SITE/'saebol-lagoon.json').read_text()==payload
    else:
        (work/'saebol-lagoon.json').write_text(payload)
    print('registered near pool',support,'samples',int(mask.sum()))
    print('wet',int(wet.sum()),'changed',int(active.sum()),'bytes',len(payload))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    run(args.work.resolve(),args.check)
