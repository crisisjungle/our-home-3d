"""Rectify façades and stone samples using the source photos in street.json.

SAN_RAFFAELE_VIA contains 0.jpg, 1.jpg, 2.jpg and FMc.jpg.
SAN_RAFFAELE_SOURCES contains the exterior originals used by atlas.py.
Street 1 uses its original 2012 elevation only for permanent stone details.
"""
from projection import *
from interior import pack,put,patches
import argparse
from PIL import Image

images=json.loads((here/'street.json').read_text())
p=Path(os.environ.get('SAN_RAFFAELE_VIA','raffaele'))
front=np.array([[56.170475,-139.016867],[57.922333,-126.809423]])
centre=front.mean(0)
e=front[1]-front[0];e/=np.linalg.norm(e)
n=np.array([-e[1],e[0]])

@lru_cache(maxsize=4)
def source(k):
    if type(k)==int and k>=8:return photograph(k)
    path=p/(str(k)+'.jpg')
    data=path.read_bytes()
    assert hashlib.sha256(data).hexdigest()==images[str(k)]['sha256'],path
    return cv.imdecode(np.frombuffer(data,np.uint8),cv.IMREAD_COLOR|cv.IMREAD_IGNORE_ORIENTATION)
def film(q,v):
    X=q@rotation(v).T
    xy=X[...,:2]/X[...,2:]
    r=np.minimum(np.sum(xy*xy,-1,keepdims=True),1.5);z=r.copy()
    for _ in range(6):
        d=1+r*(v[6]+v[7]*r)
        r=z*d*d
    return xy*d*v[3]+v[4:6]
def ray(k,P):
    if k in ('FMc','FZ2'):
        a,R,f,c=images[k]['camera']
        r=(P-a)@np.asarray(R).T
        return r[...,:2]*f/r[...,2:]+c
    if k in [1,2]:
        v=np.array(images[str(k)]['pose'])
        return film(P-v[:3],v[3:])
    v=P[...,[0,2]]-centre
    return project(k,np.stack([v@e,P[...,1],v@n],-1))
def wall(k,a,b,y,h,w,H,offset=0):
    t,v=np.meshgrid(np.linspace(0,1,w),np.linspace(h,y,H))
    xz=a+np.subtract(b,a)*t[...,None]
    xz+=np.array([a[1]-b[1],b[0]-a[0]])*(offset/np.linalg.norm(np.subtract(b,a)))
    xyz=np.stack([xz[...,0],v,xz[...,1]],-1)
    uv=ray(k,xyz)
    return cv.remap(source(k),np.clip(uv,-3.,1e5).astype('f'),None,cv.INTER_CUBIC)
def area(name,src,rect,scale,w,h,gamma=1,light=1):
    x,y,r,b=np.int32(np.round(np.array(rect)*scale))
    assert min(x,y)>=0 and r<=src.shape[1] and b<=src.shape[0],(name,x,y,r,b)
    put(name,cv.resize(src[y:b,x:r],(w,h),interpolation=cv.INTER_AREA),light=light,gamma=gamma)
def slabs():
    # Horizontal ray intersection under the right return. Four separate
    # granite blocks, photographed clear of feet, door steps and shadows.
    u,v=rectangle([-.82,.3,2.617,2.36],2049,1191)
    pic=sample(16,np.stack((u,u*0,v),-1))
    images=[]
    for i,pts in enumerate([
        [[188,149],[229,129],[286,232],[240,254]],
        [[245,164],[292,138],[348,224],[303,250]],
        [[259,270],[292,251],[341,343],[303,362]],
        [[323,272],[361,253],[405,337],[366,353]]]):
        mat=cv.getPerspectiveTransform(np.float32(pts)*3,np.float32([[0,0],[141,0],[141,259],[0,259]]))
        images.append(cv.warpPerspective(pic,mat,(142,260),flags=cv.INTER_CUBIC))
    put('slabs',np.concatenate(images,axis=1))
    area('walk',source(0),[293,517,363,568],4608/764,322,246,.954)
    area('iron',source(0),[2337,3150,3059,3430],1,326,326,.83)
    area('ice',source(0),[212,29,485,397],4608/764,812,1094,.883)
    # Recessed return on the north end of the long glass ribbon.
    # The logotype is almost square-on in Kaz Ish's oblique view.
    area('returnName',source(1),[615,2129,947,2213],1,332,84,.644,1.84)
    area('iceStone',source(0),[245,447,332,497],4608/764,293,163)
def windows():
    a=np.array([58.41,-124.1]);d=np.array([5.1,48.81]);d/=np.linalg.norm(d)
    # Record only the visible edges of the two recessed display panels.
    # Verticals in the shadows were rectified independently of the mirror.
    q=wall(1,a+d*10.9,a+d*17.04,0,2.202,1260,476,-1.121)
    area('endPanel',q,[1028,31,1252,364],1,224,333,.574,1.71)
    area('upperPanel',q,[866,52,1006,266],1,140,214,.584,1.74)
    q=wall(1,[50.63,-93.4],[48.627,-110.641],0,6.772,1490,490,.05)
    area('vision',q,[628,264,683,356],1490/1280,96,251,.683,1.192)
    area('glassDoor',q,[213,202,301,343],1490/1280,108,168,.591,1.063)
    area('westGlass',q,[466,211,547,333],1490/1280,127,199,.611,1.171)
    area('metalFascia',q,[200,178,339,202],1490/1280,211,44,.714,1.024)
def grand():
    # The old Grand Hôtel Duomo (now San Raffaele 1).
    q=wall(1,[52.79,-74.4],[50.49,-93.272],0,28.49,2280,3416)
    panels=[
        ('grandTop',[136,76,241,150],214,154),
        ('grandA',[237,312,335,551],335,753),
        ('grandB',[340,311,443,544],319,733),
        ('grandC',[443,307,548,541],331,738),
        ('grandAttic',[304,81,393,338],278,806),
        ('grandWindow',[358,201,408,238],159,134),
        ('grandArch',[348,575,446,795],363,799),
        ('grandArch2',[458,575,550,781],362,780),
        ('grandStone',[302,188,336,229],99,113),
        ('grandFrieze',[180,504,285,535],221,81)]
    for key,box,w,h in panels:area(key,q,box,4,w,h,.704,1.064)
    q=wall(1,[50.49,-93.272],[48.636,-110.363],0,22.03,1856,2376)
    for key,box,w,h in [
        ('pediment',[38,199,127,359],324,581),
        ('brick',[139,198,218,403],311,804),
        ('brickLeft',[4,202,35,363],99,504),
        ('shop',[144,411,210,545],232,501),
        ('optical',[227,422,269,513],191,425),
        ('lintel',[204,401,281,445],281,162),
        ('balcony',[8,368,78,396],244,103)]:
        area(key,q,box,4,w,h,.681,1.049)
def portici():
    # Zairon's frontal view. The two oculi have different glass, the
    # upper block and both window reveals follow individual observations.
    q=source('FZ2')
    for name,box,w,h in [
        ('oculusL',[836,116,927,193],271,227),
        ('oculusR',[928,116,1017,193],263,225),
        ('biforaL',[834,205,919,369],249,483),
        ('biforaR',[920,205,1005,365],247,467),
        ('stile',[1029,210,1061,370],94,468),
        ('stileShort',[1028,121,1065,187],102,182),
        ('capital',[907,256,938,278],90,61),
        ('tracery',[564,63,881,101],589,74),
        ('flowers',[561,100,806,116],466,45),
        ('ring',[543,118,624,194],236,224),
        ('squareL',[633,118,704,191],207,206),
        ('squareR',[459,120,527,191],199,209),
        ('balusters',[667,379,716,402],169,75),
        ('pilaster',[699,251,720,376],59,361),
        ('vertical',[622,221,727,374],309,450),
        ('rosa',[734,206,765,364],66,352),
        ('archTop',[846,206,994,267],414,174),
        ('fascia',[619,29,831,62],393,62)]:
        area(name,q,box,4537/1512,w,h,1.033,.982)
    q=source('FMc')
    for name,box,w,h in [
        ('counter',[1177,501,1241,567],126,131),
        ('counterOpen',[1179,634,1236,698],122,132),
        ('tinted',[1266,632,1324,699],125,128),
        ('balustrade',[1196,269,1258,292],117,43),
        ('silver',[1186,296,1298,370],215,143),
        ('terraceWindow',[1389,43,1504,111],189,81),
        ('palm',[1177,78,1214,126],83,117),
        ('hotelRoof',[724,293,747,331],45,74),
        ('shield',[583,294,628,332],86,71)]:
        area(name,q,box,2,w,h,1.067,.953)
def hotel():
    # Two overlapping observations. In 2015 there was a construction
    # barrier below the arch. No part of the barrier is used here.
    a,b=[54.35,-152.93],[56.17,-139.02]
    q=wall(14,a,b,0,24.3,1664,2884)
    for key,box,w,h in [
        ('grayL',[263,357,288,402],96,161),('grayR',[329,359,355,402],96,161),
        ('grayCrest',[294,273,325,328],111,212),('grayStrip',[245,236,381,264],432,86),
        ('grayOrders',[298,350,386,500],285,518),('grayBalcony',[315,502,368,535],191,119),
        ('grayPilaster',[365,356,386,418],81,201),('grayHead',[287,359,324,402],133,158),
        ('grayLight',[319,273,346,327],99,187),('grayCornice',[242,201,367,235],402,117),
        ('grayA',[311,418,372,501],207,282),('graySill',[319,535,386,558],227,77)]:
        area(key,q,box,4,w,h,.981,1.047)
    q=wall(11,a,b,0,24.3,1248,2162)
    area('grayArch',q,[282,543,361,617],3,226,222,.951)
    area('grayDoor',q,[336,628,353,658],3,64,123,.801)
    area('hotel',q,[107,303,158,357],3,153,162,.979,.926)
    area('bay',q,[116,374,162,426],3,138,156)
    # On the department store use the pale mosaic below and above the
    # open louvres. Clear patches only, with street shadows removed.
    q=wall(14,[60.128,-107.354],[57.922,-126.808],0,27.3,1188,1656)
    area('candoglia',q,[318,322,351,364],3,105,131,.992,1.23)
    area('screen',q,[296,373,311,399],3,61,102,.952)
    area('pane',q,[358,372,372,399],3,61,103,.829)
    # Distant north-west corner of Santa Radegonda in the 2018 roof photograph.
    area('end',source('FMc'),[1901,734,1980,912],1,114,244,.676,1.48)
    area('blind',source('FMc'),[1956,817,1969,845],1,35,66,.591,1.37)
    area('copper',source('FMc'),[1917,562,2010,580],1,144,40)
    area('terrace',source('FMc'),[1915,590,2042,619],1,192,57,.874)
if __name__=='__main__':
    p0=argparse.ArgumentParser(description=__doc__)
    p0.add_argument('dest',type=Path)
    out=p0.parse_args().dest
    slabs()
    windows()
    portici()
    hotel()
    grand()
    pack(out,'shop')
