"""Survey 605/13, Dům U Kamenného zvonu.
Use IPR 79642 (2009) in metres. Ground at the outside wall varies 7.21
to 7.34 in city Y. The cameras have independent horizon shifts because
the published photographs have already had perspective corrections.
Fit on downsampled working copies, always sample textures at source size.
"""
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
import cv2, json, sys
from math import sin,cos,atan2
base=Path(__file__).resolve().parent
source=Path(sys.argv[1])/'zvon' if len(sys.argv)>1 else Path.cwd()
def axes(angle):
    return np.array([[cos(angle),0,sin(angle)],[0,1,0],[-sin(angle),0,cos(angle)]])
angle=-atan2(5.1,10.85)
world=axes(angle)
origin=[737.35,0.,-145.60]
width=np.hypot(5.1,10.85)
def town(local):return np.asarray(local)@world+origin
def local(xyz):return (np.asarray(xyz)-origin)@world.T
def pose(p):
    a,b,c=p[3:6]
    forward=np.r_[cos(a)*cos(b),sin(b),sin(a)*cos(b)]
    right=np.r_[-sin(a),0.,cos(a)]
    top=np.cross(right,forward)
    return np.stack((right*cos(c)+top*sin(c),top*cos(c)-right*sin(c),forward),axis=1)
def uv(p,g,center):
    q=(np.asarray(g)-p[:3])@pose(p)
    xy=q[...,:2]/q[...,2:]
    b=xy*[p[6],-p[6]*p[9]]+[0,p[7]]
    return center+b*(1.+p[8]*np.square(b/p[6]).sum(axis=-1,keepdims=True))
def project(p,g,i):return uv(p,g,centers[i])
def ray(p,uv,i):
    b=(np.atleast_2d(uv)-centers[i])/p[6]
    q=b
    for j in range(8):q=b/(1.+p[8]*np.square(q).sum(axis=1,keepdims=True))
    q=(q-[0,p[7]/p[6]])*[1,-1/p[9]]
    return np.c_[q,np.ones(len(q))]@pose(p).T
def wall(p,xy,i,d=0.,axis=0):
    D=ray(p,xy,i)
    return p[:3]+D*((d-p[axis])/D[:,axis])[:,None]

# Front mullions: apex at the inner edge of the hood, left and right
# jamb at the sill. Followed by the south corner, lower and upper string,
# frieze, both front parapet corners, ridge, bell and door measurements.
names=[117,118,95,94,115]
W=[800,800,800,1600,700]
files=['z%d-%d.jpg'%(n,960 if n==115 else 1920)for n in names]
H=[1095,1095,1198,1068,1068]
centers=np.column_stack((W,H))*.5
a117=[
 [255,565,232,679,275,679],[372,559,349,680,393,680],[493,555,468,677,516,677],
 [265,355,242,466,285,466],[377,348,354,458,398,459],[496,341,472,451,519,451]]
a118=[
 [220,604,204,716,236,711],[321,584,301,706,340,702],[430,562,409,691,455,685],
 [228,391,211,498,244,492],[323,360,307,474,340,466],[431,328,410,449,454,441]]
a95=[
 [241,609,227,697,255,695],[320,596,306,694,337,691],[409,585,392,686,428,683],
 [242,432,228,519,258,517],[321,412,308,506,338,502],[410,395,394,492,428,488]]
a94=[
 [451,835,433,929,469,929],[545,835,527,931,563,930],[639,834,621,930,658,928],
 [454,659,435,748,471,749],[547,656,528,746,566,746],[641,655,622,744,661,744]]
a115=[
 [153,594,135,702,169,699],[249,576,231,694,268,690],[358,560,338,682,381,677],
 [159,389,140,492,174,489],[254,366,236,473,274,467],[359,340,339,452,380,445]]
def obs(w,extra):
    return np.vstack((np.reshape(w,(-1,2)),np.asarray([p or [np.nan]*2 for p in extra])))
marks=np.asarray([
 obs(a117,[[602,978],[600,684],[599,453],[596,269],[596,225],[595,165],[162,204],
           [387,32],[499,19],[593,724],[361,751],[331,829],[395,829],[201,824],[255,825],[461,826],[525,825]]),
 obs(a118,[[554,1034],[531,684],[529,426],[525,226],[512,182],[511,117],[133,256],
           [405,53],[505,10],[535,733],[311,781],[290,862],[345,862],[172,874],[218,872],[409,864],[469,861]]),
 obs(a95,[[486,940],[486,686],[488,485],[487,318],[480,278],[480,221],[155,305],
          [388,117],[476,86],[486,722],[315,755],[297,816],[343,815],None,None,None,None]),
 obs(a94,[None,[717,938],[719,751],[721,595],[718,563],[718,511],[359,518],
          [576,303],[678,299],[714,966],[537,987],None,None,None,None,None,None]),
 obs(a115,[None,[458,680],[453,438],[449,249],[435,205],[433,151],None,
           [325,72],[421,40],[456,723],[242,771],[226,847],[278,845],None,None,None,None])
])
# Additional independent tie to the neighbouring building on D750 / 50 mm.
def school():
    fit=json.loads((base/'../../../web/europe/tyn/school.json').read_text())
    pts=[[.026,y,z] for z,y in fit['finials']]+[
        [-.149,fit['sill']+fit['height']*.5,z]for z in fit['windows']]
    X,Y,Z=np.asarray(pts).T
    room=np.column_stack((-29.811+X-.01505*Z,Y,Z))
    return local(room@axes(-np.arctan(.313))+[777.05,0.,-127.3])
schoolPoints=school()
schoolPix=np.array([[871,668],[920,612],[971,563],[1020,607],[1109,625],[1197,590],[1266,536],[1327,586],[1393,636],
           [891,914],[969,913],[1046,912],[1204,908],[1286,906],[1370,905]])

def geometry(w):
    z1,z2,z3,u1,u2,u3,b1,t1,b2,t2,r1,r2,lo,hi,base,lip,cap,door,h,dh,dw=w
    def jamb(z,y,t,r):return [[-.036,t,z],[-.036,y,z-r],[-.036,y,z+r]]
    G=[p for z,y,t,r in [(z,b1,t1,r1)for z in w[:3]]+[(z,b2,t2,r2)for z in w[3:6]]for p in jamb(z,y,t,r)]
    G.extend([[.037,7.334,width-.087],[-.132,lo,width+.023],[-.132,hi,width+.023],[0,base,width],
        [-.405,lip,width-.031],[-.432,cap,width-.031],[-.432,cap,-.638],
        [7.0422,38.164,4.2450],[7.0205,38.124,7.9520],[-.191,lo-1.039,width-.061],
        [-.06,h,door],[.267,dh,door-dw],[.267,dh,door+dw],
        [-.023,dh+.138,door-4.32],[-.023,dh+.138,door-2.73],
        [-.023,dh+.138,door+2.69],[-.023,dh+.138,door+4.30]])
    return np.asarray(G)
w0=np.array([3.01,6.095,9.278,3.01,6.095,9.278,15.206,18.387,21.084,24.205,.61,.61,15.04,20.918,26.13,26.852,28.525,6.07,13.255,11.217,.864])
sc=np.r_[[.206]*6,[.24,.4,.32,.4,.04,.04,.175,.25,.21,.241,.067,.19,.31,.276,.083]]
# Optical centres include the vertical shift of the corrected image.
c0=np.array([
 [-38.,8.9,14.7,-.177,.015,.0,1415,365,.0],
 [-28.,8.9,26.6,-.551,.067,.0,1292,355,.0],
 [-29.,8.9,25.1,-.535,.005,.0,1167,278,.0],
 [-64.,8.84,31.,-.146,.005,.0,2222,513,.0],
 [-24.,8.99,21.3,-.436,.031,.0,1120,388,.0]])
cs=np.array([[7,.237,7,.136,.075,.024,89,83,.061],
 [6,.234,6,.137,.079,.024,83,82,.061],[7,.241,7,.145,.056,.024,59,75,.055],
 [8,.259,9,.146,.055,.028,124,122,.071],[6,.248,6,.14,.055,.028,98,64,.066]])
c0=np.c_[c0,np.ones(5)]
cs=np.c_[cs,[.022,.025,.014,.018,.029]]
mask=np.isfinite(marks[:,:,0])
hold=[[0,7,14,19,27],[4,10,15,21,29],[1,6,12,20,28],[3,11,17,23,27],[2,9,16,19,25]]
for i,h in enumerate(hold):mask[i,h]=False
def split(x):return x[:50].reshape(5,10),x[50:]
def errors(C,w):
    G=geometry(w)
    return np.stack([project(c,G,i) for i,c in enumerate(C)])-marks
def testSchool(C):return project(C[3],schoolPoints,3)-schoolPix
def rms(e):return np.sqrt(np.mean(np.sum(e*e,axis=-1)))
def prior(v):return v*np.sqrt(1+.099*v*v)
def err(x):
    C,w=split(x)
    E=errors(C,w)
    return np.r_[E[mask].ravel(),testSchool(C).ravel()*.694,prior((C-c0)/cs).ravel()*1.56,
        (w-w0)/sc*1.06, 
        # Independent I3S façade bands and dark centres on the city mesh.
        (w[:6]-[2.703,5.82,9.03,2.70,5.84,9.04])*14.,
        (w[[12,13,15,16]]-[14.84,20.83,26.97,28.525])*17.,(w[:3]-w[3:6])*17.,(w[[6,8]]-w[[12,13]]-.164)*21.,(w[11]-w[10])*38.]
def fit():
    sol=least_squares(err,np.r_[c0.ravel(),w0],loss='soft_l1',f_scale=3.,max_nfev=134)
    return split(sol.x)
C,w=fit()
E=errors(C,w)
def report():
    print('C',C.round(4));print('W',w.round(4))
    for i,p in enumerate(C):print(names[i],mask[i].sum(),np.round([rms(E[i,mask[i]]),rms(E[i,hold[i]])],2))
    print('school',rms(testSchool(C)).round(2),testSchool(C).mean(axis=0).round(2))
if __name__=='__main__':report()

credits={
  "94": {
    "author": "Tilman2007",
    "source": "https://commons.wikimedia.org/wiki/File:Praha_1,_Starom%C4%9Bstsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_605-13_20170809_001.jpg",
    "license": "CC BY-SA 4.0",
    "date": "2017-08-09"
  },
  "95": {
    "author": "Tilman2007",
    "source": "https://commons.wikimedia.org/wiki/File:Praha_1,_Starom%C4%9Bstsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_605-13_20170809_002.jpg",
    "license": "CC BY-SA 4.0",
    "date": "2017-08-09"
  },
  "115": {
    "author": "Jiří Novák",
    "source": "https://commons.wikimedia.org/wiki/File:Praha-Star%C3%A9_M%C4%9Bsto,_Starom%C4%9Bstsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_%C4%8Dp._605,_d%C5%AFm_U_Kamenn%C3%A9ho_zvonu.JPG",
    "license": "CC BY-SA 3.0",
    "date": "2005-10-01"
  },
  "116": {
    "author": "PavelBerger",
    "source": "https://commons.wikimedia.org/wiki/File:P%C5%AFdorysy_U_Zvonu.jpg",
    "license": "CC BY-SA 4.0",
    "date": "2015-05-22"
  },
  "117": {
    "author": "VitVit",
    "source": "https://commons.wikimedia.org/wiki/File:SN_U_kamenn%C3%A9ho_zvonu_1.jpg",
    "license": "CC BY-SA 4.0",
    "date": "2012-09-10"
  },
  "118": {
    "author": "VitVit",
    "source": "https://commons.wikimedia.org/wiki/File:SN_U_kamenn%C3%A9ho_zvonu_2.jpg",
    "license": "CC BY-SA 4.0",
    "date": "2012-09-10"
  }
}
loc=base/'../../../web/europe/prague/stoneBell'
def read(i):
    original=source/('z%d--1.jpg'%names[i])
    return cv2.imread(str(original if original.is_file() else source/files[i]))
def projective(i,image,xyz):
    p=project(C[i],xyz,i)
    factor=np.r_[image.shape[1]/W[i],image.shape[0]/H[i]]
    return cv2.remap(image,((p+.5)*factor-.5).astype('f4'),None,cv2.INTER_CUBIC)
def diagnostics():
    # World Y upwards. 100 samples per metre at the lower reveal, all
    # resampling goes back to the photos rather than the working copies.
    for i in range(len(C)):
        I=read(i)
        y,z=np.mgrid[:2270,:1350]/100
        grid=np.stack((0.*y,29.5-y,z-.86),axis=-1)
        cv2.imwrite(str(source/f'front{i}.jpg'),projective(i,I,grid),[1,97])
        if i in (1,2,4):
            y,x=np.mgrid[:2270,:1510]/100
            grid=np.stack((14.3-x,29.5-y,width-.077+.0405*(14.3-x)),axis=-1)
            cv2.imwrite(str(source/f'side{i}.jpg'),projective(i,I,grid),[1,97])
        y,z=np.mgrid[:1390,:1250]/100
        grid=np.stack(((39-y-24.034-.001*z)/2.0059,39-y,z-.2),axis=-1)
        cv2.imwrite(str(source/f'pitch{i}.jpg'),projective(i,I,grid),[1,97])
def save():
    results={}
    dest=source/'corrected'
    dest.mkdir(exist_ok=True)
    for i,key in enumerate(names):
        p=C[i];I=read(i)
        width0,height0=W[i],H[i]
        width1,height1=(1248,round(height0*1248/width0)) if i!=3 else (1600,1068)
        if key==115:width1,height1=width0,height0
        Y,X=np.mgrid[:height1,:width1]
        b=np.stack(((X+.5)/width1-.5,(Y+.5)/height1-.5),axis=-1)*[width0,height0]
        zoom=max(1.003,float(np.max([1,p[9]])))+max(0,p[8])*np.square(centers[i]/p[6]).sum()
        d=b*[1.,p[9]]/zoom
        uv=centers[i]+d*(1.+p[8]*np.square(d/p[6]).sum(axis=-1,keepdims=True))
        uv*=np.r_[I.shape[1]/width0,I.shape[0]/height0]
        fixed=cv2.remap(I,(uv-.5).astype('f4'),None,cv2.INTER_LANCZOS4)
        center=pose(p)
        cv2.imwrite(str(dest/f'house{key}.jpg'),fixed,[1,97])
        def fl(a):return np.round(a,8).tolist()
        eyes=town(p[:3]);forward=center[:,2]@world
        up=center[:,1]@world
        # A second, centred view keeps the doorway and attic in frame
        # for ordinary touring after the comparison has been closed.
        aim=forward+up*p[7]/(p[6]*p[9])
        results[f'house{key}']=dict(w=width1,h=height1,photo=credits[str(key)],fitWidth=width0,
           eye=fl(eyes),target=fl(eyes+forward*13),up=fl(up),free=fl(eyes+aim*13),
           fov=fl(np.rad2deg(2*np.arctan(height0/(2*p[6]*zoom)))),
           shift=fl(-2*zoom*p[7]/(height0*p[9])),
           n=int(mask[i].sum()),rms=fl(rms(E[i,mask[i]])),held=fl(rms(E[i,hold[i]])),
           local=fl(p),heldMarks=hold[i],zoom=fl(zoom))
    (base/'bell.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
    loc.mkdir(parents=True,exist_ok=True)
    (loc/'survey.json').write_text(json.dumps({
        'windows':w[:6].round(4).reshape(2,3).tolist(),'levels':w[6:10].round(4).tolist(),
        'radius':w[10:12].round(4).tolist(),'bands':w[12:17].round(4).tolist(),
        'entry':w[17:].round(4).tolist()
    },indent=2)+'\n')

# Exterior surface atlas. A separate map retains the long span of actual
# exposed slate on the west pitch, including the alternating diagonal joints.
def emit(path,A,q=92):
    cv2.imwrite(str(path),np.clip(np.rint(A),0,255).astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,q])
def ortho(i,name):
    return cv2.imread(str(source/(name+str(i)+'.jpg'))).astype('f4')
def area(dst,A,xy,uv,pad=0):
    x,y,r,b=xy;u,v,w,h=uv
    patch=cv2.resize(A[v:h,u:w],(r-x,b-y),interpolation=cv2.INTER_CUBIC)
    if pad:
        X,Y=np.meshgrid(np.arange(r-x),np.arange(b-y))
        a=np.clip(np.minimum.reduce([X,r-x-X-1,Y,b-y-Y-1])/pad,0.,1.)[...,None]
        patch=dst[y:b,x:r]*(1-a)+patch*a
    dst[y:b,x:r]=patch
def face():
    # Register the three published photographs to the jamb/sill positions
    # rather than blending exposures from different years at the openings.
    front=ortho(3,'front');sun=ortho(0,'front');angle=ortho(1,'front')
    y,z=np.mgrid[:2270,:1350].astype('f4')
    up=np.clip((1150-y)/544.,0,1)
    cent=w[:3]*100+86
    upper=w[3:6]*100+86
    X=np.interp(z,[86,*cent,1280],[91,350,678,1004,1266])*(1-up)+np.interp(z,[86,*upper,1280],[91,351,675,1006,1269])*up
    Y=np.interp(y,[1,316,2950-w[9]*100,2950-w[8]*100,2950-w[7]*100,2950-w[6]*100,1540],
        [0,318,545,844,1146,1464,1540])
    A=cv2.remap(front,X.astype('f4'),Y.astype('f4'),cv2.INTER_LANCZOS4)
    # Uniformly-lit stone to the left of the masonry belongs behind the
    # projecting cornice of the Kinský palace. Keep that cornice in its mesh.
    k=(np.clip((z-65.)/1210.,0,1)-.46)*2
    A*=np.clip(1.038-.16*k,.87,1.23)[...,None]
    area(A,A,(40,373,218,850),(412,391,588,854),11)
    area(A,A,(18,824,113,1488),(390,825,485,1489),6)
    base=sun.copy()
    area(base,angle,(874,1808,1276,2131),(878,1811,1279,2132),12)
    # The exhibition used matching small posters in both rectangular
    # openings. The right one is obscured by a barrier in the 2012 shot.
    area(base,sun,(919,1838,1149,2109),(149,1836,379,2107),7)
    area(base,sun,(1151,1804,1299,2198),(396,1550,538,1944),9)
    area(base,sun,(795,1918,950,2184),(401,1610,539,1876),8)
    area(base,sun,(430,2054,555,2217),(397,1580,512,1743),6)
    area(base,sun,(552,1888,772,2215),(563,1874,767,1943))
    area(base,sun,(749,1998,814,2203),(509,1791,574,1996),8)
    area(base,sun,(767,2080,1278,2222),(118,2082,435,2224))
    area(base,sun,(431,2112,541,2227),(330,2112,405,2227))
    area(base,angle,(60,1470,130,2219),(91,1470,161,2219))
    # Keep only the masonry around the sculpted bell. Its relief and
    # cast shadow must move with the scene's light.
    area(base,sun,(1102,1450,1300,1656),(847,1450,1045,1656),10)
    a=np.clip((y-1465.)*.08,0,1)[...,None]
    base*=np.array([1.098,1.038,.997])[None,None]
    layer=A*(1-a)+base*a
    # The lower doorstep and all occluded joints are three-dimensional.
    # Do not let pixels of the umbrella or barrier leak past the base course.
    area(layer,layer,(31,2127,455,2226),(137,2096,411,2192))
    area(layer,layer,(772,2127,1312,2226),(137,2096,411,2192))
    area(layer,layer,(783,2104,886,2207),(313,2090,416,2193),5)
    area(layer,sun,(1110,1560,1270,1748),(863,1562,1023,1750),7)
    layer[2187:]=layer[2186:2187]
    area(layer,layer,(80,1450,129,2080),(130,1450,169,2080))
    area(layer,layer,(1252,1446,1297,2118),(1220,1451,1251,2123))
    layer[845:1477,1260:]=layer[845:1477,1259:1260]
    return layer

def slate():
    P=ortho(3,'pitch')
    # A 100 px / metre rectification of the west roof. The repeated diagonal
    # joints are 16 px horizontally and 14 px vertically in elevation. Only
    # the strip behind the parapet and three dormers use adjacent samples.
    y,x=np.mgrid[0:1390,0:1250].astype('f4')
    repair=np.zeros(x.shape,'f4')
    # Use the visible portions of this pitch again at each covered edge.
    for x0,x1,y0,y1 in [(347,482,610,767),(744,888,610,769),(536,708,326,493)]:
        repair[y0:y1,x0:x1]=1.
    repair=np.maximum(repair,np.maximum(y>804,y<94))
    repair=np.maximum(repair,abs(x-(642-.013*y))>np.interp(y,[85,743,850],[148,364,396]))
    repair=cv2.GaussianBlur(cv2.dilate(repair,np.ones((9,9),'uint8')),(15,15),3)
    # Shift by near-whole repeats rather than scaling slate near the ridge.
    u=x.copy();v=y.copy()
    dy=np.where(y<183,211.,np.where(y>804,np.where(y>1022,-533.,-322.),0.))
    dx=np.round(dy/14)*-.178
    u+=dx;v+=dy
    shift=np.rint((643-u)/159.4)*159.4
    u+=shift;v+=shift*.008
    u+=np.where((v>319)&(v<498),159.4,0.)
    U=cv2.remap(P,u.astype('f4'),v.astype('f4'),cv2.INTER_CUBIC)
    A=P*(1.-repair[...,None])+U*repair[...,None]
    return A

def cloth():
    # Author's 2012 portrait photograph on the side facing the Týn School,
    # and the lead glazing, timber threshold and exhibition posters at west.
    B=ortho(1,'side')
    F=ortho(0,'front')
    D=ortho(3,'front');P=ortho(3,'pitch')
    A=np.zeros((1024,1024,3),'f')
    def pick(asset,dest,src,k=(1.,1.,1.)):
        x,y,w,h=dest
        u,v,r,b=src
        a=cv2.resize(asset[v:b,u:r],(w,h),interpolation=cv2.INTER_CUBIC)*k
        A[y-4:y+h+4,x-4:x+w+4]=np.pad(a,((4,4),(4,4),(0,0)),mode='edge')
    pick(B,(8,8,410,255),(671,325,1081,580),(.98,.963,.94))
    pick(D,(432,8,330,242),(730,323,1060,565))
    pick(D,(784,8,218,241),(774,510,882,646))
    pick(D,(8,280,90,249),(303,735,353,838),(.86,.92,.92))
    pick(D,(114,280,90,249),(684,1279,740,1460))
    pick(D,(220,280,90,249),(308,1280,356,1464))
    pick(D,(326,280,90,249),(692,692,743,838))
    pick(F,(432,280,112,182),(275,1889,354,2052))
    pick(P,(562,280,112,108),(782,693,868,760))
    pick(D,(682,280,121,253),(807,1161,866,1410))
    pick(F,(823,280,182,211),(436,1546,560,1690))
    pick(F,(8,560,290,410),(598,1869,690,1982))
    pick(F,(320,560,520,305),(487,1570,708,1699))
    pick(P,(563,408,109,98),(370,687,465,759))
    pick(F,(318,880,514,121),(300,2124,411,2164))
    pick(F,(855,515,148,482),(1118,1580,1166,1800))
    return A
def bake():
    loc.mkdir(parents=True,exist_ok=True)
    emit(loc/'facade.webp',face(),94)
    emit(loc/'slates.webp',slate(),94)
    emit(loc/'details.webp',cloth(),93)
if __name__=='__main__':
    save();diagnostics();bake()
