"""Cihelná. Split roof at the two changes of level visible in IPR Praha.

The 2009 footprint remains the outside edge. The older triangles ran from
the upper eaves to the lower ones. On the 2023 surface this is a series
of vertical returns and two smaller hips, also seen in the orthophoto.
Grid coordinates refer to a 34 mm resampling of iprBank.png along W7.
The grid spacing is not the accuracy of a measured point.
"""
from pathlib import Path
import json,sys
import numpy as np
from scipy.linalg import solve
from plates import AXES, axis, RES
from heights import surface
from court_heights import trim,fit

def outline(origin,e0,e1,table):
    # Difference of adjacent DSM transects along the high perimeter.
    # The change in height occurs beyond the shadow of the tile edge.
    q=np.array([[79,199],[309,204],[316,54],[551,58],[559,214],[716,221],
                [708,428],[78,409]])
    lines=[]
    for a,b in zip(q,np.roll(q,-1,axis=0)):
        e,n,L=axis(a,b)
        u=np.arange(2.,L-1.,1.5)
        v=np.arange(-25.,12.,.3)
        pos=a+e*u[:,None,None]+n*v[None,:,None]
        world=origin+RES*(e0*pos[:,:,0:1]+e1*pos[:,:,1:2])
        y=surface(world[:,:,0],world[:,:,1],table)
        index=np.argmax(y[:,6:]-y[:,:-6],axis=1)
        low=y[np.arange(len(u)),index]
        high=y[np.arange(len(u)),index+6]
        select=(high>19.35)&(low<19.7)&((high-low)>.214)
        d=v[index+3][select]
        x=u[select]
        slope,base=np.polyfit(x,d,1)
        for _ in range(4):
            mask=abs(d-x*slope-base)<4.
            assert mask.sum()>41
            slope,base=np.polyfit(x[mask],d[mask],1)
        print('eave',int(mask.sum()),'of',len(u),'offsets (m)',np.round([base*RES,(base+slope*L)*RES],3))
        lines.append((a+n*base,b+n*(base+L*slope)))
    corners=[]
    for i,(a,b) in enumerate(lines):
        l,r=lines[i-1]
        k=np.linalg.solve(np.stack([b-a,l-r]).T,l-a)
        corners.append(a+k[0]*(b-a))
    return corners

def build(table,n=19):
    e0,e1,w=axis(*AXES['W7'])
    origin=np.array(AXES['W7'][0])+23*e0+13*e1
    point=[]
    tiles=[]
    ends=[]
    ridge=[]
    seam=[]
    anchors={}
    def new(p,h):
        point.append([p[0],h,p[1]])
        return len(point)-1
    def tie(x,h,z):
        t=new([x,z],h)
        anchors[t]=[x,z]
        return t
    def r(u,d,h):
        return new(origin+(e0*u+e1*d)*RES,h)
    def low(j,h):
        return new(np.array(point[j])[::2],h)
    def ridge_on(a,b,axis_0,x,y):
        p,q=[np.array(point[v])[::2] for v in (a,b)]
        t=(x*RES-(p-origin)@axis_0)/((q-p)@axis_0)
        assert 0<t<1.
        i=new(p+t*(q-p),y)
        seam.append((a,i,b,t))
        return i
    def facet(*args):
        for a,c in zip(args[1:],args[2:]):
            L=[args[0],a,c]
            pts=np.array([point[j]for j in L])
            ny=np.cross(pts[1]-pts[0],pts[2]-pts[0])[1]
            assert abs(ny)>.0001,(L,pts)
            tiles.append(L if ny>0 else L[::-1])
    # Upper T with two diagonal valleys. The central valley, hips and
    # the end of the short transverse ridge are picked on the two dates.
    q=outline(origin,e0,e1,table)
    A,B,C,D,E,F,G,H=[r(*pos,h)for pos,h in zip(q,[20.48,20.58,20.03,20.03,20.39,20.48,20.48,20.50])]
    M=r(177,306,23.19);N=r(428,316,22.97);O=r(615,323,23.23);L=r(437,174,23.10)
    facet(A,B,N,M);facet(B,C,L,N);facet(C,D,L);facet(D,E,N,L)
    facet(E,F,O,N);facet(F,G,O);facet(H,M,N);facet(H,N,G);facet(N,O,G);facet(H,A,M)
    ridge.extend([[A,M],[H,M],[M,N],[N,O],[O,F],[O,G],[C,L],[D,L],[L,N]])
    # Front left hips, then the short return towards the service court.
    p0=tie(-119.85,17.4,-198.25);p1=tie(-121.6,17.4,-194.45)
    p2=tie(-120.7,17.4,-194.1)
    s=ridge_on(B,C,e1,108,20.212)
    p3=low(s,17.4);p4=low(B,18.95)
    t=ridge_on(A,B,e0,231,20.54)
    p5=low(t,19.1);p6=low(A,18.84);p7=low(H,18.42)
    p8=tie(-129.3,17.42,-201.1);p9=tie(-128.2,18.43,-201.2)
    p10=tie(-127.75,17.09,-201.7)
    tip=r(245,185,19.58)
    facet(tip,p2,p3,p4,p5,p1,p2)
    facet(p0,p1,p5,p6)
    facet(p6,p7,p8,p9,p10,p0)
    ridge.extend([[p0,p6],[p1,p5],[p2,tip],[p3,tip],[tip,p5]])
    # Rear. Both hips die into the vertical wall of the top floor.
    rear=[H]+[ridge_on(H,G,e0,u,20.46) for u in (275,390,500,618)]+[G]
    h,i,j,k,m,l=[p7]+[low(q,v)for q,v in zip(rear[1:],[18.393,19.98,17.673,19.82,18.54])]
    z0=tie(-131.1,16.72,-200.95);z1=tie(-133.45,16.72,-194.9)
    z2=tie(-135.,16.72,-195.45);z3=r(500,523,17.553)
    z4=tie(-141.2,16.72,-180.75)
    facet(p8,p7,z0);facet(z0,p7,i,z1);facet(i,j,z2,z1);facet(z2,j,z3)
    facet(z3,j,k);facet(z3,k,m);facet(z3,m,z4);facet(z4,m,l)
    ridge.extend([[z2,j],[j,z3],[m,z3],[m,z4]])
    # Right hand return behind the curved wall.
    ds=ridge_on(D,E,e1,122,19.977);u0=low(ds,17.38)
    u1=tie(-126.1,16.72,-181.4);u2=tie(-128.4,16.72,-175.5)
    u3=low(F,18.47);u4=low(E,18.82)
    dot=r(648,213,19.633)
    facet(dot,u4,u0,u1,u2,u3,u4)
    facet(u2,z4,l,u3)
    ridge.extend([[u2,dot],[dot,u4],[u1,dot]])
    # High and low polylines have identical planimetric coordinates.
    rings=[([s,B,t,A,H],[p3,p4,p5,p6,p7]),(rear,[h,i,j,k,m,l]),([G,F,E,ds],[l,u3,u4,u0])]
    for high,lo in rings:
        for a,b,c,d in zip(high,high[1:],lo,lo[1:]):
            ends.append([a,b,d,c])
    vertices=np.array(point)
    index=np.array(tiles)
    keys={','.join(str(int(round(t*100)))for t in xz):id for id,xz in anchors.items()}
    data=register(vertices,index,table,seam,n)
    data.update(faces=index.tolist(),ends=ends,ridge=ridge,junctions=keys,
        centre=[C,s,p3],returnEdge=[D,ds,u0,u1],gutter=[A,B,s,C,D,ds,E,F,G,H])
    assert all(data['point'][a][1]>data['point'][d][1] and
               data['point'][b][1]>data['point'][c][1] for a,b,c,d in ends)
    return data

def design(p,ids):
    rows,terrain,check,uv=[],[],[],[]
    for i,t in zip(ids,p[ids]):
        xy=t[:,::2]
        a,b=np.mgrid[xy[:,0].min():xy[:,0].max():.086,xy[:,1].min():xy[:,1].max():.086]
        w=np.c_[a.ravel(),b.ravel(),np.ones(a.size)]@np.linalg.inv(np.c_[xy,np.ones(3)])
        w=w[w.min(1)>.001]
        xyz=w@t
        uv.append(w)
        C=np.zeros((len(w),len(p)))
        C[:,i]=w
        rows.append(C)
        terrain.append(xyz[:,::2])
        check.extend((np.floor(xyz[:,0]/.79)+3*np.floor(xyz[:,2]/.79))%5==0)
    return np.vstack(rows),np.vstack(terrain),np.array(check),uv

def register(p,ids,table,seam,n):
    C,q,test,uv=design(p,ids)
    values=np.concatenate([surface(a[:,0],a[:,1],table)for a in np.array_split(q,3)])
    still=p[:,1]
    # Leave the added edge samples on the line between the end vertices.
    L=np.eye(len(p))
    for i,j,k,t in seam:
        L[j]=0.
        L[j,[i,k]]=[1-t,t]
    A=C@L
    h=still.copy()
    for _ in range(19):
        weights=np.minimum(.069/np.maximum(.001,np.abs(A@h-values)),1.)
        weights[test]=0.
        W=A.T*weights
        h=solve(W@A+1.51*np.eye(len(p)),W@values+1.51*still,assume_a='pos')
    p[:,1]=np.round(L@h,4)
    offset,r=trim(p[ids],uv,values-C@p[:,1],test,n=n)
    for k,mask in [('train',~test),('held',test)]:
        err=np.abs((C@p[:,1]+offset-values)[mask])
        print('77227',k,len(err),'p50,p90,p95',np.percentile(err,[50,90,95]).round(4),
              'within 20 cm',np.mean(err<.2).round(4))
    return dict(point=p.round(6).tolist(),**r)

if __name__=='__main__':
    table=np.load('heightBank.npz')['y'].astype('f4')*.001
    data={'77227':build(table),'77454':fit('77454',table)}
    Path(sys.argv[1]).write_text(json.dumps(data,separators=(',',':'))+'\n')
