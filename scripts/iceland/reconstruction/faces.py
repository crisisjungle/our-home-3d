"""Generate the four oblique rock-band projections and a visibility field.

Each camera's z-buffer determines the first visible surface. Reject hidden
pixels and feather the surviving correspondence mask in ground metres.
A screen-space depth cut alone leaves sawteeth at the edge of a steep
foreshortened cliff when seen from the far side of the mountain.
"""
from pathlib import Path
import json
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt
from albedo import signals,ramp,terrain_poses,south_plates
from geo import Ground,ROOT
from depth import depth,frontal,visibility,centre
import columns
import apron
import crest_lines

SIZE=4096
# Source, input window, output window, relative confidence.
PLATES=[
    (82,(551,435,3121,2192),(0,0,4032,2160),1.48),
    (65,(470,349,3840,1310),(0,2168,2784,2792),.72),
    (94,(720,1184,3264,2298),(0,2800,1656,3476),.92),
    (97,(416,460,3344,1226),(0,3484,2384,4084),1.03)
]
# Atlas contains a metre-scale mask with four confidence channels. The
# nonzero alpha bias preserves the other three on premultiplying decoders.
MASK=(2816,2176,-350.,2260.,1280,1904)
def unit(t):return np.clip(t,0.,1.)
def bake():
    cv2.setNumThreads(4)
    web=ROOT/'web/iceland'
    srcs=terrain_poses()
    inputs={r['id']:r for r in srcs}
    out=np.full((SIZE,SIZE,4),127,np.uint8)
    out[:,:,3]=255
    info=[]
    x0,y0,west,north,width,height=MASK
    grid=Ground(details=True)
    G=grid.points(west+.5,west+width,north-height+.5,north,1.)[::-1].copy().astype(np.float32)
    big=grid.points(-485,1030,262,2395,1.)[::-1].copy().astype(np.float32)
    N=frontal(G)
    smooth=cv2.GaussianBlur(N,(0,0),5.2)
    N=.15*N+.85*smooth
    N/=np.maximum(.2,np.linalg.norm(N,axis=2,keepdims=True))
    weights=[]
    for k,(l,t,r,b),(x,y,X,Y),gain in PLATES:
        item=inputs[k]
        im=Image.open(item['file']).convert('RGB')
        projection=np.array(item['P'])
        if k in (82,94):
            # Calibrated on a 3840px preview. The registered native frame
            # resolves individual columns at the very top of a steep wall.
            fixed=next(e for e in south_plates() if e['id']==k) if k==82 else None
            raw=Image.open(fixed['file'] if fixed else f'refs/native/{k}.jpg').convert('RGB')
            sx,sy=raw.width/im.width,raw.height/im.height
            assert raw.size=={82:(5995,4001),94:(6016,4016)}[k]
            l,t,r,b=map(round,(l*sx,t*sy,r*sx,b*sy))
            projection=np.array(fixed['P']) if fixed else np.diag([sx,sy,1.])@projection
            im=raw
        if r>im.width or b>im.height:raise ValueError(f'Invalid crop {im.size}')
        w,h=X-x,Y-y
        a=im.crop((l,t,r,b)).resize((w,h),Image.Resampling.LANCZOS)
        T=np.array([[w/(r-l),0,-w*l/(r-l)],[0,h/(b-t),-h*t/(b-t)],[0,0,1.]])
        M=(T@projection).astype(np.float32)
        d=depth(big,M,w,h)
        raw=np.asarray(a,np.float32)/255.
        f=signals(raw,d,k)
        tone,herbs,weight=f.transpose(2,0,1)
        # A separate, small high-pass term isolates joints in columnar
        # basalt without pulling the broad luminance of clouds into the map.
        grey=raw[:,:,0]*.33+raw[:,:,1]*.5+raw[:,:,2]*.17
        high=np.log((grey+.085)/(cv2.GaussianBlur(grey,(0,0),2.35)+.085))
        relative=unit(tone*.66+.5)
        packed=np.stack([herbs,relative,unit(.5+high*.95)],-1)
        cover=d<6000.
        # Sky tone is absent even when a footprint grazes the silhouette.
        out[y:Y,x:X,:3]=np.uint8(255*np.where(cover[:,:,None],packed,.5))
        if not cover.any():raise ValueError(f'No coverage {k}')
        # Calculate visibility and a neighbourhood clearance at the exact
        # camera pose. Only confidence, never detail, is softened in ENU.
        wt,u,v=visibility(G,N,M,d,epsilon=10.,edge=37.)
        margin=cv2.distanceTransform(cover.astype(np.uint8),cv2.DIST_L2,3)
        inside=cv2.remap(margin,u-.5,v-.5,cv2.INTER_LINEAR)
        mask=ramp(.04 if k==82 else .06,.57 if k==82 else .79,wt)*ramp(4.,23.,inside)
        if k==82:
            # The low camera is the best observer of the broken front
            # edge. Increases in coverage at grazing incidence must be
            # accompanied by an angular filter during close flyovers.
            fuller=ramp(.003,.304,wt)*ramp(5.,21.,inside)
            mask+=ramp(220.,153.,G[:,:,2])*(fuller-mask)
        mask=cv2.GaussianBlur(mask,(0,0),3.7)*ramp(.038,.3,cv2.GaussianBlur(mask,(0,0),1.82))
        # Low exposures along the south road include foreground cars.
        if k==82:
            mask*=ramp(502.,585.,G[:,:,1])*ramp(18.,38.,G[:,:,2])
        weights.append(mask*gain)
        A=np.array([[1.,0.,x],[0.,-1.,SIZE-y],[0.,0.,1.]])@M
        A[0:2]*=1./SIZE
        A[:,0]*=-1
        A=A[:,[0,2,1,3]]
        info.append(dict(id=k,rows=A.round(9).tolist()))
        print(k,im.size,'mask',np.sum(mask>.13),flush=True)
    fields=np.stack(weights,-1)
    s=(fields**2).sum(2,keepdims=True)
    fields=(fields**2/np.maximum(.0001,s))*ramp(.018,.74,np.sqrt(s))
    fields[:,:,-1]=.25+.75*fields[:,:,-1]
    out[y0:y0+height,x0:x0+width,:]=np.uint8(np.rint(255.*unit(fields)))
    region=[west,north,x0,SIZE-y0]
    desc=dict(plates=info,origin=region,size=SIZE,width=width,height=height,
              columns=columns.pack(out),apron=apron.pack(out),crest=crest_lines.pack(out,grid))
    dst=web/'faces.webp'
    im=Image.fromarray(out)
    im.save(dst.with_suffix('.part.webp'),quality=93,method=5,exact=True)
    dst.with_suffix('.part.webp').replace(dst)
    im.thumbnail((790,790))
    im.convert('RGB').save('work/faces.jpg',quality=91)
    (web/'faces.json').write_text(json.dumps(desc,separators=(',',':'))+'\n')
    print(dst,dst.stat().st_size)
if __name__=='__main__':bake()
