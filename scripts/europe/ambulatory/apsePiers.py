"""Registration of the three facets at the Duomo di Milano apse.
Coordinates are east window X (north), height, projection from the glass.
X increases to the viewer's right. The adjacent facets have the same 12
tracks, counted from left to right in their EXTERIOR elevation.
"""
import viscontiExterior as axial
from viscontiExterior import *
from scipy.ndimage import gaussian_filter
import math
pr=qa/'piers'
pr.mkdir(exist_ok=True)
S,C=math.sin(.739896981),math.cos(.739896981)
W=floorH['z']
z0=150.964-W
org=13.6825-C*W
shift=144.724-S*W-z0
origin=np.array([org,0.,shift])
def face(t,xyz):
    p=np.asarray(xyz)
    if t==0:return p
    M=np.array([[S,0,-t*C],[0,1,0],[t*C,0,S]])
    return p@M+[org*t,0.,shift]
def facet(t,p):
    if t==0:return p
    # Transform the ray, including Euler order, from the axial to
    # the local frame of the inclined window. No perspective refit.
    M=np.array([[S,0,t*C],[0,1,0],[-t*C,0,S]])
    a=Rotation.from_matrix(M.T@Rotation.from_euler('YXZ',p[3:6]).as_matrix()).as_euler('YXZ')
    return np.r_[(p[:3]-[org*t,0.,shift])@M,a,p[6:]]
def place(t,p):
    if t==0:return p
    M=np.array([[S,0,t*C],[0,1,0],[-t*C,0,S]])
    a=Rotation.from_matrix(M@Rotation.from_euler('YXZ',p[3:6]).as_matrix()).as_euler('YXZ')
    return np.r_[face(t,p[:3]),a,p[6:]]
@lru_cache(10)
def image(i,w=0):
    if i not in [4,9,10]:return axial.image(i,w)
    a=cv.imread(str(root/f'east{i}-full.jpg'))
    if w:a=cv.resize(a,(w,round(w*a.shape[0]/a.shape[1])),interpolation=cv.INTER_AREA)
    return a
def row(j,obs):
    return [[i,j,x,y]for i,(x,y)in enumerate(obs)]
srcS=row(0,[(2197,2367),(2256,2364),(2318,2361),(2382,2358),(2447,2355),(2509,2351),(2574,2346),(2637,2341),(2703,2337),(2769,2334),(2832,2329),(2899,2322),(2965,2319)])+row(10,[(2152,1510),(2206,1507),(2263,1502),(2317,1498),(2379,1491),(2433,1486),(2493,1482),(2551,1477),(2609,1471),(2669,1466),(2725,1460),(2785,1454),(2843,1448)])+[
    [6,1,2567,2247],[6,2,2560,2154],[6,3,2552,2065],[6,4,2544,1974],
    [6,5,2534,1886],[6,6,2526,1800],[6,7,2518,1714],[6,8,2508,1631],[6,9,2500,1555]]
srcC=[[j+3,0,x,y]for j,(x,y)in enumerate([(3492,2320),(3524,2324),(3555,2327),(3588,2331),(3619,2334),(3648,2337),(3676,2341),(3704,2345),(3732,2348),(3756,2351)])]
def p9(log=False):
    def pin(x,d,t):
        q=np.array(x,float)
        return face(t,world(q,d,step=1.168 if t else 1.2)),q[:,2:]*.32
    s,t=pin(srcS,.028,-1)
    u,v=pin(srcC,.028,0)
    P=np.array([-40,1.1,20.,-.992,.443,.002,1003.,640.,480.,0.])
    std=np.array([12.,.47,10.,.151,.163,.045,139.,26.,29.,.035])
    observations=np.vstack([t,v])
    xyz=np.vstack([s,u])
    def error(p):return project(p,xyz)-observations
    def cost(p):
        return np.r_[error(p).ravel(),2.*(p-P)/std]
    p=least_squares(cost,P,loss='soft_l1',f_scale=2.,max_nfev=500).x
    if log:
        r=error(p)
        print('south photograph',p.round(5),'rms',R(r),r.min(0).round(1),r.max(0).round(1))
        print('initial',np.round(r[::3].T,2))
        print('centre',project(p,np.array([[0,bottom+18.22,.198],[0,bottom+24.136,.81],[0,bottom+12.,.14]]))/.32)
        print('local',facet(-1,p).round(3))
    return p
def xcam(i,t=0):
    q=priors()
    if i==47:p=estimate47(q)
    elif i==9:p=p9()
    elif i==49:p=rough(i,q[48],log=False)
    else:p=q[i]
    return facet(t,p)

def prism(i,p,box,dim,d):
    a,b,x,y=box
    u,v=np.meshgrid((np.arange(round((x-a)*dim),dtype='f')+.5)/dim+a,
        y+bottom-(np.arange(round((y-b)*dim),dtype='f')+.5)/dim)
    return take(p,image(i),u,v,d),u,v
def position(c,points,d=.15):
    a=np.asarray(points)
    return project(c,np.c_[a[:,0],a[:,1]+bottom,np.broadcast_to(d,len(a))])
def rectifyPoints(i,p,box,dim,d,proof=False):
    a,u,v=prism(i,p,box,dim,d)
    if proof:cv.imwrite(str(pr/f'shear{i}.jpg'),a,[1,95])
    xy,desc=coords(a)
    ab=(xy+.5)/dim*[1,-1]+[box[0],box[3]]
    return position(p,ab,d),desc,ab
def links(i,p,j,q,box=(-6.8,-1.,6.8,26.5),d=.126,dim=92,name=None,proof=False,limit=2.14):
    X,a,U=rectifyPoints(i,p,box,dim,d,proof)
    Y,b,V=rectifyPoints(j,q,box,dim,d,proof)
    def one(m,n):
        key=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=112))
        return {(e.queryIdx,e.trainIdx) for e,k in key.knnMatch(m,n,k=2) if e.distance<.79*k.distance}
    cv.setRNGSeed(564)
    indices=sorted(one(a,b)&{(y,x)for x,y in one(b,a)})
    k,l=np.asarray(indices).reshape(-1,2).T.astype(int)
    t=np.linalg.norm(U[k]-V[l],axis=1)<limit
    print('links',i,j,len(a),len(b),len(indices),sum(t))
    A=X[k[t]];B=Y[l[t]]
    if name:np.savez(pr/(name+'.npz'),A=A,B=B)
    return A,B
def cross9():
    p=p9()
    links(9,p,48,xcam(48),proof=True,name='s48')
    links(9,p,46,xcam(46),name='s46')
    links(9,p,56,xcam(56),box=(-6.73,11.2,6.73,25.3),name='s56')

def tracks(a,b,y,z):
    return np.array([[j,k,v,u+(w-u)*j/12] for k,x,(u,w) in [(0,a,y),(10,b,z)]
        for j,v in enumerate(x) if v is not None])
# Manual centres in the tilted photographs after scaling to width 832.
# The occluded right side of the north sill is deliberately left out.
markers={
 50:tracks([285,307,333,360,387,414,440,466,493,520,546,574,596],
           [295,316,342,367,392,416,441,467,492,517,542,567,590],(1177,1173),(800,798)),
 51:tracks([207,237,272,304,338,372,407,441,475,508,543,577,608],
           [223,251,282,315,346,378,411,443,475,507,541,573,601],(1133,1129),(651,646)),
 52:tracks([149,187,232,278,322,368,412,458,503,548,593,639,679],
           [181,216,255,296,336,376,415,457,496,536,577,615,651],(1244,1239),(650,648)),
 54:tracks([128,170,219,266,316,364,413,460,510,None,None,None,None],
           [175,212,253,294,334,375,415,456,496,540,581,621,656],(1156,1159),(550,550))
}
def sourceLens(i):
    return {50:(29,2992),51:(42,3186),52:(28,2914),54:(25,3096)}[i]
def sideGuess(i,log=False):
    q=markers[i]
    h,w=image(i).shape[:2]
    fl,sz=sourceLens(i)
    pr=np.array([.1,.61,40.,0,.29,0,fl*1280/13.0*3448/sz,640.,640.*h/w,0.])
    pr[2]=pr[6]*(width+.03)/(q[11,2]-q[1,2])*10/12*832/1280
    pr[4]=np.arctan((17.8-pr[1])/pr[2])
    sigma=np.array([10.,.71,6.,.2,.1,.055,.052*pr[6],61.,146.,.014])
    xy=(q[:,2:]+.5)*1280/832-.5
    xyz=world(q,.026,step=1.168)
    def err(p):return project(p,xyz)-xy
    def cost(p):
        return np.r_[err(p).ravel(),(p-pr)/sigma*1.85]
    p=least_squares(cost,pr,loss='soft_l1',f_scale=1.54).x
    if log:
        print(i,np.round(p,4),'rms',round(R(err(p)),2),'fx',round(pr[6],2))
        print('  residual',err(p)[::3].round(2).T)
    return p

north47=tracks([1313,1362,1414,1466,1517,1568,1619,1669,1720,1770,1821,1873,1919],
               [1308,1352,1396,1441,1485,1530,1573,1618,1662,1704,1747,1789,1830],
               (1670,1681),(1002,1016))
def northCam(log=False):
    P=facet(1,xcam(47))
    sig=np.array([3.4,.48,3.2,.082,.103,.036,54.,33.,88.,.016])
    xyz=world(north47,.037,step=1.168)
    def e(p):return project(p,xyz)-north47[:,2:]*.5
    p=least_squares(lambda p:np.r_[e(p).ravel(),(p-P)/sig*1.92],P,loss='soft_l1',f_scale=1.78).x
    if log:
        print('north',p.round(4),P.round(4),'rms',R(e(p)),'new world',place(1,p).round(4))
        print(e(p).T.round(1))
    return p
def sideLinks():
    for i,j,p,q in [
        (9,51,xcam(9,-1),sideGuess(51)),(9,52,xcam(9,-1),sideGuess(52)),
        (47,54,northCam(),sideGuess(54)),(9,48,p9(),xcam(48)),
        (9,56,p9(),xcam(56))]:
        links(i,p,j,q,box=(-7.02,-.9,7.02,26.4),d=.126,dim=112,name=f's{i}-{j}',proof=True)

# Plan vertices in the west portal frame. Ordered north to south along
# the outer edge of Comune di Milano UN_VOL_58553. EPSG:7791, DBT 2020.
dbt=np.array([[136.2777, -20.7557], [136.2909, -22.4038], [138.2306, -22.4692], [139.8617, -22.451], [141.1668, -21.124], [140.0599, -19.985], [150.6713, -9.6697], [151.7903, -10.6187], [152.9619, -9.389], [152.9563, -7.4379], [151.4393, -7.4428], [151.3955, 7.5146], [152.9125, 7.5205], [152.905, 9.4716], [151.7255, 10.6929], [150.6133, 9.7359], [139.9341, 19.9802], [141.0333, 21.1264], [139.7203, 22.4444], [138.2333, 22.4524], [136.0472, 22.4311], [135.9311, 20.7327]])
def plan(v=dbt):
    return np.c_[-v[:,1],v[:,0]-z0]
def toFace(t,pts):
    if not t:return pts
    return (np.array(pts)-[t*org,shift])@np.array([[S,t*C],[-t*C,S]])
def fromFace(t,pts):
    if not t:return pts
    return np.array(pts)@np.array([[S,-t*C],[t*C,S]])+[t*org,shift]
def horizon(p,pts,ys):
    return np.stack([project(p,np.c_[pts[:,0],np.full(len(pts),y),pts[:,1]]) for y in ys])
def drawPlan(i,p,pts,ys=(1.2,4.1,5.34,9.8,14.2,30,32.78,34.58),w=1080,name='outline',cut=None):
    a=image(i,w).copy()
    obs=np.round((horizon(p,pts,ys)+.5)*w/1280-.5).astype('int32')
    for j,q in enumerate(obs):
        cv.polylines(a,[q],False,(47,182,225),1,cv.LINE_AA)
    for j,q in enumerate(obs.transpose(1,0,2)):
        col=(17,245,236) if j%2 else (90,230,31)
        cv.polylines(a,[q.copy()],False,col,1,cv.LINE_AA)
        cv.putText(a,str(j),tuple(q[2]+[1,12+(j%2)*12]),0,.48,col,1,cv.LINE_AA)
    if cut:
        x,y,x1,y1=cut
        a=a[y:y1,x:x1]
    cv.imwrite(str(pr/f'{name}{i}.jpg'),a,[1,94])

from scipy.optimize import least_squares
def model(t,xyz,v):
    # lateral change, axial change, dihedral angle correction, height correction.
    x,d,q,h=v[:4]
    a=.739896981+q
    u,g=np.sin(a),np.cos(a)
    M=np.array([[u,0,-t*g],[0,1,0],[t*g,0,u]])
    return np.asarray(xyz)@M+[t*(org+x),h,shift+d]
def sideLens(t,p,v):
    x,d,q,h=v[:4]
    a=.739896981+q
    u,g=np.sin(a),np.cos(a)
    M=np.array([[u,0,t*g],[0,1,0],[-t*g,0,u]])
    angles=Rotation.from_matrix(M.T@Rotation.from_euler('YXZ',p[3:6]).as_matrix()).as_euler('YXZ')
    return np.r_[(p[:3]-[t*(org+x),h,shift+d])@M,angles,p[6:]]
# Upper points, measured at full resolution on the Parsifall photograph.
# Centres identified optically, with extra weight on the two glass bosses.
corners9=np.array([
 [ .014,18.322,.251,3343,1175],
 [-.06,24.14,.837,3317,855],
 [-2.756,18.292,.178,3254,1121],[2.652,18.292,.178,3439,1222],
 [-.052,20.996,.178,3309,1030],[-.052,15.588,.178,3379,1327],
])
def asObservations(a,scale=.32):
    return a[:,:3]+[0,bottom,0],(a[:,3:]+.5)*scale-.5
def jointSources():
    data={}
    for i,j,p in [(9,51,sideGuess(51)),(9,52,sideGuess(52)),(47,54,sideGuess(54))]:
        r=np.load(pr/f's{i}-{j}.npz')
        a,b=r['A'],r['B']
        xyz=ray(p,b,.124)
        x,y,d=xyz.T
        h=y-bottom
        ok=((x/4.17)**2+((h-17.91)/4.2)**2<1)|((abs(x)<4.487)&(h<14.11)&(h>.63))
        seed=northCam() if i==47 else facet(-1,p9())
        dev=np.linalg.norm(project(seed,xyz)-a,axis=1)
        ok=ok&(dev<8.12)
        data[(i,j)]=(xyz[ok],a[ok])
    refs=priors()
    for j in [46,48,56]:
        r=np.load(qa/f'cross47-{j}.npz')
        u,w=r['A'],r['B']
        xyz=ray(refs[j],w,.128)
        x,y,d=xyz.T
        h=y-bottom
        ok=((x/4.12)**2+((h-18.24)/4.22)**2<1)|((abs(x)<4.49)&(h<14.75)&(h>.65))
        dev=np.linalg.norm(project(xcam(47),xyz)-u,axis=1)
        ok=ok&(dev<7.18)
        data[(47,j)]=(xyz[ok],u[ok])
    return data
@lru_cache(maxsize=1)
def sight():
    return jointSources()

floor47b=np.array([[j,0,x,y]for j,(x,y) in enumerate([(943,2617),(980,2610),(1015,2606),(1056,2598),(1093,2591),(1133,2585),(1174,2579),(1217,2573),(1256,2565),(1299,2558),(1347,2551),(1393,2545)]) if j!=9],float)

def joint(together=True,side=0,sel=None,log=True,extra=(),lock=None,pitch=1.168,scale=1.):
    data=sight()
    P=p9()
    Q=xcam(47)
    ps=np.array([4.,.48,4.,.09,.081,.022,67.,37.,61.,.025])
    qs=np.array([2.85,.394,2.95,.084,.091,.019,48.,31.,109.,.017])
    std=np.array([1.2,.81,.055,.052])
    start=([.59,.28,.026,0.] if lock is None else list(lock))
    u=np.r_[P,Q,start] if together else np.r_[P,Q,start,start]
    def blocks(p):
        v,w=p[20:24],p[-4:]
        l,r=p[:10],p[10:20]
        def sub(t,src,d,s):
            c=np.array(src)
            return world(c,d,pitch if t else 1.2),(c[:,2:]+.5)*s-.5
        def c(xy,weight,label,code):
            a,b=xy
            p0=l if code in (-1,-2) else r
            if code in (-1,1):a=a*[scale,scale,1]+[0,(1-scale)*bottom,0]
            if code==-1:a=model(-1,a,v)
            if code==1:a=model(1,a,w)
            residual=project(p0,a)-b
            return residual*weight,label
        yield c(sub(-1,srcS,.042,.32),1.,'9 south',-1)
        yield c(sub(0,srcC,.048,.32),.881,'9 axial',-2)
        yield c(asObservations(corners9),.50,'9 boss',-2)
        yield c(sub(1,north47,.043,.5),1.02,'47 north',1)
        yield c(sub(0,floor47b,.048,1280./3840.),1.202,'47 axial',2)
        for key,(a,b) in data.items():
            i,j=key
            code=-1 if i==9 else 1 if j==54 else 2
            yield c((a,b),np.sqrt(56/len(a)),str(key),code)
        for args in extra:yield c(*args)
    def cost(p):
        out=[(p[:10]-np.r_[-41.,.66,22.,-.67,.41,-.038,1006.,640.,480.,0.])/ps,
             (p[10:20]-np.r_[30.,.53,22.,.7,.46,0.,998.,640.,500.,0.])/qs,
             p[20:24]/std,p[-4:]/std]
        if lock is not None:out.extend([(p[20:24]-lock)/.00012,(p[-4:]-lock)/.00012])
        for v,label in blocks(p):
            if sel and label not in sel:continue
            if side and ((side>0 and label[0]=='9') or (side<0 and label[0]=='4')):continue
            out.append(v.ravel())
        return np.concatenate(out)
    fit=least_squares(cost,u,loss='soft_l1',f_scale=1.63,ftol=3e-8,max_nfev=129)
    p=fit.x
    if log:
        print('joint',round(fit.cost,3),fit.nfev,p.round(5))
        for v,label in blocks(p):
            print(label,len(v),round(R(v),3),v.mean(0).round(2))
        for t,r,q in [(1,p[10:20],p[-4:]),(-1,p[:10],p[20:24])]:
            print('facet',t,sideLens(t,r,q)[:6].round(4))
            print('centre',t,model(t,[0,0,0],q).round(4))
    return p

def cornerLinks():
    v=[1.111,.281,.0361,0]
    for i in [46,49,48]:
        p=xcam(i)
        for t,j in [(-1,51),(1,54)]:
            q=sideLens(t,p,v)
            for d in [.102,.74]:
                box=(-7.3,0,7.3,25.5) if d<.7 else (-7.8,-.45,7.8,27.5)
                links(i,q,j,sideGuess(j),box=box,d=d,dim=82,name=f's{i}-{j}'+('' if d<.7 else '-arch'),proof=True,limit=2.8)
