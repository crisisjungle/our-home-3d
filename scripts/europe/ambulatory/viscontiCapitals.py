"""Capitals of the last pair of free-standing choir piers.
Two fore-shortenings of the same four winged figures. Work only with
the visible arc of the capitals. Side thickness and backs are estimates.
"""
from viscontiFigures import Model,normals
from viscontiRose import *
from dedication import datum,frame
cache=qa/'caps'
cache.mkdir(exist_ok=True)
def projection12():
    f=np.load(cache/'cc12.npz')
    return f['H']
def pair12():
    cv.setRNGSeed(551)
    q=image(69,2120)
    a,b=coords(q)
    p=cv.imread(str(root.parent/'reference/ccs12L.jpg'))
    x,y=coords(p)
    n=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=112))
    hits=np.array([(s.queryIdx,s.trainIdx)for s,t in n.knnMatch(b,y,k=2)if s.distance<t.distance*.735])
    A=(a[hits[:,0]]+.5)*811./q.shape[1]-.5
    B=x[hits[:,1]]
    good=(((A[:,0]-403)**2/191**2+(A[:,1]-306)**2/257**2)<1.05)&(A[:,0]>241)&(A[:,0]<573)
    H,mask=cv.findHomography(A[good],B[good],cv.USAC_MAGSAC,2.77)
    print(len(A),sum(good),mask.sum())
    e=np.linalg.norm(proj(H,A)-B,axis=1)
    print('glass',np.percentile(e[good&(e<6)],[20,50,90]))
    np.savez(cache/'cc12.npz',A=A,B=B,H=H)
    return H
# Measurements lie on the capital lips, frieze and abacus. The axis
# of each statue is eccentric relative to the octagonal stone shelf.
cap69=np.array([[165,240],[162,426],[161,557],[164,844],[165,954],[166,1122],
    [1449,219],[1442,403],[1447,524],[1449,808],[1449,944],[1447,1101],
    [436,275],[478,1000],[1172,263],[1138,991]],float)*.5
cap12=np.array([[598,802],[599,916],[599,977],[598,1149],[598,1222],[599,1302],
    [1317,799],[1317,914],[1318,975],[1317,1142],[1319,1221],[1319,1299],
    [747,824],[772,1237],[1165,823],[1141,1236]],float)
def cameras69(log=False):
    a=roses[:,:2]
    b=.44*roses[:,2:4]+.56*roses[:,4:6]
    xyz=np.column_stack(((b[:,0]/960-.5)*width,bottom+23.7-b[:,1]*.01,np.full(len(b),glass)))
    seen=np.arange(len(a))%4!=3
    img=[a,proj(projection12(),a)]
    p=fromNave(False,True)
    q=np.array([.031,1.57,132.,0.,.121,0.,10266.,960.,1444.,0.])
    e=np.array([4.131,1.68,23.709,22.364,21.493,19.598,18.814,17.77,1.905,.096])
    orig=np.r_[p,q,e]
    std=np.r_[1.08,.178,5.8,.04,.081,.016,159,21.,25.,.02,
               1.71,.25,6.14,.055,.078,.016,396,43.,87.,.02,
               .067,.151,.166,.184,.162,.172,.149,.145,.087,.06]
    def assess(arr):
        X,Y=arr[0:10],arr[10:20]
        span,depth,h1,h2,h3,h4,h5,h6,w,dy=arr[20:]
        basis=[[s*span,h+y,9.684+depth+d]for s in [-1,1]for h,y,d in [
           (h1,0,.0),(h2,0,.036),(h3,s*dy*.5,.002),(h4,s*dy*.5,.04),
           (h5,0,-.084),(h6,0,-.309)]]
        basis+=[[s*(span-w*(.92388 if h==h1 else 1.048)),h,9.684+.758] for s in [-1,1]for h in [h1,h5]]
        out=[project(t,xyz)-u for t,u in zip([X,Y],img)]
        err=[project(t,basis)-u for t,u in zip([X,Y],[cap69,cap12])]
        return out,err
    def cost(arr):
        (u,v),(w,r)=assess(arr)
        return np.r_[u[seen].ravel(),v[seen].ravel()*.76,w.ravel()*.463,r.ravel()*.795,(arr-orig)/std*2.436]
    opt=least_squares(cost,orig,loss='soft_l1',f_scale=2.28).x
    out,err=assess(opt)
    if log:
        print('fitted',opt.round(6))
        for u,w in zip(out,err):print('nose',R(u[seen])*1.414,R(u[~seen])*1.414,'lip',R(w)*1.414,'res',w.round().T.astype(int))
    return opt[:10],opt[10:20],opt[20:]
def wings(m,lift=0.,northern=False):
    for s in [-1,1]:
        m.bar((s*9,133,-7,10),(s*21,155+lift,-11,11),
              (s*27,154+lift,-16,7),(s*33,142,-18,6))
        if northern and s<0:
            m.bar((s*31,142,-17,6),(s*28,112,-13,4),(s*22,91,-17,2))
            continue
        m.bar((s*32,139,-18,8),(s*34,108,-16,6),(s*29,66,-14,4))
        m.garment([[42,26*s,2,-10,1],[75,25*s,6,-12,7],[113,20*s,13,-14,8],
            [136,19*s,15,-14,10],[151+lift,20*s,9,-14,9]],.73,(7,.036,.23))
        for j in range(5):
            x=29+1.8*j
            m.pleat((s*(x-7),146-3.4*j,-1-j*2,2.4),(s*(x-5.3),115-j*6,-6-j*1.6,2.5),
                    (s*(x-8.36),65-4.51*j,-9-j,1.44),(s*24,46-j*3.4,-7-j,.54))
def feet(m,dynamic=False):
    m.base(0)
    for s in [-1,1]:
        bias=7 if dynamic and s>0 else 0
        x=s*11.3
        m.bar((s*9,92,.6,11.6),(s*10.6+bias,73,5+bias,10.23),(x+bias,59,9+bias,9.1),
              (x+2+bias,40,6+bias*.65,9.8),(x+2,13,4,4.88),(x,9,9,4.85))
        m.orb(x,6,12,6.46,5.6,11.3)
        m.orb(x-s*1.1,5.4,17,6.8,3.48,7.5)
        m.bar((x-5,10,15,1.4),(x,11,17.4,1.4),(x+5,10,15,1.12))
        for j in range(4):m.orb(x-4.3+2.62*j,5,22.65-.57*j,1.54,1.69,2.7)
def bare(m):
    # Westmost, northern side. One hand hangs low and the other
    # crosses the body. Broad folded mantle across the hip.
    feet(m)
    m.head(-4.1,179.,6.,-.32,scale=1.052)
    wings(m,8.5,True)
    m.garment([[74,-1,18,-.2,13],[93,-3,21,1,17],[108,-5,16,1.4,15.3],
        [121,-5.3,16.8,1.81,15.2],[139,-4,21.3,1.,17.2],[151,-4,22.3,1.,16],
        [157,-3,19.2,1.4,12.4],[163,-2,9.2,1.,8.7]],.158,(4,.001,.28))
    for j in [-1,1]:
        m.orb(j*9.7-5,143+j*1.4,12.4,10.1,8.6,5.7)
        m.orb(j*19.8-4,149+j*2.1,.5,8.74,10.5,10.98)
    m.bar((-23,146,1,8.6),(-27,131,5,7.2),(-29,119,8,6.4),
        (-35,106,15,6.13),(-40,96,18,4.14))
    m.hand(-42,96,18,(-6.3,-9.1,4.2))
    m.bar((16,148,3,9.5),(15,136,8,8.34),(11,126,16,7.53),(1,121,22,6.21),
        (-17,112,25,3.93))
    m.hand(-17,112,25,(-7,-10,-1))
    m.garment([[7,9,15,-1,11],[25,5.5,22,1.3,15.95],[53,-1.1,25.8,1.87,19.12],
        [82,-.81,26.8,.6,21.54],[91,0,23.97,.5,19.8],[98,1,19,1,17.94]],1.176,(9,.012,.47))
    m.pleat((-27,83,8,3.5),(-13,84,24,5.3),(9,94,23,6.1),(20,99,4,3.1))
    m.pleat((-15,98,12,3.),(-9,94,23,5.),(20,85,14,3.),(28,67,3,2.1))
    m.pleat((-1,88,22,2.),(-9,63,26,4.),(-4,32,21,3.3),(0,13,12,1.3))
    m.pleat((7,89,19,3.),(3,64,27,2.61),(9,37,15,1.9),(10,15,11,1.1))
def tunic(m):
    feet(m,True)
    m.head(-3.5,176.5,4.,.185,scale=1.087)
    wings(m,8.13)
    m.garment([[67,3,28,-1,21],[73,1,32,-.65,22],[102,-2,26,-2,17],
        [116,-3.3,21,-.3,15],[145,-5,24.3,2,19],[152,-3,24.6,1.35,16.4],
        [158,-2.3,14.7,1.2,12.4],[162,-1,9.54,1.4,10]],1.2,(13,.003,.655))
    m.garment([[7,-17,5,-.91,3],[19,-18,6.5,1.82,8],[55,-20,8.74,.91,13],
        [74,-8.41,19.,4.19,9.86]],1.,(6,.014,.34))
    m.pleat((-25,151,13,2.74),(-8,142,23,3.32),(2,114,17,4.4),(15,93,19,2.76))
    m.pleat((-18,151,12,1.43),(-5,149,18,3.51),(13,141,15,3.12),(18,124,12,2.2))
    m.pleat((-12,117,15,2.21),(-12,96,22,4.62),(-8,74,24,3.36),(-6,71,20,1.55))
    m.bar((-21,146,3,9.),(-22,128,11,8.),(-17,122,17,7.),(-5,114,22,6.22),(13,105,25,4.21))
    m.bar((15,145,5,9.2),(22,125,6,7.4),(25,116,11,6.),(22,107,18,5.55))
    for s in [-1,1]:
        m.bar((s*19-2,147,6,10.62),(s*20,136,9,10.1))
        m.orb(s*21,134,10,11.51,4.,10.31)
        m.pleat((s*28,131,10,2.5),(s*20,135,20,2.4),(s*13,133,17,2.5))
    m.hand(13,105,25,(11,-4,-1.8))
    m.hand(22,107,18,(6.9,-10,6.3))
    m.pleat((-1,86,23,3.),(2,69,28,3.),(10,73,23,3.15),(21,72,19,3.5))
    m.pleat((-4,86,18,3.),(-3,65,20,4.),(-14,37,17,2.85),(-17,17,9.12,1.02))
def returnAngle(m,s):
    feet(m,True)
    m.head(s*4,173.8,4.6,-s*.27,scale=1.1)
    wings(m,2.78)
    m.garment([[8,-5,19,1.5,13],[36,-.91,25.2,1.,17],[62,1.2,21.3,5,21.9],
        [89,1.72,26.3,2.,17.13],[112,-.4,21.43,1.4,19.2],[144,-1,24.,2.,18.4],
        [155,1.22,16.03,1.,11.14]],1.28,(12,.014,1.1))
    for j in range(3):
        m.pleat((-25,127-19*j,5,2.),(-4,122-18*j,22,4.),(13,112-16*j,21,4.),(27,108-16*j,5,2.11))
    if s<0:
        m.bar((20,140,3,9.),(23,113,8,7.),(24,112,16,6.),(22,122,31,5.2))
        m.hand(22,122,31,(2,8,7))
    else:
        m.bar((-15,140,4,9.),(-20,114,8,7.),(-17,110,21,6.),(-3,117,28,5.4))
        m.hand(-3,117,28,(8,8,1))
def cast(i,count=9700):
    s=1 if i%2 else -1
    m=Model(.93)
    if i<2:(tunic if i else bare)(m)
    else:returnAngle(m,s)
    print('bounds',i,[float(m.F.take([0,-1],axis=j).min())for j in range(3)])
    V,T=m.mesh(count if i<2 else 6580)
    np.savez(cache/f'figure{i}.npz',V=V,T=T)
def pack(log=False):
    p,q,a=cameras69()
    vList=[];iList=[];mesh=[]
    for i in range(4):
        s=1 if i%2 else -1
        t=-s*(np.pi/4 if i>1 else 0)
        c,sn=np.cos(t),np.sin(t)
        M=np.array([[c,0,-sn],[0,1.,0],[sn,0,c]])
        f=np.load(cache/f'figure{i}.npz')
        z=1.913 if i<2 else 1.773
        y=[19.659,19.69,19.683,19.697][i]
        shift=[.017,.044,.104,-.114][i]
        V=f['V'].copy()
        V[:,0]*=[1.058,1.066,1.037,1.012][i]
        V[:,1]*=[1.027,1.018,.989,.993][i]
        V[:,2]*=.94
        if i>=2:
            V[:,0]+=np.interp(V[:,1],[0.,.61,1.26,1.79],[.048,0,.012,.063])*(-s)
            V[:,2]+=np.interp(V[:,1],[0.,1.52,1.79],[.048,.043,.086])
        if i==1:
            V[:,0]+=np.interp(V[:,1],[0,.42,.622,1.,1.8],[-.067,-.038,-.03,.0,.0])
        if i==0:
            V[:,0]+=np.interp(V[:,1],[.0,.5,1.1,1.55,1.83],[0.,.031,-.018,.007,.026])
        if i==2:
            hand=np.clip((V[:,2]-.146)*10.,0.,1.)
            V[:,1]+=hand*.085
            V[:,0]-=hand*.041
            V[:,0]-=.051
        if i==3:
            V[:,0]+=np.interp(V[:,1],[0.,1.52,1.81],[.084,.036,-.079])
        U=(V+[shift,y,z])@M+[a[0]*s,0.,9.684]
        if log:
            xy=2*project(p,U)
            print(i,len(V),len(f['T']),np.round(np.array([xy.min(0),xy.max(0)])).ravel())
        mesh.append((U,f['T']))
        iList.append(f['T']+sum(map(len,vList)))
        vList.append(U)
    return np.vstack(vList),np.vstack(iList),mesh
def matrix69(p):
    # Direct mapping of world positions onto the two cropped columns.
    A=Rotation.from_euler('YXZ',p[3:6]).as_matrix().T
    P=np.c_[A@frame.T,-A@(p[:3]+frame.T@datum)]
    K=np.array([[p[6],0,-p[7]],[0,-p[6],-p[8]],[0,0,-1]])
    return K@P
def saveCamera(out):
    p,q,a=cameras69()
    print(a.round(4))
    c=matrix69(p)
    proof=np.array([[140,20.,-4.1],[138.774,21.42,4.149],[140,24.,-2.35]])
    hom=np.c_[proof,np.ones(len(proof))]@c.T
    assert np.abs(hom[:,:2]/hom[:,2:]-project(p,(proof-datum)@frame)).max()<.007
    record=dict(projection=c.round(9).tolist(),span=round(a[0],6))
    (out/'piers.json').write_text(json.dumps(record,indent=2)+'\n')
    pv=p.copy()
    pv[6:9]*=1280./811
    pose=refCam(69,pv,1296)
    second=threeCamera(q,[1920.,2889.])
    print(json.dumps([pose,second]))
    shots=dict(rose=pose,choir=second)
    (here/'axialCapitals.json').write_text(json.dumps(shots,indent=2)+'\n')
    return shots
def packBinaries(folder):
    v,t,_=pack(True)
    V=(v-[0.,0.,9.684])*2096
    V[:,1]-=19*2096
    assert np.max(np.abs(V))<32768 and len(v)<65536
    with (folder/'choirFigures.bin').open('wb')as f:
        np.array([len(v),len(t)],'<u4').tofile(f)
        V.round().astype('<i2').tofile(f)
        t.astype('<u2').tofile(f)
def texture(folder):
    a=image(69,3244)
    # Use two disjoint 512 x 1074 regions at 2 pixels / unit.
    # Exclude the glass glints immediately behind the tips of the ribs.
    x,y=1024,240
    A=np.hstack((a[y:y+2148,:x],a[y:y+2148,-x:]))
    grey=A.mean(2)
    sat=A.max(2).astype('f')-A.min(2)
    edge=np.abs(np.arange(2048)[None,:]-1023.5)
    inside=(edge<243)&((sat>69)|(grey>241))
    inside=cv.dilate(inside.astype('u1'),cv.getStructuringElement(cv.MORPH_ELLIPSE,(19,19)))
    A=cv.inpaint(A,inside,5,cv.INPAINT_TELEA)
    A=cv.addWeighted(A,1.33,cv.GaussianBlur(A,(0,0),1.54),-.33,0.)
    # Preserve the studio of highlights on the sculpture. The diffuse
    # pass in the viewer relights these faces for changes of atmosphere.
    A=np.uint8(np.clip(((A/255.)**.857)*224.+12.,0,255))
    cv.imwrite(str(folder/'choirFigures.webp'),A,[cv.IMWRITE_WEBP_QUALITY,90])
    cv.imwrite(str(cache/'proof.jpg'),cv.resize(A,(740,776),interpolation=cv.INTER_AREA),[1,94])
def inspectCasts():
    p,q,_=cameras69()
    raw=image(69,3244)
    V,T,M=pack()
    boxes=[[83,498,278,895],[279,523,474,920],[1148,516,1343,913],[1337,480,1532,877]]
    slab=[]
    for (v,t),box in zip([M[j]for j in [0,2,3,1]],boxes):
        x,y,u,w=box
        mask=np.zeros(((w-y)*2,(u-x)*2),'u1')
        pos=np.int32(project(p,v)*4.+.5-[x*2,y*2])
        for tri in pos[t]:cv.fillConvexPoly(mask,tri,1)
        a=raw[2*y:2*w,2*x:2*u].copy()
        a=cv.convertScaleAbs(a,alpha=1.35,beta=14)
        a[cv.morphologyEx(mask,cv.MORPH_GRADIENT,np.ones((4,4),'u1'))>0]=[60,163,255]
        slab.append(a)
    cv.imwrite(str(cache/'castFit.jpg'),np.hstack(slab),[1,98])
