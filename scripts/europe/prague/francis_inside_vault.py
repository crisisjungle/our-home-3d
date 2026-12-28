"""Measured placement of the sail over the presbytery (fig. 1).

Coordinates on the prints are in a 600px-wide system. I15 sees the
uninterrupted Dove, including the section obscured by the arch in I4.
The rim is fit independently of the Last Judgement above the crossing.
"""
import json
import numpy as np
from pathlib import Path
from scipy.spatial import cKDTree
from francis_inside_match import project

# (u at centre, (v, half width) ...) on the outer gilt edge of the
# painted medallion. Omit the portion masked by the entrance arch in I4.
RIM={
  4:(289,[(191,0),(182,57),(164,90),(135,111),(105,121)]),
  6:(295,[(86,0),(74,65),(44,112),(8,140)]),
  16:(299,[(71,0),(62,64),(33,118),(7,138)]),
  15:(294,[(466,0),(452,81),(414,139),(370,177),(290,202),(236,212),
            (157,201),(97,174),(42,113),(15,32)]),
  29:(292,[(221,0),(210,61),(188,111),(136,143),(71,162),(2,169)]),
}

def sail(x,z):
    return np.stack(np.broadcast_arrays(
        24.817+3.691*x,
        11.216+4.302*np.sqrt(np.maximum(2-x*x-z*z,0))-.105*x,
        -.034+3.855*z),axis=-1)

def cameras():
    entries=json.loads(Path(__file__).with_name('francisInterior.json').read_text())
    def parameters(e):
        x,y,z=e['eye']
        f=np.subtract(e['target'],e['eye'])
        f=f/np.linalg.norm(f)
        a=np.arctan2(f[2],f[0])
        b=np.arcsin(f[1])
        up=np.asarray(e['up'])
        c=np.arcsin(-up@[-np.sin(a),0,np.cos(a)])
        h=600*e['size'][1]/e['size'][0]
        return np.array([x,y,z,a,b,c,h*.5/np.tan(np.deg2rad(e['fov']*.5)),(1+e['offsetY'])*h*.5])
    return {int(e['key'][1:]):parameters(e)for e in entries if e['key']!='i14'}

def unwrap(remap,levels):
    q=cameras()[15]
    n=920
    y,x=np.mgrid[:n,:n]
    s,t=2*(y+.5)/n-1.,2*(x+.5)/n-1.
    uv=project(q,sail(s,t))
    # I15 is a tall, stitched print. Remove the small drift on the
    # flanks using the edge stations and keep the gilded rosette.
    u,v=uv[...,0],uv[...,1]
    u=295+(u-293)*(1.046+.022*np.sin(v/127))+.011*(464-v)
    v=v-7+3*s
    rgb=remap(15,1280/600*u,1280/600*v)
    return levels(rgb,[1.93,1.882,1.771],6)

if __name__=='__main__':
    q=cameras()
    a=np.linspace(0,np.pi,512)
    points=sail(np.cos(a),-np.sin(a))
    for key,(mid,rows) in RIM.items():
        d,_=cKDTree(project(q[key],points)).query([[mid-u,v] for v,u in rows])
        print('I%d, %d points, edge RMS %.2f / 600px'%(key,len(rows),np.sqrt(np.mean(d*d))))
