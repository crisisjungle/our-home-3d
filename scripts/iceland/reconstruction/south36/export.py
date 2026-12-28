"""Export a surface-anchored rendering subset of the 3DGS survey.

The original PLY stays in the working directory. The web build keeps
the fitted east and north, displacement relative to the tangent plane,
three scales and a normal. East in this fit is exactly the local east
tangent, so a second rotation vector need not be quantized. The central
grey value carries no contrast and has no effect on the ground shader.
"""
from pathlib import Path
import base64
import json
import subprocess
import sys
import zlib

import numpy as np
from rock36 import REGIONS


def rendered_height(xy):
    # Use the same diagonal, nested grid transitions and river bed the
    # player will walk on. Reject outliers rather than moving the ground.
    reader = Path(__file__).with_name('probe-gs.cjs')
    points = (np.round(xy*128.)/128.).astype('<f4')
    z = subprocess.check_output(['node',str(reader),'--height'],input=points.tobytes())
    result = np.frombuffer(z,dtype='<f4')
    assert len(result)==len(xy) and np.isfinite(result).all()
    return result


def pack(folder, name):
    survey = json.loads((folder/(name+'-gs.json')).read_text())
    for i in survey['check']:
        score = survey['stats'][i]
        a, b = score['final'], score['baseline']
        if a[1] < .6 or a[0] >= b[0] or a[1] <= b[1]:
            print(name,'insufficient cross-view agreement',i,a,b)
            return None
    e,n,w,h = REGIONS[name]
    data = np.load(folder/(name+'-gs.npz'))
    s, base = data['splats'], data['base']
    axes = s[:,7:].reshape(-1,3,3)
    radii = np.linalg.norm(axes,axis=2)
    orientation = axes/radii[:,:,None]
    normal = orientation[:,2]
    assert np.max(np.abs(orientation[:,0,1])) < 1.e-6
    assert np.min(normal[:,2]) > .47
    relative = np.sum((s[:,:3]-base[:,:3])*normal,axis=1)/normal[:,2]
    # Taper the entire footprint. Prune weak luminance, never construct
    # a sharp border from sun shadows or add black-and-white albedo.
    rim = np.minimum(w/2-np.abs(s[:,0]-e),h/2-np.abs(s[:,1]-n))
    t = np.clip((rim-1.5)/32.,0,1)
    alpha = s[:,6]*(t*t*(3.-2.*t))
    ground = rendered_height(s[:,:2])
    display = ground+.112+np.clip(relative*.38,-.086,.156)
    dz = np.abs(display-s[:,2])
    trust = np.clip((.99-dz)/.38,0,1)
    alpha *= trust*trust*(3.-2.*trust)
    # Dropping all but high-contrast samples left a salt-and-pepper
    # response after projection. Keep the midtones between the highlights.
    keep = (alpha*np.abs(s[:,3]-.5)>.009)
    x,y = e-w//2,n-h//2
    q = np.rint((s[:,:2]-[x,y])*128).astype('<u2')
    assert q[keep].max()<65535
    scalar = np.column_stack([relative*.5+.5,.5+.93*(s[:,3]-.5),alpha,normal[:,:2]*.5+.5,
                              radii[:,:2]/1.12,radii[:,2]/.375])
    raw = np.column_stack([q.view('u1'),np.round(255*np.clip(scalar,0,1)).astype('u1')])
    raw = np.ascontiguousarray(raw[keep].T)
    assert raw.shape[0]==12
    payload = base64.b64encode(zlib.compress(raw.tobytes(),9)).decode()
    print(name,len(s),'->',raw.shape[1],len(payload))
    return dict(name=name,e=x,n=y,width=w,height=h,count=raw.shape[1],bytes=payload)


if __name__=='__main__':
    source = Path(sys.argv[1])
    patches = list(filter(None,(pack(source,key) for key in REGIONS)))
    out = dict(count=sum(p['count'] for p in patches),patches=patches)
    destination = Path(__file__).resolve().parents[4]/'web'/'iceland'/'survey-field.json'
    destination.write_text(json.dumps(out,separators=(',',':'))+'\n')
    print(destination, out['count'])

