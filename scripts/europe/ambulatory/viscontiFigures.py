"""Visconti window reveals. Two negatives for height, lateral position
and overhang of each shelf. The reverse of a figure remains estimated.
"""
from viscontiMatch import *
# crops x0,y0,width,height,vertical pixels of the inspection proof
crops={
    -1:((407,1608,472,2812,913),(159,481,1166,2620,930)),
     1:((2110,938,402,3374,938),(3150,449,1060,2608,930))
}
# Coordinates on the two cropped prints. Bottom to top. Face, hands
# or highest point of headgear, base of folds, shelf, corbel point.
picked={
 -1:[
    ('temple',48,725,131,669),('raised',32,710,113,642),
    ('wrist',47,755,129,735),('knee',44,778,109,768),('foot',34,826,55,822),
    ('slab',31,837,53,839),('finial',27,881,45,902),
    ('temple',73,502,239,394),('crown',72,470,241,365),
    ('held',57,510,213,399),('fold',62,586,202,491),('slab',61,595,194,501),
    ('finial',58,668,160,602),
    ('temple',101,303,311,209),('held',89,313,295,213),
    ('fold',90,368,283,266),('slab',89,375,276,274),('finial',84,453,253,344),
    ('temple',122,99,375,54),('held',118,125,364,62),
    ('fold',113,187,350,117),('slab',112,192,343,122),('finial',106,253,323,178)],
  1:[
    ('crown',59,671,258,622),('temple',59,690,265,650),
    ('held',60,720,294,692),('fold',60,807,334,819),('slab',61,816,336,831),
    ('temple',59,448,159,380),('held',51,474,138,417),('fold',53,549,198,487),
    ('slab',54,558,203,505),('finial',57,635,229,598),
    ('temple',52,246,69,204),('held',54,269,98,219),('fold',57,337,115,278),
    ('slab',58,341,121,285),('finial',58,422,133,361),
    ('temple',49,71,27,65),('held',45,94,45,81),('fold',46,148,53,119),
    ('slab',48,153,54,128),('finial',50,225,66,190)]
}
def interpret(crop,n,f):
    x,y,_,h,p=crop
    return (np.array(n)*h/p+[x,y]+.5)*1280/f-.5
def jambMeasure(p=None,q=None,log=True):
    if p is None:p=cam62()
    if q is None:q=solve(61,False)
    result={}
    for s in [-1,1]:
        ids=[row[0]for row in picked[s]]
        a=np.array([row[1:3]for row in picked[s]])
        b=np.array([row[3:]for row in picked[s]])
        u=interpret(crops[s][0],a,3380)
        v=interpret(crops[s][1],b,4452)
        X=refineDepth(q,p,u,v)
        def cost(m):
            x=m.reshape(-1,3)
            return np.r_[(project(q,x)-u).ravel()*.85,(project(p,x)-v).ravel(),(x[:,0]-s*5.076)/.049,(x[:,2]+.189)/.092]
        Z=least_squares(cost,X[:,:3].ravel(),loss='soft_l1',f_scale=4.).x.reshape(-1,3)
        err=np.linalg.norm(project(q,Z)-u,axis=1)
        res=np.linalg.norm(project(p,Z)-v,axis=1)
        if log:
            print('side',s,'  x/y/d on plane   error at 1280')
            for i,n in enumerate(ids):
                print(n,*np.round(Z[i],3),*np.round([err[i],res[i]],1))
        result[s]=Z
    return result
from functools import lru_cache
shelves={-1:[6.93,10.512,14.287,17.715,21.23,24.915],1:[6.954,10.532,14.106,17.642,21.23,24.915]}
@lru_cache(None)
def pointOfView(i):
    p=cam62() if i==62 else companion(False) if i==63 else resect64() if i==64 else solve(i,False)
    return (p,image(i))
# Work in a small, rotated survey plane: A parallel to the chord of the
# splayed reveal, H above each shelf, D towards the nave from its axis.
tilt=np.radians(26.)
def alcove(s,A,H,D,lvl):
    c=np.cos(tilt)
    t=-s*np.sin(tilt)
    U=s*5.088+c*A+t*D
    Y=H+shelves[s][lvl]
    a=width/2
    h=7.12
    radius=.5*(a+h*h/a)
    root=bottom+23.70-h
    angle=np.maximum(0,Y-root)/(radius+5.088-a)
    return s*((s*U+radius-a)*np.cos(angle)+a-radius),np.minimum(root,Y)+(s*U+radius-a)*np.sin(angle),-.126-t*A+c*D
def inspect(i,s,lvl,D=.099,step=216,high=2.24,low=-.092):
    p,src=pointOfView(i)
    A,H=np.meshgrid(np.arange(-step/2,step/2)/step,np.arange(round(step*high),round(step*low),-1)/step)
    U,Y,Z=alcove(s,A,H,D,lvl)
    a=take(p,src,U,Y,Z)
    f=np.sqrt(np.clip(a.astype('f')*302.,0,65025)).astype('u1')
    return f
def panels(step=216,grid=True):
    for s,l in [(-1,'N'),(1,'S')]:
        for i in [61,62,63]:
            f=np.hstack([inspect(i,s,j,step=step)for j in range(4)])
            if grid:
                for j in range(4):
                    f[::2,step*j+step//2]=[14,145,193]
                    for y in np.arange(0,2.21,.1):
                        row=round((2.24-y)*step)
                        f[row,step*j:step*(j+1):5 if round(y*10)%5==0 else 13]=[92,220,255]
            cv.imwrite(str(qa/f'{l}{i}.jpg'),f,[1,99])
def oldToAxial(points):
    u,y,d=points.T
    s,c=np.sin(.739896981),np.cos(.739896981)
    return np.array([-13.6825+(d+1.28)*c+u*s,y,4.96+(d+1.28)*s-u*c]).T
control64=np.array([
 [224,982],[200,974],[259,1050],[250,1078],[244,1140],[246,1157],[255,1254],
 [167,659],[158,627],[151,694],[196,784],[196,799],[205,920],
 [136,412],[126,432],[148,494],[149,506],[158,610],
 [94,168],[96,211],[114,263],[114,273],[123,359]])
def resect64(log=False):
    key=np.array([[177,934],[525,877],[493,313],[225,454]],'f')
    H=H0(key*(1280./738.))
    H,o=precise(H,image(64),3)
    P=np.r_[9.324,1.64,3.456,1.63,.614,.033,1681.,641.,885.,-.008]
    scales=np.r_[3.,.153,3.,.27,.15,.055,92.,17.,17.,.023]
    A=oldToAxial(light(o[:,1:3]))
    fit=np.arange(len(A))%5!=4
    def err(p):return ((project(p[:10],A+p[10:])-o[:,5:7])*o[:,7:]).sum(1)
    X=jambMeasure(log=False)[-1]
    B=interpret((2480,0,748,3540,1321),control64,3228)
    mask=np.arange(len(X))%5!=2
    def j(p):return project(p[:10],X)-B
    P=np.r_[P,0,0,0]
    scales=np.r_[scales,.32,.12,.32]
    def loss(p):return np.r_[err(p)[fit],j(p)[mask].ravel()*.81,4.2*(p-P)/scales]
    p=least_squares(loss,P,loss="soft_l1",f_scale=2.45).x
    if log:
        print('p64',p)
        for m in [fit,~fit]:print(m.sum(),R(err(p)[m]),np.median(abs(err(p)[m])))
        print(project(p[:10],oldToAxial(light(np.array([[0,0],[12,0],[12,10],[0,10]])))+p[10:])*738/1280)
        print("jamb",np.round(j(p)).astype(int).T)
        for m in [mask,~mask]:print(m.sum(),R(j(p)[m]),np.median(abs(j(p)[m])))
    return p[:10]
def traceBend():
    # 61 at 432,3731 .. 670,4215 h484 (unscaled)
    # 62 at 197,2220 .. 710,2979 h543
    # 64 at 2577,2527 .. 3228,3418 h686
    X=np.array([
    [69,72,191,57,250,51], # elbow
    [118,47,235,54,283,26],
    [127,102,236,118,298,70],
    [81,147,192,144,283,110],
    [103,167,216,168,309,130],
    [140,159,243,171,330,129],
    [100,202,192,209,303,161],
    [72,231,160,215,284,173],
    [115,241,194,233,318,168],
    [76,269,168,264,290,201],
    [72,317,158,294,298,231],
    [117,303,183,309,337,245],
    [57,406,82,406,319,306],
    [88,419,114,425,338,316],
    [153,253,233,271,365,194],
    [150,268,226,284,367,205]])
    X[:,4:]=[[328,64],[377,29],[398,78],[369,143],[389,162],[432,128],[400,178],[367,218],[412,213],[378,254],[384,291],[439,305],[415,391],[442,392],[480,240],[483,253]]
    X[10,:]=[75,307,158,294,380,287]
    X[1,:]=[113,48,233,56,374,32]
    obs=[interpret(c,X[:,i*2:i*2+2],j)for i,(c,j) in enumerate([
     ((432,3731,238,484,484),3380),((197,2220,513,759,543),4452),((2577,2527,651,891,686),3228)])]
    cams=[pointOfView(i)[0]for i in (61,62,64)]
    def cost(z):return np.concatenate([(project(p,imagePlane(-1,0,z.reshape(-1,3)))-a).ravel()*w for p,a,w in zip(cams,obs,[.85,1.,.42])])
    V=least_squares(cost,np.zeros(len(X)*3),loss='soft_l1',f_scale=1.8).x.reshape(-1,3)
    return V,cost
    print('pose',np.c_[V*100,np.linalg.norm(cost(V).reshape(3,-1,2),axis=2).T].round(1))
# Approximate the occluded folds by a loft between the silhouettes. No
# role or identity is inferred from the pose. Units in this block are cm.
class Model:
    def __init__(self,step=.82):
        self.X=[np.arange(a,b,step,dtype='f')for a,b in [(-56,56),(-7,232),(-39,55)]]
        self.F=np.full(tuple(map(len,self.X)),50.,'f')
        self.step=step
    def join(self,box,f,m=1.6,minus=False):
        lo,hi=box
        sl=tuple(slice(np.searchsorted(x,a-3-m),np.searchsorted(x,b+3+m))for x,a,b in zip(self.X,lo,hi))
        g=self.F[sl]
        if not g.size:return
        k=f(*np.ix_(*[x[s]for x,s in zip(self.X,sl)]))
        if minus:
            g[:]=np.maximum(g,-k)
        else:
            g[:]=np.minimum(g,k)-np.maximum(0,m-np.abs(g-k))**2/(4*m)
    def orb(self,x,y,d,rx,ry,rd,m=1.5,minus=False):
        o=np.array([x,y,d]);r=np.array([rx,ry,rd])
        def ell(A,H,D):
            return (( ((A-x)/rx)**2+((H-y)/ry)**2+((D-d)/rd)**2 )**.5-1)*min(rx,ry,rd)
        self.join((o-r,o+r),ell,m,minus)
    def bar(self,*P,m=1.4,minus=False):
        P=np.array(P,'f')
        for a,b in zip(P,P[1:]):
            dr=b-a
            u,v,w=dr[:3]
            def seg(A,H,D):
                x=A-a[0];y=H-a[1];z=D-a[2]
                t=np.clip((x*u+y*v+z*w)/max(.01,u*u+v*v+w*w),0,1)
                return np.sqrt((x-u*t)**2+(y-v*t)**2+(z-w*t)**2)-a[3]-t*dr[3]
            r=max(a[3],b[3])
            self.join((np.minimum(a,b)-r,np.maximum(a,b)+r),seg,m,minus)
    def pleat(self,*P,m=1.5):
        # Only define the crest. Extend the drape inward so the material
        # has a broad, nearly planar return instead of a round bead.
        a=np.array(P,'f')
        for it,(step,add) in enumerate([(2.7,0.),(4.5,2.1),(7.,4.),(10.,5.2)]):
            b=a.copy()
            b[:,3]+=add-.45
            b[:,2]-=step
            self.bar(*b,m=m+1.13+it*.34)
        # Small sharp lip on the side of the fold
        a[:,3]=np.clip(a[:,3]*.46,.86,1.68)
        self.bar(*a,m=.86)
    def garment(self,sections,fold=.9,bends=(11,.018,1.6),seam=1.35):
        # height, lateral centre and radius, front/back centre and radius
        T=np.array(sections,'f').T
        lo,hi=T[0,0],T[0,-1]
        def loft(A,H,D):
            x,w,z,r=(np.interp(H,T[0],a).astype('f') for a in T[1:])
            a=(A-x)/w
            d=(D-z)/r
            q=np.sqrt(a*a+d*d)
            phi=np.arctan2(a,d)
            n,j,l=bends
            phase=n*phi+H*j+l*np.sin(.032*H+1.4*phi)
            flute=.95*np.cos(phase)+.47*np.cos(phase*2-.6)+.16*np.cos(phase*3-.18)+.48*np.sin(4*phi-.068*H)
            fl=(q-1)*np.minimum(w,r)-fold*flute
            return np.maximum(np.maximum(H-hi,lo-H),fl)
        self.join(([min(T[1]-T[2])-fold*2,lo,min(T[3]-T[4])-fold*2],
                   [max(T[1]+T[2])+fold*2,hi,max(T[3]+T[4])+fold*2]),loft,seam)
    def head(self,x,y,d,turn=.025,hat=0,b=0,scale=1.):
        def shift(X,Y,Z):
            return (x+scale*(X+turn*Z),y+scale*Y,d+scale*(Z-turn*X))
        def ell(X,Y,Z,r,h,t,m=1.2,minus=False):
            self.orb(*shift(X,Y,Z),r*scale,h*scale,t*scale,m,minus)
        ell(-turn*2,.1,-1.7,9.5,13,10.9)
        ell(0,-4.7,4.6,7.9,9.3,6.5)
        for s in [-1,1]:
            ell(s*8.7,-1.5,-.8,1.94,3.45,2.31)
            ell(s*4.17,-2.5,7.5,3.24,3.13,3.34)
            ell(s*3.6,2.26,8.61,4.08,1.47,2.11,.78)
            ell(s*3.43,.46,9.68,3.02,1.74,2.03,.72,True)
            ell(s*3.43,.23,8.93,2.32,.86,.93,.28)
            ell(s*6.94,-3.27,6.14,1.83,2.16,2.94,.47)
        ell(0,-1.14,10.5,1.74,4.3,2.12,.8)
        ell(0,-3.61,11.4,2.04,1.57,2.21,.66)
        ell(0,-6.42,10.75,3.25,.86,1.48,.54)
        ell(0,-8.09,10.22,2.64,1.2,1.52,.56)
        ell(0,-7.28,11.49,3.26,.53,1.96,.34,True)
        self.bar((*shift(0,-9,-.5),7.08*scale),(*shift(-turn*5,-25,-4),9.27*scale))
        if b:
            ell(.2,-11.4,7.32,5.92,3.6+b,3.6)
            for j in range(-3,4):
                t=j/3.
                ell(j*2.06,-12.71+abs(j)*1.46,10.19-1.69*t*t,1.49,3.01+b*.78-.13*j*j,1.44,.95)
                if abs(j)<3:
                    ell(j*1.94+.39,-13.24-b*.35+abs(j),10.06,1.14,1.56+b*.33,1.36,.77)
        if hat:
            self.garment([[y+4.6,x,10,d,10],[y+10,x,13,d,11.6],[y+19,x-1,12,d+.6,10.6],
                [y+22,x-2,9,d+1,7.6],[y+hat,x-3,1.3,d+1.1,1.5]],.29,(6,0,0),1.)
            self.bar((*shift(0,6.6,9.77),1.16),(*shift(-1,17,11.57),1.1),(*shift(-3,hat-1.2,2.58),.8),m=.78)
        else:
            ell(-turn*3,6,-3,10.3,8.4,11.,.93)
            for t in np.linspace(.33,5.94,15):
                h=2.6*np.sin(t*4.)
                ell(np.sin(t)*9.36,1.74+4.02*np.cos(t)+h,np.cos(t)*9.8-1,2.51,4.8,2.44,.85)
                ell(np.sin(t)*10.,3.41+3.4*np.cos(t)+h,np.cos(t)*10.25,1.94,2.73,2.17,.79)
    def hand(self,x,y,d,delta):
        u,v,w=delta
        self.bar((x,y,d,4.22),(x+u*.7,y+v*.7,d+w*.7,4.7),(x+u,y+v,d+w,3.1),m=1.48)
        for j in [-1,0,1]:
            self.bar((x+1.92*j,y-.8,d,1.8),(x+u+1.52*j,y+v+1.6,d+w*1.04,1.37),m=.45)
    def base(self,a):
        self.garment([[-1,a,23,0,16.4],[2.9,a,22,0,16.4],[6,a,19,.1,15],[7.2,a,17,-.3,12]],.54,(7,0,0))
    def mesh(self,count):
        from skimage.measure import marching_cubes
        from fast_simplification import simplify
        M=self.F
        assert min(M.take([0,-1],axis=i).min()for i in range(3))>0
        V,T,_,_=marching_cubes(M,level=0.,gradient_direction='ascent',allow_degenerate=False)
        V=V*self.step+np.array([r[0]for r in self.X])
        V,T=simplify(np.array(V,'d'),T.astype('i'),target_count=count,agg=6)
        return V*.01,T[:,::-1].copy()
def raisedArm(m):
    m.base(-1)
    # The white knee is bent in front, with daylight between the shins
    # in the 16:11:53 frame. Its forearm crosses the crown of the head.
    m.bar((-8,8,9,4.2),(-8,25,14,4.3),(-4,46,20,6.45),(3.5,64,24,6.04))
    m.bar((3.5,64,24,6.97),(-.5,83,19.3,9.41),(-2,97,10,9.4))
    m.bar((5,10,4,3.96),(7,25,4,4.08),(13,47,5,6.55),(13.8,67,6.5,5.91),
          (12.2,91,3.4,8.24),(11.7,99,2.8,9.))
    m.bar((-8,9,8,4.8),(-11,8,13,4.23),(-12,8,18,2.71))
    m.bar((5,9,3,4.46),(6,8,11,3.68),(11,7,14,2.52))
    m.garment([[90,5,13,6,9],[98,6,16,5.8,12],[107,5,14,5.7,12],[117,4,12,6,10],
        [128,3,14.4,7,11],[139,2,19,7,12.91],[146,1,17,7,11],[151,2,9,6,8.4]],.34)
    m.orb(5,121,14.3,9,12,4)
    for a in [-1,1]:m.orb(a*7+2,136-a*1.6,14,7.9,5.8,4.8)
    # Twisted hip cloth and narrow, hanging end.
    m.garment([[87,3,16,7,14],[95,5.4,18,6,15],[104,4,17.3,6,13],
        [109,3,14,5,12]],1.08,(12,-.28,1.8),.78)
    m.bar((-12,104,15,3.3),(4,102,21,3.4),(18,96,12,2.4),(20,92,3,2.8),m=.55)
    m.bar((-11,102,18,3.2),(-9,96,23,3),(-4,94,22,3.2),(4,104,17,3.21),m=.67)
    m.bar((-9,98,21,4),(-8,89,22,2.7),(-10,81,17,2.15),m=.58)
    m.bar((-15,144,6,6.38),(-18,152,12,5.62),(-20,162,18,5.41),(-19,173,24,4.48))
    m.bar((-19,173,24,4.81),(-15,177,22,4.33),(-6,182,18,3.41),(-3,183,16,3.31))
    m.hand(-4,183,16,(10,-3,-2))
    m.bar((7,180,13,3.25),(11,178,12,2.43),(10,173,11,1.52))
    m.bar((4,179,17,1.46),(3,175,16,1.31),m=.59)
    m.bar((18,138,6,6.87),(19.8,129,3.8,6.04),(18,114,1.4,4.51),(20.2,105,1.6,3.94),(24,96,3,3.24))
    m.hand(24,96,3,(1,-8,-2))
    m.head(6.74,159.5,7.8,.28)
    for j in [-1,1]:
        m.bar((1,145,16,1.65),(7*j+3,145,15,1.27),(14*j+3,143,11,1.04),m=.56)
        m.bar((4*j+4,130,16,1.51),(5*j+3,122,16,1.6),(4*j+3,114,15,1.43))
    m.bar((3,129,19,1.),(4,118,19,1.08),m=.54,minus=True)
    m.orb(4,114,19,1.45,1.21,1.27,minus=True)
def mantle(m,x,y,turn=1,spread=1):
    # Lip over one shoulder, crossing diagonally to the opposite hip.
    for n in range(3):
        m.pleat((x-turn*17,y-2.8*n,-1.,5.4-n*.7),(x-turn*9,y-3-3.6*n,12.,3.52-n*.47),
            (x+turn*5,y-11-4.2*n,17.,3.04-n*.52),(x+turn*14,y-20-3.9*n,15.,3.2-n*.46),
            (x+turn*19,y-31-2.7*n,8.,3.*spread),m=.81)
def feet(m,offset,k=1.):
    m.base(offset)
    for j in [-1,1]:
        a=offset+j*7.2
        m.bar((a,9.,3.,4.77),(a+.7*j,8.,9.,4.46),(a+3*j,7.6,17.-j*1.5,2.71),m=.8)
        m.bar((a,9.,3.,4.77),(a+j,21.*k,1.7,5.6),(a+j*3.1,44.*k,-1.,6.9))
def northSecond(m):
    feet(m,1.2)
    m.garment([[9,2,19,1,13],[20,1,21,2,14.5],[43,-2,21.2,3,17],[64,-3.5,21,5.1,16],
        [83,-1,22,5,15],[101,4,22,3.2,16],[127,5,19,1.8,15],[145,3.5,25,.7,16],
        [153,2,24,1.4,15],[160,1.4,13.5,2.8,11]],1.63,(10,.039,2.6))
    m.head(-2.37,170.7,8.81,-.16,32,3.9)
    # Projecting covered book, held on the north (left) side.
    m.bar((-16,144,3,10.7),(-21,129,9,10.54),(-22,122,12.8,9.61),(-17,128,21,6.44))
    for i in range(3):
        m.bar((-26,136-i*6,9,3.57),(-30,131-i*5,13,2.7),(-26,125-i*5,18.3,2.83),
              (-19,126-i*4.3,21,2.93),(-14,129-i*4.,19,2.45),m=.64)
    m.hand(-17,128,21,(-2.,4.4,4.2))
    m.garment([[129,-17,11.8,23,8],[131,-17,13.4,24.5,8],[137,-16,12.6,24,7]],.15,seam=.58)
    m.bar((-5,135,30,1.14),(-28,135,30,1.37),m=.58)
    m.bar((-5,131,30,1.14),(-28,131,30,1.37),m=.58)
    m.bar((20,145,3.5,8.72),(23,126,6.65,9.11),(21,115,14,7.94),(15,109,18,6.11))
    m.bar((22,125,13,4.82),(26,121,16,3.84),(22,115,20,4.52),(15,112,21,2.53))
    m.hand(14,106,20,(-5,-2,1.1))
    m.pleat((10,104,22,2.95),(14,97,22,2.73),(8,88,22,2.93),m=.6)
    m.bar((26,140,5,7.),(23,112,6,6.73),(22,79,5,5.47),(19,43,2,4.19),(18,18,5,2.44))
    m.pleat((17,129,13,4.9),(13,104,18,3.9),(1,80,22,4.9),(-11,55,17,3.46),(-17,32,11,2.89),m=.7)
    m.pleat((15,99,15,4.6),(4,67,22,3.4),(-5,41,17,3.9),(-12,16,12.,2.73),m=.6)
    mantle(m,-1,157)
def northThird(m):
    # Shorter figure. The elbow projects above the chest, the hand to
    # viewer's right touches the upright. The hem stops above one foot.
    feet(m,-5.26)
    m.garment([[14,-4,20,1,14],[29,-5,23,1,14],[47,-3,22,2,15.5],[73,0,19,4,15],
        [85,-1,15.5,4,11.7],[101,-3,19,2,12.5],[111,-4,21,3,11.7],
        [118,-3,11.,4,8]],1.54,(11,-.017,.83))
    m.head(-2.73,126.,5.56,.31,0,0,.86)
    m.bar((-19,106,5,8.8),(-20,94,10,9.18),(-18,93,17,7.16),(-4,96,20,5.04),(5,102,18,4.43))
    m.hand(4,101,18,(8,5,2))
    m.bar((14,102,2,7.8),(19,85,3.,7.36),(13,75,7,6.31))
    m.hand(14,76,7.,(-4,-6,4.67))
    m.bar((-22,99,17,4.1),(-17,102,19,3.),(-15,95,25,2.8),(-18,87,23,2.4),m=.49)
    m.bar((-14,106,17,2),(-10,98,24,2.1),(-9,90,22,2.6),m=.61)
    m.pleat((-15,66,13,3),(-9,44,19,2.6),(-4,22,16.,2.84),m=.8)
def northFourth(m):
    feet(m,-1.3)
    m.garment([[10,-1.3,24,2.5,14],[19,-3,25,1.2,17],[46,1,24,1,16],[72,3,22,1,16],
        [110,2,19,2,15],[133,1,21,3,16],[150,1,23,2.7,16],[157,.6,15,2,10]],1.54,(13,-.014,1.28))
    m.head(-1.4,173.,8.49,-.09,28.5,2.55)
    m.bar((-16,148,4,11.7),(-18,131,12,12.),(-19,121,12,12),(-8,116,21,7.2),(6,111,21,4.51))
    m.hand(5.61,112,21,(8.,-3,1.))
    m.bar((19,145,4,9.),(24,126,3,8.06),(23,113,7,8.2),(16,109,13,6))
    m.hand(16,108,12,(-8.,-1.,4.23))
    mantle(m,-1.25,159)
    for i in range(3):
        m.pleat((-19+i*4,138,15+i*2,5-i*.43),(-10+i*3,128+i*2,21,3.21),(5,123+i*2.7,20,3.4),m=.57)
    for i in range(4):
        m.pleat((8,109-i*8,18,3.86),(-4-i*1.4,99-i*12,21.,3.51),(-17,82-i*15,14,2.87),
              (-21,63-i*14,8,2.34),m=.69)
    m.pleat((9,111,15,4.9),(16,79,17,5.8),(12,52,18,4.15),(15,17,13,3.4))
def southFirst(m):
    feet(m,4)
    m.garment([[7,5,19,1.5,15],[19,4,22,2.5,17],[49,0,24,5,16],[78,1,22,6,17.6],
        [94,4,21,4,18],[105,6,16.3,4,14],[130,8,17,1,15],[145,8,22,1,13.8],
        [153,6,24,1,15],[158,6,14,1,11.3]],1.35,(13,-.035,1.5))
    m.head(6.37,171.7,9,-.33,28.6,4.)
    mantle(m,7,155,-1)
    m.bar((26,140,2,9.2),(27,129,7,8.4),(26,122,13,7.4),(27,128,20,5.37))
    m.hand(27,128,20,(-1.,5.8,2.3))
    m.garment([[130,22,10,19,6],[133,23,12.7,19,8],[137,22,11.4,18.3,7]],.31)
    m.bar((29,132,19,2.04),(29,114,12,2.55),(25,100,13,2.2),(14,99,21,2.36))
    m.bar((30,128,12,4.93),(29,114,8.21,6.9),(25,103,10.,5.34),(16,100,14,3.57))
    m.bar((-12,144,3,9.),(-15,128,6,8.75),(-9,127,15,6.71),(-2,131,19,4.7))
    m.hand(-2,131,19,(8.4,6.27,-1.))
    for i in range(2):
        m.pleat((-12,112-i*4,13,3.1),(0,107-i*4,18,3.),(15,105-i*3,20,3.27),(23,103-i*3,14,2.94),m=.57)
    for j in range(3):
        m.pleat((-9+j*7,103,17,2.8),(-5+j*7,86,22.3,3.),(-5+j*6,69,24.6,3.),
          (-1+j*7,46,21.,2.6),(4+j*4,22,17,2.4),m=.58)
def southSecond(m):
    # The right forearm is foreshortened to a short disk in the front
    # picture. The other negative makes its overhang visible.
    feet(m,4,1.41)
    for i in [-1,1]:
        m.bar((i*10+3,41,2,6.8),(i*12+3,60,3,7.8),(i*12+3,84,1,9.73))
    m.garment([[45,2,20,1,15],[52,1,24,2,15.7],[65,-2,24,5,16],[84,-2,24,6,18.4],
        [104,0,21,3,16],[116,2,16,4,13],[121,5,20,2,14],[136,8,22,1,15.5],
        [151,9,24,.4,15],[157,9,16,.3,10]],1.41,(12,.022,2.08))
    m.head(9.94,171.5,5.63,-.37,0,0,1.06)
    m.orb(14.1,178.1,1.2,10.8,9.,13.4)
    m.bar((24,146,3,10.27),(27,135,8.8,11.24),(26,126,14,10.4),(25,120,20.,8.7),(26,116,26,5))
    m.hand(26,116,26,(.83,-5.4,7.))
    m.garment([[57,17,7.1,0,5.3],[81,23,9.6,-1,7.7],[100,25,10.34,-1,8.7],[118,26,8.8,4,9.8],[132,28,7.9,9,8.5]],1.4,(7,-.035,1.06))
    for j in range(3):
        m.bar((33,136-6*j,10+4*j,2.44),(29,139-6*j,14+4*j,2.5),(23,140-6*j,15+4*j,2.27),
              (18,136-6*j,13.3+4*j,2.63),m=.54)
    m.bar((-9,141,4,8.27),(-16,117,5,9.43),(-23,113,12,7.3),(-23,115,16,5.11))
    m.hand(-23,115,16,(.18,5.6,4.6))
    m.orb(-21.42,133,17,9.41,9.69,9.35)
    m.bar((-26,124,20,2.26),(-27,130,23,1.96),(-26,134,23.88,1.43),m=.58)
    m.bar((-19,122,21,2.65),(-17,125,24,1.44),(-14,130,23.62,1.18),m=.55)
    m.pleat((-9,117,15,2.28),(4,112,18,2.66),(13,114,14,3.83),m=.73)
    m.pleat((-9,105,18,3.26),(-4,89,23,3.33),(5,61,22,3.77),(13,53,16,2.86),m=.73)
def southThird(m):
    feet(m,5.47)
    m.garment([[10,6,20,2,13],[29,5,23,2,17],[49,2,23,6,16],[71,-.45,24,6,17],
        [94,-.5,24,5,17],[115,1,18.1,2,14],[138,2,20,.1,14.7],
        [153,1,23,2,15],[161,1,13,2,9.53]],1.32,(14,.021,.74))
    m.head(-5.17,179.,3.21,-.32)
    m.bar((-15,144,6,9.48),(-16,121,10,9.91),(-14,112,14,6.38),(1,116,22,6.63))
    m.hand(1,116,22,(7.,3.4,.5))
    m.bar((21,148,4.,10.2),(27,133,7.2,10.33),(29,115,5,9.06),(28,103,8,8.4),(27,99,15,5.62))
    m.hand(27,100,15,(-2,-9,3.1))
    mantle(m,3,155,-1)
    for j in range(3):
        m.bar((17,152-j*4,11,3.4),(24,145-j*5,11.3,3.18),(30,135-j*6,12,2.9),m=.67)
    m.pleat((16,134,13,4.6),(23,112,18,4.74),(21,80,21,3.32),(17,48,19,3.83),(18,14,13,3.74))
def southFourth(m):
    feet(m,4.26)
    m.garment([[7,5,23,2,15.21],[23,3,24,1,15],[44,1.8,24,2.6,17],[77,4,22,6,15.8],
        [108,6,21,3,14],[132,7,23,2,15],[149,6,22,3,14.5],[155,6,17,2,12.3]],1.51,(11,-.024,1.16))
    m.head(4.27,171.4,8.21,-.11,25,2.06)
    m.bar((22,143,5,11.4),(28,133,4,9.84),(29,118,9,9.32),(28,107,14,6.12))
    m.hand(28,108,14,(-4,-5,8))
    m.bar((-13,137,4,8.4),(-18,121,9,9.7),(-12,112,18,8.1),(2,106,21,5.2))
    m.hand(2,106,21,(10,1,2))
    m.pleat((26,125,11,4.5),(21,125,18,5.73),(12,118,20,4.2),(1,112,19,3.21))
    m.pleat((19,116,15,4.2),(14,93,20,5.92),(0,72,24.35,4.33),(-10,61,18,3.71),(-17,43,13,2.46))
    mantle(m,5,152,-1)
def northTop(m):
    feet(m,-.28)
    m.garment([[9,-2,26,3,15],[21,-2,25,2,16],[50,1,22,3,16.2],[80,3,20,2,16.7],
        [102,4,17,1,13],[127,3,19,2,13],[138,2,23,2,13],[143,2,12,3,10]],
        2.15,(10,.012,.36))
    m.head(2.4,159.,5.21,-.17,0,1.2)
    m.bar((-17,135,4,9.36),(-23,107,9,7.51),(-22,92,11,5.3))
    m.hand(-22,92,11,(-.8,-9.72,1.35))
    m.bar((20,133,4,9.4),(22,119,7,8.7),(16,111,16,6.31),(6,108,20,4.26))
    m.hand(6,107,20,(-8.7,.58,2.))
    m.bar((-15,133,11,2.8),(-8,124,15,3),(7,124,16,2.73),(14,128,12,2.25),m=.8)
    for k in [-1,1]:
        m.pleat((k*14+1,100,10,3.1),(k*13,78,16,3.4),(k*16-1,43,15,3.65),(k*22-2,11,13,3.4),m=.68)
def southTop(m):
    feet(m,2)
    m.garment([[9,4,23,1,13],[21,3,24,1,16],[59,3,21,1,16.3],[98,0,19,1,14.4],
        [108,1,17,2,14],[132,3,21,3,16],[139,3,21,2,14],[146,3,14,2,11]],
        1.81,(12,.006,.8))
    m.head(4.36,161.,6.9,-.3)
    m.bar((-15,135,5,9.45),(-19,110,5,9.24),(-14,102,15,7.14),(-5,102,20,4.81))
    m.hand(-5,102,20,(7,2.1,-.73))
    m.bar((19,132,4,9.37),(24,119,5,7.6),(27,109,6,6.39),(26,96,7,4.17))
    m.hand(26,96,7,(-1.9,-9.,1.36))
    mantle(m,4.,139,-1)
def alongArch(m,s):
    # Deep into the arch the figures lean inward with the tangent. Only
    # broad contours and mass are legible. Keep far surfaces modelled,
    # without continuing the photographed highlights around the back.
    feet(m,2.7*s)
    m.garment([[9,3*s,15,2,12],[24,1*s,18,3,13],[41,-1*s,16,4,15],[57,-3*s,17,4,15],
        [77,-4*s,17,1,12],[87,-3*s,15,1,12],[102,-1*s,19,2,13],[114,-2*s,20,3,13],
        [121,-3*s,12,3,10]],1.29,(9,-s*.043,1.52))
    m.head(-4*s,133,5,-.27*s,0,0,.89)
    m.bar((15*s,111,3,7.9),(17*s,93,8,8.1),(14*s,86,13,6.89),(11*s,82,18,5.21))
    m.bar((-15*s,104,5,8.13),(-17*s,89,8,7.1),(-14*s,82,15,6.7),(-5*s,85,17,5.4))
    m.pleat((7*s,104,12,3.),(5*s,91,17,3.26),(3*s,71,16,3.4),(6*s,57,20,2.9),(14*s,26,12,2.67))
figures={-1:[raisedArm,northSecond,northThird,northFourth,northTop,lambda m:alongArch(m,-1)],
          1:[southFirst,southSecond,southThird,southFourth,southTop,lambda m:alongArch(m,1)]}
def imagePlane(s,lvl,V):
    return np.transpose(alcove(s,*V.T,lvl))
def normals(V,T):
    N=np.zeros_like(V)
    a,b,c=V[T].transpose(1,0,2)
    areas=np.cross(b-a,c-a)
    for i in range(3):
        np.add.at(N,T[:,i],areas)
    return N/np.maximum(np.linalg.norm(N,axis=1)[:,None],1e-9)
# Painter's buffer for low-resolution inspection and view selection
def paint(V,T,s,lvl,i,show=False,w=246,returnData=False):
    W=imagePlane(s,lvl,V)
    p,src=pointOfView(i)
    pix=(project(p,W)+.5)*src.shape[1]/1280-.5
    # No second view on parts outside the recorded negative.
    left,top=np.floor(np.min(pix,axis=0)).astype('i')-9
    right,btm=np.ceil(np.max(pix,axis=0)).astype('i')+10
    k=min(2.6,490/max(right-left,btm-top))
    dims=(round((btm-top)*k),round((right-left)*k))
    a=np.full(dims,200.,'f')
    b=np.zeros(dims,'u1')
    norm=normals(W,T)
    dist=np.linalg.norm(p[:3]-W,axis=1)
    view=(p[:3]-W)/dist[:,None]
    inc=np.sum(norm*view,axis=1)
    local=((pix-[left,top])*k).round().astype('i')
    pos=local[T]
    z=dist[T].mean(1).tolist()
    if show:
        tint=np.sqrt(np.clip(.525+.399*(norm@np.array([-.71,.45,.541]))+.08*inc,.054,1))
        tint=np.minimum(255,np.maximum(1,255*tint[T].mean(1))).astype('i').tolist()
    for n in np.argsort(z)[::-1]:
        cv.fillConvexPoly(a,pos[n],z[n])
        if show:cv.fillConvexPoly(b,pos[n],tint[n])
    q=local.T
    dz=dist-a[q[1],q[0]]
    ok=(dz<.031)&(inc>-.11)
    uv=pix.round().astype('i')
    ok &= (uv[:,0]>=0)&(uv[:,1]>=0)&(uv[:,0]<src.shape[1])&(uv[:,1]<src.shape[0])
    if show:
        A=np.zeros((*dims,3),'u1')
        sub=src[max(0,top):max(0,btm),max(0,left):max(0,right)]
        if sub.size:
            tx=round(max(0,-left)*k)
            ty=round(max(0,-top)*k)
            dx=min(A.shape[1]-tx,round(sub.shape[1]*k));dy=min(A.shape[0]-ty,round(sub.shape[0]*k))
            A[ty:ty+dy,tx:tx+dx]=cv.resize(sub,(dx,dy))
        A=np.sqrt(255.*A.astype('f')).astype('u1')
        c=A.copy()
        m=cv.morphologyEx((b>0).astype('u1'),cv.MORPH_GRADIENT,np.ones((3,3),'u1'))>0
        c[m]=[45,245,104]
        return cv.resize(np.hstack([c,cv.cvtColor(b,cv.COLOR_GRAY2BGR)]),(round(2*w*b.shape[1]/b.shape[0]),w),interpolation=3)
    samples=cv.remap(src,pix.astype('f')[:,None,:],None,cv.INTER_LINEAR).reshape(-1,3)
    return samples,inc,ok
def compare(m,s,lvl,n=10000,w=334):
    V,T=m.mesh(n)
    A=np.hstack([paint(V,T,s,lvl,i,True,w)for i in ([62,61,64] if s==-1 else [62,61])])
    cv.imwrite(str(qa/f'render{s}_{lvl}.jpg'),A,[1,98])
def carve(s,lvl,height=False,proof=True):
    from scipy.ndimage import map_coordinates,uniform_filter,gaussian_filter
    m=Model(.538 if lvl==0 else .626 if lvl<4 else .917)
    figures[s][lvl](m)
    m.F=gaussian_filter(m.F,.445)
    n=[18700,13500,10000,8110,6050,4800][lvl]
    V,T=m.mesh(n)
    W=imagePlane(s,lvl,V)
    a,b,c=V[T].transpose(1,0,2)
    assert np.sum(a*np.cross(b,c))>0 and len(V)<10000
    normal=normals(V,T)
    occ=np.zeros(len(V))
    # Volumetric ambient occlusion from three radii. The point lighting in
    # the room still changes in the renderer, including on the hidden side.
    for r,g in [(4.1,.41),(8.8,.36),(22.3,.23)]:
        width=round(r/m.step)
        coverage=uniform_filter((m.F<0).astype('f'),2*width+1,mode='constant',cval=0)
        ind=(V*100+.22*r*normal-np.array([x[0]for x in m.X]))/m.step
        occ+=g*map_coordinates(coverage,ind.T,order=1)
    lum=np.full(len(V),.056)
    weight=np.full(len(V),.056)
    use=[]
    for i,f in [(62,1.),(63,.59),(61,.95 if s<0 else .32),(64,.34 if s<0 and lvl<4 else 0.)]:
        if not f:continue
        p,img=pointOfView(i)
        pix=(project(p,W)+.5)*img.shape[1]/1280-.5
        inside=(pix[:,0]>0)&(pix[:,1]>0)&(pix[:,0]<img.shape[1]-1)&(pix[:,1]<img.shape[0]-1)
        if inside.mean()<.45:continue
        C,I,O=paint(V,T,s,lvl,i)
        C=C.astype('f')[:,::-1]
        grey=C@np.array([.325,.477,.198])
        light=(C.min(1)+8)/(C.max(1)+8)
        # Avoid carrying saturated transmitted light and lateral stone into
        # the sculpture. Enforce at least two fully lit cross-sections.
        good=O&inside&(I>.12)&(light>.288)&(grey>9.)&(grey<249)
        if good.sum()<50:continue
        low,mid,high=np.percentile(grey[good],[8,50,93])
        if high-low<11.:continue
        w=O*inside*f*np.clip(light*2.,0,1)*np.clip(I+.15,0,1)**.87
        w*=(.64 if lvl>=4 else 1.)
        L=np.log2((grey+4.)/(mid+4.))
        L=np.clip(L,-1.3,2.02)
        c=np.clip(1.+L*.422,.51,1.88)
        lum+=w*c
        weight+=w
        use.append([int(i),int(good.sum()),round(mid,1)])
    # Smooth a shared light value on the triangulated surface while
    # retaining the oblique photograph's contribution on the returns.
    rad=lum/weight
    edges=np.concatenate((T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]))
    for it in range(2):
        value=np.bincount(edges[:,0],weights=rad[edges[:,1]],minlength=len(V))
        amount=np.bincount(edges[:,0],minlength=len(V))
        rad=.48*rad+.52*value/np.maximum(1,amount)
    E=np.clip((1.43-occ*1.36)*(.18+.82*rad),.37,1.86)
    E*=np.clip((V[:,2]+.245)*4.8,.49,1.)
    E=np.clip(E*136,16,254).astype('u1')
    if proof:
        print('NS'[int(s>0)],lvl+1,len(V),len(T),np.percentile(E,[2,50,97]).astype(int),use)
    return W,T,occ,E
def gather(path):
    for s in [-1,1]:
        for j in range(6):
            w,t,oc,col=carve(s,j,proof=False)
            np.savez(path/f'j{s}_{j}.npz',w=w,t=t,oc=oc,col=col)
def charts(path):
    import xatlas
    atlas=xatlas.Atlas()
    U=[]
    for s in [-1,1]:
        for j in range(6):
            a=np.load(path/f'j{s}_{j}.npz')
            # Distinct sampling densities for the two lowest pairs.
            v=a['w'].astype('f')*[1.42,1.14,.95,.82,.72,.51][j]
            atlas.add_mesh(v,a['t'].astype(np.uint32))
            U.append((s,j))
    opts=xatlas.PackOptions()
    opts.resolution=1650
    opts.padding=5
    opts.bilinear=True
    atlas.generate(pack_options=opts)
    print('atlas',atlas.width,atlas.height,atlas.chart_count,atlas.atlas_count,atlas.utilization)
    assert atlas.atlas_count==1
    for i,(s,j)in enumerate(U):
        vm,ix,uv=atlas[i]
        for name in ['tx','stone']:(path/f'{name}{s}_{j}.npz').unlink(missing_ok=True)
        np.savez(path/f'u{s}_{j}.npz',vm=vm,ix=ix,uv=uv,size=[atlas.width,atlas.height])
        print(s,j,len(vm),len(ix))
def rasterUV(uv,t,size):
    # Vectorized barycentric coordinates for every covered texel. Sort by
    # width/height so a few large facets cannot dominate the working set.
    tri=uv[t]*size-.5
    a,b,c=tri.transpose(1,0,2)
    l=np.ceil(np.min(tri,axis=1)).astype('i')
    h=np.floor(np.max(tri,axis=1)).astype('i')-l+1
    h=np.maximum(1,h)
    n=2**np.ceil(np.log2(h)).astype('i')
    bins=np.unique(n,axis=0)
    YX=[];K=[];V=[]
    for w,H in bins:
        rows=np.flatnonzero((n[:,0]==w)&(n[:,1]==H))
        for start in range(0,len(rows),max(1,int(260000/(w*H)))):
            sel=rows[start:start+max(1,int(260000/(w*H)))]
            p=l[sel,None,:]+np.indices((w,H)).reshape(2,-1).T[None,:,:]
            R,S=(b[sel]-a[sel])[:,None,:],(c[sel]-a[sel])[:,None,:]
            X=p-a[sel,None,:]
            def det(x,y):
                return x[...,0]*y[...,1]-x[...,1]*y[...,0]
            d=det(R,S)
            good=np.abs(d)>1e-8
            scale=1/np.where(good,d,1.)
            u=det(X,S)*scale
            v=det(R,X)*scale
            m=good&(u>=-1e-5)&(v>=-1e-5)&(u+v<=1.00001)
            ids=np.nonzero(m)[0]
            YX.append(p[m])
            K.append(t[sel[ids]])
            V.append(np.stack((1-u[m]-v[m],u[m],v[m]),-1))
    return np.vstack(YX),np.vstack(K),np.vstack(V)
def texel(s,j):
    fn=qa/f'tx{s}_{j}.npz'
    if fn.exists():
        a=np.load(fn)
        return a['xy'],a['k'],a['b']
    a=np.load(qa/f'u{s}_{j}.npz')
    xy,k,b=rasterUV(a['uv'],a['ix'],a['size'])
    k=a['vm'][k]
    np.savez(fn,xy=xy,k=k,b=b.astype('f'))
    return xy,k,b.astype('f')
def chartShade(s,j):
    # Reference luminance masks. Use each view only on surface elements
    # that are not occluded by another part of that very same statue.
    a=np.load(qa/f'j{s}_{j}.npz')
    v,t,occ,E=(a[name]for name in ['w','t','oc','col'])
    xy,k,b=texel(s,j)
    W=np.einsum('ijk,ij->ik',v[k],b)
    def luma(a):return np.einsum('ij,ij->i',a[k],b)
    N=normals(v,t)
    ledgers=[]
    for i,confidence in [(62,1.),(63,.42),(61,.77 if s<0 else .31),(64,.26 if s<0 and j<4 else 0)]:
        if not confidence:continue
        p,src=pointOfView(i)
        shift=p[:3]-v
        dist=np.linalg.norm(shift,axis=1)
        incidence=np.sum(N*shift,axis=1)/dist
        pos=(project(p,v)+.5)*src.shape[1]/1280-.5
        inside=(pos[:,0]>1)&(pos[:,1]>1)&(pos[:,0]<src.shape[1]-2)&(pos[:,1]<src.shape[0]-2)
        if inside.mean()<.45:continue
        l=np.floor(pos.min(0)).astype('i')-8
        h=np.ceil(pos.max(0)).astype('i')+9
        r=1444./max(h-l)
        z=np.full(np.ceil((h-l)[::-1]*r).astype('i'),99.,'f')
        P=np.round((pos-l)*r).astype('i')[t]
        zz=dist[t].mean(1).tolist()
        for n in np.argsort(zz)[::-1]:cv.fillConvexPoly(z,P[n],zz[n])
        px=(project(p,W)+.5)*src.shape[1]/1280-.5
        ix=np.round((px-l)*r).astype('i')
        depth=np.linalg.norm(p[:3]-W,axis=1)
        occl=depth-z[ix[:,1],ix[:,0]]
        vis=np.clip(1.53-occl*34,0,1)*np.clip(luma(incidence)+.105,0,1)**.865*luma(inside.astype('f'))
        def sample(q):
            # remap requires each destination dimension to fit int16
            return np.concatenate([cv.remap(q,pix[:,None,:].astype('f'),None,cv.INTER_CUBIC)[:,0]for pix in np.array_split(px,max(1,int(np.ceil(len(px)/24000))))])
        C=sample(src).astype('f')
        grey=C@np.array([.149,.583,.268])
        band=(C.min(1)+10)/(C.max(1)+10)
        keep=(vis>.15)&(band>.273)&(grey>7)&(grey<247)
        if keep.sum()<50:continue
        low,mid,high=np.percentile(grey[keep],[7,54,96])
        # Grazing light on the canopies is almost white. Preserve the
        # brighter shoulder and raised arm in the exposure blend.
        blur=lambda k:cv.GaussianBlur(src[max(0,l[1]):h[1],max(0,l[0]):h[0]],(0,0),k)
        if high-low<9.:continue
        orig=px;px=px-np.maximum(l,0)
        detail=(grey+8)/(sample(blur(1.873)).astype('f')@np.array([.149,.583,.268])+8.)
        px=orig
        bright=(grey+8)/(mid+8.)
        clr=np.clip(np.log2(bright),-2.1,2.45)+np.clip(np.log2(detail),-.63,.59)*1.21
        weight=vis*confidence*np.clip(3.9*band,0.,1.)
        ledgers.append((weight.astype('f'),clr.astype('f')))
    return xy,luma(occ),luma(E),ledgers,W
def outputTexel(s,j,force=False):
    fn=qa/f'stone{s}_{j}.npz'
    if force or not fn.exists():
        xy,a,b,l,W=chartShade(s,j)
        np.savez(fn,xy=xy,occ=a.astype('f'),col=b.astype('f'),l=np.array(l,'f'),p=W.astype('f'))
    return np.load(fn)
def prepTexels():
    for s in [-1,1]:
        for j in range(6):
            a=outputTexel(s,j,True)
            print(s,j,len(a['xy']),a['l'].shape)
def plateLevel(s,j,debug=False):
    a=outputTexel(s,j)
    xy,occ,E,p=(a[name]for name in ['xy','occ','col','p'])
    weight,lum=a['l'].transpose(1,0,2)
    light=np.sum(weight*lum,axis=0)
    confidence=np.sum(weight,axis=0)
    L=light/(.14+confidence)
    # Sampled highlights are less yellow than the darker marble.
    sfc=np.clip(.814+(E-129)*.0018,.52,1.03)*np.exp2(L*.589)
    tone=np.clip(sfc*146.,31.,251.)
    warmth=np.clip(.99-.53*(tone-105.)/108,0.,1.27)
    color=np.stack([tone*(1.-.177*warmth),tone*(1.-.087*warmth),tone],-1)
    if debug:print(s,j,np.percentile(tone,[5,50,95,99]).astype(int),np.mean(confidence>.1).round(3))
    return xy,color
def spread(source,inside):
    # Fill gutters from nearest non-empty texels, including concave
    # boundaries, so dropped mip levels keep the same exposure.
    from scipy.ndimage import distance_transform_edt
    i,j=distance_transform_edt(~inside,return_indices=True,return_distances=False)
    return source[i,j]
def jTexture(dst,debug=False):
    W,H=np.load(qa/'u-1_0.npz')['size']
    A=np.zeros((H,W,3),'u1')
    for s in [-1,1]:
        for j in range(6):
            xy,C=plateLevel(s,j,debug)
            A[xy[:,1],xy[:,0]]=np.clip(C,1,255).astype('u1')
    B=spread(A,A[:,:,1]>0)
    assert cv.imwrite(str(dst/'jambLight.webp'),B,[cv.IMWRITE_WEBP_QUALITY,93])
def jambBinary(dst):
    batches=[];n=0
    for s in [-1,1]:
        uv=[];index=[];points=[];ambient=[];nloc=0
        for j in range(6):
            a=np.load(qa/f'j{s}_{j}.npz')
            v,t,occ=(a[name]for name in ['w','t','oc'])
            u=np.load(qa/f'u{s}_{j}.npz')
            assert np.array_equal(u['vm'][u['ix']],t)
            q=np.round((v+[6.,0.,1.])*2000)
            assert 0<=q.min()and q.max()<=65535
            a,b,c=q[t].transpose(1,0,2)
            ok=np.linalg.norm(np.cross(b-a,c-a),axis=1)>0.
            assert ok.mean()>.98
            uv.append(np.c_[u['vm']+n,np.round(65535.*u['uv'])])
            index.append(u['ix'][ok]+nloc)
            points.append(q)
            ambient.append(np.clip(1.51-1.87*occ,.155,1.199)*205)
            nloc+=len(u['vm'])
            n+=len(v)
        assert nloc<65535 and n<65535
        batches.append([np.vstack(points),np.hstack(ambient),np.vstack(uv),np.vstack(index)])
    p,a,u,t=(np.concatenate([q[i]for q in batches])for i in range(4))
    print('jambs',n,len(u),'UVs',len(t),'triangles')
    with open(dst/'jambs.bin','wb')as f:
        f.write(np.array([n,len(u),len(t),len(batches[0][2]),len(batches[0][3])],'<u4').tobytes())
        f.write(p.astype('<u2').tobytes())
        f.write(u.astype('<u2').tobytes())
        f.write(t.astype('<u2').tobytes())
        f.write(a.astype('u1').tobytes())
