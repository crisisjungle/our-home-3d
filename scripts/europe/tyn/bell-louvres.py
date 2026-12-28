"""Geometry of the three small louvres on 605/13 from P94.
Run after bell.py. The pitched image is only the initial measurement:
lift every point onto the projecting face before solving width/height.
"""
from bell import C,np,least_squares
# origin of each cut followed by distances in the rectified roof photo.
# Top width, lower width, aperture top and bottom and their endpoint z.
ref=np.array([
 [[381,692],[454,692],[387,753],[462,753],[396,710],[446,710],[400,731],[449,731]],
 [[594,400],[668,400],[598,458],[674,458],[609,418],[658,418],[612,439],[661,439]],
 [[784,697],[858,697],[791,758],[865,758],[800,715],[849,715],[803,736],[852,736]]
],dtype='f8')
def model(w):
    X,Z=w[:6].reshape(-1,2).T
    width,height,clear,rise,overhang,off,depth,tilt=w[6:]
    pts=[]
    for i in range(3):
        Y=24.0338+2.00590*X[i]+.001*Z[i]
        row=[]
        for h,v,a in [(height*.5,width,0),(-height*.5,width,0),
                      (off+rise*.5,clear,depth),(off-rise*.5,clear,depth)]:
            for sign in [-1,1]:row.append([X[i]-overhang-tilt*h+a,Y+h,Z[i]+sign*v*.5])
        pts.append(row)
    return np.array(pts)
def slope(q):
    cam=C[3,:3]
    d=q-cam
    N=np.r_[2.00590,-1.,.001]
    on=cam+d*((-24.0338-cam@N)/(d@N))[...,None]
    return np.stack([on[...,2]+.2,39.-on[...,1]],axis=-1)*100
def errors(w):
    r=slope(model(w))-ref
    return np.r_[r.ravel(),(w[10]-.282)/.058,(w[12]-.032)/.014,(w[13]-.0)/.11]
def solve():
    w=[3.96,3.97,5.41,6.01,3.98,8.04,.784,.57,.49,.214,.288,.006,.032,0.]
    ans=least_squares(errors,w)
    print('positions, unit',ans.x.round(5))
    print('RMS and max in projection to the roof:')
    e=np.linalg.norm(slope(model(ans.x))-ref,axis=2)
    print((e**2).mean()**.5,e.max())
    assert (e**2).mean()**.5 < 2.5
if __name__=='__main__':solve()
