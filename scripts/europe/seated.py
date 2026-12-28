"""Retarget clothed HSRD-100 scans to the two café chairs of Týn School.

Input: same local ZIP files as visitors.py, no further metadata.
Export separate seated variants that reuse the original atlas and shader.
Hip, knee, ankle and sole anchors are solved in metres, followed by a
local/global surface relaxation at the knees and hips. The chair and
table are not part of the body mesh. Poses are staged.
"""
from visitors import (np,Path,sys,json,struct,zlib,coo_matrix,source,fit,weights,
    transform,align,rotate,smooth,norm,cluster,encode,SOURCE,DEST)
from scipy.sparse import diags
from scipy.sparse.linalg import factorized
from scipy.spatial.transform import Rotation

SEAT=.469
CAFE=DEST.parent/'tyn/cafe.json'
CHAIR=json.loads(CAFE.read_text())['offsets']
def bend(p,t,legs,idx,pose=None):
    h=p[:,1].max()
    hip0=np.r_[0.,.507*h,0.]
    hip=np.r_[0.,SEAT+.099,-.024]
    if pose is not None:hip[1]-=pose.drop
    # Preserve the shoulders and the object in the subject's hands.
    lean={0:.127,11:.173,15:.084,31:.079,41:.101,51:.034,61:.147,
          75:.102,55:.083,65:.12,21:.08,85:.036}.get(idx,.079)
    if pose is not None:lean=pose.lean
    body=rotate([1,0,0],lean)
    bones=[transform(hip0,hip,body)]*2
    hinge=pose.hinge if pose is not None else align
    for i,l in enumerate(legs):
        foot=l['foot'];knee=l['knee'];s=l['side']
        # The shoe points outwards a little. Set the lowest
        # sample of the outsole on the survey floor.
        R=rotate([0,1,0],s*(.076+.023*(idx%5)))@l['frame'].T
        D=hip+l['hip']-hip0
        a=.004-((l['sole']-foot)@R[1]).min()
        ankle=.111*s
        # Keep both shins clear of the café table pedestal.
        x=D[0]+s*(.017+.012*(idx%3))
        foot_back=[.082,.041,.105,-.005][(i+idx)%4]
        y=a+np.sqrt(max(.09,l['lower']**2-(x-ankle)**2-foot_back**2))
        z=D[2]+np.sqrt(max(.08,l['upper']**2-(x-D[0])**2-(y-D[1])**2))
        Q=np.r_[x,y,z];F=np.r_[ankle,a,z-foot_back]
        if pose is not None:Q,F,R=pose.ankle(i,l,D)
        bones.extend([transform(l['hip'],D,hinge(knee-l['hip'],Q-D)),
                      transform(knee,Q,hinge(foot-knee,F-Q)),transform(foot,F,R)])
    ids,w=weights(p,t,legs)
    # For this pose a standing gait blend is too wide around the
    # upper thigh. Retain the anatomical left/right weights, narrow
    # the transition and keep the seat of the coat against the pelvis.
    W=np.zeros((len(p),8))
    np.put_along_axis(W,ids,w,axis=1)
    v=p[:,1]/h
    torso=W[:,:2].sum(1)
    legs_sum=1.-torso
    widen=smooth(.422,.52,v)
    # Low parts of a coat sleeve must still follow the trunk.
    arm=smooth(.11,.145,abs(p[:,0])/h)*smooth(.37,.451,v)
    hold=np.maximum.reduce([widen,arm,smooth(.887,.989,torso)])
    W[:,2:]*=((1.-hold)/np.maximum(legs_sum,1e-8))[:,None]
    W[:,0]=hold
    W[:,1]=0.
    assert np.max(abs(W.sum(1)-1))<1e-5
    bones=np.array(bones)
    # Blend rotations on the unit sphere, avoiding a collapsed hinge.
    angles=Rotation.from_matrix(bones[:,:3,:3]).as_rotvec()
    turn=Rotation.from_rotvec(W@angles).as_matrix()
    R=np.einsum('ni,ijk->njk',W,bones[:,:3,:3])
    target=W@bones[:,:3,3]+np.einsum('nij,nj->ni',R,p)
    # Keep rigid anchors at each side of a joint, redistribute
    # distortion through a 5–8 cm ring in the cloth.
    lock=.029+5.14*smooth(.839,.992,W.max(1))**2
    lock[v>.531]=38.
    lock[v<.105]=39.
    lock[v<.027]=95.
    if pose is not None:
        pose.support(p,bones[0],turn,target,lock)
    a,b=t.ravel(),t[:,[1,2,0]].ravel()
    source_edge=p[a]-p[b]
    edge=np.clip(.022/np.maximum(.001,norm(source_edge,axis=1)),.17,3.)
    graph=coo_matrix((-edge,(a,b)),shape=(len(p),len(p))).tocsc()
    graph=.5*(graph+graph.T)
    solve=factorized((graph+diags(lock-np.asarray(graph.sum(axis=1)).ravel())).tocsc())
    def step(rot):
        rhs=lock[:,None]*target
        x=.5*edge[:,None]*np.einsum('nij,nj->ni',rot[a]+rot[b],source_edge)
        np.add.at(rhs,a,x)
        return solve(rhs)
    q=step(turn)
    for _ in range(6):
        cross=turn*.000051
        np.add.at(cross,a,np.einsum('ni,nj,n->nij',q[a]-q[b],source_edge,edge))
        u,d,vt=np.linalg.svd(cross)
        u[:,:,2]*=np.linalg.det(u@vt)[:,None]
        q=step(u@vt)
    # The cushion is flat. Keep a contact patch against it and
    # seat the coat inside the chair back.
    z=q[:,2]
    chair=(v>.338)&(v<.582)&(z<.216)&(abs(q[:,0])<.24)
    q[chair,1]=np.maximum(q[chair,1],SEAT-.003)
    if pose is not None:
        q[:,1]=np.maximum(q[:,1],SEAT-.002)
        return q
    q[:,2]=np.maximum(q[:,2],-.209-.5*np.maximum(0.,q[:,1]-.863))
    return q

def make(p,t,idx,pose=None):
    legs=fit(p,t)
    if not legs:raise ValueError('Shoes need individual anchors')
    q=bend(p,t,legs,idx,pose)
    n=np.zeros_like(q)
    tr=np.cross(q[t[:,1]]-q[t[:,0]],q[t[:,2]]-q[t[:,0]])
    for j in range(3):np.add.at(n,t[:,j],tr)
    n/=np.maximum(1.e-12,norm(n,axis=1)[:,None])
    # Gentle breathing, head turns and changes of attention. Never
    # animate the points contacting the chair, table and floor.
    chest=smooth(.763,1.061,q[:,1])
    head=smooth(q[:,1].max()-.34,q[:,1].max()-.178,q[:,1])
    W=np.column_stack([1.-chest,chest-head,head,np.zeros(len(q))])
    I=np.tile([0,1,2,3],(len(q),1))
    keys=np.broadcast_to(np.eye(4),(80,8,4,4)).copy()
    neck=np.median(q[q[:,1]>q[:,1].max()-.199],axis=0)
    neck[1]=q[:,1].max()-.247
    origin=np.r_[0.,.736,.075]
    for j in range(48):
        a=j*np.pi/24.
        shift=np.r_[.006*np.sin(a),.006*np.cos(2*a),0.]
        body=rotate([1,0,0],.027*np.sin(a))@rotate([0,1,0],.055*np.cos(a))
        head_turn=rotate([0,1,0],.11*np.sin(a+.49)+.061*np.sin(2*a-.45))
        head_turn=head_turn@rotate([1,0,0],.041*np.sin(2*a+.44))
        m=transform(origin,origin+shift,body)
        keys[j+32,1]=m
        keys[j+32,2]=m@transform(neck,neck,head_turn)
    return q,n,I,W,keys

def run(root,ids,out):
    rows=json.loads(SOURCE.read_text())
    buf=bytearray()
    for k,item in enumerate(rows):
        idx=item['id']
        if idx not in ids:continue
        raw=source(item,root,True)
        if raw is None:raise ValueError('Missing clothed model '+str(idx))
        p,n,t,c,uv,faces,photo=raw
        from scipy.sparse.csgraph import connected_components
        a,b=t.ravel(),t[:,[1,2,0]].ravel()
        adjacency=coo_matrix((np.ones(len(a)),(a,b)),shape=(len(p),len(p)))
        _,part=connected_components(adjacency,directed=False)
        counts=np.bincount(part)
        # Remove isolated specks left over from the platform in the
        # scan. Keep the original UV indices of the body and clothing.
        keep=counts[part[t[:,0]]]>24
        faces=faces[keep];t=t[keep]
        used,new=np.unique(t,return_inverse=True)
        remap=np.zeros(len(p),int);remap[used]=np.arange(len(used))
        faces[:,:,0]=remap[faces[:,:,0]]
        p=p[used];t=new.reshape(-1,3);c=c[used]
        q,n,joints,w,keys=make(p,t,idx)
        ident=1000+idx
        buf.extend(struct.pack('<Ifff',ident,0.,q[:,1].max(),0.))
        buf.extend(np.float16(keys.transpose(0,1,3,2)).tobytes())
        pairs,ix=np.unique(faces.reshape(-1,2),axis=0,return_inverse=True)
        ix=ix.reshape(-1,3)
        vi,ti=pairs.T
        tex=uv[ti].copy()
        tex[:,1]=1-tex[:,1]
        tex=(tex*1016+[k%4*1024+4,k//4*1024+4])/4096
        buf.extend(encode(q[vi],n[vi],ix,tex,joints[vi],w[vi],False))
        b,nn,tri,d,original=cluster(q,n,t,c)
        buf.extend(encode(b,nn,tri,d,joints[original],w[original],True))
        x,y,z=q.T
        contact=((z<.21)&(abs(x)<.211)&(abs(y-SEAT)<.004)).sum()
        # Check all forty-eight samples against the underside of the
        # table. Interpolate the same two bones as visitors.js.
        pts=np.column_stack([q,np.ones(len(q))])
        xyz=np.einsum('fnkij,nj,nk->fni',keys[32:,joints,:3,:],pts,w)
        x,y,z=xyz.reshape(-1,3).T
        distance=CHAIR[str(idx)]
        intrusion=((z>distance-.352)&(z<distance+.352)&(abs(x)<.379)&(y>.722)&(y<.817)).sum()
        assert not intrusion and contact>8 and -.002<y.min()<.01,(idx,contact,intrusion)
        print(idx,'desk',intrusion,'seat',contact,'min/max',q.min(0).round(3),q.max(0).round(3),flush=True)
    assert len(set(ids))==len(ids) and set(map(str,ids))==set(CHAIR)
    out.write_bytes(zlib.compress(struct.pack('<I',len(ids))+buf,8))

if __name__=='__main__':
    run(Path(sys.argv[1]),[0,11,15,21,31,41,51,61,75,85],DEST/'seated.bin')
