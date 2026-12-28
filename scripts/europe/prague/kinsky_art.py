"""Rebuild the Kinský Palace plates beside the existing Prague IPR cache.

Run kinsky_ipr.py first. Scratch inputs live below kin/, never in the
checked-in model. Dependencies in addition to the Prague image tools are
scipy, scikit-image and fast-simplification 0.2.0.
"""
import argparse
from functools import lru_cache
import json
from pathlib import Path

import cv2
import numpy as np

from kinsky_match import BAYS, ROOT, SPAN, W, FIRST, LAST, B, controls, solve, project, xyz

HERE=Path(__file__).resolve().parent
DEST=HERE.parents[2]/'web/europe/prague/kinsky'
BOOK=HERE/'kinsky_media.json'
SOURCES={3:1280,22:3840,28:3840,36:3840,86:1920,120:3840,158:1920}
USES={3:'west, ornament, relief.bin (Madonna)',22:'figures, figures.bin',28:'west, ornament, foot, stone, figures.bin, relief.bin',36:'west, ornament（南端烟道灰泥、压顶及天窗，tiles 主坡瓦片和 court 后院两坡瓦格校准与反投影，天线旁烟囱及可见窗扇）, NÁRODNÍ GALERIE 字形, figures.bin',
      86:'south、与石钟之家的并列对照（仅统一纵向比例）',120:'west, ornament, tiles, stone, figures, relief.bin',158:'夜间对照'}
FILES={}


@lru_cache(None)
def photo(k):
    r=FILES[str(k)]
    im=cv2.imread(r['file'])
    if im is None or list(im.shape[1::-1])!=r['size']:
        raise RuntimeError(f'Expected {r["size"]} for {r["file"]}')
    return im


def notice():
    body="""布拉格老城广场 · Palác Kinských / Kinský Palace
Staroměstské náměstí 606/11–12 · IPR Praha 78900

测绘与历史
· 建筑外壳、地形、屋顶和 2023 三维实景，data base © IPR Praha，CC BY 4.0。north 图版由北面实景重新取样，现场投影校正，局部补足遮挡。
· 西面及南北山墙进深、反曲檐、两排屋窗和四处烟囱重核。前排屋窗及烟道口参考 K36，背面屋窗只见于俯拍，其窗内明暗与板缝为近似。K28、K36、K86 标定和原像素读数见 scripts/europe/prague/kinsky_roof.py。
· 东后翼采用同一 78900 测绘四个原坡面、十组烟道和两面各四个阁窗。五个白色碟面以 K36 影像定位，支架和俯仰角为估算。后坡窗格、排气栅细节和被遮挡处依据 K36 可见部分近似。参见 scripts/europe/prague/kinsky_court.py。
https://geoportalpraha.cz/en/data-and-services/open-data
https://creativecommons.org/licenses/by/4.0/
· Národní galerie Praha，宫殿历史及开放情况。Palac_Kinskych_NG_Slavik_007 晚景只用于检验明暗关系，未取用像素。
https://www.ngprague.cz/en/about/buildings/kinsky-palace
· 摄影史料及战后雕塑修复
https://sudekproject.cz/palac-kinskych
· Česká televize，Z metropole《Výstava v Paláci Kinských》，2011-02-12，在分段播放的 4 至 16 秒核对北门、底层窗与栏杆。未取用电视画面。
https://www.ceskatelevize.cz/porady/10116288835-z-metropole/211411058230006/cast/147102/

摄影原作与衍生物
部分实拍经裁切、逆投影、曝光和透视校正，立面以同址其他角度补足遮挡，柱材、瓦片等部分以同栋实拍重用。轮廓据三角度照片估出，雕塑背面、深度、细部及灯光均非扫描实测。图版与雕塑几何的合成衍生物按 CC BY-SA 4.0 提供。原始照片各沿用原许可，代码不在此范围内。
https://creativecommons.org/licenses/by-sa/4.0/
"""
    for key,r in FILES.items():
        _,code,*version=r['license'].split()
        url='https://creativecommons.org/licenses/'+code.lower()+'/'+'/'.join(version)+'/'
        body+=f"\nK{key} · {r['author']} · {r['license']} · {USES[int(key)]}\n{r['source']}\n{url}\n"
    (DEST/'CREDITS.txt').write_text(body)


def convert(im,gain=1,offset=0):
    return np.clip(np.asarray(im,dtype='f4')*gain+offset,0,255).astype('u1')


def write(key,im,preview=None,quality=90):
    if preview:
        cv2.imwrite(str(preview/(key+'.png')),im)
    cv2.imwrite(str(DEST/(key+'.webp')),im,[cv2.IMWRITE_WEBP_QUALITY,quality])


def quad(key,w,h,points,gain=1,offset=0):
    src=np.float32(points).reshape(4,2)
    dst=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    mat=cv2.getPerspectiveTransform(src,dst)
    return convert(cv2.warpPerspective(photo(key),mat,(w,h),flags=cv2.INTER_LANCZOS4),gain,offset)


def camera_rows(key):
    # Centrelines of the three tiers are hand-tied in kinsky_match. The
    # residual is applied by row to the plate only. It does not move the
    # building or adjust either camera for the viewer comparison.
    points,pixels,_=controls(key)
    q,_=solve(key)
    residual=pixels-project(q,key,points)
    delta=points[:,::2]-B
    u=W+np.where(delta@FIRST>=0,delta@LAST,delta@FIRST)
    rows={}
    for h in [8.04,10.33,13.75,16.59,19.39,21.68]:
        valid=np.isclose(points[:,1],h)
        if valid.any():
            rows[h]=u[valid],residual[valid]
    if key==36:
        # The gallery view sees the sill above the balustrade and a
        # second set of shutters on the ground floor.
        for h,uv in [
            (10.33,[(581,1822),(680,1850),(1116,1972),(1231,2001),(1346,2029),(1916,2164),(2057,2194)]),
            (8.04,[(588,1919),(684,1947),(1120,2078),(1234,2110),(1349,2138),(1918,2269),(2059,2306)]),
        ]:
            xx=np.asarray([BAYS[i] for i in [0,1,5,6,7,11,12]])
            rows[h]=xx,np.asarray(uv)-project(q,key,xyz(xx,h,0))
        rows[13.75]=rows[16.59]
    return q,rows


def projection(k,u,h):
    q,rows=camera_rows(k)
    d=(np.logical_or(np.logical_and(u>7.31,u<15.91),np.logical_and(u>24.71,u<33.3))*.13)
    heights=sorted(rows)
    correction=np.array([np.stack([np.interp(u,x,e) for e in v.T],-1)
                         for x,v in [rows[a] for a in heights]])
    y=np.clip(np.searchsorted(heights,h)-1,0,len(heights)-2)
    t=np.clip((h-np.asarray(heights)[y])/np.diff(heights)[y],0,1)[:,None,None]
    rectified=correction[y]*(1-t)+correction[y+1]*t
    for j in range(0,len(h),137):
        sub=slice(j,j+137)
        rectified[sub]+=project(q,k,xyz(u,h[sub,None],d))
    return cv2.remap(photo(k),rectified.astype('f4'),None,cv2.INTER_LANCZOS4)


def west(preview):
    w=3100
    h=1264
    u=np.linspace(0,SPAN,w)
    y=np.linspace(22.76,6.12,h)
    front=convert(projection(28,u,y),[1.02,1.07,1.09],3)
    clear=front.copy()
    high=convert(projection(36,u,y),[.932,.908,.906],0)
    def pos(a,b):
        return int(round(a*(w-1)/SPAN)),int(round((22.76-b)*(h-1)/16.64))
    def replace(a,b,c,d,src,fade=6):
        left,top=pos(a,d)
        right,bottom=pos(c,b)
        box=front[top:bottom,left:right]
        if not fade:
            box[:]=src
            return
        v,t=np.indices(box.shape[:2])
        f=np.minimum(np.minimum(v+1,len(box)-v),np.minimum(t+1,box.shape[1]-t))
        f=np.clip(f/fade,0,1)[...,None]
        box[:]=box*(1-f)+src*f
    def other(a,b,c,d,fade=6):
        x,y0=pos(a,d)
        xx,yy=pos(c,b)
        replace(a,b,c,d,high[y0:yy,x:xx],fade)
    def carry(a,b,c,d,x0,y0,x1,y1,fade=4):
        x,yt=pos(x0,y1)
        xx,yb=pos(x1,y0)
        left,top=pos(a,d)
        right,bottom=pos(c,b)
        patch=cv2.resize(front[yt:yb,x:xx],(right-left,bottom-top),interpolation=cv2.INTER_LINEAR)
        replace(a,b,c,d,patch,fade)
    # K28 has temporary cut-outs on the balcony. K36 has two narrow
    # exhibition flags further down the wall. Keep the unoccluded glass
    # of each original bay and the physical plaster between the openings.
    other(15.87,13.42,24.66,22.75,11)
    other(24.47,13.44,30.7,22.75,12)
    other(7.63,13.41,15.86,22.75,14)
    other(.01,13.41,5.05,22.71,12)
    other(34.12,13.4,40.78,22.70,12)
    other(5.0,18.87,7.74,22.72,12)
    other(30.51,19.,34.15,22.72,12)
    # Lower window sills are seen clearly from above, while the gallery
    # lamp standard obscures a sash in the right wing of that view.
    other(.02,6.14,7.14,12.02,10)
    other(16.20,6.14,24.47,11.42,9)
    other(36.21,6.14,40.78,12.09,9)
    # The two faces of the projecting panels are modelled separately.
    # Restore the unobstructed ironwork behind them from K28, carrying
    # just the last visible centimetres down past the exhibition cards.
    for x in (3.12,5.96,17.72,20.36,23.03):
        l,top=pos(x-.997,10.54)
        r,bottom=pos(x+.997,8.018)
        q=clear[top:bottom,l:r].copy()
        if x>10:
            stop=pos(x,8.47)[1]-top
            q[stop:]=cv2.resize(q[stop-27:stop],(q.shape[1],len(q)-stop))
        replace(x-.997,8.018,x+.997,10.54,convert(q,1.04,3),4)

    # At the far right a five-globe lamp standard obscures the first
    # grille in the elevated view. The return view records an NGP poster
    # in this opening (K86, different exhibition).
    def patch(a,b,c,d,k,uv,gain=1,offset=0,fade=6):
        left,top=pos(a,d)
        right,bottom=pos(c,b)
        replace(a,b,c,d,quad(k,right-left,bottom-top,uv,gain,offset),fade)
    patch(33.86,6.58,36.22,11.86,86,[741,1044,798,1045,792,1210,737,1208],.835,4)
    # Wall plaster behind the actual overhanging balcony. Carry just the
    # lower part of each french window behind its own open stone rail.
    carry(6.62,11.52,33.73,13.61,18.68,14.36,19.13,15.36)
    for x in [11.70,20.36,29.02]:
        carry(x-.94,12.11,x+.94,13.74,x-.94,13.83,x+.94,14.91,3)
    for a,c in [(6.73,7.92),(32.77,34.06)]:
        carry(a,13.27,c,18.94,a,18.94,c,19.02,7)
    # Bases of both projecting orders. The portals, archivolts,
    # pilasters and free-standing shafts are modelled separately.
    for x in [11.70,29.02]:
        carry(x-4.33,6.13,x+4.33,11.57,19.05,6.32,19.30,11.49)
    # The narrow paper notices beside the doors, not the quite
    # different suspended exhibition flags above them.
    patch(7.56,7.52,8.04,10.81,28,[791,1897,828,1897,798,2137,770,2137],1.02)
    patch(14.97,7.52,15.69,10.81,28,[1432,1906,1499,1906,1485,2185,1420,2185],1.02)
    patch(25.02,7.59,25.76,10.82,28,[2345,1914,2415,1914,2418,2196,2349,2196],1.02)
    patch(32.50,7.59,33.03,10.82,28,[3032,1915,3076,1915,3090,2198,3048,2198],1.02)
    carry(15.92,6.13,16.056,9.16,15.77,6.13,15.91,9.16,2)
    carry(33.27,6.14,33.87,9.44,36.25,6.14,36.45,9.44,2)
    # The three covered wall areas must not leave a second coat of
    # arms behind the relief or duplicate its gilding when seen obliquely.
    for center,lo,hi,width in [(11.70,16.72,18.87,1.083),(20.36,16.68,19.13,1.19),(29.02,16.74,19.05,1.125)]:
        x,yt=pos(center-width,hi)
        xx,yb=pos(center+width,lo)
        patch=front[yt:yb,x:xx]
        surface=np.asarray([178,201,214])
        t=np.linspace(-1,1,len(patch))[:,None]
        lateral=np.linspace(-1,1,patch.shape[1])[None,:]
        weight=np.clip((1-t*t-lateral*lateral)*3.,0,1)[...,None]*.923
        patch[:]=patch*(1-weight)+surface*weight
    # Close only the thin sky/adjacent-house pixels at the north arris.
    carry(0,6.13,.99,22.74,1.05,6.13,1.55,22.74)
    carry(40.19,6.13,40.78,22.74,39.81,6.13,40.19,22.74)
    front[:,0]=front[:,1]
    front[:,-1]=front[:,-2]
    # Follow the rising pavement. The IPR ground, not a printed strip
    # of the roadway, must touch the base of the model.
    for i,x in enumerate(u):
        h0=6.85+.012*x
        n=pos(0,h0)[1]
        front[n:,i]=np.mean(front[n-5:n,i],axis=0)*.81
    return front


def paint_relief(front,preview):
    write('west',front,preview,91)
    # A shallow pigment-derived displacement for the individual rocaille
    # surrounds. It is never used in glazing, doors, or the plain wall.
    coat=cv2.resize(front,(613,251),interpolation=cv2.INTER_AREA).astype('f4')
    paint=np.clip((coat[...,2]-coat[...,1]-18)/54,0,1)
    return (cv2.GaussianBlur(paint,(3,3),.56)*255).astype('u1')


def sides(preview):
    north=cv2.imread(str(ROOT/'north.png'))[281:697]
    north=convert(north,[1.02,1.14,1.27],4)
    north[-38:]=north[-42:-38].mean(0)
    north[-33:]=np.median(north[-59:-46,286:327],axis=(0,1))*.68
    write('north',north,preview,93)
    south=quad(86,505,611,[943,630,1196,733,1201,1227,941,1248],[.99,.955,.933],6)
    # Extend only the window bars obscured by passers-by. Draw the sill
    # and bottom course at their own surveyed level later in the model.
    # Anchor the four window centres to the orthogonal IPR strip.
    xx=np.interp(np.linspace(0,13.81,505),[0,1.32,3.47,4.66,7.28,10.4,13.08,13.81],
                 [0,.44,1.67,2.65,5.82,9.02,12.04,12.87])
    south=cv2.remap(south,np.stack(np.meshgrid(xx*(504/13.81),np.arange(611)),-1).astype('f4'),None,cv2.INTER_LINEAR)
    south[518:548]=cv2.resize(south[497:514],(505,30))
    south[548:552]=np.median(south[483:489,306:314],axis=(0,1))*.72
    south[552:]=np.median(south[475:508,59:79],axis=(0,1))*.82
    write('south',south,preview,93)


def relief(a,mode):
    # A weak depth cue for mouldings on the *visible* face only. Use
    # pigment and ridges in the photograph, with no displacement on the
    # edge of the recess. Magnitudes are estimates in centimetres.
    rgb=a[...,::-1].astype('f4')/255.
    value=rgb.mean(2)
    clay=np.clip((rgb[...,0]-rgb[...,1]-.04)*4.,0,1)
    lighting=value-cv2.GaussianBlur(value,(0,0),min(a.shape[:2])*.026)
    coeff=clay*.39+np.clip(lighting*1.43,-.12,.4)+.27
    if mode=='tympanum':
        v,u=np.indices(value.shape)/np.array(value.shape)[:,None,None]
        coeff*=np.clip((v-abs(u*2-1))*6.,.0,1.)
        width,height=96,36
    else:
        width,height=39,44
    return (np.clip(cv2.resize(coeff,(width+1,height+1),interpolation=cv2.INTER_AREA),0,1)*255).astype('u1')


def stone(preview):
    # Colour variation from the two sandstone orders, without borrowing
    # grain from a different monument. The mirror joins are on hidden
    # seams or sub-centimetre variation. The darker foot is a separate
    # photograph of the actual lower course near the northern corner.
    a=quad(120,126,227,[675,1145,711,1145,711,1210,675,1210])
    b=quad(28,126,227,[1356,1973,1388,1973,1381,2214,1343,2214])
    def local(q):
        val=cv2.cvtColor(q,cv2.COLOR_BGR2GRAY).astype('f4')
        return (val-np.mean(val))/np.std(val)
    relief=190+local(a)*18+local(b)*22
    change=np.clip(relief,86,255).astype('u1')
    change=np.vstack([change,change[::-1]])
    change=np.hstack([change,change[:,::-1]])
    write('stone',change,preview,92)
    block=quad(28,365,62,[238,2224,598,2234,590,2285,234,2280],[1.27,1.23,1.23])
    write('foot',np.hstack([block,block[:,::-1]]),preview,94)


def ornaments(preview,front):
    items={}
    reliefs={}
    def add(key,k,w,h,points,gain=1,offset=0,mode=None):
        items[key]=quad(k,w,h,points,gain,offset)
        if mode: reliefs[key]=relief(items[key],mode)
    add('westGable',28,894,326,[819,627,1612,623,1631,900,780,916],1.07,3,'tympanum')
    add('eastGable',120,1120,382,[1003,1001,2437,1024,2423,1447,1005,1422],[.89,.818,.831],1,'tympanum')
    add('northOval',28,294,301,[554,583,856,578,809,837,519,846],1.05,3)
    add('southOval',120,438,468,[2401,876,2847,882,2852,1352,2416,1348],[1.10,.946,.872])
    add('returnOval',36,151,205,[2332,1138,2393,1093,2404,1273,2322,1315],.933)
    add('madonna',3,626,558,[280,120,1027,120,1027,774,280,774],.982,2,'medallion')
    add('arms',120,367,376,[331,1945,698,1947,698,2328,331,2326],1.03,3,'medallion')
    a=items['arms']
    t=np.clip((np.arange(len(a))-50.)/100,0,1)[:,None,None]
    items['arms']=convert(a,t*.17+.83)
    add('saint',120,380,368,[1526,1968,1906,1970,1906,2327,1526,2325],[.879,.817,.83],0,'medallion')
    # Photometric join the three close-ups into the aligned wall plate.
    # The ornament then extrudes *that same crop* at full resolution.
    # This avoids exposing a cut-paper edge and the older survey crest at
    # grazing viewpoints. The blend ends outside each relief.
    for key,center,lo,hi,width in [
        ('madonna',11.70,16.74,18.72,2.22),('arms',20.36,16.686,19.065,2.47),('saint',29.02,16.72,18.97,2.39)]:
        source=items[key]
        x0,x1=[int(round(u*(front.shape[1]-1)/SPAN)) for u in (center-width/2,center+width/2)]
        top,bottom=[int(round((22.76-y)*(len(front)-1)/16.64)) for y in (hi,lo)]
        wall=front[top:bottom,x0:x1]
        h,w=source.shape[:2]
        base=cv2.resize(wall,(w,h),interpolation=cv2.INTER_CUBIC)
        yy,xx=np.indices((h,w))
        weight=np.minimum(np.minimum(xx,w-1-xx)/w,np.minimum(yy,h-1-yy)/h)
        t=np.clip((weight-.009)/.079,0,1)[...,None]
        t=t*t*(3.-2.*t)
        adjusted=convert(source,[.93,.985,1.026] if key=='madonna' else [1.,1.,1.])
        items[key]=blended=(adjusted*t+base*(1-t)).astype('u1')
        wall[:]=cv2.resize(blended,(x1-x0,bottom-top),interpolation=cv2.INTER_AREA)
        reliefs[key]=relief(blended,'medallion')
    add('panelOuter',36,53,234,[1078,1976,1092,1970,1099,2059,1084,2065],1.06)
    add('panelInner',36,53,234,[1129,1989,1144,1980,1148,2075,1134,2083],1.02)
    add('panelLabel',36,53,234,[580,1831,598,1827,603,1916,585,1921],.962)
    add('gateNorth',28,245,420,[1033,1875,1248,1873,1235,2295,1005,2297],1.27)
    add('gateSouth',28,245,420,[2591,1879,2829,1882,2837,2291,2596,2289],1.13)
    # There are people across the lower corner of the second entrance.
    # Keep the photographed transom. Let the actual dark passage behind
    # it continue below the temporary exhibition lettering.
    t=np.clip((np.arange(420)-242.)/17.,0,1)[:,None,None]
    items['gateSouth']=(items['gateSouth']*(1-t)+t*np.mean(items['gateSouth'][218:236,77:196],axis=(0,1))).astype('u1')
    add('number',28,189,37,[1036,1817,1238,1817,1238,1853,1036,1853],1.13)
    add('column',28,73,368,[937,1905,973,1905,954,2215,918,2215],1.39,6)
    add('shaft',28,80,396,[1352,1901,1393,1901,1386,2224,1345,2224],1.41,3)
    add('scroll',28,103,65,[907,1847,1000,1847,993,1902,906,1903],1.48,5)
    add('travertine',120,117,135,[654,1119,744,1120,744,1235,654,1234],1.08,3)
    add('attic',120,284,104,[756,1127,1002,1129,1002,1237,756,1237],1.05,2)
    add('vent',120,110,86,[403,624,517,624,516,733,400,733],1.16,3)
    add('ventSide',36,54,55,[1346,853,1390,855,1391,908,1347,906],1.12,4)
    # A flake on the sunlit side of the south stack in K36 and K22.
    # Use it once, at this flue. The unblemished west exposure supplies
    # the common plaster texture where the other stacks obscure each other.
    add('limewash',36,61,120,[2123,707,2165,712,2165,804,2123,797],.987)
    add('southernStack',36,77,135,[2169,712,2219,700,2219,838,2169,840],.992)
    add('clayStack',36,84,37,[2169,687,2224,668,2220,697,2169,708],.95)
    add('rearPane',36,24,16,[2419,706,2432,707,2432,718,2419,717],1.036)
    add('rearClean',36,56,37,[2239,454,2273,455,2276,484,2235,482],1.018)
    add('rearPlaster',36,65,38,[2489,467,2549,470,2553,500,2484,497],.989)
    add('rearStain',36,62,40,[2636,475,2689,478,2693,511,2629,507],.978)
    add('rearLouvers',36,64,21,[2495,506,2536,508,2536,520,2495,518],1.018)
    # The second courtyard has smaller, flatter tiles. K36 sees a
    # clear strip 36 tiles across and ten courses down, cf. kinsky_court.
    def sample(s,t):
        den=1-.0004821715*s-.00106155979*t
        x=2200.+(6.24119250*s-4.75422467*t)/den
        y=579.+(.38999352*s+8.48591919*t)/den
        return cv2.remap(photo(36),x.astype('f4'),y.astype('f4'),cv2.INTER_LANCZOS4).astype('f4')
    s,t=np.meshgrid((np.arange(360)+.5)/10.,(np.arange(140)+.5)/14.)
    def band(r):
        p=sample(s-14.,r-5.5)
        return p+(sample(s+22.,r-5.5)-p)*np.clip((.68-s)/.68,0,1)[...,None]
    clay=band(t)
    clay+=(band(t+10.)-clay)*np.clip((.44-t)/.44,0,1)[...,None]
    write('court',convert(1.14*clay-.14*cv2.GaussianBlur(clay,(0,0),1.2)),preview,96)
    # K120 tile lattice, measured autocorrelation vectors (26, .4) and
    # (6, 18.5) source pixels. This patch covers 18 courses across by
    # 12 rows down the pitch. Repeat it only on this building.
    tile=quad(120,468,286,[609.85,479.30,1071.40,488.44,1151.01,710.32,672.84,704.52],[.92,.935,.936])
    # The same field seen from the tower. Adjacent-cell correlation
    # over the clear strip northeast of the first vent in K36 gives
    # (8.0834, .9934) and (-10.0117, 13.9575) with the two perspective
    # terms below. Both shots resolve 18 columns by 12 courses. Carry
    # the slight unevenness of the real courses through the join.
    def roof_sample(u,v):
        den=1-.00140235658*u+.00050145597*v
        x=1227.+(8.08341105*u-10.01173138*v)/den
        y=643.+(.99335371*u+13.95754914*v)/den
        return cv2.remap(photo(36),x.astype('f4'),y.astype('f4'),cv2.INTER_LANCZOS4).astype('f4')
    u,v=np.meshgrid((np.arange(468)+.5)/26.,(np.arange(286)+.5)*12./286.)
    def row(v):
        p=roof_sample(u,v)
        f=np.clip((.44-u)/.44,0,1)[...,None]
        return p+(roof_sample(u+18.,v)-p)*f
    field=row(v)
    field+=(row(v+12.)-field)*np.clip((.39-v)/.39,0,1)[...,None]
    close=np.roll(tile.astype('f4'),(8,-1),(0,1))
    # K120 supplies the finer ceramic texture below one K36 pixel.
    grain=close-cv2.GaussianBlur(close,(0,0),1.08)
    tile=convert(1.18*field-.18*cv2.GaussianBlur(field,(0,0),2.2)+.433*grain)
    write('tiles',tile,preview,95)
    width=2048
    padding=12
    x=y=padding
    row=0
    cuts={}
    for key,q in sorted(items.items(),key=lambda item:-len(item[1])):
        h,w=q.shape[:2]
        if x+w+padding>width:
            x=padding
            y+=row+2*padding
            row=0
        cuts[key]=[x,y,w,h]
        row=max(row,h)
        x+=w+2*padding
    height=y+row+padding
    atlas=np.zeros((height,width,3),dtype='u1')
    for name,(x,y,w,h) in cuts.items():
        atlas[y-padding:y+h+padding,x-padding:x+w+padding]=cv2.copyMakeBorder(items[name],padding,padding,padding,padding,cv2.BORDER_REPLICATE)
    write('ornament',atlas,preview,94)
    reliefs['west']=paint_relief(front,preview)
    data=b''
    info={}
    for key,q in reliefs.items():
        h,w=q.shape
        info[key]=[len(data),w-1,h-1]
        data+=q.tobytes()
    (DEST/'relief.bin').write_bytes(data)
    module="// Generated by scripts/europe/prague/kinsky_art.py. Pixel coordinates start at the upper left.\n"
    keys=['west','north','south','tiles','court','ornament','figures','stone','foot']
    for k in keys:
        module+=f"import {k} from './{k}.webp'\n"
    module+="export const images={"+','.join(keys)+"}\n"
    module+="export const atlas="+json.dumps([width,height])+"\n"
    module+="export const cuts="+json.dumps(cuts,indent=2)+"\n"
    module+="export const reliefs="+json.dumps(info)+"\n"
    (DEST/'images.js').write_text(module)


def main():
    from kinsky_figures import build as figures
    parser=argparse.ArgumentParser()
    parser.add_argument('--record',action='store_true')
    parser.add_argument('--preview',action='store_true')
    args=parser.parse_args()
    if args.record:
        for k,v in SOURCES.items():
            record=json.loads((ROOT/'meta'/f'k{k}-{v}.json').read_text())
            record['url']=record['url'].split('?')[0]
            FILES[str(k)]=record
        BOOK.write_text(json.dumps(FILES,ensure_ascii=False,indent=2)+'\n')
    else:
        FILES.update(json.loads(BOOK.read_text()))
    DEST.mkdir(exist_ok=True,parents=True)
    preview=None
    if args.preview:
        preview=ROOT/'test'/'plates'
        preview.mkdir(exist_ok=True,parents=True)
    front=west(preview)
    sides(preview)
    stone(preview)
    ornaments(preview,front)
    figures(photo,DEST,preview)
    notice()


if __name__=='__main__':
    main()
