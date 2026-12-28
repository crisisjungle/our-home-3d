"""Build photographic material for IPR 80666. Run from the Prague
scratch directory after francis_ipr.py. Original files stay in fri/src.
Credits include source links, license and adapted component names.
"""
import argparse
from functools import lru_cache
import json
from pathlib import Path
import cv2
import numpy as np
from francis_ipr import ROOT

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'web/europe/prague/francis'
BOOK=HERE/'francis_media.json'
FILES={}
USES={
    'f126':'night lighting and landmark alignment',
    'f93':'western cornice, end pilaster profile and returns',
    's4':'west return niche, crowned figure with a child',
    's5':'western niche, palm and lion',
    's12':'central Francis with cross',
    's6':'eastern niche, armour and standard',
    's8':'east return niche, veiled figure',
    's1':'west pair of attic angels',
    's2':'east pair of attic angels',
    'f109':'western concave wall, left pilaster',
    'f148':'eastern concave wall and reliefs',
    'f95':'blind niche and column base',
    'f16':'eastern wall on Křižovnická',
    'f161':'photographic elevation, pediment, portal and pilaster details',
    'f107':'copper roof, Ionic capitals, drum, lantern and finial',
    'f91':'upper copper courses, western wall, clerestory and glazing',
    'f127':'south facade and stair dimensions',
    'f158':'five stair risers, stair finish and door',
    'f43':'step finish and footprint, western view',
}
IMAGES=[]


@lru_cache(maxsize=12)
def photo(key):
    r=FILES[key]
    im=cv2.imread(r['file'])
    if im is None or list(im.shape[1::-1])!=r['size']:
        raise RuntimeError(r['file'])
    return im


def quad(source,uv,w,h):
    im=photo(source) if isinstance(source,str) else source
    transform=cv2.getPerspectiveTransform(np.float32(uv),np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
    return cv2.warpPerspective(im,transform,(w,h),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)


def levels(im,gain=1.,offset=0.):
    return np.clip(np.asarray(im,dtype='f4')*gain+offset,0,255).astype('u1')


def tile(im):
    both=np.hstack((im,im[:,::-1]))
    return np.vstack((both,both[::-1])).copy()


def write(key,im,quality=91):
    IMAGES.append(key)
    if not cv2.imwrite(str(OUT/(key+'.webp')),im,[cv2.IMWRITE_WEBP_QUALITY,quality]):
        raise ValueError(key)


def landing():
    # F158 was taken from the first paving strip. Preserve each of the
    # five distinct, chipped stair edges, including their own mortar lines.
    fronts=[]
    for x0,y0,x1,y1,h in [(0,2326,1918,2341,31),(56,2272,1868,2263,31),
                          (187,2227,1752,2214,31),(312,2175,1611,2165,26),
                          (436,2116,1494,2102,28)]:
        im=quad('f158',[(x0,y0),(x1,y1),(x1,y1+h),(x0,y0+h)],1424,32)
        fronts.append(np.pad(levels(im,1.33,[14,14,17]),((6,6),(0,0),(0,0)),mode='edge'))
    write('risers',np.vstack(fronts),93)
    # A clean patch of the stone under the right rail. Do not include
    # the threshold mat, the plants or broken joints in the repeat.
    chip=quad('f158',[(1256,2146),(1580,2143),(1600,2160),(1256,2162)],324,20)
    chip=chip.astype('f4')
    chip-=cv2.GaussianBlur(chip,(121,19),0)
    swatch=quad('f43',[(754,1184),(776,1168),(799,1175),(778,1192)],40,32)
    layer=cv2.resize(swatch.astype('f4'),(324,80),interpolation=cv2.INTER_CUBIC)
    layer=np.clip(layer-layer.mean((0,1)),-14.,14.)*.64+[79,93,103]
    layer+=np.vstack([chip,chip[::-1,::-1],chip[:,::-1],chip[::-1]])*.9
    write('steps',tile(levels(layer)))
    # One small doormat centered on the threshold in the tower view.
    mat=quad('f43',[(760,1155),(768,1147),(779,1149),(773,1158)],24,16)
    mat=levels((mat-mat.mean((0,1)))*.47+[46,51,64])
    write('mat',mat)


def warp(k,rows,w,h):
    # Left and right edges in the photograph, from upper to lower.
    # The taper is particularly large in a dome seen from the square.
    v=np.linspace(0.,1.,h)
    a,x,y,X,Y=np.asarray(rows,dtype='f4').T
    b,c,u,d=[np.interp(v,a,z)[:,None] for z in (x,y,X,Y)]
    s=np.linspace(0.,1.,w)[None,:]
    points=np.stack([b+(u-b)*s,c+(d-c)*s],axis=-1).astype('f4')
    return cv2.remap(photo(k),points,None,cv2.INTER_LANCZOS4)


def portal_surface(photo_id,key):
    from francis_match import controls,solve,project
    from francis_ipr import local,xyz
    from scipy.interpolate import RBFInterpolator
    q,_=solve(key)
    pts,px,_=controls(key)
    src=local(pts)
    observed=src[:,:2]
    # Keep fixed view solutions independent of the UV correction. Only
    # the texture receives a residual interpolation by architectural bay.
    keep=(abs(src[:,0]-.27)<8.626)&(src[:,1]<27.55)&(src[:,2]>-1.42)&(src[:,2]<.01)
    observed,px=observed[keep],px[keep]
    delta=px-project(q,key,xyz(observed[:,0],observed[:,1],-1.052))
    correction=RBFInterpolator(observed,delta,smoothing=.107,kernel='thin_plate_spline')
    plane=photo(photo_id)
    def sample(u,y):
        x,z=np.meshgrid(np.linspace(u[0],u[-1],135),np.linspace(y[0],y[-1],153))
        err=correction(np.stack([x,z],-1).reshape(-1,2)).reshape((*x.shape,2))
        err=cv2.resize(err.astype('f4'),(len(u),len(y)),interpolation=cv2.INTER_CUBIC)
        for j in range(0,len(y),111):
            sub=slice(j,j+111)
            err[sub]+=project(q,key,xyz(u,y[sub,None],-1.052))
        return cv2.remap(plane,err,None,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)
    return sample


U0,U1=-8.155,8.76
Y0,Y1=7.42,27.664
NX,NY=1644,1968


def front():
    u=np.linspace(U0,U1,NX)
    y=np.linspace(Y1,Y0,NY)
    plate=portal_surface('f161',161)(u,y)
    return plate


def elevation():
    out=front()
    def col(x):return int(round((x-U0)*(NX-1)/(U1-U0)))
    def row(y):return int(round((Y1-y)*(NY-1)/(Y1-Y0)))
    def blit(a,b,c,d,x,z,r,h,gain=1.,offset=0.,feather=6):
        i,j=col(a),col(c)
        k,l=row(d),row(b)
        A,B=col(x),col(r)
        C,D=row(h),row(z)
        chip=out[C:D,min(A,B):max(A,B)]
        if A>B:chip=chip[:,::-1]
        crop=cv2.resize(levels(chip,gain,offset),(j-i,l-k),interpolation=cv2.INTER_CUBIC)
        region=out[k:l,i:j]
        y,u=np.mgrid[0:l-k,0:j-i]
        alpha=np.clip(np.minimum(np.minimum(y,l-k-y-1),np.minimum(u,j-i-u-1))/feather,0.,1.)[...,None]
        out[k:l,i:j]=levels(crop*alpha+region*(1.-alpha))
    # Remove the photographed lamp, bin and seated visitors. The
    # return at the right uses the same panel from the other side.
    blit(6.63,7.43,7.39,11.99,-5.98,7.43,-6.75,12.01,.87,2)
    blit(7.12,7.43,8.70,9.52,-6.62,7.43,-8.07,9.47,.93,0)
    # Correct the plaques behind the two separate freestanding plinths.
    for u in (-5.755,6.255):
        blit(u-.805,7.48,u+.811,9.961,-3.77,7.47,-2.225,9.963,.902)
    # No duplicate rails or stairs in the wall behind the actual stair.
    for sign in [-1,1]:
        a,c=(.265+sign*1.936,.265+sign*4.723)
        blit(min(a,c),7.46,max(a,c),9.328,-3.71,7.44,-2.265,9.328,.951)
    # The wall continues beneath the stepped stone returns. The rail
    # and the stair are actual 3-D elements in front of the ashlar.
    for a,c in [(-7.34,-6.06),(-6.06,-4.72),(-4.72,-3.37),(-3.37,-1.98),
                (-1.98,-.62),(-.62,.68),(.68,2.),(2.,3.36),(3.36,4.71),
                (4.71,6.06),(6.06,7.43),(7.43,8.68)]:
        blit(a,7.43,c,8.785,-7.94,7.43,-6.68,8.77,.959,0,1.5)
    # Clear the blade of the former lamp above the old street sign.
    blit(6.704,11.119,7.242,12.45,7.865,11.119,8.38,12.45,.857,2)
    # On F161 the sky meets the upper coping below the 3-D rim.
    # Fill its narrow return with the darker band directly beneath it.
    for x in np.arange(-8.,8.72,.99):
        z=min(x+.996,8.73)
        if z>x:blit(x,26.569,z,27.654,-7.871,26.152,-6.968,26.657,.944,2,1)
    # Continuous stone at the feet of the piers and behind the ironwork.
    for a,c in [(-6.59,-5.164),(-5.164,-3.714),(-3.714,-2.244),
                (2.826,4.241),(4.241,5.68),(5.68,7.18),(7.18,8.676)]:
        blit(a,7.432,c,8.615,-7.854,7.46,-6.711,8.615,.962,1,1)
        blit(a,8.607,c,9.327,-7.88,8.609,-6.673,9.346,.934,1,1)
    # Remove the inner ends of the irons retained between the plinths.
    for a,c in [(-2.418,-1.89),(2.531,3.156)]:
        blit(a,8.62,c,9.43,-7.68,8.62,-7.105,9.43,.932,1,3)
    return levels(out,1.066,[4,4,5])


def interpolate_plate(k,targets,rows,w,h,limits,base=None):
    # (elevation,[image coordinates of corresponding horizontal points]).
    levels_y,anchors=zip(*rows)
    U=np.linspace(0.,1.,w)
    points=np.asarray(anchors).reshape(len(rows),len(targets),2)
    curves=np.array([[np.interp(U,targets,part) for part in row.T] for row in points])
    y=np.linspace(*limits,h)
    n=np.clip(np.searchsorted(levels_y,y)-1,0,len(rows)-2)
    ratio=np.clip((y-np.asarray(levels_y)[n])/np.diff(levels_y)[n],0.,1.)[:,None,None]
    xy=curves[n]*(1-ratio)+curves[n+1]*ratio
    return cv2.remap(photo(k) if base is None else base,xy.transpose(0,2,1).astype('f4'),None,cv2.INTER_LANCZOS4,
                     borderMode=cv2.BORDER_REFLECT)


def returns():
    # F109 from the statue of Charles IV, F148 from the east side of
    # the square. Both curves are unrolled along the stone face.
    left=interpolate_plate('f109',[0.,.5,1.],[
        (9.02,[682,684,541,680,429,677]),
        (11.39,[672,638,541,636,431,632]),
        (13.805,[664,542,540,536,426,534]),
        (15.406,[660,467,540,467,426,466]),
        (18.04,[654,353,540,353,424,352]),
        (20.63,[653,255,539,264,420,257]),
        (22.45,[651,182,537,183,425,177]),
        (23.18,[650,136,537,147,422,132]),
        (24.10,[646,104,531,116,423,100]),
        (27.52,[637,23,525,23,423,24]),
    ],641,2024,(27.66,7.42))
    right=interpolate_plate('f148',[0.,.24,.5,.76,1.],[
        (11.25,[107,1840,315,1884,498,1906,679,1896,922,1825]),
        (13.805,[121,1495,312,1559,501,1588,682,1563,911,1526]),
        (15.406,[118,1323,312,1367,499,1393,682,1389,907,1350]),
        (18.04,[121,1004,314,1065,496,1097,684,1075,885,1025]),
        (20.64,[125,676,319,780,493,812,666,804,858,730]),
        (21.55,[123,578,317,664,492,708,657,695,844,623]),
        (22.45,[122,521,315,589,490,636,656,617,848,531]),
        (23.20,[131,415,313,511,486,551,656,527,836,443]),
        (24.15,[132,352,309,422,482,476,653,447,842,392]),
        (27.50,[142,196,308,260,483,320,634,272,819,221]),
    ],641,2024,(27.66,7.42))
    # The pillar of St Wenceslas masks a strip of this lower wall.
    # Preserve the blind niche, returning the other half of the recessed
    # stone panel to its own centreline.
    wall=photo('f95').copy()
    # The shadowed centre of the blind frame is visible to the left of
    # the separate column. Reflect its own half around that axis.
    wire=np.zeros(wall.shape[:2],'u1')
    cv2.polylines(wire,[np.int32([(0,111),(203,336),(231,359),(407,401)])],False,255,8)
    cv2.polylines(wire,[np.int32([(200,0),(204,291),(208,333),(219,369)])],False,255,7)
    cv2.polylines(wire,[np.int32([(201,341),(228,343),(407,330),(647,314),(818,308)])],False,255,10)
    cv2.polylines(wire,[np.int32([(389,368),(415,344)])],False,255,8)
    cv2.ellipse(wire,(213,340),(27,11),0,0,360,255,-1)
    wall=cv2.inpaint(wall,wire,5,cv2.INPAINT_TELEA)
    wall[:,412:554]=wall[:,270:412][:,::-1]
    wall[901:1247,352:585]=cv2.resize(wall[901:1247,136:317],(233,346))
    bottom=interpolate_plate('f95',[0.,.5,1.],[
        (7.20,[132,1158,414,1164,783,1150]),
        (8.34,[131,986,414,982,780,926]),
        (11.32,[132,431,414,487,779,464]),
        (13.89,[122,119,414,202,779,175]),
        (15.46,[125,0,414,12,775,0]),
    ],641,2024,(27.66,7.42),wall)
    left=levels(left,.851,[2,5,7])
    right=levels(right,.865,[7,4,3])
    bottom=levels(bottom,[.693,.756,.846],5.)
    # The western face has an advertising board. Its uprights do not
    # extend through the lower stone course of the architecture.
    top=np.linspace(27.66,7.42,2024)[:,None,None]
    mask=np.clip((14.59-top)/.81,0.,1.)
    left=levels(left*(1.-mask)+bottom*mask)
    mask=np.clip((15.188-top)/.331,0.,1.)
    right=levels(right*(1.-mask)+bottom*mask)
    # Match the foreshortened attic and projecting cornices to the
    # western elevation. This protects the upper return from sky pixels.
    fade=np.clip((top-21.1)/1.6,0.,1.)
    right=levels(right*(1-fade)+left*fade)
    return np.hstack([left,right])


def side():
    # The two side openings and the blank panel between them are
    # measured in F16. Perspective compresses the far end along the lane.
    east=interpolate_plate('f16',[0.,.098,.199,.327,.56,.685,.824,.94,1.],[
        (7.00,[2507,2772,2567,2773,2641,2770,2720,2771,2850,2771,2890,2767,2944,2763,2982,2760,2994,2759]),
        (8.53,[2506,2717,2567,2712,2641,2710,2720,2706,2850,2703,2891,2701,2945,2699,2984,2696,2995,2694]),
        (11.37,[2507,2430,2567,2439,2640,2451,2719,2462,2851,2477,2890,2484,2946,2492,2985,2497,2996,2499]),
        (13.79,[2506,2220,2567,2255,2639,2275,2719,2303,2850,2343,2890,2350,2947,2361,2986,2376,2996,2382]),
        (15.37,[2504,2071,2566,2094,2638,2121,2719,2156,2850,2204,2891,2220,2948,2243,2986,2260,2997,2267]),
        (18.03,[2501,1838,2564,1884,2638,1920,2719,1965,2850,2026,2891,2045,2947,2074,2985,2094,2996,2102]),
        (20.64,[2497,1543,2563,1590,2637,1637,2718,1698,2849,1788,2891,1816,2947,1857,2986,1885,2996,1891]),
        (23.13,[2493,1253,2562,1322,2635,1398,2717,1475,2848,1573,2890,1614,2947,1663,2985,1696,2996,1704]),
        (26.31,[2487,995,2559,1080,2633,1157,2715,1238,2846,1371,2888,1432,2945,1495,2983,1530,2994,1540]),
    ],1396,1320,(26.34,7.0))
    # Reduce contrast of cast shadows while keeping the window grilles.
    result=np.sqrt(east.astype('f4')/255.)*195.
    return levels(result,[.844,.93,.99],[3,3,4])


def parts():
    items={}
    def add(name,k,w,h,points,gain=1.,offset=0.):
        items[name]=levels(quad(k,points,w,h),gain,offset)
    # The copper strip is reprojected along its meridians. The lower
    # courses come from F107. F91 records the part hidden by foreshortening.
    main=warp('f107',[(0,1735,700,2008,672),(.12,1654,747,2054,694),
                  (.29,1612,813,2073,747),(.54,1587,932,2102,876),
                  (.75,1580,1073,2126,1014),(1.,1573,1299,2148,1244)],504,694)
    top=warp('f91',[(0,797,603,839,604),(.25,786,617,847,617),
                   (.66,773,646,860,646),(1.,767,677,868,677)],504,232)
    # F107 was taken in hard sunlight. Equalise the verdigris against
    # F91, the elevated daylight exposure from the Old Town Bridge Tower.
    main=levels(main,[.963,.895,.694],[4,1,1])
    top=levels(top,[1.13,1.11,1.08],[8,6,13])
    t=np.linspace(0,1.,88)[:,None,None]
    copper=np.vstack([top[:-88],levels(top[-88:]*(1.-t)+main[:88]*t),main[88:]])
    items['copper']=copper
    clean=copper.copy()
    # A single drain track marks the photographed bay facing the river.
    # Use the neighbouring copper course for the other seven fields.
    clean[:,183:270]=clean[:,108:195]
    clean[:,257:294]=clean[:,297:334]
    items['plainCopper']=clean
    add('rib','f107',136,632,[(1711,750),(1784,737),(1788,1261),(1712,1274)],
        [.864,.796,.692],[5,2,5])
    add('drumWindow','f107',340,426,[(1662,1653),(2011,1631),(2022,2024),(1678,2056)],.80)
    add('pink','f107',126,256,[(2252,1528),(2337,1524),(2367,1690),(2277,1694)],1.05)
    add('capital','f107',178,92,[(2245,1428),(2368,1434),(2363,1504),(2247,1497)],.994)
    add('west','f91',156,268,[(620,1120),(676,1133),(676,1230),(620,1217)],.903)
    add('westArch','f91',152,196,[(554,1110),(598,1116),(598,1221),(554,1208)],1.135)
    add('westWindow','f91',95,112,[(701,1196),(735,1209),(735,1241),(701,1236)],1.104)
    add('westStone','f93',146,654,[(722,1484),(765,1489),(760,1990),(719,1991)],.902)
    add('westWing','f93',139,194,[(565,1123),(613,1099),(614,1234),(564,1260)],1.071)
    add('door','f161',346,568,[(841,1815),(1006,1815),(1007,2130),(841,2130)],1.051)
    add('piers','f161',229,391,[(368,2023),(470,2023),(465,2211),(369,2211)],1.191)
    add('escutcheon','f158',116,133,[(974,1395),(1026,1390),(1013,1437),(986,1440)],1.07)
    add('niche','f161',128,264,[(874,1419),(885,1418),(885,1554),(874,1557)],.867)
    add('label','f161',152,75,[(1053,1994),(1126,1993),(1126,2022),(1053,2022)],1.161)
    add('skylight','f43',166,85,[(592,706),(631,706),(646,724),(598,719)],.944)
    add('lanternWindow','f107',116,224,[(1803,431),(1898,426),(1899,654),(1808,664)],.85)
    add('leaf','f107',80,74,[(1922,386),(1988,393),(1976,437),(1935,433)],1.027)
    add('roofSkin','f43',244,142,[(239,584),(278,594),(209,644),(149,635)],.892)
    add('ball','f107',60,62,[(1816,112),(1863,112),(1862,159),(1816,158)],1.018)
    # Floral column on the eastern concave return.
    add('shaft','f95',202,734,[(443,394),(499,395),(507,910),(436,913)],1.12)
    add('foliage','f148',166,155,[(474,1645),(562,1642),(547,1743),(486,1745)],1.282)
    add('angelBase','s1',128,58,[(677,562),(745,556),(748,572),(676,578)],1.217)
    luma=cv2.cvtColor(items['angelBase'],cv2.COLOR_BGR2GRAY)
    items['angelBase']=levels(luma[...,None],[.981,1.025,1.054])

    add('socle','f95',126,207,[(460,989),(522,978),(522,1160),(464,1179)],1.072)
    return items


def shoulders():
    # Orthogonal IPR 2023 coverage of the low copper slopes. The source
    # contains strong directional cast shadows. Correct the low frequency
    # envelope, leaving the genuine seam tracks in place.
    from francis_ipr import ORIGIN,STEP,plan
    im=cv2.imread(str(ROOT/'roof.png'))
    if im is None:raise FileNotFoundError('Run francis_ipr.py first')
    u,d=np.meshgrid(np.linspace(-14.,14.,896),np.linspace(-36.,-.5,1136))
    xy=(plan(u,d)-ORIGIN)/STEP-.5
    image=cv2.remap(im,xy.astype('f4'),None,cv2.INTER_LANCZOS4)
    value=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY).astype('f4')
    low=cv2.GaussianBlur(value,(0,0),25.)
    normalized=(value+12.)/(low+12.)
    luma=np.clip(133.+np.clip(normalized-1.,-.41,.45)*157.+.129*(low-130.),51.,212.)
    return levels(.197*image+.803*luma[...,None]*[.918,1.071,.938])


def pack(items):
    # Extrude image borders for the anisotropic mip chain.
    atlas=np.zeros((6144,2048,3),'u1')
    x=y=height=0
    cuts={}
    for name,im in sorted(items.items(),key=lambda p:-len(p[1])):
        h,w=im.shape[:2]
        border=10
        p,q=w+border*2,h+border*2
        if x+p>atlas.shape[1]:
            x,y,height=0,y+height,0
        if y+q>atlas.shape[0] or p>atlas.shape[1]:raise ValueError('Atlas overflow')
        atlas[y:y+q,x:x+p]=cv2.copyMakeBorder(im,border,border,border,border,cv2.BORDER_REPLICATE)
        cuts[name]=[x+border,y+border,w,h]
        x+=p
        height=max(height,q)
    used=((y+height+3)//4)*4
    write('details',atlas[:used],92)
    return [2048,used],cuts


def book(record):
    if record:
        for k,use in USES.items():
            candidates=[json.loads(p.read_text()) for p in (ROOT/'meta').glob(k+'-*.json')]
            best=max(candidates,key=lambda v:v['size'][0])
            best['url']=best['url'].split('?')[0]
            FILES[k]=best
        BOOK.write_text(json.dumps(FILES,ensure_ascii=False,indent=2)+'\n')
    else:
        FILES.update(json.loads(BOOK.read_text()))


def notice():
    body="""Kostel sv. Františka z Assisi · Křižovnické náměstí · IPR 80666

Original survey data and 2023 integrated mesh
data base © IPR Praha · CC BY 4.0
https://geoportalpraha.cz/en/data-and-services/open-data
https://creativecommons.org/licenses/by/4.0/

Architecture
Petr Sýkora (2014), Barokní kupole a křižovnický kostel sv. Františka
z Assisi v Praze. Charles University. Description pp. 16–17, plan fig. 1
after Neumann (1977), historical longitudinal section fig. 22.
https://dspace.cuni.cz/handle/20.500.11956/66284
https://prague.eu/cs/objevujte/kostel-sv-frantiska-serafinskeho-z-assisi/
https://www.ptejteseknihovny.cz/dotazy/mathey_kupole-kostela-sv-frantiska-z-assisi-v-praze

Photographs
Derivatives include perspective correction, cropping, colour balancing,
photographic relief, masks and completion from other views of this church.
All newly adapted image plates and sculptural geometry are distributed under
CC BY-SA 4.0. Original photographs retain their listed licences.
https://creativecommons.org/licenses/by-sa/4.0/
"""
    for k,use in USES.items():
        r=FILES[k]
        if r['license']=='CC0':
            url='https://creativecommons.org/publicdomain/zero/1.0/'
        else:
            _,code,*v=r['license'].split()
            url='https://creativecommons.org/licenses/'+code.lower()+'/'+'/'.join(v)+'/'
        body+=f"\n{k.upper()} · {r['author']} · {r['license']} · {use}\n{r['source']}\n{url}\n"
    interior=OUT/'inside/CREDITS.txt'
    if interior.exists():body+=interior.read_text()
    (OUT/'CREDITS.txt').write_text(body)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--record',action='store_true')
    args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    book(args.record)
    landing()
    plate=elevation()
    panels=returns()
    east=side()
    write('hip',shoulders(),94)
    write('front',plate,94)
    write('curves',panels,93)
    write('street',east,91)
    dims,cuts=pack(parts())
    from francis_figures import build
    build(OUT,photo,write)
    source='// Generated by scripts/europe/prague/francis_art.py\n'
    for key in IMAGES:
        source+=f"import {key} from './{key}.webp'\n"
    source+='export const images={'+','.join(IMAGES)+'}\n'
    source+='export const atlas='+json.dumps(dims)+'\n'
    source+='export const cuts='+json.dumps(cuts,indent=2)+'\n'
    (OUT/'images.js').write_text(source)
    notice()


if __name__=='__main__':
    main()
