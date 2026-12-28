"""Prepare the photographs used by the upper passage and St George's.

Use vitus_castle_ipr.py in the Prague survey scratch tree before this
step. Retain source author, URL, licence and digest for each photograph.
"""
import argparse
import json
from pathlib import Path
import numpy as np
import cv2
from vitus_west_art import emit,photo,fetch_and_verify,VITUS,LICENSES
from vitus_castle_match import BASE,MEDIA
from vitus_palace_art import build as palace_art
from vitus_passage_art import build as passage_art,registration
from vitus_apse import build as apse_art
IPR={'author':'data base © IPR Praha','license':'CC BY 4.0',
     'source':'https://www.arcgis.com/home/item.html?id=92d2d376599c4fd2b6600ed46db7402e'}


def warp(source,points,size):
    w,h=size
    rect=np.float32([[0,0],[w,0],[w,h],[0,h]])
    m=cv2.getPerspectiveTransform(rect,np.float32(points))
    return cv2.warpPerspective(source,m,(w,h),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP)


def bridge():
    front=photo(MEDIA,'c0')
    back=photo(MEDIA,'c13')
    # One atlas shared by the two sides. Only plaster from above the
    # arches and an unobstructed part of the pier are used below them.
    # C0 must retain four visible window frames, C13 has the left edge
    # behind a buttress. The unobserved opening uses its adjacent bay.
    east=warp(front,[[653,497],[1410,473],[1410,792],[653,799]],(1024,352))
    west=warp(back,[[160,1358],[437,1363],[437,1470],[160,1466]],(1024,352))
    pier=warp(front,[[1104,988],[1198,985],[1198,1236],[1104,1236]],(220,349))
    wall=warp(front,[[801,525],[886,523],[886,756],[801,756]],(164,352))
    dome=warp(front,[[708,385],[1330,366],[1330,462],[708,483]],(768,144))
    windows=[]
    for x,y,w,h,src in [(1122,531,106,182,front),(195,1375,47,84,back)]:
        window=src[y:y+h,x:x+w]
        windows.append(cv2.resize(window,(152,260),interpolation=cv2.INTER_CUBIC))
    bank=np.empty((1216,1024,3),np.uint8)
    bank[:352]=east
    bank[352:704]=west
    bank[704:]=cv2.resize(wall,(1024,512))
    bank[712:1061,8:228]=pier
    bank[1067:1211,8:776]=dome
    bank[716:976,411:563]=windows[0]
    bank[716:976,573:725]=windows[1]
    bank[708:1060,240:404]=wall
    return bank


def paving():
    # One 3.5 m square, rectified in the surveyed grid of Plečnik's court.
    from vitus_exterior_match import world,pavement
    from vitus_castle_match import c13,project
    y,x=np.mgrid[0:448,0:448]
    grid=np.stack([(-2.5+x/448)*3.5,(8.5+y/448)*3.5],axis=2)
    xy=project(c13()[0],(1920,1228),world(pavement(grid,72.43)))
    return cv2.remap(photo(MEDIA,'c13'),np.float32(2*xy),None,cv2.INTER_LANCZOS4)


def balance(surface,bgr):
    # T31 was shot in golden-hour light. Match the grey-white blocks
    # on W3 while retaining the actual course joints and mineral veins.
    a=surface.astype('f4')
    mean=np.median(a,axis=(0,1))
    return np.uint8(np.clip((a-mean)*1.18+np.float32(bgr),0,255))


def stones():
    t=photo(MEDIA,'t31')
    e=photo(MEDIA,'e9')
    rubble=warp(e,[[750,1070],[1092,995],[1091,1393],[751,1465]],(380,435))
    ashlar=warp(t,[[834,1903],[1158,1913],[1157,1975],[834,1965]],(336,64))
    blocks=warp(t,[[903,973],[1001,977],[1092,1721],[889,1718]],(182,772))
    # Remove the long colour gradient from the southern exposure at
    # frequencies below the scale of each ashlar.
    for layer in (ashlar,blocks):
        smooth=cv2.GaussianBlur(layer.astype('f4'),(0,0),15.2)
        layer[:]=np.uint8(np.clip(147+.74*(layer-smooth),0,255))
    return [
        ('rubble','e9','image','Irregular stone courses below the belfries',
         balance(rubble,[175,184,190]),93),
        ('ashlar','t31','image','Quarried blocks between the belfry stone courses',
         balance(ashlar,[181,189,196]),96),
        ('spireBlocks','t31','image','Pale masonry and joints on the two stone pyramids',
         balance(blocks,[189,197,201]),96),
    ]


def nave():
    top=cv2.imread(str(BASE/'georgeTop.png'))
    if top is None:raise SystemExit('Sample the george site using vitus_castle_ipr.py first')
    # Survey includes cast shadows. Bring the residual illumination
    # closer to the neighbouring red roof without moving the skylights.
    a=top.astype(np.float32)
    lamp=cv2.GaussianBlur(a[:,:,2],(0,0),7)
    k=np.clip((164-lamp)/130,0,1)
    tint=np.stack((np.full_like(k,1.12),1.16+.11*k,1.08+.41*k),axis=2)
    return np.uint8(np.clip(a*tint*(1+.592*k[:,:,None]),0,255))


def front():
    # W3 stops above the crowd. The lower plinth, door surfaces, and
    # steps which are hidden on W3 are sampled separately on W19.
    im=photo(MEDIA,'w3')
    return im[722:2208,1280:3264].copy()


def entrance():
    im=photo(MEDIA,'w19')
    output=np.zeros((416,608,3),np.uint8)
    def add(x,y,w,h,corners,gain=1):
        a=warp(im,corners,(w,h)).astype('f4')
        output[y:y+h,x:x+w]=np.uint8(np.clip(a*gain,0,255))
    # Chapel door, right leaf of the basilica, painted plinth and stone foot.
    add(0,0,172,279,[(906,651),(994,651),(991,781),(906,781)],1.37)
    add(180,0,84,263,[(556,655),(579,655),(579,746),(557,746)],1.34)
    add(268,0,148,206,[(345,720),(395,721),(394,754),(344,754)],.87)
    add(426,0,178,201,[(988,686),(998,686),(998,766),(988,766)],1.26)
    add(0,290,601,117,[(870,781),(1037,781),(1036,819),(870,819)],1.18)
    return output


def coordinates():
    # Two separate vertical planes, using the slopes measured on georgeW.
    from vitus_castle_match import w3,axis,project
    f=axis([-663.9,-525.],[-655.65,-502.75])
    q=w3()[0]
    out={}
    for name,a,b in [('front',.82,-.061),('chapel',1.59,-.051)]:
        p=np.float32([[0,70],[7,90],[22,90],[23,71]])
        uv=project(q,(1920,1260),[f(x,y,a+b*x)for x,y in p])
        h=cv2.getPerspectiveTransform(np.float32(uv),p)
        out[name]=[a,b,*h.ravel().round(12).tolist()]
    return out


def plinth():
    # The plain section of W35 between the two doorways is unobstructed.
    im=photo(MEDIA,'w35')
    a=warp(im,[[946,1055],[991,1055],[991,1093],[946,1093]],(228,174))
    return np.uint8(np.clip(a.astype('f4')*1.49,0,255))


def convent():
    # The strip left of the western portal is partly occupied by
    # visitors in W3. Take the plaster directly above this strip and
    # a clear section of the skirting immediately beside the door.
    im=photo(MEDIA,'w3')
    west=im[1300:2420,286:1322].copy()
    clear=im[1962:2164,396:870]
    west[860:1064,:588]=cv2.resize(clear,(588,204),interpolation=cv2.INTER_CUBIC)
    west[1064:1120,:588]=cv2.resize(im[2364:2420,832:906],(588,56),interpolation=cv2.INTER_CUBIC)
    west[880:1064,868:]=cv2.resize(im[1972:2140,1148:1296],(168,184))
    west[1064:,868:]=cv2.resize(im[2364:2420,1093:1161],(168,56))
    return west


def court_walls():
    # Six unwrapped planes at 35 mm/pixel. Keep one texel grid and
    # separate ownership across the cloister/adjacent parcel boundary.
    out=np.zeros((908,1056,3),np.uint8)
    for name,l,t in [('chapelLeft',6,6),('terraceGable',236,6),('terraceSide',427,6),
                     ('terraceEast',596,6),('terraceLower',6,513),
                     ('terraceTurn',469,513),('terraceRear',596,483)]:
        im=cv2.imread(str(BASE/(name+'.png')))
        h,w=im.shape[:2]
        out[t:t+h,l:l+w]=im
    return out


def build(fetch):
    fetch_and_verify(MEDIA,fetch)
    LICENSES["CC BY-SA 2.5"]="https://creativecommons.org/licenses/by-sa/2.5/"
    LICENSES["Public domain"]="https://creativecommons.org/publicdomain/mark/1.0/"
    records={'ipr':IPR,**MEDIA}
    output=[
        *palace_art(),
        *passage_art(),
        *apse_art(),
        ('apseCourt','ipr','image','Jiřská chapel return, cloister gable and the walls above the raised court',
         court_walls(),96),
        ('apsePaving','ipr','image','Ground behind the retaining wall on Jiřská, 35 mm per pixel',
         cv2.imread(str(BASE/'apseLaneTop.png'))[:530,:482],93),
        *stones(),
        ('westFoot','w35','image','Stone footing and red band south of the church portal',
         plinth(),92),
        ('convent','w3','image','Adjacent convent, niche, portal, roof opening and tile courses',
         convent(),94),
        ('gables','w3','image','Baroque west front, portal surrounds, lanterns and statuary',
         front(),95),
        ('westDoors','w19','image','Church and chapel doors, stone plinth and steps',
         entrance(),94),
        ('basilicaRoof','ipr','image','Nave, aisle, chancel, chapel, and convent roof plan at 5 cm/pixel',
         nave(),96),
        ('buttressStone','c0','image','Cathedral ashlar courses beside the northern arch',
         photo(MEDIA,'c0')[218:767,1489:1745],92),
        ('passageStone','c13','image','Granite flagstones seen from the third courtyard',
         paving(),91),
        ('passage','c0','image','East wall, masonry, roofing and windows in the bridge. West side from C13',
         bridge(),94),
    ]
    emit('castle',records,output,'Pražský hrad · svatý Jiří, spojovací chodba\nPhotographs rectified, cropped and tonally adjusted for the following surfaces.')


    (VITUS/'castle/east.json').write_text(json.dumps(registration(),indent=2)+'\n')
    (VITUS/'castle/west.json').write_text(json.dumps(coordinates(),indent=2)+'\n')
    with (VITUS/'castle/CREDITS.txt').open('a')as f:
        record=MEDIA['c13']
        f.write('\npassage.webp · western side\n'+record['author']+' · '+record['license']+
          '\n'+record['source']+'\n'+LICENSES[record['license']]+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--fetch',action='store_true')
    build(p.parse_args().fetch)
