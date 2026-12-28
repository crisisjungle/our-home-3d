"""Tomášská asphalt and cycle reservoir. Cadastral axes in metres.

Reuses S4 at the published 1280px resolution, plus the Praha 1 summer
orthophoto and the gauge in the 2023 street view. Run beside grading/
and schnell/. The two dates show different wear. Keep the uncovered
pedal symbol and drain of the 2023 photo and the later broken crosswalk.
Never sample the parked cars, people, awning or walls as road.
"""
from pathlib import Path
import hashlib
import cv2
import numpy as np
from PIL import Image
from mala_survey import TEMP,BASE
from mala_terrain import patch
from vitus_west_match import project
from mala_materials import join

# Same coordinates as the short street material in letenska_floor.py.
ORIGIN=np.array([-482.6,-257.44])
EXTENT=np.array([8.96,26.24])
def uv(points):
    return (points-ORIGIN)/EXTENT
def road_sample():
    raw=Path('schnell/v4-1280.jpg').read_bytes()
    assert hashlib.sha256(raw).hexdigest()=='563b64f23852cc8e9ac7c999c910fa3a486796b98ce28c0d7014a7a142a46a39'
    src=cv2.imdecode(np.frombuffer(raw,np.uint8),cv2.IMREAD_COLOR)
    assert src.shape[:2]==(960,1280)
    cam=np.array([-482.700894795,10.3492513339,-230.448849882,2.40615185481,.103858052344,-.007872895625,958.783089387,369.151278157])
    z,x=np.mgrid[:900,:630]
    p=np.stack([x*.01-481.6,z*.01-241.],axis=-1)
    y=patch().sample(p)
    q=np.c_[p[:,:,0].ravel(),y.ravel(),p[:,:,1].ravel()]
    xy=project(cam,(960,720),q).reshape(*x.shape,2)
    tex=cv2.remap(src,np.float32(xy*(4/3)),None,cv2.INTER_CUBIC)
    # The long side is parallel to the double yellow lines seen in V0.
    # This strip includes the complete stencil, the worn edges and grate.
    limits=[(290,2),(551,27),(553,151),(296,147)]
    p=cv2.getPerspectiveTransform(np.float32(limits),np.float32([[0,0],[264,0],[264,142],[0,142]]))
    base=cv2.warpPerspective(tex,p,(264,142),flags=cv2.INTER_CUBIC)
    # Exclude the edge of the white line. Remove the low-frequency
    # lighting gradient before repeating the undamaged base texture.
    small=base[12:-12,24:-19]
    mean=cv2.GaussianBlur(small,(0,0),5)
    target=np.median(small,axis=(0,1))
    tooth=join(np.clip(target+np.clip(small.astype('f')-mean,-8,8)*1.2,1,240))
    return tex,xy,tooth
def paint(points,grey):
    z,x=np.moveaxis(points,2,0)[::-1]
    plan=((points+[572.,259.])*20.-.5).astype('f4')
    t=cv2.remap(grey,plan,None,cv2.INTER_LINEAR)
    mask=np.zeros(x.shape,'f')
    # The centre and outer lines run on the same measured oblique axis.
    # White here is the reservoir perimeter, not a centreline on the tracks.
    v=(z+238.196)*.068+x+478.81
    u=z+238.39-.081*v
    m=(v>=-3.)&(v<=3.137)
    np.maximum(mask,((abs(u)<.216)&m)*.804,out=mask)
    np.maximum(mask,((abs(u-3.21)<.10)&m)*.752,out=mask)
    np.maximum(mask,((abs(v)<.06)&(u>=-5.2)&(u<3.24))*.782,out=mask)
    for j in range(6):
        np.maximum(mask,((abs(v)<.062)&(u>=-8.3-j*2.86)&(u<=-6.8-j*2.86))*.46,out=mask)
    # White paint visible in the gaps in the aerial image. No projection
    # of the unclassified dark silhouettes on the road near the lamp.
    np.maximum(mask,((abs(v)<.39)&(u< -5.27)&(u>-18.4))*np.clip((t-145)/66,0,.79),out=mask)
    # Five broken stripes, southern limits partly hidden in the 2026
    # photograph. Their width and pitch follow the uninterrupted ends.
    for j in range(5):
        dx=1814.5+19.9*j
        dz=493.+1.47*j
        A=plan[:,:,0]-dx;B=plan[:,:,1]-dz
        along=.9976*B-.0735*A
        across=.9973*A+.0685*B
        crossing=(abs(across)<4.93)&(((along>=0)&(along<32.71))|((along>40.7)&(along<78.63)))
        np.maximum(mask,crossing*(.784-.011*j),out=mask)
    return cv2.GaussianBlur(mask,(7,7),.862),v,u

def export():
    texture,source,grain=road_sample()
    pic=cv2.imread(str(TEMP/'tram26.png'),0)
    h,w=np.rint(EXTENT[::-1]*100).astype(int)
    z,x=np.mgrid[:h,:w]
    points=ORIGIN+np.stack([x+.5,z+.5],axis=-1)*.01
    mark,v,u=paint(points,pic)
    tile=np.float32(cv2.remap(grain,np.float32(np.stack([v*100.,u*100.],axis=-1)),None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP))
    # Never superimpose an ideal stencil over the photographed paint.
    # The left-hand box is cut off: use the intact adjacent glyph for
    # the other half, aligned to the visible western red corner.
    # Low frequency aggregate is taken from the summer road, with all
    # kerbs, lane stripes, arrows and pole shadows excluded first.
    stone=pic[198:383,1892:1932].astype('f')
    median=cv2.medianBlur(stone,5)
    broad=cv2.GaussianBlur(np.clip(median-np.median(median),-11.,11.),(0,0),1.7)
    sample=cv2.remap(broad,np.float32(np.stack([v*20.,u*20.],axis=-1)),None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    tile+=sample[...,None]*.74+mark[...,None]*np.array([99.,98.,109.])
    roi=np.s_[1644:2544,100:730]
    old=tile[roi].copy()
    mix=np.zeros(texture.shape[:2],np.float32)
    cv2.fillPoly(mix,[np.int32([[324,8],[548,26],[552,201],[560,314],[563,479],[571,651],
        [596,655],[590,715],[556,702],[514,621],[296,612],[237,551],[170,446],[257,228]])],1.)
    mix*=np.float32((source[:,:,1]<718.)&(source[:,:,0]>2.))
    mix=cv2.GaussianBlur(mix,(19,19),4.)
    mix*=np.clip((source[:,:,1]*-1+717.5)*.85,0,1)*np.clip((source[:,:,0]-2)*.8,0,1)
    # In the dark drainage slot individual colour channels reach zero.
    # Check the footprint geometrically, not by thresholding its colour.
    s=source[mix>.001]
    assert np.all(s>[1.,590.]) and np.all(s<[958.,719.])
    # Two registration marks on the real cycle stencil must remain intact.
    protect=(np.float32(np.arange(630))[None,:]>349)&(np.float32(np.arange(630))[None,:]<509)
    assert mix[351:532][protect.repeat(181,axis=0)].min()>.99
    tile[roi]=old+(texture.astype('f')-old)*mix[...,None]
    patch_pts=np.int32([[356,341],[507,353],[506,561],[348,546]])
    glyph=np.zeros_like(mix)
    cv2.fillPoly(glyph,[patch_pts],1.)
    glyph=cv2.GaussianBlur(glyph,(35,35),5.5)
    west=np.s_[1644+309:1644+579,100+340-273:100+519-273]
    old=tile[west]
    tile[west]=old+(texture[328:598,340:519].astype('f')-old)*glyph[328:598,340:519,None]
    out=np.uint8(np.clip(tile,0,255))
    Image.fromarray(out[:,:,::-1]).save(BASE/'tomasska.webp',quality=94,method=5)
    print('Tomášská',w,h,'observed surface',round(float(mix.sum()/1e4),3),'m²')
if __name__=='__main__':export()
