"""Independent survey of the exterior of the Visconti light.
Here +X points north and +D east, outwards from the glass. Inside the
church both X and D have the opposite sign. All heights are absolute.
"""
from viscontiMatch import *
from functools import lru_cache
src48=np.array([
 [0,0,13,828],[1,0,70,826],[2,0,131,826],[3,0,193,826],[4,0,255,826],
 [5,0,318,826],[6,0,380,826],[7,0,442,826],[8,0,503,826],[9,0,566,826],
 [10,0,627,826],[11,0,687,826],[12,0,747,825],
 [1,8,132,222],[2,8,181,222],[3,8,231,222],[4,8,282,222],[5,8,335,222],
 [6,8,384,222],[7,8,435,222],[8,8,486,222],[9,8,538,222],[10,8,589,222],[11,8,640,222],
 [2,10,194,105],[4,10,287,105],[6,10,385,105],[8,10,482,105],[10,10,576,105],
 [6,1,380,734],[6,2,381,649],[6,3,382,570],[6,4,382,493],[6,5,383,421],[6,6,383,351],
 [6,7,384,284],[6,8,384,222],[6,9,385,163]
],float)
def world(q,d=0.,step=1.2):
    return np.column_stack([(q[:,0]-6)*width/12,bottom+q[:,1]*step,np.broadcast_to(d,len(q))])
def observed(q):
    return ((q[:,2:]*1787./839.+[826,1894])+.5)*1280./3291.-.5
def p48(log=False):
    o=src48
    xy=observed(o)
    origin=np.array([.44,.632,20.81,.043,.606,.0,1389.,640.,814.,.001])
    sigma=np.array([1.17,.33,3.21,.125,.216,.051,124.,26.,44.,.029])
    mask=np.arange(len(o))%5!=1
    def run(pitch=1.2):
        xyz=world(o,step=pitch)
        def err(p):
            return project(p,xyz)-xy
        def cost(p):
            return np.r_[err(p)[mask].ravel(),(p-origin)/sigma*2.65]
        p=least_squares(cost,origin,loss='soft_l1',f_scale=2.71).x
        if log:
            print(pitch,p.round(4))
            print('xy',R(err(p)[mask]),R(err(p)[~mask]))
            z=ray(p,np.array([[442,417],[442,330],[442,289],[358,418],[529,417],[442,477]])*1280/884,0)
            print('if flush centre, peak, exterior and axes',np.round(z[:,:2]-[0,bottom],3).ravel())
        return p
    if log:
        for r in [1.153,1.174,1.196]:run(r)
    return run()
def rectify(i,p,d=0.,w=960,h=2400,y=0):
    s=100.*w/960.
    X,Y=np.meshgrid(np.linspace(-width/2,width/2,w),bottom+y+np.linspace(24.,0,h))
    a=take(p,image(i),X,Y,d)
    cv.imwrite(str(qa/f'face{i}.jpg'),a,[1,98])
    return a
def crossPair(i,j,sourceW=2500,targetW=3300):
    # Rectification remains in each camera frame. Fit on the bright
    # joints of the central bay, reject sky and adjacent spans below.
    np.random.seed(175);cv.setRNGSeed(168)
    src=image(i,sourceW)
    tgt=image(j,targetW)
    x,a=coords(src)
    y,b=coords(tgt)
    nn=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=96))
    pair=nn.knnMatch(a,b,k=2)
    hits=np.array([(q.queryIdx,q.trainIdx)for q,r in pair if q.distance<.746*r.distance])
    A=(x[hits[:,0]]+.5)*1280./sourceW-.5
    B=(y[hits[:,1]]+.5)*1280./targetW-.5
    H,m=cv.findHomography(A,B,cv.USAC_MAGSAC,4.3,maxIters=19000)
    if H is None:raise RuntimeError('pair %d %d'% (i,j))
    C=np.array([[0,0],[1280,0],[0,1280.],[1280.,1280.]])
    e=np.linalg.norm(proj(H,A)-B,axis=1)
    print(i,j,len(A),m.sum(),np.median(e[m.ravel()>0]).round(3),proj(H,C).round(1).ravel())
    np.savez(qa/f'outside{i}-{j}.npz',A=A,B=B,good=m.ravel()>0,H=H)
@lru_cache(None)
def matches(i,j=48):
    o=np.load(qa/f'outside{i}-{j}.npz')
    return o['A'][o['good']],o['B'][o['good']]
def core(i,ref,inner=True,depth=.139):
    a,b=matches(i,48)
    xyz=ray(ref,b,depth)
    x,y=xyz[:,0],xyz[:,1]-bottom
    if inner:
        sel=((x/4.16)**2+((y-18.37)/4.23)**2<1)|((abs(x)<4.57)&(y<15.3)&(y>0.13))
    else:sel=(abs(x)<6)&(y<25.52)&(y>0.11)
    return a[sel],b[sel],xyz[sel]
def rough(i,ref,depth=.139,log=True):
    a,b,xyz=core(i,ref,True,depth)
    p0=np.array([.23,.55,21.,.015,.794,0.,2830.,640.,505.,.01]) if i in (56,57) else np.array([.23,.55,21.,.015,.69,0.,1030.,640.,474.,0.])
    std=np.array([.98,.266,1.732,.116,.20,.027,p0[6]*.079,41.,81.,.035])
    use=np.arange(len(b))%5!=0
    def error(p):return (project(p,xyz)-a)
    def cost(p):return np.r_[error(p)[use].ravel(),2.99*(p-p0)/std]
    p=least_squares(cost,p0,loss='soft_l1',f_scale=1.76,ftol=1e-9).x
    if log:
        r=np.linalg.norm(error(p),axis=1)
        print(i,len(a),p.round(5),np.percentile(r,[5,50,85,99]).round(3),np.percentile(r[~use],[50,90]).round(3))
        z=ray(p,a,0.)
        print('99% range',np.round(np.percentile(z[:,:2],[1,99],axis=0)-[0,bottom],2))
    return p
# Oblique north exposure (the same photographer, 79 s after #48).
src47=np.array([
  [0,0,469,1308],[1,0,485,1306],[2,0,502,1304],[3,0,518,1301],
  [4,0,536,1298],[5,0,555,1296],[6,0,575,1291],[7,0,596,1288],
  [8,0,617,1284],[9,0,639,1281],[10,0,663,1277],[11,0,687,1272],[12,0,711,1268],
  [4,4,568,1080],[8,4,647,1062],[2,8,555,909],[4,8,590,894],[6,8,627,884],
  [8,8,662,872],[10,8,705,859],[5,10,618,814],[6,10,637,809],[7,10,655,803],
],float)
def camera47(log=True):
    q=src47
    a=q[:,2:]*1280./1920.
    P=np.array([17.55,.46,19.69,.536,.589,.014,1015.,643.,561.,.0])
    sigma=np.array([3.77,.515,3.77,.124,.147,.058,96.,39.,145.,.04])
    pos=world(q,d=.095)
    def residual(p):return project(p,pos)-a
    def cost(p):return np.r_[residual(p).ravel(),(p-P)/sigma*2.3]
    p=least_squares(cost,P,loss='soft_l1',f_scale=2.47).x
    if log:
        print('north',p.round(5))
        print('error',np.round(residual(p),2).T)
    return p
def ortho(p,i,dim=100,top=25.6,low=0.,w=12.,d=.126):
    X,Y=np.meshgrid((np.arange(round(w*dim),dtype='f')+.5)/dim-w*.5,
        (top+bottom)-(np.arange(round((top-low)*dim),dtype='f')+.5)/dim)
    I=take(p,image(i),X,Y,d)
    return I
def surveyLinks(A,p,B,q,dim=104,top=25.6,low=0.,key=None):
    def one(i,c):
        im=ortho(c,i,dim,top,low)
        x,a=coords(im)
        xy=(x+.5)/dim*[1,-1]+[-6.,top+bottom]
        return project(c,np.c_[xy,np.full(len(xy),.126)]),a,x
    def good(a,b):
        mt=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=120))
        return {(t.queryIdx,t.trainIdx) for t,u in mt.knnMatch(a,b,k=2) if t.distance<.782*u.distance}
    cv.setRNGSeed(581)
    x,a,u=one(A,p);y,b,v=one(B,q)
    hits=sorted(good(a,b)&{(j,i)for i,j in good(b,a)})
    l,r=np.array(hits).T
    d=np.linalg.norm(v[r]-u[l],axis=1)/dim
    ok=d<1.44
    print(A,B,len(d),sum(ok),np.percentile((u[l[ok]]/dim),[5,95],axis=0).round(2).flatten())
    if key is None:key=f'cross{A}-{B}'
    np.savez(qa/(key+'.npz'),A=x[l[ok]],B=y[r[ok]],U=u[l[ok]],V=v[r[ok]])
    return x[l[ok]],y[r[ok]]
src47full=np.array([
 [0,0,978,2611],[1,0,1016,2603],[2,0,1053,2598],[3,0,1090,2589],
 [4,0,1129,2585],[5,0,1166,2579],[6,0,1204,2572],[7,0,1244,2566],
 [8,0,1285,2560],[10,0,1362,2547],[11,0,1409,2537],
],float)
def priors():
    b=p48()
    return {48:b,56:rough(56,b,log=False),46:rough(46,b,log=False)}
def estimate47(ps=None,log=False,d=.131,origin=None,limit=1.3,exclude=None):
    if ps is None:ps=priors()
    parts=[]
    for j in [48,56,46]:
        if j==exclude:continue
        data=np.load(qa/f'cross47-{j}.npz')
        xy,ref=data['A'],data['B']
        xyz=ray(ps[j],ref,d)
        relevant=((xyz[:,0]/4.22)**2+((xyz[:,1]-bottom-18.25)/4.16)**2<limit)|((abs(xyz[:,0])<4.63)&(xyz[:,1]<bottom+15.3))
        parts.append((xy[relevant],xyz[relevant],ps[j]))
    P=camera47(False) if origin is None else origin
    allA=np.vstack([pair[0]for pair in parts])
    allB=np.vstack([pair[1]for pair in parts])
    C=np.vstack([np.tile(pair[2][:3],(len(pair[0]),1)) for pair in parts])
    dots=(C-allB)/(C[:,2:3]-allB[:,2:3])
    def components(p):
        m=project(p,allB)
        tangent=(project(p,allB+dots*.071)-m)/.071
        dist=np.linalg.norm(tangent,axis=1)
        t=tangent/dist[:,None]
        v=allA-m
        return (v*t).sum(1),v[:,0]*t[:,1]-v[:,1]*t[:,0],dist
    def cost(p):
        along,cross,dist=components(p)
        return np.r_[along*.372,cross, (project(p,world(src47,d=d))-src47[:,2:]*(1280./1920.)).ravel()*.172,
            (p-np.array([26.7,.46,18.6,.716,.559,0.,1034.,640.,463.,.0]))/
            np.array([5.,.254,3.11,.095,.093,.031,59.,23.,56.,.018])*2.]
    q=least_squares(cost,P,loss='soft_l1',f_scale=1.06).x
    along,cross,dist=components(q)
    if log:
        print(len(allA),q.round(5))
        good=(abs(cross)<2.7)&(abs(along)<11.2)
        for x in [along,cross,dist,d+along/dist]:
            print(sum(good),np.percentile(x[good],[8,25,50,75,92]).round(4))
    return q
def depthAll(ps,p,i,d=.136):
    S=np.load(qa/f'cross47-{i}.npz')
    A,B=S['A'],S['B']
    z=np.full(len(A),d)
    c=ps[i]
    for step in range(4):
        R=ray(c,B,z.reshape(-1,1))
        xy=project(p,R)
        tangent=(project(p,R+(c[:3]-R)*.005)-xy)/.005
        off=((A-xy)*tangent).sum(1)/(tangent*tangent).sum(1)
        z+=(c[2]-z)*off
    e=np.linalg.norm(project(p,R)-A,axis=1)
    return R,e
def historic(i,p,w=1280,crop=None,save=True):
    f=image(i);r=1280*f.shape[0]/f.shape[1]
    # A ray with positive exterior X points towards the north.
    t=np.array([[0,0,1],[0,1,0],[-1,0,0.]])
    m=t@Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    eye=t@p[:3]+[150.964-floorH['z'],0,0]
    K=np.array([[p[6],0,p[7]],[0,p[6],p[8]],[0,0,1.]])
    h=round(w*r/1280)
    C=K.copy();C[:2]*=f.shape[1]/1280.
    if crop:
        x,y,W,H=crop
        K[0,2]-=x;K[1,2]-=y
        K[:2]*=w/W
        h=round(w*H/W)
    else:K[:2]*=w/1280.
    n=K[0,0];cx,cy=K[0,2],K[1,2]
    uv=cv.initUndistortRectifyMap(C,np.r_[p[9],0.,0.,0.],None,K,(w,h),cv.CV_32FC2)[0]
    if save:
        a=cv.remap(f,uv,None,cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
        cv.imwrite(str(qa/f'east{i}.jpg'),a,[1,96])
    return dict(eye=eye.round(7).tolist(),target=(eye-10*m[:,2]).round(7).tolist(),
        up=m[:,1].round(8).tolist(),fov=round(float(np.degrees(2*np.arctan(.5*h/n))),7),
        hShift=round(1.-2*cx/w,8),shift=round(1.-2*cy/h,8),frame=[w,h])
def baseline(save=True):
    p=p48()
    dicts={i:historic(i,p if i==48 else rough(i,p,log=False),save=save)for i in [46,48,56]}
    (qa/'calibrationEast.json').write_text(json.dumps(dicts))
    return dicts
def epipolar(p,q):
    # With a planar architectural subject there is little benefit to a
    # virtual camera looking sideways. Parameterise each epipolar line by
    # its intersection with X=0 on the glass, preserving physical scale.
    e=(q[2]*p[:2]-p[2]*q[:2])/(q[2]-p[2])
    return e
def rectifyStrip(p,q,i,j,n=105,H=26.5,L=10.8):
    ex,ey=epipolar(p,q)
    X,A=np.meshgrid((np.arange(round(n*15.2),dtype='f')+.5)/n-7.6,
         H+bottom-(np.arange(round(n*(H-L)),dtype='f')+.5)/n)
    Y=A+(ey-A)*X/ex
    P,Q=take(p,image(i),X,Y,0.),take(q,image(j),X,Y,0.)
    return P,Q,X,Y
def contrast(a,tiles=(24,21)):
    y=cv.cvtColor(a,cv.COLOR_BGR2GRAY)
    equal=cv.createCLAHE(3.9,tiles).apply(y)
    soft=cv.GaussianBlur(equal,(3,3),.735)
    edge=cv.subtract(soft,cv.GaussianBlur(soft,(0,0),3.18),dtype=cv.CV_32F)
    edge=np.uint8(np.clip(127.5+105.*np.tanh(edge*.033),0.,255.))
    return np.dstack((equal,edge,soft))
def disparity(i,p,q,n=105,H=26.5,L=10.8,block=5,proof=False):
    a,b,x,y=rectifyStrip(p,q,i,47,n,H,L)
    A,B=contrast(a),contrast(b)
    disp=16*int(np.ceil(2.12*n/16))
    def sgm(A,B):
        win=block
        engine=cv.StereoSGBM_create(minDisparity=-round(.228*n),numDisparities=disp,
            blockSize=win,P1=3*5*win**2,P2=3*32*win**2,disp12MaxDiff=2,preFilterCap=37,
            uniquenessRatio=7,speckleWindowSize=18,speckleRange=2,mode=cv.STEREO_SGBM_MODE_SGBM_3WAY)
        return engine.compute(A,B).astype('f')/16
    d=sgm(A,B)
    r=sgm(B[:,::-1].copy(),A[:,::-1].copy())[:,::-1]
    U,V=np.indices(x.shape,dtype='f')
    xp=V-d
    dr=cv.remap(r,xp,U,cv.INTER_LINEAR)
    reliable=(np.abs(d-dr)<1.7)&(d>-.173*n)&(d<1.882*n)&(B.max(2)>2)&(a.max(2)>0)
    other=x-d/n
    depth=(d/n)/((q[0]-other)/q[2]-(p[0]-x)/p[2])
    X=x+(p[0]-x)*depth/p[2]
    Y=y+(p[1]-y)*depth/p[2]-bottom
    use=reliable&(depth>-.123)&(depth<1.071)
    store=None
    if proof:
        depthMap=cv.applyColorMap(np.uint8(np.clip((depth+.12)*224,0,255)),cv.COLORMAP_TURBO)
        depthMap[~use]=0
        cv.imwrite(str(qa/f'stereo{i}.jpg'),np.hstack([a,depthMap,b]),[1,96])
    print('dense',i,n,int(use.sum()),np.round(np.percentile(depth[use],[1,10,50,85,97]),4))
    return np.float32(np.stack([X,Y,depth],2)[use]),a[use]
def stereo(i,n=102,proof=False,H=26.5,L=10.73):
    p=priors()
    q=estimate47(p)
    V,C=disparity(i,p[i],q,n,H,L,proof=proof)
    np.savez(qa/f'dense{i}.npz',V=V,C=C)
def points(i):
    f=np.load(qa/f'dense{i}.npz')
    return f['V'].T
regions=[
 ('lower dark',0.,5.,1.48,3.4),('gable front',2.41,6.53,1.17,2.21),('upper dark',.04,9.43,2.51,2.051),
 ('crown',0.,24.2,2.147,.313),('disk',0.,18.2,1.32,1.32),('rim',0.,18.2,1.74,1.74),
 ('cap',.0,22.38,.649,.473),('base',.0,14.62,2.31,1.4),
 ('angel',4.,14.98,.568,.9),('bust',2.41,14.6,.5,.56),('return',5.113,15.,.54,.95),
 ('side',6.119,14.,.791,3.46),('reliefs',2.17,22.773,.745,.72),('drip',3.,23.66,1.99,1.56)
]
def stats(V):
    x,y,z=V
    for name,c,t,rx,ry in regions:
        r=z[((abs(x)-c)/rx)**2+((y-t)/ry)**2<1.]
        if len(r)<10:continue
        h,a=np.histogram(r,np.arange(-.141,1.122,.034))
        print(name,len(r),np.round(np.percentile(r,[12,36,50,72,91]),3),np.round(a[np.argmax(h)]+.017,3))

# Orthophotography in two strips. The camera centres are also exported
# for projection on non-planar mouldings. Work on the reference plane,
# never chain rescaled copies of a crop. The upper exposure stops short
# of the outer jambs, where the shorter lens provides coverage instead.
def exteriorPlates():
    ps=priors()
    entries={}
    def plate(top):
        w,h,low,high,source=(2048,2048,11.72,28.46,56) if top else (1024,2048,-1.12,14.18,48)
        p=ps[source]
        W,d=14.24,.17
        X,Y=np.meshgrid(((np.arange(w,dtype='f')+.5)/w-.5)*W,bottom+high-(np.arange(h,dtype='f')+.5)*(high-low)/h)
        F=take(p,image(source),X,Y,d)
        # Taper at the edge of the negative and match the shorter lens
        # locally. Its illuminated masonry is a little brighter here.
        if top:
            B=take(ps[48],image(48),X,Y,d)
            C=take(ps[46],image(46),X,Y,d)
            B=np.where((B.max(2)<2)[:,:,None],C,B)
            q=cv.distanceTransform(np.uint8(F.max(2)>1),cv.DIST_L2,5)
            a=(np.clip((q-6.)/33.,0.,1.))[:,:,None]
            F=F*a+B*(1.-a)*.887
        else:
            # The shaded lower rows are readable in the earlier plate.
            # The front of the sill is visible in 48 only.
            A=take(ps[46],image(46),X,Y,d)
            alpha=np.clip((Y-bottom-1.38)/.43,0,1)*np.clip((13.1+bottom-Y)/.59,0,1)
            alpha*=np.clip((cv.distanceTransform(np.uint8(A.max(2)>1),cv.DIST_L2,3)-4.)/21.,0.,1.)
            alpha*=np.clip((np.abs(X)-4.4)*3.,0.,1.)*.23+.29
            gain=1.+np.clip((bottom+9.03-Y)/1.5,0.,1.)*.571
            F=A*alpha[...,None]+F*(1.-alpha[...,None])*gain[...,None]
        F=np.uint8(np.clip(F,0,255))
        entries['upper' if top else 'lower']=dict(eye=(p[:3]-[0,bottom,0]).round(8).tolist(),width=W,d=d,low=low,high=high)
        return F
    full=np.hstack((plate(True),plate(False)))
    assert cv.imwrite(str(qa/'eastPlates.png'),full)
    here0=here.parents[2]/'web/europe/milan'
    (here0/'eastLens.json').write_text(json.dumps(entries,indent=2)+'\n')
    return full

def eastViews():
    ps=priors()
    ps[47]=estimate47(ps)
    ps[57]=rough(57,ps[48],log=False)
    cams={i:historic(i,p) for i,p in ps.items()}
    (here/'eastViews.json').write_text(json.dumps(cams,indent=2)+'\n')
    return cams

def verifyExterior():
    # No homography or alignment of screenshots after the fact. Test
    # raw displacements, including features outside the fitting points.
    # Measurements are in the width-1280 undistorted frame. The sample
    # deliberately excludes sky, other glazing and the temporary works.
    result=[]
    ps=priors()
    ps[57]=rough(57,ps[48],log=False);ps[47]=estimate47(ps)
    for i in [56,57,48,47]:
        p=ps[i]
        ref=cv.imread(str(qa/f'east{i}.jpg'))
        shot=cv.imread(str(root.parent/f'comparisons/raza{i}-model.jpg'))
        assert shot.shape==ref.shape and shot.shape[1]==1280
        cv.setRNGSeed(179)
        x,a=coords(ref)
        y,b=coords(shot)
        # KNN mutual matches only. Discard obstructions outside the
        # light independently of the displacement estimates.
        matcher=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=86))
        links=matcher.knnMatch(a,b,k=2)
        back=matcher.knnMatch(b,a,k=2)
        pairs=[(q.queryIdx,q.trainIdx)for q,r in links if q.distance<.76*r.distance and back[q.trainIdx][0].trainIdx==q.queryIdx]
        V=ray(np.r_[p[:9],0.],x,.146)
        X,Y=V[:,0],V[:,1]-bottom
        ok=(abs(X)<4.67)&(Y>.14)&(Y<22.09)&((Y<=16.45)|((Y-18.26)**2+X*X<3.98**2))
        l,r=np.array([(a,b)for a,b in pairs if ok[a]]).T
        e=np.linalg.norm(x[l]-y[r],axis=1)
        use=np.unique((np.floor(X[l]*2)+100*np.floor(Y[l]*2)).astype(int))
        output={'frame':i,'pairs':len(l),'halfMetreSquares':len(use),
            'median':round(float(np.median(e)),3),'p90':round(float(np.percentile(e,90)),3),
            'in5':int((e<=5.).sum()),'over15':int((e>15.).sum())}
        print(output)
        result.append(output)
    (qa/'eastDeviation.json').write_text(json.dumps(result,indent=2)+'\n')
    return result
