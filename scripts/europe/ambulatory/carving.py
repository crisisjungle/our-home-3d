#!/usr/bin/env python3
"""Tabernacle, allegorical figures of Time and Eternity and bust.
Reproject 2007 photos to the measured surfaces. A matching field solves
the front depth of each figure at sample rays from the original view.
Hollows under the arms, features with only one view and rear volumes
are estimates. Re-run after monumentCloud.py.
"""
from plates import *
import os
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator
ref=os.environ.get('CARLO','CF')
r=work/'milan/choirWalls'/('sf'+ref)
models=json.loads((r/'metric.json').read_text())
data=np.load(r/'metric.npy')
def proj(i,x,y,z):
    q=models[str(i)]
    R=np.float32(q['matrix'])
    f,u,v,k=q['lens']
    a=x-q['centre'][0]
    b=y-q['centre'][1]
    c=z-q['centre'][2]
    dot=lambda j:a*R[0,j]+b*R[1,j]+c*R[2,j]
    t=dot(2)
    s,w=dot(0)/t,dot(1)/t
    d=f*(1+k*(s*s+w*w))
    return np.stack((u+d*s,v+d*w),axis=-1)
def warp(i,x,y,z):
    xy=proj(i,x,y,z)
    return cv.remap(image('da'+str(i)),np.float32(xy),None,cv.INTER_LANCZOS4)
def mesh(l,b,r,t,density):
    u=np.linspace(l,r,int(round(density*(r-l))))
    v=np.linspace(t,b,int(round(density*(t-b))))
    return [a.astype('f4') for a in np.meshgrid(u,v)]
def show(tag,a):
    Image.fromarray(np.uint8(np.clip(a,0,255))).save(work/('qa/'+tag+'.jpg'),quality=96)

# Front projection planes. Masks are traced at the reference resolution,
# independent of the final atlas and grid density. Heights in this table
# are in the sparse SfM frame, before rotating the wall to vertical.
parts={
 'time':dict(i=155,d=.412,other=[159,156],window=(-1.31,1.01,-.47,3.79,256),
   rows=[
     [62,111,134,.462,.121],[66,101,149,.457,.144],[74,98,161,.459,.152],
     [86,94,173,.443,.149],[101,90,182,.409,.156],[117,89,187,.357,.149],
     [127,93,189,.356,.17],[137,91,191,.362,.187],[156,83,196,.359,.193],
     [176,71,204,.334,.191],[205,50,220,.304,.195],[222,39,230,.311,.168],
     [239,36,231,.313,.206],[265,34,233,.314,.203],[280,28,235,.311,.209],
     [298,26,236,.312,.179],[329,27,234,.307,.193],[354,29,234,.312,.204],
     [376,32,232,.33,.183],[391,32,231,.316,.088],[411,35,227,.316,.072],
     [435,39,222,.295,.062],[467,46,216,.29,.053],[490,54,208,.271,.062],
     [516,68,199,.25,.056],[536,84,191,.236,.066],[544,91,184,.217,.093],
     [550,98,177,.2,.104]],
   ),
 'eternal':dict(i=155,d=.412,other=[164,156],window=(.47,1.01,1.31,3.79,256),
   rows=[
     [54,119,139,.474,.118],[57,110,148,.431,.146],[67,101,162,.396,.156],
     [86,94,171,.371,.171],[109,91,183,.361,.176],[133,86,190,.346,.161],
     [151,82,196,.341,.19],[164,80,210,.322,.182],[179,72,225,.298,.175],
     [189,66,231,.312,.186],[213,55,240,.314,.191],[254,48,247,.312,.183],
     [283,46,249,.311,.171],[304,48,250,.312,.161],[337,51,249,.311,.144],
     [361,53,246,.294,.17],[382,52,242,.293,.194],[397,51,238,.294,.212],
     [416,50,234,.28,.213],[436,60,228,.264,.201],[459,72,217,.252,.207],
     [473,79,211,.211,.171],[490,87,204,.196,.113],[507,96,190,.189,.103],
     [518,110,180,.195,.091]],
   ),
 'borromeo':dict(i=168,d=.195,other=[155,156],window=(-.417,3.55,.417,4.91,397),
   rows=[
     [54,192,195,.143,.029],[63,180,204,.139,.032],[81,161,226,.139,.044],
     [106,149,242,.134,.061],[134,141,256,.132,.079],[154,137,262,.118,.101],
     [168,137,259,.113,.108],[195,151,249,.093,.146],[209,156,246,.124,.146],
     [220,164,246,.134,.169],[242,167,244,.135,.159],[266,175,238,.153,.128],
     [271,172,240,.129,.134],[289,161,251,.115,.144],[307,146,264,.092,.142],
     [330,115,297,.062,.181],[343,104,307,.05,.19],[359,95,315,.054,.185],
     [381,84,321,.059,.181],[410,69,328,.047,.184],[418,71,332,.042,.197],
     [426,84,334,.035,.188],[434,112,336,.026,.163],[438,139,335,.024,.154],
     [444,145,325,.038,.122],[448,145,301,.046,.11],[451,146,279,.05,.096],
     [458,147,279,.049,.094],[463,143,281,.031,.125],[471,134,290,.038,.142],
     [478,128,294,.035,.127]],
   edges=([370,100],[398,160]))
}
def resample(part,n):
    l,b,r,t,w=part['window']
    H=round(n*(t-b)/(r-l))
    row,col=np.mgrid[:H,:n].astype('f4')
    A=col/(n-1)
    B=row/(H-1)
    P=A*w
    Q=B*(t-b)*w/(r-l)
    X=l+A*(r-l)
    Y=t-B*(t-b)
    rows=np.array(part['rows'])
    M=PchipInterpolator(rows[:,0],rows[:,1:],extrapolate=True)(Q.clip(rows[0,0],rows[-1,0])).astype('f4')
    left,right=M[:,:,0],M[:,:,1]
    u=(P-left)/np.maximum(1,right-left)
    good=(u>=0)&(u<=1)&(Q>=rows[0,0])&(Q<=rows[-1,0])
    # Open the two tails of the cloaks over the marble pilasters.
    if part is parts['time']:
        good &= ~((P>87+(Q-417)*.039)&(P<157-((Q-399)*.021))&(Q>404+np.maximum(0.,(122-P)*.18)))
        good &= ~((P<89)&(Q>542))
    if part is parts['eternal']:
        good &= ~((P>93)&(P<167)&(Q>462-((P-133)**2)*.006))
        good &= ~((P<111)&(Q>505))
    prior=M[:,:,2]+M[:,:,3]*np.power(np.maximum(0.,np.sin(np.pi*np.clip(u,0,1))),.65)
    return X,Y,P,Q,prior,good
def cast(part,x,y,d):
    a,b,c=models[str(part['i'])]['centre']
    k=(d-part['d'])/(c-part['d'])
    return x+(a-x)*k,y+(b-y)*k,d

def sparse(part,X,Y,depth,mask):
    # Project trusted points onto a guide plane perpendicular to the bay,
    # very slightly in front of the carving. Keep the off-grid distances.
    nx,ny=X.shape[1],X.shape[0]
    l,b,r,t,w=part['window']
    a,f,c=models[str(part['i'])]['centre']
    u,h,d=data[:,:3].T
    z=(part['d']-d)/np.maximum(.3,c-d)
    px=(u+(a-u)*z-l)/(r-l)*(nx-1)
    py=(t-(h+(f-h)*z))/(t-b)*(ny-1)
    i=np.clip(np.rint(px).astype(int),0,nx-1)
    j=np.clip(np.rint(py).astype(int),0,ny-1)
    keep=mask[j,i]&(data[:,5]>8.)&(data[:,3]<1.847)&(px>0)&(px<nx-1)&(py>0)&(py<ny-1)
    keep &= abs(d-depth[j,i])<.138
    print('depth ties',int(keep.sum()))
    ids=np.flatnonzero(keep)
    if len(ids)<3:raise RuntimeError("Too few camera ties")
    z,cnt=np.zeros_like(depth),np.zeros_like(depth)
    # Do not include every third ray in surface fitting.
    active=ids[np.arange(len(ids))%3!=0]
    np.add.at(z,(j[active],i[active]),(d-depth[j,i])[active])
    np.add.at(cnt,(j[active],i[active]),1)
    dcell=(r-l)/nx
    k=gaussian_filter(cnt,.053/dcell)
    w=k/(k+(.52*dcell**2)/(.112**2))
    md=gaussian_filter(z,.053/dcell)
    return depth+w*md/np.maximum(k,1e-7),ids[::3],(px,py)
def zcorrelate(part,key):
    # Magnification differences and flash on the marble make absolute
    # greys unreliable. Compare locally standardized intensities.
    X,Y,P,Q,prior,ok=resample(part,249)
    D,held,uv=sparse(part,X,Y,prior,ok)
    def blur(a):return cv.GaussianBlur(a,(15,15),2.67)
    def sample(idx,d):
        x,y,d=cast(part,X,Y,d)
        xy=proj(idx,x,y,d)
        a=image('da'+str(idx))
        im=cv.remap(a,np.float32(xy),None,cv.INTER_LINEAR)
        g=cv.cvtColor(im,cv.COLOR_RGB2GRAY).astype('f4')
        return g
    def fine(A):
        mu=blur(A)
        sd=np.sqrt(np.maximum(0.,blur(A*A)-mu*mu))
        return (A-mu)/np.maximum(2.,sd),np.clip(sd/5.,0.,1.)
    main,G=fine(sample(part['i'],D))
    delta=np.arange(-.126,.13,.004,dtype='f4')
    scores=np.zeros((len(delta),)+D.shape,dtype=np.float32)
    for number,other in enumerate(part['other']):
        for idx,t in enumerate(delta):
            B,std=fine(sample(other,D+t))
            conf=G*std
            residual=np.minimum(1.47,(B-main)**2)
            cost=blur(conf*residual+.592*(1-conf))
            scores[idx]+=cost/(1.+.3*number)
    # Edge-aware small windows retain the rim of the hourglass. A mild
    # depth prior regularizes occluded rays instead of stretching them.
    scores+=np.float32(.204*(delta/.115)**2)[:,None,None]
    for iteration in range(3):
        mins=scores.min(axis=0)
        prob=np.exp(np.float32(-24.)*(scores-mins[None]))
        avg=(delta[:,None,None]*prob).sum(axis=0)/np.maximum(.001,prob.sum(axis=0))
        dev=cv.bilateralFilter(avg,9,.047,2.23)
        if iteration<2:
            scores+=.108*np.minimum(((delta[:,None,None]-dev)/.057)**2,1.)
    raw=D+gaussian_filter(dev,.97)
    filtered=gaussian_filter(raw,1.27)
    edge=np.minimum(1.,cv.distanceTransform(ok.astype('u1'),cv.DIST_L2,5)/5.)
    raw=D*(1-edge)+filtered*edge
    valid=lambda d:map_coordinates(d,[uv[1][held],uv[0][held]],order=1)
    z=data[held,2]
    print(key,'control cm',len(z),[round(float(np.median(abs(valid(d)-z)))*100,3) for d in (prior,D,raw)])
    assert np.isfinite(raw).all()
    return X,Y,ok,raw

def smoothed(key,part):
    f=r/(key+'.npy')
    if not f.exists() or os.environ.get('SWEEP'):
        X,Y,ok,D=zcorrelate(part,key)
        np.save(f,D)
    D=np.load(f)
    if os.environ.get('PROOF'):
        X,Y,_,_,prior,ok=resample(part,D.shape[1])
        q=warp(part['i'],X,Y,part['d'])
        l,b,r1,t,w=part['window']
        gy,gx=np.gradient(D,(t-b)/D.shape[0],(r1-l)/D.shape[1])
        g=(.72-.52*gx+.23*gy)/np.sqrt(1+gx*gx+gy*gy)
        diffuse=(np.float32([.436,.427,.395])+np.float32([.621,.537,.461])*g[:,:,None])*225
        show(key+'relief',np.concatenate([q*ok[:,:,None],diffuse*ok[:,:,None],
              warp(part['other'][0],*cast(part,X,Y,D))*ok[:,:,None]],axis=1))
    return D

# Patches can be assembled from different dates, but do not replicate the
# Latin from one side of the dedication on the other. The large flash in
# the left inscription is replaced from the front image of the SAME slab.
def pieces():
    # Recover both inventories, including the short top cartouches.
    paste('nRelics','da157',479,[(115,89),(295,111),(342,661),(120,679)],518,1238,1.201,2)
    paste('sRelics','da170',515,[(197,227),(371,187),(381,702),(171,688)],508,1214,1.287,2)
    # da155 — corrected below using correspondences on the dark tablets.
    replacement=cv.warpPerspective(image('da155'),matrix('da155',[(178,226),(326,224),(312,598),(145,598)],(518,1238),1024),(518,1238),flags=cv.INTER_LANCZOS4)
    old=patches['nRelics'].astype('f4')
    def local(a):
        return cv.createCLAHE(2.3,(6,14)).apply(cv.cvtColor(a.astype('u1'),cv.COLOR_RGB2GRAY))
    # Tight initial alignment in the common text area.
    s=cv.SIFT_create(contrastThreshold=.009)
    A,a=s.detectAndCompute(local(replacement),None)
    B,b=s.detectAndCompute(local(old),None)
    matches=[m for m,n in cv.BFMatcher().knnMatch(a,b,k=2) if m.distance<n.distance*.795]
    print('left inscription',len(matches))
    if len(matches)>9:
        u=np.float32([A[m.queryIdx].pt for m in matches])
        v=np.float32([B[m.trainIdx].pt for m in matches])
        H,good=cv.findHomography(u,v,cv.RANSAC,4.)
        if H is not None and good.sum()>7:
            print('inscription inliers',good.sum())
            replacement=cv.warpPerspective(replacement,H,(518,1238),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    y,x=np.mgrid[:1238,:518]
    w=np.exp(-((y-1022)**2+(x+32.)**2)/22100.)
    alpha=np.clip(w*2.89,0,1)[:,:,None]
    alt=replacement.astype('f4')*[1.265,1.13,1.23]
    patches['nRelics']=np.uint8(np.clip(old+alpha*(alt-old),0,255))
    paste('inventoryL','da155',1024,[(163,76),(328,77),(329,161),(158,161)],341,154,1.412)
    paste('inventoryR','da155',1024,[(744,66),(902,67),(903,147),(742,151)],338,165,1.42)
    # Use 4394 for the perimeter and a close view for the Latin. Match the
    # same lettering on both plates. Hold every fifth correspondence out
    # of the planar fit and keep the full surround on 4394.
    W,H=1036,1707
    paste('inscription','da155',1024,[(409,202),(655,195),(676,617),(399,618)],W,H,.981)
    full=patches['inscription']
    slab=image('da162')
    def desc(a):
        p,d=s.detectAndCompute(local(a),None)
        return p,np.float32(np.sqrt(d/np.maximum(.00001,d.sum(axis=1,keepdims=True))))
    C,c=desc(slab)
    D,d=desc(full)
    pair=[m for m,n in cv.BFMatcher().knnMatch(c,d,k=2) if m.distance<.808*n.distance]
    u=np.float32([C[m.queryIdx].pt for m in pair])
    v=np.float32([D[m.trainIdx].pt for m in pair])
    fit=np.arange(len(u))%5>0
    F,g=cv.findHomography(u[fit],v[fit],cv.USAC_MAGSAC,4.6,maxIters=30000)
    check=cv.perspectiveTransform(u[~fit,None],F)[:,0]
    err=np.linalg.norm(check-v[~fit],axis=1)
    print('dedication',len(u),int(g.sum()),len(check),np.round(np.percentile(err,[25,50,75]),2))
    print('outer',cv.perspectiveTransform(np.float32([[[58,63],[1154,76],[1188,1943],[57,1954]]]),F).round())
    hi=cv.warpPerspective(slab,F,(W,H),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE).astype('f4')
    y,x=np.mgrid[:H,:W]
    dist=np.minimum.reduce((x,W-1-x,y,H-1-y))
    mask=np.clip((dist-74)/23.,0.,1.)[:,:,None]
    mu=cv.GaussianBlur(hi,(55,55),11.)
    crisp=hi+.48*(hi-cv.GaussianBlur(hi,(13,13),2.9))+.39*(hi-mu)
    hi=crisp*.943+.5*(199.-cv.GaussianBlur(mu,(143,143),37.).mean(axis=2,keepdims=True))
    q=hi*mask+full*(1.-mask)
    # On the 4394 plate the white cloaks overlap the black frame. A
    # narrow strip of its own dark stone supplies the hidden returns.
    for j in (1,-1):
        z=q[:,::j]
        n=np.arange(H)
        a=np.interp(n,(0,55,265,533,862,1090,1455,1640),(2,17,40,44,36,24,15,6))
        if j<0:a*=.85
        band=x[:,:64]
        f=np.clip((a[:,None]+5-band)/6.,0.,1.)[:,:,None]
        bed=z[H-68+np.uint16(band*1.02),np.int32(160+(5*y[:,:64]//11)%223)]
        z[:,:64]=bed*f+z[:,:64]*(1.-f)
    q[:76,374:673]=q[:76,81:380]
    patches['inscription']=np.uint8(np.clip(q,0,255))
    paste('lion','da155',1024,[(509,178),(558,176),(557,224),(509,225)],124,114,1.11)
    paste('jasper','da158',673,[(253,859),(474,857),(477,944),(251,946)],491,211,1.094)
    paste('roundels','da156',692,[(223,714),(473,713),(473,812),(224,811)],653,263,.961)
    paste('course','da156',692,[(0,731),(143,730),(143,794),(0,791)],417,176,1.035)
    for s,n in [(-1,'L'),(1,'R')]:
        x,y=mesh(-.121,1.247,.121,2.633,498)
        # Projection plane of the brecciated marble retreats towards
        # the leonine feet. Avoid the sides of the draped figures.
        d=.259+.112*(y-1.25)/1.39
        cx=.013+s*(.898-.014*(y-1.25))
        a=warp(155,cx+.77*x,y,d)
        # The top of the right panel is occluded by the hand.
        patches['inlay'+n]=a[(169 if n=='R' else 53):,10:-10]
        x,y=mesh(-.148,1.001,.148,1.261,529)
        patches['paw'+n]=warp(155,x+.016+s*.9,y,.331)
        x,y=mesh(-.169,.404,.169,1.002,495)
        patches['plinth'+n]=warp(156,x+.028+s*.918,y,.366)
    # Sixteen narrow courses and egg-and-dart fillets above the inscription.
    x,y=mesh(-.754,3.31,.764,5.61,376)
    patches['crown']=warp(156,x,y,.328)
    x,y=mesh(-.66,3.636,.66,5.04,575)
    patches['recess']=warp(168,x,y,.212)
    # The side cartouches are almost one metre wide. Their handles
    # are separate open loops, their stone etched in different hands.
    x,y=mesh(-1.53,3.431,1.57,4.51,358)
    patches['wings']=warp(155,x,y,.42)
    x,y=mesh(-2.49,3.474,-1.466,3.816,436)
    patches['string']=warp(155,x,y,.191)
    # The 2023 public-domain reference is a different booth design.
    # Use ONLY uninterrupted areas of timber. Neither the Gothic crest,
    # nor hardware, notices or wood reliefs are used on the axial boxes.
    paste('walnut','walnut',530,[(194,614),(346,605),(348,765),(194,778)],664,692,1.31)
    paste('stile','walnut',530,[(79,751),(118,745),(125,941),(79,954)],135,765,1.12)
    paste('raised','walnut',530,[(412,525),(430,521),(433,682),(414,686)],76,597)
    # Control the low-frequency falloff of the two crops across a panel.
    for tag in ('walnut','stile'):
        arr=patches[tag].astype('f4')
        mean=np.median(arr,axis=(0,1))
        arr=arr+.624*(mean-cv.GaussianBlur(arr,(101,101),35.))
        patches[tag]=np.clip(arr,2.,255.).astype('u1')

def make():
    pieces()
    rec={}
    payload=bytearray()
    for key,part in parts.items():
        D=smoothed(key,part)
        W=115 if key!='borromeo' else 165
        X,Y,_,_,_,ok=resample(part,W)
        H=X.shape[0]
        d=cv.resize(D,(W,H),interpolation=cv.INTER_AREA)
        assert np.isfinite(d).all()
        rec[key]=dict(W=W,H=H,centre=models[str(part['i'])]['centre'],plane=part['d'],window=part['window'][:4],offset=len(payload))
        if key=='borromeo':
            # Pixel-centre depth observations are neither uniformly spaced
            # nor aligned to a fixed u grid. Keep both contours subpixel.
            l,b,r1,t,w=part['window']
            marks=np.array(part['rows'])
            cross=PchipInterpolator(marks[:,0],marks[:,1:])
            samples=np.unique(np.r_[np.linspace(marks[0,0],marks[-1,0],135),marks[:,0]])[::-1]
            edge=cross(samples)
            vt=1.-samples/w*(r1-l)/(t-b)
            P=np.stack((vt,edge[:,0]/w,edge[:,1]/w,edge[:,2],edge[:,2]),axis=1)
            rec[key]['profile']=np.round(P,7).tolist()
        # Signed depth relative to the same wall, in 3.4 mm units.
        meshdata=np.where(ok,np.clip(np.rint(290*d)+44,1,255),0).astype('u1')
        payload.extend(np.flipud(meshdata).tobytes())
        # Full resolution reference through exactly the same rays.
        X,Y,_,_,_,ok=resample(part,449 if key=='borromeo' else 374)
        raw=warp(part['i'],X,Y,part['d']).astype('f4')
        if key=='borromeo':
            raw=raw*1.12+[2,1,0]
        else:
            # Match the high-frequency detail of the second plate at
            # the solved depths. Retain the original when occluded.
            d=cv.resize(D,(X.shape[1],X.shape[0]),interpolation=cv.INTER_CUBIC)
            secondary=warp(part['other'][0],*cast(part,X,Y,d)).astype('f4')
            detail=secondary-cv.GaussianBlur(secondary,(17,17),3.9)
            w=np.clip((58-abs((raw-secondary).mean(axis=2)))/36,0.,1.)[:,:,None]
            high=raw-cv.GaussianBlur(raw,(13,13),2.7)
            raw+=w*.42*detail+.357*high
        patches[key]=np.clip(raw,0,255).astype('u1')
        if os.environ.get('PROOF'):show('extract'+key,raw)
    (out/'carlo.bin').write_bytes(payload)
    (out/'carloShapes.json').write_text(json.dumps(rec,indent=2)+'\n')
    pack('carlo',3072)
if __name__=='__main__':make()
