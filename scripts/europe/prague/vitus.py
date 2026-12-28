"""Registered exterior details of Prague's St. Vitus Cathedral (IPR 70215).

The control coordinates are readings from orthographic projections of the
2023 IPR depth mesh and from three geolocated photographs. Map the pictures
onto the original triangles. Do not generate silhouette from a photograph.
"""
from pathlib import Path
import cv2
import numpy as np
from sources import request

# The survey centres of the two western spires define the church axes.
DIRECTION=np.arctan2(-7.68,20.40)
FRONT=np.array([np.cos(DIRECTION),0.,np.sin(DIRECTION)])
SIDE=np.array([-np.sin(DIRECTION),0.,np.cos(DIRECTION)])
BASE=np.array([-832.24,0.,-467.56])
IMAGES={
    31:('1619551535571-0819ee554a42',1550,2322,91,581,870),
    22:('1558370142-c90d11872930',1900,2920,92,566,870),
    6:('1571464691127-cc858dfc055d',2100,1575,91,1100,825),
}


def local(xyz):
    p=xyz-BASE
    return p@FRONT,p[:,:,1],p@SIDE


def photograph(i):
    name,w,h,quality,preview_w,preview_h=IMAGES[i]
    file=Path('refs/vitus')/f'{i}-{w}.jpg'
    if not file.exists():
        file.parent.mkdir(exist_ok=True,parents=True)
        url=f'https://images.unsplash.com/photo-{name}?fm=jpg&w={w}&q={quality}'
        file.write_bytes(request(url))
    a=cv2.imread(str(file))
    if a is None or a.shape[:2]!=(h,w):
        raise ValueError(f'St Vitus photograph {i} changed. Review the measurements.')
    return a,np.array([w/preview_w,h/preview_h])


def open_portal(triangles):
    """Remove the flat municipal infill only across the measured west recess."""
    x,y,z=local(triangles)
    cut=(x.max(axis=1)<-4.)&(z.min(axis=1)<-5.)&(z.max(axis=1)>5.)&(y.min(axis=1)<74.)
    if cut.sum()!=2:raise ValueError('Recheck the outline of the west wall')
    add=[]
    for tri,q in zip(triangles[cut],z[cut]):
        for sign,limit in [(-1,-4.19),(1,4.03)]:
            clip=[]
            for j in range(3):
                k=(j+1)%3
                a=(q[j]-limit)*sign>=0
                b=(q[k]-limit)*sign>=0
                if a:clip.append(tri[j])
                if a!=b:
                    t=(limit-q[j])/(q[k]-q[j])
                    clip.append(tri[j]+(tri[k]-tri[j])*t)
            for j in range(2,len(clip)):add.append([clip[0],clip[j-1],clip[j]])
    return np.concatenate([triangles[~cut],np.array(add)])


def threshold():
    # (lateral, depth) of the surveyed reveal around Y=76.0. The 2023 photo
    # mesh ends near the floor. Extend this observed section to the DTM.
    profile=[(-4.19,-4.75),(-4.19,-5.47),(-3.75,-5.32),(-3.1,-4.95),
             (-2.68,-4.31),(-2.27,-3.87),(-2.02,-3.65),(-.44,-3.65),
             (-.3,-4.08),(.17,-4.08),(.27,-3.65),(1.92,-3.65),
             (2.15,-3.88),(2.48,-4.28),(2.94,-4.94),(3.53,-5.34),
             (4.03,-5.55),(4.03,-4.82)]
    q=np.array([BASE+FRONT*x+SIDE*z for z,x in profile])
    # Upper edge overlaps the adjoining scan by 0.4 m.
    upper=q+[0.,75.,0.]
    lower=q+[0.,72.45,0.]
    faces=[]
    for j in range(1,len(q)):
        faces.extend([[lower[j-1],lower[j],upper[j]],[lower[j-1],upper[j],upper[j-1]]])
    return np.array(faces)


def fit(control):
    rows=np.array(control,'f8')
    return cv2.findHomography(rows[:,:2],rows[:,2:],method=0)[0]


def transform(q,H):
    rows=np.concatenate((q,np.ones((*q.shape[:2],1))),axis=2)@H.T
    return rows[:,:,:2]/rows[:,:,2:]


def patch(result,owner,selection,image,H,amount,extra=None):
    raw,scale=photograph(image)
    pieces=[]
    for i,(original,p,uv,g) in enumerate(result):
        if not np.any(g==owner):continue
        keep,q=selection(*local(p))
        target=transform(q,H)*scale
        keep&=(g==owner)
        keep&=(target.min(axis=(1,2))>2)&(target.max(axis=1)<raw.shape[1::-1]-np.array([2,2])).all(axis=1)
        if not keep.any():continue
        pieces.append((p[keep],target[keep]))
        result[i]=original,p[~keep],uv[~keep],g[~keep]
    if extra is not None:
        _,q=selection(*local(extra))
        # The threshold beneath the door is partly below the observed grade.
        coords=transform(q,H)*scale
        pieces.append((extra,np.clip(coords,[2.,2.],np.array(raw.shape[1::-1])-2)))
    if not pieces:raise ValueError('No St Vitus triangles at a registered facade')
    geom=np.concatenate([a for a,b in pieces])
    coords=np.concatenate([b for a,b in pieces])
    x0,y0=np.maximum(np.floor(coords.min(axis=(0,1))).astype(int)-4,0)
    x1,y1=np.minimum(np.ceil(coords.max(axis=(0,1))).astype(int)+4,raw.shape[1::-1])
    original=np.clip(raw[y0:y1,x0:x1].astype('f4')*amount,0,255).astype('u1')
    print('St Vitus',image,len(geom),'triangles',original.shape[1::-1],flush=True)
    result.append((original,geom,coords-[x0,y0],np.full(len(geom),owner)))


def register(result,owner):
    # Measure the original western elevation at 34 px/m for the door and
    # 24 px/m for the rose. 7.4 px/m covers the whole southern elevation.
    def portal(x,y,z):
        q=np.stack([512.+34*z,(89.-y)*34],axis=2)
        u,v=q.mean(axis=1).T
        keep=(x.mean(axis=1)<-2.8)&(v>129)&(v<540)&(np.abs(u-509)<np.minimum(138.,39.+(v-128)*.91))
        return keep,q
    patch(result,owner,portal,31,fit([
        [438,358,151,455],[582,358,434,455],[438,530,151,797],[582,530,434,797],
        [510,222,289,186],[448,294,166,330],[570,294,410,330],
        [511,137,289,17]]),[.56,.565,.575],extra=threshold())

    def rose(x,y,z):
        q=np.stack([512.+24*z,(112.-y)*24],axis=2)
        u,v=q.mean(axis=1).T
        return (x.mean(axis=1)<-2.8)&(v>82)&(v<508)&(u>367)&(u<655),q
    patch(result,owner,rose,22,fit([
        [373,361,117,436],[647,361,446,436],[510,226,281,329],[510,495,281,566],
        [510,143,281,271],[375,493,106,566],[645,493,455,566],
        [510,359,281,437]]),[.72,.76,.77])

    def clock(x,y,z):
        q=np.stack([(x+10.)*7.4,(149.-y)*7.4],axis=2)
        u,v=q.mean(axis=1).T
        return (z.mean(axis=1)>25.)&(u>334)&(u<391)&(v>139)&(v<437),q
    patch(result,owner,clock,6,fit([
        [338,137,567,134],[387,137,622,134],[362,214,591,204],
        [347,215,576,204],[377,215,606,204],[341,286,570,271],
        [385,286,616,271],[345,407,576,380],[380,407,611,380],
        [337,433,562,402],[387,433,629,402]]),[.93,.94,.95])

    def tracery(x,y,z):
        q=np.stack([(x+10.)*7.4,(149.-y)*7.4],axis=2)
        u,v=q.mean(axis=1).T
        return (z.mean(axis=1)>25.)&(u>417)&(u<507)&(v>290)&(v<444),q
    patch(result,owner,tracery,6,fit([
        [423,437,658,406],[502,437,742,406],[462,305,696,293],
        [423,327,659,312],[502,327,734,312]]),[.83,.87,.9])

    def gold_gate(x,y,z):
        q=np.stack([(x+10.)*7.4,(149.-y)*7.4],axis=2)
        u,v=q.mean(axis=1).T
        return (z.mean(axis=1)>29.)&(u>414)&(u<509)&(v>451)&(v<539),q
    patch(result,owner,gold_gate,6,fit([
        [418,456,666,426],[505,456,778,426],[418,531,673,525],[505,531,787,525],
        [432,496,688,479],[462,494,724,477],[492,496,759,479]]),[.93,.95,.96])
    result[:]=[item for item in result if len(item[1])]
