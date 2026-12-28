"""Rectify licensed church photographs in the disposable Prague workspace.

Coordinates refer to the published preview sizes, before scaling to the
largest selected source. Each image is mapped independently. No video,
church-site imagery or historical drawing is baked into the textures.
"""
from functools import lru_cache
from pathlib import Path
import argparse
import json
import subprocess
import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'web/europe/prague/nicholas/data'
MANIFEST=HERE/'nicholas_media.json'
WORK=Path('refs/nic')
SOURCES={}
ART={}
PROFILES=[]
MEASURE=False
WIDTH={'i92':1920,'i91':1920,'i132':1280,'i129':1280,'i14':1280,'v6':1280,
       'i149':1280,'i143':1280,'i156':1280,'i118':1280,'i87':1280,'i86':1280,
       'i78':1280,'i77':1280,'i74':1280,'i123':1280,'i84':1280,'i46':1200,'i114':1280,
       'i36':480,'i72':480,'i111':480,'i108':480,'i109':480,'i112':360,'i113':360,
       'i11':960,'i85':1280,'i145':440,'i131':390,'i147':1280}


def record(key):
    if key not in SOURCES and MEASURE:
        items=[json.loads(p.read_text()) for p in (WORK/'reference').glob(key+'-*.json')]
        if not items:raise FileNotFoundError('No referenced photograph '+key)
        SOURCES[key]=max(items,key=lambda a:a['size'][0])
    item=SOURCES[key]
    if not item['license'].startswith('CC BY') or not item['author'] or not item['source'].startswith('https://commons.wikimedia.org/wiki/File:'):
        raise ValueError('Confirm source and licence of '+key)
    return item


@lru_cache(maxsize=4)
def photo(key):
    item=record(key)
    p=Path(item['file'])
    if not p.exists():
        p.parent.mkdir(exist_ok=True,parents=True)
        temporary=p.with_suffix('.partial')
        try:
            subprocess.run(['curl','-fsSL','--retry','1','--retry-delay','120','--max-time','900',
                            '-A','PragueChurchReference/1.0 (photographic research; local model)',
                            item['url'],'-o',str(temporary)],check=True)
            temporary.replace(p)
        finally:
            temporary.unlink(missing_ok=True)
    im=cv2.imread(str(p))
    if im is None or list(im.shape[1::-1])!=item['size']:
        raise ValueError('Photograph changed: '+str(p))
    return im


def sample(key,x,y):
    im=photo(key)
    ratio=im.shape[1]/WIDTH.get(key,960)
    uv=np.stack(np.broadcast_arrays(x,y),axis=-1).astype('f4')*ratio
    return cv2.remap(im,uv,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)


def save(name,key,im,kind='image',gain=1.,quality=94):
    if name in ART:raise ValueError(name)
    # Keep the full-resolution master paintings. Adjacent portraits are
    # viewed from several metres and benefit from modest downsampling.
    if name in {'aloysius','ignatius','michael','catherine','xavier','nepomuk'}:
        im=cv2.resize(im,(502,992),interpolation=cv2.INTER_AREA)
        quality=89
    if name in {'northFathers','southFathers'}:quality=91
    if name in {'visitation','joseph'}:quality=91
    if kind=='drum':quality=90
    if im.ndim!=3 or min(im.shape[:2])<8 or not im.any():raise ValueError(name)
    a=im.astype('f4')
    a[:,:,:3]*=gain
    a=np.clip(a,0,255).astype('u1')
    path=OUT/(name+'.webp')
    if not cv2.imwrite(str(path),a,[cv2.IMWRITE_WEBP_QUALITY,quality]):raise IOError(path)
    if isinstance(key,str):key=[key]
    for k in key:record(k)
    ART[name]=dict(kind=kind,sources=key,pixels=list(im.shape[1::-1]))
    print(name,im.shape[1::-1],path.stat().st_size,flush=True)


def coords(w,h):
    return np.meshgrid(np.linspace(0.,1.,w,dtype='f4'),np.linspace(0.,1.,h,dtype='f4'))


def patch(name,key,box,w,h,kind='image',gain=1.,mask=None,quality=94):
    # Points clockwise from upper left. A polygon mask, when present, is
    # specified in the source coordinate frame rather than the output crop.
    if np.ndim(box)==1:
        x,y,X,Y=box
        box=[[x,y],[X,y],[X,Y],[x,Y]]
    a=np.float32(box)
    b=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    im=photo(key)
    R=im.shape[1]/WIDTH.get(key,960)
    H=cv2.getPerspectiveTransform(a*R,b)
    warped=cv2.warpPerspective(im,H,(w,h),flags=cv2.INTER_CUBIC)
    if mask:
        alpha=np.zeros((h,w),np.uint8)
        for pts in mask:
            poly=cv2.perspectiveTransform(np.float32(pts)[None]*R,H)[0]
            cv2.fillPoly(alpha,[np.rint(poly).astype('i4')],255,lineType=cv2.LINE_AA)
        warped=np.dstack([warped,alpha])
    save(name,key,warped,kind,gain,quality)
    if name in {'northOne','northTwo','southOne','southTwo','basil','westBishop','urn0','urn1'}:
        # The mask recedes to its edge, making a continuous curved
        # relief on the masonry. This depth is not photogrammetric.
        field=cv2.distanceTransform(alpha,cv2.DIST_L2,5).astype('f4')
        field=cv2.GaussianBlur(field,(9,9),1.5)
        field=np.minimum(1.,field/np.maximum(1.,field.max()*.913))**.67
        grid=cv2.resize(field[::-1],(45,69),interpolation=cv2.INTER_AREA)
        PROFILES.append(np.rint(255*grid).astype('u1'))
        ART[name]['profile']=len(PROFILES)-1


def floors():
    # Perspective fit to Eichmann's view from the north gallery. Opposite
    # piers are separated by fourteen pavement diamonds along the nave.
    # This strip is entirely clear of people and furniture. Never stretch
    # the column-base projection across the clear central strip.
    H=np.array([[64.3938196,-21.1482622,703.808168],
                [-.857736076,38.2145870,590.449598],
                [.000492046551,-.0267374160,.992309397]])
    u,v=coords(642,128)
    q=np.stack((10*u-6.,2*v-1.05,np.ones_like(u)),-1)@H.T
    stone=sample('i92',q[:,:,0]/q[:,:,2],q[:,:,1]/q[:,:,2]).astype('f4')
    # Align the short sample edges over intact neighbouring stones.
    for a in [stone,stone.swapaxes(0,1)]:
        for k,w in enumerate((.49,.34,.22,.12,.07,.025)):
            err=(a[-k-1]-a[k])*w
            a[k]+=err
            a[-k-1]-=err
    save('paving','i92',stone,'floor',1.08,98)
    # Darker boards at the two ends of each bank and the worn top rail.
    patch('wood','i92',[(398,254),(408,255),(346,449),(336,447)],24,262,'wood',1.08,quality=98)


def dome():
    # In the registered overhead view the eastern window is below the
    # centre. The paired putti with blue drapery and the fasces on the
    # pendentives agree with the eastward photographs i14 and i129.
    def polar(t,r):
        a=t-.029
        x=429+1.013*np.sin(a)*r
        y=375+27*np.square(r/400)+.974*np.cos(a)*r
        return sample('i132',x*(1280/862),y*(1235/832))
    # Perspective of the inner shell seen through the true 17 m opening.
    # The top of the painted bowl stops at the light well. The latter
    # continues separately, rather than capping the dome at its spring.
    u,v=coords(2256,2256)
    # A camera looking up with the west arch overhead has south on
    # the right and east below. The image column is therefore local Z,
    # the row is local X. The drum starts at the east window (theta=0).
    z=2*u-1
    x=2*v-1
    rho=np.minimum(1.,np.hypot(x,z))
    theta=np.arctan2(z,x)
    y=39.2+10.12*np.sqrt(np.maximum(0.,1-rho*rho))
    r=(245.4*rho)*(39.2-1.64)/(y-1.64)
    save('palko','i132',polar(theta,r),'paint',1.075,95)
    u,v=coords(398,398)
    z=2*u-1
    x=2*v-1
    save('lantern','i132',polar(np.arctan2(z,x),np.minimum(1.,np.hypot(x,z))*41.8),'paint',1.18)
    # Deproject eight glazing bays and the real figures into a continuous
    # cylindrical surface. Individual imposts and reveals use the same UVs.
    u,v=coords(5120,988)
    radial=PchipInterpolator([0,.061,.108,.185,.48,.63,.755,.817,.91,1],
                             [245.4,257.,269.,278.,298.,319.,345.,353.,379.,400.])
    save('drum','i132',polar(2*np.pi*u,radial(v)),'drum',1.014)
    # The four spandrels and the two transept conches were photographed
    # on one optical axis during Noc kostelů in 2024. Keep the projection
    # continuous across all four intersections. The unused centre of the
    # ring is masked before compression, as Palko has a closer separate view.
    u,v=coords(1896,1896)
    x,y=600+(u-.5)*640,382+(v-.5)*640
    spandrels=sample('i46',x,y)
    spandrels[np.hypot(x-600,y-382)<215]=[85,93,112]
    save('spandrels','i46',spandrels,'paint',[1.32,1.22,1.14],92)
    # Elliptical conches registered at the cornice, window head, angels
    # and the keystone of each arch. The left-hand arm is the north one.
    for side,key in [(-1,'conchNorth'),(1,'conchSouth')]:
        u,v=coords(1416,724)
        a=u*np.pi
        t=v*np.pi/2
        lateral=-np.cos(a)*np.sin(t)
        depth=np.sin(a)*np.sin(t)
        x=600+side*(301+207*depth+71*lateral**2)
        y=384-side*230*lateral
        save(key,'i46',sample('i46',x,y),'paint',[1.27,1.17,1.102],92)


def nave():
    # Three stations in a single painted surface. The apparent masonry
    # around Kracker's figures is trompe-l'oeil and remains pigment.
    # Upper edge of v6 is west, the golden eastern cartouche is at 704,800.
    u,v=coords(1584,2112)
    a=3*v
    h=2*u-1
    station=[0,.48,.88,1.05,1.48,1.95,2.1,2.5,3.]
    px=lambda vals:PchipInterpolator(station,vals)(a)
    mid=px([718,718,718,719,718,710,708,704,701])
    ridge=px([16,146,271,324,449,553,590,698,779])
    left=px([341,329,289,285,270,362,367,336,431])
    right=px([1091,1136,1165,1164,1151,1058,1043,1063,959])
    side=px([50,90,130,178,374,600,639,746,858])
    lateral=.56*h+.44*np.sin(h*1.23)/np.sin(1.23)
    sx=mid+np.where(h<0,mid-left,right-mid)*lateral
    sy=ridge+(side-ridge)*np.abs(h)**1.84
    # Josep Renalias' complete vault supplies the sides and east end.
    wide=sample('v6',sx,sy).astype('f4')
    # Control pairs in v6 -> Ricardalovesmonuments: matching holes in
    # the crown, ship hull, blue robe, putti and painted entablature.
    # Smooth displacement at 1/8 resolution prevents texture derivatives
    # from producing a seam at the level of the golden capitals.
    from scipy.interpolate import RBFInterpolator
    controls=np.array([
        [718,15,472,113],[646,32,391,155],[797,33,554,154],
        [718,82,475,213],[530,185,272,308],[899,189,688,303],
        [579,148,286,249],[622,264,369,396],[948,231,751,327],
        [718,316,487,493],[833,292,647,436],[558,495,270,758],[860,500,696,752],
        [626,384,405,568],[763,404,560,606],[653,459,384,691],
        [629,558,351,888],[690,551,462,868],[802,568,655,904],[708,599,487,961],
        [640,626,372,1015],[648,694,389,1197],[766,682,594,1178],
        [564,603,261,990],[858,609,714,990],[515,550,171,878],[937,529,844,839],
    ],dtype='d')
    spline=RBFInterpolator(controls[:,:2],controls[:,2:],smoothing=32.)
    uv=np.stack((sx[::8,::8],sy[::8,::8]),-1)
    xy=spline(uv.reshape(-1,2)).reshape(uv.shape)
    xy=cv2.resize(xy,(sx.shape[1],sx.shape[0]),interpolation=cv2.INTER_CUBIC)
    ox,oy=xy[:,:,0],xy[:,:,1]
    central=sample('i133',ox,oy).astype('f4')
    # Blend at the edges, avoiding a second copy of architectural profiles.
    d=np.minimum.reduce((ox-95,875-ox,oy-148,1230-oy))
    w=np.clip(d/98.,0,1)
    w=w*w*(3.-2.*w)
    wide*=np.float32([1.134,1.04,1.076])
    image=wide*(1-w[:,:,None])+central*w[:,:,None]
    save('kracker',['v6','i133'],image,'paint',1.,95)


def stone():
    # Front and rear photographs of the same pilaster. Samples repeat
    # only on corresponding members, never on the paintings.
    patch('scagliola','i129',[(182,179),(230,190),(198,489),(145,485)],156,906,'stone',1.066)
    patch('rose','i129',[1107,798,1169,809],150,32,'stone',1.)
    patch('roseDark','i129',[1098,820,1162,847],184,74,'stone',1.09)
    patch('base','i129',[(1079,719),(1154,718),(1168,802),(1081,803)],264,288)
    patch('corinthian','i129',[(175,73),(283,116),(254,177),(165,125)],345,226,'image')
    patch('abacus','i129',[(356,197),(421,231),(396,272),(341,249)],230,157,'image',1.03)
    patch('window','i91',[(829,32),(998,32),(999,325),(837,325)],176,304,'glass')
    patch('confessional','i91',[(1683,448),(1769,361),(1753,580),(1642,666)],150,352,'image',1.49)
    patch('clergy','i91',[886,438,950,533],92,156,'image',1.2)


def furnish():
    # Two altars in the transverse arms, confirmed independently by the
    # Visitation and the Death of St Joseph. Only the walls below the
    # impost are sampled from the frontal views.
    patch('visitation','i134',[(1,0),(944,0),(950,1321),(16,1321)],1152,1642)
    patch('joseph','i135',[(12,0),(951,0),(941,1342),(19,1342)],1152,1642)
    # Mural over the high altar. The elliptical control rows follow
    # the upper arch, centre of the fresco and the heads of both angels.
    u,v=coords(815,469)
    dx=2*u-1
    x=615+dx*(271+21*v)
    y=151+135*dx**2+(449-151-135*dx**2)*v
    save('conchEast','i114',sample('i114',x,y),'paint',1.17)
    patch('eastLight','i114',[(392,345),(824,345),(850,713),(366,713)],653,489,'cut',1.098,
        [[(393,672),(399,459),(424,455),(429,426),(455,410),(492,402),(510,444),
          (532,441),(536,389),(569,363),(600,352),(626,354),(665,372),(704,409),
          (705,445),(735,424),(740,394),(768,408),(809,448),(826,484),(833,693),
          (775,708),(456,699)]])
    patch('highAltar','i128',[(0,18),(948,18),(935,1346),(29,1346)],1612,2292,'image')
    patch('triumph','i129',[567,99,724,176],471,231,'cut',1.04,
          [[(570,147),(582,123),(601,126),(612,117),(612,105),(649,112),(674,105),(674,117),
            (687,130),(702,119),(719,141),(710,158),(688,168),(653,165),(641,174),
            (631,168),(612,163),(597,175),(594,156),(578,158)]])
    patch('cartouche','i46',[552,590,648,665],300,234,'cut',1.28,
          [[(555,608),(577,612),(595,598),(604,598),(622,611),(646,609),(642,621),
            (625,631),(613,655),(596,662),(587,653),(583,631),(558,624)]])
    patch('roseFrieze','i85',[(359,11),(478,20),(478,58),(354,46)],126,39,'stone',1.19)
    patch('galleryCrest','i85',[506,29,663,143],162,120,'cut',1.21,
          [[(507,44),(545,41),(558,35),(575,46),(596,52),(623,90),
            (660,119),(637,121),(591,110),(573,133),(527,96),(537,64)]])
    patch('green','i85',[(415,576),(456,587),(405,843),(364,848)],48,234,'stone',1.16)
    patch('michaelVault','i85',[(337,80),(624,134),(715,318),(310,282)],421,254,'paint',1.42)
    patch('northPanel','i85',[(201,727),(355,753),(321,928),(168,923)],170,210,'image',1.06)
    patch('pedestal','i123',[(1103,676),(1197,666),(1208,774),(1114,774)],112,116,'stone',1.29)
    patch('corona','i85',[(785,20),(864,28),(826,104),(788,103)],94,93,'stone',1.19)
    patch('altarStep','i128',[250,1272,388,1321],276,98,'stone')
    patch('crucifix','i129',[796,490,861,718],195,684,'cut',1.27,
          [[(800,522),(819,517),(817,495),(827,492),(828,514),(843,510),
            (844,521),(838,524),(826,543),(836,597),(837,625),(844,627),
            (842,643),(850,650),(847,677),(854,686),(845,711),(836,705),
            (828,683),(823,674),(825,653),(809,641),(810,633),(827,637),
            (824,606),(819,570),(811,566),(811,551),(814,544),(803,533),(800,532)]])
    # Measured silhouette for the carved canopy and stone basin.
    a=[(90,5),(228,5),(207,14),(214,28),(240,66),(224,58),(242,122),
       (230,106),(220,136),(234,148),(246,116),(259,128),(251,159),
       (236,185),(220,206),(214,220),(235,232),(252,242),(251,265),
       (275,267),(310,267),(300,287),(326,300),(338,278),(342,307),
       (322,319),(313,352),(309,377),(296,381),(306,401),(312,422),
       (281,404),(277,378),(264,383),(271,456),(288,513),(278,520),
       (306,555),(308,576),(338,614),(316,626),(328,644),(307,652),
       (250,653),(243,666),(263,669),(264,699),(245,724),(204,748),
       (191,771),(159,764),(139,732),(123,704),(108,696),(111,668),
       (132,658),(84,655),(64,633),(57,601),(63,549),(86,561),
       (110,507),(101,484),(132,477),(124,405),(100,391),(98,482),
       (81,492),(70,410),(54,421),(45,410),(64,380),(74,355),(66,314),
       (84,270),(78,215),(96,193),(85,149),(100,153),(110,186),(128,165),
       (133,130),(126,115),(146,86),(159,58),(136,82),(120,80),(163,29)]
    patch('pulpit','i131',[39,2,345,776],760,1900,'cut',1.,[a])
    patch('pewFront','i74',[317,685,504,721],222,47,'wood',4.01)
    # Small rhombi behind the dark stone boundary. The two lattice
    # vectors were measured on opposite sides of the second southern
    # chapel. One repeat is bounded by four equivalent dark diamonds.
    u,v=coords(96,62)
    x=670+(545+192*u-5*v)/6
    y=485+(1315-61*u+122*v)/6
    work=sample('i91',x,y).astype('f4')
    mean=work.mean(axis=0,keepdims=True)
    smoothed=cv2.GaussianBlur(mean,(71,1),19)
    work*=np.clip(mean.mean()/smoothed,.72,1.16)
    for a in (work,work.swapaxes(0,1)):
        for k,w in enumerate([.5,.29,.11,.041]):
            err=(a[-k-1]-a[k])*w
            a[k]+=err
            a[-k-1]-=err
    save('chapelStone','i91',work,'floor',[1.37,1.39,1.45],98)
    patch('carvedBench','i145',[86,74,429,549],540,798,'cut',1.004,
        [[(101,119),(229,74),(258,79),(256,95),(267,96),(279,120),(279,153),
          (253,172),(262,223),(303,275),(348,328),(371,320),(396,332),
          (411,348),(397,384),(421,442),(417,476),(401,494),(373,516),
          (352,544),(130,542),(133,524),(111,509),(103,461),(104,428),
          (128,398),(121,371),(123,344),(154,325),(168,265),(157,244),
          (135,236),(128,220),(150,173),(127,153),(123,129),(103,137)]])
    # Four distinct nave figures, in the order recorded by Přibylová
    # (p. 56). Cyrus and Constantine retain separate Dobroš portraits.
    patch('northOne','i129',[139,494,268,703],388,628,'cut',1.01,
          [[(151,558),(155,551),(163,563),(189,583),(198,589),(200,565),
            (205,546),(208,518),(215,512),(223,502),(232,501),(236,511),
            (235,527),(241,521),(247,504),(259,514),(258,526),(245,539),
            (244,548),(234,554),(239,597),(228,628),(233,641),(244,649),
            (257,641),(261,651),(252,681),(243,692),(231,695),(219,692),
            (205,682),(188,676),(172,660),(159,654),(166,643),(194,635),
            (206,611),(191,602),(174,598),(164,586)]])
    patch('northTwo','i111',[121,158,361,613],499,949,'cut',1.72,
          [[(159,301),(193,284),(206,283),(203,248),(195,234),(200,219),
            (213,219),(214,188),(230,184),(233,217),(263,219),(263,231),
            (246,239),(247,266),(242,286),(269,291),(304,253),(314,228),
            (328,215),(322,186),(332,188),(348,164),(354,168),(339,203),
            (343,223),(329,233),(302,294),(289,330),(261,348),(289,391),
            (300,410),(288,432),(288,506),(275,524),(295,537),(334,536),
            (325,563),(343,573),(314,578),(307,603),(183,607),(183,581),
            (200,574),(157,545),(185,505),(158,494),(127,478),(150,427),
            (176,357),(168,347)]])
    patch('southOne','i72',[62,32,480,636],665,939,'cut',1.034,
          [[(63,245),(79,229),(96,228),(104,194),(97,178),(120,168),
            (157,167),(198,149),(199,121),(228,93),(237,67),(256,60),
            (276,68),(278,44),(289,73),(306,35),(316,42),(294,93),
            (307,116),(295,147),(332,155),(365,197),(410,241),(411,286),
            (394,308),(377,362),(429,405),(472,448),(479,507),(454,554),
            (420,540),(377,498),(352,492),(314,508),(307,544),(333,627),
            (267,615),(262,588),(213,593),(178,614),(144,558),(200,561),
            (171,529),(204,513),(196,466),(177,385),(148,250),(140,267),
            (124,239),(136,206),(117,189),(105,227),(111,251),(94,260),(71,254)]])
    patch('southTwo','i36',[101,111,345,588],495,936,'cut',1.18,
          [[(107,324),(116,292),(151,259),(135,229),(146,184),(165,157),
            (197,169),(205,138),(220,119),(244,127),(248,146),(239,180),
            (268,191),(292,231),(296,273),(314,326),(292,342),(284,375),
            (291,443),(292,489),(322,500),(341,526),(311,540),(296,576),
            (248,569),(216,565),(202,536),(174,548),(163,535),(145,514),
            (150,452),(173,413),(139,401),(152,351),(121,349)]])
    # Two rocaille vases and the putti on opposite faces of the west end.
    for j,points in enumerate([
        [(66,237),(90,202),(93,179),(132,159),(102,121),(127,120),(147,139),
         (138,110),(157,81),(176,105),(161,139),(179,165),(201,155),
         (237,147),(198,190),(224,242),(241,273),(214,281),(192,334),
         (160,395),(183,395),(215,428),(201,444),(203,468),(171,475),
         (155,454),(111,451),(105,408),(125,389),(115,350),(94,338),
         (103,279),(85,278)],
        [(116,194),(135,159),(154,151),(132,128),(134,108),(172,127),
         (176,102),(166,78),(184,95),(181,137),(214,110),(221,135),
         (201,145),(227,172),(231,190),(207,214),(245,224),(264,261),
         (253,293),(228,304),(247,318),(232,345),(216,364),(214,396),
         (244,431),(239,459),(202,465),(164,487),(133,465),(153,433),
         (181,409),(137,343),(136,295),(125,268),(93,285),(115,247),
         (129,224),(153,222),(145,212)]]):
        patch('urn'+str(j),['i112','i113'][j],[58,70,270,497],466,938,'cut',1.14,[points])
    patch('westBishop','i108',[99,101,384,597],508,924,'cut',1.53,
        [[(103,126),(115,110),(137,117),(143,144),(124,152),(131,254),
          (147,262),(155,296),(190,258),(203,234),(208,194),(200,140),
          (232,112),(254,165),(241,206),(250,243),(272,266),(289,238),
          (302,246),(337,199),(332,175),(348,179),(356,201),(318,271),
          (314,313),(289,337),(307,373),(344,378),(343,412),(378,410),
          (356,428),(370,549),(334,566),(255,578),(244,596),(147,589),
          (150,548),(184,503),(190,417),(151,423),(177,323),(146,313),
          (141,347),(156,546),(147,547),(130,336),(129,293),(117,266),
          (121,256),(117,165),(109,142)]])
    patch('basil','i109',[104,40,377,532],510,921,'cut',1.07,
        [[(113,325),(124,213),(153,190),(176,180),(193,147),(183,114),(202,61),
          (216,61),(239,96),(225,151),(246,204),(280,198),(298,172),(305,143),
          (316,151),(322,175),(305,185),(288,310),(321,304),(332,361),(371,383),
          (335,454),(312,445),(305,489),(269,502),(235,501),(212,515),(195,489),
          (145,467),(151,440),(148,360),(128,363)]])
    # Two diagonal corner bays, including the distinctive pair of shafts
    # and the small instrument at the base of the north-eastern pier.
    for name,k in [('northFathers','i127'),('southFathers','i126')]:
        patch(name,k,[9,8,953,1227],944,1219,'image',1.05)
    # Retables on the east walls of the six nave chapels in plan order. The
    # independent north and south sets by Dezidor identify the sequence.
    chapels=[
        ('aloysius','i137',[(80,97),(802,58),(901,1516),(32,1562)]),
        ('ignatius','i139',[(167,42),(817,151),(912,1503),(57,1598)]),
        ('michael','i138',[(163,118),(790,80),(889,1445),(116,1528)]),
        ('catherine','i142',[(89,127),(808,86),(907,1484),(44,1516)]),
        ('xavier','i141',[(114,98),(803,81),(932,1628),(80,1596)]),
        ('nepomuk','i140',[(133,55),(849,101),(926,1533),(54,1522)])]
    for name,k,corners in chapels:
        patch(name,k,corners,664,1312,'image',1.024)
    # Project the draped edge together with the antependium. Its visible
    # height, shape and iconography vary from altar to altar. In particular
    # i139/i141 show figures under glass, never a plain marble front.
    for name,k,corners in [
        ('highAltar','i128',[(285,1148),(653,1148),(637,1239),(304,1239)]),
        ('visitation','i134',[(308,1203),(658,1206),(637,1272),(337,1272)]),
        ('joseph','i135',[(302,1265),(647,1265),(626,1336),(326,1336)]),
        ('aloysius','i137',[(157,1360),(604,1381),(578,1573),(203,1545)]),
        ('ignatius','i139',[(126,1369),(568,1376),(558,1641),(160,1587)]),
        ('michael','i138',[(122,1393),(575,1400),(557,1582),(218,1564)]),
        ('catherine','i142',[(376,1377),(813,1337),(781,1488),(401,1558)]),
        ('xavier','i141',[(388,1476),(855,1463),(831,1665),(403,1721)]),
        ('nepomuk','i140',[(350,1424),(828,1417),(758,1562),(385,1598)]),
    ]:
        major=name=='highAltar'
        h=94 if k in ('i134','i135') else 187
        patch(name+'Front',k,corners,687 if major else 416,h,quality=91)
    # A narrow runner visible on the central treads of i128.
    patch('aisleRunner','i128',[(414,1262),(517,1262),(523,1340),(411,1340)],220,156,quality=90)
    # The sand in the votive tray at the south seating bank, i74/i78.
    patch('votiveBed','i74',[(683,805),(711,805),(711,829),(683,829)],28,24,'stone',1.05)
    # Each painted face of the organ loft is rectified on its own
    # barrel, independent from the cases and the surviving west glazing.
    # These coordinates refer to Ludek's full view down the west axis.
    # The positive is a separate projecting case. Continue the clear
    # centre of the overexposed window behind it, not a second case.
    u,v=coords(234,473)
    x=461+152*(u-.5)
    y=342+v*372.
    y=np.where((y>588)&(x>413)&(x<524),np.minimum(y,577.),y)
    save('westUpper','i11',sample('i11',x,y),'image',1.073)
    patch('westCove','i11',[419,396,508,462],116,91,'stone',1.115)
    patch('westEntry','i130',[302,785,641,1091],664,612,'image',1.37)
    patch('organL','i11',[202,370,407,728],259,471,'cut',1.14,
          [[(207,714),(209,641),(231,640),(238,563),(247,537),(246,492),
            (272,511),(280,474),(287,478),(297,445),(304,430),(323,452),(342,398),
            (367,376),(386,415),(400,462),(394,690),(405,695),(401,720)]])
    patch('organR','i11',[507,372,724,723],273,473,'cut',1.14,
          [[(512,712),(516,688),(526,659),(520,540),(512,460),(534,411),(554,376),
            (578,397),(595,444),(618,461),(628,506),(649,484),(664,528),
            (674,570),(692,587),(691,646),(721,656),(720,715)]])
    patch('positive','i11',[411,599,522,799],153,271,'cut',1.195,
          [[(419,728),(424,703),(428,641),(448,616),(452,601),(463,638),(472,652),
            (491,611),(505,638),(511,712),(522,743),(494,784),(457,797),(427,773)]])
    # Two painted vaults, above and below the organ. Keep the image of
    # St Cecilia separate from Hager's scene under the gallery.
    u,v=coords(761,344)
    a=np.pi*u
    t=np.sin(a)
    x=472-(276.-77*v)*np.cos(a)
    y=(1-v)*(411-244*t)+v*(451-123*t)
    save('westConch','i11',sample('i11',x,y),'paint',1.12)
    u,v=coords(656,174)
    a=np.pi*u
    x=468-(247-97*v)*np.cos(a)
    y=(1-v)*(951-140*np.sin(a))+v*(976-97*np.sin(a))
    save('galleryBarrel','i11',sample('i11',x,y),'paint',1.07)
    u,v=coords(708,304)
    x=468+514*(u-.5)
    edge=np.sqrt(np.clip(1-(2*u-1)**2,0,1))
    y=758+v*(192-162*edge)
    save('organSkirt','i11',sample('i11',x,y),'paint',1.24)
    # The oval and its moulding belong to the opening on the north side,
    # the same one where the spiralled altar shafts are visible in i78.
    u,v=coords(219,152)
    x=244+2*(u-.5)*108-2*(v-.5)*46
    y=87+2*(u-.5)*79+2*(v-.5)*72
    oval=sample('i78',x,y)
    alpha=np.rint(np.clip((.5-np.hypot(u-.5,v-.5))*90.,0,1)*255).astype('u1')
    save('westOval','i78',np.dstack((oval,alpha)),'cut',1.62)
    patch('vestibulePanel','i78',[(219,359),(303,341),(261,658),(153,652)],122,322,'image',1.694)
    patch('westCrest','i11',[390,3,575,103],237,140,'cut',1.12,
          [[(396,68),(409,15),(439,11),(478,6),(548,16),(559,53),
            (570,87),(502,78),(472,98),(447,73)]])
    # Sight lines into the two older entrance chapels behind the
    # vestibule arcade. Both Barbara retables retain their own sources.
    patch('anne','i136',[(94,151),(882,157),(939,1557),(51,1558)],463,816,'image',1.015,quality=90)
    patch('barbara','b4',[(101,170),(848,139),(944,1294),(21,1294)],512,700,'image',1.05,quality=90)
    patch('calvary','b0',[(93,97),(868,97),(898,1252),(70,1252)],484,730,'image',1.115,quality=90)
    patch('barbaraFresco','b1',[13,26,933,706],602,443,'paint',1.12,quality=90)
    # Choir-side openings and upper gallery vaults captured in i77. Each
    # visible bay retains its own painting, including the partial west pair.
    for j,area in enumerate([[770,6,895,82],[466,4,601,77],[3,6,208,91],
                             [762,649,878,750],[457,660,619,778],[84,676,264,742]]):
        patch('gallery'+str(j),'i77',area,198,120,'paint',1.12)
    patch('lintel','i11',[404,746,535,764],174,27,'image',1.07)
    patch('chapelFresco','i74',[(992,209),(1195,107),(1254,239),(1049,308)],224,132,'paint')
    patch('apseRail','i102',[(188,1139),(724,1136),(755,1233),(197,1234)],558,95,'image',1.14)


def finish():
    lines=[f"import {k} from './{k}.webp'" for k in ART]
    lines.append('export const art={')
    lines.extend("  "+k+":["+k+",'"+item['kind']+"']," for k,item in ART.items())
    lines.append('}')
    profiles={k:v['profile'] for k,v in ART.items() if 'profile' in v}
    lines.append('export const profiles='+json.dumps(profiles,separators=(',',':')))
    (OUT/'profiles.bin').write_bytes(np.asarray(PROFILES).tobytes())
    (OUT/'index.js').write_text('\n'.join(lines)+'\n')
    if MEASURE:
        MANIFEST.write_text(json.dumps({'photographs':SOURCES,'textures':ART},ensure_ascii=False,indent=1)+'\n')
    elif ART!=json.loads(MANIFEST.read_text())['textures']:
        raise ValueError('The derivative list changed. Update the citations and review first.')


def generate():
    OUT.mkdir(parents=True,exist_ok=True)
    floors()
    dome()
    nave()
    stone()
    furnish()
    finish()


if __name__=='__main__':
    flags=argparse.ArgumentParser()
    flags.add_argument('--measure',action='store_true',help='Record inspected images in the reference manifest')
    MEASURE=flags.parse_args().measure
    if not MEASURE:
        SOURCES.update(json.loads(MANIFEST.read_text())['photographs'])
    generate()
