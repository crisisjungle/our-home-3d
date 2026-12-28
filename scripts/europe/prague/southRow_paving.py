"""Ground-plane projection of IPR's 2023 scan, at 32 texels/m.

The reliable part is the sequence of dark separators between groups
of three crossed squares and
the paired border that approaches the pavement at an angle. The summer
orthophoto is a second check on the layout only. Remap occluded parts
of the mosaic from its visible neighbours, preserving the crossing at
the last shop door and cutting the patch at the street edge.
"""
import cv2
import numpy as np
from southRow_match import LINES,W
BOX=(742.,-115.,778.,-87.)

def locus(k,x,z):
    a,b=LINES[k]
    i,j=(b-a)/W[k]
    return i*(x-a[0])+j*(z-a[1]),i*(z-a[1])-j*(x-a[0])

def sample(source,k,u,v):
    a,b=LINES[k]
    i,j=(b-a)/W[k]
    x,z=a[0]+i*u-j*v,a[1]+j*u+i*v
    ij=np.float32(np.stack([(x-740.)/.04-.5,(z+128.)/.04-.5],-1))
    return cv2.remap(source,ij,None,cv2.INTER_CUBIC)

def ramp(t):
    a=np.clip(t,0.,1.)
    return a*a*(3.-2.*a)

def sett_coursing(source,scale=10):
    # The 604 entrance close-up used in tyn/terrace.js shows 24
    # courses over the same 1.35 m repeat. Project the clear IPR
    # squares on that grid, including the two-stone border and cross.
    # No radiometry is borrowed from the adjacent house.
    q=(np.arange(192)+.5)/192.-.5
    u,v=np.meshgrid(q,q)
    tiles=[]
    for n in [8,9,10,12,13,14,16,17,18]:
        for m in range(1,5):
            if (n in [12,13,14] and m<4) or (n>15 and m>2):continue
            tile=sample(source,0,-1.088+(n+u)*1.3474,.718+(m+v)*1.344).mean(2)
            tiles.append(tile/np.percentile(tile,80))
    median=np.float32(np.median(tiles,axis=0))
    # The natural asymmetry of the paired dark lines corresponds
    # to about one stone (+7.5/192 of the repeat) in the u direction.
    # Shift before binning and restore that phase in the shader.
    shifted=cv2.remap(median,np.float32((u+.5)*192+7),np.float32((v+.5)*192-.5),
                      cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    field=cv2.resize(shifted,(24,24),interpolation=cv2.INTER_AREA)
    def soft(a):
        return cv2.GaussianBlur(np.pad(a,4,mode='wrap'),(7,7),.916)[4:-4,4:-4]
    sharp=field.copy()
    for _ in range(14):
        sharp=np.clip(sharp+.765*(field-soft(sharp)),.31,1.28)
    # Keep the original shadow on walk.webp. Only store the change
    # of contrast when passing from the scan to the stone plate.
    n=24*scale
    axis=(np.arange(n)+.5)/scale
    x,y=np.meshgrid(axis,axis)
    smooth=cv2.remap(soft(sharp),np.float32(x-.5),np.float32(y-.5),
                     cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
    exact=sharp[y.astype(int),x.astype(int)]
    contrast=np.clip((exact-smooth)/np.maximum(.49,smooth),-.39,.5)
    return 128.+112.*contrast

def paving(source,ppm=32):
    l,t,r,b=BOX
    x,z=np.meshgrid(l+(np.arange(round((r-l)*ppm))+.5)/ppm,t+(np.arange(round((b-t)*ppm))+.5)/ppm)
    u,v=locus(0,x,z)
    a,d=locus(3,x,z)
    _,g=locus(2,x,z)
    _,j=locus(1,x,z)
    # 50 px/m sections in the local frame of the west facade. Dark
    # doubles are at 615/627, 683/695, 750/763 etc., and 413/425,
    # 480/492, 547/559, 614/627. The corresponding centres are at
    # (45.6+67.37*n,385.9+67.2*m), after the -2 and -7 m margins.
    pitch,gap=1.3474,1.344
    i=np.rint((u+1.088)/pitch).astype(int)
    m=np.rint((v-.718)/gap).astype(int)
    # S7's temporary shelter and both six-globe light crowns are 3-D
    # objects in the model. Remove their aerial footprints here.
    mask=(i<8)|((i<=15)&(m<=0))
    mask|=(i>=12)&(i<=14)&(np.abs(m-2)<=1)
    # Under the eaves use complete, adjacent squares, always from this
    # terrace. No other town square or synthetic tile is pasted in.
    mask|=((m<0)&(i==16))|((g<.42)&(i>15)&(m<0))
    target=8+(i%4)
    target=np.where(i>=16,8+(i-16)%3,target)
    uu=u+np.where(mask,target-i,0)*pitch
    vv=v+np.where(mask,np.clip(m,1,4)-m,0)*gap
    # The ground captured in shadow is much darker than the daylight
    # apertures in S7. Compensate gradually. Retain relative brightness
    # across each light and dark set of stones, including the centre X.
    data=sample(source,0,uu,vv).astype('f4')
    low=cv2.GaussianBlur(data,(0,0),1.52)
    data=np.maximum(1.,data+.56*(data-low))
    grey=data.mean(-1)
    lum=np.interp(grey,[1,14,23,35,54,71,98,144,217,255],[7,19,34,62,94,116,134,144,157,181])
    floor=(.71*data+.29*grey[...,None])*(lum/grey)[...,None]*[1.031,1.,.949]
    # The covered portion recedes into shadow. The return arch faces
    # south and has a different wall datum. Both remain at terrain Y.
    dist=np.where(u<18.418,np.maximum(v,j),np.maximum(j,g))
    dist=np.where((u>=18.418)&(v<-.13),np.minimum(j,g),dist)
    gain=.35+.65*ramp((dist+2.1)/2.8)
    floor*=gain[...,None]
    # On Celetná the street side has a narrower, oblique checked band
    # instead of the large crosses. Its far edge leans with the curb.
    # The strip closest to the shop vanishes behind an eave in the
    # overhead image. Repeat the physically adjacent row into the gap.
    edge=np.where(a<1.23,a+3.14,np.where(a>12.43,a-3.14,a))
    side=sample(source,3,edge,np.where(d<.622+.014*a,d+.932,d)).astype('f4')
    side+=.62*(side-cv2.GaussianBlur(side,(0,0),1.43))
    side*=np.array([1.,.991,.953])
    side*= (.643+.379*ramp((d+.23)/1.37))[...,None]
    amt=ramp((a+.44)/.72)*ramp((d+1.38)/.76)
    image=floor+(side-floor)*amt[...,None]
    # Outside of the working irregular polygon is not baked or
    # displayed. Keep a small extra pad under the walls for mipmaps.
    used=((u>-.55)&(u<27.54)&(v<7.13)&(v>-6.21))|((a>-.96)&(a<13.8)&(d>-.99)&(d<3.31))
    image[~used]=0
    return np.uint8(np.clip(image,0,255))

if __name__=='__main__':
    source=cv2.imread('south/top.png')
    cv2.imwrite('south/floor.png',paving(source))
