#!/usr/bin/env python3
"""Dall'Orto plates 3411-3414 and 3260. Arendt floor plate, 2025.
Run with the external study directory as argument. Only the five vertical
artworks and the marble face of this very bay contribute texels.
"""
from plates import *
from rosario import rotate
import os

def detail(base,negative,ref,orig,dest):
    """SIFT guided by four approximate corners. Estimate on corresponding
    *paint* only. Withhold 20% before fitting, reject distant matches."""
    a=patches[base]
    b=image(negative)
    h,w=a.shape[:2]
    corners=np.float32(dest)
    seed=matrix(negative,orig,(100,100),ref)
    seed=cv.getPerspectiveTransform(np.float32([[0,0],[100,0],[100,100],[0,100]]),corners)@seed
    small=cv.warpPerspective(b,seed,(w,h),flags=cv.INTER_LANCZOS4)
    mask=np.zeros((h,w),dtype='u1')
    cv.fillPoly(mask,[np.int32(dest)],255)
    sift=cv.SIFT_create(contrastThreshold=.021)
    def descriptors(src):
        gray=cv.cvtColor(src,cv.COLOR_RGB2GRAY)
        gray=cv.createCLAHE(2.2,(12,14)).apply(gray)
        k,d=sift.detectAndCompute(gray,cv.erode(mask,np.ones((9,9),'u1')))
        return np.float32([q.pt for q in k]),np.sqrt(d/(np.sum(d,axis=1,keepdims=True)+1e-6))
    P,U=descriptors(a)
    Q,V=descriptors(small)
    indices=np.int32([(p.queryIdx,p.trainIdx) for p,q in cv.BFMatcher().knnMatch(U,V,k=2) if p.distance<.798*q.distance and np.linalg.norm(P[p.queryIdx]-Q[p.trainIdx])<35.])
    assert len(indices)>=15,(negative,len(indices))
    p,q=indices.T
    train=np.arange(len(indices))%5!=2
    H,m=cv.findHomography(Q[q[train]],P[p[train]],cv.RANSAC,2.67)
    errs=np.linalg.norm(cv.perspectiveTransform(Q[q][None],H)[0]-P[p],axis=-1)
    print(negative,len(p),'pairs, inliers',int(m.sum()),'control count',int((~train).sum()),'median pre/post',
       round(np.median(np.linalg.norm(Q[q[~train]]-P[p[~train]],axis=1)),2),round(np.median(errs[~train]),2))
    region=cv.warpPerspective(b,H@seed,(w,h),flags=cv.INTER_LANCZOS4)
    # Preserve the lower exposures and overall hue of the complete hanging.
    blurred=lambda x:cv.GaussianBlur(x.astype('f4'),(51,51),11.7)
    region=region.astype('f4')*(np.maximum(1,blurred(a))/np.maximum(1,blurred(region))).clip(.676,1.422)
    t=np.clip((cv.distanceTransform(mask,cv.DIST_L2,3)-5.)/12.,0.,1.)[...,None]*.84
    a[:]=np.clip(a*(1.-t)+region*t,0,255).astype('u1')

def wall():
    """Texels from the actual visible wall, right of the east angle.
    The two obscured strips use the SAME wall, shifted along a course.
    Dark edges under the exhibit are retained for contact and shading.
    The return at the far right is outside the frame."""
    m=image('mx0H')
    v=np.array(json.loads((here/'rosario.json').read_text())['pose'])
    cam,ray,R=rotate(v)
    W,H=2800,784
    u=np.linspace(-7.88448393,9.58575385,W)
    y=np.linspace(4.90,0,H)
    U,Y=np.meshgrid(u,y)
    def sample(U,Y,d=0.):
        uv=cam(np.stack((U,Y,np.broadcast_to(d,U.shape)),-1))
        return cv.remap(m,np.float32(uv*m.shape[1]/1248.),None,cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    a=sample(U,Y)
    def fill(test,u):
        active=np.asarray(test)>0
        uu=np.asarray(u)[active]
        yy=Y[active]
        b=np.vstack([sample(uu[i:i+30000,None],yy[i:i+30000,None])[:,0] for i in range(0,len(uu),30000)])
        k=np.clip(np.broadcast_to(test,U.shape)[active],0,1)[:,None]
        a[active]=np.uint8(a[active]*(1.-k)+b*k)
    # Use the unlettered stone, not the two Sforza tablets. Their
    # physical panels are fitted separately in the model.
    def spare(lo,hi,u):
        fill(np.minimum(U-lo,hi-U)*49,u)
    spare(-6.963,-5.41,U+1.99)
    # Actual dark bedding of the lowest course on the return, the left
    # edge of the photograph and the scroll beyond the frame are excluded.
    spare(-7.91,-6.921,U+3.465)
    fill(np.minimum(U+3.38,-1.579-U)*38*np.clip(np.minimum(Y-1.43,3.393-Y)*41,0,1),U-1.984)
    spare(-1.839,-.161,U+4.967)
    spare(-.191,1.361,U-5.175)
    fill(np.minimum(U-1.302,3.103-U)*41*np.clip(np.minimum(Y-1.098,4.117-Y)*24,0,1),U+1.914)
    spare(4.958,6.436,U-10.02)
    spare(6.41,8.147,U-3.219)
    spare(8.103,9.611,U-13.544)
    # Clip out the top and the wall socket in the borrowed courses.
    fill(np.minimum(U-3.487, Y-4.014)*19, -5.226+(U-3.487)%1.75)
    fill(np.minimum(np.minimum(U+1.967,-.151-U), Y-4.022)*16,U-3.327)
    for sx in [-.329,2.724,7.857]:
        fill(np.minimum(.093-np.abs(U-sx),.063-np.abs(Y-1.239))*38,U*0+3.455+(U-sx))
    # Only the exposed face below the sill; the last millimetres are
    # covered by the profiled ledge, rather than duplicating its shadow.
    a=a[96:].copy()
    u=np.linspace(-5.866,5.866,1920)
    y=np.linspace(1.,0.,176)
    U,Y=np.meshgrid(u,y)
    Z=.126-.606*Y
    # Keep the measured central and left sloping stone. The right half
    # lies above the photograph so re-use the same marble courses.
    safe=np.where(U<-4.56,U+3.971,np.where(U<.598,U,-4.432+(U-.598)%4.299))
    b=sample(safe*(1.-.038*Y),4.562+.874*Y,Z)
    b=cv.bilateralFilter(b,3,22,1.1)
    patches['gospelLip']=b
    if os.getenv('PROOF'):
        Image.fromarray(b).save(work/'milan/choirWalls/gospelLip.jpg',quality=95)
        Image.fromarray(a).save(work/'milan/choirWalls/gospelWall.jpg',quality=95)
    patches['gospelWall']=a

def east_stone():
    """Project only the readable parts of the exposed respond. No light
    source, sign, pillar shadow, or window is painted onto another face."""
    from returns import section,project
    cfg=json.loads((out/'returns.json').read_text())
    fit=cfg['fit']
    P=section(fit)
    img=image('mx0H')
    # 3.86 m of exposed circumference. Forward-facing flutes come from
    # the registered projection. For the hidden turn, use adjacent stone
    # at precisely the same height, without mirroring the other inscription.
    y=np.linspace(6.676,1.211,1258)
    pix=np.stack([project(P(t,107.,1.)) for t in y])
    # Do not project the edge of the adjacent inscribed slab onto a shaft.
    ix=np.linspace(0.,180.,822)
    d=np.broadcast_to(np.where(ix<50,ix*.991+47.34,ix),(len(y),len(ix))).copy()
    src=cv.remap(pix.astype('f4'),d.astype('f4'),np.broadcast_to(np.arange(len(y))[:,None],d.shape).astype('f4'),cv.INTER_LINEAR)
    x=src[:,:,0]
    yy=src[:,:,1]
    # A white label is mounted on the lowest shaft. It is modelled on
    # only one side. Also exclude the two lights and their optical flare.
    mirror=np.maximum.reduce([
        np.minimum.reduce([(x-139.)/22.,(295.-yy)/24.,(yy-137.)/19.]),
        np.minimum.reduce([(143.-x)/3.9,(391.-yy)/4.8,(yy-362.)/6.4,(x-93.)/5.7]),
        np.minimum.reduce([(x-157.)/4.,(333.-yy)/4.6,(yy-301.)/3.9,(186.-x)/4.])])
    mirror=np.clip(mirror,0,1)
    alt=np.dstack((121.+(x-161.)*.52,yy-4.3))
    b=np.float32(alt)
    b[:,:,0]=np.where(yy<300,b[:,:,0],x+37.)
    b[:,:,0]=np.where(x>154,np.where(yy<300,b[:,:,0],x-90.),b[:,:,0])
    get=lambda p:cv.remap(img,np.float32(p*img.shape[1]/1248.),None,cv.INTER_LANCZOS4,borderMode=cv.BORDER_REFLECT_101)
    patch=get(src)*(1.-mirror[:,:,None])+get(b)*mirror[:,:,None]
    # Reserve the upper arc to continue the stone past the lens.
    patches['eastShaft']=np.clip(patch,0,255).astype('u1')
    # Flat and rolled courses reflect warm light from the inlay. Separate
    # varying polished highlights from the colour of the base.
    paste('eastFoot','mx0H',1248,[(81,439),(218,439),(231,520),(55,522)],554,301)
    if os.getenv('PROOF'):
        for k in ('eastShaft','eastFoot'):
            Image.fromarray(patches[k]).save(work/('milan/choirWalls/'+k+'.jpg'),quality=96)

def south():
    # Dall'Orto #3412, inner edge of the straight rails, not the backing.
    M=paste('silk','da175',728,[(123,184),(636,103),(649,900),(101,856)],1056,1472)
    # Central panel is also available head-on, as is the last pair of
    # mysteries. Use the measured pose of the separately mounted textile.
    if os.getenv('PROOF'):
        def mapped(m,q):
            return np.rint(cv.perspectiveTransform(np.float32([q]),m)[0]).astype('i4').tolist()
        def A(q):
            return mapped(M,np.asarray(q)*image('da175').shape[1]/728.)
        print(A([(232,274),(510,240),(509,696),(222,688),(514,503),(613,501),(620,685),(512,696)]))
    detail('silk','da176',414,[(32,20),(368,-22),(369,552),(15,547)],
        [(261,239),(827,239),(822,1120),(259,1116)])
    detail('silk','da177',347,[(58,-10),(334,-10),(334,502),(49,502)],
        [(832,756),(1005,756),(1009,1117),(827,1117)])
    paste('elisa','da171',607,[(135,97),(489,86),(534,234),(103,247)],966,422)
    paste('massimo','da172',505,[(47,28),(452,27),(495,194),(17,191)],990,416)
    paste('pieta','da173',585,[(72,44),(505,44),(556,712),(31,712)],874,1192)
    # Remove the slight keystone of the physical tablet. The small plaque
    # below is significantly further back than the projecting black fascia.
    paste('crismon','da178',526,[(26,9),(477,9),(490,728),(19,728)],772,1196)
    paste('crismonText','da178',526,[(109,721),(411,721),(413,804),(109,804)],761,207,1.02)
    if os.getenv('PROOF'):
        for k,v in patches.items():
            Image.fromarray(v).save(work/('milan/choirWalls/'+k+'.jpg'),quality=96)
    wall()
    east_stone()
    pack('rosario',3280)
if __name__=='__main__':
    south()
