"""Fit the four opal lamps on the north side of the Duomo.

Run next to survey.py. ZN49 looks at the more distant post in ZN48.
The other post is only visible in ZN48. For that one hold the radius
and mounting height fixed to estimate its location, with yaw free.
"""
from math import hypot
import numpy as np
from scipy.optimize import least_squares
from survey import pose,project

near = np.array([[559.63,470.56],[598.33,460.21],[640.,470.43],[601.47,478.46]])
far = np.array([[177.57,570.27],[187.8,568.08],[217.85,570.33],[208.13,573.01]])
row = np.array([[450.67,547.],[536.3,547.48],[540.33,575.23],[462.35,575.12]])
p48, p49 = pose('ZN48'), pose('ZN49')


def bulbs(v):
    x,y,z,r,alpha = v
    a = np.deg2rad(alpha-np.arange(4)*90)
    return np.c_[x+r*np.cos(a),np.full(4,y),z+r*np.sin(a)]


def fit():
    # Order each cluster clockwise from its eastern, near-side lamp.
    # Test the rotations against both clusters, rather than assigning
    # by apparent size in the two pictures.
    def residual(v,q):
        X = bulbs(v)
        return np.r_[(project(p48,X)-q).ravel(),(project(p49,X)-row).ravel()]

    tests = []
    for group in (far,near):
        for k in range(4):
            tests.append(least_squares(residual,[37.,7.,-46.,1.26,-45],
                args=(np.roll(group,k,axis=0),),bounds=([-4,5,-58,.7,-90],[72,10,-36,1.64,0])))
    chosen = min(tests,key=lambda q:q.cost)
    assert chosen is tests[0]
    v = chosen.x
    assert np.max(np.abs(chosen.fun))<2.7

    def evaluate(b):
        points = bulbs([b[0],v[1],b[1],v[3],v[4]+b[2]])
        return np.r_[(project(p48,points)-near).ravel(),b[2]/13]
    q = least_squares(evaluate,[4,-46,0])
    assert np.max(np.abs(q.fun[:-1]))<.75
    sites = [[q.x[0],q.x[1],v[4]+q.x[2]],[v[0],v[2],v[4]]]
    assert np.allclose(sites,[[4.1047,-46.1227,-45.9586],[37.2403,-46.3659,-44.3491]],atol=.0002)
    print('Bulb centres, above piazza',round(1+v[1],5),'radius',round(v[3],5))
    print('West / east sites',np.round(sites,5).tolist())
    print('Post spacing %.3f m'%hypot(q.x[0]-v[0],q.x[1]-v[2]))
    for label,delta in [('east',chosen.fun),('west',q.fun[:-1])]:
        d = np.linalg.norm(delta.reshape(-1,2),axis=1)
        print(label,'centre errors (px)',d.round(3).tolist(),'RMS %.3f'%np.mean(d*d)**.5)


def bracket_fit():
    ref49 = np.array([[462.9,489.2],[480.4,488.0],[519.2,490.9],[536.3,489.6]])
    ref48 = np.array([[583.6,424.3],[591.1,420.1],[609.5,416.5],[617.8,411.4]])
    def residual(v):
        u,w,h,d=v
        offsets=np.array([w,u,-u,-w])
        delta=[]
        for cam,x,z,ref in [(p49,37.2403,-46.3659,ref49),(p48,4.1047,-46.1227,ref48)]:
            q=np.c_[x+offsets,[h-1]*4,[z+d]*4]
            delta.extend((project(cam,q)-ref).ravel())
        return np.array(delta)
    opt=least_squares(residual,[.405,.789,9.66,0])
    print('Floodlights, inner / outer, height, depth', opt.x.round(4),
          'RMS px',round(np.mean(np.sum(opt.fun.reshape(-1,2)**2, axis=1))**.5, 3))
    assert np.allclose(opt.x, [.415,.7906,9.5637,.0115], atol=.0002)
    assert abs(opt.fun).max() < 2.1
    # High point of each iron arch. The far arches overlap in ZN48.
    def points(cam,x,z,a,h):
        ang=np.radians(a-90*np.arange(4))
        return project(cam,np.c_[x+.661*np.cos(ang),[h-1]*4,z+.661*np.sin(ang)])
    def crest(q):
        h=q[0]
        y=points(p49,37.2403,-46.3659,-44.3491,h)[:,1]
        u=points(p48,4.1047,-46.1227,-45.9586,h)[:,1]
        return np.r_[y-[492.1,491.6,510.2,510.],u[[0,2]]-[426.5,426.8]]
    peak=least_squares(crest,[9.34])
    print('Highest points of iron bends',round(peak.x[0],4), 'vertical errors',peak.fun.round(2))
    assert abs(peak.x[0]-9.3)<.012
    assert abs(peak.fun).max()<1.7


if __name__=='__main__':
    fit()
    bracket_fit()
