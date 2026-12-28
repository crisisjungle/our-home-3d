"""Measure the lossy display subset against the two unused film intensities.

Use the GPU's actual decoded centre, normal, scales and magnitude, including
the game's triangle anchor. Evaluate with a common *linear*, neutral film
background in the CPU renderer. This is a cross-view test of the field, not
a quality metric for a screenshot under a different season or lighting.
"""
from pathlib import Path
import json
import sys
import os
import cv2 as cv
import numpy as np
from scipy.spatial import cKDTree
from rock36 import (TEST, REGIONS, prepare, initial, normalize, picture)


def unpack(path):
    p = np.fromfile(path,dtype='<f4').reshape(-1,16)
    assert len(p)>0 and np.isfinite(p).all(), path
    assert np.min(p[:,12:15])>0 and np.all((p[:,3]>=0)&(p[:,3]<=1)), path
    s = np.empty_like(p)
    flip = [-1.,1.,1.]
    s[:,:3] = p[:,[0,2,1]]*flip
    s[:,3:6] = p[:,8:9]
    s[:,6] = p[:,3]
    norm = p[:,[4,6,5]]*flip
    east = normalize(np.column_stack([norm[:,2],np.zeros(len(p)),-norm[:,0]]))
    basis = np.stack([east,np.cross(norm,east),norm],axis=1)
    s[:,7:] = (basis*p[:,12:15,None]).reshape(-1,9)
    return s


def validate(folder,name):
    output=unpack(folder/(name+'.f32'))
    fitted=np.load(folder/(name+'-gs.npz'))['splats']
    ds,ix=cKDTree(fitted[:,:2]).query(output[:,:2])
    assert ds.max()<.006 and len(np.unique(ix))==len(output)
    pos,normal,w,chart,shots=prepare(folder,name)
    valid,start=initial(pos,normal,w,shots)
    baseline=start.copy()
    baseline[:,3:6]=chart[valid,None]+.5
    subset=output.copy()
    subset[:,:3]=fitted[ix,:3]
    delta=np.abs(output[:,2]-subset[:,2])
    metrics={'count':len(output),'dz_median_p95_max_m':np.percentile(delta,[50,95,100]).round(4).tolist(),
             'dz_gt1m':int((delta>1).sum()),'xy_max_m':round(float(ds.max()),6)}
    for q in shots:
        if q['id'] not in TEST:continue
        back=np.full((*q['x'].shape,3),.5,'f4')
        control=picture(start,q,back)
        base=picture(baseline,q,back)
        full=picture(fitted,q,back)
        raw=picture(subset,q,back)
        actual=picture(output,q,back)
        # Cover all common interior support, including holes introduced by
        # pruning, rather than selecting pixels by rendered contrast.
        # Blur a mask derived from initial coverage to omit only borders.
        radius=max(1,round(18*q['ppm']))
        mask=cv.boxFilter((control[:,:,3]>.5).astype('f4'),-1,(radius*2+1,radius*2+1))
        keep=(control[:,:,3]>.745)&(q['mask']>.68)&(mask>.98)
        ref=q['x'][keep]
        def measure(value):
            t=value[:,:,0][keep]
            return [round(float(np.mean(np.abs(t-ref))),6),round(float(np.corrcoef(t,ref)[0,1]),5)]
        metrics[q['id']]=dict(samples=len(ref),ortho=measure(base),full=measure(full),
                               subset=measure(raw),display=measure(actual))
    print(name,metrics,flush=True)
    return metrics


def verify(score, field):
    """Check the selected patches, including the shipping quantisation.

    The 1 m check limits displacement from the fitted centre by the
    terrain anchor. It does not bound the error relative to the ground.
    """
    expected = {p['name']:p['count'] for p in field['patches']}
    assert expected and sum(expected.values())==field['count']
    assert set(score)==set(expected), (set(score),set(expected))
    for name, count in expected.items():
        s = score[name]
        assert s['count']==count and s['dz_gt1m']==0, name
        # A half-step on each horizontal axis, plus float32 decoding.
        assert s['xy_max_m']<.0057, name
        for shot in TEST:
            trial = s[shot]
            error, corr = trial['display']
            ref_error, ref_corr = trial['ortho']
            assert trial['samples']>0 and error<ref_error and corr>ref_corr, (name,shot,trial)


if __name__=='__main__':
    folder=Path(sys.argv[1])
    os.environ['SPLAT_SO']=str(folder.resolve()/'project.so')
    field = json.loads((Path(__file__).resolve().parents[4]/'web'/'iceland'/'survey-field.json').read_text())
    names = [p['name'] for p in field['patches']]
    assert set(names)<=set(REGIONS) and len(set(names))==len(names)
    score={k:validate(folder,k) for k in names}
    (folder/'display-validation.json').write_text(json.dumps(score,indent=2)+'\n')
    verify(score,field)

