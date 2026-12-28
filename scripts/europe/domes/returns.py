"""Unobserved party walls on the Trajan east and Fiore south edges.

Run from the existing prague/build.py working directory to reuse walls.npz
and its original reliability channels. Only unobserved texels are filled.
The composite clip has no measured facade. It uses the same three fields
of unoccupied plaster as gables.py. Inputs from IPR Praha, CC BY 4.0.
"""
from argparse import ArgumentParser
from pathlib import Path
import json
import os
import sys

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'prague'))
import gables as g

OUT = g.TARGET.parents[1]/'place'
CACHE = Path('/tmp/ai-runs/home/europe/prague')
# Ax + Bz >= C. Clip at courtyard edges and retain the two small corners
# at x=969.421. Owners 85083 and 86708 retain their eastern wings only.
PLAN = {
    '84772':[1,0,969.421],
    '86328':[1,0,969.421],
    '85083':[1,1,1209.90],
    '86094':[1,0,969.421],
    '86708':[1,-1,718.60],
    # Keep the complete museum and annex. The front line lies past
    # the ends of both objects, so no triangle of 74591/74835 is cut.
    '74591':[0,1,-423.1],
    '74835':[0,1,-423.1],
}


def offset():
    # 48.52 m² of the northern pavilion would overlap way 491923446.
    # Use the principal axis of six IPR points on 17. listopadu. Move
    # rigidly just far enough to clear the opening beside Florence.
    street = np.array([[354.30,-422.55],[351.6,-411.75],[346.05,-389.5],
                       [341.95,-374.95],[336.1,-352.5],[332.75,-341.65]])
    _,basis = np.linalg.eigh(np.cov(street.T))
    delta = 11.4*basis[:,1]*np.sign(basis[1,1])
    return {n:np.round(delta,7).tolist() for n in ['74591','74835']}


def image(cache):
    os.chdir(cache)
    head,meshes = g.open_package(g.TARGET)
    p,labels,kind,info = g.features()
    assert head['features']==info
    seen = g.removed(info,meshes)
    targets = np.array([j for j,rec in enumerate(info) if rec[0] in PLAN])
    assert seen[targets].all() and len(targets)==len(PLAN)
    seen[targets] = False
    q = g.measure(head,seen,p,labels,kind,info)
    active = np.isin(q['owners'],targets)
    # Every retained wall can abut a clipped wing of an adjacent owner.
    # Only the original atlas reliability controls where the new
    # plaster may be visible, even on seemingly continuous buildings.
    q['near'] = active & q['valid']
    q['main'] = active & q['valid']
    masks,samples,tones = g.read_materials(q,info)
    use = ~seen[labels]
    for owner in targets:
        x,z,cut = PLAN[info[owner][0]]
        sub = labels==owner
        centre = p[sub].mean(axis=1)
        use[sub] = centre[:,0]*x+centre[:,2]*z>cut
    shade = g.height_grid(p[use],labels[use],seen)
    choices = []
    # Do not allocate a chart for an original wall which lies entirely on
    # the removed side of a half-plane. The shader clips partial faces.
    for j in sorted(masks):
        owner = q['owners'][j]
        x,z,cut = PLAN[info[owner][0]]
        base = q['bases'][j]
        end = base+q['probe'][j]['along']*q['span'][j,0]
        if max(x*base[0]+z*base[2],x*end[0]+z*end[2])>cut-.21:
            choices.append(j)
    pad,width = g.PAD,2048
    stack = np.zeros(len(choices)+1,g.PATCH)
    stack['w'][:-1],stack['h'][:-1] = (np.ceil(q['span'][choices]/g.PITCH)+2*pad).T
    # A small unobserved cut uses the neutral texture from the same
    # unoccupied plaster fields as the rest of the street.
    stack[-1]['w'],stack[-1]['h'] = 216,216
    pages,heights = g.pack_atlas(stack,width)
    assert not pages.max()
    atlas = np.zeros((int(heights[0]),width,4),'u1')
    rows = {}
    def bounds(piece):
        return [int(piece[k]) for k in ('x','y','w','h')]
    for owner in targets:
        js = [j for j in choices if q['owners'][j]==owner]
        print('IPR',info[owner][0],'charts',len(js),'m²',round(float(q['area'][js].sum()),2))
    for j,piece in zip(choices,stack):
        x,y,w,h = bounds(piece)
        owner = q['owners'][j]
        page = 'wall'+str(q['pages'][j])
        if owner not in tones:
            original = cv.imread(str(g.TARGET/(page+'.webp')))
            a,b=q['lo'][j];c,d=q['hi'][j]
            tones[owner]=np.median(original[b:d,a:c].reshape(-1,3),axis=0)
        atlas[y:y+h,x:x+w] = g.render(j,piece,q,shade,samples,masks[j],tones[owner]*.898)
        rows.setdefault(page,[]).append([int(owner),*q['lo'][j].astype(int).tolist(),
          *q['hi'][j].astype(int).tolist(),x+pad,y+pad,w-2*pad,h-2*pad])
    x,y,w,h = bounds(stack[-1])
    t = np.arange(w,dtype='f')-pad
    # Use the three plate samples at their recorded scales. A strip can
    # tile symmetrically at both ends, without imitating windows or doors.
    patch = np.zeros((h,w),'f')
    for (texture,scale),strength in zip(samples,[6.7,6.1,4.1]):
        def repeat(n,rate):
            u = np.mod(t*rate,2*(n-1))
            return np.float32((n-1)-np.abs(u-(n-1)))
        uq = repeat(texture.shape[1],g.PITCH/scale[0])
        vq = repeat(texture.shape[0],g.PITCH/scale[1])
        patch += cv.remap(texture,*np.meshgrid(uq,vq),cv.INTER_LINEAR)*strength
    atlas[y:y+h,x:x+w,:3] = np.uint8(np.clip(patch[:,:,None]+[176,193,201],0,255))
    atlas[y:y+h,x:x+w,3] = 255
    ok,buf = cv.imencode('.webp',atlas,[cv.IMWRITE_WEBP_QUALITY,90])
    assert ok
    data = dict(planes=PLAN,offset=offset(),size=[width,int(heights[0])],
                blank=[x+pad,y+pad,w-2*pad,h-2*pad],faces=rows)
    print('atlas',data['size'],len(buf),'bytes')
    return data,buf.tobytes()


if __name__=='__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=CACHE)
    cli.add_argument('--write',action='store_true')
    opts = cli.parse_args()
    record,data = image(opts.cache.resolve())
    if opts.write:
        (OUT/'returns.json').write_text(json.dumps(record,separators=(',',':'))+'\n')
        (OUT/'returns.webp').write_bytes(data)
    assert record==json.loads((OUT/'returns.json').read_text())
    assert data==(OUT/'returns.webp').read_bytes()
