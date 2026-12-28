"""Projection of the stitched 2017 photograph from Malá Strana tower.

No change to the reference image, urban geometry or survey coordinate system.
The ordinary 2016 wide angle uses its own rectilinear projection. The two
towers of Strahov were not recognized in the earlier reduced survey LOD.
Left rooftops and near gable peaks are independent of the camera solution.
"""
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

# Raw pixels in the 8623 x 3281 photograph, following the two IPR L16
# towers. Last three are checks on the same two structures.
MONASTERY=np.array([
    [-1564.94,158.90,10.46,946,1290],[-1570.71,158.91,-18.16,1087,1293],
    [-1578.28,139.91,-1.66,1010,1395],[-1564.9,135.,10.3,946,1414],
    [-1570.55,135.,-17.61,1087,1415]])
RANGE=np.array([
    [-1524.32,127.42,57.54,686,1438],[-1490.93,125.38,45.46,726,1436],
    [-1560.76,129.27,-4.91,1021,1440],[-1679.57,133.31,-25.38,1154,1461],
    [-1568.01,116.95,-66.28,1330,1505],[-1492.98,123.11,-189.31,1973,1448],
    [-1492.94,129.87,-191.47,1984,1404],[-1429.41,122.06,-305.89,2647,1432]])
SIZE=np.array([1920.,731.])
SOURCE=np.array([8623.,3281.])
def resize(m):
    a=m.copy()
    a[:,3:]*=SIZE/SOURCE
    return a
def marks(ties):
    a=ties.copy()
    # Use the same physical star centres as cap.js, not the older
    # aerial surface heights paired with the finial's top edge.
    a[:2]=resize(np.array([[-563.,84.775,-148.785,2948,617],
                           [-576.681,84.592,-162.338,3193,698]]))
    # The lead flashing ends at the *lower* of the two IPR vertices.
    # The previous correspondence used the bend 1.15 m further inland.
    # The leftmost pipe of the gutter extends beyond the flashing.
    a[11]=resize(np.array([[-395.35,24.59,-101.,2314.,3044.]]))[0]
    return np.vstack((a,resize(MONASTERY[:2])))

def cylindrical(q,points,axes):
    x,y,z=((np.asarray(points)-q[:3])@axes(q).T).T
    return np.stack([np.arctan2(x,z),y/np.hypot(x,z)],axis=-1)*q[5]+SIZE*.5+q[7:9]

def unproject(q,points,axes):
    t,y=((np.asarray(points)-SIZE*.5-q[7:9])/q[5]).T
    return np.stack([np.sin(t),y,np.cos(t)],axis=-1)@axes(q)

def solve(ties,axes,mode=cylindrical):
    controls=marks(ties)
    # Weak position and rotation priors from the physical gallery.
    init=np.array([-337.75246,35.92128,-93.09909,-145.112,.21354,1313.45,.93726,195.59,51.657])
    weights=np.array([2,2,1.3,.01,.2,.003,1.,.002,.005])
    def residual(q):
        return mode(q,controls[:,:3],axes)-controls[:,3:]
    def cost(q):
        return np.r_[residual(q).ravel(),(q-init)*weights]
    q=least_squares(cost,init,loss='soft_l1',f_scale=5.,max_nfev=100).x
    return q,np.linalg.norm(residual(q),axis=1)

def plate(q,axes):
    # The render camera is tangent at the horizontal centre of the
    # cylinder. Its rectilinear frustum contains every output ray.
    side,down,fwd=axes(q)
    a=-q[7]/q[5]
    axis=fwd*np.cos(a)+side*np.sin(a)
    unit=q[5]/SIZE[0]
    cosine=np.cos(.5/unit)
    fov=float(np.rad2deg(2*np.arctan(.5*SIZE[1]/(q[5]*cosine))))
    shift=-2*q[8]/SIZE[1]
    projection=dict(focalWidth=round(unit,9),axisY=round(.5*(1+shift),9))
    return axis,-down,shift,fov,projection

def verify(q,axes):
    # Sample the SAME rectilinear buffer coordinates used by lens.js.
    # Verify the entire frame and the inverse, including both sky corners.
    axis,up,shift,fov,s=plate(q,axes)
    right=np.cross(axis,up)
    width=s['focalWidth']
    y0=s['axisY']
    cosine=np.cos(.5/width)
    uv=np.stack(np.meshgrid(np.arange(161)/160,np.arange(75)/74),-1).reshape(-1,2)
    t=(uv[:,0]-.5)/width
    u=.5+width*cosine*np.tan(t)
    v=y0+(uv[:,1]-y0)*cosine/np.cos(t)
    assert u.min()>=0 and u.max()<=1 and v.min()>=-1e-7 and v.max()<=1.0000001
    l=2*np.tan(np.radians(.5*fov))
    xyz=q[:3]+axis+np.outer((u-.5)*SIZE[0]/SIZE[1]*l,right)+np.outer((v-y0)*l,up)
    px=cylindrical(q,xyz,axes)
    err=np.max(np.abs(px-abs(uv-[0,1])*SIZE))
    assert err<.003,err
    rays=unproject(q,px,axes)
    assert np.max(np.abs(np.cross(rays,xyz-q[:3])))<1e-10
    return err

if __name__=='__main__':
    from registration import axes, TIES, project
    ref=json.loads(Path(__file__).with_name('crests.json').read_text())
    crests=np.c_[ref['world'],np.asarray(ref['v29'])*1920./8623.]
    rms=lambda d:float(np.sqrt(np.mean(np.square(d))))
    def standard(q,p,axes):
        return project(q,p,SIZE*.5)
    for method in [standard,cylindrical]:
        q,d=solve(TIES,axes,method)
        print(method.__name__,'21 controls RMS / peak px',round(rms(d),3),round(max(d),3))
        for name,a in [('left eight',resize(RANGE)),('caps',crests),('Strahov base',resize(MONASTERY[2:]))]:
            gap=method(q,a[:,:3],axes)-a[:,3:]
            lens=np.linalg.norm(gap,axis=1)
            print(name,round(rms(lens),3),round(max(lens),3))
            if method==cylindrical:assert rms(lens)<2.6 and max(lens)<4
    print('12075 sampled rays, largest inverse error at 1920px',verify(q,axes))
