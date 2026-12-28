"""Statues and busts on the two returns of Milan’s main gate.

The southern hull is clipped against a measured surface. North is a
two-photograph reconstruction with constrained horizontal sections.
It uses no cast of the south figure. Do not use these as survey data.
"""
import numpy as np
from pathlib import Path
import cv2 as cv
import json
from register import project, Rotation, fit
from surface import texture, open_scan
import hashlib,base64
def norm(q):
    return q/np.linalg.norm(q)
def w(q):
    x,y,z=q
    return np.array([z,y,-x])
def camera(eye,target,fov,up,hShift,shift,w0,h0):
    p=w(eye)
    r=norm(p-w(target))
    i=norm(np.cross(w(up),r))
    u=np.cross(r,i)
    rot=Rotation.from_matrix(np.stack([i,u,r],axis=1)).as_rotvec()
    f=h0*.5/np.tan(np.radians(.5*fov))
    return np.r_[p,rot,f,w0*(1-hShift)*.5,h0*(1-shift)*.5]

D=camera([-4.5553, 1.4614, -1.2834], [.940795, 3.31331, .25392], 106.07718,
     [-.298603, .951163, -.078267], .0131348, -.06712259,3000,3718)
C=camera([-7.2933, .7593, 2.1845], [-2.41236, 3.56728, .11286], 90.3279,
     [-.430772, .883731, .182910], .05670647, .02467757,3120,4160)
T=np.array([-.034,1.353,28.62,0.,0.,0.,7933.1311,1762.21,4505.56])
photos={'D':('frontWork/br23-full.jpg',D),'C':('reliefCat63-full.jpg',C),'T':('portalCat17-full.jpg',T)}
cache={}
def read(k):
    if k not in cache:
        cache[k]=cv.imread('../milan/'+photos[k][0])
    return cache[k]

# Points on the first-hit side view. The T image has independent high-angle
# perspective correction. We only use local registers on each return.
marks=[
# y, front (X), z, photo D, photo C, T
[9.462,4.491,2.374,2608,646,2549,245,3176,2030],
[9.265,4.477,2.295,2593,708,2542,303,3153,2116],
[9.099,4.595,2.661,2710,654,2673,210,3231,2112],
[8.77,4.482,2.696,2750,734,2728,252,3221,2222],
[8.85,4.407,2.599,2706,681,2613,249,3181,2172],
[8.374,4.435,2.008,2534,882,2523,566,3051,2411],
[7.582,4.626,2.335,2737,974,2759,506,3190,2620],
[7.491,4.556,2.625,2823,948,2874,473,3213,2612],
[7.492,4.59,2.13,2671,1035,2692,618,3158,2646],
[7.31,4.383,2.37,2762,998,2768,545,3127,2687],
[7.04,4.539,2.52,2828,1075,2888,587,3176,2765],
[6.585,4.646,2.381,2813,1191,2939,785,3190,2929],
[6.334,4.592,2.359,2833,1202,2930,817,0,0],
[6.037,4.627,2.326,2836,1316,2994,948,0,0],
[5.557,4.66,2.263,2882,1425,3080,1044,0,0],
[5.385,4.711,2.056,2797,1494,3006,1150,0,0]]
north=[
[9.586,4.60,2.397,495,1085,342,1998],
[9.376,4.584,2.337,519,1130,388,2055],
[9.146,4.368,2.131,556,1202,453,2163],
[9.157,4.816,2.642,418,1128,277,2093],
[8.752,4.644,2.788,371,1251,282,2251],
[8.185,4.502,2.705,390,1263,322,2339],
[7.787,4.63,2.364,423,1386,324,2580],
[7.592,4.446,2.093,466,1460,404,2656],
[7.393,4.604,2.765,373,1460,314,2680],
[6.618,4.65,2.427,357,1599,0,0],
[6.46,4.737,2.329,336,1602,0,0],
[6.028,4.611,2.363,334,1711,0,0],
[5.571,4.708,2.413,292,1811,0,0],
[5.247,4.767,2.399,281,1891,0,0]]
def solve(s,verbose=False):
    centres={}
    a=np.array(marks if s==1 else north)
    space=a[:,[1,0,2]].copy()
    space[:,0]*=s
    for j,k in enumerate('DCT' if s==1 else 'CT'):
        p=photos[k][1]
        xy=a[:,3+j*2:5+j*2]
        ok=xy[:,0]>0
        landmarks=list(zip(space[ok],xy[ok]))
        widths=np.array([.14,.14,.18,.028,.025,.019,p[6]*.045,46,42])
        if k=='T':widths[:3]=[.29,.29,.81]
        c=fit(p,landmarks,widths/7.,'soft_l1')
        centres[k]=c
        if verbose:
            print(k,c[:3].round(3),int(c[6]))
            print((project(c,space[ok])-xy[ok]).round(1).tolist())
    return centres

# Closed outlines in each source image. Include the plinth and predella.
masks={
'S':{
'T':[[3128,2091],[3135,2057],[3154,2033],[3194,2030],[3220,2042],[3214,2090],[3241,2108],[3271,2121],[3279,2155],[3300,2165],[3311,2228],[3302,2272],[3292,2280],[3286,2603],[3302,2634],[3291,2653],[3263,2678],[3233,2694],[3209,2780],[3228,2876],[3214,2932],[3118,2933],[3145,2855],[3130,2808],[3094,2765],[3091,2727],[3117,2694],[3139,2649],[3163,2629],[3167,2596],[3139,2559],[3117,2526],[3129,2461],[3063,2446],[3044,2431],[3059,2402],[3079,2342],[3113,2308],[3129,2272],[3149,2253],[3171,2210],[3147,2179],[3142,2131]],
'D':[[2582,671],[2605,644],[2637,654],[2653,681],[2646,711],[2680,692],[2686,664],[2716,650],[2741,650],[2774,670],[2791,718],[2806,770],[2813,824],[2829,930],[2890,964],[2881,999],[2900,1077],[2888,1103],[2878,1163],[2847,1196],[2897,1211],[2916,1259],[2999,1305],[3056,1495],[2855,1522],[2787,1481],[2792,1447],[2809,1417],[2795,1392],[2803,1326],[2792,1291],[2795,1237],[2808,1198],[2768,1156],[2720,1159],[2716,1122],[2660,1099],[2633,1056],[2668,1022],[2655,978],[2625,921],[2615,889],[2544,900],[2525,867],[2554,843],[2577,830],[2567,803],[2557,782],[2615,732],[2587,719]]
},
'N':{
'T':[[301,2038],[319,2007],[339,2000],[369,2006],[392,2026],[397,2065],[380,2089],[363,2096],[376,2119],[410,2168],[423,2199],[440,2155],[464,2157],[466,2190],[461,2234],[447,2257],[415,2292],[426,2342],[432,2370],[429,2424],[421,2474],[416,2498],[398,2534],[366,2522],[358,2570],[382,2587],[417,2602],[420,2653],[423,2681],[413,2712],[391,2746],[364,2818],[345,2871],[335,2908],[247,2897],[241,2723],[245,2596],[231,2568],[225,2536],[220,2437],[216,2321],[218,2149],[270,2105],[320,2096]],
'C':[[473,1088],[500,1082],[518,1093],[529,1120],[529,1139],[513,1146],[514,1162],[535,1186],[551,1177],[562,1196],[561,1229],[546,1254],[520,1300],[486,1377],[482,1428],[494,1453],[483,1461],[481,1500],[456,1538],[418,1578],[391,1593],[386,1600],[373,1611],[378,1668],[372,1692],[400,1744],[403,1776],[402,1840],[397,1851],[387,1869],[320,1875],[298,1897],[277,1895],[257,1885],[250,1862],[211,1848],[183,1831],[170,1794],[173,1747],[200,1702],[227,1693],[259,1692],[298,1666],[313,1629],[328,1604],[301,1586],[306,1562],[299,1536],[311,1501],[319,1478],[312,1454],[323,1429],[354,1424],[360,1402],[372,1379],[357,1356],[354,1301],[366,1269],[359,1236],[369,1198],[396,1173],[420,1126],[470,1124],[471,1101]]
}}
def volume(s,h=.016):
    import scipy.ndimage as ndi
    c=solve(s)
    y,x,z=np.meshgrid(np.arange(5.115,9.85,h),np.arange(4.039,5.105,h),np.arange(1.654,3.219,h),indexing='ij')
    shape=y.shape
    q=np.stack([s*x,y,z],-1)
    ni=np.array([[5.095,2.338,.27],[5.369,2.29,.49],[5.71,2.298,.526],[5.98,2.365,.303],
       [6.26,2.401,.211],[6.449,2.412,.134],[6.59,2.404,.226],[7.083,2.372,.371],[7.382,2.401,.406],[7.54,2.381,.399],[7.696,2.401,.281],[8.121,2.367,.352],[8.63,2.374,.484],
       [8.906,2.327,.44],[9.04,2.331,.36],[9.168,2.388,.265],[9.279,2.397,.219],[9.552,2.39,.166],[9.744,2.391,.119]])
    if s<0:
        ni[12:15,2]+=.14
        ni[:,1]+=.033
    def interpolate(k):
        return np.interp(y[:,0,0],ni[:,0],ni[:,k])[:,None,None]
    # Restrict the visual hull to the modillion and the front of the stone panel
    support=np.minimum.reduce([interpolate(2)-np.abs(z-interpolate(1)),x-4.184,4.994-x,y-5.207,9.671-y])
    def dist(k,pts):
        im=np.zeros(read(k).shape[:2],np.uint8)
        cv.fillPoly(im,[np.int32(pts)],255)
        d=cv.distanceTransform(im,cv.DIST_L2,5)-cv.distanceTransform(255-im,cv.DIST_L2,5)
        xy=project(c[k],q.reshape(-1,3)).reshape(*shape[:2],shape[2],2).reshape(shape[0],-1,2).astype('f')
        return cv.remap(d,xy,None,cv.INTER_LINEAR,borderMode=cv.BORDER_CONSTANT,borderValue=-150).reshape(shape)
    for k,pts in masks['S' if s>0 else 'N'].items():
        d=dist(k,pts)
        if k=='T':
            weight=(y-6.663).clip(0,1)
            limit=(d+3)/302.
            support=np.minimum(support,limit*weight+.3*(1-weight))
        else:
            limit=(d+3)/194.
            support=np.minimum(support,limit)
    if s>0:
        src=-np.load('sideSouth.npy')
        side=cv.remap(src,np.float32((z[:,0,:]-1.25)*220-.5),np.float32((y[:,0,:]-1.2)*220-.5),cv.INTER_LINEAR)
        support=np.minimum(support,x-side[:,None,:]+.024)
    else:
        # A contour cannot determine the depth hidden by the outer edge
        # of the pilaster. Limit the projection by the south profile.
        sections=np.array([
            [5.13,4.96,.079,.162,2.369],[5.273,4.822,.129,.232,2.366],
            [5.484,4.803,.19,.446,2.36],[5.61,4.77,.213,.519,2.363],
            [5.813,4.835,.186,.485,2.335],[5.946,4.874,.18,.333,2.326],
            [5.981,4.79,.183,.247,2.337],[6.11,4.717,.194,.20,2.32],
            [6.188,4.758,.18,.172,2.322],[6.373,4.782,.141,.147,2.32],
            [6.447,4.783,.118,.104,2.361],[6.536,4.736,.158,.174,2.353],
            [6.725,4.761,.239,.311,2.347],[6.941,4.732,.32,.389,2.354],
            [7.182,4.705,.384,.384,2.397],[7.391,4.712,.334,.381,2.396],
            [7.474,4.739,.318,.372,2.399],[7.534,4.73,.323,.384,2.415],
            [7.61,4.712,.294,.359,2.42],[7.7,4.679,.211,.258,2.388],
            [7.835,4.742,.243,.287,2.386],[8.217,4.693,.305,.418,2.41],
            [8.499,4.596,.344,.486,2.398],[8.746,4.61,.349,.548,2.391],
            [8.984,4.662,.325,.542,2.387],[9.133,4.701,.279,.487,2.394],
            [9.291,4.641,.149,.186,2.406],[9.435,4.619,.152,.168,2.398],
            [9.624,4.677,.074,.115,2.419],[9.659,4.674,.053,.069,2.427]])
        cx,rx,rz,cz=(np.interp(y[:,0,0],sections[:,0],sections[:,i])[:,None,None] for i in range(1,5))
        body=.3*(1-np.sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2))
        support=np.minimum(support,body)
    V=ndi.gaussian_filter(support, .021/h)
    np.savez('side-hull%d.npz'%s,V=V,origin=[y.min(),x.min(),z.min()],h=h)

from scipy.ndimage import map_coordinates,gaussian_filter1d
def rings(s,n=80,m=316):
    # Trace each horizontal contour outwards from a smoothed centreline.
    # Save radial samples so lower LODs can use the same physical surface.
    a=np.load('side-hull%d.npz'%s)
    V,o,h=a['V'],a['origin'],a['h']
    cells=V>0
    total=cells.sum((1,2))
    yy=np.nonzero(total>5)[0]
    low,high=yy.min()+.26,yy.max()-.34
    j=np.linspace(high,low,m+1)
    def axis(k):
        weights=cells.sum(3-k)
        pos=(weights@np.arange(cells.shape[k]))[yy]/total[yy]
        return np.interp(j,yy,gaussian_filter1d(pos,.022/h))[:,None]
    x,z=axis(1),axis(2)
    y=j[:,None]*h+o[0]
    t=np.linspace(-np.pi,np.pi,n+1)[None,:]
    rx,rz=-np.cos(t),np.sin(t)
    def sample(d):
        r,z1=x+d*rx,z+d*rz
        return map_coordinates(V,np.broadcast_arrays(j[:,None],r,z1),order=1,mode='constant',cval=-1)
    d=np.zeros((m+1,n+1))
    for v in np.arange(0,.84/h,1.18):
        d[sample(v)>0]=v
    floor=np.maximum(d,.026/h)
    above=floor+1.182
    for it in range(5):
        mid=(floor+above)*.5
        sel=sample(mid)>0
        floor=np.where(sel,mid,floor)
        above=np.where(sel,above,mid)
    d=gaussian_filter1d(floor*h,.85,axis=1)
    d=gaussian_filter1d(d,.74,axis=0)
    d[:,[0,-1]]=d[:,[0,-1]].mean(axis=1,keepdims=True)
    xyz=np.stack(np.broadcast_arrays((x*h+o[1]+rx*d)*s,y,z*h+o[2]+rz*d),-1)
    print('extent',s,xyz.min((0,1)).round(3),xyz.max((0,1)).round(3),np.percentile(d,[.5,50,99]).round(3))
    return xyz
def project_part(c,q,k):
    pts=project(c[k],q.reshape(-1,3)).reshape(*q.shape[:2],2).astype('f')
    return cv.remap(read(k),pts,None,cv.INTER_CUBIC)
def normal(q):
    # Handedness changes between the two piers.
    dy,dz=np.gradient(q,axis=(0,1))
    N=np.cross(dy,dz)*np.sign(q[0,0,0])
    return N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1.e-10)
def visible(p,geo,xyz):
    import subprocess
    def screen(q):
        uv=project(p,q.reshape(-1,3))
        view=(q.reshape(-1,3)-p[:3])@Rotation.from_rotvec(p[3:6]).as_matrix()[:,2]
        return np.column_stack((uv,view)).reshape(q.shape)
    s=screen(geo)
    field=screen(xyz)
    corner=s.min((0,1))[:2]-20
    w,h=np.ceil(s.max((0,1))[:2]-corner+23).astype(int)
    s[:,:,:2]-=corner
    a,b,c,d=s[:-1,:-1],s[1:,:-1],s[1:,1:],s[:-1,1:]
    tri=np.stack([a,b,c,a,c,d],-2)
    buf=subprocess.run(['./depth',str(w),str(h),'1','0','0','0'],input=tri.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
    Z=np.frombuffer(buf.stdout,'<f4').reshape(h,w)
    depth=cv.remap(Z,(field[:,:,:2]-corner).astype('f'),None,cv.INTER_LINEAR)
    return np.clip((field[:,:,2]-depth+.047)/.031,0,1)
def tone(im):
    grey=cv.cvtColor(im,cv.COLOR_BGR2GRAY).astype('f')
    band=grey-cv.GaussianBlur(grey,(0,0),3.54)
    broad=grey-cv.GaussianBlur(grey,(0,0),19)
    light=27*np.tanh((grey-161.)/61.)+.57*band+.41*broad
    return np.asarray([182,193,201])+np.expand_dims(light,2)+.124*(im-grey[:,:,None])
def paint(s,geo,w=348,h=818):
    c=solve(s)
    xyz=cv.resize(geo,(w,h),interpolation=cv.INTER_LINEAR)
    N=normal(cv.GaussianBlur(xyz,(0,0),3.6))
    allCol=[]
    vis=[]
    t=np.linspace(-np.pi,np.pi,w)[None,:]
    side='D' if s==1 else 'C'
    for k in [side,'T']:
        img=read(k)
        p=c[k]
        out=project_part(c,xyz,k)
        uv=project(p,xyz.reshape(-1,3)).reshape(*xyz.shape[:2],2).astype('f')
        m=np.zeros(img.shape[:2],np.uint8)
        cv.fillPoly(m,[np.int32(masks['S' if s>0 else 'N'][k])],255)
        ok=cv.remap(m,uv,None,cv.INTER_LINEAR)>85
        look=p[:3]-xyz
        facing=(N*look).sum(-1)/np.linalg.norm(look,axis=-1)
        weight=visible(p,geo,xyz)*np.clip(facing+.18,0,1)*ok
        if k=='T':
            weight*=np.clip((xyz[:,:,1]-6.925)*7.,0.,1.)*np.clip((t-.233)*1.37,0,1.)
            weight*=np.clip((2.935-t)*1.4,0,1.)
            weight*=np.clip((uv[:,:,0]-246)*.027,0,1) if s<0 else np.clip((3287-uv[:,:,0])*.027,0,1)
        else:
            weight*=np.clip((t+1.857)*1.4,0,1)
            weight*=np.clip((2.18-t)*1.51,0,1.)
        weight=cv.GaussianBlur(np.float32(weight),(0,0),2.31)
        allCol.append(tone(out))
        vis.append(weight)
    weights=np.stack(vis,axis=-1)
    # Project only from a position that can see this fragment. Preserve
    # distinct profiles. The inaccessible rear is neutral Candoglia.
    indexes=np.argmax(weights,axis=-1)
    weights*=np.where(indexes[:,:,None]==np.arange(len(vis)),1.,.24)
    weights=cv.GaussianBlur(weights,(0,0),1.98)
    n=weights.sum(-1)[:,:,None]
    mixture=(weights[:,:,:,None]*np.stack(allCol,axis=2)).sum(2)/np.maximum(n,.001)
    blend=np.clip((n-.012)*4.,0.,1.)
    neutral=np.array([169.,181.,193.])
    gray=np.sum((mixture-neutral)*[.11,.52,.37],-1)
    detail=cv.GaussianBlur(gray,(0,0),1.69)-cv.GaussianBlur(gray,(0,0),9.44)
    relief=np.clip(detail,-36,36)*blend[:,:,0]
    return np.uint8(np.clip(mixture*blend+(1-blend)*neutral,43,248)),relief
def finish(s):
    geo=rings(s,64,288)
    painted,detail=paint(s,geo)
    a=cv.resize(detail,geo.shape[1::-1],interpolation=cv.INTER_AREA)
    geo=geo+normal(geo)*a[:,:,None]*.000519
    return geo,painted

def encode(s,shape):
    n,m=shape.shape[1]-1,shape.shape[0]-1
    along=np.stack([s*shape[:,:n,0],shape[:,:n,2]],-1)
    # Local grids are unsigned bytes. 4 mm across, 5 mm in projection.
    origin,step=np.array([4.043,1.716]),np.array([.004,.005])
    q=np.rint((along-origin)/step)
    assert q.min()>=0 and q.max()<=255
    error=np.linalg.norm(q*step+origin-along,axis=2)
    print('median and maximum discretisation',np.percentile(error,[50,100]).round(5))
    value=base64.b64encode(np.uint8(q).tobytes()).decode()
    return dict(n=n,m=m,origin=origin.tolist(),step=step.tolist(),data=value,
       top=round(float(shape[0,0,1]),4),bottom=round(float(shape[-1,0,1]),4))

def main():
    source=Path(__file__).resolve().parents[1]/'milan/facade.json'
    manifest=json.loads(source.read_text())
    for key,plate in zip(('D','C','T'),('dattola','con','portalCat17')):
        current=manifest[plate]
        assert current['file']==photos[key][0]
        assert hashlib.sha256((Path('../milan')/current['file']).read_bytes()).hexdigest()==current['sha256']
    cv.setNumThreads(4)
    P,U,F,I=open_scan('fragment.glb')
    P[:,0]*=-1
    depth,_=texture((P,U,F,I),[2,1,0],[1.25,1.2,4.42,10.8],220,.45,(-5.55,-3.99))
    np.save('sideSouth.npy',depth)
    data={}
    for s in (1,-1):
        name='nicheS' if s==1 else 'nicheN'
        volume(s,.014)
        geo,colour=finish(s)
        data[name]=encode(s,geo)
        cv.imwrite(name+'.png',colour)
    dest=Path(__file__).resolve().parents[3]/'web/europe/milan/niches.json'
    dest.write_text(json.dumps(data,separators=(',',':'))+'\n')

if __name__=='__main__':
    main()
