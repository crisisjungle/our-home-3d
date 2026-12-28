"""Register the individual houses along Mostecká to measured IPR wall lines.

Build from the temporary Prague directory with ./run src/mostecka_art.py.
The manifest pins the exact sizes of each licensed Commons photograph. No
film pixels or photographs of a different property are used to fill gaps.
"""
import argparse
import json
from functools import lru_cache
from pathlib import Path
from subprocess import run
import cv2
import numpy as np

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'web/europe/prague/mostecka'
BOOK=HERE/'mostecka_media.json'
COMPARISONS=['g10','s55','e2','u0']
WORK=Path('refs/most')
# Coordinates are defined on previews for these higher-resolution originals.
REFERENCE_WIDTH={'s158':960,'s114':1280,'s150':960,'s186':960}
SOURCES={}
ART={}
WALLS=[]
RECORD=False
REVIEW=False


@lru_cache(maxsize=5)
def image(key):
    if RECORD and key not in SOURCES:
        choices=[json.loads(p.read_text()) for p in (WORK/'reference').glob(key+'-*.json')]
        SOURCES[key]=max(choices,key=lambda a:a['size'][0])
    row=SOURCES[key]
    if not (row['license'].startswith('CC BY') or row['license'] in ('CC0','Public domain')) or not row['author'] or not row['source'].startswith('https://commons.wikimedia.org/wiki/File:'):
        raise ValueError('Please verify the source for '+key)
    fn=Path(row['file'])
    if not fn.exists():
        fn.parent.mkdir(exist_ok=True,parents=True)
        part=fn.with_suffix('.partial')
        try:
            run(['curl','-fsSL','--max-time','240','-A','PragueChurchReference/1.0 (photographic research; local model)',
                 row['url'],'-o',str(part)],check=True)
            part.replace(fn)
        finally:
            part.unlink(missing_ok=True)
    im=cv2.imread(str(fn))
    if im is None or list(im.shape[1::-1])!=row['size']:
        raise ValueError('Photograph changed: '+str(fn))
    return im


def sample(k,x,y):
    base=image(k)
    maps=np.stack(np.broadcast_arrays(x,y),axis=2).astype('f4')*(base.shape[1]/REFERENCE_WIDTH.get(k,base.shape[1]))
    return cv2.remap(base,maps,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)


def take(k,u,v,quad):
    """Quad goes upper left/right, then lower left/right. 0..1000 in both axes."""
    src=np.float32(quad).reshape(4,2)
    dst=np.float32([[0,0],[1000,0],[0,1000],[1000,1000]])
    H=cv2.getPerspectiveTransform(dst,src)
    w=np.asarray(H[2,0]*u+H[2,1]*v+1.)
    x=(H[0,0]*u+H[0,1]*v+H[0,2])/w
    y=(H[1,0]*u+H[1,1]*v+H[1,2])/w
    return sample(k,x,y)


def save(name,keys,img,q=89,gain=1.):
    if name in ART or img.ndim!=3 or not img.any():raise ValueError(name)
    if gain!=1.:img=np.clip(img.astype('f4')*gain,0,255).astype('u1')
    ART[name]={'sources':keys if isinstance(keys,list) else [keys],'size':list(img.shape[1::-1]),'quality':q}
    if REVIEW:
        target=Path('most/trial')
        target.mkdir(parents=True,exist_ok=True)
    else:target=OUT
    if not cv2.imwrite(str(target/(name+'.webp')),img,[cv2.IMWRITE_WEBP_QUALITY,q]):
        raise OSError(name)


def front(address,owner,line,floor,eave,key,quad,width,*,crown=0,height=None,warp=None,extra=(),gain=1.,name=None):
    """The four selected image points meet the actual end jambs and eaves.
    On a sloping site the bottom line rises from the common local datum.
    A crown preserves the photographed silhouette above the main entablature.
    """
    span=float(np.linalg.norm(np.diff(np.float64(line).reshape(-1,2),axis=0),axis=1).sum())
    height=height or int(round(width*(eave-floor)/span))
    if height>1260:
        width=max(340,round(width*1260/height))
        height=1260
    name=name or 'house'+address.split('/')[-1]
    margin=round(height*crown/1000)
    u,v=np.meshgrid((np.arange(width,dtype='f4')+.5)*(1000/width),
                    (np.arange(-margin,height,dtype='f4')+.5)*(1000/height))
    if warp is not None:
        im=warp(key,u,v,quad)
    else:
        im=take(key,u,v,quad)
    save(name,[key,*extra],ground_strip(name,im,u,v),gain=gain)
    WALLS.append(dict(name=name,address=address,owner=owner,line=line,floor=floor,eave=eave,crown=round(1000*margin/height,4)))


def unit(value):
    return np.clip(value,0.,1.).astype('f4')


def mix(a,b,weight):
    weight=unit(weight)[:,:,None]
    return np.clip(a*(1.-weight)+b*weight,0,255).astype('u1')


def register(k,u,v,points):
    """Several window sills constrain one camera projection per exposure."""
    p=np.float32(points)
    H=cv2.findHomography(p[:,:2],p[:,2:])[0]
    w=H[2,0]*u+H[2,1]*v+1.
    return sample(k,(H[0,0]*u+H[0,1]*v+H[0,2])/w,(H[1,0]*u+H[1,1]*v+H[1,2])/w)


def saxon(k,u,v,q):
    # Seven pairs measured on the IPR facade strip. Three further
    # photographs face the east end, centre and western arris respectively.
    base=take(k,u,v,q)
    oblique=register('g0',u,v,[
        (104,669,156,670),(237,669,209,654),(368,669,278,641),
        (499,669,374,623),(630,669,507,598),(764,669,688,560),(896,669,990,503),
        (104,193,178,486),(237,193,236,446),(368,193,308,404),
        (499,193,397,353),(630,193,527,281),(764,193,690,193),(896,193,929,68),
    ])
    east=register('g1',u,v,[
        (104,669,529,460),(237,669,714,533),(368,669,845,587),
        (499,669,934,622),(630,669,987,651),
        (104,419,529,159),(237,419,711,294),(368,419,847,379),
        (499,419,933,443),(630,419,986,486),
    ])
    mid=register('g2',u,v,[
        (237,669,165,596),(368,669,400,561),(499,669,704,520),(630,669,1118,458),
        (237,419,194,417),(368,419,417,356),(499,419,700,280),(630,419,1062,183),
        (237,193,216,267),(368,193,433,184),(499,193,696,92),(630,193,1036,-46),
        (471,990,634,921),(523,990,788,921),
    ])
    # The photographs were made from different angles. In particular,
    # each of the three detached gas lamps lands on a different area of
    # plaster in each shot. The fourth angle covers the narrow plaster
    # pier immediately east of the entrance. Nothing here is generated.
    im=mix(base,oblique,unit((v-6)/12)*unit((766-v)/57)*(1.-unit((263.-v)/39)*unit((u-573.)/47))*unit((992.-u)/8.))
    im=mix(im,east,unit((187-u)/24)*unit((v-508)/17)*unit((v-652+u*4.3)/15))
    im=mix(im,mid,unit((u-178)/13)*unit((652-u)/14)*unit((v-262)/28))
    pier=take('g4',(u-386.)*15.385,(v-744.)*4.,[540,951,832,1012,544,1381,833,1421])
    def patch(under,over,left,right,top,feather,gain=1.):
        return mix(under,np.clip(over.astype('f4')*gain,0,255),
                   unit((u-left)/feather)*unit((right-u)/feather)*unit((v-top)/22.))
    im=patch(im,oblique,53,163,688,8)
    im=patch(im,pier,395,441,687,8,1.04)
    im=patch(im,oblique,572,647,676,12)
    im=patch(im,oblique,631,812,676,18)
    im=patch(im,base,793,1004,649,31,1.32)
    # The western lamp lands over a strip of render in both views. In
    # the photograph from the gate this strip is lit and unobstructed.
    im=patch(im,np.clip(east.astype('f4')*1.14,0,255),789,838,694,7)
    # Cars and pedestrians occlude the east end in G10. The first
    # window in the photograph from the tower reaches the pavement.
    im=patch(im,east,71,130,854,8,.94)
    # A thin plaster pier, occluded by a projecting shop sign viewed
    # obliquely from the tower. Use its own exposed strip immediately
    # above the sign when a frontal view isn't available.
    j=(u[0]>=787)&(u[0]<837)
    im[:,j]=mix(im[:,j],im[np.minimum(np.arange(len(v)),int(.706*len(v)))][:,j],unit((v[:,j]-696)/20)*unit((859.-v[:,j])/24))
    return warm_render(im,u,v)


def embassy(k,u,v,q):
    # D9 has a clear view of the entire threshold including the lower
    # door panels and the pilaster bases that D7's pedestrians obscure.
    # D7 is retained above the stone window sills.
    original=take(k,u,v,q)
    plinth=register('d9',u,v,[
      (67,753,244,929),(177,753,383,927),(279,753,529,927),(478,733,836,898),
      (697,753,1174,922),(805,753,1372,921),(916,753,1576,918),
      (67,904,219,1097),(177,904,363,1095),(279,904,508,1097),(478,985,825,1217),
      (697,904,1177,1109),(805,904,1380,1107),(916,904,1586,1108),
    ])
    left=register('d0',u,v,[
       (67,753,379,1131),(177,753,514,1130),(279,753,653,1133),
       (67,904,376,1296),(177,904,510,1297),(279,904,650,1298),
       (67,969,372,1388),(177,969,512,1388),
    ])
    im=mix(original,plinth,unit((v-899)/17))
    im=mix(im,left,unit((243-u)/20)*unit((v-842)/31))
    im=mix(im,plinth,unit((u-240)/9)*unit((308-u)/12)*unit((v-885)/28))
    im=mix(im,plinth,unit((u-316)/13)*unit((656-u)/13)*unit((v-715)/25))
    # The detached lamp is shifted across the plaster pier between
    # the views. D9 shows the wall behind the right half of the pole.
    im=mix(im,plinth,unit((u-753)/3)*unit((785-u)/5)*unit((v-759)/33))
    im=mix(im,original,unit((u-736)/4)*unit((757-u)/4)*unit((v-828)/34))
    return im


def cornice(k,u,v,q):
    # The 2017 pink return is hidden by a street parasol on the right.
    # Restore only the doorway from the same address before the awning.
    front=take(k,u,v,q)
    other=take('s93',u,(v-663)*2.967,[197,1139,627,1182,188,1617,621,1546])
    a=unit((v-655)/23)
    return mix(front,np.clip(other.astype('f4')*1.21,0,255),a)


# Starting heights of parked vehicles, signs, bins or pedestrians, in the
# rectified photographs. Continue only the local strip of the same reveal
# or plinth below those heights. Do not place permanent figures in a wall.
MASKS={
    'pet':[(0,851),(212,852),(233,942),(712,942),(732,849),(1000,843)],
    'cafe':[(0,777),(130,791),(206,821),(837,822),(871,803),(1000,814)],
    'key':[(0,832),(504,843),(603,789),(991,777),(1000,776)],
    'house21':[(0,991),(1000,991)],
    'bank':[(0,954),(536,955),(563,936),(601,936),(608,998),(828,987),(841,926),(1000,926)],
    'house26':[(0,887),(225,887),(240,851),(303,854),(315,854),(492,859),(506,924),(562,925),
               (571,976),(784,978),(800,922),(857,921),(863,877),(926,884),(939,895),(1000,892)],
    'house28':[(0,907),(57,914),(65,978),(215,974),(221,921),(506,921),(510,981),(665,979),
               (676,962),(721,959),(742,917),(848,914),(857,893),(906,894),(919,902),(1000,902)],
    'house4east':[(220,904),(366,905)],
    'house4':[(0,984),(1000,982)],
    'house6':[(0,982),(1000,984)],
    'house10':[(522,941),(655,938)],
    'house12':[(0,981),(1000,983)],
    'house14':[(0,959),(106,966)],
    'house16':[(0,916),(125,916),(132,984),(495,984),(516,869),(611,869),(615,985),
              (840,982),(842,935),(995,935)],
    'house18':[(0,950),(205,953),(207,979),(421,979),(426,875),(510,875),
              (518,980),(601,970),(605,918),(769,916),(780,979),(1000,973)],
    'house20':[(0,971),(235,964),(236,844),(317,843),(319,930),(396,926),
              (401,983),(702,979),(705,913),(773,906),(775,934),(865,930),(869,927),(1000,923)],
    'house22':[(0,879),(95,943),(113,973),(453,961),(463,839),(599,844),(603,878),
              (708,883),(710,882),(837,882),(840,961),(1000,958)],
    'house24':[(0,815),(47,823),(55,795),(58,810),(241,806),(244,909),(304,911),
               (315,835),(402,837),(414,845),(534,836),(546,877),(622,879),
               (626,894),(732,896),(748,869),(855,871),(861,889),(928,875),(951,876),(1000,877)],
    'lane5':[(0,916),(202,919),(211,938),(383,931),(391,968),(574,961),(581,879),
             (722,872),(730,933),(826,946),(841,898),(958,894),(970,979),(1000,972)],
    'house3':[(0,863),(57,854),(63,927),(136,933),(147,876),(197,876),(200,881),(269,885),
              (276,932),(320,933),(325,866),(401,857),(410,845),(435,842),(446,965),(475,965),(484,878),(527,869),(541,965),(549,967),
              (556,886),(726,886),(746,900),(787,897),(797,911),(822,914),(825,983),(1000,982)],
    'house5':[(76,939),(126,940),(132,988),(468,991),(476,907),(614,898),(620,868),(727,874),
              (734,903),(1000,884)],
    'house7':[(0,920),(812,914),(818,852),(1000,851)],
    'house9':[(0,918),(739,916)],
    'house13':[(0,990),(1000,990)],
    'house15':[(0,975),(975,973)],
    'house17':[(0,934),(124,926),(340,937),(342,896),(431,891),(434,940),(763,931),
              (803,871),(843,865),(845,851),(920,867),(925,856),(1000,859)],
    'house19':[(0,945),(124,939),(127,990),(316,962),(319,902),(443,906),(450,980),(871,968),(879,937),(1000,932)],
}


def ground_strip(name,img,u,v):
    if name not in MASKS:return img
    pts=np.asarray(MASKS[name])
    bound=np.interp(u[0],*pts.T,left=1000,right=1000)
    t=unit((v-bound+4)/9)
    if not np.any(t):return img
    # A shaded lower return, not a copy of the adjacent frontage.
    fade=1.-.69*unit((v-bound)/116)
    first=(bound-v[0])/(v[1]-v[0])
    idx=np.clip(np.rint(first-4-(v-bound)*.223/(v[1]-v[0])),0,img.shape[0]-1).astype('i4')
    tail=img[idx,np.arange(img.shape[1])]
    return mix(img,tail*fade[:,:,None],t)


def antique(k,u,v,q):
    # A single oblique sees all three windows. Opposing angles offer
    # more samples across the eastern and western window jambs.
    full=take(k,u,v,q)
    a=take('s92',u,v,[804,284,995,342,880,1228,1110,1218])
    c=take('s158',u,v,[-171,309,262,282,-322,1333,183,1322])
    mixwest=unit((u-616)/94)*unit((746-v)/49)
    left=unit((480-u-v*.17)/55)*unit((728-v)/62)
    im=mix(full,a.astype('f4')*1.35,left)
    im=mix(im,c.astype('f4')*1.17,mixwest)
    return im


def regplane(k,u,v,anchors):
    # Perspective fit constrained by several measured window sills. Fade
    # to the other exposure outside the part actually shown by this shot.
    p=np.float32(anchors)
    H=cv2.findHomography(p[:,:2],p[:,2:])[0]
    w=H[2,0]*u+H[2,1]*v+1.
    x=(H[0,0]*u+H[0,1]*v+H[0,2])/w
    y=(H[1,0]*u+H[1,1]*v+H[1,2])/w
    base=image(k)
    maxx=REFERENCE_WIDTH.get(k,base.shape[1])
    maxy=base.shape[0]*maxx/base.shape[1]
    edge=np.minimum.reduce([x,y,maxx-x,maxy-y])
    return sample(k,x,y),unit((edge-2)/14)


def toned(im,reference,target,amount=1.):
    # Photographs were taken in different weather and at different
    # times. Match the white point only on exposed areas of the render.
    p=im.astype('f4')
    shade=p.mean(2)
    q=np.float32(target)/np.float32(reference)
    y=p*np.clip(q,.72,1.47)
    return mix(im,y,unit((shade-39.)/94.)*unit((298.-shade)/62.)*amount)


def saxon_return(k,u,v,q):
    from mostecka_ipr import plate
    # West wing of Saský dům. The upper row is obscured by the narrow
    # street on all four ground views. Its central bays stay on the IPR
    # mesh projection, with corner bays and lower levels from the lane.
    im=plate('lane3',u,v,7.14,23.61)
    im=np.clip(im.astype('f4')*1.69,0,255).astype('u1')
    measured=im
    corner,a=regplane(k,u,v,[
        (0,0,1302,35),(0,199,1317,230),(0,409,1324,449),
        (0,664,1331,722),(0,1000,1340,1145),
        (221,164,1536,278),(322,164,1639,300),
        (221,393,1562,493),(221,642,1574,751),
        (123,760,1470,876),(123,945,1470,1064),(252,760,1624,877),(252,945,1624,1066),
    ])
    far,c=regplane('j0',u,v,[
        (322,647,30,286),(420,647,117,355),(600,647,205,418),(801,647,274,469),(864,647,292,481),
        (322,524,34,97),(420,524,121,187),(600,524,204,284),(801,524,274,369),(864,524,292,382),
        (600,395,206,154),(801,395,275,248),(864,395,291,273),
        (421,763,90,518),(596,763,198,558),(836,763,281,604),
        (421,945,84,753),(596,945,198,741),(836,945,281,732),
        (1000,679,321,502),(1000,1000,321,803),
    ])
    near,b=regplane('j2',u,v,[
        (124,759,146,68),(267,759,330,178),(418,759,400,217),
        (596,759,437,245),(836,759,464,260),
        (124,946,154,335),(267,946,331,322),(418,946,399,316),
        (221,646,291,56),(322,646,357,112),(420,646,398,157),
        (600,646,435,195),(801,646,460,219),
    ])
    mid,d=regplane('j30',u,v,[
        (267,762,180,267),(420,762,276,335),(596,762,335,381),(836,762,375,424),
        (267,945,164,535),(420,945,268,523),(596,945,331,517),(836,945,375,514),
        (322,647,221,115),(420,647,293,213),(600,647,343,280),(801,647,381,332),
        (1000,647,400,369),(1000,1000,400,557),
    ])
    # The corner is backlit below the first cornice.
    corner=np.clip(corner.astype('f4')*(.92+.72*unit((v-126)/210))[:,:,None],0,255).astype('u1')
    im=mix(im,toned(corner,[140,146,148],[153,180,204]),a*unit((312-u)/28)*(1-unit((v-708)/57)*unit((u-50)/33)))
    im=mix(im,toned(far,[147,156,175],[150,179,206]),c*unit((u-300)/23)*unit((v-406)/58)*unit((993-u)/22))
    im=mix(im,toned(mid,[94,119,142],[140,167,193]),d*unit((u-188)/21)*unit((v-701)/21)*unit((741-u)/57))
    im=mix(im,toned(near,[122,169,207],[152,179,208]),b*unit((v-702)/49)*unit((365-u)/42))
    # Do not bake the lanterns a second time. Their corners obscure
    # a short strip of the render above windows two and five. The glass
    # in this strip is retained from the view made across the lane.
    far_alt=toned(mid,[94,119,142],[140,167,193])
    im=mix(im,far_alt,d*unit((u-747)/40)*unit((911-u)/24)*unit((v-812)/24)*unit((900-v)/37))
    im=mix(im,np.clip(measured.astype('f4')*1.8,0,255),
           unit((u-707)/16)*unit((926-u)/19)*unit((v-702)/17)*unit((875-v)/39))
    # Continue the exposed render immediately next to each wall anchor.
    for a,c,t,r,src in [(157,269,659,763,106),(691,789,719,871,675)]:
        x=np.clip(np.rint((src+.092*(u[0]-a))*im.shape[1]*.001),0,im.shape[1]-1).astype('i4')
        patch=im[:,x]
        w=unit((u-a)/13)*unit((c-u)/14)*unit((v-t)/10)*unit((r-v)/18)
        im=mix(im,patch,w)
    return warm_render(im,u,v,True)


def warm_render(im,u,v,lane=False):
    # White-balance from the pale unpainted render shared by both wings.
    # Black sashes, shop lettering, and the stone window frames retain
    # their original contrast. Each estimate spans several glazing bars.
    a=im.astype('f4')
    w=max(9,round(im.shape[1]/(9 if lane else 19)))
    # A closing operation is applied only to the estimate of illumination.
    small=cv2.resize(a,(im.shape[1]//5,im.shape[0]//5),interpolation=cv2.INTER_AREA)
    size=max(5,w//5|1)
    p=cv2.morphologyEx(small,cv2.MORPH_CLOSE,np.ones((size,size),'u1'))
    p=cv2.GaussianBlur(p,(0,0),size*.28)
    p=cv2.resize(p,im.shape[1::-1],interpolation=cv2.INTER_LINEAR)
    target=np.float32([151,182,209])
    y=a*np.clip(target/np.maximum(p,49),.61,1.84)
    h=unit((a.mean(2)-26.)/64.)*unit((168.-np.ptp(a,axis=2))/118.)
    return mix(a,y,h*(.76+.19*unit((v-688)/93)))


def corners():
    # Along Lázeňská these secondary elevations belong to the two
    # neighbouring corner properties. The western face is continuous.
    front('282/5',78394,[-394.56,-65.4,-387.35,-84.07],7.18,21.92,'s92',
          [78,583,401,119,34,1133,367,1247],702,gain=1.45,name='lane5')
    front('55/3',78479,[-382.53,-82.72,-390.35,-59.07],7.14,23.61,'g10',None,
          1216,name='lane3',warp=saxon_return,extra=('j0','j2','j30'))


def northern():
    # 78366 is a single municipal shell shared by the pink gable of 58/2
    # and the two related gables of 53/4. 52/6 passes across its west boundary.
    front('58/2',78366,[-348.11,-90.31,-340.47,-91.33],6.83,17.81,'s154',
          [244,246,681,302,236,1117,716,1090],550,crown=296,name='house2east',warp=cornice,extra=('s93',))
    front('53/4',78366,[-353.68,-89.92,-348.11,-90.31],6.98,17.94,'b3',
          [469,760,1190,640,410,2290,1240,2310],556,crown=339,name='house4east')
    front('53/4',78366,[-358.88,-90.86,-353.68,-89.92],7.02,18.1,'b0',
          [188,270,716,302,164,1288,765,1253],540,crown=237)
    front('52/6',[78089,78366],[-364.59,-93.07,-361.83,-92.38,-358.88,-90.86],7.02,17.98,'s153',
          [186,331,579,262,172,1204,599,1233],457,crown=226)
    front('50/10',77921,[-375.48,-95.94,-364.59,-93.07],7.1,20.2,'s152',
          [190,603,594,299,203,1236,683,1257],692,crown=248)
    front('49/12',77962,[-380.76,-97.34,-375.48,-95.94],7.22,20.35,'s151',
          [202,289,627,291,162,1298,652,1298],483,crown=230)
    front('48/14',77698,[-387.38,-99.32,-380.76,-97.34],7.32,21.96,'s150',
          [195,201,596,88,147,1084,632,1095],530)
    front('47/16',77513,[-394.97,-101.59,-387.38,-99.32],7.51,20.79231,'s95',
          [202,481,709,343,145,1478,735,1504],548,crown=321,gain=1.17)
    front('46/18',77503,[-407.43,-104.42,-395.35,-101],7.81,24.59,'a0',
          [253,13,734,374,117,1351,800,1272],693,gain=1.22)
    front('45/20',77560,[-417.59,-107.3,-407.43,-104.42],8.12,24.72,'s157',
          [206,45,717,317,94,1323,782,1275],604,gain=1.11)
    front('44/22',77402,[-427.98,-110.25,-417.59,-107.3],8.45,23.99,'s159',
          [900,112,1838,674,824,2325,1922,2243],644,crown=178)
    front('42/24',77337,[-449.86,-118.38,-432.31,-115.71],8.92,24.42,'s161',
          [149,526,670,287,59,1116,684,1190],741,crown=338)


def southern():
    # Odd numbers face north. The east corner of each property is the
    # left side of the photograph. Lázeňská cuts between 55/3 and 282/5.
    front('55/3',78479,[-338.18,-76.93,-382.53,-82.72],7.13,23.61,'g10',
          [433,575,1282,21,393,1009,1305,1130],1940,name='house3',gain=1.03,warp=saxon,extra=('g0','g1','g2','g4'))
    front('282/5',78394,[-387.35,-84.07,-394.4,-86.23],7.3,21.92,'s92',
          [401,111,804,282,367,1247,880,1228],480,crown=96,gain=1.34)
    front('281/7',78340,[-394.4,-86.23,-400.43,-88.07],7.45,22.33,'s114',
          [884,91,955,23,886,472,950,483],396,warp=antique,extra=('s92','s158'))
    front('280/9',78285,[-400.43,-88.07,-406.72,-89.99],7.6,22.36,'s158',
          [276,207,737,175,176,1321,797,1327],572,crown=211,gain=1.16)
    front('279/11',78231,[-406.72,-89.99,-414.52,-92.37],7.89,21.91,'c3',
          [11,280,948,280,8,1900,939,1903],701,crown=168)
    front('278/13',78181,[-414.52,-92.37,-421.41,-94.47],8.22,22.63,'s182',
          [254,151,755,104,136,1252,873,1254],586,crown=127)
    front('277/15',78053,[-421.41,-94.47,-428.04,-96.5,-434.06,-98.33,-441.83,-100.71],
          8.56,23.86,'d7',[208,610,1628,505,215,1551,1653,1559],1131,crown=505,warp=embassy,extra=('d9','d0'))
    front('276/17',77974,[-441.83,-100.71,-452.31,-104.16],9.,23.72,'s90',
          [265,194,786,374,197,1221,850,1210],588,crown=330,gain=1.11)
    front('275/19',77913,[-452.31,-104.16,-460.26,-106.79],9.2,24.85,'s94',
          [308,289,699,441,292,1401,776,1410],447,crown=201,gain=1.16)



def warmth(a):
    # Malostranská záložna has one limestone exterior spanning two IPR
    # building records, cast in shadow in the pedestrian-level photograph.
    b=a.astype('f4')
    g=unit((b.mean(2)-45)/98)*unit((222-np.ptp(b,axis=2))/160)
    return mix(b,b*np.float32([.835,.948,1.]),g)


def register_rows(k,x,y,rows):
    # Homography alone misses the projecting balconies, upper friezes
    # and ground-level signs. Tie the horizontal bands and window centres
    # individually, permitting each projecting storey to shift in depth.
    xu=x[0]
    yv=y[:,0]
    lines=[]
    grid=[]
    for h,*points in rows:
        p=np.asarray(points,dtype='f4')
        if len(p)<2 or not np.all(np.diff(p[:,0])>0):raise ValueError((h,points))
        i=np.clip(np.searchsorted(p[:,0],xu),1,len(p)-1)
        t=(xu-p[i-1,0])/(p[i,0]-p[i-1,0])
        grid.append(p[i-1,1:]*(1.-t[:,None])+p[i,1:]*t[:,None])
        lines.append(h)
    i=np.clip(np.searchsorted(lines,yv),1,len(lines)-1)
    lines=np.asarray(lines,dtype='f4')
    grid=np.asarray(grid,dtype='f4')
    t=((yv-lines[i-1])/(lines[i]-lines[i-1]))[:,None,None]
    pixels=grid[i-1]*(1-t)+grid[i]*t
    a,d=pixels[:,:,0],pixels[:,:,1]
    if k=='f1':
        # Vertical edges in the uncropped view from the square lean
        # 70 to 104 px to the right over 1000 measured vertical pixels.
        anchor=grid[lines.tolist().index(467.)]
        xx,yy=anchor[:,0],anchor[:,1]
        a=xx+(d-yy)*(.069+.000052*(xx-2910))
    src=image(k)
    edge=np.minimum.reduce([a,d,src.shape[1]-a,src.shape[0]-d])
    return sample(k,a,d),unit((edge-1)/5)


def bank_west(k,u,v,q):
    from mostecka_ipr import plate
    x=u*.443
    y=132+v*.4566
    im=plate('house28',u,v,9.57,32.4,0,443)
    im=np.clip(im.astype('f4')*1.82,0,255).astype('u1')
    left,a=register_rows(k,x,y,[
        (126,(0,2728,1642),(121,2992,1931),(250,3219,2228),(336,3364,2401),(443,3528,2564)),
        (164,(0,2735,1820),(121,3003,2111),(250,3223,2373),(336,3375,2566),(443,3525,2709)),
        (214,(0,2741,2144),(121,3021,2430),(166,3095,2509),(250,3242,2686),(336,3381,2843),(443,3548,3018)),
        (298,(0,2783,2790),(121,3068,3038),(166,3150,3108),(250,3297,3230),(336,3439,3343),(443,3602,3491)),
        (384,(0,2857,3450),(121,3105,3590),(166,3184,3638),(250,3349,3726),(336,3491,3800),(443,3643,3894)),
        (430,(0,2869,3693),(121,3124,3829),(166,3207,3864),(250,3375,3943),(336,3523,4005),(443,3671,4080)),
        (467,(0,2909,4162),(121,3136,4217),(166,3221,4236),(208,3305,4250),(250,3389,4269),(336,3543,4311),(443,3685,4343)),
        (486,(0,2900,4272),(121,3118,4320),(250,3369,4370),(336,3521,4390),(443,3674,4426)),
        (535,(0,2905,4618),(121,3119,4632),(250,3373,4640),(336,3531,4644),(443,3681,4650)),
        (590,(0,2915,5226),(121,3128,5206),(250,3377,5135),(336,3534,5088),(443,3691,5037)),
    ])
    # The opposite view shows the backs of the stone columns and the
    # bay at the join, both hidden in the photograph from the square.
    x2=np.interp(x,[0,121,166,208,250,294,336,354,419,443],
                  [0,93,139,181,224,269,312,326,411,442]).astype('f4')
    right,b=register_rows('s141',x2,y-4.+unit((430-y)/97.)*8.,[
        (114,(0,955,888),(121,1021,786),(250,1112,620),(336,1173,511),(443,1261,344)),
        (140,(0,956,987),(121,1025,834),(250,1116,709),(336,1177,578),(443,1264,430)),
        (214,(0,961,1124),(121,1030,1001),(250,1118,890),(336,1186,790),(443,1272,660)),
        (298,(0,969,1274),(121,1035,1192),(250,1125,1118),(336,1194,1046),(443,1278,963)),
        (384,(0,973,1446),(121,1041,1413),(250,1137,1358),(336,1201,1324),(443,1282,1272)),
        (467,(0,975,1681),(121,1044,1651),(250,1138,1623),(336,1199,1611),(443,1290,1590)),
        (496,(0,976,1812),(121,1047,1793),(250,1133,1771),(336,1203,1759),(443,1294,1731)),
        (590,(0,981,2031),(121,1049,2049),(250,1144,2066),(336,1214,2077),(443,1298,2097)),
    ])
    left=toned(left,[174,220,246],[181,201,222])
    right=warmth(np.clip(right.astype('f4')*.91,0,255).astype('u1'))
    im=mix(im,left,a*unit((x-7)/7)*unit((y-118)/6))
    right=toned(right,[193,207,219],[177,193,208])
    im=mix(im,right,b*unit((x-351)/10)*unit((y-130)/24)*unit((479-y)/18))
    # Tram wire projects onto the middle of the bank from the square.
    # Its base stays, but its free length would lie flat across three
    # upper windows. The view from the east shows the actual sashes.
    dx=x-(426.-.495*y)
    under=unit((94.-im.astype('f4').mean(2))/48)
    im=mix(im,right,b*unit((14.-np.abs(dx))/6)*unit((y-190)/11)*unit((374-y)/17)*under)
    # A blue road sign in F1 covers the first shop mullion. S141 looks
    # back at this narrow strip from the opposite end of the street.
    obstruction=unit((45.-x)/9.)*unit((y-482.)/5.)
    im=mix(im,right*.85,obstruction*unit((533.-y)/9))
    trim=take('f1',u*16.,(v-802.)*5.1,[3018,4410,3052,4415,3063,5173,3108,5160])
    im=mix(im,trim,unit((66.-u)/7.)*unit((v-835)/8.))
    return im


def bank_east(k,u,v,q):
    from mostecka_ipr import plate
    x=443+u*.354
    y=132+v*.4632
    im=plate('house28',u,v,9.24,32.4,443)
    im=np.clip(im.astype('f4')*1.91,0,255).astype('u1')
    front,a=regplane(k,x,y+unit((498-y)/185.)*(x-467)*(-.087)+3.,[
        (443,496,1286,1741),(797,496,2001,1537),(443,389,1276,1377),(797,389,1968,984),
        (462,467,1326,1588),(504,467,1391,1566),(548,467,1457,1540),
        (590,467,1528,1516),(633,467,1610,1484),(678,467,1697,1451),(741,467,1854,1403),
        (462,430,1320,1404),(504,430,1384,1375),(548,430,1450,1349),
        (590,430,1516,1312),(633,430,1599,1266),(678,430,1687,1230),(741,430,1848,1151),
        (462,384,1311,1255),(504,384,1375,1211),(548,384,1439,1179),(590,384,1508,1145),
        (633,384,1591,1098),(678,384,1679,1041),(741,384,1834,959),
        (462,300,1306,962),(504,300,1361,930),(548,300,1423,873),
        (590,300,1500,809),(633,300,1576,736),(678,300,1668,682),
        (462,212,1294,677),(548,212,1407,552),(678,212,1646,300),
        (443,149,1264,452),(678,149,1638,60),
    ])
    upper,b=regplane('s46',x,y+16.-(x-443)*.067,[
        (443,140,2188,973),(462,140,2211,932),(590,140,2350,700),(678,140,2458,494),(797,140,2559,288),
        (462,216,2214,1175),(590,216,2353,986),(678,216,2460,795),(797,216,2600,605),
        (462,298,2214,1517),(590,298,2353,1359),(678,298,2460,1205),(797,298,2622,1031),
        (462,384,2211,1847),(590,384,2358,1705),(678,384,2469,1568),(797,384,2659,1437),
        (462,470,2213,2071),(590,470,2362,1989),(678,470,2478,1901),(797,470,2673,1798),
    ])
    shops,c=register_rows('s36',x,y,[
        (486,(590,164,901),(633,364,988),(678,540,1054),(741,788,1138),(797,901,1172)),
        (505,(590,159,1122),(633,361,1181),(678,540,1223),(741,782,1276),(797,901,1302)),
        (590,(590,151,1999),(633,352,1979),(678,532,1961),(741,781,1943),(797,885,1938)),
    ])
    # lower signs fill across the junction with the neighbouring shop
    shops=toned(shops,[171,199,218],[176,202,222])
    top=im
    im=mix(im,toned(upper,[163,206,244],[182,200,222]),b*unit((y-126)/9))
    im=mix(im,warmth(front),a*unit((y-134)/15))
    im=mix(im,np.clip(top.astype('f4')*1.18,0,255),unit((x-y*.94-535.)/42)*unit((y-132)/13))
    edge,weight=register_rows('s46',x,y,[
        (125,(634,2377,632),(741,2490,363),(797,2553,284)),
        (211,(634,2405,926),(741,2528,740),(797,2594,620)),
        (298,(634,2419,1256),(741,2544,1121),(797,2616,1029)),
        (385,(634,2446,1600),(741,2562,1510),(797,2658,1412)),
    ])
    im=mix(im,edge,weight*unit((x-730.)/23)*unit((297.-y)/30))
    im=mix(im,shops,c*unit((x-602)/9)*unit((y-480)/10))
    return im



def corner_bank():
    # F1 is frontal to the narrow third wall below the round bay. Retain
    # the keypad and fan-shaped voussoirs but mask the passing figures.
    u,v=np.meshgrid((np.arange(342,dtype='f4')+.5)/342,(np.arange(681,dtype='f4')+.5)/681)
    x=2399+u*478+v*24
    y=4234+v*960
    # At the right arris the back of a blue sign crosses the stonework.
    # Continue the exposed edge of the opposite jamb for this narrow strip.
    x=np.where((y>4411)&(y<4730)&(x>2865),2457.-(x-2865)*.62,x)
    a=sample('f1',x,y)
    bound=np.interp(x,[2370,2430,2440,2610,2625,2689,2705,2791,2807,2930],
                      [4903,4903,4869,4869,4964,4998,4847,4859,5169,5169])
    base=sample('f1',x,bound-6.-((y-bound)*.18))
    # Lower portions hidden by passers-by remain in deep shade.
    a=mix(a,base*(1.-.79*unit((y-bound)/249))[:,:,None],unit((y-bound)/14))
    lower=unit((y-4991)/24.)*unit((x-2591)/20.)*unit((2717-x)/25.)
    a=mix(a,sample('f1',x,4949+np.mod(y,14))*[.58,.49,.4],lower)
    save('bankPier','f1',warmth(a),q=92,gain=.94)
    swatch('bankFrieze','p18',[1398,808,1553,884,1402,1057,1557,1129],168,368)


def bank():
    front('38/24',77325,[-488.21,-145.11,-489.26,-129.15],9.57,32.55,'p18',
          [171,833,1562,806,196,2646,1581,2636],1040,crown=91,name='bank')
    front('38/28',77325,[-488.44,-128.02,-467.07,-122.26],9.57,32.4,'f1',None,1060,
          warp=bank_west,crown=74,extra=('s141',))
    front('40/26',77403,[-467.07,-122.26,-449.98,-117.66],9.24,32.4,'s141',None,902,
          warp=bank_east,crown=66,extra=('s46','s36'))

    corner_bank()
    swatch('bankStone','p18',[1015,1017,1066,1017,1015,1149,1066,1149],84,192)
    # Oriel on the chamfer, upper octagon and cupola above 38/24.
    swatch('bankOriel','p18',[1411,1082,1603,1080,1411,2351,1611,2350],222,1180)
    swatch('bankLantern','p18',[1182,398,1345,391,1186,685,1351,683],224,401)
    swatch('bankCopper','p18',[1226,234,1301,233,1188,392,1348,390],156,193)

def kino(k,u,v,q):
    from mostecka_ipr import plate
    # The projection of the Petržilkovský oriel in E2 masks the western
    # gable. Keep that part of the measured Kino 64 elevation, including
    # its fourth, recessed strip, rather than repeating the eastern one.
    x=u*.55
    y=291.2+v*.304
    survey=plate('house21',u,v,9.24,24.44)
    xe=np.interp(x,[0,91,123,163,205,240,326,476,550],[78,137,164,187,215,240,326,476,550]).astype('f4')
    photo,w=register_rows(k,xe,y,[
        (180,(0,967,1003),(91,1084,881),(240,1351,752),(326,1529,636),(476,1938,405)),
        (245,(0,967,1167),(91,1078,1071),(240,1342,956),(326,1528,881),(476,1927,678)),
        (291,(0,961,1280),(91,1072,1211),(240,1338,1124),(326,1524,1057),(476,1919,916)),
        (355,(0,955,1426),(91,1067,1387),(240,1333,1317),(326,1519,1277),(476,1908,1181)),
        (412,(0,946,1576),(91,1060,1546),(240,1326,1491),(326,1514,1462),(476,1900,1404)),
        (473,(0,940,1748),(91,1053,1737),(240,1322,1712),(326,1507,1696),(476,1884,1664)),
        (491,(0,938,1793),(91,1051,1782),(240,1320,1766),(326,1505,1753),(476,1882,1731)),
        (588,(0,929,2013),(91,1040,2025),(240,1309,2044),(326,1494,2067),(476,1857,2101)),
    ])
    far,ww=register_rows('u0',x,y,[
        (180,(326,144,455),(399,301,449),(476,457,432)),
        (254,(326,116,637),(399,274,609),(476,443,568)),
        (292,(326,111,718),(399,261,698),(476,434,661)),
        (355,(326,104,836),(399,246,817),(476,421,792)),
        (412,(326,88,974),(399,228,967),(476,407,947)),
        (473,(326,70,1110),(399,214,1105),(476,383,1100)),
        (491,(326,62,1161),(399,202,1154),(476,376,1149)),
        (590,(326,42,1396),(399,170,1401),(476,349,1411)),
    ])
    im=np.clip(survey.astype('f4')*2.03,0,255).astype('u1')
    use=w*unit((372-x)/22)
    # The first bay is visible just beyond the curved corner in the
    # photograph. Limit the overlay to the glass and the two actual sills.
    use*=1.-unit((y-478)/7)*unit((61-x)/12)
    use*=1.-unit((y-478)/9)*unit((x-312)/8)
    use*=1.-unit((y-506)/13)*unit((63.-x)/11)
    use*=1.-unit((y-516)/15)*unit((237-x)/9)
    use*=1.-unit((y-521)/16)*unit((258-x)/10)
    use*=1.-unit((y-559)/16)
    use*=1.-unit((242.-y)/11)
    out=mix(im,np.clip(photo.astype('f4')*1.31,0,255),use)
    far=np.clip(far.astype('f4')*np.float32([1.93,1.54,1.39]),0,255).astype('u1')
    # In E2, lamp 180313 and a blue car-park sign eclipse the eastern
    # shop. In U0 the bank sign is visible under the western gable.
    # The oriel hides the end of the fourth bay. U0 sees its left
    # and centre sashes. Extend the west coverage up to the arris.
    faruse=ww*unit((x-348)/11)*unit((454-x)/8)*unit((489-y)/10)*unit((y-203)/28)
    out=mix(out,far,faruse)
    # Keep the survey's pale corner pier separate from the right-hand
    # wall of the oriel, which takes up the right part of U0.
    pier=sample(k,1093.+8.*np.sin(x*.074),1332+np.mod((y-291.)*2.24,91.))
    shade=unit((x-474)/4)*unit((y-288.)/6)*unit((488-y)/7)
    stripe=np.minimum(np.abs(x-511.)/14.,1.)
    out=mix(out,pier.astype('f4')*1.83,shade*unit((stripe-.46)/.54)*.67)
    return kino_shops(out,x,y)


def kino_shops(im,x,y):
    """Project only the surviving pixels below the cornice of 273/21.
    The two oblique exposures meet behind the cinema marquee. For the
    obscured lower wall and glass, continue the same cladding and glazing
    between the measured jambs. No neighbouring property supplies a shop.
    """
    def patch(k,l,r,top,base,q,factor=1.):
        a=take(k,(x-l)*1000/(r-l),(y-top)*1000/(base-top),q)
        return np.clip(a.astype('f4')*factor,0,255)
    def region(l,r,t,d,soft=.97):
        return unit((x-l)/soft)*unit((r-x)/soft)*unit((y-t)/soft)*unit((d-y)/soft)
    # Plate coordinates are in 50 mm units. Two white recessed bays flank
    # the central gabled fronts. Extrapolate the ashlar joints in the
    # shadow of a parked vehicle from the exposed pier at the same level.
    wall=sample('e2',1223.5+13.*(.5+.5*np.sin((x-195)*.168)),1763+(y-474)*1.992)
    top=unit((y-483)/9)
    wall=mix(wall,sample('e2',1223.5+11.*(.5+.5*np.sin((x-195)*.168)),
                       1813+np.mod((y-507)*2.12,54.)),top)
    t=unit((89-x)/2)+unit((x-477)/1.8)+region(240,326,481,599)
    side=sample('s36',3468.+2.*np.sin(x*.193),1110.+np.mod((y-474)*2.41,178.))
    wall=mix(wall,side,t)
    wall=wall.astype('f4')*1.453
    # A sliding door, shop glazing, fixed panes, U Hradeb and the bank.
    for l,r,h in [(27,62,517),(97,155,506),(164,182,530),(192,225,506),
                  (250,319,505),(343,365,519),(376,460,509),(498,526,517)]:
        glass=sample('s36',3652+89*(x-l)/(r-l),1494+(y-h)*1.94)
        wall=mix(wall,glass.astype('f4')*1.79,region(l,r,h,603))
    # An eastbound shot shows the small first door without the parking
    # sign. It also shows the spacing of the narrow right-hand reveal.
    east=patch('s36',21,72,511,562,[3408,1291,3529,1263,3406,1694,3523,1697],1.59)
    wall=mix(wall,east,region(21,72,511,562,2.5)*unit((554-y)/9.))
    retail=patch('e2',91,239,480,589,[1124,1766,1343,1756,1119,2031,1334,2053],1.47)
    edge=np.interp(x,[91,114,116,164,166,191,193,218,219,240],
                     [537,543,551,550,542,541,537,537,544,544])
    wall=mix(wall,retail,region(91,239,479,591,1.8)*unit((edge-y)/3.))
    entrance=patch('e2',239,326,481,587,[1346,1757,1484,1750,1333,2043,1474,2060],1.61)
    use=region(239,326,481,587,1.6)*np.maximum(unit((541-y)*.58),unit((x-257.)*.58))
    wall=mix(wall,entrance,use*unit((y-557)/-6.+unit((x-274)/2.)))
    east=patch('e2',343,365,520,551,[1552,1871,1576,1870,1553,1954,1576,1954],1.42)
    wall=mix(wall,east,region(343,365,520,551,2.1))
    # Hide the free-standing café umbrella and passing pedestrians below
    # the real bank fascia. Keep the ATM visible on its own right jamb.
    fascia=patch('u0',378,461,507,522,[233,1206,352,1203,232,1226,351,1224],1.31)
    atm=patch('u0',401,425,533,553,[274,1260,294,1260,271,1299,290,1299],1.29)
    wall=mix(wall,fascia,region(378,461,507,522,.58)*unit((x-378-(y-507)*1.96)/3.))
    wall=mix(wall,atm,region(401,425,533,553,.5))
    # Lower occluded fragments fall into the shade of the covered entrance.
    # The lower frame of the automatic teller is partly behind a passerby.
    wall=mix(wall,sample('u0',286.+np.mod(x,4.),1272.+np.mod(y,4.))*.52,
             region(401,425,547,566,1.3))
    return mix(im,wall*(1.-.54*unit((y-543)/53))[:,:,None],unit((y-479)/4.))


def cinema():
    front('273/21',77777,[-460.26,-106.79,-464.57,-108.22,-471.63,-110.55,
          -475.85,-111.37,-483.24,-112.7,-486.81,-113.35],9.24,24.44,'e2',
          None,1236,crown=406,warp=kino,extra=('u0','s36'))
    swatch('cinemaStone','e2',[1354,1824,1381,1824,1352,1910,1382,1910],64,151,1.45)
    swatch('cinemaSign','e2',[1353,1769,1480,1769,1350,1816,1481,1815],212,71,1.6)
    swatch('cinemaTrim','s36',[3565,1191,3593,1181,3563,1369,3593,1358],48,173,1.53)

def town(k,u,v,q):
    shot=take(k,u,v,q)
    # The source is an oblique view across the square. The small
    # dormers and chimney shafts remain in the roof layer.
    return toned(shot,[79,111,141],[126,159,191])


def terrace(k,u,v,q):
    main=take(k,u,v,q)
    # The sign, tram contact wire and pole hide the first bay in P94.
    # A photograph made from several metres east sees its two windows.
    corner=take('r9',u,v,[250,141,540,158,247,478,546,480])
    return mix(main,corner,unit((162-u)/42)*unit((v-93)/24)*unit((672-v)/24))


def square():
    front('272/1',77638,[-487.83,-118.96,-507.27,-122.],10.,27.96,'u0',
          [505,349,1536,153,412,1409,1628,1407],1092,name='pet',warp=town)
    front('271/2',77562,[-507.27,-122.,-522.46,-124.38],10.51,27.96,'p94',
          [206,630,1682,586,112,2402,1723,2413],928,name='cafe',warp=terrace,extra=('r9',),crown=94)
    front('270/3',77470,[-522.46,-124.38,-536.95,-126.58],10.98,28.88,'r9',
          [552,133,817,144,554,486,818,490],468,name='key',gain=1.2)
    # The real walls and soffits photographed underneath the arches.
    swatch('plinth','e2',[1687,1636,1754,1636,1687,1724,1754,1724],168,239,1.23)
    # The interior photographs include close-up spalling in the vault of
    # 272/1. Only this address uses that finish.
    swatch('petVault','p44',[681,128,1821,117,739,2509,1783,2504],438,686,1.24,True,.69)
    swatch('soffit','e2',[2056,1633,2143,1635,2060,1700,2143,1700],127,154,1.51)
    swatch('petOriel','e2',[1623,452,1810,445,1622,1585,1814,1585],244,1115,1.26)
    swatch('petRoof','u0',[430,299,468,301,396,351,492,352],111,116,1.23)
    swatch('arcShop','e2',[1942,1859,2033,1857,1944,1940,2033,1939],128,156,1.05)
    swatch('arcVault','u0',[1248,1182,1321,1181,1248,1346,1322,1346],224,196,1.27)
    swatch('arcBoh','u0',[1407,1154,1507,1152,1412,1284,1505,1282],154,206,1.31)
    swatch('arcCafe','p94',[376,1937,784,1946,380,2158,795,2152],396,221,1.44)
    swatch('arcEat','p94',[1185,1914,1540,1922,1185,2124,1545,2129],383,220,1.27)
    swatch('arcBadge','e2',[3318,1561,3502,1557,3319,1691,3507,1691],192,137,1.17)
    swatch('arcKey','r9',[610,397,646,397,610,439,646,439],135,90,1.16)

def swatch(name,key,quad,w,h,gain=1.,repeat=False,contrast=1.):
    u,v=np.meshgrid((np.arange(w,dtype='f4')+.5)*(1000/w),(np.arange(h,dtype='f4')+.5)*(1000/h))
    img=take(key,u,v,quad).astype('f4')
    img=cv2.addWeighted(img,1.29,cv2.GaussianBlur(img,(0,0),1.6),-.29,0)
    if name=='laneBlocks':
        # Remove the photographed gradient cast by the vehicle behind
        # this portion of the roadway. Keep the colour of each kerbside.
        luma=img.mean(2)
        shading=cv2.GaussianBlur(luma,(0,0),44.)
        img*=np.clip(luma.mean()/np.maximum(shading,21.),.6,1.6)[:,:,None]
    if repeat:
        # Match only the crop boundary. The interior retains the local
        # pattern, individual stones, wear and joints from the photograph.
        for axis in (0,1):
            d=img.shape[axis]
            g=np.swapaxes(img,0,axis)
            for j in range(4):
                t=(.47,.30,.14,.04)[j]
                a=g[j].copy()
                g[j]=a*(1-t)+t*g[d-j-1]
                g[d-j-1]=g[d-j-1]*(1-t)+t*a
    img=np.clip((img-129.)*contrast+129.,0,255).astype('u1')
    save(name,key,img,q=94,gain=gain)


def features():
    swatch('saxonGate','g7',[81,124,916,124,81,999,917,1005],716,806,.91)
    swatch('eagleGate','c5',[102,92,829,86,100,1453,846,1449],328,679,.95)
    swatch('roseGate','s166',[168,202,707,202,164,1221,697,1224],306,634,.99)
    # The two full square courses start across the threshold of 55/3.
    swatch('saxonGrid','g7',[348,996,721,999,297,1159,797,1164],544,543,.79,True,1.29)
    # Periodic white lozenges beside 273/21, referenced by nine motif
    # centres. The approach is visible in E2. Under the roof there is
    # no orthographic pavement coverage. Carry this local sample in.
    swatch('arcFloor','s191',[151,958,318,1011,49,1089,256,1171],264,266,.94,True,1.24)
    swatch('diamond','s174',[302,1195,388,1197,270,1412,387,1413],169,596,.93,True,1.06)
    swatch('cross','s186',[291,410,735,414,164,695,847,708],649,654,1.07,True,1.16)
    swatch('setts','s150',[171,1184,591,1204,52,1408,671,1426],708,623,1.28,True,1.48)
    # Looking south from Mostecká into Lázeňská in J2, checked at
    # street level against J0 and J30. The two walks differ: a linked
    # lozenge mosaic on the east, small pale tesserae opposite.
    swatch('laneBlocks','j2',[248,501,621,517,133,572,651,599],489,225,1.21,True,1.26)
    swatch('laneLozenge','j2',[28,491,172,444,4,545,148,493],274,137,1.24,True,1.34)
    swatch('laneLight','j2',[751,495,820,522,792,568,875,599],136,194,.958,True,1.12)
    swatch('kerb','s176',[438,1258,577,1004,497,1258,605,1004],470,74,1.05,True)


def main():
    global SOURCES,RECORD,REVIEW
    parser=argparse.ArgumentParser()
    parser.add_argument('--record',action='store_true',help='Record the selected licensed photo list')
    parser.add_argument('--review',action='store_true',help='Keep the draft rectifications outside the project')
    args=parser.parse_args()
    RECORD=args.record
    REVIEW=args.review
    if not RECORD:SOURCES=json.loads(BOOK.read_text())['photographs']
    northern()
    southern()
    corners()
    bank()
    cinema()
    square()
    features()
    for key in COMPARISONS:image(key)
    if REVIEW:
        Path('most/trial/walls.json').write_text(json.dumps(WALLS))
        return
    if RECORD:
        BOOK.write_text(json.dumps({'photographs':SOURCES,'textures':ART,'comparisons':COMPARISONS},indent=1,ensure_ascii=False)+'\n')
    elif json.loads(BOOK.read_text())['textures']!=ART:raise ValueError('Texture inventory has changed')
    lines=['// Generated by mostecka_art.py. See CREDITS.txt for individual sources.']
    lines.extend(f"import {name} from './{name}.webp'" for name in ART)
    lines.append('export const images={'+','.join(ART)+'}')
    lines.append('export const walls=[')
    lines.extend('  '+json.dumps(row,separators=(',',':'))+',' for row in WALLS)
    lines.append(']')
    (OUT/'images.js').write_text('\n'.join(lines)+'\n')
    from mostecka_credits import write
    write({'photographs':SOURCES,'textures':ART,'comparisons':COMPARISONS},OUT)
    print(len(WALLS),'fronts,',len(ART),'textures,',round(sum((OUT/(k+'.webp')).stat().st_size for k in ART)/1e6,2),'MB')


if __name__=='__main__':
    main()
