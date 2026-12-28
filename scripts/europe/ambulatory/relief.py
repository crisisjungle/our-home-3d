#!/usr/bin/env python3
"""Multiview texture and stepped height field for both vestry portals.
Local x faces right (increasing easting on the northern wall). Build
after vestry.py, vestryRestored.py and vestrySweep.py. Moulding profiles
follow the rectified photographs. Sparse samples may move a radial
section by a few cm; the reverse faces are not surveyed.
"""
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
from pathlib import Path
import json
import cv2 as cv
from PIL import Image
from plates import image, out, here

survey=json.loads((here/'vestry.json').read_text())
def remap(key,x,y,d):
    pose=survey[0 if key<150 else 1]['frames'][str(key)]
    a=image('da'+str(key))
    R=np.array(pose['basis'],np.float32).reshape(3,3)
    i=x-pose['centre'][0];j=y-pose['centre'][1];v=d-pose['centre'][2]
    dot=lambda r:i*r[0]+j*r[1]+v*r[2]
    z=dot(R[2])
    u=-dot(R[0])/z;b=dot(R[1])/z
    ox,oy,k=pose['lens']
    f=pose['f']*(1+k*(u*u+b*b))
    u=(u*f+pose['width']/2+ox)*a.shape[1]/pose['width']
    b=(b*f+pose['height']/2+oy)*a.shape[0]/pose['height']
    def inside(v,s):return np.clip((np.minimum(v,s-v)-3.)/18.,0.,1.)
    raw=cv.remap(a,u.astype('f'),b.astype('f'),cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    return raw.astype('f'),np.minimum(inside(u,a.shape[1]),inside(b,a.shape[0]))
def fade(a,b,t):
    f=np.clip((t-a)/(b-a),0.,1.)
    return f*f*(3-2*f)
def colours(x,y,Z=None):
    def sample(idx,d):
        if Z is not None:d=d+np.clip(Z-d,-.058,.058)*.784
        return remap(idx,x,y,d)
    def merge(a,b,t):return a+(b-a)*t[:,:,None]
    a,_=sample(127,.219)
    b,t=sample(128,.198)
    b=b*[.99,.984,.938]
    a=merge(a,b,t*fade(3.82,4.26,y)*fade(6.12,5.74,y)*fade(.657,.49,abs(x)))
    del b
    a*=(1.+.584*fade(3.76,6.7,y))[:,:,None]
    d=.19+fade(.526,.801,abs(x))*.081
    c,t=sample(129,d)
    a=merge(a,c,t*fade(3.592,3.497,y)*fade(2.013,2.138,y))
    b,t=sample(130,.177)
    a=merge(a,b,t*fade(2.46,2.3,y)*fade(.566,.47,abs(x)))
    return np.uint8(np.clip(a*1.018+[1.,1.,.5],0,255))
def curve(x,*pairs):
    xp,fp=zip(*pairs)
    return np.interp(x,xp,fp)
def bell(t,w):return np.exp(-np.clip((t/w)**2,0,75))
def sculptN(x,y):
    a=abs(x)
    # Five prophet heads inside the arch, twelve small quatrefoils
    # outside. Their bosses have distinct depth; backs are supported
    # by the ashlar even on a shallow diagonal view.
    frame=.173+.062*fade(.522,.826,a)+.046*bell(a-.99,.051)
    h=frame+.019*bell(y-2.367,.017)+.018*bell(y-2.423,.015)
    h+=.044*bell(a-.37*np.round(a/.37),.065)*bell(y-2.19,.084)
    r=np.hypot(x,y-2.478)
    rad=np.abs(np.arctan2(x,y-2.478))
    saints=.055*bell(a-.258*np.round(a/.258),.136)*bell(y-2.7,.26)
    h=np.where(y>2.483,.131+saints+.138*fade(.48,.564,r)+.035*bell(r-.535,.023)
        +.063*bell(r-.709,.124)*bell(rad-.597*np.round(rad/.597),.154)
        +.028*bell(r-.946,.076)*bell(rad-(np.floor(rad/.265)+.5)*.265,.075)
        +.06*bell(r-1.065,.038)-.104*fade(1.097,1.182,r),h)
    h=np.where(y>3.536,.25+.119*fade(.55,.666,a)+.04*bell(a-.69,.055)+.02*bell(y-3.559,.024),h)
    h=np.where(y>3.919,.182+.149*fade(.38,.456,a)+.03*bell(y-3.96,.04),h)
    h+=.136*bell(y-4.236,.035)
    h+=.14*bell(x,.189)*bell(y-4.85,.574)+.102*bell(a-.326,.132)*bell(y-4.844,.49)
    h+=.046*bell(y-(5.22+.563*np.sqrt(np.maximum(0,1-(x/.507)**2))),.045)*fade(.6,.55,a)
    h+=.046*bell(np.hypot(x,y-6.041)-.203,.036)
    c=curve(y,[3.54,1.052],[3.889,1.147],[3.99,1.056],[5.24,1.038],[5.378,1.026],[5.737,.56],[6.96,.329],[8.47,.116],[9.08,.086])
    bud=curve(y,[6.52,.33],[7.,.312],[7.46,.265],[8.,.194],[8.44,.133],[8.758,.096])
    c=np.where(y>6.46,bud,c)
    for j,w in enumerate([.47,.437,.399,.34,.294,.254]):
        c+=fade(.117,.058,abs(y-(6.53+.458*j)))*.112
    c+=.116*bell(y-8.91,.181)
    mask=(a<c)&(y<9.175)
    h=np.where(y>5.957,.118+.129*fade(c-.105,c-.02,a)+.089*bell(x,.067),h)
    for centre,apex,width in [(.657,6.765,.101),(.947,7.822,.114),(.598,8.441,.096)]:
        w=width*curve(y,[4.8,1.44],[5.421,1.25],[apex-.64,.678],[apex-.191,.78],[apex-.083,1.32],[apex,.26])
        q=np.abs((a-centre)/w)
        lamp=(q<1)&(y<apex)&(y>3.796)
        mask|=lamp
        h=np.where(lamp,.266+.118*np.sqrt(np.maximum(0,1-q*q))+.021*bell(y-apex+.22,.064),h)
    return h,mask
def carve(key,im,l,b,r,t,W,H):
    x,y=np.meshgrid(np.linspace(l,r,W),np.linspace(b,t,H))
    depth,mask=sculptN(x,y)
    # Blend the registered depth points at short range only. Reject
    # oblique and inconsistent measurements, then follow the profile.
    samples=np.loadtxt(here/('relief'+key+'.csv'),delimiter=',')
    u,v,d,err,views,delta=samples.T
    col=np.int32((W-1)*(u-l)/(r-l)+.5)
    row=np.int32((H-1)*(v-b)/(t-b)+.5)
    dist=np.zeros((H,W))
    errSum=np.zeros((H,W))
    for i,j,z,q,num,a in zip(row,col,d,err,views,delta):
        if 0<=i<H and 0<=j<W and mask[i,j] and q<3.72 and abs(z-depth[i,j])<.133:
            w=(min(.35,a)/.235)**1.2*np.exp(-q*q/8.)*(num-1)
            dist[i,j]+=w
            errSum[i,j]+=(z-depth[i,j])*w
    smooth=lambda a:gaussian_filter(a,2.45)
    depth+=np.clip(smooth(errSum)/(.016+smooth(dist)),-.066,.066)
    # Small-scale chisel marks only; no luminance to absolute height.
    light=cv.resize(cv.cvtColor(im,cv.COLOR_RGB2GRAY),(W,H),interpolation=cv.INTER_AREA)[::-1].astype('f')
    ridges=np.clip((light-gaussian_filter(light,1.8))*.00039,-.026,.026)
    depth=np.where(mask,np.maximum(.061,depth+ridges),0.)
    return np.uint8(np.clip(np.rint(depth*400),0,255))

def build():
    import vestrySurface as restored
    rects=[
     ('N',-1.21,2.024,1.21,9.229,961,2861,179,461)
    ]
    width,height=2392,3016
    data={}
    atlas=np.full((height,width,3),122,dtype=np.uint8)
    offset=12
    buf=bytearray()
    for side,l,b,r,t,w,h,X,Y in rects:
        u,v=np.meshgrid(np.linspace(l,r,w,dtype='f'),np.linspace(t,b,h,dtype='f'))
        strips=[]
        for i in range(0,h,240):
            strips.append(colours(u[i:i+240],v[i:i+240]))
        raw=np.concatenate(strips,axis=0)
        d=carve(side,raw,l,b,r,t,X,Y)
        data[side]=dict(l=l,b=b,r=r,t=t,W=X,H=Y,offset=len(buf),
            uv=[offset/width,1-(12+h)/height,w/width,h/height])
        coarse=np.where(d>.5,d.astype('f')/400.,.22)
        layers=cv.resize(cv.GaussianBlur(coarse[::-1],(0,0),1.16),(w,h),interpolation=cv.INTER_CUBIC)
        for i in range(0,h,240):
            raw[i:i+240]=colours(u[i:i+240],v[i:i+240],layers[i:i+240])
        buf.extend(d.tobytes())
        atlas[:h+24,offset-12:offset+w+12]=np.pad(raw,((12,12),(12,12),(0,0)),mode='edge')
        offset+=w+24
        print(side,np.count_nonzero(d),int(d.max()))
    w,h,X,Y=1375,2989,249,381
    raw,d=restored.bake(w,h,X,Y)
    data['S']=dict(l=restored.l,b=restored.b,r=restored.r,t=restored.top,W=X,H=Y,
        offset=len(buf),uv=[offset/width,1-(12+h)/height,w/width,h/height],
        top=restored.t,plane=restored.D0,eye=restored.P[:3].tolist(),
        lens=restored.P[6:].tolist(),basis=np.round(restored.matrix(restored.P).T.ravel(),9).tolist())
    buf.extend(d.tobytes())
    atlas[:h+24,offset-12:offset+w+12]=np.pad(raw,((12,12),(12,12),(0,0)),mode='edge')
    print('S',np.count_nonzero(d),int(d.max()))
    (out/'vestry.bin').write_bytes(buf)
    (out/'vestry.json').write_text(json.dumps(data,indent=2)+'\n')
    Image.fromarray(atlas).save(out/'vestry.webp',quality=93,method=6)
if __name__=='__main__':build()
