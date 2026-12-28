"""Place the people visible on Mostecká on 17 August 2019 (V0).
Reference: Jakub Hałun 5570, CC BY-SA 4.0. No face or body crops.
Reads and poses use the measured street in the IPR scene; clothing and
orientation are approximate. Paths between observations are simulated.
See street.cjs for the terrain strip, angles.py for the shared plate.
"""
import argparse
import json
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from scipy.optimize import minimize
from scipy.spatial.distance import cdist
from angles import fit19,view_rays,CENTRE19
from registration import project

K=.304
N=np.hypot(1,K)
BASIS=np.array([[1,K],[-K,1]])/N
ORIGIN=np.array([-520,15])
CENTRE=24.917
WEST=-499.
EAST=-398.5
LEG=EAST-WEST
TURN=np.pi*.773
HALF=LEG+TURN
SIZE=HALF*2
INITIAL=6.73
RATE=1.165

def point3(p,heights):
    xz=p@BASIS
    h=map_coordinates(heights,((p-ORIGIN)*10).T,order=1,mode='nearest')
    return np.c_[xz[:,0],h,xz[:,1]]

def back_project(uv,q,heights):
    ray=view_rays(q,uv)
    h=7.8
    for _ in range(9):
        xyz=q[:3]+ray*((h-q[1])/ray[:,1])[:,None]
        st=xyz[:,[0,2]]@BASIS.T
        h=point3(st,heights)[:,1]
    return st

def street(root,parking):
    source=np.fromfile(root/'survey19.bin',dtype='<f4').reshape(1251,201,2)
    u,v=np.mgrid[:1251,:201]*.1
    x=(u+ORIGIN[0]-K*(v+ORIGIN[1]))/N
    z=(K*(u+ORIGIN[0])+v+ORIGIN[1])/N
    mask=source[:,:,1]<.5
    cars=json.loads(parking.read_text())
    for o in cars:
        cx,cz,r,l,w=o['pose'][:5]
        s,c=np.sin(r),np.cos(r)
        a=(x-cx)*c+(z-cz)*s
        b=(z-cz)*c-(x-cx)*s
        mirrors=(a>l*.066-.187)&(a<l*.234+.192)
        mask|=(abs(a)<l/2+.056)&(abs(b)<w/2+.056+.164*mirrors)
    space=distance_transform_edt(~mask)*.1
    return source[:,:,0],space

def baseline(dist,radius):
    # One common period for the four lanes, including the two turns.
    p=dist%HALF
    forward=dist%SIZE<HALF
    theta=np.maximum(p-LEG,0)*np.pi/TURN
    u=np.minimum(p,LEG)+np.sin(theta)*radius
    # Ease the along-street speed into each arc. Match its derivative
    # to r/.773 at both tangent points, keeping every endpoint fixed.
    def join(a):return a*np.clip(1-a/1.67,0,1)**2*(radius/.773-1)
    u+=join(np.minimum(p,LEG))-join(np.maximum(0,LEG-p))
    return np.stack((np.where(forward,WEST+u,EAST-u),
                     CENTRE+np.where(forward,1,-1)*radius*np.cos(theta)),axis=-1)

# Equal angular speed for concentric turns preserves the spacing
# of companions at the ends of the street. The stride distance in the
# viewer accounts for the different lengths of the four curves.
def fitted(p0,read):
    outer={0,3,4,9,10,11,13,17,18,19,22,26,27,28,31}
    radius=np.array([.987 if i in outer else .355 for i in range(len(read))])
    base=np.where(read[:,2]>0,p0[:,0]-WEST,HALF+EAST-p0[:,0])
    for r,s in [(.987,.746),(.355,1.938)]:
        order=np.flatnonzero(radius==r)
        order=order[np.argsort(base[order])]
        for _ in range(16):
            diff=(s-np.diff(base[order])).clip(0)*.5
            base[order[1:]]+=diff
            base[order[:-1]]-=diff
    return base,radius,p0-baseline(base,radius)

def field(a,b):
    # Bilinear clearance in the registered 10 cm grid and its gradient.
    index=(b-ORIGIN)*10
    i,j=np.floor(index).astype('i').T
    x,y=index.T-[i,j]
    aa,bb,cc,dd=a[i,j],a[i+1,j],a[i,j+1],a[i+1,j+1]
    u,v=aa+x*(bb-aa),cc+x*(dd-cc)
    return u+(v-u)*y,np.column_stack(((1-y)*(bb-aa)+y*(dd-cc),v-u))*10

def positioned(p0,still,safety):
    p=np.vstack((p0,still))
    # A few feet are hidden behind others or behind the body of a car.
    nearest=cKDTree(np.argwhere(safety>=.46)*.1+ORIGIN)
    shift=p.copy()
    limit=len(p0)
    for i,(x,y) in enumerate(p):
        d=abs(y-CENTRE)
        if i>=limit and d<1.682:
            shift[i,1]=CENTRE+np.sign(y-CENTRE)*1.682
    x=shift.copy()
    d,k=nearest.query(x)
    x[d>.07]=nearest.data[k[d>.07]]
    a,b=np.where(np.triu(cdist(p,p)<3.2,1))
    signs=np.sign(shift[limit:,1]-CENTRE)
    def objective(z):
        goal=z.reshape(-1,2)
        v=goal[a]-goal[b]
        d=np.linalg.norm(v,axis=1).clip(1e-8)
        k=(d-.617).clip(max=0)
        loss=np.sum((goal-p)**2)
        cost=goal-p
        force=v*(k/d)[:,None]
        cm,gr=field(safety,goal)
        gap=(cm-.409).clip(max=0)
        g=gap[:,None]*gr
        lane=((goal[limit:,1]-CENTRE)*signs-1.65).clip(max=0)
        g[limit:,1]+=lane*signs
        np.add.at(g,a,force)
        np.add.at(g,b,-force)
        return .5*(loss+200*(k@k+gap@gap+lane@lane)),(cost+200*g).ravel()
    result=minimize(objective,x.ravel(),jac=True,method='L-BFGS-B',options=dict(ftol=1e-12,maxiter=400))
    a=result.x.reshape(-1,2)
    return a[:limit],a[limit:]
# Reported at the visitor's feet in Jakub Hałun, 5570. The direction
# is an estimate from the silhouette. +1 heads toward the bridge.
# x image, y image, towards/away, clothing guide.
WALK=[
 (688,2853,1,0x17161f),(732,2846,1,0x2e5683),
 (902,2813,-1,0x1b1412),(941,2827,-1,0xc3c2d3),
 (842,2735,1,0x666d88),(865,2731,1,0x202a42),
 (807,2675,-1,0x1f777b),(1027,2729,1,0x008bb3),
 (943,2620,-1,0x201a22),(961,2604,-1,0xf1ecf0),
 (932,2524,1,0xeee6f1),(995,2509,-1,0x286193),
 (1015,2530,1,0x617387),(860,2402,1,0x57779b),(883,2398,1,0xdfcca9),
 (899,2320,-1,0x3c2d28),(931,2340,-1,0x202339),
 (947,2331,-1,0x976138),(990,2326,-1,0x45233d),
 (986,2163,1,0x361e2b),(993,2142,-1,0x50577f),
 (1006,2165,1,0x1e1523),(1018,2156,1,0xa54151),
 (1035,2153,1,0x29242f),
 (1005,2107,1,0x1a171b),(1028,2072,-1,0xa1182c),
 (1044,2070,-1,0xe0e0f2),(1068,2055,-1,0xeeebed),
 (1053,2012,-1,0xe2c2db),(1024,1997,-1,0x191821),
 (1006,1983,-1,0xe2cddd),(1039,1926,1,0x27233b),
 (1049,1927,1,0xb8cbd4)]
# Left / south and right / north walks. Each record is a single visible
# figure, no face data. Yaws are degrees from +Z, clothing from the print.
SOUTH=[
 (587,2807,-103,0x303338),(545,2772,18,0x21232b),(496,2682,97,0xf1efec),
 (517,2673,-84,0x211d22),(531,2649,163,0x1a1836),
 (571,2704,-56,0x596e8d),(558,2661,-34,0xf4edf8),(594,2660,-50,0xb6bdc9),
 (600,2606,-64,0x699176),(604,2575,99,0xa5a1a2),(616,2542,109,0xd0d1cc),
 (589,2541,-5,0x36303e),(558,2576,101,0x201b29),
 (640,2635,80,0xc8c5c6),(669,2622,-96,0xc0252a),(686,2613,-159,0x353335),
 (620,2523,132,0x1b191b),(640,2522,79,0xe0dbd2),(667,2538,67,0xc6262a),
 (679,2370,42,0x5e656d),(725,2380,151,0x3d3f4a),(752,2373,56,0x60566a),
 (716,2323,15,0x525c7d),(745,2320,101,0xe9e9ec),
 (775,2327,-144,0x18181c),(784,2261,-79,0x252635),(773,2197,99,0xb51a1c),
 (781,2168,-52,0xccb352),(794,2144,79,0x211e27),(805,2140,74,0x191625),
 (822,2124,-131,0x342232),(808,2086,62,0xc5414c),(824,2089,83,0x363037),
 (850,2085,68,0x303339),(866,2057,103,0x957650),
 (885,2066,105,0x363341),(907,2057,-115,0x70799b),(855,2045,-72,0x212331),
 (839,2019,25,0x5f233b),(874,2006,128,0x3e3145),(883,1990,140,0x677c87),
 (905,1998,-97,0xacb4c6),(912,1962,162,0xd4dfe5),(961,1947,-113,0xa6a9ae),
 (884,2240,156,0x98262e),(836,2241,63,0x181d20),(896,2310,75,0x85242b)]
NORTH=[
 (1012,2849,-129,0x231c1e),(1048,2880,84,0x263e60),
 (1084,2831,164,0xf4cd21),(1078,2810,115,0x1f292e),
 (1118,2845,46,0xf9f5f1),(1088,2868,135,0x313736),
 (1095,2785,-86,0xe8b7c5),(1123,2781,111,0xb6272f),
 (1042,2811,94,0x624d5a),(1068,2588,87,0x201a26),
 (1097,2595,89,0xc3c8d6),(1109,2576,-71,0x1f2425),
 (1054,2528,-113,0x171417),(1079,2524,-59,0x667281),
 (1045,2484,-97,0x5c6469),(1080,2454,97,0xb7bdbe),
 (1097,2453,54,0xe8e8e8),(1113,2450,89,0x757886),
 (1100,2394,62,0x212143),(1119,2392,67,0xffffea),
 (1123,2348,87,0xa7a3a7),(1147,2315,111,0x222328),
 (1117,2312,93,0xf1d9b9),(1101,2307,56,0x232832),(1092,2262,77,0x643555),
 (1099,2253,75,0xc23529),(1117,2248,95,0x354272),
 (1112,2215,83,0x539ec7),(1125,2203,-110,0x777d79),
 (1148,2183,70,0x352a30),(1154,2173,127,0xf2e9f2),
 (1122,2154,-138,0x202131),(1138,2155,86,0x706266),
 (1147,2149,136,0xb6906a),(1157,2139,-101,0x66636a),
 (1118,2112,123,0xf2dadd),(1141,2110,98,0xa27e78),
 (1157,2098,121,0xeadfdb),(1085,2087,78,0x19422e),
 (1102,2094,96,0x7a3332),(1136,2064,29,0x6a344e),
 (1151,2057,83,0xeeefed),(1155,2043,135,0x657693),
 (1126,2013,-120,0x00a9d1),(1154,1992,77,0x25724e),
 (1140,1970,95,0x505960),(1135,1937,161,0x645f56)]
# A displacement spline per trajectory. A single group of knots spans
# the measured instant and the approaches. End knots and tangents are
# zero; the rest of the 206 m circuit follows the measured street axis.
STEP=.625
RANGE=24
KNOTS=np.arange(-RANGE,RANGE+1)*STEP

def blend(s):
    # Cardinal cubic with central differences, shared with the viewer.
    u=np.clip(np.atleast_1d(s)/STEP+RANGE,1.,2*RANGE-1.)
    k=np.floor(u).astype('i')
    t=u-k
    c=np.array([-.5*t*(1-t)**2,1+t*t*(1.5*t-2.5),.5*t*(1+t*(4-3*t)),.5*(t-1)*t*t])
    m=np.zeros((len(k),len(KNOTS)))
    for i in range(4):m[np.arange(len(k)),np.minimum(2*RANGE,k+i-1)]+=c[i]
    return m

def interp(m,v):
    return (m@v.reshape(len(v),-1)).reshape(len(m),-1,2)

def generate(p0,still,safety):
    target,queue=positioned(p0,still,safety)
    base,radius,delta=fitted(target,np.array(WALK))
    sample=np.arange(-RANGE*8,RANGE*8+1)*STEP/8
    m=blend(sample)
    city=baseline(sample[:,None]+base,radius)
    phase=base%HALF
    # Recover the normal lane before turning, even for the walkers
    # near the two ends, where the print gives only one instant.
    width=np.where(KNOTS[:,None]<0,np.minimum(phase-1,13),np.minimum(LEG-1-phase,13))
    taper=np.clip(1-np.abs(KNOTS[:,None])/width,0,1)
    guide=(taper**2*(3-2*taper))[:,:,None]*delta
    fit=np.ones_like(guide)
    fit[RANGE]=3650
    body=np.arange(2,len(KNOTS)-2)
    natural=interp(m,guide)+city
    # One-time broad phase. Include all close crossings and nearby
    # observers even when they do not touch on the original paths.
    a,b=np.triu_indices(len(target),1)
    i,pair=np.where(np.sum((natural[:,a]-natural[:,b])**2,axis=2)<3.65**2)
    j,k=a[pair],b[pair]
    t,w,v=np.where(np.sum((natural[:,:,None]-queue)**2,axis=3)<2.61**2)
    # Only a tiny fraction of these pairs contribute a force at a step.
    def objective(x,weight):
        knots=guide.copy()
        knots[body]=x.reshape(len(body),-1,2)
        goal=city+interp(m,knots)
        gap,normal=field(safety,goal.reshape(-1,2))
        wall=(gap-.37).clip(max=0)
        grad=(normal*wall[:,None]).reshape(goal.shape)
        penalty=wall@wall
        for index,a,b,dynamic in ((i,j,k,True),(t,w,v,False)):
            diff=goal[index,a]-(goal[index,b] if dynamic else queue[b])
            near=np.sum(diff**2,axis=1)<.624**2
            if not near.any():continue
            d=diff[near]
            distance=np.linalg.norm(d,axis=1).clip(1e-8)
            pen=distance-.624
            penalty+=pen@pen
            pull=(pen/distance)[:,None]*d
            np.add.at(grad,(index[near],a[near]),pull)
            if dynamic:np.add.at(grad,(index[near],b[near]),-pull)
        # Smooth changes relative to uninterrupted walking. No explicit
        # velocities are baked into the photo or given to other dates.
        diff=knots-guide
        first=np.diff(knots,axis=0)
        second=np.diff(first,axis=0)
        loss=np.sum(diff**2*fit)+4.7*np.sum(first**2)+25*np.sum(second**2)
        gd=diff*fit
        gd[1:]+=4.7*first
        gd[:-1]-=4.7*first
        gd[2:]+=25*second
        gd[1:-1]-=50*second
        gd[:-2]+=25*second
        out=gd+weight*interp(m.T,grad)
        return .5*(loss+weight*penalty),out[body].ravel()
    x=guide[body].ravel()
    for weight,steps in [(11,180),(185,240),(3200,300)]:
        res=minimize(objective,x,args=(weight,),jac=True,method='L-BFGS-B',
                     options=dict(ftol=1e-10,maxiter=steps,maxcor=18))
        print('weight',weight,res.message,res.nit,round(res.fun,3),flush=True)
        x=res.x
    guide[body]=x.reshape(len(body),-1,2)
    return base,radius,guide,queue

def sample_at(dist,base,radius,knots):
    f=(dist+SIZE/2)%SIZE-SIZE/2
    return baseline(dist[:,None]+base,radius)+interp(blend(f),knots)

def measure(base,radius,knots,queue,heights,safety):
    s=np.linspace(0,SIZE,10569)
    trails=sample_at(s,base,radius,knots)
    speed=np.linalg.norm(np.diff(trails,axis=0),axis=2)*RATE/(s[1]-s[0])
    read=np.array(WALK+SOUTH+NORTH)[:,:2]
    p=point3(np.vstack((trails[0],queue)),heights)
    q,_=fit19()
    err=np.linalg.norm(project(q,p,CENTRE19)-read,axis=1)
    print('foot RMS raw',round(np.mean(err**2)**.5,3),'peak',round(err.max(),3),'at',np.argmax(err),'median',round(float(np.median(err)),3))
    print('speed',speed.min().round(3),speed.max().round(3),'percentiles',np.percentile(speed,[1,10,90,99]).round(3))
    gap,_=field(safety,trails.reshape(-1,2))
    near=cKDTree(queue).query(trails.reshape(-1,2))[0]
    absolute=np.min(cKDTree(queue).query(queue,k=2)[0][:,1])
    print('stationary gap',field(safety,queue)[0].min(),'moving gap',gap.min(),'standing pairs',absolute,'bystander',near.min())
    mins=np.full((len(radius),len(radius)),100.)
    when=mins.copy()
    for i in range(0,len(s),250):
        a=trails[i:i+250]
        d=np.linalg.norm(a[:,:,None]-a[:,None],axis=-1)
        when=np.where(d.min(0)<mins,s[i+d.argmin(0)],when)
        mins=np.minimum(mins,d.min(0))
    print('between walkers',np.min(mins+np.eye(len(radius))*10))
    for i,j in zip(*np.where(np.triu(mins<.561,1))):
        print('conflict',int(i),int(j),'at',round(when[i,j],2),round(mins[i,j],3))
    return err,mins,speed

def emit(path,base,radius,knots,queue):
    # Integrate the excess travelled over the standard arc on each
    # personalised curve. This makes the foot phase continuous across
    # the two turns and at the loop splice, regardless of render rate.
    u=np.linspace(KNOTS[0],KNOTS[-1],16*(len(KNOTS)-1)+1)
    a=sample_at(u,base,radius,knots)
    b=baseline(u[:,None]+base,radius)
    def accumulate(t):
        d=np.linalg.norm(np.diff(t,axis=0),axis=2)
        return np.vstack((np.zeros_like(d[0]),np.cumsum(d,axis=0)[16-1::16]))
    v=accumulate(a)-accumulate(b)
    # Millimetres. All other inputs retain the IPR frame in metres.
    offsets=np.rint(1000*np.dstack((knots,v))).astype(int)
    walk=[]
    for i,(x,y,orientation,tint) in enumerate(WALK):
        walk.append([x,y,tint,round(float(base[i]),5),float(radius[i]),offsets[:,i,:].ravel().tolist()])
    stops=[]
    for (ix,iy,h,tint),(x,z) in zip(SOUTH+NORTH,queue@BASIS):
        stops.append([ix,iy,tint,round(x,4),round(z,4),h])
    data=dict(slope=K,centre=CENTRE,west=WEST,east=EAST,bend=round(TURN/np.pi,6),
              step=STEP,range=RANGE,time=INITIAL,speed=RATE,walking=walk,standing=stops)
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    records=Path(__file__).resolve().parents[4]/'web/europe/prague/roofline/park19.json'
    q,_=fit19()
    heights,safety=street(args.root,records)
    def locate(group):return back_project(np.array(group)[:,:2],q,heights)
    base,radius,knots,queue=generate(locate(WALK),locate(SOUTH+NORTH),safety)
    measure(base,radius,knots,queue,heights,safety)
    emit(args.output,base,radius,knots,queue)
