"""Derive near-field roof relief from the two *different* surveys of Prague.

Run in the directory used for scripts/europe/prague/build.py, with its venv.
The 2023 oblique survey supplies the height field and textures. Municipal
roof faces supply scale, ownership, slope and orientation. We do not try to
name every roof projection, or claim that these fitted shapes are scans.
"""
import json,zlib,struct,sys,subprocess,sqlite3,ctypes as C
from pathlib import Path
import cv2 as cv
import numpy as np
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'prague'))
from photos import Bake,pack_atlas,PATCH
root=here.parents[1]/'web/europe'
out=root/'fabric'
compiled=Path('roof_surface.so').resolve()
if not compiled.exists() or compiled.stat().st_mtime<(here/'roof_surface.c').stat().st_mtime:
    subprocess.run(['cc','-O3','-fPIC','-shared',str(here/'roof_surface.c'),'-o',str(compiled)],check=True)
lib=C.CDLL(str(compiled))
P,F,I=C.c_void_p,C.c_float,C.c_int
lib.facet.argtypes=[P,I,F,F,F,I,I,P,P]
lib.facet.restype=None
def load():
    b=zlib.decompress((root/'prague/data/city.bin').read_bytes())
    size=int.from_bytes(b[:4],'little')
    head=json.loads(b[4:4+size]);base=(size+7)&~3
    record=head['meshes']['roofs']
    v=np.frombuffer(b,'<i2',record['count']*3,base+record['pos']).reshape(3,-1)
    points=np.cumsum(v,1).astype('i2').T/[record['scale'],100,record['scale']]
    ids=np.cumsum(np.frombuffer(b,'<u4',record['length'],base+record['ind'])).astype('<u4').reshape(-1,3)
    a=points[ids]
    owners=np.frombuffer(b,'<u2',len(a),base+record['owner'])
    return head,points,ids,np.ascontiguousarray(a,'f4'),owners
head,points,ids,a,owners=load()
norm=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]).astype('f8')
norm[norm[:,1]<0]*=-1
norm/=np.maximum(1e-7,np.linalg.norm(norm,axis=1))[:,None]
def centres(k):
    x,z,p,w,h=head['atlas']['tiles'][k]
    record=np.load('map%d.npz'%k)
    photo,y=record['photo'],record['y']
    assert y.shape==(h,w)
    calc=np.full((h,w),-300,'f4');face=np.full((h,w),-1,'i4')
    lib.facet(P(a.ctypes.data),len(a),x,z,p,w,h,P(calc.ctypes.data),P(face.ctypes.data))
    error=y-calc
    # Reject the eaves, abrupt changes of level, and the foliage overhanging
    # them. Estimate the local bias within the surveyed roof itself.
    edge=np.ones((3,3),'u1')
    interior=cv.dilate(calc,edge)-cv.erode(calc,edge)<1.24
    baseline=cv.GaussianBlur(error.clip(-.35,.47),(19,19),4.6)
    mask=np.uint8((error>.51+baseline*.74)&(error<5.75)&interior&(face>=0))
    n,labels,stats,_=cv.connectedComponentsWithStats(mask,connectivity=8)
    results=[]
    for j in np.flatnonzero((stats[:,4]>=5)&(stats[:,4]<221)&(stats[:,2]<24)&(stats[:,3]<24)):
        u,v,b,c,count=stats[j]
        if j==0 or min(b,c)<2:continue
        if u<5 or v<5 or u+b+5>w or v+c+5>h:continue
        rows,cols=np.nonzero(labels[v:v+c,u:u+b]==j)
        xx=x+(u+cols+.5)*p;zz=z+(v+rows+.5)*p
        mx,mz=xx.mean(),zz.mean()
        if abs(mx)>=1279 or abs(mz)>=799:continue
        if (0 if mx<-427.5 else 1 if mx<427.5 else 2)+(3 if mz>=0 else 0)!=k:continue
        key=(v+rows,u+cols)
        f=face[key]
        tid=int(np.bincount(f-f.min()).argmax()+f.min())
        owner=int(owners[tid])
        if (owners[f]==owner).mean()<.97:continue
        nx,ny,nz=norm[tid]
        if not .39<ny<.951:continue
        ux=nx/np.hypot(nx,nz);uz=nz/np.hypot(nx,nz)
        # A local horizontal frame, pointing along the eaves then downslope.
        along=(xx-mx)*uz-(zz-mz)*ux
        down=(xx-mx)*ux+(zz-mz)*uz
        cw,ch=np.ptp(along)+p,np.ptp(down)+p
        if max(cw,ch)>4.6 or min(cw,ch)<.36 or cw*ch>count*p*p*2.6:continue
        m=np.array([mx,mz])
        offset=m+np.array([uz,-ux])*(along.min()+along.max())*.5+np.array([ux,uz])*(down.min()+down.max())*.5
        ex,ez=offset
        h0=a[tid,0,1]-((ex-a[tid,0,0])*nx+(ez-a[tid,0,2])*nz)/ny
        yy=y[key];dh=error[key]
        peak=np.quantile(dh,.91)
        if peak<.88 or (np.max(dh)>peak+1.65):continue
        # Large local differences between the TIN and the multi-patch are
        # not interpreted as individual fittings.
        ys=np.percentile(yy,[8,28,80,96])
        if ys[3]-ys[0]>2.8 or ys[3]<h0+.31:continue
        surface=photo[key]
        B,G,R=np.median(surface,axis=0)
        if G>R*1.06 or G>R+10 or R<34:continue
        red=(R>G*1.19 and G>B*1.12)
        # Red projected roofs with a measured crown are fitted to a pitched
        # section, light caps and narrow stacks to a flat section.
        q=yy[np.abs(along)<cw*.23]
        r=yy[np.abs(along)>cw*.29]
        rise=float(np.clip(np.median(q)-np.median(r),0.,cw*.38)) if len(r)>1 and len(q)>1 else 0.
        if red and cw>.77:rise=np.clip((ys[3]-ys[1])*.58+rise*.38,.12,.42*cw)
        elif not red:rise=0.
        else:rise=min(.18,rise)
        # An inclined projection dies into its measured plane. Keep the
        # surveyed front line and extend only the top on the uphill side.
        grade=np.hypot(nx,nz)/ny
        back=ch*.5
        if red and ys[3]>h0:
            back=max(back,min(ch*.5+1.3,(ys[3]-h0)/grade+.06))
        # Diffuse edges in the height field: shrink the half-height outline
        # to the measured high points so that the lower eaves fit the roof.
        high=dh>peak*.67
        if high.sum()>=3:
            core=np.ptp(along[high])+p
            cw=.56*cw+.44*core
        if red:ch*=.91
        color=surface.mean(0)
        results.append([owner,ex,h0,ez,ux,uz,cw,ch*.5,back,grade,ys[3],rise,*color,int(red)])
    print('sheet',k,'isolated',len(results),'red',sum(r[-1] for r in results),flush=True)
    return results
if __name__=='__main__' and '--reuse' not in sys.argv:
    results=sum([centres(k) for k in range(6)],[])
    np.save('roof_accent.npy',np.array(results))

def mesh(records):
    parts=[]; faces=[]; bodies=[]; colors=[]
    def panel(owner,points,color):
        # Choose the two in-plane axes including the last side.
        p=np.asarray(points)
        u=p[1]-p[0]
        u/=np.linalg.norm(u)
        n=np.cross(u,p[-1]-p[0])
        size=np.linalg.norm(n)
        if size<=1e-5:return
        n/=size
        v=np.cross(n,u)
        uv=(p-p[0])@np.array([u,v]).T
        origin=uv.min(0);width,height=np.ptp(uv,axis=0)
        if min(width,height)<.025:return
        base=p[0]+origin[0]*u+origin[1]*v
        seg=len(parts)
        parts.append((base,u,v,n,width,height,.86,0,0,0,0))
        colors.append(color)
        normed=(uv-origin)/[width,height]
        # Every panel is convex. A triangle fan preserves the peaked gable.
        for i in range(1,len(uv)-1):
            ix=[0,i,i+1]
            faces.append((seg,owner))
            bodies.append(np.hstack((p[ix],normed[ix])))
    for owner,x,y,z,dx,dz,w,front,back,grade,high,rise,b,g,r,red in records:
        color=[b,g,r]
        d=np.array([dx,0.,dz])
        a=np.array([dz,0.,-dx])
        width=w*.5
        # The roof plane may be up to half a metre below the photogrammetric
        # point at this position. Bury the skirts narrowly inside that plane.
        def pt(u,v,h):
            return np.array([x,h,z])+a*u+d*v
        eave=high-rise
        l0=pt(-width,front,eave);r0=pt(width,front,eave)
        l1=pt(-width,-back,eave);r1=pt(width,-back,eave)
        f=y-front*grade-.4
        e=min(y+grade*back-.4,eave-.23)
        ll=pt(-width,front,f);rr=pt(width,front,f)
        lb=pt(-width,-back,e);rb=pt(width,-back,e)
        m0=pt(0,front,high);m1=pt(0,-back,high)
        panel(owner,[ll,rr,r0,m0,l0] if rise>.06 else [ll,rr,r0,l0],color)
        panel(owner,[rb,lb,l1,m1,r1] if rise>.06 else [rb,lb,l1,r1],color)
        panel(owner,[l0,l1,lb,ll],color)
        panel(owner,[r1,r0,rr,rb],color)
        if rise>.06:
            panel(owner,[l0,m0,m1,l1],color)
            panel(owner,[m0,r0,r1,m1],color)
        else:panel(owner,[l0,r0,r1,l1],color)
    return np.array(parts,PATCH),np.array(faces,int),np.array(bodies),np.array(colors)

def paint(patches,faces,bodies,colors):
    w=4096
    size=np.column_stack((patches['du'],patches['dv']))
    stride=.124
    for _ in range(10):
        pixels=np.ceil(size/stride).astype('i4')
        patches['w'],patches['h']=pixels[:,0]+4,pixels[:,1]+4
        pages,heights=pack_atlas(patches,w)
        if len(heights)==1:break
        stride*=1.09
    else:raise ValueError('Atlas too large')
    h=heights[0]
    print('Roof detail atlas',w,h,round(stride,3),len(patches),'patches',len(bodies),'faces',flush=True)
    patches['du'],patches['dv']=(size/pixels).T
    patches['base']-=1.5*(patches['along']*patches['du'][:,None]+patches['down']*patches['dv'][:,None])
    tex=Bake()
    location=json.load(open('nodes.json'))
    db=sqlite3.connect('file:cache.sqlite?mode=ro',uri=True)
    def read(key):return db.execute('SELECT b FROM data WHERE id=?',(key,)).fetchone()[0]
    try:
        for key,bias in [('city',2.3),('core',1.55),('fine',.8),('districts',.8),('detail',0.),('closeup',0.)]:
            print('  reading survey',key,flush=True)
            tex.add(read,location.get(key,[]),bias)
        rgb,score=tex.sample(w,h,patches)
    finally:
        tex.close();db.close()
    covered=total=0
    for part,color in zip(patches,colors):
        a,b,l,d=(part[k] for k in ('x','y','w','h'))
        tile=rgb[b:b+d,a:a+l];valid=score[b:b+d,a:a+l]
        hits=(valid<99)
        px=hits[2:-2,2:-2]
        total+=px.size;covered+=int(px.sum())
        tone=cv.mean(tile,mask=np.uint8(hits))[:3] if hits.any() else color
        fade=np.minimum((100.-valid)*1.03,1.)[:,:,None]
        tile[:]=fade*tile+(1.-fade)*tone
    print('measured pixels',covered,'of',total,flush=True)
    tex=cv.addWeighted(rgb,1.47,cv.GaussianBlur(rgb,(5,5),.88),-.47,0)
    cv.imwrite(str(out/'attics.webp'),tex,[cv.IMWRITE_WEBP_QUALITY,92])
    origin=np.column_stack((patches['x'],patches['y']))+2.
    ix=faces[:,0]
    uv=(bodies[:,:,3:]*pixels[ix,None,:]+origin[ix,None,:])/[w,h]
    vertices=np.rint(bodies[:,:,:3]*[25,100,25])
    assert np.abs(vertices).max()<32768
    data=np.dstack((vertices,uv.clip(0,1)*65535)).astype('<i2').reshape(-1,5)
    # Indexed charts with stable, nearby vertex deltas.
    _,first,idx=np.unique(np.ascontiguousarray(data).view('V10').ravel(),return_index=True,return_inverse=True)
    reorder=np.argsort(first);verts=data[first[reorder]]
    indices=np.argsort(reorder)[idx].astype('<u4')
    raw=struct.pack('<III',len(verts),len(indices),len(head['features']))
    raw+=np.diff(verts.T,axis=1,prepend=0).astype('<i2').tobytes()
    raw+=faces[:,1].astype('<u2').tobytes()
    raw+=np.diff(indices,prepend=0).astype('<i4').tobytes()
    (out/'attics.bin').write_bytes(zlib.compress(raw,9))

if __name__=='__main__' and '--no-paint' not in sys.argv:
    paint(*mesh(np.load('roof_accent.npy')))
