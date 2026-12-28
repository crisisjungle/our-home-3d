"""Build the interior plates for the Křižovnické náměstí church.

Use from the Prague scratch directory. All input coordinates are on
the reference prints, rescaled to the pixel size in the licence book.
The atlas contains no footage or third-party screenshots.
"""
import argparse
from functools import lru_cache
import json
import math
from pathlib import Path

import cv2
import numpy as np
import francis_art as ext
from francis_art import levels,quad,tile

BOOK=ext.HERE/'francis_inside_media.json'
OUT=ext.OUT/'inside'
USES={
  0:'four Evangelists, crossing arches and transverse vaults',
  4:'floor joints, doctors of the Church and registration',
  5:'glazing and stone reveals of the eight windows',
  6:'inscription stone, marble and presbytery',
  7:'Saint Anne and the young Mary',
  8:'Saint Barbara',
  9:'Saint Catherine of Alexandria',
  10:'Saint George',
  11:'Saint Joachim',
  12:'Saint Martin',
  14:'Last Judgement by V. V. Reiner, oculus, drum, lettering and gilt corbels',
  15:'presbytery vault and angels, registration',
  16:'marble, air grille, niches and registration',
  17:'left altar, Finding of the Cross and frame',
  18:'canopy, carved cartouches and base of the pulpit',
  19:'steps and pulpit side relief',
  25:'glory cross and rays',
  26:'right presbytery spandrel and gilded surrounds',
  27:'portrait medallion',
  28:'stigmatisation, altar columns and mensa',
  29:'presbytery fresco, high altar and registration',
  32:'saint in a mitre on the high altar',
  33:'uplighting at the feet of Saint Anne',
  34:'organ case profile and balustrade',
  36:'locations of Catherine and Barbara, chapel doors and lamps',
  38:'right altar, pilasters, diagonal bays, windows and door placement',
  39:'organ case, gilding and pipes',
  40:'small positive in the right arm',
  41:'carved bench ends, seat and foot board',
  43:'organ loft, parapet and soffit',
}
FILES={}
PRINTS={5:1920,7:1280,8:1280,9:960,10:1280,11:1280,12:1280,14:3840,15:1280,
        17:960,18:960,19:960,25:960,27:960,32:960,40:1280,41:1280}
MATS={}
PLATES={}

def save(name,im,q=92,repeat=False):
    if not cv2.imwrite(str(OUT/(name+'.webp')),im,[cv2.IMWRITE_WEBP_QUALITY,q]):
        raise IOError(name)
    MATS[name]=[*im.shape[1::-1],int(repeat)]

def book(record):
    if record:
        for n in USES:
            cand=[json.loads(p.read_text())for p in (ext.ROOT/'meta').glob('i'+str(n)+'-*.json')]
            file=max(cand,key=lambda a:a['size'][0])
            file['url']=file['url'].split('?')[0]
            FILES[n]=file
        BOOK.write_text(json.dumps(FILES,ensure_ascii=False,indent=2)+'\n')
    else:
        FILES.update({int(n):v for n,v in json.loads(BOOK.read_text()).items()})
    body="""
Interior · Kostel sv. Františka z Assisi
The same adaptation terms apply to the following photographs.
https://organconcerts.cz/en/church
https://prague.eu/en/objevujte/church-of-st-francis-seraph-kostel-sv-frantiska-serafinskeho/
"""
    for n,use in USES.items():
        r=FILES[n]
        licence=r['license'].split()
        if licence[0]!='CC':raise ValueError(r)
        url='https://creativecommons.org/licenses/'+'/'.join(licence[1:]).lower()+'/'
        body+=f"\nI{n} · {r['author']} · {r['license']} · {use}\n{r['source']}\n{url}\n"
    (OUT/'CREDITS.txt').write_text(body)
    ext.book(False)
    ext.notice()

@lru_cache(maxsize=4)
def photo(k):
    r=FILES[k]
    im=cv2.imread(r['file'])
    if im is None or list(im.shape[1::-1])!=r['size']:raise RuntimeError(r['file'])
    return im

def cut(k,area,w,h,gain=1.,add=0.):
    if len(area)==4:
        x,y,r,b=area
        area=[x,y,r,y,r,b,x,b]
    p=np.float32(area).reshape(4,2)*photo(k).shape[1]/PRINTS.get(k,1920)
    return levels(quad(photo(k),p,w,h),gain,add)

def plate(name,*args):
    PLATES[name]=cut(*args)

def remap(k,u,v):
    q=np.stack(np.broadcast_arrays(u,v),axis=-1).astype('f4')
    return cv2.remap(photo(k),q*photo(k).shape[1]/PRINTS.get(k,1920),None,
                     cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)

def dome():
    # I14 looks along +Y. The upper edge is the altar side. SIFT ties
    # to I0, I21, I22 and I31 disambiguate a half-turn of the oval.
    # Radius at the fresco boundary every 9 degrees. The surveyed oval
    # is slightly fuller between cardinal points than an ellipse.
    edge=np.array([215,216,221,230,240,249,255,256,249,240,236,236,242,246,
      244,236,225,217,207,202,201,203,212,222,234,243,253,256,249,242,
      242,244,254,262,260,252,233,226,216,212,215])*2+1123
    # Compute only small bands, avoiding full-float HDR-sized buffers.
    w,h=2272,2832
    out=np.empty((h,w,3),'u1')
    for j in range(0,h,64):
        y,x=np.mgrid[j:min(h,j+64),:w]
        x=(.5-(x+.5)/w)*2.025
        y=(.5-(y+.5)/h)*2.025
        a=np.arctan2(x,y)
        t=np.minimum(1.003,np.sqrt(x*x+y*y))
        outer=np.interp((a/(2*np.pi)%1.)*40,np.arange(41),edge)
        r=246+(outer-246)*(t-.16)/.84
        u=1918-r*np.sin(a)/1.252
        v=2351-r*np.cos(a)
        out[j:j+len(r)]=remap(14,u,v)
    save('judgement',levels(out,[1.069,1.061,1.047],4),94)
    plate('oculus',14,[1737,2117,2100,2586],352,448)
    # The complete gilded inscription and upper cornice are unrolled
    # as one continuous band. Retain the individual bays in order.
    a=np.arange(3072)[None,:]*2*np.pi/3072
    r=np.interp(np.arange(3072)/3072*40,np.arange(41),edge)[None,:]
    r=r+np.linspace(5,162,104)[:,None]
    im=remap(14,1918-r*np.sin(a)/1.252,2351-r*np.cos(a))
    save('inscription',im,94)
    # Project the lower cornice from the same camera. Use a separate
    # measured radius for the overhanging nose and the outer wreath.
    lip=np.array([397,398,402,409,416,420,423,415,404,399,393,399,405,
       416,423,421,414,406,399,394,392,392,402,409,421,420,431,429,414,
       402,396,409,416,433,439,426,413,409,404,401,397])*2+1160
    a=np.arange(4096)[None,:]*2*np.pi/4096
    r=np.interp(np.arange(4096)/4096*40,np.arange(41),lip)[None,:]
    r=r+np.linspace(-3,389,212)[:,None]
    img=remap(14,1918-r*np.sin(a)/1.252,2351-r*np.cos(a))
    save('cornice',levels(img,1.17,2),94)
    plate('glass',5,[927,1129,1045,1125,1054,1235,922,1236],184,308,[1.,.929,.9])
    plate('reveal',5,[832,1083,880,1100,883,1214,837,1205],84,164)
    plate('cap',14,[1130,944,1285,874,1243,814,1102,879],212,112)
    plate('console',14,[1753,236,1821,239,1810,309,1743,309],68,83)
    plate('cartouche',14,[1687,0,2113,182],318,136)

def vaults():
    # Each spandrel is separate. Coordinates go from the retreat of
    # the upper cornice to the corresponding diagonal pier below it.
    for key,area in [
        ('choirL',[758,340,525,532,392,328,604,226]),
        ('choirR',[531,850,768,1053,561,1187,373,1084]),
        ('doorL',[1452,520,1151,356,1347,217,1533,330]),
        ('doorR',[1145,1064,1398,868,1518,1094,1337,1220]),
    ]:
        im=cut(0,area,312,272,[1.056,1.035,1.007],2)
        plate_gain=np.minimum(1.,(244./(np.max(im,axis=2).astype('f4')+1.))**2)
        PLATES[key]=levels(im*plate_gain[...,None])
    from francis_inside_vault import unwrap
    PLATES['choirSky']=unwrap(remap,levels)
    # Follow one complete side of the inner arch in I26. The I29
    # frontal view includes the projecting cross across the painting.
    # Using a strip from there would duplicate the cross above the altar.
    def strip(key,rows,h,gain):
        t=np.linspace(0,1,632)[None,:]
        u=np.linspace(0,1,h)[:,None]
        a,b,c,d=[np.interp(t,np.linspace(0,1,len(rows)),z)for z in np.asarray(rows).T]
        plate=levels(remap(26,1.5*(a+(c-a)*u),1.5*(b+(d-b)*u)),gain)
        PLATES[key]=np.hstack([plate[:,::-1],plate])
    strip('choirRib',[
        [16,119,2,320],[83,157,64,391],[132,211,124,522],
        [202,268,173,612],[275,334,224,715],[349,432,267,808],
        [408,561,324,835],[445,680,386,843],[474,815,432,844],
    ],149,[1.117,1.029,.989])
    strip('ribStone',[
        [93,31,45,106],[163,84,113,152],[227,153,175,214],
        [292,216,244,287],[365,302,309,369],[415,375,355,458],
        [466,456,393,512],[506,559,428,587],[544,654,461,668],
        [564,743,479,748],[568,840,488,841],
    ],75,[1.296,1.223,1.173])
    # Unroll the side arches and the descending gilt pendants as a
    # continuous curve. Cuts under the archivolt caused a visible seam.
    for key,rows in [
      ('choirRoofL',[[3,29,86,41],[16,69,104,83],[34,123,115,136],
        [47,171,123,177],[48,222,126,222],[46,296,122,296]]),
      ('choirRoofR',[[497,49,592,53],[483,89,576,90],[475,137,553,137],
        [469,186,545,179],[467,221,540,221],[469,303,530,301]]),
    ]:
        t=np.linspace(0.,1.,532)[:,None]
        u=np.linspace(0,1,216)[None,:]
        a,b,c,d=[np.interp(t,[0,.191,.387,.573,.742,1],z)for z in np.asarray(rows).T]
        PLATES[key]=remap(29,(a+(c-a)*u)*3.2,(b+(d-b)*u)*3.2)
    # The right-hand spandrel is the only one of the four small
    # corners recorded at this detail. The other three stay in I15.
    t=np.linspace(0,1.,421)[:,None]
    u=np.linspace(-1,1.,344)[None,:]
    w=190*(1-t)**1.871+6
    v=98-34*u*u+t*(289+34*u*u)
    PLATES['charity']=remap(26,(290+w*u)*3.2,v*3.2)
    PLATES['innerDoor']=levels(quad('f161',[(841,1815),(1006,1815),(1007,2130),(841,2130)],
                              193,332),[.624,.734,.668])
    panel('sideCross',43,[452,305,509,289,509,368,452,386],109,168,1.088)
    panel('sidePortrait',43,[378,407,402,405,402,445,378,447],103,141,.967)
    plate('entranceVault',0,[1436,1165,1436,226,1704,220,1705,1160],570,194)
    plate('leftVault',0,[1322,228,684,216,684,0,1323,0],584,244)
    plate('rightVault',0,[675,1146,1312,1143,1308,1277,676,1279],588,163)
    # I0 includes the gilded garlands below the drum where I14 crops
    # the long axis. Four strips preserve the real angular sequence.
    for n in range(4):
        a=n*np.pi/2+np.linspace(-.665,.665,458)[None,:]
        s=np.linspace(0.,1.,97)[:,None]
        y=334+32*np.sin(a*2)**2+15*np.sin(a)
        r=199+.56*(y+96*s)
        PLATES['garland'+str(n)]=remap(0,961-r*np.cos(a),692+r*np.sin(a)/1.252)
    plate('sideLunette',0,[1715,772,1714,599,1910,610,1917,784],180,202)

def floor():
    # Tile centres were registered separately in I4 and I16. The red
    # square is offset half a pitch from the black diamond along X and Z.
    # Use a two-by-two field so the stone grain differs at adjacent joints.
    a=cut(4,[805,2286,1051,2286,1084,2444,766,2444],320,640,[.96,1.,1.092],4)
    b=cut(4,[787,2355,1064,2355,1101,2566,737,2566],320,640,[.975,1.,1.07],3)
    # Softly crossfade only the outside two percent of the scanned
    # joints. Distinct fissures and the veins of the marble survive.
    piece=np.hstack([a,b[::-1,::-1]])
    for axis in [0,1]:
        t=np.swapaxes(piece,0,axis)
        ref=t.copy()
        for k in range(6):
            weight=.5-.087*k
            for mid in [0,320]:
                i,j=(mid+k)%640,(mid-k-1)%640
                t[i]=levels((1-weight)*ref[i]+weight*ref[j])
                t[j]=levels((1-weight)*ref[j]+weight*ref[i])
    save('tiles',piece,94,True)
    # I16 alone sees all of the cast grille. Preserve the four joints
    # of its surround. A bounded height field follows the photographed
    # pierced scrolls without treating cracks in the stone as openings.
    grille=cut(16,[704,2104,1087,2104,1106,2217,658,2217],420,424)
    PLATES['grille']=grille
    y,x=np.mgrid[:73,:73]/72.
    lum=cv2.cvtColor(grille,cv2.COLOR_BGR2GRAY)
    gray=cv2.remap(lum,(x*419).astype('f4'),(y*423).astype('f4'),cv2.INTER_LINEAR)
    r=np.hypot((x-.502)*.9275,(y-.496)*.9512)
    depth=np.clip((gray.astype('f4')-16.)/42.,0.,1.)
    iron=np.clip((.294-r)/.013,0.,1.)
    h=np.rint(255*iron*depth).astype('u1')
    (OUT/'grille.bin').write_bytes(h.tobytes())
    # I6 stops just above the lower edge of the inscribed plate. Keep
    # the foot from I4, except for the support of the temporary cord
    # and its right end, which are unobstructed only in I16.
    slab=cut(16,[829,1715,1008,1715,1013,1737,822,1737],344,410,[1.026,1.,.973],-4)
    face=cut(6,[680,2417,1109,2416,1154,2581,632,2581],344,312,[.96,1.,1.1],2)
    foot=cut(4,[798,2046,999,2046,1015,2094,780,2094],344,410,[1.039,1.061,1.086],1)
    u=np.arange(344)[None,:]/343
    v=np.arange(410)[:,None]/409
    rope=np.clip((v-.773*u+.003)/.063,0.,1.)
    post=np.clip((abs(u-.223)-.024)/.053,0.,1.)
    mask=(rope*post)[...,None]
    slab=levels((1-mask)*slab+mask*foot)
    f=np.clip((np.arange(312)-263.)/48.,0.,1.)[:,None,None]
    slab[:312]=levels((1-f)*face+slab[:312]*f)
    PLATES['slab']=slab
    save('slivenec',tile(cut(38,[439,926,475,920,473,1216,432,1224],81,426,[.934,.97,1.076],6)),90,True)
    save('grey',tile(cut(38,[519,919,561,902,556,1221,511,1224],87,432,[.856,.899,.938],2)),92,True)
    save('dado',tile(cut(16,[6,1503,82,1504,80,1573,8,1570],87,108,1.117)),90,True)
    plate('wing',41,[64,86,550,108,548,691,67,692],356,424)
    plate('apron',41,[144,716,461,712,437,811,162,819],320,96)
    plate('endBoard',16,[1564,2012,1605,2012,1607,2112,1567,2112],93,142,1.196)

def panel(name,k,area,w,h,gain=1.,add=0.):
    PLATES[name]=cut(k,np.asarray(area)*PRINTS.get(k,1920)/600,w,h,gain,add)

def niches():
    # Full height between the volute and the projecting upper nose.
    # A reflected seam repeats the thin marble veins but never a capital.
    plate('order',6,[292,727,392,727,386,962,282,962],134,272,[.968,1.,1.054],5)
    plate('ionic',6,[381,950,531,948,526,1013,389,1013],193,83,[1.,1.026,1.083],1)
    panel('doctorL',16,[54,152,103,169,101,272,52,258],248,436,[.778,.81,.862],3)
    panel('nichePanel',4,[502,500,548,498,548,540,503,542],128,110,[.853,.903,.941],2)
    panel('doctorR',16,[485,170,532,149,536,258,486,273],237,433,1.02,3)
    plate('doctorRear',38,[1701,584,1786,491,1812,696,1717,754],169,223,1.36,5)
    panel('window',38,[105,283,133,278,132,319,105,323],164,264)
    panel('smallDoor',38,[104,396,125,396,124,436,104,436],109,140)
    panel('volute',16,[117,162,156,178,153,205,116,188],164,117,1.09)
    for k,box in [
      (7,[152,16,452,213]),(8,[148,0,407,10,416,193,145,160]),
      (9,[164,0,456,141]),(10,[141,12,445,211]),(11,[147,4,446,190]),(12,[142,4,448,205]),
    ]:
        panel('name'+str(k),k,box,194,119)
    panel('medal',27,[103,60,486,711],207,293)
    panel('positive',40,[124,126,461,128,462,695,146,716],277,463)
    plate('medalL',6,[194,1454,332,1454,328,1628,191,1628],141,175,1.267,7)
    plate('sacristy',28,[1805,1803,1916,1803,1912,2068,1816,2068],136,299,.901)
    plate('doctorBackL',38,[119,401,195,516,172,677,106,622],155,223,1.23,6)

def altar():
    panel('stigmata',28,[241,353,347,353,351,517,237,517],453,686,[.978,1.042,1.061],3)
    # Back-project into the same plane as the cross and the 38 rays.
    # An affine crop leaves the photographed sun offset from the gilt one.
    from francis_inside_vault import cameras,project
    rows,cols=np.mgrid[15.418:8.337:604j,-3.956:3.956:824j]
    points=np.stack([np.full_like(rows,29.95),rows,cols],axis=-1)
    uv=project(cameras()[6],points)
    PLATES['tribune']=levels(remap(6,uv[...,0]*3.2,uv[...,1]*3.2),[.991,.982,.981],1)
    panel('pediment',29,[159,424,418,424,417,490,151,490],677,164)
    panel('base',29,[147,664,435,664,445,757,130,757],696,231,1.14,4)
    panel('mensa',29,[188,782,387,782,368,875,193,875],498,242)
    panel('tabernacle',28,[262,493,319,493,324,596,261,596],164,269)
    panel('acanthus',29,[208,478,231,480,228,521,204,516],84,118)
    panel('shaft',29,[212,516,224,517,218,645,201,645],44,337)
    panel('altarL',17,[183,322,378,322,384,561,180,561],324,426,1.22,8)
    # The right canvas is partially behind the corner pilaster in I38.
    # Keep the visible portion and avoid inventing the missing figures.
    panel('altarR',38,[501,296,520,290,525,343,505,346],142,212,1.01,-14)
    panel('carvedSide',17,[91,165,471,159,509,671,78,673],580,704)
    panel('sideBase',17,[110,618,461,618,470,889,106,889],422,319)
    panel('red',28,[118,669,190,668,182,729,92,727],108,82)

def pulpit():
    # Avoid mirroring the seam of the adjacent board down the length
    # of every rail. Its clipped ends are covered by carved cheeks.
    plank=cut(41,[720,251,829,276,825,322,721,284],214,81,1.13)[7:73,13:141]
    save('wood',tile(plank),92,True)
    panel('canopyFace',18,[158,343,333,334,320,420,155,421],264,148,1.129,3)
    panel('canopyShade',18,[175,383,310,356,312,426,171,448],184,148,1.167,3)
    panel('back',18,[214,414,294,409,294,539,206,545],128,212)
    panel('basket',18,[141,568,331,557,333,695,134,709],322,238)
    panel('curves',18,[147,708,320,698,297,786,179,793],251,133)
    panel('stair',19,[190,457,408,595,409,721,186,566],378,159)
    panel('newel',19,[412,601,455,604,454,698,415,701],63,161)
    panel('pipes',39,[117,96,499,96,499,361,117,361],718,524)
    panel('organTop',39,[218,8,395,8,395,165,218,165],363,318)
    panel('organBase',39,[115,320,470,320,470,395,115,395],667,141)
    panel('organTrim',39,[89,148,179,148,179,342,89,342],184,396)
    panel('soffit',43,[295,353,425,332,425,351,291,374],320,100,.804)
    panel('gallery',43,[320,312,427,302,425,329,318,343],276,80,.821)

def pack():
    W=3072
    border=12
    atlas=np.zeros((4096,W,3),'u1')
    uv={}
    skyline=np.zeros(W,'i4')
    for name,im in sorted(PLATES.items(),key=lambda p:-len(p[1])):
        h,w=im.shape[:2]
        a,b=w+2*border,h+2*border
        index=np.lib.stride_tricks.sliding_window_view(skyline,a).max(axis=1)
        x=int(np.argmin(index))
        y=int(index[x])
        if y+b>4096:raise ValueError('Atlas height')
        atlas[y:y+b,x:x+a]=cv2.copyMakeBorder(im,border,border,border,border,cv2.BORDER_REPLICATE)
        skyline[x:x+a]=y+b
        uv[name]=[x+border,y+border,w,h]
    h=math.ceil(skyline.max()/4)*4
    save('panels',atlas[:h],93)
    return uv

def main(record=False,contact=False):
    OUT.mkdir(exist_ok=True,parents=True)
    book(record)
    dome()
    vaults()
    floor()
    niches()
    altar()
    pulpit()
    uv=pack()
    from francis_inside_figures import build
    build(OUT,photo,save)
    imports=''.join(f"import {key} from './{key}.webp'\n" for key in MATS)
    table='export const sheets=['+','.join(f"['{k}',{k},{v[2]}]"for k,v in MATS.items())+']\n'
    info=imports+'\n'+table+f"export const atlas={MATS['panels'][:2]}\n"
    info+='export const cuts='+json.dumps(uv,indent=2).replace('\n    ',' ').replace('\n  ]',']')+'\n'
    (OUT/'index.js').write_text(info)
    if contact:
        import PIL.Image as Image
        from PIL import ImageDraw
        out=Image.new('RGB',(1320,184*math.ceil(len(PLATES)/8)),'#17171c')
        draw=ImageDraw.Draw(out)
        for i,(key,im)in enumerate(PLATES.items()):
            chip=Image.fromarray(im[:,:,::-1])
            chip.thumbnail((159,158))
            x,y=i%8*165,i//8*184
            out.paste(chip,(x,y))
            draw.text((x,y+161),key,fill='white')
        out.save(ext.ROOT/'hall/all.jpg',quality=94)
    print(MATS)
    print(len(uv),'panels',sum(w*h for w,h,_ in MATS.values()),'texels')

if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--record',action='store_true')
    a.add_argument('--contact',action='store_true')
    opt=a.parse_args()
    main(opt.record,opt.contact)
