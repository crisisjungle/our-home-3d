"""Register the Týn west gable in W.Rebel's frontal photograph (CC BY 3.0).

The source is a view from the Old Town Hall. It reveals the gilded Madonna,
tracery and west windows hidden in shade in the 2023 oblique survey. Project
the measured central patch onto existing scan triangles, preserving depth,
sides and roof. No new silhouette or element is drawn.
"""
from pathlib import Path
import cv2
import numpy as np
from sources import request

IMAGE=('https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/'
       'Church_of_Our_Lady_in_front_of_T%C3%BDn.jpg/'
       '960px-Church_of_Our_Lady_in_front_of_T%C3%BDn.jpg')


def exposure():
    path=Path('refs/tyn/0.jpg')
    if not path.exists():
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(request(IMAGE))
    im=cv2.imread(str(path))
    if im is None or im.shape[:2]!=(1445,960):
        raise ValueError('The Týn reference photograph changed. Review the control points.')
    # Trace a conservative selection entirely inside the facade, excluding
    # the winter sky and the painted houses in front of the church.
    controls=[(225,1229),(227,1023),(230,975),(244,948),(234,910),(250,899),
              (250,705),(239,680),(238,662),(408,662),(407,688),
              (397,704),(400,836),(421,790),(437,742),(452,704),
              (461,689),(482,740),(501,789),(520,839),(531,870),
              (541,870),(540,694),(524,660),(524,648),(708,648),
              (710,676),(697,694),(699,892),(705,911),(692,957),
              (689,1023),(680,1124),(557,1128),(546,1168),
              (529,1170),(526,1195),(484,1232)]
    mask=np.zeros(im.shape[:2],'u1')
    cv2.fillPoly(mask,[np.array(controls,'i4')],255)
    alpha=cv2.GaussianBlur(mask,(13,13),2.4).astype('f4')/255.
    y=np.arange(len(alpha))[:,None]
    alpha*=np.clip((1239.-y)/76.,0,1)
    alpha*=np.clip((y-650.)/38.,0,1)
    corrected=np.clip(im.astype('f4')*[.733,.733,.74]+1.,0,255)
    return np.dstack((corrected,alpha))


def register(charts,owner):
    image=exposure()
    a=np.arctan(.30)
    n=0
    for original,p,uv,g in charts:
        if not np.any(g==owner):continue
        x,y,z=p.transpose(2,0,1)
        lateral=(x-781.8)*np.sin(a)+(z+128.75)*np.cos(a)
        west=(z+128.75)*np.sin(a)-(x-781.8)*np.cos(a)
        keep=((g==owner)&(west.mean(axis=1)>3.42)&(west.mean(axis=1)<6.1)&
              (np.abs(lateral.mean(axis=1))<15.6)&(y.max(axis=1)>20.)&(y.min(axis=1)<59.5))
        # Observed ledges, Y=57.0 and 43.0 m, are rows 681 and 903.
        # The west walls span lateral -14.3 to +15.0, columns 245 to 694.
        sx=461.+lateral*15.35+(west-4.4)*.75
        sy=1583.8-15.84*y-.24*lateral
        coords=np.stack((sx,sy),axis=-1)
        h,w=original.shape[:2]
        for i in np.flatnonzero(keep):
            q=uv[i]-.5
            left,top=np.floor(q.min(axis=0)).astype(int).clip(0)
            r,b=np.minimum([w,h],np.ceil(q.max(axis=0)).astype(int)+1)
            if r<=left or b<=top:continue
            dest=q-[left,top]
            source=coords[i]
            transform=cv2.getAffineTransform(np.float32(dest),np.float32(source))
            patch=cv2.warpAffine(image,transform,(r-left,b-top),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
            mask=np.zeros((b-top,r-left),'u1')
            cv2.fillConvexPoly(mask,np.rint(dest*64).astype('i4'),1,shift=6)
            alpha=patch[:,:,3]*mask*.91
            if not alpha.any():continue
            tile=original[top:b,left:r]
            tile[:]=np.clip(tile*(1.-alpha[:,:,None])+patch[:,:,:3]*alpha[:,:,None],0,255)
            n+=1
    print('Týn west, triangles',n,flush=True)


def lower(image,page,p,group,owner,mapping):
    """The public building model supplies the west nave below Y=35 m."""
    ids=mapping['ids']
    use=(mapping['pages']==page)&(group[ids]==owner)
    if not use.any():return
    triangles=p[ids[use]]
    uv=mapping['uv'][use]*image.shape[1::-1]
    register([(image,triangles,uv,group[ids[use]])],owner)
