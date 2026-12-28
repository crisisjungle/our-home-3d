"""Height check on the six-globe standards facing nos. 603 and 604.

Measure luminous centres on the corrected school plates in their
1920-pixel-wide rasters. Read only the original IPR 2023 cache. Neither
the coating of the globes nor their shape is resolved by the I3S
triangles: the high point is a cross-check, not a sphere-fit centre.
"""
import json
import numpy as np
from scipy.optimize import least_squares
from photos import decompress
from sources import MeshData,visible
from southRow_match import HERE,OUT
from pathlib import Path

lamps=json.loads((OUT.parents[1]/'lamps/globes.json').read_text())
lamps=[row for row in lamps if 103962<=row[0]<=103964]
frames=json.loads((HERE.parent/'tyn/school.json').read_text())
# Original survey.walk (m), checked against the unmodified terrain.
datum={103962:8.11705,103963:7.78718,103964:7.41578}
observed={
    103963:[('sn4',1662,1037),('sn5',1766,1000.55),('side',1654,1101.4),('loft',1790,1247)],
    103964:[('sn4',553,1056.8),('sn5',371,1033),('side',460,1110)]}

def project(frame,p):
    eye=np.array(frame['eye'])
    d=np.array(frame['target'])-eye
    d/=np.linalg.norm(d)
    right=np.cross(d,np.array(frame['up']))
    right/=np.linalg.norm(right)
    up=np.cross(right,d)
    px=(p-eye)@np.array([right,-up,d]).T
    scale=.5*frame['h']/np.tan(np.deg2rad(frame['fov']*.5))
    return (px[:2]/px[2]*scale+[frame['w']*.5,frame['h']*.5])*1920/frame['w']

def details():
    model=MeshData()
    try:
        records=json.loads(Path('nodes.json').read_text())
        nodes=[n for n in records['detail'] if visible(n,(740,-129,755,-94))]
        cloud=[]
        for _,points,_,_,_ in decompress(model.read,nodes):
            x,y,z=points.T
            cloud.append(points[(x>=740)&(x<=755)&(z>=-129)&(z<=-94)&(y>11.11)])
        return np.unique(np.vstack(cloud).round(5),axis=0)
    finally:
        model.close()

def measure():
    cloud=details()
    for num,x,z,*_ in lamps:
        mask=np.hypot(cloud[:,0]-x,cloud[:,2]-z)<1.07
        crown=cloud[mask,1]
        print(num,'number of detail vertices',len(crown),'Y max',round(float(crown.max()),3))
        if num not in observed:continue
        def cost(p):
            return np.array([project(frames[k],p)-[a,b] for k,a,b in observed[num]]).ravel()
        height=least_squares(lambda p:cost([x,p[0],z])[1::2],[11.8]).x[0]
        free=least_squares(cost,[x,11.8,z],loss='soft_l1',f_scale=4.1).x
        print('  fixed MHMP',round(float(height),3),'height above ground',round(float(height-datum[num]),3))
        print('  free centre',free.round(3),'RMS, px',round(float(np.mean(cost(free)**2)**.5),2))
        if abs(height-datum[num]-4.101)>.035:raise ValueError('Recheck lamp group')

if __name__=='__main__':
    measure()
