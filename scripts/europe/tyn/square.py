"""Street mosaic, Staroměstské náměstí east. From prague data cache."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'prague'))
from ortho import mosaic
from photos import Bake
from sources import MeshData,visible
import cv2,numpy as np,json
zdir=Path('../zvon')
box=(665,-185,775,-65)
step=.05
def imagery():
    I,valid=mosaic(box,step,reduced=1)
    cv2.imwrite(str(zdir/'aerial26.png'),I)
    print('2026',I.shape,valid.mean())
    nodes=json.loads(Path('nodes.json').read_text())
    data=MeshData();tex=Bake()
    try:
        for level,bias in [('core',1.7),('fine',.8),('detail',.12),('closeup',0.)]:
            tex.add(data.read,[n for n in nodes[level] if visible(n,box)],bias)
        A,y,sel=tex.overhead(*box[:2],step,2200,2400)
        np.save(zdir/'tiltY',y)
        cv2.imwrite(str(zdir/'tilt23.png'),A)
        print('2023',sel.mean())
    finally:
        tex.close();data.close()
A=np.array([742.21,-126.66])
normal=np.array([10.,30.59]);normal/=np.linalg.norm(normal)
out=np.r_[-normal[1],normal[0]]
def coord(x,z):
    P=np.column_stack([x,z])-A
    return np.column_stack([P@normal,P@out])
def patch(im,u,v):
    X=(A[0]-box[0]+normal[0]*u+out[0]*v)/step-.5
    Z=(A[1]-box[1]+normal[1]*u+out[1]*v)/step-.5
    return cv2.remap(im,X.astype('f4'),Z.astype('f4'),cv2.INTER_LINEAR)
def asset(name):return cv2.imread(str(zdir/(name+'.png')))
def guide(name,uv=(-56,-6,40,26),scale=.05):
    a,b,x,y=uv
    v,u=np.mgrid[b:y:scale,a:x:scale]
    P=patch(asset(name),u,v)
    cv2.imwrite(str(zdir/(name+'P.png')),P)
    return P
def variables(u,v):
    o=np.r_[777.05,-127.3]
    a=np.arctan(.313)
    v1=np.r_[np.cos(a),-np.sin(a)]
    v2=np.r_[np.sin(a),np.cos(a)]
    P=(A-o)+normal*u[:,None]+out*v[:,None]
    return np.column_stack((P@v1,P@v2))
def video():
    from school import w,fly,uv,aerial,geometry,rms,camera
    from scipy.optimize import least_squares
    shift=np.r_[180,195]
    pts=np.asarray(aerial-shift,'f')
    worlds=geometry(w)
    def gray(key):return cv2.imread(str(zdir/key),0)
    def step(I,J,p):
        opt=dict(winSize=(19,19),maxLevel=3,
            criteria=(cv2.TERM_CRITERIA_COUNT|cv2.TERM_CRITERIA_EPS,32,.005))
        next,status,_=cv2.calcOpticalFlowPyrLK(I,J,p,None,**opt)
        back,good,_=cv2.calcOpticalFlowPyrLK(J,I,next,None,**opt)
        return next,(status[:,0]==1)&(good[:,0]==1)&(np.linalg.norm(back-p,axis=1)<1.65)
    I=gray('../tyn/videos/l3_09.70s.jpg')
    p0=fly.copy()
    keep=np.ones(len(pts),bool)
    for index in range(19,9,-1):
        J=gray('l3-%02d.jpg'%index)
        pts,active=step(I,J,pts)
        keep &= active & (pts[:,1]>3)
        sample=keep.copy();I=J
        if sample.sum()<18:break
        def err(p):return uv(p,worlds)-shift-pts
        # Keep neighbouring tracking estimates close.
        guess=p0.copy();guess[4]-=.046
        def loss(p):return np.r_[err(p)[sample].ravel(),(p-guess)/[3,2,3,.031,.055,.024,37.,.037]]
        p0=least_squares(loss,guess,loss='soft_l1',f_scale=1.8).x
        yield index,J,p0,sample,pts.copy(),rms(err(p0)[sample]),camera(np.r_[p0[:6],p0[6]*1000/640,p0[7]],640,360)


base=Path(__file__).resolve().parent
def fronts():
    # Tower string courses and the actual centres of the 21 glazed
    # openings of no. 603. Read the installed models independently.
    root=base.parents[2]/'web/europe/prague'
    db=json.loads((root/'stoneBell/survey.json').read_text())
    a=np.arctan2(5.1,10.85)
    corners=np.array([[0.,z] for z in db['windows'][0]]+[[0.,11.99]])
    W=[737.35,-145.6]+corners@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
    X=variables(*coord(*W.T).T)
    bell=np.array([[x[0],y,x[1]] for y in db['bands'][:2] for x in X])
    sr=json.loads((root/'southRow/stations.json').read_text())
    t0,t1=np.array(sr['points'][:2])
    h=(t1-t0)/np.linalg.norm(t1-t0)
    W=t0+np.array(sr['axes'][0])[:,None]*h+sr['offset'][0]*np.r_[-h[1],h[0]]
    X=variables(*coord(*W.T).T)
    south=np.array([[x[0],y,x[1]] for y in sr['levels'][:3] for x in X])
    lights=np.array([[742.21,-126.66],[747.26,-111.38],[752.20,-96.07]])
    X=variables(*coord(*lights.T).T)
    lamps=np.c_[X[:,0],np.r_[7.41578,7.78718,8.11705]+4.101,X[:,1]]
    marks=np.array([
       [285,469],[401,476],[517,481],[614,487],
       [268,247],[384,253],[502,261],[605,266],
       [1551,247],[1645,253],[1736,261],[1859,272],[1951,279],[2054,288],[2152,295],
       [1546,379],[1642,386],[1729,399],[1852,407],[1944,415],[2043,427],[2146,434],
       [1541,539],[1634,548],[1722,557],[1841,568],[1934,582],[2031,589],[2127,598],
       [841,666],[1453,727],[2110,777]])/4.
    return np.vstack((bell,south,lamps)),marks
def ground(U,V):
    grid=np.array(json.loads((zdir/'grade.json').read_text()),dtype='f')
    return cv2.remap(grid, np.float32((U+55)*4),np.float32((V+5)*4),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def ortho():
    from school import uv
    V,U=np.mgrid[3.:18.:.05,-24.:35.:.05]
    X=variables(U.ravel(),V.ravel())
    D=np.c_[X[:,0],ground(U,V).ravel(),X[:,1]]
    runs=[]
    for i,I,p,s,marks,e,q in video():
        fc=cv2.imread(str(zdir/('l3-%02d.jpg'%i)))
        W=(uv(p,D)-[180,195]).reshape(*U.shape,2).astype('f')
        R=cv2.remap(fc,W,None,cv2.INTER_LINEAR)
        cv2.imwrite(str(zdir/('top%02d.jpg'%i)),R)
        runs.append(R)
        if i in [13,10]:print(i,q)
    avg=np.median(np.stack(runs),axis=0).astype('u1')
    cv2.imwrite(str(zdir/'topAll.jpg'),avg)
    return avg
def stripes(im,dx=0,dy=0):
    # Matched pairs of opposite edges, 1.20 m apart. Suppress
    # the image centre and moving pedestrians with median pooling.
    cols=np.arange(-3,7)
    expected=np.round(416.+108.1*cols).astype(int)+dx
    s=im[72+dy:244+dy].astype(float)
    sm=cv2.GaussianBlur(s,(0,0),2.18,sigmaY=2.18)
    gr=cv2.Sobel(sm,cv2.CV_64F,1,0,ksize=3,scale=.125)
    pairs=np.minimum(-np.roll(gr,12,axis=1),np.roll(gr,-12,axis=1))
    d=np.median(pairs,axis=0)
    res=[]
    for i in expected:
        r=d[i-40:i+41]
        at=np.argmax(r)
        a=np.arange(len(r))
        q=r.clip(0)**2*(abs(a-at)<8)
        x=np.dot(q,a-40)/max(q.sum(),1e-9)+i-dx
        res.append([x,r[at]])
    return np.array(res)


def refined():
    from school import w,uv,geometry,rms,camera
    from scipy.optimize import least_squares
    center=np.r_[180.,195.]
    X,M=fronts()
    A=np.concatenate([geometry(w),X])
    V,U=np.mgrid[3.:18.:.05,-24.:35.:.05]
    H=variables(U.ravel(),V.ravel())
    D=np.c_[H[:,0],ground(U,V).ravel(),H[:,1]]
    def warp(frame,pose):
        W=(uv(pose,D)-center).reshape(*U.shape,2).astype('f')
        return cv2.remap(frame,W,None,cv2.INTER_LINEAR)
    base={}
    for i,I,p,s,marks,e,q in video():base[i]=I,p,s,marks,e,q
    def link(frame,other,track,mask):
        opt=dict(winSize=(21,21),maxLevel=3,
            criteria=(cv2.TERM_CRITERIA_COUNT|cv2.TERM_CRITERIA_EPS,32,.005))
        Y,ok,_=cv2.calcOpticalFlowPyrLK(frame,other,track,None,**opt)
        back,w,_=cv2.calcOpticalFlowPyrLK(other,frame,Y,None,**opt)
        ok=mask&(ok[:,0]==1)&(w[:,0]==1)&(np.linalg.norm(back-track,axis=1)<1.35)&(Y[:,1]>4)&(Y[:,1]<354)
        return Y,ok
    tracks={13:(M.astype('f'),np.ones(len(M),bool))}
    for d in (-1,1):
        i=13
        while i+d in base:
            tracks[i+d]=link(base[i][0],base[i+d][0],*tracks[i])
            i+=d
    # The residuals on the pavement refer to physical metres in the
    # rectified frame. Keep six lines out of the optical fit.
    cols=np.arange(-2,7)
    sample=np.array([0,4,8])
    hold=np.setdiff1d(np.arange(len(cols)),sample)
    expected=-3.206+cols*5.405
    def study(p,I):
        lines=stripes(warp(I,p))[1:]
        return (lines[:,0]-480)*.05-expected,lines[:,1]
    ids=range(10,16)
    obs=[]
    for i in ids:
        I,p,s,marks,e,q=base[i]
        tr,tk=tracks[i]
        obs.append((I,p,np.r_[s,tk],np.vstack([marks,tr])))
    # A single optical centre and a single focal length for the
    # uncut pan. Only pitch, bearing and roll change per image.
    def camera_at(v,j):return np.r_[v[:3],v[4+j*3:7+j*3],v[3],0.]
    def error(v,j):
        I,p,mask,T=obs[j]
        return (uv(camera_at(v,j),A)-center-T)[mask]
    start=np.r_[obs[3][1][:3],obs[3][1][6],np.concatenate([r[1][3:6] for r in obs])]
    def loss(v,anchors):
        out=[error(v,j).ravel() for j in range(len(obs))]
        for j,W,T in anchors:
            out.append((uv(camera_at(v,j),W)-T).ravel()*4.06)
        return np.concatenate(out)
    def solve(v,anchors):
        return least_squares(loss,v,args=(anchors,),loss='soft_l1',f_scale=2.2,x_scale='jac',ftol=1e-8).x
    fit=solve(start,[])
    v=fit.copy()
    for _ in range(3):
        anchors=[]
        for j in range(0,len(obs),2):
            I=obs[j][0]
            k=camera_at(v,j)
            d,g=study(k,I)
            assert g[sample].min()>.5
            U1=expected[sample]
            V1=np.full_like(U1,10.8)
            def course(a):
                P=variables(a,V1)
                return np.c_[P[:,0],ground(a,V1).ravel(),P[:,1]]
            anchors.append((j,course(U1),uv(k,course(U1+d[sample]))))
        v=solve(v,anchors)
    for j,i in enumerate(ids):
        I,_,mask,_=obs[j]
        k=camera_at(v,j)
        use=sample if j%2==0 else sample[:0]
        before=study(camera_at(fit,j),I)[0]
        residual,g=study(k,I)
        check=hold if j%2==0 else np.arange(len(cols))
        assert g[check].min()>.5
        actual=camera(np.r_[k[:6],k[6]*1000/640,k[7]],640,360)
        info={'time':i/2,'anchors':int(sum(mask)),'rms':round(float(rms(error(v,j))),3),
              'lines':(cols[use]).tolist(),'check':cols[check].tolist(),
              'before':before[check].round(4).tolist(),'after':residual[check].round(4).tolist()}
        print(i,len(use),len(check),info['rms'],np.round(np.median(abs(before[check])),3),np.round(np.median(abs(residual[check])),3),residual[check].round(3))
        cv2.imwrite(str(zdir/('fit%02d.jpg'%i)),warp(cv2.imread(str(zdir/('l3-%02d.jpg'%i))),k))
        yield {'projection':actual,**info}

def register():
    # Source frames from the licensed player stay in the local study.
    # Only the cameras and numerical checks are distributed.
    a,b=[stripes(asset(k+'P').mean(axis=2),640,180)[1:,0] for k in ['aerial26','tilt23']]
    assert np.max(abs(a-b))<2.6
    assert np.max(abs(a-(480.-3.206*20+np.arange(-2,7)*108.1)))<1.3
    rows=list(refined())
    residual=lambda name:np.abs(np.concatenate([row[name] for row in rows]))
    print('longitudinal median before',np.median(residual('before')),'m')
    print('after',np.median(residual('after')),'max',max(residual('after')),'m')
    print('aerial offset across two surveys',np.median(abs(a-b))*.05,'m')
    assert residual('after').shape==(45,)
    assert np.median(residual('after'))<.09 and max(residual('after'))<.4
    (base/'square.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')

def rect95():
    import bell
    bell.source=zdir
    from bell import local,C,read,projective
    image=read(2)
    # First pass: the extended façade camera (see bell.py). The surface
    # is far below the tie points. Apply a second, ground-only correction
    # measured on this oblique projection rather than moving the walls.
    # North-west, north-east and two intersections on the road side.
    # The two circular covers and a corner drain are independent features.
    def uvb(U,V):
        X=A+U[...,None]*normal+V[...,None]*out
        K=np.concatenate((X[...,:1],ground(U,V)[...,None],X[...,1:]),axis=2)
        return projective(2,image,local(K))
    anchors=np.array([
        [-3.206,4.55,1023,231],[2.199,4.55,1280,224],
        [-3.206,12.012,1040,615],[2.199,12.012,1296,615],
        [2.199,16.55,1325,848],[7.604,16.55,1556,842],
        [2.199,17.65,1331,904],[7.604,17.65,1568,901],
        [-.847,8.72,1151,432],[-2.63,6.84,1065,336]])
    H,_=cv2.findHomography(anchors[:,:2],anchors[:,2:])
    print('projection error',np.round(cv2.perspectiveTransform(anchors[:,:2][None],H)[0]-anchors[:,2:],1))
    def groundImage(U,V):
        pos=cv2.perspectiveTransform(np.stack((U,V),axis=2),H)
        return uvb(pos[:,:,0]*.02-22,pos[:,:,1]*.02+3)
    V,U=np.mgrid[8:21:.01,-4:9:.01]
    cv2.imwrite(str(zdir/'sample95.jpg'),groundImage(U,V))
    return groundImage
def terrace_light():
    import subprocess
    path=zdir/'cafe.f32'
    subprocess.run(['node',str(base/'terrace.cjs'),str(path)],check=True)
    geom=np.fromfile(path,dtype='f').reshape(-1,3,3)
    U,V,H=geom[:,:,1],geom[:,:,0],geom[:,:,2].clip(.0)
    # Cosine-weighted hemisphere integrated from the actual low meshes.
    # Project each triangle onto the courtyard at 64 by 46.5 px per m.
    Y,X=512,1536
    diffuse=np.zeros((Y,X),np.float32)
    from math import sin,cos
    for i in range(48):
        angle=i*np.pi*(3.-np.sqrt(5.))
        s=(i+.5)/48
        distance=np.sqrt(s/(1.-s))
        # Limit the far horizon. The rest of the streets have their
        # own registered colour values and some baked-in shade.
        dx=cos(angle)*min(2.51,distance)
        dy=sin(angle)*min(2.51,distance)
        a=U+H*dx
        b=V+H*dy
        p=np.stack([(a+16)*64,(b+40.5)*512/11.],axis=-1)
        image=np.zeros((Y,X),np.uint8)
        sub=np.int32(np.rint(p*8))
        mask=(p[:,:,0].max(1)>0)&(p[:,:,0].min(1)<X)&(p[:,:,1].max(1)>0)&(p[:,:,1].min(1)<Y)
        for tri in sub[mask]:
            cv2.fillConvexPoly(image,tri,255,shift=3)
        diffuse+=image/(48.*255.)
    diffuse=cv2.GaussianBlur(diffuse,(0,0),1.426)
    # Keep indirect light under an opaque awning.
    amount=np.uint8(np.maximum(.213,1.-.913*np.power(diffuse,.88))*255.)
    cv2.imwrite(str(zdir/'cafeShade.png'),amount)
    return amount
def stones():
    pt=rect95()
    def sample(u,v,w,h,sx,sy,slant=0.):
        y,x=np.indices((sy,sx),dtype='f')
        a=(x+.5)*(w/sx)
        b=(y+.5)*(h/sy)
        im=pt(u+a+slant*b,v+b).astype('f')
        assert im.min()>1, 'sample extends outside photograph'
        print('min',im.min(),'mean',np.round(im.mean(axis=(0,1)),1),'std',round(float(im.mean(2).std()),1))
        return im
    # Five blocks in one 1536 x 512 row. Preserve diffuse colour,
    # normalise low-frequency shade at the edge of the building,
    # place the seams of the street inside the mortar joints.
    mosaic=np.zeros((512,1536,3),np.uint8)
    def pack(x,patch):
        value=patch.mean(2)
        g=cv2.GaussianBlur(value,(0,0),21)
        sharp=cv2.GaussianBlur(value,(0,0),1.22)
        stone=patch/(g[:,:,None]+.5)*128.+(value-sharp)[:,:,None]*.701
        if x==768:
            # The smallest road tile is ~0.17 m across (17.8 courses
            # across 3.024 m). Four surveyed lines at each end constrain
            # the shear and changing strip width. Register 15 columns
            # between dark vertical joints and taper the transverse cut.
            j,i=np.indices((248,248),dtype='f')
            fit=j/247.
            first=18.7-5.05*fit
            last=230.8+5.2*fit
            block=cv2.remap(stone,(first+(i+.5)/248*(last-first)).astype('f'),j,cv2.INTER_CUBIC)
            block=cv2.resize(block,(248,278),interpolation=cv2.INTER_CUBIC)
            alpha=np.sin(.5*np.pi*(np.arange(30)+.5)/30.)[:,None,None]**2
            block[:30]=block[:30]*alpha+block[248:]*(1.-alpha)
            # Keep the same order of the joints through the repetition.
            # Use a different longitudinal starting position per strip.
            a=block[:248]
            box=np.concatenate([a,np.roll(a,113,axis=0)],axis=1)
            box=np.concatenate([box,box],axis=0)
        else:
            # The individual stones are irregular. Use the interior of
            # one real field, avoiding four-way reflections at a corner.
            L=int(stone.shape[1]*2)
            patch=cv2.resize(stone,(L+24,524),interpolation=cv2.INTER_CUBIC)
            blend=np.sin(.5*np.pi*(np.arange(24)+.5)/24.)[None,:,None]**2
            patch[:,:24]=patch[:,:24]*blend+patch[:,L:]*(1.-blend)
            patch=patch[:,:L]
            blend=np.sin(.5*np.pi*(np.arange(28)+.5)/28.)[:,None,None]**2
            patch[:28]=patch[:28]*blend+patch[496:]*(1.-blend)
            box=patch[:496]
        box=np.pad(box,((8,8),(8,8),(0,0)),'wrap')
        mosaic[:,x:x+box.shape[1]]=box.clip(0,255).astype('u1')
    pack(0,sample(3.097,13.396,3.168,2.924,248,248))
    pack(512,sample(1.758,12.042,.887,4.132,120,248,.026))
    pack(768,sample(4.595,18.3,2.889,1.454,248,248,-.185))
    for j,patch in enumerate((sample(-1.423,8.037,1.054,.989,240,240),sample(-.039,17.429,.734,.449,240,240))):
        mosaic[j*256:j*256+256,1280:]=np.pad(patch,((8,8),(8,8),(0,0)),'edge')
    path=base.parents[2]/'web/europe/fabric/eastSquare.webp'
    shade=terrace_light()
    cv2.imwrite(str(path),np.dstack((mosaic,shade)),[cv2.IMWRITE_WEBP_QUALITY,97])
    cv2.imwrite(str(zdir/'chip.png'),mosaic)

if __name__=='__main__':
    import subprocess
    zdir.mkdir(exist_ok=True,parents=True)
    if 'imagery' in sys.argv:
        imagery()
        for name in ('aerial26','tilt23'):guide(name)
    else:
        subprocess.run(['node',str(base/'square-terrain.mjs')],check=True)
        if 'stones' in sys.argv:stones()
        else:register()
