"""Compare additional image marks against the actual compressed surface.
These marks never enter calibration.py. They are not new camera stations:
the two cameras and their model were registered against other marks on
the same photos. Do not interpret the differences as survey accuracy.
"""
import contextlib
import io
import json
import struct
import zlib
import numpy as np
from materials import OUT,HERE
from calibration import generate

# Key, source photograph + UV in the traced work image, frontal and
# southwest observations on the 720-px plates. Left/right are as seen
# on the front plate. The sign describes projection minus observation.
MARKS=[
    ('nose', 'ke83L', [388,168],[344,136],[367,163]),
    ('brooch','ke83L',[396,255],[349,181],[374,194]),
    ('hem','ke83L',[374,668],[350,364],[374,349]),
    ('boot.left','ke83L',[362,815],[340,420],[362,397]),
    ('boot.right','ke83L',[491,813],[403,420],[415,397]),
    ('theology.nose','ke48L',[116,70],[354,618],[405,565]),
    ('theology.book','ke48L',[210,135],[401,657],[452,599]),
    ('foil.left','arch',[-1],[337,552],[389,510]),
    ('foil.right','arch',[1],[370,550],None),
]


def texture_point(key,p,xyz,uv,faces):
    origin,width,rect={
        'ke83L':([10,10],[1097,2014],[168,48,592,830]),
        'ke48L':([1136,8],[490,654],[0,0,240,320]),
    }[key]
    start,end=np.array(rect).reshape(2,2)
    f=(uv-origin-.5)/(np.array(width)-1)
    pix=start+f*(end-start)
    chosen=faces[np.all(np.all((f[faces]>=-.001)&(f[faces]<=1.001),axis=-1),axis=1)]
    q=pix[chosen]
    qmask=np.all((q.min(1)<=p)&(q.max(1)>=p),axis=1)
    hits=[]
    for tri,t in zip(q[qmask],chosen[qmask]):
        a,b,c=tri
        mat=np.column_stack([b-a,c-a])
        if abs(np.linalg.det(mat))<1e-6:continue
        u,v=np.linalg.solve(mat,p-a)
        if min(1-u-v,u,v)<-.00001:continue
        hits.append(np.array([1-u-v,u,v])@xyz[t])
    if hits:return max(hits,key=lambda x:x[2]),0.
    delta=np.linalg.norm(pix-p,axis=1)
    idx=np.flatnonzero(delta<=np.min(delta)+.11)
    # At a seam use the front surface; all the marks above are visible
    # on it. UV has been quantized in the shipped data.
    i=idx[np.argmax(xyz[idx,2])]
    assert delta[i]<6,(key,p,delta[i])
    return xyz[i],float(delta[i])


def run():
    with contextlib.redirect_stdout(io.StringIO()):model,public,all_views=generate()
    assert public==json.loads((HERE/'views.json').read_text())
    assert model==json.loads((HERE/'model.json').read_text())
    blob=zlib.decompress((OUT/'figures.bin').read_bytes())
    n,triangles=struct.unpack_from('<II',blob)
    xyz=np.frombuffer(blob,'<i2',n*3,8).reshape(-1,3)/3000.
    uv=np.frombuffer(blob,'<u2',n*2,8+n*6).reshape(-1,2)/65535.
    uv=np.c_[uv[:,0]*4096,(1-uv[:,1])*2048]
    faces=np.frombuffer(blob,'<u2',triangles*3,8+n*10).reshape(-1,3)
    points=[]
    records=[]
    for label,kind,p,*_ in MARKS:
        if kind=='arch':
            # Centre of each open quatrefoil in pedestal.gable.
            local=np.array([p[0]*.503*.5,(3.805+3.873)/2+.309,(.891+model['dims']['canopy'])/2])
            dist=0.
        else:
            local,dist=texture_point(kind,p,xyz,uv,faces)
        points.append(local)
        records.append(dict(mark=label,source=kind,position=local.round(5).tolist(),
            workPixel=p if kind!='arch' else None,nearestPixel=round(dist,3)if kind!='arch'else None))
    c=np.cos(np.radians(model['bearing']))
    s=np.sin(np.radians(model['bearing']))
    world=np.array(points)@np.array([[c,0,s],[0,1,0],[-s,0,c]])+model['origin']
    report=dict(register=[dict(key=v['key'],size=v['size'],marked=v['marks'],rmsPx=v['rmsPx'])for v in all_views],
                vertices=n,triangles=triangles,extra=records,errors={})
    for i,view in enumerate(public):
        d=world-view['eye']
        fwd=np.subtract(view['target'],view['eye']);fwd/=np.linalg.norm(fwd)
        right=np.cross(fwd,view['up'])
        side=d@right
        size=np.float64(view['size'])
        focal=size[1]/2/np.tan(np.radians(view['fov']/2))
        predicted=size/2+np.c_[side,-d@view['up']]*focal/(d@fwd)[:,None]
        diffs=[]
        for row,mark,q in zip(records,MARKS,predicted):
            target=mark[3+i]
            if target is None:continue
            error=q-target
            norm=np.linalg.norm(error)
            row[view['key']]=dict(measured=target,projected=q.round(2).tolist(),distance=round(norm,3))
            diffs.append(norm)
        report['errors'][view['key']]=dict(n=len(diffs),median=round(float(np.median(diffs)),3),
            rms=round(float(np.mean(np.square(diffs))**.5),3),maximum=round(float(max(diffs)),3))
    return report


if __name__=='__main__':print(json.dumps(run(),ensure_ascii=False,indent=2))
