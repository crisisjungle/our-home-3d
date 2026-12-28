"""Estimate a similarity from a COLMAP block to the local map in ENU.

The thirteen-second view has five manually picked image positions. Its
silhouette and the five points provide a starting pose. Align the visible
static terrain using robust point-to-surface distance and a held-out subset.
This is a consistency check against the DEM, not surveyed ground control.
"""
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates
import pycolmap as c
import json,sys
import cv2
from geo import Ground,axes,project
from depth import depth,frontal
from splat import camera

SEED=np.array([-53.1167064,199.485607,93.268259,.308548,.027198,.021531312,1974.054])
BORESIGHT='caio_013.jpg'
LANDMARKS=np.array([[-156,709,24],[-159.8,677.5,17],[-93.1,650.5,26],[-66.1,630.5,29],[238,1452,463]])
TARGETS=2.*np.array([[51,535],[21,554],[197,533],[255,529],[535,77]])
W,H=2400,1350

def to_map(P,par):return P@axes(*par[3:6])*par[6]+par[:3]

def extrinsics(im):
    mat=im.cam_from_world().matrix()
    return mat[:,:3].copy(),im.projection_center().copy()

def main(folder):
    g=Ground()
    r=c.Reconstruction(folder/'map/0')
    ref=r.find_image_with_name(BORESIGHT)
    R,C=extrinsics(ref)
    f=ref.camera.focal_length
    K=ref.camera.calibration_matrix()
    pp=K[:2,2]-np.array([W*.5,H*.5])
    print(BORESIGHT,f,r.summary())
    # Solve for scale from a DEM depth buffer, with a robust median.
    pts=sorted(r.points3D.items())
    def points(s):return np.array([x.xyz for k,x in s])
    track=np.array([x.track.length() for k,x in pts])
    reproj=np.array([x.error for k,x in pts])
    seed=SEED.copy()
    seed[6]=f
    seed[3:5]+=pp*np.array([1.,-1.])/f
    print('f',f, 'landmarks pred.',(project(seed,LANDMARKS,W,H)+pp).round(1))
    V=(points(pts)-C)@R.T
    pixels=V@K.T
    u,v=(pixels[:,:2]/pixels[:,2:]).T
    G=g.points(-550,1040,370,2250,1.).astype('f')
    N=frontal(G)
    D=depth(G,np.array([[1.,0.,pp[0]],[0,1.,pp[1]],[0,0,1.]])@camera(seed,W,H),W,H)
    d=map_coordinates(D,[v-.5,u-.5],order=0)
    trusted=(V[:,2]>0)&(track>=5)&(reproj<1.)&(d>165)&(d<1920.)
    s=np.median(d[trusted]/V[trusted,2])
    print('initial scale',s,'from',trusted.sum(),'of',len(pts))
    p0=np.r_[seed[:6],s]
    def compare(t,points):
        a=to_map(points,t)
        j,i=a[:,1]-370,a[:,0]+550
        y=map_coordinates(G[:,:,2],[j,i],order=1,mode='nearest')
        up=map_coordinates(N[:,:,2],[j,i],order=1,mode='nearest')
        return (a[:,2]-y)*np.maximum(.26,up)
    A=to_map(V,p0)
    mask=trusted&(A[:,1]>420)&(A[:,1]<1770)&(A[:,0]>-400)&(A[:,0]<920)
    mask&=(A[:,2]>10.)&(A[:,2]<512.)&(np.abs(compare(p0,V))<69.)
    hold=np.zeros(len(pts),bool)
    hold[np.random.default_rng(2356).permutation(np.flatnonzero(mask))[::7]]=True
    p=p0.copy()
    def control(t):
        d=project(np.r_[t[:6],f],LANDMARKS,W,H)+pp-TARGETS
        return d/np.array([13.,11.,6.,6.,16.])[:,None]
    for threshold in [35.,13.,7.,4.]:
        train=mask&~hold&(np.abs(compare(p,V))<threshold)
        X=V[train]
        def cost(t):
            prior=(t-p0)/np.array([22,36,12,.028,.021,.011,s*.094])
            return np.r_[compare(t,X),np.tile(np.r_[control(t).ravel(),prior],32)]
        p=least_squares(cost,p,loss='soft_l1',f_scale=threshold*.27,
                        x_scale='jac',max_nfev=45,diff_step=4e-5).x
        print(threshold,len(X),p.round(5), 'unseen',np.percentile(np.abs(compare(p,V[hold])),[25,50,75,90]).round(3))
    distance=compare(p,V)
    A=to_map(V,p)
    used=mask&(np.abs(distance)<6.)
    print('final pixels',(project(np.r_[p[:6],f],LANDMARKS,W,H)+pp).round(1))
    np.savez_compressed(folder/'world.npz',xyz=A[used],track=track[used],error=reproj[used],hold=hold[used],height_error=distance[used])
    output=[]
    for num,im in sorted(r.images.items(),key=lambda x:x[1].name):
        U,eye=extrinsics(im)
        scene,name=im.name.split('_')
        pos=to_map((eye-C)@R.T,p)
        rot=U@R.T@axes(*p[3:6])
        M=K@np.column_stack((rot,-rot@pos))
        src=str(Path('work',scene,'input',name))
        entry=dict(file=src,M=M.tolist(),kind='autumn',gain=1.,centre=pos.tolist(),name=im.name)
        output.append(entry)
        if int(name.split('.')[0]) in (1,7,13,18,27):
            print(im.name,'centre',pos.round(2))
            pic=cv2.imread(src)
            Z=depth(G,M,W,H)
            edge=(Z<4000.).any(axis=0)
            y=np.argmax(Z<4000,0)[edge]
            x=np.arange(W)[edge]
            pic[y,x]=[0,255,0];pic[(y+1)%H,x]=[0,255,0]
            for u,v in cv2.perspectiveTransform(LANDMARKS.reshape(1,-1,3),M)[0]:
                cv2.circle(pic,(round(u),round(v)),9,(0,145,255),2)
            cv2.imwrite(str(folder/im.name),cv2.resize(pic,(1200,675)))
    stats=dict(images=len(output),tracks=len(pts),mean_reprojection_px=r.compute_mean_reprojection_error(),focal=f,
        usable=int(used.sum()),fit_mask=int(mask.sum()),excluded_evaluation_count=int(hold.sum()),
        terrain_error_p25_p50_p75_p90_m=np.percentile(np.abs(distance[hold]),[25,50,75,90]).tolist(),
        alignment=p.tolist(),views=output)
    (folder/'metric.json').write_text(json.dumps(stats,indent=1)+'\n')
    anchors={'caio_001.jpg','caio_013.jpg','caio_027.jpg','caio2_001.jpg','caio2_018.jpg'}
    (folder/'registered.json').write_text(json.dumps([v for v in output if v['name'] in anchors],indent=1)+'\n')

if __name__=='__main__':main(Path(sys.argv[1] if len(sys.argv)>1 else 'work/sfm'))

