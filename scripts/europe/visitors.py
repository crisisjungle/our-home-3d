"""Prepare HSRD-100 visitors and retarget the walking motion.

Run walkers.mjs first to extract the CC0 gait. Then:
  python -B scripts/europe/visitors.py <cache>/scans
  python -B scripts/europe/visitors.py <cache>/summer --summer
Both expect <cache>/actors/gait.json. Summer uses its own 4 x 4 atlas.
Requires Python 3, NumPy, SciPy, Pillow. The input ZIPs and gait.json
remain outside the repo. Only the clothed meshes, diffuse maps, and
public asset identifiers are used. Do not copy any metadata about people.
"""
from pathlib import Path
import sys,io,json,zipfile,hashlib,subprocess,zlib,struct
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components,dijkstra
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d

HERE=Path(__file__).resolve()
ROOT=HERE.parents[2]
DEST=ROOT/'web/europe/people'
SOURCE=HERE.with_suffix('.json')
norm=np.linalg.norm
def unit(a):
    return a/max(1.e-10,norm(a))
def rotate(axis,angle):
    return Rotation.from_rotvec(unit(np.array(axis))*angle).as_matrix()
def align(a,b):
    a,b=unit(a),unit(b)
    v=np.cross(a,b)
    return rotate(v,np.arctan2(norm(v),np.dot(a,b)))
def smooth(a,b,v):
    t=np.clip((v-a)/(b-a),0.,1.)
    return t*t*(3-2*t)
def transform(p,q,R):
    m=np.eye(4);m[:3,:3]=R;m[:3,3]=q-R@p
    return m
def source(item,cache,partial):
    f=cache/(str(item['id'])+'.zip')
    if not f.exists():
        if partial:return None
        subprocess.run(['curl','-fLsS','-o',f,'--max-time','1800',item['url']],check=True)
    digest=hashlib.sha256(f.read_bytes()).hexdigest()
    if item.get('sha256',digest)!=digest:raise ValueError(item['name']+' changed')
    item['sha256']=digest
    with zipfile.ZipFile(f)as z:
        lines=z.read(item['name']+'_LOD2.obj').decode().splitlines()
        vertices=np.float64([s[2:].split() for s in lines if s.startswith('v ')])
        uv=np.float64([s[3:].split() for s in lines if s.startswith('vt ')])
        faces=np.int32([[i.split('/')[:2] for i in s[2:].split()] for s in lines if s.startswith('f ')])-1
        if faces.shape[1]!=3:raise ValueError(item['name'])
        color=Image.open(io.BytesIO(z.read(item['name']+'_LOD2_u0_v0_diffuse.png'))).convert('RGB')
    # Z-up, facing +Y to Y-up, facing +Z. Determinant is positive.
    p=vertices[:,[0,2,1]]*[-1,1,1];p[:,1]-=p[:,1].min()
    # Remove thin pieces of the capture platform that extend beyond the
    # footwear. Preserve heel height and the sole's contact with the ground.
    low=np.where(p[:,1]<.0105)[0]
    support=p[(p[:,1]>.0105)&(p[:,1]<.049)][:,[0,2]]
    dist,near=cKDTree(support).query(p[low][:,[0,2]])
    for j,k in enumerate(low):
        if dist[j]>.015:
            s=support[near[j]]
            p[k,[0,2]]=s+(p[k,[0,2]]-s)*(.011/dist[j])
    h=p[:,1].max()
    belt=p[np.abs(p[:,1]-.523*h)<.025*h]
    for k in (0,2):
        p[:,k]-=np.median(belt[:,k])
    tri=faces[:,:,0]
    n=np.zeros_like(p)
    normal=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
    for j in range(3):np.add.at(n,tri[:,j],normal)
    n/=np.maximum(1.e-15,norm(n,axis=1)[:,None])
    return p,n,tri,vertices[:,3:6],uv,faces,color

def components(p,t,cut):
    a=t.ravel();b=t[:,[1,2,0]].ravel()
    ok=np.maximum(p[a,1],p[b,1])<cut
    graph=coo_matrix((np.ones(ok.sum()),(a[ok],b[ok])),shape=(len(p),len(p)))
    _,k=connected_components(graph,directed=False)
    groups=[k==i for i in np.argsort(-np.bincount(k))[:2]]
    if min(x.sum()for x in groups)<110:return None
    return sorted(groups,key=lambda g:-np.mean(p[g,0]))

def ankle(p,flag,h):
    shoe=p[flag&(p[:,1]<h*.075)]
    # Estimate yaw from each shoe's long axis. The original scan may have
    # a lifted heel, so also estimate its pitch from the sole, not the ankle.
    vals,vectors=np.linalg.eigh(np.cov(shoe[:,[0,2]].T))
    axis=vectors[:,-1]
    if axis[1]<0:axis=-axis
    axis=np.array([axis[0],0,axis[1]])
    side=np.array([axis[2],0,-axis[0]])
    length=shoe@axis
    lo,hi=np.percentile(length,[1,99])
    heel=shoe[length<lo+.25*(hi-lo),1].min()
    toes=shoe[length>lo+.74*(hi-lo),1].min()
    a=axis*(lo+(hi-lo)*.279)+side*np.median(shoe@side)+np.array([0,heel+.048*h,0])
    pitch=np.clip(np.arctan2(heel-toes,(hi-lo)*.72),-.245,.515)
    yaw=np.arctan2(axis[0],axis[2])
    return a,rotate([0,1,0],yaw)@rotate([1,0,0],pitch),shoe

def fit(p,t):
    h=p[:,1].max()
    groups=components(p,t,h*.293)
    if groups is None:return []
    legs=[]
    for i,g in enumerate(groups):
        s=1 if i==0 else -1
        a,R,shoe=ankle(p,g,h)
        knee=p[g&(abs(p[:,1]-.282*h)<.029*h)]
        b=np.median(knee,axis=0);b[1]=h*.282
        hip=np.array([s*.056*h,.507*h,.022*b[2]])
        legs.append(dict(hip=hip,knee=b,foot=a,frame=R,sole=shoe,
            side=s,group=g,upper=norm(hip-b),lower=norm(b-a)))
    return legs

def gait_cycle(legs,h,gait):
    """Retarget the stance/swing of a single measured cycle with knee IK.

    The two feet use the published ankle motion and the pitch of the
    foot-to-toe vector. Solve a common pelvis height below the maximum
    reachable point of both legs. The shin and femur never stretch.
    """
    rec=[]
    strideScale=h/1.775*.946
    for frame in gait:
        hips=np.array(frame['hips'])
        rotation=np.array(frame['thigh_L'])-frame['thigh_R']
        yaw=np.clip(np.arctan2(-rotation[2],rotation[0]),-.28,.28)
        turn=rotate([0,1,0],yaw*.74)
        shift=np.array([.78*hips[0],0.,.024*hips[2]])*strideScale
        joints=[]
        limit=.6
        for side,leg in zip(('L','R'),legs):
            root=leg['hip']
            foot=np.array(frame['foot_'+side])
            toe=np.array(frame['toe_'+side])
            v=toe-foot
            s=leg['side']
            pitch=np.clip(np.arctan2(-v[1],v[2])-.412,-.43,.651)
            angle=rotate([0,1,0],s*.078)@rotate([1,0,0],pitch)@leg['frame'].T
            floor=-((leg['sole']-leg['foot'])@angle[1]).min()
            lift=max(0,min(foot[1]-.083,toe[1]-.021))*strideScale
            a=np.array([foot[0]*strideScale+(.006*s),floor+lift,foot[2]*strideScale])
            r=turn@root+shift
            reach=.997*(leg['upper']+leg['lower'])
            rMax=a[1]+np.sqrt(max(.001,reach**2-np.sum(((a-r)[[0,2]])**2)))
            limit=min(limit,rMax-r[1])
            joints.append((a,r,angle))
        rec.append((joints,turn,shift,limit,yaw))
    caps=np.array([r[3] for r in rec])
    levels=np.minimum(caps,gaussian_filter1d(caps,1.05,mode='wrap')-.003)
    result=[]
    for i,((joints,turn,shift,_,yaw),off) in enumerate(zip(rec,levels)):
        shift[1]=off
        origin=np.array([0,.507*h,0])
        chest=np.array([0,.621*h,0])
        twist=rotate([0,1,0],-yaw*.35)@rotate([0,0,1],-shift[0]*.605)
        bones=[transform(origin,origin+shift,turn),transform(chest,chest+shift,twist)]
        for leg,(a,r,R) in zip(legs,joints):
            r[1]+=off
            u=unit(a-r)
            forward=np.array([leg['side']*.075,0,1.])
            d=norm(a-r);l=leg['upper'];m=leg['lower']
            along=(l*l+d*d-m*m)/(2*d)
            b=r+u*along+np.sqrt(max(0,l*l-along*along))*unit(forward-u*np.dot(u,forward))
            assert abs(norm(b-r)-l)<1.e-5 and abs(norm(a-b)-m)<1.e-5
            bones.extend([transform(leg['hip'],r,align(leg['knee']-leg['hip'],b-r)),
                          transform(leg['knee'],b,align(leg['foot']-leg['knee'],a-b)),
                          transform(leg['foot'],a,R)])
        result.append(bones)
    return np.array(result),strideScale*1.301

def weights(p,t,legs):
    h=p[:,1].max();y=p[:,1]/h
    values=np.zeros((len(p),8))
    trunk=smooth(.506,.739,y)
    values[:,1]=trunk
    if legs:
        # Walkers with their hands clasped behind the back need the cuffs
        # and fingers to follow the torso, not the upper leg.
        arm=smooth(.105,.139,np.abs(p[:,0])/h)*smooth(.359,.453,y)
        back=smooth(.065,.121,-p[:,2]/h)*smooth(.407,.47,y)
        body=np.maximum.reduce([smooth(.377,.535,y),arm,back])
        values[:,0]=body-trunk
        # Extend each label from the shin up its own connected leg.
        # Euclidean side tests would switch legs abruptly at crossed knees.
        a=t.ravel();b=t[:,[1,2,0]].ravel()
        graph=coo_matrix((norm(p[a]-p[b],axis=1),(a,b)),shape=(len(p),len(p))).tocsr()
        d0,d1=[dijkstra(graph,directed=False,indices=np.where(l['group'])[0],min_only=True) for l in legs]
        delta=np.nan_to_num(d1,posinf=1)-np.nan_to_num(d0,posinf=1)
        side=smooth(-.099,.099,delta/h)
        side[legs[0]['group']]=1;side[legs[1]['group']]=0
        for i,leg in enumerate(legs):
            x=(side if i==0 else 1-side)*(1-body)
            top=smooth(.246,.323,y)
            sole=1-smooth(leg['foot'][1]/h+.006,leg['foot'][1]/h+.044,y)
            values[:,2+i*3:5+i*3]=x[:,None]*np.stack([top,1-sole-top,sole],axis=1)
        # Diffuse only in the thigh and knee transition. A Dijkstra
        # watershed alone can leave a narrow crease at the inseam.
        adj=graph.copy()
        adj.data=1/np.maximum(.01,adj.data)
        adj=adj+adj.T
        row=np.maximum(1.e-6,np.asarray(adj.sum(axis=1)))
        blend=(.66*smooth(.227,.291,y)*(1-smooth(.492,.521,y)))[:,None]
        blend[row[:,0]<.01]=0
        for _ in range(3):values=values*(1-blend)+blend*((adj@values)/row)
    else:values[:,0]=1-trunk
    pick=np.argsort(-values,axis=1)[:,:4]
    weight=np.take_along_axis(values,pick,axis=1)
    return pick,weight/weight.sum(1)[:,None]

def armature(p,t,item,gait):
    h=p[:,1].max()
    legs=fit(p,t) if item['walk'] else []
    if item['walk'] and not legs:print('Standing pose only',item['name'])
    if legs:
        cycle,stride=gait_cycle(legs,h,gait)
    else:
        cycle=np.broadcast_to(np.eye(4),(32,8,4,4)).copy()
        stride=0
    idle=[]
    for j in range(48):
        theta=j*np.pi/24
        chest=np.array([0,.586*h,0.])
        bodyMotion=rotate([0,1,0],.036*np.sin(theta))@rotate([0,0,1],.021*np.cos(theta))
        m=np.broadcast_to(np.eye(4),(8,4,4)).copy()
        m[1]=transform(chest,chest+np.array([0,.0045*np.cos(2*theta),0]),bodyMotion)
        idle.append(m)
    keys=np.concatenate((cycle,idle))
    ids,w=weights(p,t,legs)
    if stride:
        # Verify sole contact after blending, not only at the IK anchors.
        y=np.einsum('fnki,ni,nk->fn',keys[:32,ids,1,:],np.column_stack([p,np.ones(len(p))]),w)
        floor=y.min(1)
        keys[:32,:,1,3]-=floor[:,None]
        if np.max(np.abs(floor))>.051:raise ValueError((item['name'],floor))
    return ids,w,keys,stride

def cluster(p,n,t,c):
    # Weld the distant level by XYZ, including across UV seams, then average
    # colours on the original surface. No separate material billboards.
    key=np.floor(p/.053).astype('i')
    _,base,idx=np.unique(key,axis=0,return_index=True,return_inverse=True)
    idx=idx.reshape(-1)
    def mean(x):
        total=np.zeros((len(base),x.shape[1]))
        np.add.at(total,idx,x)
        return total/np.bincount(idx)[:,None]
    sample=mean(p);nn=mean(n);nn/=np.maximum(norm(nn,axis=1)[:,None],1.e-7)
    tri=idx[t]
    a,b,d=tri.T;tri=tri[(a!=b)&(a!=d)&(b!=d)]
    return sample,nn,tri,mean(c),base

def encode(p,n,tri,v,ids,w,far):
    # Offsets 4-byte aligned. Position grid 1/12 millimetre. A normal
    # remains shared by both sides of each original UV seam.
    if not np.all(np.isfinite(p))or np.max(np.abs(p))>2.7:raise ValueError('scan bounds')
    if tri.max()>65534 or tri.min()<0:raise ValueError('scan indices')
    q=np.int32(np.rint(w*255))
    q[:,0]+=255-q.sum(axis=1)
    assert q.min()>=0 and q.max()<=255
    chunks=[]
    def put(x):
        data=x.tobytes()
        chunks.append(data+bytes(-len(data)%4))
    put(np.int16(np.rint(p*12000)))
    put(np.int8(np.rint(n*127)))
    put(np.uint8(np.rint(v.clip(0,1)*255)) if far else np.uint16(np.rint(v.clip(0,1)*65535)))
    put(np.uint8(ids));put(np.uint8(q));put(np.uint16(tri))
    return struct.pack('<II',len(p),tri.size)+b''.join(chunks)

def main():
    root=Path(sys.argv[1]);root.mkdir(exist_ok=True,parents=True)
    subset='--preview' in sys.argv
    dest=root if subset else DEST
    summer='--summer' in sys.argv
    source_list=HERE.with_name('summer.json') if summer else SOURCE
    key='summer' if summer else 'visitors'
    people=json.loads(source_list.read_text())
    if len(people)>16 or len({a['id'] for a in people})!=len(people):raise ValueError('invalid visitor list')
    if summer and any(not 100<=a['id']<200 for a in people):raise ValueError('summer scan ids')
    tile=768 if summer else 1024
    size=4*tile
    gait=json.loads((root.parent/'actors/gait.json').read_text())
    atlas=Image.new('RGB',(size,size))
    buffer=bytearray()
    count=0
    for k,item in enumerate(people):
        raw=source(item,root,subset)
        if not raw:continue
        p,n,t,c,uv,faces,photo=raw
        ids,w,keys,stride=armature(p,t,item,gait)
        if item['walk'] and not stride and not subset:raise ValueError(item['name']+' legs joined')
        buffer.extend(struct.pack('<Ifff',item['id'],stride,p[:,1].max(),0.))
        buffer.extend(np.float16(keys.transpose(0,1,3,2)).tobytes())
        # Index pairs explicitly. A duplicate vertex at a texture chart
        # boundary must receive identical joint indices and weights.
        pairs,ix=np.unique(faces.reshape(-1,2),axis=0,return_inverse=True)
        ix=ix.reshape(-1,3)
        vi,ti=pairs.T
        tex=uv[ti].copy()
        tex[:,1]=1-tex[:,1]
        tex=(tex*(tile-8)+[k%4*tile+4,k//4*tile+4])/size
        small=photo.resize((tile-8,tile-8),Image.Resampling.LANCZOS)
        atlas.paste(Image.fromarray(np.pad(np.asarray(small),((4,4),(4,4),(0,0)),mode='edge')),(k%4*tile,k//4*tile))
        buffer.extend(encode(p[vi],n[vi],ix,tex,ids[vi],w[vi],False))
        q,nn,tri,d,original=cluster(p,n,t,c)
        assert len(tri)<4500
        buffer.extend(encode(q,nn,tri,d,ids[original],w[original],True))
        count+=1
        print(item['id'],len(pairs),len(t),len(q),len(tri),'stride',round(stride,3),flush=True)
    binary=zlib.compress(struct.pack('<I',count)+buffer,8)
    (dest/(key+'.bin')).write_bytes(binary)
    atlas.save(dest/(key+'.webp'),quality=91,method=5)
    if not subset:source_list.write_text(json.dumps(people,indent=2)+'\n')
    print(count,'poses',len(binary),'bytes',len(buffer),'uncompressed')

if __name__=='__main__':main()
