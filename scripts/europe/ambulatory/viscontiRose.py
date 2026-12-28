"""Recover the north/south stone reveals and register the Visconti device
above the central light. Pixel observations use the 811 px view of
Zairon's Chorrosette 3, and independent 960 x 2370 mm-grid proofs.
"""
from viscontiMatch import *
# x/y, then xy in oblique (61) and frontal (62) grid proofs
roses=np.array([
 [286,125,304,255,310,257],[519,127,653,263,656,259],
 [366,132,424,265,425,264],[439,132,535,267,541,263],
 [403,163,474,319,483,314],
 [307,181,337,344,341,339],[497,180,619,343,626,341],
 [269,216,274,401,279,395],[532,215,678,405,685,396],
 [291,247,304,450,310,436],[515,244,647,447,650,435],
 [256,307,263,537,260,535],[551,306,688,541,701,537],
 [265,397,274,672,277,664],[535,394,680,678,687,668],
 [288,369,304,637,311,634],[517,371,646,643,652,644],
 [309,439,334,741,337,745],[497,437,617,745,625,744],
 [291,484,302,812,306,809],[513,482,651,808,653,806],
 [369,484,423,812,432,810],[438,481,531,814,532,809],
 [403,444,474,751,480,747],[403,518,476,875,480,864],
 [349,585,396,966,401,964],[461,584,559,968,562,962],
 [403,572,480,965,480,958]
],float)
def roseMap(log=False):
    a=roses[:,:2]
    # The frontal image is soft but the principal optic axis is the
    # most reliable reference for the centre of the stone.
    b=.44*roses[:,2:4]+.56*roses[:,4:6]
    m=np.arange(len(a))%4!=3
    H=cv.findHomography(a[m],b[m],0)[0]
    if log:
        for k in [m,~m]:
            e=np.linalg.norm(proj(H,a[k])-b[k],axis=1)
            print(len(e),round(R(e),3),np.round(np.median(e),3))
        print('body',np.round(proj(H,[[403,306],[228,306],[577,306],[403,48],[402,557]]),2))
    return H
def projection(F,X,Y,w,lens,sourceW=811,tileHeight=100):
    a=np.empty((*X.shape,3),'u1')
    for i in range(0,len(X),tileHeight):
        s=np.s_[i:i+tileHeight]
        c=np.stack((X[s],Y[s]),axis=-1)
        uv=lens(c)
        a[s]=cv.remap(F,np.float32((uv+.5)*F.shape[1]/sourceW-.5),None,cv.INTER_LANCZOS4)
    return a
def capture(w=960,y=11.6):
    h=int(round(w*y/width))
    Y,X=np.indices((h,w),dtype='f')
    X=(X+.5)*width/w-width/2
    Y=23.7-(Y+.5)*y/h
    inv=np.linalg.inv(roseMap())
    a=projection(image(69),X,Y,w,lambda c:proj(inv,(c-[[-width/2,23.7]])*[960/width,-100]))
    cv.imwrite(str(qa/'sunrise.jpg'),a,[1,96])
    return a
def fromNave(log=True,raw=False):
    # 132 mm on a Micro Four Thirds body. A single plane weakly
    # constrains the distance, hence an EXIF prior on the focal length.
    a=roses[:,:2]
    b=.44*roses[:,2:4]+.56*roses[:,4:6]
    w=811.;h=w*3444./4480.
    xyz=np.column_stack(((b[:,0]/960-.5)*width,bottom+23.7-b[:,1]*.01,np.full(len(b),glass)))
    seen=np.arange(len(a))%4!=3
    p0=np.array([0.,1.57,94.,0.,.232,0.,6188.,w*.5,h*.5,0.])
    sigma=np.array([1.83,.164,6.85,.071,.085,.02,151.,38.,38.,.025])
    def cost(p):
        return np.r_[(project(p,xyz)-a)[seen].ravel(),(p-p0)/sigma*2.3]
    p=least_squares(cost,p0,loss='soft_l1',f_scale=2.45).x
    if log:
        print(p.round(5))
        e=np.linalg.norm(project(p,xyz)-a,axis=1)
        print('proj',R(e[seen]),R(e[~seen]),np.median(e[~seen]))
        print(project(p,np.array([[x,h,9.684]for x in [-4.1,4.1] for h in [20.232,23.74,25.]])).round())
    if raw:return p
    q=p.copy()
    q[6:9]*=1280/811.
    return refCam(69,q,1296)
