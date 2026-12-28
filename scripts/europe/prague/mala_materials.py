"""Rectify real running stone and footway courses from Monto, 2014-07-28.

Use parametric positions on the registered track, not a vertical photograph
of the square as a texture. Rectify only the unobstructed pavement behind the
staff. The sign, bin, shadows, pedestrians, cars and track are excluded.
"""
from mala_match import *
from PIL import Image

@lru_cache
def image():
    return picture('t35'),fit()[0]['t35']

def source(uv,y=None):
    raw,cam=image()
    s=93.+uv[...,1]*.005
    d=-5.+uv[...,0]*.005
    f,_=fitted(0)
    xz=f(s)+normals(f(s,1))*d[...,None]
    if y is None:
        # Oblique photographs are reliable on a single paving course.
        # A kerb interrupts the plane and must not be interpolated across.
        y=patch().sample(xz)
    xy=project(cam,SIZES['t35'],xyz(xz.reshape((-1,2)),np.ravel(y)))
    assert np.min(xy)>0 and (xy<[1919,2672]).all(),(xy.min(0),xy.max(0))
    return cv2.remap(raw,np.float32(xy).reshape(xz.shape),None,cv2.INTER_CUBIC)

def rectangle(width,height,a,b,c,d):
    u,v=np.meshgrid((np.arange(width)+.5)/width,(np.arange(height)+.5)/height)
    u=u[...,None]
    v=v[...,None]
    return (1.-v)*(a*(1.-u)+b*u)+v*(c*(1.-u)+d*u)

def checker():
    return source(rectangle(416,416,[304,2107.8],[417,2170.6],[258,2219.5],[369.6,2280.4]))

def pale():
    return source(rectangle(416,416,[317.5,1833],[462.5,1835],[315.8,1978.3],[459.5,1980.9]))

def setts():
    return source(rectangle(480,672,[877.2,1853],[1118.7,1841],[881.,2181.6],[1120.8,2172.]))

def test():
    for call in [checker,pale,setts]:
        im=call()
        print(call.__name__,im.mean((0,1)).round(1),np.percentile(im,[3,95]))
        cv2.imwrite(str(TEMP/(call.__name__+'.jpg')),im,[1,98])


def road_marks():
    from letenska_floor import full_paint
    return full_paint(platform_marks())

def platform_marks():
    # Coordinates are pixels on the uncropped tram26.png plan. Only include
    # the arrows, white edging, actual crossings and BUS zigzag. Omit cars,
    # lamp shadows and the people on both platforms.
    img=cv2.imread(str(TEMP/'tram26.png'),0)
    y0=980;x0=1310
    I=img[y0:2480,x0:1660].astype('f4')
    marks=np.zeros_like(I)
    def area(points,start=127.,top=204.):
        mask=np.zeros_like(marks)
        cv2.fillPoly(mask,[np.int32(points)-[x0,y0]],1.)
        np.maximum(marks,mask*np.clip((I-start)/(top-start),0,1),out=marks)
    area([(1459,1050),(1620,1015),(1626,1198),(1463,1179)],128.,191.)
    area([(1328,1088),(1415,1110),(1403,1136),(1320,1102)],175.,226.)
    area([(1498,1265),(1520,1264),(1508,1398),(1489,1395)])
    area([(1571,1268),(1594,1270),(1580,1403),(1562,1402)])
    area([(1464,1572),(1490,1570),(1477,1690),(1458,1687)])
    area([(1553,1575),(1579,1578),(1563,1696),(1542,1696)])
    area([(1438,1974),(1461,1976),(1449,2088),(1427,2085)])
    area([(1523,1979),(1549,1979),(1537,2093),(1515,2092)])
    area([(1545,1170),(1564,1170),(1489,2149),(1468,2147)])
    area([(1618,1244),(1635,1245),(1604,1640),(1587,1638)])
    area([(1586,1624),(1627,1626),(1621,1679),(1580,1677)],137.,196.)
    area([(1385,2137),(1592,2156),(1592,2257),(1362,2233)],149.,222.)
    area([(1371,2238),(1576,2261),(1571,2285),(1364,2254)],154.,214.)
    area([(1454,2260),(1567,2294),(1502,2476),(1420,2452)],132.,190.)
    area([(1443,2261),(1457,2264),(1419,2356),(1360,2455),(1329,2452),(1403,2351)])
    # The south crossing, temporarily obscured by a car in the summer shot.
    # Restore only the two intersected stripes using the 2023 exposure and
    # the upper and lower ends visible either side of the vehicle.
    for j in range(2):
        x,y=1425.3+19.85*j,2149+1.75*j
        for a,b in [(0,32),(41,78)]:
            u,v=x-.154*a,x-.154*b
            q=np.rint([[u-.1,y+a],[u+10,y+a+1],[v+10,y+b+1],[v-.4,y+b]]).astype('i')-[x0,y0]
            cv2.fillPoly(marks,[np.int32(q)],.898)
    return np.uint8(np.clip(marks,0,1)*255)

def pavement():
    from mala_beseda import B,solve,camera,photo
    # The lane has dark setts confirmed in B22. White balance uses the
    # summer image midtones to reduce the blue cast of the sky reflection.
    p=solve()[0]['b22']
    u,d=np.meshgrid(np.arange(36.66,39.50,.005),np.arange(8.38,10.14,.005))
    xz=B.grid(u,d)
    x,z=np.moveaxis(xz,2,0)
    y=patch().sample(xz)
    uv=camera(p,'b22',np.stack([x,y,z],axis=-1))
    raw=cv2.remap(photo('b22'),np.float32(uv),None,cv2.INTER_CUBIC)
    summer=cv2.imread(str(TEMP/'tram26.png'))[1700:1902,1455:1493]
    mean=np.median(summer,axis=(0,1))
    return np.clip(raw.astype('f')*mean/np.median(raw,axis=(0,1)),0,255)

def join(im):
    q=im.astype('f')
    # Keep the actual paving profiles. Match only the few texels at the seam.
    for axis in (0,1):
        r=np.moveaxis(q,axis,0)
        for j in range(4):
            b=.42*[1.,.52,.25,.12][j]
            d=(r[j]-r[-1-j])*b
            r[j]-=d;r[-1-j]+=d
    return np.clip(q,0,255).astype('u1')

def save():
    variants={
      'checker':source(rectangle(432,432,[304,2109.7],[417,2173.3],[257.4,2224.4],[369.6,2284.2])),
      'pale':pale(),
      'setts':source(rectangle(480,608,[877.2,1878.5],[1118.7,1868.],[881.,2171.2],[1120.8,2161.4])),
      'lane':pavement()}
    for name,pic in variants.items():
        # Remove the warm cast of the old JPEG but keep individual hues.
        img=join(np.clip(pic*[1.044,1.,.936],0,255))
        Image.fromarray(img[:,:,::-1]).save(BASE/f'{name}.webp',quality=94,method=6)
    from letenska_floor import materials
    materials()
if __name__=='__main__':save()
