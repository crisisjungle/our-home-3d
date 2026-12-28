"""Back court of Mostecká 46/18, IPR 77503. Calibrate six paired sashes.
V29 is cylindrical; V20 is a second, independent 9 mm view.
Only the measured light from the unobstructed panes in V29 is used.
"""
from hashlib import sha256
from pathlib import Path
import argparse
import json
import numpy as np
from PIL import Image
from tile import SOURCE as DIGEST
from registration import TIES, axes, project
from projection import solve, cylindrical, unproject, SIZE, SOURCE
from verify import match20, shifted20

# Local frames at the outside of the render, looking from the east.
# The exposed IPR masonry has a 0.38 m step at the downpipe. The first
# upper reveal runs to the corner, the second starts on its return.
A=np.array([-398.,-122.85])
B=np.array([-397.3,-128.1])
C=np.array([-396.6,-137.4])
S=B+.317*(C-B)/np.linalg.norm(C-B)
D=np.array([-392.2,-136.6])
E=np.array([-391.65,-142.85])

# Bounding quadrilaterals in the camera files. NW NE SE SW. The chimney
# covers parts of the fourth and fifth sill; extrapolate visible edges
# for the construction but leave occluded points out of the test.
corners=np.array([
 [[4444,2992],[4543,2985],[4544,3130],[4445,3136]],
 [[4613,2978],[4705,2970],[4709,3113],[4614,3121]],
 [[4801,2969],[4895,2962],[4896,3105],[4801,3112]],
 [[4961,2956],[5054,2948],[5054,3091],[4961,3098]],
 [[5116,2942],[5204,2935],[5205,3074],[5117,3080]],
 [[5268,2929],[5354,2922],[5356,3060],[5268,3066]],
 [[5899,2570],[5927,2568],[5928,2630],[5900,2633]]])
other=np.array([
 [[1747,1873],[1785,1869],[1785,1921],[1747,1926]],
 [[1815,1866],[1850,1863],[1850,1914],[1815,1918]],
 [[1887,1859],[1922,1856],[1922,1906],[1887,1910]],
 [[1949,1852],[1981,1849],[1981,1898],[1949,1902]],
 [[2008,1844],[2042,1841],[2042,1890],[2008,1894]],
 [[2066,1838],[2099,1834],[2099,1884],[2066,1888]],
 [[2299,1703],[2309,1702],[2309,1724],[2299,1725]]])
q=solve(TIES,axes)[0]
def frame(a,b):
    return (b-a)/np.linalg.norm(b-a)

def measure(coords,a,b,offset):
    v=np.array([a[0],0.,a[1]])
    t=frame(a,b)
    h=np.array([t[0],0.,t[1]])
    n=np.array([-t[1],0.,t[0]])
    d=unproject(q,coords*SIZE/SOURCE,axes)
    xyz=q[:3]+d*((((v-q[:3])@n+offset)/(d@n))[:,None])
    return np.stack([(xyz-v)@h,xyz[:,1]],-1)

def place(a,b,x,y,d):
    t=frame(a,b)
    k=a+t*x+d*np.array([-t[1],t[0]])
    return [k[0],y,k[1]]

def fit():
    data=[]
    for i,raw in enumerate(corners):
        a,b=(A,S) if i<2 else (S,C) if i<6 else (D,E)
        depth=.075 if i<6 else .034
        u,v=measure(raw,a,b,depth).T
        mid=(u[0]+u[1]+u[2]+u[3])*.25
        width=(u[1]+u[2]-u[0]-u[3])*.5
        top=(v[0]+v[1])*.5
        base=(v[2]+v[3])*.5
        data.append([mid,width,base,top])
    return np.array(data)

def survey(photo):
    if sha256(photo.read_bytes()).hexdigest()!=DIGEST:
        raise ValueError('Use the full-resolution Uoaei1 image')
    image=np.asarray(Image.open(photo).convert('RGB'))
    result=[]
    for i,c in enumerate(corners[:6]):
        panes=[]
        # Measure the ends of each leaf inside the wooden bars.
        # Half-hidden panes contribute only on their visible side.
        for l,r in [(.117,.405),(.587,.867)]:
            for a,b in [(.086,.285),(.44,.632),(.749,.899)]:
                u,v=np.meshgrid(np.linspace(l,r,15),np.linspace(a,b,17))
                u=u.reshape(-1,1);v=v.reshape(-1,1)
                p=(1-v)*(c[0]*(1-u)+c[1]*u)+v*(c[3]*(1-u)+c[2]*u)
                x,y=p.round().astype(int).T
                keep=(x<5032)|(x>5155)|(y<3018)
                # The upper edge of the foreground flue barely touches
                # the right margin of #4. Sample away from the overlap.
                if i==3 and l>.5:keep&=x<5034
                if i==4 and l<.5 and a>.7:
                    # Only a slit remains between the chimney and mullion.
                    keep=(x>=5151)&(x<=5153)
                assert np.any(keep),(i,a,l)
                value=image[y[keep],x[keep]]
                rgb=np.median(value,axis=0).round().astype(int)
                panes.append(int(rgb@[65536,256,1]))
        result.append(panes)
    return result

def verify(data):
    pts=[]
    for i,(u,w,b,t) in enumerate(data):
        a,e=(A,S) if i<2 else (S,C) if i<6 else (D,E)
        pts.append([place(a,e,u+sign*w*.5,y,.075 if i<6 else .034)
                   for sign,y in [(-1,t),(1,t),(1,b),(-1,b)]])
    xyz=np.array(pts).reshape(-1,3)
    use=np.ones((7,4),bool)
    use[3,2]=use[4,3]=False
    check=cylindrical(q,xyz,axes)*SOURCE/SIZE
    uv=project(match20()[0],xyz,[960,600])*4839/1920
    corrected=project(shifted20()[0],xyz,[960,600])*4839/1920
    for tag,diff,width in [('2017',check.reshape(corners.shape)-corners,8623),
                           ('2016-old',uv.reshape(other.shape)-other,4839),
                           ('2016',corrected.reshape(other.shape)-other,4839)]:
        err=diff[use]*1920./width
        rms=np.sqrt(np.mean(np.sum(err*err,axis=1)))
        print(tag,len(err),'corners at 1920px',round(rms,3),'mean xy',err.mean(0).round(2))
        assert rms<{'2017':.35,'2016-old':5.9,'2016':1.32}[tag]
    return pts

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('photo',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    measurements=fit().round(3)
    points=verify(measurements)
    fields=dict(rows=measurements.tolist(),turn=S.round(5).tolist(),
                colours=survey(args.photo),corners=np.round(points,5).tolist())
    args.output.write_text(json.dumps(fields,separators=(',',':'))+'\n')
