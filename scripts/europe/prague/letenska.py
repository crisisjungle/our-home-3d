"""Plate registration and texture coordinates for the Tomášská junction.
Use the photographs at the dimensions in letenska_media.json and original
ground and eave geometry. Run outside the source tree, in the Prague cache.
"""
from pathlib import Path
import cv2,json
import numpy as np
from scipy.optimize import least_squares
from mala_terrain import patch
from vitus_west_match import project,rotation
from velikovsky import frame,balance,xyz
HERE=Path(__file__).resolve().parent
WEB=HERE.parents[2]/'web/europe'
MEDIA=json.loads((HERE/'letenska_media.json').read_text())
def load(key):
    return cv2.imread(str(Path(MEDIA[key]['file']).relative_to('prague')))
def world(a,c):
    a=np.asarray(a);e=np.asarray(c)-a;e=e/np.linalg.norm(e)
    def at(u,h,d=0):
        x,z=a+u*e+d*np.array([-e[1],e[0]])
        return [x,h,z]
    return at
def camera(key,anchors,eye,seed,spread=(8,.52,12,.26,.16,.034,.195,.074),verbose=False,width=None):
    h,w=load(key).shape[:2]
    scale=width/w if width else 1
    frame=(round(w*scale),round(h*scale))
    p0=np.float64([*eye,*seed,frame[1]*.5])
    pts=np.array([p for p,pixel in anchors])
    obs=np.float64([pixel for p,pixel in anchors])
    sigma=np.array(spread)*[1,1,1,1,1,1,seed[-1],frame[1]]
    def residual(p):
        # Include the actual wall of the palace on the observer's left.
        # A free fit can put the 2010 camera just inside its corner.
        outside=max(.0,p[2]+179.45-.57767*(p[0]+538.95)+.754)*120 if key=='tom4' else .0
        return np.r_[(project(p,frame,pts)-obs).ravel(),(p-p0)/sigma*3.5,outside]
    res=least_squares(residual,p0,loss='soft_l1',f_scale=4.25,max_nfev=105)
    p=res.x
    v=project(p,frame,pts)-obs
    d=np.linalg.norm(v,axis=1)
    if verbose:
        print(key,p.round(4),'rms',np.sqrt(np.mean(d*d)).round(2),'peak',d.max().round(2),'h',round(float(patch().sample(p[[0,2]])),3))
        print('over 7',[(i,e.round(1).tolist())for i,e in enumerate(v) if np.linalg.norm(e)>7][:9])
    return (p,frame,d)
def rect(key,pose,at,a,c,lo,hi,pitch,depth=0):
    p,size,_=pose
    img=load(key)
    pts=[at(u,h,depth) for u,h in [(a,hi),(c,hi),(c,lo),(a,lo)]]
    src=project(p,size,pts)*np.array(img.shape[:2][::-1])/size
    return frame(img,src,round(pitch*(c-a)),round(pitch*(hi-lo)))
def photo(key,pose,title,read,name=None):
    p,(w,h),d=pose
    name=name or key
    r=rotation(p);look=p[:3]+r[2]*35.
    fov=round(float(np.rad2deg(2*np.arctan(.5*h/p[6]))),6)
    vec=lambda a:a.round(7).tolist()
    lift=np.array([0,max(1.63+float(patch().sample(p[[0,2]]))-p[1],0),0])
    # The 2016 panorama was taken through an opening in the bell tower.
    # The public envelope closes that opening. Step through in free flight
    # and clip the near wall only in the documentary comparison.
    if key=='tom43':lift=lift+r[2]*3.6
    credit=MEDIA[key]
    img=load(key)
    k=min(1,1440/max(img.shape[:2]))
    if k<1:img=cv2.resize(img,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(WEB/'photographs/nicholas'/f'{name}.webp'),img,[cv2.IMWRITE_WEBP_QUALITY,93])
    offset=float(p[8]) if len(p)>8 else 0.
    return dict(key=name,title=title,read=read,frame=[w,h],n=len(d),eye=vec(p[:3]),target=vec(look),up=vec(-r[1]),
      fov=fov,hShift=round(-2*offset/w,9),shift=round(float(1-2*p[7]/h),8),rms=round(float(np.sqrt(np.mean(d*d))),3),peak=round(float(max(d)),3),
      photo={k:credit[k]for k in ['source','file','author','license','date','terms']if k in credit},
      fly=dict(eye=vec(p[:3]+lift),target=vec(look+lift+(r[1]*(h*.5-p[7])-r[0]*offset)*35./p[6]),up=vec(-r[1]),fov=fov))

# The main palace has FOUR openings. Two more to the west belong
# to the recessed wing. These points are registered in the roof frame.
palace=world([-517.45,-230.85],[-498.15,-229.4])
PX=[3.333,7.268,12.306,16.514]
def stern(verbose=False,street=False):
    fixed=[palace(9.866,32.84),palace(3.91,30.78),palace(15.74,30.78),
        palace(0,26.5),palace(19.354,26.64)]
    for h in [25.093,21.946,20.45,17.285,15.688]:
        fixed.extend(palace(x,h) for x in PX)
    fixed.extend([palace(9.835,18.604,.113),palace(9.841,20.736,.113),palace(9.849,17.281,.19),
                  palace(7.263,27.116),palace(12.291,27.116)])
    anchors={
     'stern14':[(313,193),(223,216),(403,217),(160,288),(456,289),
        (213,310),(274,310),(353,310),(416,310),(213,351),(274,351),(353,351),(416,351),
        (214,380),(275,380),(353,381),(418,381),(214,424),(275,424),(353,424),(418,424),
        (212,449),(269,449),(352,448),(417,448),(313,403),(313,373),(313,423),(274,271),(353,272)],
     'stern0':[(527,21),(361,92),(712,37),(250,238),(837,164),
        (348,264),(459,245),(616,226),(758,210),(344,347),(461,335),(617,324),(762,313),
        (342,389),(458,380),(613,365),(764,350),(339,484),(458,482),(620,477),(769,466),
        (338,537),(454,535),(619,530),(772,524),(537,435),(537,369),(537,481),(463,184),(616,162)],
     'stern16':[(605,20),(418,42),(786,71),(260,160),(951,201),
        (395,209),(544,216),(722,224),(853,234),(393,309),(545,314),(732,320),(875,328),
        (391,359),(551,362),(742,364),(888,376),(390,491),(560,492),(766,491),(924,490),
        (386,563),(567,561),(780,557),(951,555),(663,440),(655,359),(666,491),(532,156),(696,168)]}
    poses={}
    for key,obs in anchors.items():
        a=list(zip(fixed,obs))
        if key=='stern14':
            a.extend([(xyz(6.24,30.65,-.16),(553,226)),(xyz(6.24,28.239,-.1),(553,262)),
                (xyz(1.14,27.23,-.12),(479,276)),(xyz(11.1,27.23,-.12),(625,277)),
                (xyz(4.013,21.05,-.17),(522,379)),(xyz(13.79,23.818,.98),(667,333)),
                (xyz(6.598,14.32,-.28),(552,474)),(xyz(1.982,14.32,-.28),(492,474)),
                (xyz(4.114,9.65,.18),(528,546))])
            poses[key]=camera(key,a,[-504,12,-177],[1.699,.21,0,850],verbose=verbose)
        elif key=='stern0':
            a.extend([(palace(10.73,10.46,-.54),(560,725)),(palace(14.96,10.26,-.58),(716,738)),
                     (palace(18.79,10.02,-.55),(866,750))])
            poses[key]=camera(key,a,[-493,11.34,-205],[1.19,.273,.01,916],verbose=verbose)
        else:poses[key]=camera(key,a,[-510,12.45,-217],[1.734,.453,.043,594],verbose=verbose)
        if street and key!='stern16':poses[key]=crossing_pose(key,poses[key],a,verbose)
    return poses
# The centre of the cropped 2015 frame is displaced from the optical
# axis. Tying only the two frontages leaves the clock about 41px out.
# Retain the original facade-only calibration when projecting textures.
def crossing_pose(key,pose,anchors,verbose):
    p,size,d=pose
    long=key=='stern14'
    # MHMP inventory, 30 June 2026. Coordinates identify the support;
    # glass and clock centre heights are estimated from S0, S14, mT35.
    lamps=[(-511.811,-217.406,6.7,(251,405)if long else (191,375)),
           (-508.258,-214.403,3.84,(324,461)if long else (263,497))]
    if long:lamps.append((-485.781,-211.583,6.7,(810,420)))
    posts=[([x,float(patch().sample([x,z]))+h,z],pt)for x,z,h,pt in lamps]
    B=world([-482.476,-218.074],[-484.765,-185.807])
    x,z=-502.44855,-197.03331
    frame=[
     (B(2.3373,38.794,-2.1444),(832,21)),(B(2.3373,31.31,-2.1444),(834,147)),
     (B(0,26.45,.148),(786,253)),(B(0,15.24,0),(792,446)),
     ([x,float(patch().sample([x,z]))+3.181,z],(599,465)),
     ([-526.1,39.29,-231.4],(28,88)),([-526.1,34.92,-231.4],(26,155))] if long else []
    check=[
        (B(3.91,14.404,-.01),(843,464)),(B(8.77,14.404,-.01),(915,454)),
        (B(9.07,33.61,0),(898,50)),(B(6.34,9.43,0),(873,550)),
        (palace(3.333,16.485,.421),(211,430)),(palace(2.345,15.818,.118),(197,442)),
        (palace(4.35,15.81,.118),(226,442)),(palace(9.866,32.212,0),(312,204)),
        (xyz(6.2,28.19,.1),(554,262))] if long else [
        (palace(3.333,16.485,.421),(333,514)),(palace(2.345,15.818,.118),(306,536)),
        (palace(4.35,15.81,.118),(367,534)),(palace(9.866,32.212,0),(529,39))]
    groups=[anchors,posts]+([frame]if long else [])
    def residual(q,g):
        X,Y=map(np.array,zip(*g))
        return project(q,size,X)-Y+[q[8],0.]
    q0=np.r_[p,0.]
    def error(q):
        e=np.concatenate([residual(q,g)*k for g,k in zip(groups,[1.,1.,.72])])
        return np.r_[e.ravel(),(q-q0)*3./[6,.294,11,.16,.22,.017,159,77,41]]
    q=least_squares(error,q0,loss='soft_l1',f_scale=6.8,x_scale='jac').x
    rms=lambda a:np.round(np.sqrt(np.mean(np.sum(a*a,axis=1))),3)
    if verbose:
        for v in [q0,q]:
            print(key,'facade / post / context (if any) / check',*[rms(residual(v,g)) for g in groups+[check]])
    assert rms(residual(q,posts))<7
    if long:assert rms(residual(q,check))<13
    return q,size,np.linalg.norm(np.concatenate([residual(q,g)for g in groups]),axis=1)

def stone(z,k):
    return balance(z,k,[176,200,226])
def palace_atlas(poses):
    # A frontal afternoon view and a second, cable-free raking view.
    # The two plates share the IPR frame. Use the latter for the flowers
    # over the windows and the former where it is obstructed by a pole.
    low=rect('stern0',poses['stern0'],palace,0,20,9,34,36)
    high=rect('stern16',poses['stern16'],palace,0,20,9,34,36)
    out=np.zeros((1080,1200,3),'u1')
    a=balance(low,[142,182,203],[167,202,227])
    b=balance(high,[186,217,247],[167,202,227])
    out[:900,:720]=a
    for yy,end in [(0,654),(295,649),(444,615),(601,449)]:
        bottom=295 if yy==0 else 444 if yy==295 else 601 if yy==444 else 767
        out[yy:bottom,31:end]=b[yy:bottom,31:end]
    out[462:603,508:614]=b[462:603,508:614]
    out[599:642,29:320]=b[599:642,29:320]
    out[642:694,30:203]=b[642:694,30:203]
    out[643:773,65:175]=b[643:773,65:175]
    # Registered dark stone from the middle pier used on hidden side faces.
    out[902:1078,:336]=cv2.resize(a[650:838,312:373],(336,176))
    out[907:1077,344:714]=cv2.resize(b[309:429,48:66],(370,170))
    q=load('stern7')
    out[:1000,720:1200]=cv2.resize(q[73:1071,241:721],(480,1000),interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(WEB/'prague/mala/sternberg.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,96])
    cv2.imwrite('stern.jpg',out,[1,96])
NW=[-452.4,43.54,-256.35]
SW=[-451.55,43.54,-248.6]
SE=[-442.5,43.54,-249.6]
NE=[-443.35,43.54,-257.35]
towerWest=world(NW[::2],SW[::2])
towerSouth=world(SW[::2],SE[::2])
hotelW=world([-472.55,-247.4],[-473.35,-232.3])
hotelS=world([-473.35,-232.3],[-459.55,-232.65])
def thomas(verbose=False):
    beseda=world([-482.476,-218.074],[-484.765,-185.807])
    p=beseda(2.3373,38.794,-2.1444)
    top=[-447.6,69.64,-252.85]
    # The circular window precedes the two upper louvre openings, and all three eaves
    # corners are measured independently of the Calvary on the apex.
    fixed=[top,NW,SW,SE,towerWest(3.898,34.88,.069),towerWest(3.906,40.65),towerSouth(4.54,40.586),
          xyz(6.24,30.645,-.179),xyz(6.24,28.23,-.137),xyz(11.13,27.2,.044),
          xyz(13.879,27.458,-.513),xyz(13.79,23.818,.978),p,
          beseda(2.3373,31.336,-2.1444),beseda(0,26.335),hotelS(0,22.62),[-466.15,28.58,-239.]]
    obs={
      'tom4':[(242,48),(166,342),(243,331),(301,355),(203,451),(209,370),(267,376),
        (29,343),(26,395),(103,435),(148,438),(148,515),(409,197),(410,340),(344,451),(225,564),(216,480)],
      'tom5':[(209,236),(120,651),(230,635),(298,668),(176,784),(180,689),(258,694),
        (21,627),(22,697),(125,754),(178,772),(175,856),(553,431),(551,629),(462,765),(248,912),(235,808)]}
    out={}
    for i,(key,read) in enumerate(obs.items()):
        out[key]=camera(key,list(zip(fixed,read)),[-539+i*2,13.18,-179-i*9],[2.522+i*.061,.205,.008,[1512,1842][i]],
            spread=(6,.582,9,.225,.17,.035,.244,.11),width=640,verbose=verbose)
    return out
def thomas_plates():
    poses=thomas(True)
    return [photo('tom4',poses['tom4'],'圣多马堂 · 傍晚的圆窗','从两座山墙之间看钟塔，下方的弧形山墙只露出一角。2010 年的车流和临时广告没有复制。'),
            photo('tom5',poses['tom5'],'圣多马堂 · 八棱铜尖顶','从金球往下看，八条棱线在钟楼上方转成四方檐口。再比较圆窗与近处凸窗金球的遮挡。')]
def lookout(verbose=False):
    # A. Savin, looking from the belfry across both sides of the square.
    hall=world([-482.476,-218.074],[-484.765,-185.807])
    anchors=[
      ([-447.6,69.64,-252.85],(458,68)),(NW,(431,205)),(SW,(462,206)),(SE,(485,203)),
      (towerWest(3.9,34.76),(446,251)),(palace(9.873,32.84),(263,342)),
      (palace(3.91,30.78),(218,365)),(palace(15.74,30.78),(305,348)),
      (palace(0,26.54),(184,411)),(palace(19.34,26.53),(327,377)),(palace(9.812,18.65,.114),(262,456)),
      (xyz(6.24,30.646,-.179),(369,331)),(xyz(6.24,28.23,-.137),(369,351)),
      (xyz(13.879,27.458,-.513),(414,349)),(xyz(13.79,23.818,.978),(414,373)),
      (xyz(4.6,20.96,-.173),(355,408)),(xyz(0,9.836),(328,507)),
      (hall(2.3373,38.794,-2.144),(499,265)),(hall(16.4694,45.289,-2.667),(593,223)),
      (hall(30.36,39.07,-1.9702),(704,290)),
      (hall(0,26.336),(478,361)),(hall(32.347,26.336),(714,416)),
      (hall(32.347,10.136),(711,575)),(hotelS(0,22.62),(446,353))]
    fit=camera('tom43',anchors,[-557,54,-154],[2.44,-.048,0,766],
      spread=(13,7,15,.31,.27,.043,.36,.37),verbose=verbose)
    if verbose:
        print(np.c_[np.array([p for w,p in anchors]),project(fit[0],fit[1],[w for w,p in anchors])].round(1))
    return fit

from velikovsky import marks,solve
def tomas11(verbose=False):
    controls=marks(solve()[0].values())
    obs=dict(ac=(545,62),top=(546,97),oc=(545,176),gl=(286,157),gr=(760,266),
        cl=(196,328),cr=(823,433),bl=(190,1066),br=(880,1063),
        v=(868,289),vr=(875,428),vb=(873,812),cap0=(445,765),cap1=(675,774),
        foot0=(445,1064),foot1=(676,1062),arl=(320,822),arm=(556,826),arr=(776,833),
        j1l=(330,731),j1m=(570,744),j1r=(771,754),j2l=(330,513),j2m=(571,544),j2r=(772,567),
        h1l=(330,610),h1m=(570,633),h1r=(769,655),h2l=(330,400),h2m=(570,436),h2r=(771,471),
        sl0=(424,354),sl1=(540,373),sl2=(660,391),sun=(438,511),low=(438,622))
    a=[(controls[k],q) for k,q in obs.items()]
    for u,y,d,x,z in [(.97,13.511,-5.3,264,887),(3.441,13.511,-5.249,375,886),
            (5.56,13.511,-5.245,470,887),(7.981,13.511,-5.222,568,886),
            (.97,10.16,-5.3,264,1029),(3.441,10.16,-5.249,375,1026),(7.981,9.83,-5.222,568,1026)]:
        a.append((xyz(u,y,d),(x,z)))
    return camera('tomas11',a,[-498.3,11.,-211.4],[1.98,.30,.0,1210],width=960,verbose=verbose)
from mala_rails import fitted,normals
def streetFit(anchors,verbose=False):
    # This is the second bay. The first is just to the left of the frame.
    # Checking three rails fixes a second solution with a misplaced eye.
    p,size,_=camera('tomas7',anchors,[-478,10.55,-220.1],[1.62,.09,0,1050],spread=(2,.4,5,.23,.15,.03,.22,.114))
    rails=[]
    for i in range(2):
        f=fitted(i)[0]; t=np.linspace(0,60,601)
        for j in [-1.,1.]:
            if i==1 and j>0:continue
            xz=f(t)+normals(f(t,1))*j*.7175
            xz=xz[(xz[:,0]>-482)&(xz[:,0]<-466)]
            rails.append(np.c_[xz[:,0],patch().sample(xz),xz[:,1]])
    def err(q,ret=False):
        res=[]
        for r,y in zip(rails,[1011,1094,1246]):
            x=project(q,size,r)
            if x[0,0]>x[-1,0]:x=x[::-1]
            res.append(float(np.interp(480,x[:,0],x[:,1])-y))
        dx=project(q,size,[w for w,o in anchors])-np.array([o for w,o in anchors])
        return np.r_[dx.ravel(),res,(q[:3]-[-478.24,10.57,-220])*3]
    q=least_squares(err,p,loss='soft_l1',f_scale=6.1,max_nfev=95).x
    v=err(q);d=np.linalg.norm(v[:-6].reshape(-1,2),axis=1)
    if verbose:print('tomas7',q.round(3),'rms',np.sqrt(np.mean(d*d)).round(2),'median',np.median(d).round(2),'rail',v[-6:-3].round(),v[:-6].reshape(-1,2).T.round().astype(int))
    return q,size,d
ts=world([-483.3,-228.60],[-480.65,-258.75])
def tomas7(verbose=False):
    anchors=[]
    for u,d,x,y,s,h,c in [(6.55,-.18,137,784,570,405,12.54),(12.31,-.18,255,753,595,462,12.51),
        (17.97,-.238,336,733,611,502,12.51),(23.59,-.31,389,694,627,537,12.48)]:
        u+=5.7
        if u<22:anchors.append((ts(u,9.23,d),(x,y)))
        anchors.extend([(ts(u,c,d),(x,s)),(ts(u,15.305,d),(x,h))])
    for u,x,y in [(3.72,54,422),(9.42,206,481),(15.12,298,519),(20.77,360,549)]:
        anchors.append((ts(u+5.7,14.506,-.44),(x,y)))
    anchors.extend([(ts(30.26,23.57,0),(384,273)),(ts(30.26,15.40,0),(393,539)),
            (ts(30.26,9.37,0),(400,734)),([-473.036,8.82,-233.679],(849,828)),([-473.036,11.846,-233.679],(834,552))])
    return streetFit(anchors,verbose)

def tomas_detail():
    # Keep the grille, framed timber and pane edges out of any large
    # projection onto the plaster. The 2017 photograph has a clear first
    # door above the railing. The second door is partly occluded.
    im=load('tomas11')
    a=np.zeros((640,896,3),'u1')
    def detail(x,y,w,h,quad,gain=1.):
        q=frame(im,np.float32(quad)*2.,w,h)
        a[y:y+h,x:x+w]=np.uint8(np.clip(q.astype('f')*gain,0,255))
    detail(6,6,256,320,[(265,887),(375,887),(374,1001),(264,1001)],1.91)
    detail(270,6,192,334,[(298,634),(363,639),(362,727),(299,724)],.959)
    detail(472,6,192,322,[(513,446),(561,452),(560,534),(514,530)],.908)
    detail(674,6,160,320,[(600,883),(630,883),(630,933),(600,933)])
    detail(6,368,238,123,[(423,869),(470,870),(470,894),(423,893)])
    detail(257,367,104,148,[(672,886),(685,886),(685,904),(672,904)])
    detail(375,367,166,261,[(416,782),(472,783),(472,868),(416,867)])
    detail(554,367,151,264,[(352,662),(362,662),(361,700),(353,700)])
    cv2.imwrite(str(WEB/'prague/mala/tomas.webp'),a,[cv2.IMWRITE_WEBP_QUALITY,94])

def write():
    p=stern(True)
    palace_atlas(p)
    p=stern(True,street=True)
    shots=[photo('stern14',p['stern14'],'两座山墙间的弯轨','从电车弯轨看向施滕贝格宫，右边白楼的凸窗伸到了人行道上方。两栋屋子的拱顶不在同一高度。'),
       photo('stern0',p['stern0'],'施滕贝格宫的画框和石柱','从四道拱向上看，圣母画框坐在最宽的石柱上方。两层窗子的三角花饰与弧形花饰位置相反。')]
    shots.extend(thomas_plates())
    shots.append(photo('tom43',lookout(),'从圣尼古拉钟楼望向圣多马堂','沿电车轨道的转弯向上看，退后的一段宫墙、白山墙、绿旅馆和八棱塔顶依次错开。全景摄于 2016 年。'))
    tomas_detail()
    shots.extend([
      photo('tomas11',tomas11(True),'白山墙下的两扇木门','铁栏横过三道拱口。两扇木门的台阶高低不同，第三拱可以看到托马什街。对照照片摄于 2017 年。'),
      photo('tomas7',tomas7(True),'转入托马什街','紧靠街角的一拱在画面左侧之外。沿着左边的柱列向北看，再找找右边旅馆转角的壁灯。实拍摄于 2010 年冬，漫游里保留无雪路面。')])
    (HERE/'letenska_views.json').write_text(json.dumps(shots,indent=2,ensure_ascii=False)+'\n')
if __name__=='__main__':write()
