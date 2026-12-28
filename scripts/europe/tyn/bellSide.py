"""Alignment of the passage wall of 605/13.
Each pixel is read in a 755-wide rectification of the full-size
original (side1/side2/side4). Recast it to the plane of the measured
wall before comparing it to the geometric opening. The glass is
behind this plane. 2005 is kept as a separate visual check.
"""
from bell import C,np,read,projective,cv2,source,loc,emit,width,w
slope=.547/13.389
D=np.hypot(1,slope)
xz=np.r_[1.,slope]/D
normal=np.r_[-slope,1.]/D
# 2012, 2017, 2005. Five arch tips, points on the three lintels, the
# bottoms of projecting string courses and two outside door jambs.
ties=np.array([
 [[579,248],[582,566],[325,565],[327,326],[253,304],
  [569,317],[617,317],[574,635],[622,635],[322,635],[368,635],
  [562,431],[374,431],[559,735],[377,735],[550,893],[636,893]],
 [[577,256],[577,573],[311,575],[318,335],[243,312],
  [567,322],[616,322],[565,638],[615,638],[304,639],[352,639],
  [557,433],[374,442],[561,739],[375,742],[535,885],[625,885]],
 [[580,251],[577,566],[303,566],[319,321],[241,299],
  [569,320],[618,320],[565,634],[615,634],[300,634],[346,634],
  [558,426],[374,433],[560,736],[374,742],[536,893],[625,893]]],dtype='f8')
def local(q,depth=0.):
    a,y=np.asarray(q).T
    XZ=xz*a[...,None]+[0,11.989]-normal*np.asarray(depth)[...,None]
    return np.stack([XZ[...,0],y,XZ[...,1]],axis=-1)
def measure(i,p,depth):
    # sideN was taken on a plane offset by 77 mm for an initial survey.
    x,y=14.30-p[:,0]/50,29.5-p[:,1]/50
    point=np.column_stack((x,y,width-.077+.0405*x))
    cam=C[i,:3]
    n=np.r_[-slope,0,1.]/D
    rays=point-cam
    v=cam+rays*((11.989/D-depth-cam@n)/(rays@n))[:,None]
    a=(v[:,[0,2]]-np.r_[0.,11.989])@xz
    return np.stack([a,v[:,1]],axis=-1)
def dimensions():
    # Front of the lintels is beyond the splay. These are assumed
    # depths. Sensitivity is printed for the two unobstructed views.
    d=np.r_[np.full(5,.045),np.full(6,.228),np.full(4,-.137),[-.036,-.036]]
    q=np.asarray([measure(i,p,d)for i,p in zip([1,2,4],ties)])
    m=(q[0]+q[1])*.5
    print(np.column_stack((q[0],q[1],q[2],m)).round(3))
    print('2005',np.median(np.linalg.norm(q[2,:5]-m[:5],axis=-1)))
    print('2012 & 2017 sensitivity 5 cm reveal',np.median([abs(measure(i,p,d+.05)[:,0]-v[:,0]) for i,p,v in zip([1,2],ties,q)]))
    return m
def sideTexture():
    rows,cols=1640,1088
    Y,Z=np.mgrid[0:rows,0:cols]/80
    h=27.37-Y
    a=13.51-Z
    # Selected from the shade in 2017. This side has a light rough
    # render and an exposed stone corner. Keep the worn blocks nearest
    # the corner, remove the ghost silhouette of the bell and string.
    P=local(np.column_stack([a.ravel(),h.ravel()])).reshape(rows,cols,3)
    image=projective(2,read(2),P).astype('f4')
    # The oblique upper wall is less exposed than the front in 2012.
    # Match the chroma of the same patch from view 118 at full sun.
    i=(a>4)&(a<6.21)&(h>21.9)&(h<25.11)
    ref=projective(1,read(1),P)[i]
    base=image[i]
    center=np.median(base,axis=0)
    goal=np.median(ref,axis=0)
    print('shade and sunlight BGR',center,goal)
    pigment=image.copy()
    # A gradual vertical correction preserves the darkening beside the
    # school. Do not bake the entire cast shadow into the surface.
    paint=(goal*.76+center*.24)
    dark=(np.clip((15.14-h)/4.8,0.,1.)*.104)[...,None]
    paint=paint+np.zeros((rows,cols,3),'f4')
    if np.mean(goal)<170:paint=paint+(170-np.mean(goal))
    paint=paint*(1.-dark)
    # Use the adjacent wall at the same physical scale for areas behind
    # the café and the school. Reflect alternating tiles at their edges.
    visible=np.minimum(np.minimum(h-11.81,26.1-h),9.12-a)
    for u,b,t,r in [(2.65,14.51,18.31,1.31),(7.96,14.37,18.42,1.33),
                    (2.65,20.51,24.63,1.26),(8.5,20.41,23.81,1.88)]:
        visible=np.minimum(visible,np.maximum.reduce([abs(a-u)-r,h-t,b-h]))
    for course in [14.58,20.69]:
        visible=np.minimum(visible,abs(h-course)-.365)
    visible=np.minimum(visible,np.maximum(a-.961,h-14.873))
    alpha=np.clip((visible+.004)/.177,0,1)[...,None]
    # The texture at the right return is preserved, sampled from 95.
    X=3.989+np.abs(np.mod(a-3.989,4.58)-2.29)
    H=21.55+np.abs(np.mod(h-21.55,7.18)-3.59)
    alt=cv2.remap(image,np.float32(80*(13.51-X)),np.float32(80*(27.37-H)),cv2.INTER_CUBIC)
    def smooth(A):
        for i in range(3):A=cv2.blur(A,(83,83))
        return A
    # Subtract the very broad lighting gradient with a normalized
    # filter, so the window shadows do not eat into the stucco.
    mask=smooth(alpha)
    mu=smooth(pigment*alpha)/np.maximum(mask,.00001)[...,None]
    unlit=(pigment-mu)
    detail=alt-smooth(alt)
    yy,xx=np.indices(detail.shape[:2],dtype='f4')
    offset=cv2.remap(detail,xx+.039*yy+373.,yy-.143*xx+86.,
        cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    fill=detail*.6+offset*.59
    grain=unlit.clip(-71,80)*.934
    exposed=np.clip((1.521-a)/1.08,0.,1.)[...,None]
    edge=np.clip((visible-.071)/.438,0,1)[...,None]
    alpha=np.maximum(alpha*exposed,edge)
    rgb=paint+grain*alpha+fill*(1.-alpha)
    rgb+=np.clip(mu-center,-52.,42.)*.137*alpha
    rgb-=exposed*alpha*7.8
    for u in [2.49,7.65]:
        x0=abs(a-u)
        k=np.maximum(x0-.85,abs(h-10.)-1.62)
        rgb*=1.-.073*np.exp(-np.maximum(k,0)*5.)[...,None]
    # The small rectangular house plate is legible on the 2017 view.
    side=cv2.imread(str(source/'side2.jpg'))
    extension=np.pad(rgb,((0,136),(0,0),(0,0)),mode='edge')
    plate=cv2.resize(side[1865:1904,1263:1345],(224,108),interpolation=cv2.INTER_CUBIC)
    extension[1650:1774,0:240]=np.pad(plate[:,::-1],((8,8),(8,8),(0,0)),mode='edge')*1.131
    # Unobstructed upper part of the iron-mesh opening.
    bars=cv2.resize(side[1816:1944,1098:1225],(224,108),interpolation=cv2.INTER_CUBIC)
    extension[1650:1774,248:488]=np.pad(bars[:,::-1],((8,8),(8,8),(0,0)),mode='edge')*1.13
    emit(loc/'returns.webp',extension,94)
    cv2.imwrite(str(source/'passage.png'),np.clip(rgb,0,255).astype('u1'))
if __name__=='__main__':
    dimensions()
    sideTexture()
