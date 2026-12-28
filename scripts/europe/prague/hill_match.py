"""Petrin far view V2 and Vladislav Hall's garden-side lookout A24.

All measurements in the 1920 px files before rectification. The three
axes on L1 use IPR I3S window centres and sill/head levels. The position
of the camera is constrained to the actual observation terrace. The wide
view has both verticals and horizontals shifted by lens correction.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
from hill_ipr import lines
from vitus_castle_match import axis,project,rotation,solve
from vitus_exterior_match import W,E,world as tocity
from vitus_royal_match import coord

HERE=Path(__file__).resolve().parent
MEDIA=json.loads((HERE/'hill_media.json').read_text())
L=axis(*lines['L1'])
H=axis(*lines['H0'])

def terrace(bay):
    m={}
    # The two upper storeys of the projecting wing from the DSM. The
    # small offset to the IPR eave is the measured depth of the masonry.
    for i,(x,u)in enumerate([(490,5.824),(618,10.579),(746,15.347)]):
        for j,(y,v)in enumerate([(85.635,437),(82.126,531.5),(78.211,636),(74.694,731.5)]):
            m[f'L{i}/{j}']=L(u,y,-.78),[x,v]
    for j,(y,v)in enumerate([(82.07,531.7),(79.86,598.3),(78.05,641.),(74.527,735.)]):
        m[f'pipe{j}']=L(17.646,y,-.651),[806,v]
    for i,(u,x,y)in enumerate([(10.266,611,315),(16.38,775,313),(22.495,935,313)]):
        m[f'dormer{i}']=L(u,90.74,-2.31),[x,y]
    m['eave']=L(.36,88.15),[335,352]
    m['south']=L(1.,81.66,-.74),[355,539]
    # Centres of the capitals above the two obliquely visible windows.
    y=bay[0]
    for i,(u,x,v)in enumerate([(26.91,1417,341),(29.875,1566,249),(32.855,1776,124),
                                (14.578,1138,510),(17.567,1179,483),(20.515,1227,449)]):
        m[f'cap{i}']=H(u,y,bay[1+i//3]),[x,v]
    return m

def near():
    size=[1920,1280]
    # u=42.87..50.13 is the little platform in IPR. It sits beside
    # the roof of the Theresian wing, not on top of Vladislav Hall.
    prior=np.array([43.44,75.04,9.402,-.33,0.,0.,1140.,707.,-132.,80.037,.912,.912])
    sigma=[.153,.21,.684,.048,.003,.0023,128.,81.,136.,.085,.125,.125]
    def pose(q):
        return np.r_[H(*q[:3]),q[3:8]]
    def error(q):
        xyz,uv=map(np.array,zip(*terrace(q[9:]).values()))
        return project(pose(q),size,xyz)+[q[8],0]-uv
    q=least_squares(lambda v:np.r_[(v-prior)/sigma,error(v).ravel()/3.2],prior,loss='soft_l1',f_scale=2.7).x
    return pose(q),q[8],error(q),q

def distant(p):
    marks={
        'n':(tocity(W['nTop'][0]),[512,332]),'s':(tocity(W['sTop'][0]),[689,340]),
        'choir':(tocity(E['chapel'][0]),[1356,631]),
        'spire':([-788.16,165.91,-461.8],[1098,193]),
        'eave':([-787.6,90.08,-356.95],[1678,1204]),
    }
    # I3S readings in vitus_royal_ipr.py, refind in the reverse view.
    for i,(u,d,y,x,v)in enumerate([
        (2.66,-12.81,97.42,761,1092),(12.26,-13.32,97.61,669,1082),
        (22.23,-13.92,97.37,577,1075),(32.02,-14.44,97.64,488,1066),
        (37.16,-14.52,97.71,442,1060),(44.6,-14.5,97.65,376,1052),
        (53.38,-14.46,97.69,304,1044),(64.21,-14.32,97.71,214,1032),
        (69.89,-14.4,97.77,167,1026),(79.42,-13.92,97.8,93,1017)]):
        marks[f'cover{i}']=coord[0](u,y,d),[x,v]
    return marks

def far():
    # ID 82876. The IPR gallery is a solid between 190.83 and 193.81.
    # Use the NE edge of its octagonal observation ring, shifted just
    # beyond the modelled sill. EXIF 190 mm with a full-frame sensor.
    init=[-1171.702,192.73,329.112,2.008,-.074,.001,10150.,640.]
    q,p,r,e=solve((1920,1280),init,[.24,.433,.112,.095,.083,.031,425.,44.],distant,tolerance=3.5)
    return q,0.,e,None

def record(key,pose):
    q,s,err,values=pose
    photo=MEDIA[key]
    w,h=photo['size']
    mat=rotation(q)
    vec=lambda a:np.round(a,8).tolist()
    fov=round(np.rad2deg(np.arctan(.5*h/q[6]))*2,8)
    target=q[:3]+mat[2]*70
    item=dict(key=key,w=w,h=h,n=len(err),eye=vec(q[:3]),target=vec(target),up=vec(-mat[1]),
              fov=fov,hShift=round(-s*2/w,8),shift=round(1-q[7]*2/h,8),
              rms=round(np.mean((err**2).sum(1))**.5,2),peak=round(np.linalg.norm(err,axis=1).max(),2),
              photo={k:photo[k]for k in ('file','source','author','license')})
    look=target+70.*(-mat[0]*s+mat[1]*(.5*h-q[7]))/q[6]
    # In A24 the standing ledge is modelled as solid LoD2 all the way
    # to the coping. Free flight needs a full eye-height above that lip.
    lift=np.array([0.,1.14 if key=='hA24' else 0.,0.])
    item['fly']=dict(eye=vec(q[:3]+lift),target=vec(look+lift),up=item['up'],fov=fov)
    print(key,'RMS',item['rms'],'peak',item['peak'],'controls',len(err))
    if values is not None:print('lookout station',values.round(5))
    return item

if __name__=='__main__':
    views=[record('hV2',far()),record('hA24',near())]
    (HERE/'hillViews.json').write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')
