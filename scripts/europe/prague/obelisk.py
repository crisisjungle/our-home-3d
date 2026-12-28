"""Prague Castle's third courtyard. Source dimensions in CREDITS.txt.

The city's 71723 is a rectangular prism. The historic dimensions are
a tapered 15.5 m shaft with 1.81 / 1.23 m ends on a 3 m granite pedestal
and a 2 m open gilded steel pyramid (installed 13 May 1996). Keep the
surveyed axis, orientation, upper plane and feature ID.
"""
import numpy as np


def frame(points):
    height=points[:,1].max()
    top=np.unique(points[np.isclose(points[:,1],height)],axis=0)
    if len(top)!=4:
        raise ValueError('Recheck the survey dimensions of 71723')
    center=top.mean(axis=0)
    axis=top[top[:,0].argmin()]-center
    axis/=np.linalg.norm(axis)
    across=np.cross([0.,1.,0.],axis)
    corners=np.array([axis,across,-axis,-across])/np.sqrt(2)
    return center,corners


def sides(a,b,cap=True):
    faces=[]
    for i in range(4):
        faces.extend([[a[i-1],a[i],b[i]],[a[i-1],b[i],b[i-1]]])
    if cap:faces.extend([b[[0,1,2]],b[[0,2,3]]])
    return faces


def stone(orig):
    center,corners=frame(orig.reshape(-1,3))
    foot=center-[0.,15.5,0.]
    plinth=foot+corners*3.
    # The source describes 1.10 m, including 0.2 m below the paving.
    base=plinth-[0.,1.1,0.]
    return np.array(sides(base,plinth)+sides(foot+corners*1.81,center+corners*1.23))


def pyramid(pkg,p,group,info):
    ident=next(i for i,item in enumerate(info) if item[0]=='71723')
    center,corners=frame(p[group==ident].reshape(-1,3))
    foot=center+corners*1.23
    tip=center+[0.,2.,0.]
    faces=[]
    def profile(a,b,tangent):
        d=(b-a)/np.linalg.norm(b-a)
        up=np.cross(d,tangent)
        up/=np.linalg.norm(up)
        across=np.cross(up,d)
        # Square edge inferred from its apparent width in the reference.
        cross=np.array([up+across,up-across,-up-across,-up+across])*.034
        faces.extend(sides(a+cross,b+cross))
    for i in range(4):
        profile(foot[i-1],foot[i],[0.,1.,0.])
        profile(foot[i],tip,corners[i-1])
    pkg.mesh('obeliskCrown',np.array(faces),owner=np.full(len(faces),ident))
