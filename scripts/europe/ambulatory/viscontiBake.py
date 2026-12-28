"""Bake a two-sided photographic window for the interactive tour.
All the working plates produced by this file live in the study directory.
"""
from viscontiRose import *
def smooth(t):
    q=np.clip(t,0.,1.)
    return q*q*(3.-2*q)
def blend(base,f,mask):
    return (base.astype('f')+(f.astype('f')-base)*np.expand_dims(mask,-1)).clip(0,255).astype('u1')
def overlap(f,c):
    # Never let the border of an original print darken a neighbour.
    h,w=f.shape[:2]
    return smooth(np.minimum.reduce([c[:,:,0],w-1-c[:,:,0],c[:,:,1],h-1-c[:,:,1]])/32.)
def flatSource(i,p,x,y,slope):
    # Photograph 61 resolves 8 tilted panels. Photographs 62,63 show
    # the same state taken a few minutes later. Store the surface of
    # each panel as if shut so it can pivot about its own sill.
    d=(np.abs(x)<width/3)&(y<=1.2)
    t=np.arctan(slope[0])
    scale=np.cos(t)
    Y=np.where(d,y*scale,y)
    X=np.stack([x,Y+bottom,np.where(d,glass+slope[1]+Y*slope[0],glass)],-1)
    X=X.reshape(-1,3)
    uv=project(p,X)
    if i!=62:
        uv=proj(np.linalg.inv(warp2(i)['H']),(uv+.5)*2200./1280.-.5)
        uv=(uv+.5)*1280/1900.-.5
    return np.float32(uv.reshape(*x.shape,2))
def plate0(i,w=2304,h=4096,yHi=13.8):
    p=cam62();s=openPanes(p,solve(61,False),False)
    rows=round(h*yHi/23.7)
    f=image(i)
    r=np.empty((rows,w,3),'u1')
    alpha=np.empty((rows,w),'f')
    for y0 in range(0,rows,140):
        seg=np.s_[y0:y0+140]
        Y,X=np.indices(r[seg].shape[:2],dtype='f')
        x=(X+.5)*width/w-width*.5
        y=(rows-y0-Y-.5)*23.7/h
        q=flatSource(i,p,x,y,s)
        m=(q+.5)*f.shape[1]/1280-.5
        r[seg]=cv.remap(f,m,None,cv.INTER_LANCZOS4)
        alpha[seg]=overlap(f,m)
    return r,alpha
def prepBody(i,w=2304,h=4096):
    a,m=plate0(i,w,h)
    cv.imwrite(str(qa/f'pan{i}.png'),a,[16,1])
    cv.imwrite(str(qa/f'alpha{i}.png'),np.uint8(m*255))
    small=cv.resize(a,(w//3,a.shape[0]//3),interpolation=cv.INTER_AREA)
    cv.imwrite(str(qa/f'b{i}.jpg'),small,[1,94])
def readbody(i):
    return cv.imread(str(qa/f'pan{i}.png')),cv.imread(str(qa/f'alpha{i}.png'),0)/np.float32(255.)
def registerBody(i,log=True):
    # Fit local offsets in common atlas pixels. Pull only from the
    # corresponding aperture. Never borrow a picture from another light.
    a,alpha=readbody(i)
    b,_=readbody(62)
    keepMask=np.uint8(alpha>.9)
    x,y,w,h=cv.boundingRect(keepMask)
    I,J=normMatch(a[y:y+h,x:x+w],b[y:y+h,x:x+w],.8195,57)
    I+=np.array([x,y]);J+=np.array([x,y])
    # Give each rounded pixel one vote.
    f=np.unique(np.rint(J),return_index=True,axis=0)[1]
    I=I[f];J=J[f]
    A=np.zeros((len(a),a.shape[1],2),'f')
    score=np.zeros(a.shape[:2],'f')
    for k in range(12):
        for row in [0,1]:
            # The 2007 photograph and the 2018 pair have different sash
            # positions, hence no smoothing across the first horizontal.
            cut=len(a)-207
            t,h=(cut,207) if row==0 else (0,cut)
            x=k*192
            m=(J[:,0]>x+4)&(J[:,0]<x+188)&(J[:,1]>t+1)&(J[:,1]<t+h-2)
            if m.sum()<7:continue
            U=I[m];V=J[m]
            off=np.array([x,t])
            q=(V[:,1]*.013+V[:,0]*.495).astype('i')%5
            train=q!=0
            def robust(m):
                # Use stratified local fits, allowing the two sides of a
                # movable sash to have independent image-space transforms.
                f=V[m]-off
                f=np.stack([f[:,0],f[:,1],np.ones(len(f))],axis=-1)
                diff=(U-V)[m]
                weights=np.ones(len(f))
                for _ in range(5):
                    cof=f.T*weights
                    B=np.linalg.solve(cof@f+np.diag([7400,3600,.083]),cof@diff)
                    err=np.linalg.norm(diff-f@B,axis=1)
                    weights=1./(1.+(err/1.85)**2)
                return B
            if train.sum()<5:continue
            B=robust(train)
            d=(V-off)@B[:2]+B[2]
            good=np.linalg.norm(d-U+V,axis=1)<7.
            if (good&train).sum()<5:continue
            B=robust(good&train)
            d=(V-off)@B[:2]+B[2]
            # A gentle residual profile above the transom accounts for
            # lens distortion and the small bends in a pane.
            delta=(U-V-d)
            wt=(train&good).astype(float)
            xx=np.c_[np.arange(0,h,7.),np.zeros(len(np.arange(0,h,7.)))]
            D=(xx[:,0:1]-(V[:,1]-t)[None,:])
            gauss=np.exp(-np.square(D/(66 if not row else 106)))*wt
            sumw=gauss.sum(1)
            shift=(gauss@np.clip(delta,-4.,4.))/(sumw[:,None]+.76)
            # Hold back whole pixel positions, never refit on the check.
            mapped=d+np.stack([np.interp(V[:,1]-t,xx[:,0],shift[:,k]) for k in range(2)],1)
            results.append(np.c_[np.full(len(U),i),V,U-V,mapped,~train,k+np.zeros(len(U)),row+np.zeros(len(U))])
            yy=np.arange(h)
            fld=yy[:,None]*B[1]+B[2]+np.stack([np.interp(yy,xx[:,0],shift[:,kk])for kk in range(2)],1)
            A[t:t+h,x:x+192]=fld[:,None,:]+np.arange(192)[None,:,None]*B[0]
            score[t:t+h,x:x+192]=np.interp(yy,xx[:,0],sumw)[:,None]
    h,w=a.shape[:2]
    A[:,:,0]+=np.arange(w)[None,:]
    A[:,:,1]+=np.arange(h)[:,None]
    result=cv.remap(a,A,None,cv.INTER_LANCZOS4)
    cov=cv.remap(alpha,A,None,cv.INTER_LINEAR)*smooth(score/3.)
    cv.imwrite(str(qa/f'warp{i}.png'),result,[16,1])
    cv.imwrite(str(qa/f'cov{i}.png'),np.uint8(cov*255))
    if log:
        at=np.vstack(results)
        tests=at[(at[:,0]==i)&(at[:,7]>0)]
        print(i,'unique',len(J),'check',len(tests),np.round(np.percentile(np.stack([np.linalg.norm(tests[:,3:5],axis=1),np.linalg.norm(tests[:,3:5]-tests[:,5:7],axis=1)]),[50,75,90],axis=1),3).T,'coverage',np.round(np.mean(cov,axis=0).reshape(12,-1).mean(1),3))
results=[]
def getWarp(i):
    return cv.imread(str(qa/f'warp{i}.png')),cv.imread(str(qa/f'cov{i}.png'),0)/np.float32(255.)
def fuse(w=2304,h=4096):
    b,_=readbody(62)
    Y,X=np.indices(b.shape[:2],dtype='f')
    ry=23.7*(len(b)-Y-.5)/h
    row=ry/1.2
    Rx=(X+.5)*12/w
    # Keep edges in the reference camera when alternate frames show
    # different amounts of the sides of each post. Blend the glass only.
    for i in [63,151,152,154]:
        a,cov=getWarp(i)
        m=cov*smooth(4.4*(.5-abs(Rx%1-.5))+.1)
        if i!=63:
            # Excessively bright highlights have little colour. Keep
            # alternate exposures for those parts of the same panel.
            v=b.max(2).astype('f');u=a.max(2).astype('f')
            support=smooth((cv.GaussianBlur(u,(0,0),4.2)-21)/38)
            show=cv.GaussianBlur(smooth((v-u+18.)/128.),(0,0),4.35)
            a=cv.LUT(a,np.uint8((np.arange(256)/255.)**.854*254.))
            if i==154:m*=.931
            else:
                # The bottom row in Dall'Orto is closed. Let only the
                # stationary sheets contribute to the atlas at this level.
                m*=support*(.456+.277*show)*smooth((row-1.)/.081)
                m*=np.where(((Rx<4)|(Rx>8))&(row>3.981)&(row<7.11),.061,1.)
        else:m*=.842
        b=blend(b,a,m)
    # In the tilted #62, the captions one row higher would repeat
    # at each upper hinge. End below the adjoining transom and carry
    # only the dark edge of that frame through the 6-cm head band.
    active=(Rx>=2)&(Rx<10)&(row<1.0)&(ry>1.114)
    strip=np.percentile(b[len(b)-227:len(b)-174],18,axis=0)
    b[active]=strip[np.int32(X[active])]
    cv.imwrite(str(qa/'fuse.png'),b,[16,1])
    return b
def sun(w=2304,h=4096,proof=False):
    p=cam62()
    q=solve(61,False)
    # Use a single grid for all three negatives.
    t=round(h*(1-12.383/23.7))
    y=23.7*(1-(np.arange(t,dtype='f')+.5)/h)
    x=width*((np.arange(w,dtype='f')+.5)/w-.5)
    X,Y=np.meshgrid(x,y)
    left=take(q,image(61),X,Y+bottom)
    front=take(p,image(62),X,Y+bottom)
    inv=np.linalg.inv(roseMap())
    def lens(c):
        return proj(inv,(c-[[-width/2,23.7]])*[960/width,-100])
    # Reproject the support on the oblique negative to the same
    # mullion positions as the frontal plate before blending. At the
    # narrow edge the observer sees the jamb, never its silhouette.
    a=projection(image(69),X,Y,w,lens)
    a=cv.LUT(a,np.uint8((np.arange(256)/255.)**.756*248.+6.))
    d=(X*X+(Y-18.301)**2)**.5
    # The oblique eye sees less washout and records the window's two
    # outside angels. Use that negative up to the dark trefoil strip.
    m=smooth((Y-12.854)/.161)*smooth((width/2-.109-abs(X))/.31)
    organ=blend(front,left,m)
    # Coverage polygon in the long lens view, excluding the column
    # capitals, the moulding above them and the transverse metal stay.
    coords=np.array([[202,156],[257,95],[299,42],[368,16],[433,15],[513,42],[570,111],
     [601,179],[601,219],[574,282],[572,471],[538,525],[496,556],[495,606],[315,607],[298,552],
     [268,520],[242,482],[237,280],[219,237],[201,212]])
    ref=proj(roseMap(),coords)*[w/960,h/2370]
    mask=cv.fillPoly(np.zeros(X.shape,'u1'),[ref.round().astype('i')],1)
    mask=cv.distanceTransform(mask,cv.DIST_L2,5)
    mt=smooth(mask/(w/103.))
    top=(Y>19.66)&(Y<21.92)
    u=proj(inv,np.stack([X[top]+width/2,23.7-Y[top]],-1)*[960/width,100])
    mt[top]*=smooth((np.abs(u[:,1]-(129.5-.0075*(u[:,0]-400.)))-6.5)/4.23)
    # Separate light transmitted through glass from reflected light
    # striking the small stone quatrefoils. No strokes are repainted.
    val=cv.GaussianBlur(organ.max(2).astype('f'),(0,0),1.8)
    cut=smooth((val-58.)/74.)
    bright=smooth((cv.GaussianBlur(a.max(2).astype('f'),(0,0),2.6)-34.)/62.)
    a=blend(a,organ,(1-bright)*(.387-.298*cut)*smooth((d-1.49)/.18))
    b=blend(organ,a,mt)
    # Preserve the two strips of amber glass near the point. At high
    # incidence the oblique negative shows a sliver of lit soffit outside
    # the lead. Suppress that reflection outside the middle roundel.
    strong=smooth((cv.GaussianBlur(b.max(2).astype('f'),(0,0),1.68)-89.)/86.)
    keep=smooth((Y-13.17)/1.31)
    bronze=(.116+.463*(1-mt)+.244*(1-cut))*keep
    stone=np.clip((1.-strong)*bronze,0.,.769)
    sat=(b.max(2).astype('f')-b.min(2).astype('f'))/255.
    dim=smooth((d-3.926)/.28)*smooth((Y-19.75)/1.32)*(1-smooth((sat-.29)/.27))
    b=np.uint8(b*(1.-stone[:,:,None])*(1.-.64*dim[:,:,None]))
    if proof:
        cv.imwrite(str(qa/'sunmask.jpg'),np.uint8(mt*255))
        cv.imwrite(str(qa/'proofsun.jpg'),cv.resize(b,(914,1077),interpolation=cv.INTER_AREA),[1,95])
    cv.imwrite(str(qa/'sun.png'),b,[16,1])
    return b
def compose(h=4096):
    b=cv.imread(str(qa/'fuse.png'))
    a=cv.imread(str(qa/'sun.png'))
    n=len(a)+len(b)-h
    assert n>0
    ry=23.7*(1-(np.arange(n,dtype='f')+.5+h-len(b))/h)
    # Keep this blend below the threefold top of the central lancets.
    k=smooth((ry-12.708)/.159)
    d=blend(b[:n],a[-n:],k[:,None])
    c=np.concatenate((a[:-n],d,b[n:]))
    cv.imwrite(str(qa/'whole.png'),c,[16,1])
    return c
def glassBake(dest,quality=93):
    a=compose()
    # Lanczos keeps the black leaders thin. Limit any correction to
    # the two-highest spatial octaves, before the sRGB texture upload.
    a=cv.addWeighted(a,1.39,cv.GaussianBlur(a,(0,0),.89),-.39,0.)
    p=Path(dest)/'apse-apocalypse.webp'
    cv.imwrite(str(p),a,[cv.IMWRITE_WEBP_QUALITY,quality])
    print(a.shape,'glazing',p.stat().st_size)
    cv.imwrite(str(qa/'whole.jpg'),cv.resize(cv.imread(str(p)),(774,1576),interpolation=cv.INTER_AREA),[1,97])
def screen(dest):
    # The triangular glints seen between hinges and jambs in 61 are not
    # white fills. Only their visible, silvery interiors are used below.
    # Extend the texture of each reveal over its unseen back by reflection.
    # Each profile is on the 1720 x 315 oblique proof, descending from
    # 1.25 m above the sill to 16 cm beneath. All 8 differ in exposure.
    profiles=[
        [(31,77,89),(87,102,119),(139,130,145),(170,146,155)],
        [(29,70,110),(75,98,137),(113,106,143),(156,131,144)],
        [(32,86,91),(80,110,119),(139,136,147),(180,156,162)],
        [(26,79,123),(70,102,148),(114,119,150),(158,135,146)],
        [(55,123,130),(90,134,145),(136,148,168),(174,166,176)],
        [(32,103,140),(80,121,161),(123,135,159),(174,154,160)],
        [(61,143,146),(88,145,154),(123,158,168),(144,170,178)],
        [(32,140,160),(67,135,161),(122,145,165),(165,160,168)]
    ]
    q=solve(61,False)
    f=image(61)
    panes=[]
    for j,p in enumerate(profiles):
        pts,a,b=np.asarray(p).T
        Y,X=np.indices((256,128),dtype='f')
        def once(t):return 1.-abs((t%2)-1.)
        y=pts[0]+(pts[-1]-pts[0])*once((Y-pts[0]+22)/(pts[-1]-pts[0]))
        lo,hi=[np.interp(y,pts,i) for i in [a,b]]
        x=215*j+lo+(hi-lo)*once((X-lo*.56)/(hi-lo).clip(11.,48.))
        u=(x/1719-.5)*width*(2/3)
        v=bottom+1.25-y*(1.41/314)
        v=take(q,f,u,v)
        panes.append(v)
    r=np.concatenate(panes,axis=1)
    cv.imwrite(str(Path(dest)/'backlight.webp'),r,[cv.IMWRITE_WEBP_QUALITY,87])
    cv.imwrite(str(qa/'backlight.jpg'),cv.resize(r,(736,184),interpolation=cv.INTER_AREA))
