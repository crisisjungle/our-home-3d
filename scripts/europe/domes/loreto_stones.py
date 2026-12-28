"""Reproject the nave-to-sanctuary strip as one uninterrupted flat surface.

The layout, orientation, source and independent check are documented by
loreto_pavement.py. This drawing is a texture, not a staircase: its joints
must remain visible from the far door even on 24-bit depth buffers.
"""
import numpy as np
from PIL import Image

# Along the X axis, measured on the rectified 818-pixel doorway view.
STRIPS=[(15.015,.172),(15.490,.147),(16.105,.14),(16.427,.099),
        (16.995,.108),(17.388,.193),(17.713,.106),(18.314,.101),
        (18.461,.048),(18.783,.049),(18.959,.097),(19.562,.095),
        (19.743,.083)]
# x, transverse z, outer radius/apothem, inner, central stone if polygon.
CIRCLES=[(17.992,0,.423,.303),(19.161,0,.396,.281),
         (17.992,-1.845,.373,.268),(17.992,1.845,.373,.268)]
OCTAGONS=[(20.209,z,.485,.386,.152)for z in (-1.367,0,1.367)]
OCTAGONS.append((21.221,0,.407,.325,.147))


def inlay(photo,stone):
    w,h=1856,1792
    x=21.666-(np.arange(h,dtype='f')[:,None]+.5)*(21.666-14.718)/h
    z=(np.arange(w,dtype='f')[None,:]+.5)*7.332/w-3.666
    # The fine stone grain is the existing CC0 microtexture, used at
    # consistent scale across the choir and nave. The coloured veins and
    # joints on the axial field come from the actual photographed floor.
    grain=np.asarray(stone.convert('L').resize((w,h),Image.Resampling.BICUBIC),dtype='f')
    gain=.59+.41*grain/np.median(grain)
    # Remove reflected illumination and the separately drawn bands. The
    # unobstructed section between them contains the distinctive diagonal
    # crack, a perpendicular stone joint and several smaller curved veins.
    ref=np.asarray(photo,dtype='f').mean(2)
    detail=ref/np.maximum(1,np.median(ref,axis=1,keepdims=True))
    fade=np.exp(-((np.abs(detail-1)*2.9)**2))
    detail=1+fade*(detail-1)
    data=Image.fromarray(detail.astype('f'))
    def field(v):return np.asarray(v,dtype='f')
    mask=np.clip(np.minimum(.842-z,z+.501)*12,0,1)
    mask=mask*np.clip(np.minimum(x-14.63,17.555-x)*8,0,1)
    # Register the vein with the measured corners of the original crop.
    vein=field(data.transform((w,h),Image.Transform.AFFINE,(
        7.332*data.width/(1.343*w),0,(-3.666+.501)*data.width/1.343,
        0,(21.666-14.718)*data.height/(2.925*h),(17.555-21.666)*data.height/2.925),
        Image.Resampling.BILINEAR,fillcolor=1.))
    axial=1+mask*(vein-1)*.795
    # Natural tonal variation of the underlying field is left continuous
    # through the measured vein, not printed as a white rectangular crop.
    rgb=gain[:,:,None]*field([177,170,165])
    joint=np.zeros_like(gain)
    dark=np.zeros_like(gain)
    def inside(d):return np.clip(.5-d*241,0,1)
    def edge(d):
        np.maximum(joint,inside(abs(d)-.0024),out=joint)
    def fill(d,value=1):
        np.maximum(dark,value*inside(d),out=dark)
    for centre,width in STRIPS:
        d=np.abs(x-centre)-width*.5
        fill(d,.871 if width>.143 else .978)
        edge(d)
    # Inside the disk, replace the transverse band, including its joint.
    def ring_shape(r,outer,inner):
        inner_mask=inside(r-inner)
        joint[:]*=1-inner_mask
        dark[:]*=1-inner_mask
        fill(np.maximum(r-outer,inner-r),.944)
        edge(r-outer);edge(r-inner)
    for X,Z,r,t in CIRCLES:
        ring_shape(np.hypot(x-X,z-Z),r,t)
    for X,Z,r,t,d in OCTAGONS:
        depth=np.abs(x-X);width=np.abs(z-Z)
        radius=np.maximum(np.maximum(depth,width),(depth+width)*np.sqrt(.5))
        ring_shape(radius,r,t)
        q=np.hypot(depth,width)-d
        fill(q,1.095);edge(q)
    # The measured long joints beneath the pews are visible only in
    # short segments on the approach. Avoid running them through circles.
    for X,Z,U in [(14.72,.01,14.92),(15.58,-.056,16.017),
                    (16.51,-.193,16.93),(17.07,-.59,17.25),
                    (17.81,-.724,19.48),(17.81,.722,19.48)]:
        edge(np.maximum(np.maximum(X-x,x-U),np.abs(z-Z)))
    rgb*=((1-.498*dark)*(1-joint*.193)*axial)[:,:,None]
    return Image.fromarray(np.clip(np.rint(rgb),0,255).astype('uint8'))
