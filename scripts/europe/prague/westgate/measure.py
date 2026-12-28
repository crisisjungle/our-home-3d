"""From the cupola scratch directory, use the local 2023 IPR cache and
already registered views. Output projection errors at 960 pixels wide.
The sampled mesh smooths sharp edges and is not an independent survey.
"""
from pathlib import Path
import json
import sys
import subprocess

import numpy as np
from scipy.ndimage import map_coordinates

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
CUPOLA=HERE.parent/'cupola'
sys.path[:0]=[str(CUPOLA),str(HERE.parent),str(HERE.parents[1]/'ambulatory')]
from tiles import readMesh

def project(q,xyz):
    forward=np.subtract(q['target'],q['eye'])
    forward/=np.linalg.norm(forward)
    right=np.cross(forward,q['up'])
    right/=np.linalg.norm(right)
    basis=np.stack([right,np.cross(forward,right),forward])
    x,y,d=((np.array(xyz)-q['eye'])@basis.T).T
    a,b=q['frame']
    scale=b/np.tan(np.radians(q['fov'])*.5)
    u=x*scale/d+a*(1-q.get('hShift',0))
    v=y*scale/d+b*(1-q.get('shift',0))
    return np.column_stack([u,v])*(480/a)

def rms(delta):
    return np.sqrt(np.mean(np.sum(delta**2,axis=1))).round(3)

def photos(data):
    # The 17 door and wall landmarks in svSouth/approach.py give this
    # V90 pose. Do not reuse the old estimate of a symmetric stair.
    v90=dict(eye=[-654.896744,18.200142,-132.480768],
             target=[-623.576496,32.140106,-146.662780],
             up=[-.34936827,.92658639,.13921015],
             frame=[960,1280],fov=52.7065176)
    v134=next(p for p in json.loads((CUPOLA/'inn.json').read_text()) if p['key']=='guest134')
    v132=next(p for p in json.loads((CUPOLA/'precinct.json').read_text()) if p['key']=='precinct132')
    # Seven exposed tips in V132, measured in a crop from the left edge,
    # and two approximate bar feet each in the 1920-pixel originals.
    tips=np.array([108,181,263,335,406,480,546])/2.1/2
    visible=[project(v132,p)[:,0].max() for p in data['arcs']]
    print('V132, horizontal RMS',rms((visible-tips)[:,None]))
    a=project(v90,data['rail'])-np.array([[335,2398],[552,2397]])*.5
    b=project(v134,data['rail'])-np.array([[27,1880],[210,1880]])*.5
    print('guard RMS, V90, V134, together',rms(a),rms(b),rms(np.vstack([a,b])))

def compare(data):
    assert Path('cache.sqlite').is_file()
    mesh=readMesh(16,Path('quad/side.json'))
    _,heights,valid=mesh.overhead(-635,-183,.025,524,1560)
    for path in data['paths']:
        x,y,z=np.array(path).T
        ij=np.stack([(z+183)*40-.5,(x+635)*40-.5])
        h=map_coordinates(heights,ij,order=1)
        # Exclude the canopy above the stair in the overhead mesh.
        mask=(map_coordinates(valid,ij,order=0)>0)&(h<19.27)&(h>16.14)
        err=np.abs(h-y)[mask]
        print('IPR samples, mean absolute and max (m)',len(err),round(err.mean(),4),round(err.max(),4))

if __name__=='__main__':
    lines=subprocess.check_output(['node',str(HERE/'check.cjs'),'--profiles'],cwd=ROOT,text=True)
    data=json.loads(lines.splitlines()[-1])
    photos(data)
    compare(data)
