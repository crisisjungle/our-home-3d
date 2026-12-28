"""Ground-cover fractions in two contiguous windows south of the falls.

Source: 20210817_Kirkjufellsfoss_ortho_isn2016, Náttúrufræðistofnun
(CC BY 4.0). 20 mm samples, integrated in 16 cm cells. Estimate living
cover and local soil/stone brightness. No photograph goes in the scene.
"""
from pathlib import Path
import sys
import json
import cv2 as cv
import numpy as np
import rasterio as rio
from survey import WEB, encoded, save

cv.setNumThreads(3)
NATIVE = Path(__file__).resolve().parents[1]/'natt'
sys.path.insert(0,str(NATIVE))
import rebuild


def ramp(a,lo,hi):
    t=np.clip((a-lo)/(hi-lo),0.,1.)
    return t*t*(3.-2.*t)


def sample(folder):
    rebuild.OUT=folder/'refs/newangles'
    rebuild.OUT.mkdir(parents=True,exist_ok=True)
    stats=[]
    data=[]
    for k in ('door','estuary'):
        layer=rebuild.SOURCE['layers'][k]
        rebuild.restore(k,layer,False)
        with rio.open(rebuild.OUT/(k+'-local.tif')) as src:
            p=src.read()
            valid=(p[3]>248)
            stats.append(int(valid.sum()))
            # Filter in the resolution of the photograph before reducing.
            r,g,b=p[:3].astype('f4')
            y=.28*r+.54*g+.18*b
            chroma=2*g-r-b
            green=chroma/(y+14)
            # Pale gravel and exposed dark peat can be the same brightness
            # as the adjacent grass. Compare chromaticity, not luma alone.
            live=.69*ramp(green,.076,.454)+.31*ramp(chroma,17,72)
            live *= 1.-ramp(b,113.,174.)
            # Discard saturated clothing, snow-white ropes, artificial
            # markers, water and strong cast shadows.
            use=valid&(r<236)&(y>40)&(b<g+6)&(g<r+35)&(g>r-67)
            down=lambda a:cv.resize(a.astype('f4'),(450,500),interpolation=cv.INTER_AREA)
            mass=down(use)
            mean=down(y*use)/np.maximum(.1,mass)
            plant=down(live*use)/np.maximum(.1,mass)
            std=np.sqrt(np.maximum(down(y*y*use)/np.maximum(.1,mass)-mean**2,0.))
            data.append(np.stack([mass,mean,plant,std]))
    mass,tone,plant,std=np.concatenate(data,axis=2)
    blur=lambda a,sig:cv.GaussianBlur(a,(0,0),sig)
    # Blend out toward holes in the survey. The paths and platforms are
    # cut by their modern outlines at runtime, not by old visible people.
    ok=(mass>.8)&(blur(mass,2.1)>.80)
    good=ramp(blur(ok.astype('f4'),2.),.44,.94)*ok
    near=blur(tone*mass,4.)/np.maximum(blur(mass,4.),.1)
    far=blur(tone*mass,12.)/np.maximum(blur(mass,12.),.1)
    variation=(tone-near)*.59+(near-far)*.32
    micro=(std-blur(std,3.))*.37
    rel=np.clip((variation+micro)/36.,-1.,1.)
    growth=.64*plant+.36*blur(plant,1.4)
    m,v=np.meshgrid(np.arange(900)*.16-25.92,-np.arange(500)*.16-.08)
    good *= ramp(-v,9.,17.)*ramp(v,-80.,-77.)*ramp(m,-26.,-23.)*ramp(-m,-118.,-115.)
    # Reserve zero for no coverage. 4 bits of canopy and 4 bits of
    # local luminance, both relative to the neutral prairie.
    stand=np.rint(1+14*(.5+(growth-.5)*good)).astype('u1')
    signal=np.rint(1+14*(.5+.5*rel*good)).astype('u1')
    result=np.where(good>0.,stand+16*signal,0).astype('u1')
    save(WEB/'gate-ground.json',dict(width=900,height=500,west=-26,north=0,pitch=.16,data=encoded(result)))
    info=dict(covered_20mm=stats,cells_16cm=int((result>0).sum()))
    for e,n in [(-1,-57),(4,-37),(15,-42),(30,-60),(92,-30)]:
        mask=(m-e)**2+(v-n)**2<1.
        info[f'{e},{n}']=float(np.round(np.mean((stand[mask]-1)/14.),3))
    print(info)
    (folder/'cover-stats.json').write_text(json.dumps(info,indent=2)+'\n')


if __name__=='__main__':
    sample(Path(sys.argv[1]))
