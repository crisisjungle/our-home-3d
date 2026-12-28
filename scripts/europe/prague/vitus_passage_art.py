"""East choir buttresses and St George's Square, on plates C0 and V19.

The visible sides inherit the original projection. Bare reverses use the
nearest stone sample from the same buttress. The local EU azimuth projected
onto the pavement is calculated in the St Vitus frame, using V19's actual
camera instead of estimating a texture pitch from the C0 foreshortening.
"""
import cv2
import numpy as np
from vitus_west_art import photo
from vitus_exterior_match import solve,C,R
from vitus_castle_match import BASE,MEDIA,c0,rotation,project
from vitus_palace_art import fill


def registration():
    q=c0()[0]
    m=np.array([[q[6],0,960],[0,q[6],q[7]],[0,0,1.]])@rotation(q)
    return {'eye':q[:3].round(8).tolist(),'matrix':m.round(9).tolist()}


def choir():
    im=photo(MEDIA,'c0')
    # x = 1392..1919, z = 0..1327. Exclude all pedestrians in front of
    # the east buttress, using the remainder of its own stone basement.
    p=im[:1328,1392:].copy()
    fill(p,0,1061,164,236,160,1061,324,1297)
    fill(p,0,1296,291,32,139,1253,310,1286)
    fill(p,294,1307,234,21,297,1289,526,1310)
    # The background through the lancet is not another course.
    fill(p,0,0,37,363,58,1,95,364)
    fill(p,0,341,29,691,27,359,52,1050)
    return p


def corner():
    p=photo(MEDIA,'c0')[:1254,500:836].copy()
    fill(p,74,1086,135,168,80,895,181,1061)
    fill(p,0,892,49,335,22,843,43,905)
    fill(p,0,723,8,108,10,723,18,831)
    fill(p,0,1202,72,52,14,1120,66,1172)
    fill(p,0,0,19,135,23,0,47,130)
    return p


def block():
    p=cv2.imread(str(BASE/'eastEnd.png'))
    u=cv2.imread(str(BASE/'eastStreet.png'))
    if p is None or u is None:raise SystemExit('Missing palace site from vitus_castle_ipr.py')
    # 35 mm/pixel. Extend the wall over the thin occlusion at the end
    # of the upper course, and suppress the cast shadow across the bay.
    u=u[48:552,14:506].copy()
    fill(u,0,0,12,504,30,0,42,504)
    fill(u,452,0,40,504,408,0,448,504)
    p=p[86:590,20:476].copy()
    fill(p,0,0,12,504,24,0,36,504)
    fill(p,349,0,107,504,144,0,251,504)
    # Fill the UV gap beyond the far corner and lift only the deep shadows.
    light=cv2.GaussianBlur(p.astype('f4'),(0,0),13)
    gradient=np.clip((170.-light[:,:,1])/129.,0,1.)
    p=np.uint8(np.clip(p*(1.+gradient[:,:,None]*.51),0,255))
    bank=np.hstack((u,p))
    return bank


def fit_floor():
    q=solve('v19')[0]
    img=photo(MEDIA,'v19')
    # One 3.22 m square. The actual setters use a fan, not the rectangular
    # slabs on the other side of the bridge. Remove the individual utility
    # lids before repeating the stone fragment.
    a,b=np.meshgrid((np.arange(164)+.5)/164,(np.arange(164)+.5)/164)
    px=-706.84+2.98*(a-.5)+1.21*(b-.5)
    pz=-495.175-1.21*(a-.5)+2.98*(b-.5)
    loc=(np.stack((px,71.776+px*0,pz),axis=2)-C)@R.T
    uv=4*project(q,(960,640),loc)
    piece=cv2.remap(img,np.float32(uv),None,cv2.INTER_LANCZOS4)
    # Limit the sample to the unobstructed middle of the lane. The solid
    # square beyond the right edge is a single utility cover.
    stone=piece[43:161,9:127].astype('f4')
    residual=stone-np.mean(stone,axis=(0,1))
    return np.uint8(np.clip(.485*residual+np.float32([103,97,94]),0,255))


def wing():
    source=cv2.imread(str(BASE/'eastNW.png'))
    if source is None:raise SystemExit('Missing I3S elevation at eastNW')
    # The bridge abuts the middle of this wall. The I3S mesh has a hole
    # beneath the ridge. This strip is behind 70918, not an open archway.
    panel=source[83:607,16:421].copy()
    fill(panel,150,103,255,421,34,114,60,474)
    fill(panel,344,17,61,86,107,17,170,103)
    fill(panel,8,388,146,134,31,302,58,397)
    return np.uint8(np.clip(panel*1.46,0,255))


def west_palace():
    im=photo(MEDIA,'v19')
    # Corrected measured window and plaster joints on the upper cross-wing.
    q=np.float32
    out=np.zeros((556,1052,3),np.uint8)
    def patch(corners,x,y,w,h):
        rect=q([[0,0],[w,0],[w,h],[0,h]])
        m=cv2.getPerspectiveTransform(rect,q(corners))
        out[y:y+h,x:x+w]=cv2.warpPerspective(im,m,(w,h),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP)
    patch([[2187,1523],[2701,1534],[2652,2015],[2161,2019]],0,0,640,556)
    patch([[1967,1802],[2173,1805],[2158,2067],[1964,2063]],648,0,396,518)
    fill(out,648,0,29,518,680,0,709,518)
    fill(out,18,523,159,33,222,523,381,556)
    return out


def build():
    return [
      ('eastChoir','c0','image','Eastern piers, gargoyle, plinths and dark sandstone',choir(),94),
      ('palaceCorner','c0','image','Plastered quoins, rainwater leader and brick return by the arch',corner(),94),
      ('sideWall','ipr','image','Cross-wing return where the passage abuts the palace',wing(),92),
      ('eastStreet','ipr','image','The street and the end of the court, 35 mm sampling',block(),93),
      ('castleSets','v19','image','Setts around the east end of the cathedral',fit_floor(),96),
      ('squareWall','v19','image','Gable and west flank of the palace facing the choir',west_palace(),94),
    ]


if __name__=='__main__':
    for name,k,kind,desc,img,q in build():cv2.imwrite(str(BASE/(name+'.jpg')),img,[1,q])
