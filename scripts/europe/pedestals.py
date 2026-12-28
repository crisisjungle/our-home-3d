"""Reconcile the IPR oblique statue meshes with the physical parapet.
All lengths in metres. No triangles in the original package are changed.
Run after prague/build.py and sculptures.py, with NumPy.
"""
from pathlib import Path
import json,zlib
import numpy as np
root=Path(__file__).resolve().parents[2]/'web/europe'
source=zlib.decompress((root/'prague/data/city.bin').read_bytes())
size=int.from_bytes(source[:4],'little')
head=json.loads(source[4:4+size]);base=(size+7)&~3
parts=json.loads((root/'statuary/parts.json').read_text())

def mesh(r):
    p=np.cumsum(np.frombuffer(source,'<i2',r['count']*3,base+r['pos']).reshape(3,-1),1).astype('i2').T/[r['scale'],100,r['scale']]
    f=np.cumsum(np.frombuffer(source,'<i4',r['length'],base+r['ind'])).reshape(-1,3)
    return p[f]
def survey():
    pts=[[] for j in range(30)]
    for r in head['meshes'].values():
        if 'slots' not in r:continue
        t=mesh(r);slots=np.frombuffer(source,'u1',len(t),base+r['slots'])
        for j in np.unique(slots):
            if j>0:pts[j-1].append(t[slots==j])
    return [np.concatenate(q) if q else np.empty((0,3,3)) for q in pts]
caps=mesh(head['meshes']['cap'])
photo=survey()

def sections(i):
    slot,x,y,z,w,h,d=parts[i][:7]
    before=parts[i-2 if i>=2 else i]
    after=parts[i+2 if i<28 else i]
    a=np.arctan2(after[3]-before[3],after[1]-before[1])+(0 if slot%2 else np.pi)
    c,s=np.cos(a),np.sin(a)
    proj=np.array([[c,0,-s],[0,1,0],[s,0,c]])
    local=lambda q:(q-[x,y,z])@proj
    near=local(caps)
    edges=np.stack([near,np.roll(near,-1,axis=1)],axis=2).reshape(-1,2,3)
    def cut(t):
        aa,bb=edges.transpose(1,0,2)
        ok=(aa[:,0]<t)!=(bb[:,0]<t)
        u,v=aa[ok],bb[ok]
        r=u+(v-u)*((t-u[:,0])/(v[:,0]-u[:,0]))[:,None]
        r=r[abs(r[:,2])<3.5]
        if not len(r):return [0,0,0]
        return [r[:,2].max(),r[:,1].max(),r[:,2].min()]
    limit=np.array(cut(0))
    p=local(photo[i].reshape(-1,3))
    return p,limit,a,cut,proj

def contact(i):
    """Find the attachment below the coping, without moving the parapet.

    The top stone has a longitudinal slope, particularly near both towers.
    Sample across the full plinth, including the overhang of the fillets.
    """
    slot,x,y,z,w,h,d=parts[i][:7]
    _,r,a,cut,P=sections(i)
    half=(w+.27)/2 if slot!=15 else 1.45
    t=np.linspace(-half,half,23)
    rows=np.array([cut(k) for k in t])
    assert min(rows[:,0]-rows[:,2])>.29 and min(rows[:,1])>.77
    # Except for the touchable plaques the survey centres are retained.
    # For these, use the joint between the dark pedestal and the front edge
    # of the parapet in the street level view, not the oblique mesh centroid.
    shift=min(0,rows[:,0].min()-.055-d*.5)
    if slot==15:shift=r[0]-.64
    bottom=rows[:,1].min()-.062
    start=rows[:,0].min()-.103-shift
    assert np.all(start+shift>rows[:,2])
    return np.round([shift,start,bottom,r[1]],3).tolist()

if __name__=='__main__':
    rows=[contact(i) for i in range(len(parts))]
    (root/'statuary/contacts.json').write_text(json.dumps(rows)+'\n')
    print('Supports',len(rows),'offsets',[(i+1,u) for i,(u,*v) in enumerate(rows) if u])
