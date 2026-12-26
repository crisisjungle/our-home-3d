"""米制家具建模工具。原点为客厅西南角，Z 朝上。纯 Python 也可运行。"""
import math, random
from math import pi, sin, cos, radians, sqrt
items=[]
area="客厅"
zero=(0.,0.,0.)
def room(name):
    global area
    area=name
def item(name,mass=0,kind="fixed"):
    global obj
    obj=dict(name=name,room=area,mass=mass,kind=kind,parts=[],hit=[],auto=[])
    items.append(obj)
    return obj
def grip(kind, **points):
    # Export the actual handle, post or strap relative to the model's centre.
    obj['grip']={'kind':kind, **points}
def hit(pos,size,rot=zero):
    obj["hit"].append((pos,size,rot))
def mesh(verts,faces,c,smooth=True):
    obj['parts'].append((list(verts),list(faces),c,smooth))
def transform(p,rot):
    if not any(rot):return lambda a:(a[0]+p[0],a[1]+p[1],a[2]+p[2])
    ca,cb,cc=map(cos,rot);sa,sb,sc=map(sin,rot)
    def xf(a):
        x,y,z=a
        y,z=ca*y-sa*z,sa*y+ca*z
        x,z=cb*x+sb*z,cb*z-sb*x
        return (x*cc-y*sc+p[0],x*sc+y*cc+p[1],z+p[2])
    return xf
def box(pos,size,c,r=0,rot=zero):
    if not obj['mass'] and obj['kind'] not in ('decor','outside'):
        obj['auto'].append((pos,size,rot))
    f=transform(pos,rot); d=[abs(u)*.5 for u in size]
    r=min(r,min(d)*.992)
    if r<.0006:
        x,y,z=d
        mesh([f((a*x,b*y,h*z)) for h in (-1,1) for b in (-1,1) for a in (-1,1)],
            [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],c,False)
        return
    # 六个面共用圆角采样点，使接缝处法线连续。
    verts=[];faces=[]; ix={}
    L=5 if r>.024 else 3
    coords=[[(-a,-a+r,a-r,a)[i] if L==3 else (-a,-a+r*.42,-a+r,a-r,a-r*.42,a)[i] for i in range(L+1)] for a in d]
    def idx(t):
        key=tuple(t)
        if key not in ix:
            ix[key]=len(verts)
            v=[coords[a][j] for a,j in enumerate(t)]
            b=[max(-a+r,min(a-r,w)) for w,a in zip(v,d)]
            delta=[w-s for w,s in zip(v,b)]
            k=r/sqrt(sum(w*w for w in delta))
            verts.append(f([s+k*w for s,w in zip(b,delta)]))
        return ix[key]
    for a in range(3):
        for side in (0,L):
            ids=[]
            for u in range(L+1):
                row=[]
                for v in range(L+1):
                    t=[0,0,0];t[a]=side;t[(a+1)%3]=u;t[(a+2)%3]=v
                    row.append(idx(t))
                ids.append(row)
            for j in range(L):
                for i in range(L):
                    q=(ids[i][j],ids[i+1][j],ids[i+1][j+1],ids[i][j+1])
                    faces.append(q if side else q[::-1])
    mesh(verts,faces,c)
def loft(rings,c,closed=False):
    n=len(rings[0]);f=[]
    for i in range(len(rings)-int(not closed)):
        a=i*n;b=(i+1)%len(rings)*n
        for j in range(n):
            k=(j+1)%n;f.append((a+j,a+k,b+k,b+j))
    mesh([p for row in rings for p in row],f,c)
def ball(pos,size,c,rot=zero,n=16):
    if isinstance(size,(int,float)):size=(size,)*3
    x,y,z=[v*.5 for v in size];f=transform(pos,rot)
    m=max(5,n//2)
    rings=[]
    for k in range(1,m):
        a=pi*(k/m-.5)
        rings.append([f((x*cos(a)*cos(2*pi*i/n),y*cos(a)*sin(2*pi*i/n),z*sin(a))) for i in range(n)])
    loft(rings,c)
    v,t,_,_=obj['parts'][-1];b=len(v);v.extend([f((0,0,-z)),f((0,0,z))])
    for i in range(n):
        j=(i+1)%n;t.extend([(b,j,i),(b+1,b-n+i,b-n+j)])
def cyl(pos,r,h,c,rot=zero,rt=None,n=24):
    if rt is None:rt=r
    f=transform(pos,rot)
    rings=[[f((max(.00001,a)*cos(2*pi*i/n),max(.00001,a)*sin(2*pi*i/n),z)) for i in range(n)] for z,a in ((-h*.5,r),(h*.5,rt))]
    loft(rings,c)
    v,t,_,_=obj['parts'][-1]
    for end,row in enumerate(rings):
        p=len(v);v.extend(row)
        for i in range(1,n-1):
            q=(p,p+i,p+i+1);t.append(q if end else q[::-1])
def rod(a,b,r,c,n=10):
    delta=[y-x for x,y in zip(a,b)];h=math.hypot(*delta)
    if h<1e-7:return
    cyl([(x+y)*.5 for x,y in zip(a,b)],r,h,c,(0,math.acos(max(-1,min(1,delta[2]/h))),math.atan2(delta[1],delta[0])),n=n)
def norm(d):
    k=max(1e-10,math.hypot(*d));return tuple(a/k for a in d)
def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def tube(points,r,c,n=8):
    points=list(points);rings=[];u=None
    for i,p in enumerate(points):
        direction=norm([b-a for a,b in zip(points[max(0,i-1)],points[min(len(points)-1,i+1)])])
        if u is None:u=(1,0,0) if abs(direction[0])<.9 else (0,1,0)
        v=norm(cross(direction,u));u=cross(v,direction)
        rings.append([tuple(p[j]+r*(cos(2*pi*k/n)*u[j]+sin(2*pi*k/n)*v[j]) for j in range(3)) for k in range(n)])
    if len(rings)>1:loft(rings,c)
def ring(pos,r,wire,c,rot=zero,n=28):
    f=transform(pos,rot)
    loft([[f(((r+wire*cos(i*pi/4))*cos(2*pi*j/n),(r+wire*cos(i*pi/4))*sin(2*pi*j/n),wire*sin(i*pi/4))) for i in range(8)] for j in reversed(range(n))],c,True)
def floor(name,xmin,xmax,ymin,ymax):
    item(name,0,"floor")
    cx=(xmin+xmax)/2;cy=(ymin+ymax)/2
    hit((cx,cy,-.068),(xmax-xmin,ymax-ymin,.136))
    box((cx,cy,-.077),(xmax-xmin,ymax-ymin,.12),'#7e5842')
    rng=random.Random(512)
    width=(xmax-xmin)/round((xmax-xmin)/.159)
    for i in range(round((xmax-xmin)/width)):
        a=ymin
        while a<ymax-.0005:
            b=min(ymax,a+(rng.uniform(.35,1.28) if a==ymin else 1.22))
            color=rng.choice(['#d9aa81','#dfb088','#c79772','#d3a27a','#d6a67d','#e0b389','#cf9d73','#cb9970'])
            box((xmin+(i+.5)*width,(a+b)*.5,-.009),(width-.0007,b-a-.0005,.018),color+':wood')
            a=b

def panel(name,owner,hinge=None,angle=0,slide=None,interlock=None,kind='fixed'):
    """独立柜门。铰点和开合方向与柜体一起导出，网页不再重复测量。"""
    data=item(name,kind=kind)
    data['joint']=dict(owner=owner,hinge=hinge,angle=angle,slide=slide,interlock=interlock)

def book(name,x,y,z,w,h,depth,color):
    item(name,.32)
    block='#faf0d8'
    box((x,y,z+h/2),(depth-.008,w-.004,h-.008),block,.002)
    for s in [-1,1]:
        box((x,y+s*(w/2-.001),z+h/2),(depth,.002,h),color,.001)
    box((x-depth/2,y,z+h/2),(.009,w,h),color,.004)
    for t in [.11,.8,.85]:
        box((x-depth/2-.005,y,z+t*h),(.001,w*.84,.003),'#e5c18a:metal')
    box((x-depth/2-.005,y,z+h*.54),(.001,w*.38,h*.28),block)
