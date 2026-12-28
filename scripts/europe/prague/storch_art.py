"""Meter-scaled plates of the five gabled fronts.

A10 is almost normal to the street, A33 looks obliquely from the west.
Use the latter where a street lamp hides the timber frame and a summer
awning covers shop signs. Bottom strips behind pedestrians and furniture
are excluded. The 2017 canvas and tile samples each have one function
and are not used as façade colours elsewhere in the city.
"""
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from storch_shops import MIN,BAYS,shops
from storch_sixt import U,leaf,sixt_windows
from storch_register import WEB,ROOT,WIDTH,source,world,solve,project

SCALE=42
BASE=[10.468,10.422,9.884,10.658,12.408,10.926]
TOP=[35.535,37.19,34.15,31.495,29.12,29.495]
panels={}
cameras,_=solve()
@lru_cache(maxsize=4)
def photograph(k):return source(k)

def photo(k,i,u,y,d=0):
    im=photograph(k)
    xy=project(k,cameras[k],world(i,u,y,d))*im.shape[1]/960
    return cv2.remap(im,np.array(xy,dtype='f4'),None,cv2.INTER_LANCZOS4).astype('f4')

def calibrated(k,i,u,y):
    # The corners and downpipes sit a few cm outside the planar window
    # axes used for the optical fit. Calibrate trims independently of
    # windows. The last wall rotates .045 m/m relative to the 2009 box.
    w=WIDTH[i]
    d=.047*u-.097 if i==4 else .027
    if k==10:
        left=[.48,.40,.014,.455,.107][i]
        right=[-.10,-.315,-.22,-.167,-.56][i]
    else:
        left=[.25,.105,.02,.12,.005][i]
        right=[-.13,-.29,-.20,-.27,-.53][i]
    x=u+left*np.clip((2-u)/2,0,1)+right*np.clip((u-w+1.9)/1.9,0,1)
    return photo(k,i,x,y,d)

def put(name,pixels):
    panels[name]=np.uint8(np.clip(pixels+.5,0,255))

def weight(v,w):return np.clip(v/w+.5,0.,1.)

def match(ref,img,where):
    val=np.nanmedian(ref[where],axis=0)/np.maximum(1.,np.nanmedian(img[where],axis=0))
    return img*np.clip(val,.77,1.4)

def faces():
    for i,w in enumerate(WIDTH[:5]):
        rows=round((TOP[i]-BASE[i])*SCALE)
        cols=round(w*SCALE)
        u,y=np.meshgrid((np.arange(cols)+.5)*w/cols,(np.arange(rows,0,-1)-.5)*(TOP[i]-BASE[i])/rows+BASE[i])
        a=calibrated(10,i,u,y)
        if i in [1,2,3]:
            # A33 is a February view in which the central arches are
            # visible. Keep the original sign, concrete and stone bands.
            b=calibrated(33,i,u,y)
            if i==1:
                # Replace only the west right window and sign hidden
                # by the eight-globe light in A10. Keep the actual
                # left-hand and central projecting dark timberwork.
                b=match(a,b,(y>14.79)&(y<18.61)&(u>2.66)&(u<4.195))
                edge=weight(u-9.677,.17)*weight(17.812-y,.21)
                # The A33 blue umbrella is in front of the right arch.
                # The same part of the jamb is unobstructed in A10.
                edge*=1.-weight(10.721-u,.156)*weight(11.163-y,.123)
            else:
                b=match(a,b,(y>12.1)&(y<13.31)&(u>1.)&(u<w-1))
                edge=weight((12.552 if i==2 else 12.64)-y,.115)
            a=a+(b-a)*edge[...,None]
        put(f'house{i}',a)
    # Western return of each oriel. The upper rooms have real glass
    # behind oblique stone mullions. The gallery at 551 is dark oak.
    for key,k,i,u0,u1,lo,hi,z in [('head0',10,0,.92,3.99,16.83,22.04,.24),
          ('head1',10,1,4.6,9.46,13.674,18.,.38)]:
        u,y=np.meshgrid(np.linspace(u0,u1,round(47*(u1-u0))),np.linspace(hi,lo,round(47*(hi-lo))))
        put(key,photo(k,i,u,y,z))
    shops(panels,BASE,put,calibrated)
    # White cloth above the third table row in A19, well above heads.
    p=photograph(19)
    # Stay inside the beige awning, and unskew the woven valance.
    put('cloth',p[1178:1221,333:489].astype('f4')*.94)
    dst=np.float32([[0,0],[389,0],[389,20],[0,20]])
    src=np.float32([[156,1233],[424,1233],[424,1254],[156,1251]])
    put('valance',cv2.warpPerspective(p,cv2.getPerspectiveTransform(src,dst),
                                      (390,21),flags=cv2.INTER_LANCZOS4))
    put('parasol',p[1180:1247,470:600].copy())
    # Cane and green seat back at x=630 are not obscured by visitors.
    put('seat',p[1354:1363,627:644].copy())
    tower=photograph(90)
    put('lime',tower[2096:2178,781:920])
    put('top',tower[2695:2816,1762:1839])
    put('cap',tower[2240:2265,1004:1030])


def sixt():
    # The full depth and seven bays of 553/2, adjacent on Celetná.
    # A10 is occluded at the left by 603. A33 is clear across all
    # seven openings. Only the latter shows the lower lintels.
    w=WIDTH[5]
    x,y=np.meshgrid(np.arange(492)*w/491,np.linspace(TOP[5],BASE[5],462))
    centres=[0,*U,w]
    u=np.interp(x,centres,[.49,2.56,5.3,7.561,10.321,13.26,16.37,20.063,21.98])
    winter=photo(33,5,u,y,.046)
    t=np.interp(x,centres,[0,2.45,5.65,8.53,11.142,14.005,17.058,20.398,22.214])
    summer=photo(10,5,t,y,.03)
    patch=(x>11.34)&(x<21.52)&(y>17.98)&(y<25.331)
    winter=match(summer,winter,patch)
    gain=weight(x-10.02,.468)*weight(y-14.15,.446)
    a=winter+(summer-winter)*gain[...,None]
    near=sixt_windows(.387*weight(1.23-x,1.7)+x,y)
    near=match(a,near,(x>4.)&(x<9.34)&(y>15.12)&(y<23.35))
    near*=np.float32([1.039,1.054,1.108])
    gain=weight(9.943-x,.168)*weight(y-12.531,.234)*weight(25.731-y,.266)
    # The portal stone in SX1 is visible around the keystone. Use
    # SX10 for the actual closed doors, excluding the plywood cladding.
    gain=np.maximum(gain,weight(4.463-x,.218)*weight(y-12.133,.138)*weight(13.52-y,.27))
    # A10 shows the sign at the opposite portal between two visitors.
    gain_w=weight(x-17.947,.27)*weight(14.33-y,.294)*weight(y-11.124,.13)
    a=a+(summer-a)*gain_w[...,None]
    put('house5',a+(near-a)*gain[...,None])
    put('doors5',leaf())

def catalogue():
    # Set the atlas limits explicitly so source or resolution changes
    # cannot insert data outside the rendered plates.
    margin=8
    cap=2048
    maxH=2544
    y=np.zeros(cap,'i4')
    img=np.zeros((maxH,cap,3),'u1')
    rects={}
    for key,p in sorted(panels.items(),key=lambda t:-max(t[1].shape[:2])):
        h,w=p.shape[:2]
        candidates=range(0,cap-w-2*margin+1,2)
        x=min(candidates,key=lambda a:y[a:a+w+2*margin].max())
        t=int(y[x:x+w+2*margin].max())
        assert t+h+2*margin<=maxH,(key,t,h)
        img[t:t+h+2*margin,x:x+w+2*margin]=cv2.copyMakeBorder(p,margin,margin,margin,margin,cv2.BORDER_REPLICATE)
        y[x:x+w+2*margin]=t+h+2*margin
        rects[key]=[x+margin,t+margin,w,h]
    height=int(np.ceil(y.max()/4))*4
    WEB.mkdir(exist_ok=True)
    assert cv2.imwrite(str(WEB/'fronts.webp'),img[:height],[cv2.IMWRITE_WEBP_QUALITY,96])
    lines=['// Generated by scripts/europe/prague/storch_art.py',
        'export const size=[%d,%d]'%(cap,height),
        'export const base='+str(BASE),'export const shopMin='+str(MIN),
        'export const bays='+str(BAYS),'export const top='+str(TOP),'export const rects={']
    for key,rect in rects.items():lines.append('  %s:%s,'%(key,rect))
    (WEB/'atlas.js').write_text('\n'.join(lines+['}','']))
    print('fronts',len(rects),cap,height)

if __name__=='__main__':
    faces()
    sixt()
    catalogue()
