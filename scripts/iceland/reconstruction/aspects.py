"""North and east controls for oblique colour splats.

Optimise only against observed views. The queries used for image scores
are held out from this stage. Their cameras, like the training cameras,
are already registered against the baseline topography.
"""
from pathlib import Path
import sys,json
import numpy as np
from geo import Ground
from depth import frontal
from colour import projected,initialise
from fit import fit

SETS={
    # ENU rectangle, finest available pixel pitch in the first
    # photograph, contributing images and test view (always last).
    'north':((-146,568,1380,2122),.85,[(94,.83),(78,.90),(93,.86)]),
    'east':((145,614,890,1984),.84,[(97,.98),(168,1.),(170,1.),(172,.92)])
}
def calibrate(views):
    a=views[0]
    for v in views[1:-1]:
        shared=(a['weight']>.32)&(v['weight']>.32)
        if shared.sum()<400:continue
        # Changes of ambient illumination are registered to the first
        # training exposure. Never read the evaluation view here.
        l,h=np.percentile(v['col'][shared],[18,82],axis=0)
        p,q=np.percentile(a['col'][shared],[18,82],axis=0)
        gain=np.clip((q-p)/np.maximum(.02,h-l),.62,1.65)
        bias=np.clip(p-l*gain,-.29,.29)
        v['col']=np.clip(v['col']*gain+bias,0.,1.).astype('f')
        v['ref'][:,:,:3]=np.clip(v['ref'][:,:,:3]*gain+bias,0.,1.)

def setup(region,pitch=None,raw=False):
    files=['terrain-cameras.json','validation-cameras.json']
    cameras={v['id']:v for f in files for v in json.loads(Path(__file__).with_name(f).read_text())}
    bounds,spacing,shots=SETS[region]
    if pitch is None:pitch=spacing
    # Use the corrected contour at which the viewer draws these samples.
    g=Ground(details=True)
    G=g.points(*bounds,pitch)[::-1].copy().astype('f')
    N=frontal(G)
    land=g.points(-330,820,370,2470,1.)[::-1].copy().astype('f')
    views=[projected(cameras[k],G,N,land,ratio) for k,ratio in shots]
    if not raw:calibrate(views)
    return initialise(G,N,pitch,views)

if __name__=='__main__':
    for key in sys.argv[1:]:
        if key not in SETS:raise ValueError(key)
        fit(key,48,setup(key))
