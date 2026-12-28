"""Metric ground cover for the falls, in an azimuthal equidistant grid.

Náttúrufræðistofnun, 20210817_Kirkjufellsfoss_ortho_isn2016, CC BY 4.0.
Derive relightable reflectance, discount cast shadows, mask paths, traffic,
people, the bridge and moving water. Alpha carries ground support, never
an opacity for a screen-aligned image. Index coordinates are pixel centres.
"""
from pathlib import Path
import numpy as np
from PIL import Image
import cv2
import rasterio as rio
from banks import WEB,EDGES,REACH,WALKS,channels,level,smooth,Ground

SRC=Path('refs/newangles')
BASE=Path('work/bank-base.webp')
PITCH=.0625
WEST,NORTH=-112.,112.
def blur(a,s):
    if s<=5:return cv2.GaussianBlur(a,(0,0),s)
    return cv2.resize(cv2.GaussianBlur(cv2.resize(a,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),s*.25),
                      a.shape[:2][::-1],interpolation=cv2.INTER_CUBIC)
def image(name):
    with rio.open(SRC/(name+'-local.tif')) as src:
        assert 'Azimuthal' in src.crs.to_wkt() or 'aeqd' in src.crs.to_proj4()
        assert src.count==4
        return src.read().transpose(1,2,0),src.bounds,src.res
def resample(shape,names,west=WEST,north=NORTH,pitch=PITCH):
    h,w=shape
    tex=np.zeros((h,w,4),np.uint8)
    for name in names:
        a,box,(dx,dy)=image(name)
        i=max(0,round((box.left-west)/pitch));j=max(0,round((north-box.top)/pitch))
        i1=min(w,round((box.right-west)/pitch));j1=min(h,round((north-box.bottom)/pitch))
        if i>=i1 or j>=j1:continue
        if dx<pitch*.92:a=blur(a,max(.5,pitch/dx*.41))
        # Filter the coverage separately. Erode bad texels near the nodata
        # edge before blending adjacent windows of the same acquisition.
        x=((west+(np.arange(i,i1)+.5)*pitch-box.left)/dx-.5).astype('f')
        for start in range(j,j1,400):
            end=min(j1,start+400)
            y=((box.top-north+(np.arange(start,end)+.5)*pitch)/dy-.5).astype('f')
            X,Y=np.meshgrid(x,y)
            a1=cv2.remap(a,X,Y,cv2.INTER_CUBIC)
            dst=tex[start:end,i:i1]
            valid=a1[:,:,3]>250
            dst[valid]=a1[valid]
        print('Survey layer',name,box,flush=True)
    return tex

def tracks(e,n):
    # Inpaint the underlying soil on and around the track. In particular
    # the white boundary ropes must not stay on the ground when we fly by.
    mask=np.zeros(e.shape,np.uint8)
    for key,(start,size,width,points) in WALKS['splices'].items():
        if key=='1281226696':continue
        pts=(np.array(points)-[e[0,0],n[0,0]])/[PITCH*2,-PITCH*2]
        cv2.polylines(mask,[np.rint(pts).astype('i4')],False,1,round((width+.72)/(2*PITCH)))
    a,b,width=WALKS['bridge']
    pts=(np.array([a,b])-[e[0,0],n[0,0]])/[PITCH*2,-PITCH*2]
    cv2.polylines(mask,[np.rint(pts).astype('i4')],False,1,round((width+1.51)/(2*PITCH)))
    return mask.astype(bool)

def support():
    pitch=PITCH*2
    E,N=np.meshgrid(np.arange(-112,144,pitch,dtype='f')+pitch*.5,np.arange(112,-112,-pitch,dtype='f')-pitch*.5)
    Z=Ground(True).height(E,N)
    coast,islands,gravel=channels(E,N)
    water=coast
    for island in islands:water=np.minimum(water,-island)
    water=np.minimum(water,-np.maximum(*gravel))
    river=(E> -29.)&(E<102.)
    # Use measured terrain as a guard at the upper infeed and the low
    # shallows beyond the polylines. An orthophoto cannot see dry rock
    # under the bright, moving crest.
    levelDelta=Z-level(E,N)
    mid=np.interp(E,REACH[:,0],REACH[:,1])
    width=np.interp(E,REACH[:,0],REACH[:,2])
    along=(abs(N-mid)<width+12.)&(N< -25.)&(E< -24.)
    area=(river|along)&(abs(N-mid)<width+10.)
    wet=np.where(river,water,-levelDelta*3.)
    wet=np.where(area,wet,-19.)
    wet=np.where((E>=102.)&(Z<.043),1.,wet)
    margin=np.where(area,levelDelta,99.)
    return np.stack([wet,tracks(E,N),Z,np.maximum(*gravel),margin],axis=2).astype('f')

def material(src,survey,base):
    # A soft atmospheric term has already been applied to the scanned
    # film. Convert ochre vegetation and mineral reflectance separately.
    r,g,b=[v.astype('f') for v in src[:,:,:3].transpose(2,0,1)]
    light=.29*r+.57*g+.14*b
    green=smooth(.10,.435,(g-b)/(12.+g))*smooth(-.34,-.018,(g-r)/(32.+light))
    moss=green*smooth(.23,.38,(g-b)/(g+17.))
    wet,path,z,bar,margin=survey.transpose(2,0,1)
    # The tiny red/blue points are visitors. At walking speed even two
    # texels of their silhouettes in the gravel would become distracting.
    people=((r>138)&(r>g*1.53)&(r>b*1.28))|((b>106)&(b>g*1.14)&(b>r*1.17))
    people|=(path>.02)&(light<52.)
    people=cv2.dilate(people.astype('u1'),np.ones((10,10),'u1'))
    bad=(src[:,:,3]<249)|(people>0)
    invalid=(wet>-1.21)&((light>206.)|((g-r>1.9)&(b>g*.88)))
    invalid|=(light>226.)|((wet>.11)&(green<.14)&(b>g*.68)&(light<106))
    bad|=invalid
    good=1.-cv2.dilate(bad.astype('u1'),np.ones((3,3),'u1')).astype('f')
    distance=cv2.distanceTransform(good.astype('u1'),cv2.DIST_L2,3)
    a=smooth(0.,3.3,distance)
    # Recover the grass or gravel below the separate bridge/path geometry.
    # Manual traces suppress ghost roads without carrying the visitor pixels.
    a*=1.-smooth(.01,.91,path)
    a*=np.maximum(smooth(.5,-.44,wet),.3*green+.61*moss)
    a*=smooth(-.11,.3,z)
    block=blur(light,9.)
    grain=light-blur(light,.94)
    texture=light-block
    m=blur(light,28.)
    luma=np.clip(114.+.66*(m-137.)+.86*(block-m)+1.08*texture+.19*grain,14.,208.)
    color=np.stack([luma+.59*(r-light)-17.4*green,
                    luma+.58*(g-light)+6.2*green,
                    luma+.86*(b-light)-8.2*green],axis=2)
    color+=np.maximum(0.,1.-light/58.)[:,:,None]*np.array([5.,7.,8.],dtype='f')
    color+=np.clip(bar+.37,0.,1.)[:,:,None]*np.array([8.,7.,6.],dtype='f')
    color=np.clip(color,14.,222.)
    # Reconstruct only the short gaps left below the bridges, people and
    # trail ropes. Use a normalized convolution, no displaced silhouettes.
    donor=a.copy()
    nearest=blur(a,11.)
    aid=blur(color*a[:,:,None],11.)/np.maximum(.025,nearest[:,:,None])
    fill=smooth(.08,.49,nearest)*(1.-donor)*smooth(1.5,-.1,wet)
    color=color*donor[:,:,None]+aid*fill[:,:,None]
    a=np.minimum(1.,donor+fill)
    under=base.astype('f')
    old=under[:,:,1]-blur(under[:,:,1],9.)
    # Keep July aerial relief signal at low amplitude even where the
    # August observation is good, outside the splash zone and tidal bed.
    relief=.185*old*smooth(4.,19.,z)*smooth(-4.,-16.,wet)
    albedo=under*(1.-.915*a[:,:,None])+.915*color+relief[:,:,None]*a[:,:,None]
    wetland=smooth(-1.7,-.41,wet)*smooth(.32,.037,margin-.0034*texture)
    albedo*=1.-wetland[:,:,None]*np.array([.32,.36,.22],dtype='f')
    # Keep enough low-end precision when a browser decodes WebP via a
    # premultiplied canvas. 63 denotes zero survey confidence.
    return np.dstack([np.clip(albedo,14.,227.),np.rint(a*24.)*8.+63.]).astype('u1')

def inlet_atlas():
    # Two 2048x512 windows share a four metre overlap. Alpha records the
    # height of the bank relative to the water, for dynamic wet shoreline
    # reflections in the material. Do not add a seventeenth texture unit.
    from inlet import margins,apron
    pitch=.125
    x=np.arange(64.,320.,pitch,dtype='f')+pitch*.5
    y=np.arange(124.,0.,-pitch,dtype='f')-pitch*.5
    e,n=np.meshgrid(x,y)
    z=Ground(True).height(e,n)
    surveys=['coast','valley']
    if (SRC/'headland-local.tif').exists():surveys.append('headland')
    src=resample(z.shape,surveys,64.,124.,pitch)
    r,g,b=[v.astype('f') for v in src[:,:,:3].transpose(2,0,1)]
    north,south,hill=margins(e,n)
    silt=np.clip((n-north)*.18,0.,1.)
    mat=material(src,np.stack([-z*2.-1.5,tracks(e,n),z,silt,np.full_like(z,99.)],axis=-1),
                 np.full((*z.shape,3),91,'u1'))[:,:,:3].astype('f')
    sediment=np.stack([.84*r+8.,.89*g+4.,.918*b+4.],axis=2)
    wet=smooth(south-2.,south+.5,n)*smooth(hill+.5,hill-2.,n)*smooth(1.56,.62,z)
    mat+=(sediment-mat)*wet[:,:,None]
    # The new southern apron is visible between the stream and the turf.
    # Reject glints and open water. Use a neutral local shoal colour as a
    # prior where the inpaint radius cannot reach either bank. A division
    # by near-zero support used to create a straight dark stripe here.
    bed=np.minimum(north-n,-apron(e,n))
    openwater=smooth(.24,1.9,bed)*smooth(.167,-.17,z)
    weight=(1.-openwater)*smooth(202.,184.,g)*(src[:,:,3]>250)
    tone=np.array([110.,97.,83.],dtype='f')
    # On the shore, retain the granular tonal structure of the survey.
    # Further under the water avoid bleeding the green meadow into sand.
    cue=np.clip(.54*(g-blur(g,14.))+.34*(g-112.),-25.,31.)
    prior=tone+cue[:,:,None]
    fine=blur(weight,13.)[:,:,None]
    fill=(blur(mat*weight[:,:,None],13.)+.092*prior)/(fine+.092)
    mat=fill+(mat-fill)*weight[:,:,None]
    frit=smooth(-1.6,.11,bed)*smooth(.53,.17,z)*smooth(198.,222.,e)
    mat+=frit[:,:,None]*(prior-mat)*.57
    out=np.dstack([np.clip(mat,14.,226.),np.rint(87.+168.*smooth(-.43,.52,z))]).astype('u1')
    return np.concatenate([out[-512:],out[:512]],axis=1)

def survey_margin(rgb):
    # Overlap between the footprint of the 2021 drone orthomosaic and
    # the older terrain. Compute this on the *outer* coverage polygon,
    # not from the holes left by people, gravel paths or water.
    h,w=rgb.shape[:2]
    ratio=8
    valid=cv2.resize(rgb[:,:,3],(w//ratio,h//ratio),interpolation=cv2.INTER_AREA)>183
    valid=cv2.morphologyEx(valid.astype('u1'),cv2.MORPH_CLOSE,np.ones((7,7),'u1'))
    width=cv2.distanceTransform(valid,cv2.DIST_L2,5)*np.float32(ratio*PITCH)
    # Vary the blending distance with broad colour patches. Never set
    # missing ground to the value of a clamped photographic edge.
    noise=cv2.resize(rgb[:,:,1],width.shape[::-1],interpolation=cv2.INTER_AREA).astype('f')
    noise=blur(noise,2.7)-blur(noise,11.)
    mix=smooth(.21,19.,width*np.clip(1.+noise*.012,.74,1.29))
    return cv2.resize(mix,(w,h),interpolation=cv2.INTER_LINEAR)

def build(base=None,*,layers=None,occlusion=None,output=None,clear_east=True):
    if base is None:base=np.asarray(Image.open(BASE).convert('RGB'))
    cv2.setNumThreads(4)
    d=support()
    assert d.shape[:2]==base.shape[:2]
    names=['coast']
    summit='cove' if (SRC/'cove-local.tif').exists() else 'upper'
    for k in ['valley','falls-probe','lower-probe','falls-check','lower-detail','lower',summit,'east-verge']:
        if (SRC/(k+'-local.tif')).exists():names.append(k)
    w=4096;h=3584
    if layers is not None:names=layers
    a=resample((h,w),names)
    # A small yellow-white return near the foot of the basalt is absent
    # in both ground views. Exclude it from *static* ground colour and
    # let the same local reconstruction handle it as other transient data.
    x=round((6.09-WEST)/PITCH)
    y=round((NORTH+19.51)/PITCH)
    window=a[y-19:y+19,x-19:x+19]
    rr,gg,bb=window[:,:,:3].astype('f').transpose(2,0,1)
    suspect=(rr>156.)&(gg>131.)&(bb<.81*gg)
    core=cv2.dilate(suspect.astype('u1'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    kept=(1.-core).astype('f')
    fill=blur(window[:,:,:3].astype('f')*kept[:,:,None],4.)/np.maximum(.01,blur(kept,4.))[:,:,None]
    window[core>0,:3]=np.rint(fill[core>0]).clip(0,255).astype('u1')
    if clear_east and 'east-verge' in names:
        from trail34.turning import mask
        mask(a,PITCH,WEST,NORTH)
    margin=survey_margin(a)
    rgb=cv2.resize(base,(w,h),interpolation=cv2.INTER_CUBIC)
    weight=cv2.resize(d,(w,h),interpolation=cv2.INTER_LINEAR)
    out=np.empty((4096,4096,4),np.uint8)
    for i in range(0,h,448):
        j=max(0,i-84);k=min(h,i+448+84)
        band=material(a[j:k],weight[j:k],rgb[j:k])
        dst=out[i:i+448]
        measured=band[i-j:i-j+448].astype('f')
        u=margin[i:i+448,:,None]
        dst[:,:,:3]=np.rint(rgb[i:i+448]*(1.-u)+measured[:,:,:3]*u)
        dst[:,:,3]=np.rint(63.+(measured[:,:,3]-63.)*u[:,:,0])
    # Occluded skylight at the soil contact. Compute from the same metres
    # as the geometry, so the shadows do not move over the grass on turns.
    from riparian import ambient
    shade=ambient(h,w,WEST,NORTH,PITCH) if occlusion is None else occlusion
    out[:h,:,:3]=np.rint(out[:h,:,:3]*shade[:,:,None]).astype('u1')
    out[3584:]=inlet_atlas()
    dst=WEB/'bank.webp' if output is None else Path(output)
    tex=Image.fromarray(out)
    tex.save(dst.with_suffix('.part.webp'),quality=90,method=5,alpha_quality=90)
    dst.with_suffix('.part.webp').replace(dst)
    print(dst.name,dst.stat().st_size,'direct or interpolated support',np.round(np.mean(out[:h,:,3]>183),4))
    return out
if __name__=='__main__':build()
