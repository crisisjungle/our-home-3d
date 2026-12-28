"""Pack the selected anisotropic primitives for the offline WebGL flight.

Retain the learned contour and gradient scales and the surface normal, plus
the opacity and vertical displacement of each centre from its support. The
absolute ENU altitude is reattached to the edited ground in the renderer.
Only static, well-supported rock and grass details enter this file. The
unabridged world-space model remains in the separate research directory.
"""
from pathlib import Path
import base64,json,zlib
import numpy as np
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
from PIL import Image
from geo import ROOT
from albedo import ramp

NORTH_ORIGIN=320.
NORTH_SCALE=32.

def encode(field):
    raw=np.ascontiguousarray(field,'uint8').T.copy().tobytes()
    return base64.b64encode(zlib.compress(raw,9)).decode()

def extract(source):
    # These runtime zones address the Lambertian detail only. Of the two
    # solutions on the same corrected terrain, the first-order colour
    # gradient is most predictive in the Adam result. Ambient shadow and
    # low-frequency colour are deliberately supplied by the terrain.
    run={'face-registered':'face-crags','crown':'crown4-crags','terrace':'terrace-ridge'}.get(source,source)
    field=np.load(Path('models')/run/'layer.npz')
    s=field['splats']
    grid=field['xyz']
    mask=field['mask']
    scale=np.linalg.norm(s[:,7:].reshape(-1,3,3),axis=2)
    normal=s[:,13:]/np.maximum(1.e-5,scale[:,2:])
    rgb=s[:,3:6]
    shade=rgb@np.array([.26,.52,.22],np.float32)
    canvas=np.zeros(mask.shape,np.float32)
    canvas[mask]=shade
    def broad(sigma):
        weight=gaussian_filter(mask.astype('f'),sigma)
        return (gaussian_filter(canvas,sigma)/np.maximum(.01,weight))[mask]
    local=broad(4.)
    field=broad(22.)
    confidence=ramp(1.,7.5,distance_transform_edt(mask)[mask])
    feature=np.log(shade+.04)-np.log(local+.04)
    steep=1.-np.maximum(0.,normal[:,2])
    # Thin the smooth meadow, where high-frequency detail can be drawn
    # with a single material lookup at a much lower GPU cost.
    minimum=21. if source=='terrace' else 90.
    support=(confidence>.15)&(s[:,2]>minimum)&(s[:,2]<458.)&(normal[:,2]>.123)
    cut={'face-registered':.155,'east':.106,'north':.144,'crown':.384,'terrace':.255}[source]
    select=support&(np.abs(feature)>cut-steep*.045)
    # Remove the spatially varying incident light of the source day.
    albedo=rgb*np.clip(.372/(.055+field[:,None]),.72,1.5)
    albedo*=np.clip(1.+.32*feature[:,None],.78,1.26)
    opacity=s[:,6]*confidence*ramp(.048,.231,np.abs(feature))
    if source in ('crown','face-registered','terrace'):
        e,n,z=s[:,:3].T
        center=ramp(145.,204.,z)*ramp(87.,154.,e)*ramp(455.,394.,e)*ramp(1550.,1420.,n)
        toe=ramp(572.,662.,n)*ramp(997.,930.,n)*ramp(169.,123.,z)*ramp(93.,128.,e)*ramp(509.,474.,e)
        if source=='crown':
            # Control the apparent size of the high-contrast extremes in
            # the foreshortened views. Their radiance still carries a deep
            # shadow from the training photo. Keep diffuse information and
            # local contrasts after removing its large-scale light field.
            neutral=np.clip(.363/(.039+field[:,None]),.65,2.64)
            mapped=np.clip(rgb*neutral,.064,.77)
            albedo=.74*mapped+.26*np.clip(.365+.42*feature[:,None],.09,.71)
            opacity=s[:,6]*confidence*center*ramp(.095,.44,np.abs(feature))
            select&=(opacity>.115)&(normal[:,1]<.2)
        elif source=='terrace':
            # Four exposures but only three independent positions. Drop
            # back-facing samples, shadows, and the low shoreline where
            # vehicles have changed between flights.
            toe*=ramp(.034,-.28,normal[:,1])*ramp(22.,41.,z)
            neutral=np.clip(.372/(.034+field[:,None]),.65,2.29)
            contrast=np.clip(1.+1.28*feature[:,None],.32,1.83)
            tint=np.array([.395,.384,.235],np.float32)
            albedo=.72*np.clip(rgb*neutral,.064,.8)+.28*tint*contrast
            opacity=s[:,6]*confidence*toe*ramp(.112,.45,np.abs(feature))
            select&=opacity>.095
        else:
            opacity*=(1.-center)*(1.-toe)
            select&=opacity>.09
    else:
        # The northern and eastern photos are in deep shadow. Keep their
        # small colour changes but restore the missing diffuse illumination
        # with the co-registered material map before runtime relighting.
        e,n,z=s[:,:3].T
        img=np.asarray(Image.open(ROOT/'web/iceland/slope.webp'),np.float32)/255.
        uv=[(2368.-n)*2.-.5,(e+480.)*2.-.5]
        base=np.array([map_coordinates(a,uv,order=1) for a in img.transpose(2,0,1)]).T
        diffuse=rgb*np.clip(.371/(.033+field[:,None]),.67,2.74)
        f=np.clip(feature[:,None]*1.81,-.58,.72)
        albedo=.32*diffuse+.68*base*(1.+f)
        # Give the better observed face priority near the seam, spreading
        # the handover over tens of metres instead of cutting at a ridge.
        outside=ramp(0.,1.,(n-1345.)/198.+(e-475.)/253.)
        side=ramp(.04,.77,normal[:,0]-.51*normal[:,1]+(e-326.)*.0026)
        if source=='north':
            weight=(1.-.78*side)*ramp(1395.,1555.,n)
        else:
            weight=(.36+.64*side)*np.maximum(outside,ramp(278.,475.,e))
        opacity=s[:,6]*confidence*ramp(.017,.181,np.abs(feature))*weight
        select&=(opacity>.094)
    residual=s[:,2]-grid[:,:,2][mask]
    vect=lambda w:np.rint(np.clip(w,0.,1.)*255.).astype('u1')
    q=np.zeros((select.sum(),14),np.uint8)
    E=(s[select,0]+164.)*80.
    N=(s[select,1]-NORTH_ORIGIN)*NORTH_SCALE
    assert min(E.min(),N.min())>=0 and max(E.max(),N.max())<65535
    east=np.rint(E).astype('<u2')
    north=np.rint(N).astype('<u2')
    q[:,0:4]=np.column_stack([east,north]).view('u1').reshape(-1,4)
    q[:,4]=vect(.5+residual[select]*2.5)
    q[:,5:8]=vect(albedo[select])
    q[:,8]=vect(opacity[select])
    # The hemisphere is always upward. Encode polar angles rather than
    # quantising two vector components at the singular rim of the disk.
    q[:,9]=vect(.5+np.arctan2(normal[select,1],normal[select,0])/(np.pi*2))
    q[:,10]=vect(normal[select,2])
    q[:,11:14]=vect((np.log2(scale[select])+4.)/5.5)
    print(source,'input',len(s),'retained',len(q),flush=True)
    return q

def publish():
    layers={name:extract(name) for name in ['face-registered','crown','north','east','terrace']}
    points=np.concatenate(list(layers.values()))
    encoded=encode(points)
    print('count',len(points),'bytes',len(encoded))
    pack=dict(count=len(points),zones={k:len(q) for k,q in layers.items()},
              northOrigin=NORTH_ORIGIN,northScale=NORTH_SCALE,bytes=encoded)
    (ROOT/'web/iceland/rock-field.json').write_text(json.dumps(pack,separators=(',',':'))+'\n')
if __name__=='__main__':publish()
