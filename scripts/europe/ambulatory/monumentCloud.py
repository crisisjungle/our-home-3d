"""Orient Dall'Orto photos relative to the axial monument. Run resect.py
with CF 155 156 157 158 159 160 161 164 165 166 167 168 169 170 from the external photo folder.
No local 3D scans are required. The association to physical scale remains
conditional on the opening and the camera fit (confessionals.py).
"""
import sys,os
from dedication import *
import pycolmap as pc
from pathlib import Path
from scipy.spatial.transform import Rotation as Rot
import cv2 as cv
widths={155:1024,156:692,158:673}
def register(root):
    model=pc.Reconstruction(root)
    geometry=json.loads((out/'dedication.json').read_text())
    plates=json.loads((here/'dedication.json').read_text())['photos']
    P=geometry['tablet']
    m=template(P)
    allFrames()
    images={int(im.name[2:5]):im for im in model.images.values()}
    anchor=155
    pose=plates[str(anchor)]
    # Initialize from the plate, using the metric size of the other
    # baseline as a soft prior. All points are in u / h / d coordinates.
    c=frame.T@(np.array(pose['eye'])-datum)
    a=frame.T@(np.array(pose['target'])-datum)
    y=frame.T@np.asarray(pose['up'])
    z=c-a
    z/=np.linalg.norm(z)
    x=np.cross(y,z)
    R=np.column_stack((x,-y,-z))
    T0=images[anchor]
    O=T0.projection_center()
    r=R@T0.cam_from_world().rotation.matrix()
    def project(id,p):
        im=images[id]
        k=im.camera.params
        coord=p@im.cam_from_world().rotation.matrix().T+im.cam_from_world().translation
        a=coord[:,:2]/coord[:,2:]
        return a*k[0]*(1+k[3]*np.sum(a*a,axis=1,keepdims=True))+k[1:3]
    def control(id):
        *_,labels,xy,hold=frames[id]
        real=np.array([m[k] for k in labels])
        return real,xy,hold
    def inverse(q,a):
        C=q[0:3]
        A=Rot.from_rotvec(q[3:6]).as_matrix()@r
        return (a-C)@A/q[6]+O
    observations={id:control(id) for id in widths}
    base=np.r_[c,0.,0.,0.,.435]
    sd=np.r_[.641,.57,.727,.18,.18,.14,.172]
    def resid(q,verbose=False):
        errors=[(q-base)/sd]
        for id,(pts,xy,h) in observations.items():
            est=project(id,inverse(q,pts))*widths[id]/images[id].camera.width
            a=est-xy
            errors.append(a[~h].ravel()/4.2)
            if verbose:print(id, 'train', (~h).sum(), np.sqrt((a[~h]**2).sum(axis=1).mean()).round(3), 'detail', h.sum(), np.sqrt((a[h]**2).sum(axis=1).mean()).round(3))
        return np.concatenate(errors)
    q=least_squares(resid,base,loss='soft_l1',f_scale=1.26,x_scale='jac').x
    resid(q,True)
    print('center, rot, scale',q.round(6))
    C=q[:3]
    M=Rot.from_rotvec(q[3:6]).as_matrix()@r
    to_world=lambda a:(a-O)@M.T*q[6]+C
    records={}
    for id,im in images.items():
        centre=to_world(im.projection_center())
        F=M@im.cam_from_world().rotation.matrix().T
        k=im.camera.params
        records[id]=dict(centre=centre.round(8).tolist(),matrix=F.round(8).tolist(),
            lens=k.round(8).tolist(),dim=[im.camera.width,im.camera.height])
        print(id,im.num_points3D,'at',centre.round(4))
    points=[]
    for key,p in model.points3D.items():
        w=to_world(p.xyz)
        dirs=np.array([to_world(model.images[t.image_id].projection_center())-w for t in p.track.elements])
        dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
        span=np.degrees(np.arccos(np.clip((dirs@dirs.T).min(),-1.,1.)))
        if not np.all(np.isfinite(w)):continue
        points.append([*w,p.error,len(dirs),span])
    a=np.array(points)
    good=a[(a[:,3]<2.8)&(a[:,5]>6.)&(a[:,2]>-.15)&(a[:,2]<1.4)]
    print('estimated',len(a), 'mean',model.compute_mean_reprojection_error(),'usable',len(good))
    return records,good
def closeups(records):
    # COLMAP uses right, down, forward. Reorient both the camera eye and
    # the optical frame. The free walk lens has no barrel distortion.
    shots={}
    for number,m in records.items():
        R=frame@np.array(m['matrix'])
        eye=datum+frame@np.array(m['centre'])
        w,h=m['dim']
        f,cx,cy,k=m['lens']
        shots[str(number)]=dict(eye=eye.round(7).tolist(),target=(eye+6*R[:,2]).round(7).tolist(),
            up=(-R[:,1]).round(7).tolist(),fov=round(float(np.degrees(2*np.arctan(h/(2*f)))),7),
            w=w,h=h,hShift=round(1-2*cx/w,7),shift=round(1-2*cy/h,7),radial=k)
    (here/'carlo.json').write_text(json.dumps(shots,indent=2)+'\n')

if __name__=='__main__':
    p=Path(sys.argv[1])/'milan/choirWalls'/('sf'+(sys.argv[2] if len(sys.argv)>2 else 'CF'))/'model/0'
    records,points=register(p)
    root=p.parent.parent
    (root/'metric.json').write_text(json.dumps(records,indent=2)+'\n')
    np.save(root/'metric.npy',points)
    if root.name=='sfCF':closeups(records)
    x,y,z=points[:,:3].T
    for tag,l,r,b,t in [('face',-.63,.63,1.25,3.29),('names',1.37,2.19,1.28,3.43),('base',-.51,.51,.52,.933),
        ('time',-1.264,-.58,2.28,3.654),('eternity',.62,1.259,2.315,3.584),('bust',-.36,.36,3.73,4.74)]:
        q=z[(x>=l)&(x<=r)&(y>=b)&(y<=t)]
        print(tag,len(q),np.percentile(q,[5,20,50,90,98]).round(4) if len(q) else '')
