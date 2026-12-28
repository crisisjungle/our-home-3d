"""Eastern half-pier surveys. Position the marble canopies separately
from the projecting outer rim and the modern electric illuminators.
"""
from viscontiFigures import *
pier=json.loads((here.parents[2]/'web/europe/inside/ambulatory/returns.json').read_text())
s,u,t,H,D=pier['fit']
Z=pier['Z']
def column(dir,v,h,r=1.,noscallop=False):
    a=-np.pi/2+v*(np.pi/2+.739896981)
    crest=abs(np.sin(np.pi*v*6))
    o=r*1.38819981*(1-.1519806*np.asarray(v)**1.8)*(1.-(.0 if noscallop else .15309953)*(1.-crest**.57))
    return np.stack(np.broadcast_arrays((Z+o*np.sin(a))*dir,h,o*np.cos(a)),-1)
lamps=[
 (61,-1,(342,825,771,1569,741)),
 (61,1,(2090,0,861,1633,747)),
 (62,-1,(0,0,1574,1316,451)),
 (62,1,(2772,0,1458,1368,572))
]
def lampPx(k,X):
    i,d,(x,y,w,h,r)=lamps[k]
    p,a=pointOfView(i)
    return (((project(p,X.reshape(-1,3))+.5)*a.shape[1]/1280-.5)-[x,y])*r/h
def plotLamp():
    for k,(i,dir,_)in enumerate(lamps):
        print(i,dir)
        for y,r in [(17.82,1.19),(19.24,1.29),(21.42,1.33),(23.646,1.633),(24.09,1.635)]:
            v=np.arange(6.)/6+1/12
            print(y,lampPx(k,column(dir,v,y,r)).round().astype(int).ravel())
def flats():
    for i,dir in [(61,1),(62,-1),(62,1),(64,-1),(61,-1)]:
        p,src=pointOfView(i)
        Y,V=np.indices((938,528),dtype='f')
        v=(V-96.)/336.
        h=24.68-Y/98
        uv=column(dir,np.clip(v,0,1),h,1.13,True)
        q=uv.copy()
        q[:,:,0]+=dir*np.minimum(v,0)*4.2
        q[:,:,2]-=np.maximum(v-1.,0)*4.2
        a=take(p,src,*np.moveaxis(q,2,0))
        a=np.sqrt(a.astype('f')*255.).astype('u1')
        for j in range(7):
            x=96+j*56
            a[::4,x]=[135,180,65]
            cv.putText(a,str(j),(x-6,87),0,.51,(30,240,233),1,cv.LINE_AA)
        for j in range(15,25):
            row=round((24.68-j)*98)
            if row>=len(a):continue
            a[row,::4]=[50,181,189]
            cv.putText(a,str(j),(0,row),0,.51,(30,240,233),1,cv.LINE_AA)
        cv.imwrite(str(qa/f'col{i}_{dir}.jpg'),a,[1,97])
def focus():
    for k,(i,dir,(x,y,w,h,r))in enumerate(lamps):
        p,A=pointOfView(i)
        a=A[y:y+h,x:x+w]
        W=round(w*r/h)
        y=cv.cvtColor(a,cv.COLOR_BGR2GRAY)
        z=cv.createCLAHE(clipLimit=2.6,tileGridSize=(9,9)).apply(y)
        q=cv.resize(z,(W,r),interpolation=cv.INTER_AREA)
        cv.imwrite(str(qa/f'lamp{k}.jpg'),q,[1,97])
# y increases upward in the model, downward in each photographic crop.
def lampWorld(k,xy,d):
    i,dir,c=lamps[k]
    p,f=pointOfView(i)
    return ray(p,interpret(c,xy,f.shape[1]),d)
def pierEstimate(A,B):
    def q(k,x):
        i,_,c=lamps[k]
        p,f=pointOfView(i)
        return p,interpret(c,x,f.shape[1])
    a,u=q(1,A);b,v=q(3,B)
    world=refineDepth(a,b,u,v)[:,:3]
    r=np.hypot(world[:,0]-Z,world[:,2])
    z=(np.arctan2(world[:,0]-Z,world[:,2])+np.pi*.5)/(.739896981+np.pi*.5)
    e=np.linalg.norm(lampPx(1,world)-A,axis=1)
    k=np.linalg.norm(lampPx(3,world)-B,axis=1)
    print(np.round(np.c_[world,r,z,e,k],3))
# Rim and plinth/shaft crowns from interior N and S negative crops.
P=np.array([
 [175,373,319,193,304,227],
 [201,316,292,142,340,169],
 [268,269,241,113,396,133],
 [347,265,188,105,464,123],
 [178,508,290,249,338,296],
 [207,454,257,199,387,245],
 [279,404,203,166,444,196],
 [354,399,137,152,515,194],
 [175,425,311,216,320,254],
 [203,366,281,163,360,198],
 [269,325,229,131,418,159],
 [348,311,173,127,483,155],
 [221,180,276,65,363,94],
 [302,137,221,49,423,78],
 [119,72,385,55,208,74]
])
def estimateRing(P=P):
    def loss(q):
        Q=q.reshape(-1,3)
        return np.vstack([lampPx(i,Q*[lamps[i][1],1,1])-P[:,(i-1)*2:i*2]for i in [1,2,3]])
    Q=least_squares(lambda z:loss(z).ravel(),np.tile([7.43,20.,1.2],len(P)),loss='soft_l1',f_scale=7.).x.reshape(-1,3)
    r=np.hypot(Q[:,0]-Z,Q[:,2])
    z=(np.arctan2(Q[:,0]-Z,Q[:,2])+np.pi*.5)/(.739896981+np.pi*.5)
    print('U Y D  rho frac  error 61R,62L,62R')
    for row in np.c_[np.round(Q,2),r.round(2),z.round(2),np.round(loss(Q)).astype(int).reshape(3,len(Q),2).transpose(1,0,2).reshape(len(Q),6)]:print(" ".join(map(lambda x:str(round(float(x),2)),row)))
    return Q
def estimateXY():
    for block,y in [(0,20.66),(1,18.85),(2,19.971)]:
        print(y)
        for k in [1,2,3]:
            i,d,crop=lamps[k]
            xy=P[block*4:block*4+4,(k-1)*2:k*2]
            p,src=pointOfView(i)
            pts=ray(p,interpret(crop,xy,src.shape[1]),y,1)
            print(k,np.round(pts[:,::2]*[d,1],2).ravel())
# First column at x=175 in #61 is the second on the frontal print.
# At the corner a staggered run of colonnettes wraps to the side bay.
PP=np.array([
 [-1,-1,319,193,304,227],
 [175,373,292,142,340,169],
 [201,316,241,113,396,133],
 [268,269,188,105,464,123],
 [347,265,139,131,522,150],
 [-1,-1,290,249,338,296],
 [178,508,257,199,379,240],
 [207,454,203,166,444,196],
 [279,404,137,152,515,194],
 [354,399,101,181,562,218],
 [-1,-1,311,216,320,254],
 [175,425,281,163,360,198],
 [203,366,229,131,418,159],
 [269,325,173,127,483,155],
 [348,311,126,147,540,174]
])
def rowAt(v,x,r=0.,dy=0.):
    u,d,p,a,b,z,y,h=v
    t=x*b+a
    return np.stack(np.broadcast_arrays(u-(p+r)*np.cos(t),dy,d+(p+r)*np.sin(t)),-1)
def stages(v):
    n=np.arange(5)
    return np.vstack([rowAt(v,n,r,z)for r,z in zip([0,-.013,.008],v[5:8])])
def processCap(log=False):
    begin=np.array([7.781,.214,1.336,.17,.538,19.92,18.167,19.248])
    scales=np.array([.391,.337,.298,.13,.12,.223,.213,.173])
    anchors=PP.reshape(-1,3,2).transpose(1,0,2)
    a,b=np.indices(anchors.shape[:2])
    keep=anchors[:,:,0]>0
    fit=keep&((a*19+b)%5!=1)
    def xy(v):
        x=stages(v)
        return np.stack([lampPx(i,x*[lamps[i][1],1.,1.])-anchors[i-1]for i in [1,2,3]])
    def loss(v):
        return np.r_[xy(v)[fit].ravel(),5.16*(v-begin)/scales]
    v=least_squares(loss,begin,loss='soft_l1',f_scale=4.88).x
    if log:
        print('fit',v.round(5))
        print(stages(v)[:5].round(2))
        for m in [fit,keep&~fit]:
            e=np.linalg.norm(xy(v)[m],axis=1)
            print(m.sum(),R(e),np.median(e),np.max(e))
        print(xy(v).transpose(1,0,2).reshape(-1,6).round().astype('i'))
    return v
# Unwrap the carved half-piers at the fitted shaft axes. The angle is
# measured from the axial wall through five measured shaft centres.
def cylMap(s,i,v,u,h,r):
    Q=rowAt(v,u,r,h)*[s,1.,1.]
    p,a=pointOfView(i)
    return take(p,a,*np.moveaxis(Q,2,0))
def atlasStudy(v):
    Y,I=np.indices((1456,461),dtype='f')
    u=(I-69)/81.
    h=24.85-Y/120.
    for i,d in [(61,1),(62,1),(62,-1),(64,-1)]:
        # Form of the inner column inferred from the bands at 18.2/19.2.
        a=cylMap(d,i,v,u,h,np.interp(h,[13,17.88,18.06,19.85,20.45,21.5,22.,23.3,24.4],
             [-.189,-.189,.04,.07,.05,.11,.17,.235,.36]))
        a=np.sqrt(a.astype('f')*275.).clip(0,255).astype('u1')
        a[:,69::81]=np.maximum(a[:,69::81],[90,140,140])
        for j in range(13,25):
            y=round((24.85-j)*120)
            cv.putText(a,str(j),(3,y),0,.39,(0,247,250),1,cv.LINE_AA)
            a[y,::4]=[20,213,213]
        cv.imwrite(str(qa/f'cap{i}_{d}.jpg'),a,[1,97])
def wallProof(d,i):
    p,A=pointOfView(i)
    y,x=np.indices((1988,237),dtype='f')
    U=d*(5.381+x/120.)
    h=22.8-y/120
    f=take(p,A,U,h,0.)
    a=np.sqrt(np.minimum(f.astype('f')*277.,65025)).astype('u1')
    cv.imwrite(str(qa/f'panel{i}_{d}.jpg'),a,[1,97])
def tone(a,p=1.,bright=126.,sat=.77):
    b=(a.astype('f')+3.)**p
    # Correct low-frequency exposure only, never move course joints.
    g=cv.cvtColor(b,cv.COLOR_BGR2GRAY)
    local=cv.GaussianBlur(g,(0,0),21.)
    lum=np.clip(bright*(g/(local+1.e-4))**.78,39.,243.)
    return np.clip(((b/np.maximum(g[:,:,None],1.e-3)-1)*sat+1.)*lum[:,:,None],0,255)
def mask(f):
    q=np.clip(f,0.,1.)
    return q*q*(3.-2*q)
def wallBake(s):
    Y,X=np.indices((2268,170),dtype='f')
    U=s*(5.401+X/116.)
    h=24.18-Y/120.
    p,A=pointOfView(62)
    # At the corner the exposed wall is narrower at the foot than above
    # the carved capitals. Extend the last undisturbed course in the
    # blind portion behind each shaft. The shields get their own mesh.
    y=h.copy()
    y=np.where(y>22.1,44.2-y,y)
    y=np.where(y<9.,18.-y,y)
    u=5.401+(1.-np.abs(((np.abs(U)-5.401)/.942)%2-1.))*.942
    q=take(p,A,s*u,y,0.)
    if s==1:
        p1,B=pointOfView(61)
        uv=5.401+(1.-np.abs(((np.abs(U)-5.401)/.603)%2-1.))*.603
        d=take(p1,B,uv,y,0.)
    # Shield positions are divided between two relief meshes. The
    # background directly behind them uses a corresponding upper joint.
    b=take(p,A,s*u,y-.989,0.)
    keep=mask((abs(y-19.447)-.24)/.113)[:,:,None]
    mixed=q*keep+(1-keep)*b
    if s==1:
        c=take(p1,B,uv,y-.989,0.)
        mixed=.45*mixed+.55*(d*keep+(1-keep)*c)
    return tone(mixed,.94,163,.41)
def capBake(v,s):
    Y,X=np.indices((2268,647),dtype='f')
    # Entire developed face between the two springing points of the arch.
    u=-.684+5.337*(X+.5)/647
    h=24.18-Y/120.
    q=np.where(h>21.95,21.95-(h-21.95)*.216,h)
    du=np.where(u<.07,.14-u,u)
    du=np.where(du>3.95,7.90-du,du)
    # Shift the return where the lower shaft is cropped on both prints
    # to the exposed portion of the same drum. Do not tile the black
    # diagonal edges of the source negatives.
    q=np.where(h<14.66,14.66-(h-14.66)*.363,q)
    du=np.where(du>3.063,3.063-.746*(du-3.063),du)
    r=np.interp(q,[6.,16.76,17.93,18.09,19.85,20.45,21.5,22.,23.3,24.4],
        [-.209,-.191,-.191,.04,.07,.05,.11,.17,.235,.36])
    # The two half-piers have the same section. The left and right
    # surfaces are extracted independently, including the bright streak
    # above the shield on the south respond.
    a=cylMap(s,62,v,du,q,r)
    raw=tone(a,.89 if s==-1 else 1.11,148,.43)
    if s==1:
        b=cylMap(s,61,v,np.minimum(4.16,u),np.minimum(h,21.931),r)
        weight=(mask((u-1.86)/.88)*.95)[:,:,None]
        raw=raw*(1.-weight)+tone(b,1.18,163,.53)*weight
    return raw
def arms(s):
    p,A=pointOfView(62)
    y,x=np.indices((96,158),dtype='f')
    h=19.877-.81*y/96
    a=take(p,A,s*(5.608+x*1.033/158),h,.045)
    return tone(a,.95,164,.56)
def bake(dst):
    v=processCap(True)
    sheet=np.zeros((2294,1720,3),'u1')
    def put(a,x,y,h):
        H,W=a.shape[:2]
        sheet[y-h:y+H+h,x-h:x+W+h]=cv.copyMakeBorder(a,h,h,h,h,1)
    for s,x in [(-1,10),(1,860)]:
        put(capBake(v,s),x,12,8)
        put(wallBake(s)[:-126],x+668,12,8)
        put(arms(s),x+670,2176,8)
    print('bake',sheet.shape)
    assert cv.imwrite(str(dst/'canopies.webp'),sheet,[cv.IMWRITE_WEBP_QUALITY,91])
    cv.imwrite(str(qa/'canopies.jpg'),cv.resize(sheet,(627,819),interpolation=3),[1,99])
    (dst/'canopies.json').write_text(json.dumps(v.round(7).tolist(),indent=2)+'\n')
