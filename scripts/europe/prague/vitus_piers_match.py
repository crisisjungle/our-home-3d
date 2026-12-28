"""Recheck the four north figures and the SW figure against N7/N10.

Measured at the feet and the centre of each halo. The SE pair is occluded
in N7, so there is no double-view distance claim for the southern pair.
"""
from pathlib import Path
import json
import re
import numpy as np
from vitus_west_match import BASE,project
from vitus_west_art import VITUS

CTRL={
'n7':(3.2,{
    0:((375,1763),(390,1584)),1:((509,1774),(506,1601)),
    2:((1333,1761),(1320,1597)),3:((1456,1749),(1433,1577)),
    6:((241,1497),(251,1207)),
}),
'n10':(6.4,{
    0:((61,2638),(198,2138)),1:((472,2695),(571,2232)),
    2:((2800,2688),(2735,2228)),3:((3200,2588),(3066,2106)),
}),
}
def check():
    points=re.search(r'const positions=\[(.*?)\n\]',(VITUS/'piers.js').read_text(),re.S)[1]
    ps=[list(map(float,a.split(','))) for a in re.findall(r'\[([^\[\]]+)\]',points)]
    cams=json.loads((BASE/'north.json').read_text())['cameras']
    for key,(scale,measure) in CTRL.items():
        q=[]
        for k,(foot,halo) in measure.items():
            x,z,nx,nz,y,h,w=ps[k]
            predicted=project(cams[key],(600,450),[[x,y,z],[x-nx*.026,y+h+.174,z-nz*.026]])
            q.extend(predicted-np.array([foot,halo])/scale)
        print(key,len(q),'rms at width 600',round(np.mean(np.sum(np.array(q)**2,axis=1))**.5,2),np.round(q,1).tolist())
if __name__=='__main__':check()
