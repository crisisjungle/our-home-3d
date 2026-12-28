"""Reproject the two IPR surveys onto the original six roof envelopes.

Use one compact world-registered texture to retain repairs and gutters.
The high-frequency tile course is a small plane-rectified reference from
V90. Only red ceramic on an inclined surface receives that second pass.
"""
from functools import lru_cache
import json
import zlib
import cv2
import numpy as np
from storch_register import WIDTH,WEB,IDS,axes,world,source
from storch_ipr import read,FRONT,pixel,air_pixel

# Also in web/europe/prague/storch/mask.js
MIN=[28.14,27.11,26.61,25.707,23.61,25.234]
LENGTH=[12.93,18.256,22.603,18.237,10.976,24.244]
X,Z,W,H=701.,-86.,85.,44.
PPM=24.
 
@lru_cache(maxsize=2)
def triangles(key):
    raw=zlib.decompress((WEB.parent/'data/city.bin').read_bytes())
    n=int.from_bytes(raw[:4],'little')
    hdr=json.loads(raw[4:4+n])
    item=hdr['meshes'][key]
    def unpack(name,dtype,count):
        return np.frombuffer(raw,dtype,count=count,offset=((n+7)&~3)+item[name])
    pos=unpack('pos','<i2',3*item['count']).reshape(3,-1).cumsum(1,dtype=np.int16).T
    ind=unpack('ind','<u4',item['length']).cumsum(dtype='u4').reshape(-1,3)
    tri=pos[ind]/[item['scale'],100,item['scale']]
    if 'owner' not in item:return tri,None
    owners=unpack('owner','<u2',len(ind))
    owner_keys=np.array([q[0] for q in hdr['features']])
    labels=np.full(len(ind),-1,'i1')
    for i,key in enumerate(IDS):
        k=np.where(owner_keys==key)[0]
        if len(k)!=1:raise ValueError('Check municipal owner '+key)
        labels[owners==k[0]]=i
    return tri,labels

def local(i,t):
    a,b,d=axes(i)
    q=t[...,::2]-a
    return np.stack([q@b,t[...,1],-q@d],axis=-1)

def revised(i,q):
    # The 2009 representation kept a 7.69 m long flat return to the
    # ridge. Its end projects as a large spurious wall in V90.
    v=local(i,q)
    if i==0:
        q=q.copy()
        fixed=(abs(v[:,2]-12.03)<.015)&(abs(v[:,1]-34.57)<.015)
        q[fixed]=world(0,-.32,30.285,-12.03)
    if i==1:
        q=q.copy()
        h=v[:,1]
        q[:,1]+=np.where((h>35.),.078,np.where((abs(h-30.36)<.025)&(v[:,0]+.1619*v[:,2]>9.8),.399,0.))
    return q

def envelope():
    tri,owners=triangles('roofs')
    for i in range(len(IDS)):
        count=0
        for q in tri[owners==i]:
            v=local(i,q)
            u,h,t=v.T
            n=np.cross(q[1]-q[0],q[2]-q[0])
            if h.min()<=MIN[i] or t.min()<-.254 or t.max()>LENGTH[i]:continue
            if abs(n[1])<=np.linalg.norm(n)*.106:continue
            assert min(q[:,0])>X and max(q[:,0])<X+W and min(q[:,2])>Z and max(q[:,2])<Z+H
            yield i,revised(i,q)
            count+=1
        print(IDS[i],count,'faces')

def terrain(faces,x0,z0,nx,nz,scale,lo=-99.):
    h=np.full((nz,nx),lo,'f4')
    owner=np.full(h.shape,-1,'i1')
    for i,q in faces:
        xy=(q[:,::2]-[x0,z0])*scale-.5
        start=np.maximum(np.int32(np.floor(xy.min(0))),0)
        end=np.minimum(np.int32(np.ceil(xy.max(0)))+1,[nx,nz])
        if np.any(start>=end):continue
        c,r=start
        a,b=end
        mask=np.zeros((b-r,a-c),'u1')
        cv2.fillConvexPoly(mask,np.round(1024*(xy-start)).astype('i4'),1,shift=10)
        rr,cc=np.where(mask>0)
        rr+=r
        cc+=c
        n=np.cross(q[1]-q[0],q[2]-q[0])
        if abs(n[1])<1.e-7:continue
        ht=q[0,1]-((cc-xy[0,0])*n[0]+(rr-xy[0,1])*n[2])/(scale*n[1])
        draw=ht>h[rr,cc]
        h[rr[draw],cc[draw]]=ht[draw]
        owner[rr[draw],cc[draw]]=i
    return h,owner

def tile():
    # V90 1920×2880, central part of the west pitch on 551. Median
    # displacement of the ridges and stagger from normalized luminance
    # correlation at (695,2340)–(1265,2555) is (19,-1), (5,28) px.
    # An 18 by 6 patch avoids the two dormers and mast shadows.
    im=source(90)
    r,c=np.indices((192,384),'f4')
    u,v=(c+.5)/384.,(r+.5)/192.
    coord=np.stack([718+336.23*u+32.47*v,2377.4-19.56*u+168.8*v],axis=-1)
    tile=cv2.remap(im,coord,None,cv2.INTER_LANCZOS4)
    lum=cv2.cvtColor(tile,cv2.COLOR_BGR2GRAY).astype('f4')
    unit=lum/np.maximum(1.,cv2.GaussianBlur(lum,(0,0),21.5))
    # Center mips on neutral, preserving the roll of the clay edges.
    unit=np.clip(unit,.385,1.517)
    shade=np.uint8(np.clip(127.5*unit/unit.mean()+.5,0,255))
    cv2.imwrite(str(WEB/'courses.webp'),shade,[cv2.IMWRITE_WEBP_QUALITY,95])
    cv2.imwrite(str(FRONT/'tile.jpg'),tile,[1,97])

def raised(height,roof):
    # One surface occludes the east side of the ridge at 550 and
    # projects on the same point as the tall grey object in the later
    # ortho. Keep its sampled outline. The two dates do not identify
    # the equipment reliably enough to add a flue or window there.
    fields=[]
    for i,u0,t0,w,h,step in [(2,7.89,1.085,19,21,.109)]:
        u,t=np.meshgrid(u0+np.arange(w)*step,t0+np.arange(h)*step)
        q=world(i,u,0,-t)
        current=cv2.remap(roof,np.float32((q[...,::2]-[X,Z])*PPM-.5),None,cv2.INTER_LINEAR)
        surveyed=cv2.remap(height,pixel(q[...,0],q[...,2]),None,cv2.INTER_LINEAR)
        good=surveyed>current+.109
        # Extend under the sloped sheet at the edge of the projection.
        good[[0,-1],:]=False
        good[:,[0,-1]]=False
        top=np.where(good,surveyed,current-.107)
        assert good.sum()>125 and 32.22<top.max()<32.72
        fields.append([i,u0,t0,step,np.int32(np.rint(1000.*top)).tolist()])
        print('raised patch',IDS[i],int(good.sum()),'of',w*h,'surveyed',round(float(top.max()),3))
    (WEB/'relief.js').write_text('// Generated by scripts/europe/prague/storch_roof.py. Millimetres.\n'
        +'export const raised='+json.dumps(fields,separators=(',',':'))+'\n')

def maps():
    earlier,height=read()
    now=cv2.imread(str(FRONT/'aerial26.png'))
    nx,nz=round(W*PPM),round(H*PPM)
    roof,house=terrain(envelope(),X,Z,nx,nz,PPM)
    row,col=np.indices(roof.shape,'f4')
    x,z=(col+.5)/PPM+X,(row+.5)/PPM+Z
    def remap(im,uv):return cv2.remap(im,uv,None,cv2.INTER_LINEAR)
    uv=pixel(x,z)
    old=remap(earlier,uv).astype('f4')
    surface=remap(height,uv)
    # Avoid carrying temporary scaffolds and stacked roof materials at
    # 553 onto the new roof. Use the actual ramp in the cadastral mesh.
    offset=np.where(house==5,.17,np.clip(surface-roof,-.22,.86))
    modern=remap(now,air_pixel(x,roof+offset,z)).astype('f4')
    # Blend out the strongest baked shadows where the other survey has
    # sunlight and unimpaired clay. Retain the contemporary metalwork.
    b,g,r=cv2.split(modern)
    clay=np.clip((r-b-9.)/37.,0.,1.)
    dark=np.clip((146.-r)*.012,0.,1.)
    normal=modern+(dark*clay)[...,None]*[16.,22.,45.]
    b0,g0,r0=cv2.split(old)
    lit=np.clip((r0-g0-21.)*.031,0.,1.)*np.clip((r0-92.)*.021,0.,1.)
    valid=np.clip((.998-np.abs(surface-roof))*2.4,0.,1.)
    mix=lit*valid*clay*dark*.754
    mix[house==5]=0.
    out=normal+(old-normal)*mix[...,None]
    # The western chimney hides the same tile field in the two
    # surveys. Remove its previous footprint from the base colour so
    # the actual flashing does not leave a ghost outline beside it.
    def rect(i,l,r,a,b):
        o,d,n=axes(i)
        u=(x-o[0])*d[0]+(z-o[1])*d[1]
        depth=-(x-o[0])*n[0]-(z-o[1])*n[1]
        return (house==i)&(u>l)&(u<r)&(depth>a)&(depth<b)
    clear=rect(1,5.268,7.997,9.338,12.652)
    good=rect(1,7.99,8.786,7.091,9.45)
    out[clear]=np.median(out[good],axis=0)
    # The modern survey projects the sunlit parapet onto one thin
    # pitch edge. The reference shows tile up to the flashing.
    colour=np.median(out[good],axis=0)
    cover=rect(1,6.993,10.36,0.,1.479)
    out[cover]=colour
    cover=rect(1,6.51,7.924,9.091,12.29)
    out[cover]=colour
    # East slope of 550. The 2023 view is sunlit. The other year
    # contains the shadows of 551's three roof penetrations along
    # that same pitch. Retain its valley flashing and the 2023 clay.
    o,d,n=axes(2)
    t=-((x-o[0])*n[0]+(z-o[1])*n[1])
    a=(x-o[0])*d[0]+(z-o[1])*d[1]+.229*t
    east=(house==2)&(a>1.72)&(a<6.765)&(t>.766)&(t<19.619)
    clay=old[...,2]-old[...,1]
    use=east&(clay>26.)&(old[...,2]>119.)
    out[use]=old[use]*np.array([.879,.883,.834])
    other=east&~use&(a>2.39)&(out[...,2]<85.)
    out[other]=.324*out[other]+.676*np.median(out[use],axis=0)
    out*=np.array([.894,.917,1.023])
    raised(height,roof)
    # Keep mips just outside the edges on this property's colour.
    live=house>=0
    from scipy.ndimage import distance_transform_edt
    dist,idx=distance_transform_edt(~live,return_indices=True)
    out=out[idx[0],idx[1]]
    out[dist>11]=0
    out=np.uint8(np.clip(out+.5,0,255))
    cv2.imwrite(str(WEB/'pitches.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,96])
    np.savez_compressed(FRONT/'slopes.npz',roof=roof,owner=house)
    for i,w in enumerate(WIDTH):
        u,t=np.meshgrid(np.arange(-2,w+1,.025),np.arange(-1,LENGTH[i]+.5,.025))
        raw=world(i,u,0.,-t)[...,::2]
        uv=np.float32((raw-[X,Z])*PPM-.5)
        im=remap(out,uv)
        cv2.imwrite(str(FRONT/f'pitch{i}.jpg'),im,[1,98])

if __name__=='__main__':
    tile()
    maps()
