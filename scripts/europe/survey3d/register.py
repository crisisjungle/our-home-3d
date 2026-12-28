"""Two west-front cameras. Run from the survey scratch directory with depth
and fragment.glb. A report reprojection is in the *original* photograph.
Use the left half of the 1905 stereograph. Correcting its colour or warping
it to straighten the towers would defeat the point of this comparison.
"""
from pathlib import Path
import json,hashlib
import cv2 as cv
from surface import texture, open_scan
from PIL import Image
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
def project(p,a):
    eye=p[:3]
    rotation=Rotation.from_rotvec(p[3:6]).as_matrix()
    q=(np.asarray(a)-eye)@rotation
    return q[:,:2]/(-q[:,2:])*[p[6],-p[6]]+p[7:]
def fit(initial,marks,widths,loss='linear'):
    space,px=map(np.asarray,zip(*marks))
    p0=np.float64(initial)
    def residual(p):
        return np.r_[(project(p,space)-px).ravel(),(p-p0)/widths]
    r=least_squares(residual,p0,x_scale='jac',max_nfev=1500,loss=loss,f_scale=6)
    return r.x
def jsCamera(p,crop):
    x,y,x1,y1=crop
    w=x1-x;h=y1-y
    eye=p[:3]
    rot=Rotation.from_rotvec(p[3:6]).as_matrix()
    def local(a):return np.array([-a[2],a[1],a[0]]).round(8).tolist()
    return dict(eye=local(eye),target=local(eye-rot[:,2]*max(4,p[2])),up=local(rot[:,1]),
                hShift=round(1.-2*(p[7]-x)/w,8),shift=round(1.-2*(p[8]-y)/h,8),
                fov=round(np.degrees(2*np.arctan(.5*h/p[6])),8))
def errors(p,marks,verbose=True):
    space,px=map(np.asarray,zip(*marks))
    delta=project(p,space)-px
    distance=np.linalg.norm(delta,axis=1)
    if verbose:print('pixels',np.round(delta,1).tolist())
    return len(distance),round(np.sqrt(np.mean(distance**2)),3),round(np.median(distance),3),round(distance.max(),3)
def underwood(marks):
    initial=[-64,11,169,-.041,-.246,.025,5616,1745,2116]
    widths=[20,8,50,.037,.07,.012,1375,260,360]
    return fit(initial,marks,widths,'soft_l1')

# West facade coordinates are [towards south, height, projection west].
# Correspondences in the left stereograph, at the original 5907 px width.
# Use architectural features outside the two pier pairs to fit the camera.
# y=0 is the entrance floor, not the square. Four facade peaks constrain
# foreshortening; the distant crossing pins the depth baseline.
front05 = [
    ([0,108.5,-97.6], [1357,214]), # top of the Madonnina
    ([-9.18,62.77,1.87],[1877,550]),
    ([-6.13,62.77,1.87],[1968,558]),
    ([ 6.13,62.77,1.87],[2317,586]),
    ([9.18,62.77,1.87],[2400,602]),
    ([0,44.397,.32],[2145,1129]),
    ([0,32.8,.46],[2150,1456]),
    ([0,31.846,.44],[2164,1509]),
    ([0,27.272,.38],[2160,1611]),
    ([0,20.11,1.102],[2164,1819]),
    ([0,19.06,1.0],[2166,1855]),
    ([-13.819,29.899,.32],[1751,1539]),
    ([-13.819,22.26,.46],[1757,1759]),
    ([13.696,29.53,.363],[2543,1537]),
    ([13.696,22.33,.401],[2549,1752]),
    ([-2.5,10.30,.32],[2097,2097]),([2.5,10.30,.32],[2235,2092]),
    ([-2.5,0,.32],[2103,2392]),([2.5,0,.32],[2238,2388]),
    ([-23.255,12.89,1.107],[1475,2042]),
    ([-23.255,10.80,.9],[1489,2109]),
    ([-23.255,6.9,.22],[1492,2218]),
    ([-23.255,0,.25],[1493,2424]),
    ([-13.819,21.28,.48],[1764,1789]),
    ([-13.819,12.89,1.10],[1764,2032]),
    ([-13.819,10.8,.9],[1769,2100]),
    ([-13.819,6.90,.2],[1768,2200]),
    ([-13.819,0,.2],[1771,2413]),
    ([13.659,21.28,.48],[2552,1780]),
    ([13.659,12.89,1.10],[2553,2010]),
    ([13.659,10.8,.9],[2556,2065]),
    ([13.659,6.9,.22],[2557,2170]),
    ([13.659,0,.22],[2558,2371])]
# Independently marked centres of eight relief openings on the lower piers.
held05 = [
    ([-9.329,2.756,3.516],[1926,2321]),
    ([-6.211,2.756,3.516],[2014,2319]),
    ([6.211,2.756,3.516],[2359,2305]),
    ([9.329,2.756,3.516],[2441,2303]),
    ([-9.329,5.862,3.53],[1920,2229]),
    ([-6.211,5.862,3.53],[2010,2222]),
    ([6.211,5.862,3.53],[2360,2214]),
    ([9.329,5.862,3.53],[2441,2211])]

held12=[([-9.329,2.756,3.516],[494.5,1678.5]),([-6.211,2.756,3.516],[927,1675]),
    ([6.211,2.756,3.516],[2676.75,1668.5]),([9.329,2.756,3.516],[3109.25,1666.75]),
    ([-9.329,5.862,3.53],[488,1248]),([-6.211,5.862,3.53],[923,1241]),
    ([6.211,5.862,3.53],[2675,1232.75]),([9.329,5.862,3.53],[3107,1231])]

def roots(im):
    gray=cv.createCLAHE(clipLimit=2.9,tileGridSize=(23,33)).apply(im)
    det=cv.SIFT_create(nfeatures=28000,contrastThreshold=.032)
    k,d=det.detectAndCompute(gray,None)
    return np.float64([q.pt for q in k]),np.sqrt(d/d.sum(1,keepdims=True))

def match(plate,other,seed,cut=.95,radius=122):
    uv,s=roots(plate)
    xy,t=roots(other)
    fl=cv.FlannBasedMatcher(dict(algorithm=1,trees=4),dict(checks=123))
    mt=fl.knnMatch(s,t,k=2)
    ids=np.array([(k.queryIdx,k.trainIdx) for k,n in mt if k.distance<cut*n.distance])
    uv,xy=uv[ids[:,0]],xy[ids[:,1]]
    lens=np.linalg.norm(xy-seed(uv),axis=1)
    return uv[lens<radius],xy[lens<radius]
def obj(uv):
    x,y=uv.T
    z=cv.remap(Z,x.astype('f'),y.astype('f'),cv.INTER_LINEAR).ravel()
    return np.column_stack((x/150-3,12-y/150,z))
def predict12(uv):
    x,y,z=obj(uv).T
    return np.column_stack((1803+140*x-.8*y,2049-.78*x-139*y))
def gamma(A):
    return np.uint8(np.clip((np.float32(A)/255)**.55*255,0,255))

def stairSamples():
    targets=[(0,27.7,2206),(-.127,28.,2247),(-.254,28.34,2289),
             (-.381,28.68,2332),(-.508,29,2377),(-.635,29.,2424)]
    return np.array([[0,y,d] for y,d,v in targets]),np.array([v for y,d,v in targets])
def adjusted(P,r,loose=2):
    reg=np.array([0,.86,51.6,.069,0,-.005,6710,1797,1470])
    prior=np.array([.49,.42,6,.022,.023,.004,810,110,240])
    stairs,obs=stairSamples()
    def residuals(v):
        diff=project(v,P)-r
        # Redescending influence on false feature matches. The width of
        # the front steps comes independently from the 2020 municipal map.
        w=np.sum(diff**2,axis=1)/16
        penalty=np.sqrt(np.log1p(w)/np.maximum(w,1.e-8))
        return np.r_[(diff*penalty[:,None]).ravel(),(project(v,stairs)[:,1]-obs)/loose,(v-reg)/prior*2]
    return least_squares(residuals,reg,x_scale='jac',max_nfev=2000).x

def register(root):
    global Z
    cv.setNumThreads(4)
    plate = Path('loc.tif')
    assert hashlib.sha256(plate.read_bytes()).hexdigest()=='142c8024c41ab32f1030ae2b951afd076d232925f587ed22fe899db4e796651f'
    crop=(555,163,2935,2583)
    Image.open(plate).crop(crop).convert('RGB').save('underwood.jpg',quality=96)
    camera = underwood(front05)
    old = jsCamera(camera,crop)
    print('1905 controls / test (count, RMS, median, max)',errors(camera,front05,False),errors(camera,held05,False))
    old['controls'],old['rms'],_,_=errors(camera,front05,False)
    _,old['held'],_,_=errors(camera,held05,False)

    scan=open_scan('fragment.glb')
    D,A=texture(scan,[0,1,2],[-3,-.54,12,12],150,.61,(-.5,4.9))
    Z=D[::-1]
    A=cv.imdecode(cv.imencode('.png',A[::-1])[1],0)
    B=cv.imread(str(root/'milan'/'frontWork'/'br45-full.jpg'),0)
    assert B.shape==(2724,3595)
    cv.setRNGSeed(7911)
    uv,xy=match(cv.resize(gamma(A),None,fx=.42,fy=.42,interpolation=cv.INTER_AREA),
                  cv.resize(B,None,fx=.42,fy=.42,interpolation=cv.INTER_AREA),lambda u:predict12(u/.42)*.42,.99,33)
    uv,xy=uv/.42,xy/.42

    points=obj(uv)
    mask=(points[:,2]>.1)&(points[:,2]<4.2)
    camera=adjusted(points[mask],xy[mask])
    error=np.linalg.norm(project(camera,points[mask])-xy[mask],axis=1)
    kept=error<9
    current=jsCamera(camera,(0,0,3595,2724))
    current['controls']=int(kept.sum())
    current['rms']=round(float(np.sqrt(np.mean(error[kept]**2))),3)
    _,current['held'],_,_=errors(camera,held12,False)
    print('2012 matches retained, RMS, manually marked centres',current['controls'],current['rms'],errors(camera,held12,False))
    assert current['controls']>=145 and current['rms']<5 and current['held']<20
    assert old['rms']<19 and old['held']<25
    dest=Path(__file__).with_name('west.json')
    dest.write_text(json.dumps(dict(underwood=old,kaufmann=current),indent=2)+'\n')

if __name__=='__main__':
    register(Path('..'))
