"""Palace walls in the three calibrated castle photographs.

Wall elevations are back-projected into a metric rectangle. The closest
grilled windows on C0 and the presidential portico on C13 are on different
sides of the same municipal object. C13 has had its verticals corrected.
"""
import numpy as np
import cv2
from vitus_west_art import photo
from vitus_castle_match import BASE,MEDIA,axis,project,c0,c13,nearwall,palace,wing


def plane(pic,q,size,f,limits,shape):
    l,h,r,t=limits
    w,b=shape
    source=np.float32(project(q,size,[f(l,t),f(r,t),f(r,h),f(l,h)])*(pic.shape[1]/size[0]))
    uv=np.float32([[0,0],[w,0],[w,b],[0,b]])
    transform=cv2.getPerspectiveTransform(uv,source)
    return cv2.warpPerspective(pic,transform,(w,b),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP)


def corner():
    source=photo(MEDIA,'c0')
    patch=plane(source,c0()[0],(1920,1440),nearwall,[0,71.91,6.374,79.115],(1024,1152))
    # Where the wall passes outside the upper and lower frame, sample
    # unobstructed plaster and the sill of the adjacent opening on C0.
    clear=cv2.resize(patch[220:571,318:598],(1024,432),interpolation=cv2.INTER_CUBIC)
    clear[:70]=cv2.resize(patch[:70,867:1019],(1024,70))
    yy,xx=np.mgrid[:432,:1024]
    w=np.clip((289.-yy-.321*xx)/13+.53,0,1)[...,None]
    patch[:432]=np.uint8(patch[:432]*(1-w)+clear*w)
    patch[1066:1117,77:282]=cv2.resize(patch[1066:1117,603:811],(205,51))
    patch[1094:,282:590]=cv2.resize(patch[1031:1082,296:590],(308,58))
    patch[1070:1117,:78]=cv2.resize(patch[959:972,311:398],(78,47))
    patch[1079:1103,281:431]=cv2.resize(patch[1047:1071,281:432],(150,24))
    patch[1117:,74:832]=cv2.resize(patch[1084:1115,467:530],(758,35))
    patch[1122:,824:]=cv2.resize(patch[1120:1130,824:],(200,30))
    # C0 crops the left jamb. Reflect only the short occluded edge around
    # the centre-line of its own opening.
    for j in range(216,1152):
        left=round(74+j*.042)
        if 602<=j<906:
            patch[j,:left]=patch[j,330-left:330][::-1]
        elif j>=965:
            patch[j,:left]=patch[j,325-left:325][::-1]
        else:
            patch[j,:left]=patch[j,323:323+left][::-1]
    # The narrow camera arm at 1.17 m is unique on this wall.
    patch[365:486,:134]=np.fliplr(patch[365:486,299:433])
    return patch


def western():
    source=photo(MEDIA,'c13')
    q=c13()[0]
    size=(1920,1228)
    def front(x,y):return palace(x,y,-.744)
    def side(x,y):return wing(x,y,-.877+.0102*x)
    def corner(x,y):return axis([-744.4,-433.3],[-740.45,-428.7])(x,y,-.32)
    def returnside(x,y):return axis([-737.95,-438.8],[-744.4,-433.3])(x,y,-.11)
    return [plane(source,q,size,front,[.309,72.17,26.367,89.96],(1016,694)),
            plane(source,q,size,side,[-.065,72.19,49.125,89.96],(1968,711)),
            plane(source,q,size,corner,[0,72.17,6.06,89.96],(244,712)),
            plane(source,q,size,returnside,[0,72.17,8.476,89.96],(244,712))]


def fill(p,x,y,w,h,u,v,a,b,gain=1.):
    ref=p[v:b,u:a].copy()
    pix=cv2.resize(ref,(w,h),interpolation=cv2.INTER_CUBIC)
    p[y:y+h,x:x+w]=np.uint8(np.clip(pix*gain,0,255))


def old_side(p):
    # Remove the passers-by below the string course. There is no record
    # of the back of the lower Gothic portal in the photograph.
    fill(p,0,0,18,694,24,0,42,694)
    fill(p,11,602,41,92,28,406,49,498)
    fill(p,18,664,215,30,269,650,322,675)
    fill(p,60,613,29,57,64,600,81,612)
    # Recess behind the pointed opening. Use a dark strip in the door.
    for j in range(618,666):
        w=min(53,15+(j-618)*2)
        fill(p,137-w,j,w*2,1,933,553,996,578)
    fill(p,193,621,34,52,201,525,224,589)
    fill(p,226,643,31,51,209,541,224,579)
    fill(p,251,600,31,94,254,501,279,590)
    fill(p,311,631,59,63,270,632,307,676)
    fill(p,381,604,42,90,390,580,416,601)
    fill(p,423,607,19,87,426,579,440,606)
    fill(p,585,573,107,68,936,541,993,584)
    fill(p,627,642,58,28,600,644,627,664)
    fill(p,654,667,105,27,519,666,599,682)
    fill(p,705,629,41,41,703,556,728,625)
    fill(p,737,628,31,59,740,578,767,622)
    fill(p,822,619,54,75,777,622,797,666)
    fill(p,875,626,53,67,881,567,908,623)
    fill(p,976,628,40,66,969,665,984,675)
    # Reproject the projecting balustrade separately. Restore the lower
    # panes behind the masonry from the upper panes of the same windows.
    for start,end in [(380,431),(433,541),(604,676),(721,777),(772,890),(927,998)]:
        fill(p,start,408,end-start,80,start,369,end,445)
    for l,r in [(367,424),(423,518),(517,550),(550,603),(602,692),
                (692,752),(751,777),(777,855),(855,882),(881,923),(922,1016)]:
        fill(p,l,463,r-l,45,l,414,r,454)
    # Delineate a sill beneath each glazed bay.
    fill(p,366,495,650,33,551,374,574,404)
    for i in (394,510,746,865):fill(p,i-15,521,31,60,396,582,410,594)
    fill(p,0,589,59,105,28,460,51,524)
    fill(p,259,630,53,64,258,401,285,489)
    fill(p,411,599,47,95,414,555,455,598)
    fill(p,570,633,133,34,565,625,593,653)
    fill(p,597,544,95,95,933,553,996,578)
    fill(p,584,648,146,46,522,651,583,692)
    fill(p,774,629,116,65,783,624,792,672)
    fill(p,935,642,81,52,937,651,958,674)
    for l,r in [(387,418),(510,536),(738,766),(854,884)]:
        fill(p,l,398,r-l,83,558,398,583,464)
    return p


def new_side(p):
    # The gate and adjacent portal are behind the projected balcony.
    # Reuse corresponding neighbouring bays with their measured pitch.
    fill(p,265,640,115,71,405,640,520,711)
    fill(p,606,659,100,52,484,659,584,711)
    fill(p,769,661,36,50,745,661,768,711)
    fill(p,1040,630,80,81,904,630,984,711)
    fill(p,1022,629,20,82,1022,542,1042,624)
    ref=p.copy()
    for i,x in enumerate([1104,1238,1371,1507,1643,1777,1907]):
        j=842-132*(i%3)
        u,z=round(x-67),min(1968,round(x+68))
        y=309 if x==1507 else 369
        width=z-u
        p[y:519,u:z]=cv2.resize(ref[y:519,j-64:j+64],(width,519-y))
        p[514:,u:z]=cv2.resize(ref[514:,j-64:j+64],(width,197))
    fill(p,1033,468,31,161,900,468,931,629)
    fill(p,1032,626,33,85,900,626,933,711)
    fill(p,1547,313,36,138,1280,313,1316,451)
    # The pair of doors and the plaque belong to the recessed entry,
    # separately lit by the balcony. Keep their independent axes.
    p[540:688,1484:1661]=ref[540:688,1484:1661]
    fill(p,1492,640,70,48,1573,640,1642,688)
    fill(p,1484,640,12,48,1584,595,1598,632)
    p[616:646,1673:1692]=ref[616:646,1673:1692]
    fill(p,1484,541,176,170,1560,544,1657,683)
    fill(p,1484,544,72,167,1571,546,1654,679)
    fill(p,1472,542,13,164,1448,542,1460,701)
    fill(p,1661,543,15,154,1706,511,1714,689)
    fill(p,1765,649,45,62,163,649,204,711)
    fill(p,1944,366,24,345,1281,366,1305,711)
    return p


def return_sides(c,d):
    fill(c,0,0,23,712,24,0,47,712)
    fill(c,150,665,34,47,127,665,148,712)
    fill(d,0,480,208,65,106,395,144,469)
    fill(d,0,560,24,152,58,560,82,712)
    fill(d,220,639,24,73,180,629,201,700)
    return np.hstack([c,d])


def extension():
    # Five more visible window axes around the slight break in the
    # south-west wing. The two beyond the right crop use the nearest
    # measured interval. Do not project the foreground visitors.
    f=axis([-773.05,-391.95],[-790.05,-376.95])
    p=plane(photo(MEDIA,'c13'),c13()[0],(1920,1228),lambda x,y:f(x,y,-.375),
            [0,72.19,22.68,89.96],(906,711))
    fill(p,61,657,68,54,193,657,252,710)
    fill(p,396,648,111,63,268,648,369,711)
    fill(p,609,0,297,711,360,0,608,711)
    return p


def balcony():
    source=photo(MEDIA,'c13')
    def patch(f,limits,size):return plane(source,c13()[0],(1920,1228),f,limits,size)
    a=patch(lambda x,y:palace(x,y,2.46),[10.15,76.43,26.52,79.83],(682,144))
    b=patch(lambda x,y:wing(x,y,4.65),[34.4,76.3,44.,79.65],(596,207))
    c=patch(lambda x,y:wing(x,y,.82),[43,76.3,50,79.65],(420,207))
    atlas=np.zeros((392,1032,3),np.uint8)
    atlas[:144,:682]=a
    atlas[163:370,:596]=b
    atlas[163:370,608:1028]=c
    atlas[:154,712:830]=source[1240:1394,2390:2508]
    return atlas


def build():
    gate=corner()
    a,b,c,d=western()
    return [
      ('eastGate','c0','image','Square corner, barred window jambs and street plaque',gate,95),
      ('oldCourt','c13','image','Old Royal Palace, six-bay court elevation',old_side(a),95),
      ('newCourt','c13','image','Presidential wing and continuation',np.hstack([new_side(b),extension()]),95),
      ('turnCourt','c13','image','Recessed court returns',return_sides(c,d),94),
      ('balcony','c13','image','Stone balcony statues, ironwork, projecting portico and flag',balcony(),96),
    ]


if __name__=='__main__':
    for name,k,kind,desc,img,q in build():cv2.imwrite(str(BASE/(name+'.jpg')),img,[1,q])
