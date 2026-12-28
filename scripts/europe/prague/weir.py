"""Staroměstský jez. Picked on IPR's horizontal grid at the foam line."""
import numpy as np
import cv2

SEGMENTS=[((-159.8,279.45),(-52.3,217.35)),((-38.7,201.8),(95.6,129.35))]


def distance(x,z):
    (a,b),(c,d)=SEGMENTS[0]
    (e,f),(g,h)=SEGMENTS[1]
    west=b+(x-a)*(d-b)/(c-a)
    east=f+(x-e)*(h-f)/(g-e)
    return z-np.where(x<-51,west,np.where(x<-39,218.,east))


def head(x,z):
    step=np.clip((distance(x,z)+.84)/4.42,0,1)
    return .04+step*np.clip((x+171+.135*(z-315))/5,0,1)


def refine(tri):
    # Keep the two water levels separated at the weir and retain a coarser
    # surface on the flat reaches upstream and downstream.
    saved=[]
    while len(tri):
        x,y,z=tri.transpose(2,0,1)
        d=distance(x,z)
        near=(d.min(axis=1)<10)&(d.max(axis=1)>-7)
        lengths=np.linalg.norm(tri-tri[:,[1,2,0]],axis=2)
        pick=near&(lengths.max(axis=1)>1.45)
        saved.append(tri[~pick])
        keep=tri[pick]
        order=lengths[pick].argmax(axis=1)
        ids=(np.arange(3)[None,:]+order[:,None])%3
        a,b,c=keep[np.arange(len(keep))[:,None],ids].transpose(1,0,2)
        mid=(a+b)/2
        tri=np.concatenate([np.stack((a,mid,c),axis=1),np.stack((mid,b,c),axis=1)])
    water=np.concatenate(saved)
    water[:,:,1]=head(water[:,:,0],water[:,:,2])
    return water


def crest(pkg):
    from ortho import mosaic
    rect=(-175,113,110,295)
    rgb,_=mosaic(rect,.125,2)
    foam=np.zeros((400,2048,4),'u1')
    tris=[];coords=[]
    for j,(a,b) in enumerate(SEGMENTS):
        delta=np.subtract(b,a)
        length=np.linalg.norm(delta)
        n=np.array([-delta[1],delta[0]])/length
        def point(u,v):
            return np.array(a)+u[:,:,None]*delta+v[:,:,None]*n
        along,across=np.meshgrid(np.linspace(0,1,2048),np.linspace(-8.,7.,200))
        src=(point(along,across)-rect[:2])/.125-.5
        sample=cv2.remap(rgb,src.astype('f4'),None,cv2.INTER_LINEAR)
        brightness=sample.max(axis=2)
        fade=np.clip((np.minimum(across+8,7-across))/3,0,1)
        fade*=np.clip(np.minimum(along,1-along)*length/1.2,0,1)
        coverage=np.clip((brightness.astype('f4')-50)/55,0,1)
        opacity=fade*np.maximum(coverage,np.clip(.9-np.abs(across-2.)*.28,0,1))
        foam[j*200:(j+1)*200,:,:3]=sample
        foam[j*200:(j+1)*200,:,3]=np.uint8(opacity*255)
        u,v=np.meshgrid(np.linspace(0,1,74),np.linspace(-8.,7.,33))
        xz=point(u,v)
        x,z=xz.transpose(2,0,1)
        mesh=np.stack([x,head(x,z)+.093,z],axis=2)
        uv=np.stack([u,(v+8.)/30.+j*.5],axis=2)
        ids=np.arange(u.size).reshape(u.shape)
        indices=np.concatenate([np.stack((ids[:-1,:-1],ids[1:,:-1],ids[1:,1:]),axis=2),
                                np.stack((ids[:-1,:-1],ids[1:,1:],ids[:-1,1:]),axis=2)]).reshape(-1,3)
        tris.append(mesh.reshape(-1,3)[indices])
        coords.append(uv.reshape(-1,2)[indices])
    pkg.mesh('weir',np.concatenate(tris),np.concatenate(coords))
    pkg.image('weir',foam,88)
