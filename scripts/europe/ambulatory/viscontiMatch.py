"""Cross-fit the individual glass plates to one physical frame.
Keep the out-of-sample photographs separate from the image bake.
"""
from visconti import *
def coords(f):
    q=cv.cvtColor(f,cv.COLOR_BGR2GRAY)
    q=cv.createCLAHE(2.,(13,13)).apply(q)
    sift=cv.SIFT_create(nfeatures=16800,contrastThreshold=.029,edgeThreshold=13)
    k,d=sift.detectAndCompute(q,None)
    return np.array([p.pt for p in k]),np.sqrt(d/(np.sum(d,axis=1,keepdims=True)+1e-6))
def find(i,j,methods=.74):
    src=image(i,1900);B=image(j,2200)
    a,X=coords(src);b,Y=coords(B)
    matcher=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=92))
    m=matcher.knnMatch(X,Y,k=2)
    pair=np.array([(p.queryIdx,p.trainIdx)for p,q in m if p.distance<methods*q.distance])
    print('tentative',i,len(pair))
    if not len(pair)>10:return
    A,B=a[pair[:,0]],b[pair[:,1]]
    H,mask=cv.findHomography(A,B,cv.USAC_MAGSAC,6.,maxIters=10000)
    if H is None:return
    m=mask.ravel()>0
    e=lambda H:np.linalg.norm(proj(H,A[m])-B[m],axis=1)
    print('inliers',m.sum(),'median',round(np.median(e(H)),2),'range',np.percentile(B[m],[0,100],axis=0).round(1).flatten())
    sh=src.shape
    print('quadrilateral',np.round(proj(H,[[0,0],[sh[1],0],[sh[1],sh[0]],[0,sh[0]]])*1280/2200,2).astype(float).ravel())
    np.savez(qa/f'pair{i}-{j}.npz',H=H,A=A,B=B,m=m)
    return H
if __name__=='__main__':
    cv.setRNGSeed(419)
    for i in map(int,sys.argv[2:]):find(i,62)
from dedication import ray
def cam62():
    return calibrate(samples(seed,image(62)),log=False)
def warp2(i,j=62):
    return np.load(qa/f'pair{i}-{j}.npz')
def pre61():
    # Four approximate corners in a 752 px inspection copy.
    return cv.getPerspectiveTransform(
        np.float32([[-width/2,0],[width/2,0],[width/2,12.86],[-width/2,12.86]]),
        np.float32([[133,994],[525,947],[512,315],[197,449]])*1280/752)
def convert(i,xy,p,forward=True):
    if isinstance(p,dict):
        a,b=p['src'],p['tgt']
        return proj(a if forward else b,xy)
    if forward:
        return project(p,np.c_[xy[:,0],xy[:,1]+bottom,np.full(len(xy),glass)])
    return ray(p,xy,glass)[:,:2]-[0,bottom]
def source(i,X,Y,p=None):
    f=image(i)
    a=np.stack((X,Y),-1).reshape(-1,2)
    if p is None and i==61:
        q=proj(pre61(),a)
    elif p is None:
        q=proj(np.linalg.inv(warp2(i)['H']),(convert(62,a,cam62())+.5)*(2200./1280.)-.5)
        q=(q+.5)*1280./1900.-.5
    else:
        q=convert(i,a,p)
    m=(q+.5)*(f.shape[1]/1280)-.5
    a=cv.remap(f,m.astype('f').reshape(*X.shape,2),None,cv.INTER_LANCZOS4)
    return a,q.reshape(*X.shape,2)
def fly(i,w=1030,y=23.7,lo=0,p=None):
    h=round(w/width*(y-lo))
    Y,X=np.indices((h,w),dtype='f')
    X=(X+.5)*width/w-width/2
    Y=y-(Y+.5)*(y-lo)/h
    f,c=source(i,X,Y,p)
    return f,c
def normMatch(a,b,ratio=.745,lim=123.,pixel=1.):
    u,A=coords(a);v,B=coords(b)
    mat=cv.FlannBasedMatcher(dict(algorithm=1,trees=6),dict(checks=115))
    ms=mat.knnMatch(A,B,k=2)
    pairs=np.array([(p.queryIdx,p.trainIdx)for p,q in ms if p.distance<ratio*q.distance])
    u,v=u[pairs[:,0]],v[pairs[:,1]]
    m=np.linalg.norm(u-v,axis=1)<lim*pixel
    return u[m],v[m]
def sampleAt(c,xy):
    return cv.remap(c.astype('f'),np.float32(xy[:,None,:]),None,cv.INTER_LINEAR).reshape(-1,2)
def run61(w=1310,p=None):
    cv.setRNGSeed(204)
    a,u=fly(61,w,p=p);b,v=fly(62,w,p=cam62())
    cv.imwrite(str(qa/'pre61.jpg'),cv.resize(a,(555,1370),interpolation=cv.INTER_AREA))
    I,J=normMatch(a,b,.82,83)
    di=(I-J)*width/w
    H,mask=cv.findHomography(I,J,cv.USAC_MAGSAC,4.,maxIters=10000)
    m=mask.ravel()>0
    print('61 | accepted',len(I),m.sum(),np.round(np.median(abs(di),0),4))
    print('dy,dx per m with sample size')
    ids=23.7-J[:,1]*width/w
    for y in np.arange(0,24,2.):
        m=(ids>=y)&(ids<=y+2)
        if not m.any():continue
        print(int(y),m.sum(),np.round(np.percentile(di[m],[25,50,75],0).T.flatten(),3))
    a=sampleAt(u,I);b=sampleAt(v,J)
    np.savez(qa/'flight61.npz',A=a,B=b)
    return a,b
def solveScene(i,A,B,K,D=glass,skip=None,log=True,mask=None,prior=None):
    # A and B coordinates at 1280 px across the long/short edge as photographed.
    pic=image(i,1280)
    X=ray(K,B,glass)
    X[:,2]=D
    ix=np.arange(len(X))
    fit=np.ones(len(X),bool) if mask is None else mask.copy()
    fit &= (abs(X[:,0])<4.69)&(X[:,1]>=bottom+.126)
    keep=ix%5!=2
    fit &=keep
    uvw=pic.shape[1]
    # Long-focus (portrait) and wide angle (landscape) negatives from
    # the G3 have different long axes. The equivalent focal of the T10
    # fixes very little in an isolated plate. Prefer a weak prior.
    ff={61:23/13,63:20/17.3,151:56/35.,152:38/35.,154:103/26.,69:132/17.3}
    F=uvw*ff[i]
    centre=np.array(pic.shape[:2][::-1])*.5
    cam=np.array([[F,0,centre[0]],[0,F,centre[1]],[0,0,1.]])
    ok,rot,t=cv.solvePnP(X[fit].copy(),A[fit].astype(float),cam,np.zeros(5))
    M=cv.Rodrigues(rot)[0].T @np.diag([1.,-1.,-1.])
    raw=-cv.Rodrigues(rot)[0].T@t.ravel()
    r=Rotation.from_matrix(M).as_euler('YXZ')
    init=np.r_[raw,r,F,centre,0.]
    if prior is not None:init=prior
    if log:print(i,'init',init.round(4))
    def objective(p):
        return project(p,X)-A
    def errors(p):return np.linalg.norm(objective(p),axis=1)
    spread=np.r_[1.09,.148,1.061,.202,.156,.048,F*.056,19.,25.,.049]
    if i==154:spread=np.r_[2.3,.36,1.62,.28,.21,.067,F*.105,56.,54.,.06]
    rough=init.copy();rough[1]=1.573
    def optimize(start,m,loss,scale):
        def obj(p):return np.r_[objective(p)[m].ravel(),2.5*(p-rough)/spread]
        return least_squares(obj,start,loss=loss,x_scale='jac',f_scale=scale).x
    p=optimize(init,fit,'soft_l1',2.7)
    for C in [11.,5.,3.5]:
        m=fit&(errors(p)<C)
        if m.sum()<14:break
        p=optimize(p,m,'soft_l1',1.09)
    med=lambda a:np.round(np.percentile(a,[10,50,90]),3)
    if log:
        print('final',p.round(6),'train/test n.',fit.sum(),(~keep).sum())
        print('train/test q.',med(errors(p)[fit]),med(errors(p)[~keep]))
        for j in range(12):
            f=(abs(X[:,0])<4.78)&(X[:,1]>=bottom+j*1.2)&(X[:,1]<bottom+j*1.2+1.2)
            if f.sum()<5:continue
            print(j,len(X[f]),np.median(objective(p)[f],0).round(2),med(errors(p)[f]))
    return p
def solve(i,log=True):
    if i==61:
        f=np.load(qa/'flight61.npz');A,B=f['A'],f['B']
    else:
        d=warp2(i)
        A=(d['A'][d['m']]+.5)*1280/1900-.5;B=(d['B'][d['m']]+.5)*1280/2200-.5
    K=cam62()
    X=ray(K,B,glass)
    mask=None
    if i in [61]:mask=(X[:,1]>bottom+1.28)&(X[:,1]<bottom+13.2)
    p=solveScene(i,A,B,K,mask=mask,log=log)
    return p
def refineDepth(cam,p,a,b):
    # Fit a single depth between the two rays for diagnosis only.
    base=ray(p,b,glass)
    v=(p[:3]-base)/(p[2]-glass)
    t=np.zeros(len(a))
    for _ in range(4):
        q=project(cam,base+t[:,None]*v)
        u=project(cam,base+(t[:,None]+.008)*v)-q
        t+=.008*np.sum((a-q)*u,1)/np.sum(u*u,1).clip(.0001)
    e=np.linalg.norm(a-project(cam,base+t[:,None]*v),axis=1)
    return np.c_[base+t[:,None]*v,t,e]
def openPanes(p,q,log=True):
    # The bottom row is held out of the oblique glass registration.
    # Intersections with the reference plane are just the initial depth.
    # Duplicate keypoints differ only in SIFT orientation. Count them once.
    D=warp2(61)
    d=np.load(qa/'flight61.npz')
    a=np.r_[d['A'],(D['A'][D['m']]+.5)*1280/1900-.5]
    b=np.r_[d['B'],(D['B'][D['m']]+.5)*1280/2200-.5]
    mask=np.unique(np.rint(b),axis=0,return_index=True)[1]
    X=refineDepth(q,p,a[mask],b[mask])
    c=(X[:,0]/width+.5)*12
    h=X[:,1]-bottom
    m=(h>.026)&(h<1.156)&(c>0)&(c<12)&(X[:,4]<2.66)
    inside=m&(c>=2)&(c<10)
    outside=m&~inside
    trial=np.arange(len(X))%5==1
    def slope(set_):
        z=X[set_,3];y=h[set_]
        return least_squares(lambda p:(p[0]*y+p[1]-z)*100,[.44,.02],loss='soft_l1',f_scale=.63).x
    st=slope(inside&~trial)
    if log:
        for j in range(12):
            t=m&(c>=j)&(c<j+1)
            a,b=slope(t)
            print('wing',j+1,t.sum(),np.round([a,b,np.rad2deg(np.arctan(a))],4))
        for n,set_ in [('centre fit',inside&~trial),('centre held',inside&trial),('outer fixed',outside)]:
            err=X[set_,3]
            if n!='outer fixed':err-=st[0]*h[set_]+st[1]
            print(n,set_.sum(),'median/RMS/max (mm)',np.round([np.median(abs(err))*1e3,R(err)*1e3,np.max(abs(err))*1e3],3))
        print(st.round(7),'angle',round(np.rad2deg(np.arctan(st[0])),3))
    return st
from dedication import frame as orientation,datum
def threeCamera(p,size,r=10):
    w,h=size
    M=orientation@Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    eye=orientation@p[:3]+datum
    F=p[6];cx,cy=p[7:9]
    return dict(eye=eye.round(7).tolist(),target=(eye-r*M[:,2]).round(7).tolist(),
        up=M[:,1].round(8).tolist(),fov=round(np.degrees(2*np.arctan(.5*h/F)),7),
        hShift=round(1-2*cx/w,8),shift=round(1-2*cy/h,8))
def refCam(i,p,w=1280):
    f=image(i)
    h=round(w*f.shape[0]/f.shape[1]);size=(w,h)
    t=threeCamera(p,np.array([1280,1280.*f.shape[0]/f.shape[1]]))
    C=np.array([[p[6],0,p[7]],[0,p[6],p[8]],[0,0,1.]])
    K=C.copy();K[:2]*=w/1280
    C[:2]*=f.shape[1]/1280
    A=cv.initUndistortRectifyMap(C,np.r_[p[9],0.,0.,0.],None,K,size,cv.CV_32FC2)[0]
    a=cv.remap(f,A,None,cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    cv.imwrite(str(qa/f'camera{i}.jpg'),a,[1,96])
    return t
def cameras():
    a={i:refCam(i,(solve(i,False) if i==61 else companion(False) if i==63 else cam62()))for i in [61,62,63]}
    print(json.dumps(a,ensure_ascii=False)[:92])
    (qa/'p.json').write_text(json.dumps(a))
    return a
def companion(log=True):
    # These two files are only 3 seconds apart. The photographer was
    # standing near the timber screen, behind which the camera cannot
    # retreat. Constrain the otherwise poorly determined depth.
    p=cam62()
    z=warp2(63)
    a=(z['A'][z['m']]+.5)*1280/1900-.5
    b=(z['B'][z['m']]+.5)*1280/2200-.5
    X=ray(p,b,glass)
    # The fit of the companion uses features only on fixed glass,
    # well clear of the large jambs. Leave every fifth position out.
    good=(np.abs(X[:,0])<4.677)&(X[:,1]>bottom+1.254)
    train=good&(np.arange(len(X))%5!=0)
    check=good&~train
    prior=np.r_[p[:3],.015,.748,.008,p[6]*20/14,644.,485.,.002]
    sd=np.r_[.063,.064,.062,.052,.113,.034,48.,30.,43.,.026]
    def loss(q):
        return np.r_[(project(q,X[train])-a[train]).ravel(),(q-prior)*5/sd]
    q=least_squares(loss,prior,loss='soft_l1',f_scale=1.84,x_scale='jac').x
    if log:
        print(q.round(6))
        for m in [train,check]:
            e=np.linalg.norm(project(q,X[m])-a[m],axis=1)
            print('fixed',int(m.sum()),R(e),np.median(e),np.percentile(e,95))
    return q
