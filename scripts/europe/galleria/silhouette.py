"""Silhouette check on five clear-sky views. Uses final vertices,
not the fitted markers. No images or masks enter the runtime package.
"""
import argparse,json
from pathlib import Path
import numpy as np
import cv2 as cv
from frieze import read

def photo_mask(img):
    b,g,r=cv.split(img.astype('float32'))
    sky=((b-g>6)&(b-r>14)&(b>80))|((b>155)&(b-g>4)&(b-r>4))
    mask=(~sky).astype('uint8')
    mask=cv.morphologyEx(mask,cv.MORPH_CLOSE,np.ones((3,3),'uint8'))
    # Detached pigeons sitting on the marble ledge should not be measured
    # as metal sculpture. The connected central component is retained.
    _,labels,stats,_=cv.connectedComponentsWithStats(mask)
    return (labels==1+np.argmax(stats[1:,cv.CC_STAT_AREA])).astype('uint8')

def render(pose,xyz,triangles,w,h):
    _,cam,look,fov,_,up=pose
    f=np.subtract(look,cam)
    f/=np.linalg.norm(f)
    delta=xyz+[-107.5,8.9,0]-cam
    factor=.5*h/np.tan(np.deg2rad(fov*.5))/(delta@f)
    pt=np.stack([w/2+factor*(delta@np.cross(f,up)),h/2-factor*(delta@up)],axis=1)
    a=np.zeros((h,w),'uint8')
    faces=np.int32(np.rint(pt[triangles]*16))
    for tri in faces:cv.fillConvexPoly(a,tri,1,shift=4)
    return a

def cap_camera(ref,w,h):
    # Check an additional view from each end. Infer each camera exclusively
    # from the marble pedestal, with no marked point on the bronze cast.
    from scipy.optimize import least_squares
    from rosa import rotation
    if ref==14:
        knots=[[2.796,8.55,1.742,626,436],[-2.796,8.55,1.742,201,684],
               [2.796,8.55,-1.742,911,603],[2.065,7.436,1.161,629,621],
               [2.065,7.436,-1.161,816,699]]
        angle,lens=.873,1567
    else:
        knots=[[-2.796,8.55,1.742,191,202],[-2.796,8.55,-1.742,99,244],
               [2.796,8.55,1.742,321,257],[-2.065,7.436,1.161,192,259],
               [2.065,7.436,1.161,297,289],[-2.065,7.436,-1.161,133,277]]
        angle,lens=-.822,730
    pts=np.asarray(knots)
    def err(a,details=False):
        yaw,pitch,roll,move,dist,eye,f=a
        R=rotation(yaw,pitch,roll)
        p=np.array([-move,0,dist])@R
        cam=np.r_[-p[0],eye,-p[2]]
        q=(pts[:,:3]-cam)@R.T
        uv=np.array([w/2,h/2])+q[:,:2]/q[:,2:]*[f,-f]
        if details:
            error=np.sqrt(np.mean(np.sum((uv-pts[:,3:])**2,axis=1)))
            print('Rosa'+str(ref),'pedestal RMS',round(float(error),3))
            return ['rosa'+str(ref),(cam+[-107.5,0,0]).tolist(),
                    (cam+100*R[2]+[-107.5,0,0]).tolist(),
                    np.rad2deg(2*np.arctan(.5*h/f)),0,R[1].tolist()]
        return np.r_[((uv-pts[:,3:])/(3 if ref==13 else 8)).ravel(),
                     (eye-1.68)/.18,(f-lens)/(.15*lens),roll/.02]
    fit=least_squares(err,[angle,.115 if ref==13 else .496,0,0,20,1.65,lens],
                      bounds=([angle-.7,-.2,-.1,-9,7,1.1,lens*.6],
                              [angle+.7,.9,.1,9,60,2.4,lens*1.4]),loss='soft_l1')
    corners=pts[:3,-2:]
    return err(fit.x,True),corners

def main(work):
    views=json.loads(Path(__file__).with_name('equestrian.json').read_text())
    xyz=np.fromfile(work/'cast.f32',dtype='<f4').reshape((-1,3))
    triangles=np.fromfile(work/'index.u32',dtype='<u4').reshape((-1,3))
    for key,idx,y0,y1 in [('rosa31',31,472,469),('rosa74',74,563,556),('victor1','victor1',613,660),
                          ('rosa13',13,0,0),('rosa14',14,0,0)]:
        full=read(work,idx)
        w=500 if idx==13 else 960
        h=round(w*full.shape[0]/full.shape[1])
        pic=cv.resize(full,(w,h),interpolation=cv.INTER_AREA)
        y,x=np.indices((h,w))
        if idx in [13,14]:
            pose,corners=cap_camera(idx,w,h)
            (u,v),(u1,v1),(u2,v2)=corners
            keep=y<v-6+(x-u)*np.where(x<u,(v1-v)/(u1-u),(v2-v)/(u2-u))
        else:
            pose=next(v for v in views if v[0]==key)
            keep=y<y0+x*(y1-y0)/w
        photo=pic.copy()
        photo[~keep]=[254,188,159]
        observed=photo_mask(photo)
        predicted=render(pose,xyz,triangles,w,h)*keep
        edge=lambda m:(m-cv.erode(m,np.ones((3,3),'uint8'))).astype(bool)
        distance=lambda e:cv.distanceTransform((~e).astype('uint8'),cv.DIST_L2,cv.DIST_MASK_PRECISE)
        a,b=edge(observed),edge(predicted)
        lengths=np.r_[distance(a)[b],distance(b)[a]]
        iou=(observed&predicted).sum()/(observed|predicted).sum()
        print(key,'IoU',round(float(iou),4),'median and p90 distance',np.percentile(lengths,[50,90]).round(2))
        proof=(pic*.53).astype('uint8')
        proof[observed>0]=(pic[observed>0]*.84).astype('uint8')
        proof[a]=[0,196,255]
        proof[b]=[232,245,15]
        cv.imwrite(str(work/(key+'-outline.jpg')),proof)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('work',type=Path)
    main(p.parse_args().work)
