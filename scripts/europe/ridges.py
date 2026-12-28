"""Find convex seams shared by surveyed terracotta roof pitches.
Run in the cache used by scripts/europe/prague/build.py. Data stays
indexed by survey owner and vertex index. Units in the capture are metres.
"""
from pathlib import Path
import hashlib,json,struct,zlib
import numpy as np
root=Path(__file__).resolve().parents[2]/'web/europe'
source=zlib.decompress((root/'prague/data/city.bin').read_bytes())
size=int.from_bytes(source[:4],'little')
head=json.loads(source[4:4+size]);base=(size+7)&~3
r=head['meshes']['roofs']
p=np.cumsum(np.frombuffer(source,'<i2',r['count']*3,base+r['pos']).reshape(3,-1),1).astype('i2').T/[r['scale'],100,r['scale']]
f=np.cumsum(np.frombuffer(source,'<i4',r['length'],base+r['ind'])).astype('i8').reshape(-1,3)
owner=np.frombuffer(source,'<u2',len(f),base+r['owner'])
a=p[f];normal=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])
normal[normal[:,1]<0]*=-1
area=np.linalg.norm(normal,axis=1)
normal/=np.maximum(1e-9,area[:,None])
# Shared by two faces in the same survey object. Exclude valleys,
# nearly coplanar subdivisions, flat roofs, walls and narrow slivers.
sel=np.flatnonzero((normal[:,1]>.34)&(normal[:,1]<.971)&(area>.28))
e=np.column_stack((np.tile(sel,3),np.concatenate([f[sel][:,[j,(j+1)%3,(j+2)%3]] for j in range(3)])))
k=np.minimum(e[:,1],e[:,2])*len(p)+np.maximum(e[:,1],e[:,2])
order=np.argsort(k)
repeat=np.flatnonzero(np.diff(k[order])==0)
pairs=np.stack([e[order[repeat]],e[order[repeat+1]]],axis=1)
t=pairs[:,0,0];u=pairs[:,1,0]
dot=lambda a,b:np.einsum('ij,ij->i',a,b)
ok=(owner[t]==owner[u])&(dot(normal[t],normal[u])<.906)
start=p[pairs[:,0,1]];end=p[pairs[:,0,2]]
diff=end-start;length=np.linalg.norm(diff,axis=1)
ok&=(length>1.19)&(np.abs(diff[:,1])<length*.776)
for i,j in [(0,1),(1,0)]:
    other=p[pairs[:,j,3]]
    v=other-start
    depth=dot(v,normal[pairs[:,i,0]])
    ok&=depth<-.118
pairs=pairs[ok]
left=p[pairs[:,0,1]];right=p[pairs[:,0,2]]
mid=(left+right)*.5
along=right-left
along/=np.linalg.norm(along,axis=1)[:,None]
normalSum=normal[pairs[:,0,0]]+normal[pairs[:,1,0]]
normalSum/=np.linalg.norm(normalSum,axis=1)[:,None]
across=np.cross(normalSum,along)
# Reject end shadows and roof intersections by querying both pitches,
# not the narrow ridge itself. Original orthophotos are BGR.
site=(mid[:,0]>=-427.5).astype(int)+(mid[:,0]>427.5)+3*(mid[:,2]>=0)
sample=np.zeros((len(site),2,9,3),np.uint8)
for i in range(6):
    x,z,px,w,h=head['atlas']['tiles'][i]
    photo=np.load('map%d.npz'%i)['photo']
    m=site==i
    for j,s in enumerate((-1,1)):
        for index,q in enumerate([.16,.25,.34,.42,.5,.58,.66,.75,.84]):
            position=left[m]*(1-q)+right[m]*q+s*across[m]*(.39+index%2*.23)
            u=np.floor((position[:,0]-x)/px).astype(int)
            v=np.floor((position[:,2]-z)/px).astype(int)
            sample[m,j,index]=photo[v.clip(0,h-1),u.clip(0,w-1)]
b,g,rgb=np.moveaxis(np.median(sample,axis=2),2,0)
red=np.all((rgb>69)&(rgb>g*1.176)&(rgb>g+14)&(rgb>b*1.235)&(g>b*.968),axis=1)
selected=pairs[red];up=normalSum[red]
# Use indexed endpoints. A per-roof change in line direction should not
# silently attach a cap to another building if the source mesh changes.
rows=np.zeros((len(selected),4),'<u4')
rows[:,0:2]=selected[:,0,1:3]
rows[:,2]=owner[selected[:,0,0]]
rows[:,3]=np.sum(np.rint((up+1)*511).astype('u4')<<np.uint32([0,10,20]),axis=1)
buffer=struct.pack('<4I',len(rows),len(p),len(f),len(head['features']))+rows.tobytes()
(root/'fabric/ridges.bin').write_bytes(zlib.compress(buffer,9))
print('shared convex',len(pairs),'accepted',len(rows),'owners',len(np.unique(rows[:,2])),'m',round(np.linalg.norm(right[red]-left[red],axis=1).sum()),'size',len(zlib.compress(buffer,9)))
print('source',hashlib.sha256(source[base+head['meshes']['roofs']['pos']:base+head['meshes']['roofs']['pos']+6*len(p)]).hexdigest())
for x,z in [(-413,-475),(-501,-78),(-555,-193),(670,-48),(808,-96)]:
    score=np.linalg.norm(mid[red][:,[0,2]]-[x,z],axis=1)+np.maximum(0,18-np.linalg.norm(right[red]-left[red],axis=1))
    j=score.argmin()
    print(head['features'][rows[j,2]][0],np.around(np.array([left[red][j],right[red][j],up[j]]),2).tolist())
