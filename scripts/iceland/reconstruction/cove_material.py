"""Sidewall behind the upper pool.

Stereo is constrained along the normal of a curved vertical wall. Preserve
depth only where a measured feature agrees with its neighbours. The
nuisance offsets are not a survey of absolute heights. Colour comes
from the CC0 D750 image #99 and Thomas Heins' shorter exposure #36
(CC BY 4.0). Exclude sky, falling water and moving highlights.
"""
import base64,zlib
from north_stereo import *
from banks import WEB,smooth
from scipy.ndimage import gaussian_filter
def encode(a):
    return base64.b64encode(zlib.compress(a.tobytes(),9)).decode()

# Profile: along the outcrop, depth at the foot, depth at the crown, top.
spine=np.array([
 [-3.,1.34,1.28,19.55],[-2.32,1.76,1.12,19.96],[-1.13,1.44,.78,20.06],
 [-.61,1.09,.32,20.01],[.2,.55,-.36,19.97],[1.1,.33,-.97,19.97],
 [1.92,.18,-1.11,20.01],[2.8,-.11,-1.10,19.9],[3.27,-.19,-1.07,19.65],
 [4.1,-.12,-1.57,19.59],[5.,-.56,-1.32,19.64],[5.7,-.36,-1.34,19.49],
 [6.14,.19,-1.12,19.38],[6.78,.21,-1.3,19.42],[7.29,.22,-1.59,19.39],
 [7.49,-.17,-1.71,19.38],[7.84,-.94,-1.67,19.36],[8.56,-.81,-1.21,19.21],
 [9.7,-.56,-1.16,19.03],[10.7,-.6,-1.11,18.95],[11.52,.31,-.37,18.82],
 [12.13,1.22,.02,18.57],[12.67,1.67,.35,18.54],[13.37,1.94,.82,18.21],
 [13.89,1.82,1.13,18.13],[14.53,1.64,1.21,17.76]])
def nominal(t,z):
    low,high,h=[np.interp(t,spine[:,0],a) for a in spine.T[1:]]
    return low+(high-low)*smooth(h-2.53,h-.19,z)
def chart():
    parts=[]
    for name in ['99-36','99-32','36-32']:
        data=np.load(OUT/('dense'+name+'.npz'))
        e,n,h=data['xyz'].T
        t=.525*(e-5.1)+.8511*(n-12)
        d=.8511*(e-5.1)-.525*(n-12)
        delta=d-nominal(t,h)
        ok=(t>=-3)&(t<14.51)&(h>13.02)&(h<20.61)&(abs(delta)<1.04)&(e>4.2)
        parts.append(np.stack([t[ok],h[ok],delta[ok],data['sim'][ok]],axis=-1))
    t,h,delta,ncc=np.concatenate(parts).T
    pitch=.0625;width=281;height=126
    u=np.rint((t+3)/pitch).astype(int)
    v=np.rint((20.75-h)/pitch).astype(int)
    def output(weights,size):
        def hist(w):
            x=np.zeros((height,width),'f')
            np.add.at(x,(v,u),w)
            return gaussian_filter(x,size)
        count=hist(weights)
        return hist(weights*delta)/np.maximum(.008,count),count
    weights=smooth(.397,.723,ncc)
    pred,c=output(weights,3.)
    # A solitary wrong match may have high correlation in both images.
    weights*=smooth(.49,.13,abs(pred[v,u]-delta))
    d,support=output(weights,1.22)
    conf=smooth(.012,.584,support)
    V,U=np.indices(conf.shape)
    t=U*pitch-3.;h=20.75-V*pitch
    d=nominal(t,h)+d*conf
    print('sidewall, supported samples',int((weights>.22).sum()),'cells',int((conf>.31).sum()),'total',conf.size)
    assert np.max(abs(d))<3.12
    top=np.interp(t[0],spine[:,0],spine[:,3])
    return dict(width=width,height=height,pitch=pitch,origin=-3.,upper=20.75,
        depth=encode(np.int8(np.rint(d*40))),confidence=encode(np.uint8(np.rint(conf*255))),
        cap=encode(np.uint8(np.rint((top-17)*72))))
# Limits of stable features, in #99 at 1920 width. Each distinct depth
# layer gets its own visibility interval. The hand masks remove the sky,
# the upper walkway and moving water including the spray on the left.
PATCHES=[
 ([(623,640),(679,607),(822,615),(892,628),(1020,640),(1140,654),(1204,678),(1200,714),
   (1017,679),(949,684),(875,659),(845,660),(832,712),(821,739),(807,732),
   (778,757),(769,800),(751,783),(703,715),(652,669)],1),
 ([(1310,708),(1369,717),(1416,719),(1464,722),(1498,731),(1523,765),
   (1504,787),(1493,798),(1449,783),(1438,757),(1416,773),(1380,768),
   (1361,749),(1320,742),(1303,730)],2),
 ([(983,806),(1014,788),(1067,769),(1141,782),(1200,782),(1260,794),
   (1344,821),(1439,841),(1481,818),(1525,839),(1519,891),(1621,907),(1784,945),
   (1822,966),(1802,985),(1524,968),(1350,950),(1023,912),(986,928),(887,920),
   (924,903),(958,881),(920,843)],3),
 ([(933,1020),(968,988),(1007,960),(1059,937),(1159,918),(1212,953),
   (1390,975),(1428,1062),(1346,1127),(1304,1132),(1256,1150),
   (1244,1131),(1071,1091),(1020,1080),(982,1077),(899,1054)],4),
 ([(885,1060),(904,1039),(927,1023),(1020,1024),(1029,1074),
   (997,1099),(959,1097),(929,1088)],4)]
# The southern spur and the outcrops between the streams do not give
# consistent matches on moving water. Select only stable, dry pixels.
TEETH=[
 ([(1,750),(99,759),(163,776),(186,784),(194,802),(191,888),
   (199,924),(210,955),(207,971),(198,986),(204,1027),(186,1096),
   (162,1128),(74,1157),(0,1170)],0),
 ([(286,796),(307,786),(320,790),(336,819),(345,848),(357,872),
   (351,923),(346,945),(347,979),(339,1030),(332,1060),(297,1094),
   (282,1039),(275,999),(293,899)],0),
 ([(411,737),(429,729),(459,726),(511,731),(544,733),(555,778),
   (563,834),(584,910),(582,958),(536,984),(504,976),(496,932),(460,847)],0),
 ([(549,733),(577,728),(590,734),(603,762),(614,823),(632,884),
   (631,916),(618,930),(587,931),(566,793)],0)]
def panel(p,k,raw,w,h,left,top,scale,patches):
    x=left+(np.arange(w)+.5)/scale
    # Resample to the calibrated rectilinear plane, avoiding a lens
    # polynomial on every shaded fragment.
    coords=np.zeros((h,w,2),'f')
    for j in range(0,h,128):
        y=top+(np.arange(j,min(j+128,h))+.5)/scale
        ref=np.stack(np.meshgrid(x,y),-1)
        a=ref.copy()
        for _ in range(5):a=ref+a-undist(p,k,a)
        coords[j:j+128]=a
    img=cv2.remap(raw,coords*np.divide(raw.shape[1::-1],SIZES[k]).astype('f')-.5,None,cv2.INTER_LINEAR)
    mask=np.zeros((h,w),'u1')
    for pts,idx in patches:
        poly=np.rint((undist(p,k,np.array(pts,dtype='f'))-[left,top])*scale).astype('i4')
        cv2.fillPoly(mask,[poly],1)
    b,g,r=img.astype('f').transpose(2,0,1)/255.
    # Reject clouds of spray, transient glints and the bluish pool.
    lum=.21*r+.71*g+.08*b
    water=smooth(-.03,.033,b-r)*smooth(.17,.54,b)
    wet=smooth(.39,.61,lum) if k==36 else smooth(.76,.96,lum)
    valid=((water<.36)&(wet<.22)&(mask>0)).astype('u1')
    alpha=smooth(.0,6.4,cv2.distanceTransform(valid,cv2.DIST_L2,5))*mask
    def blur(a,sigma=4.):return cv2.GaussianBlur(a,(0,0),sigma)
    def surround(a,sig):
        m=cv2.resize(a,(w//6,h//6),interpolation=cv2.INTER_AREA)
        return cv2.resize(blur(m,sig/6.),(w,h),interpolation=cv2.INTER_CUBIC)
    average=surround(lum*alpha,23.)/np.maximum(.008,surround(alpha,23.))
    base=img.astype('f')/255.
    # Retain the local luminance of lichens and cavities while removing
    # broad cast shadows. A different sky can re-light the mineral colour.
    if k==36:
        # Lichen is warm yellow-green. The source's amber cast should
        # not make grass and all exposed minerals equally orange.
        yellow=smooth(.024,.167,g-b)*smooth(.027,.137,r-b)
        green=np.stack([b*.8+.28*g,g*1.118,r*.719],-1)
        base+=yellow[:,:,None]*(green-base)
        base+=.11*(lum[:,:,None]-base)
    gain=np.clip((.424/np.maximum(.044,average))**.823,.72,3.28)
    base=(.036+base*gain[:,:,None]*.959)
    base+=.197*(base-blur(base,1.32))
    edge=blur(alpha[:,:,None]*base,3.)/np.maximum(.002,blur(alpha,3.))[:,:,None]
    base=np.where((alpha>.064)[:,:,None],base,edge)
    packed=np.uint8(np.rint(np.clip(np.dstack([base,alpha]),0,1)*255))
    return packed,dict(origin=p[:3].tolist(),axes=axes(*p[3:6]).tolist(),
        scale=(p[6]*scale/np.r_[w,h]).tolist(),
        offset=((np.multiply(.5,SIZES[k])+p[9:]-[left,top])*scale/np.r_[w,h]).tolist())
def bake(s):
    a,spur=panel(s[36],36,cv2.imread('refs/orbits/others-36-url.jpg'),1536,1152,18.,667.,2.29,TEETH)
    b,bank=panel(s[99],99,cv2.imread('refs/native/99.jpg'),2496,1152,600.,590.,2.,PATCHES)
    packed=np.concatenate([a,b],1)
    dst=WEB/'cove.webp';tmp=dst.with_suffix('.part.webp')
    assert cv2.imwrite(str(tmp),packed,[cv2.IMWRITE_WEBP_QUALITY,95])
    tmp.replace(dst)
    print('cove atlas',int((packed[:,:,3]>127).sum()),'bytes',dst.stat().st_size)
    return dict(division=a.shape[1]/packed.shape[1],spur=spur,bank=bank)
if __name__=='__main__':
    cv2.setNumThreads(4)
    s,X,errors=bundle()
    data=chart()
    data['source']=bake(s)
    (WEB/'cove-wall.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

