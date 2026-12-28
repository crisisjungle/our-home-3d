"""Locally registered Milano floor, in metres. Run with the source cache path.
Only the visible, unobstructed stone on the common y=0 plane enters the map.
See README.md for the independent controls and limitations.
"""
from pathlib import Path
import argparse
import hashlib
import json
from urllib.request import Request, urlopen

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
SRC = HERE.parent
DEST = HERE.parents[2]/'web/europe/inside/pavement'
PLATES = json.loads((SRC/'plates.json').read_text())
PLATES['bay35XL'] = PLATES['im52L']
AISLES = {name:json.loads((SRC/'aisles'/(area+'.json')).read_text())['sources'][key]
          for name,area,key in [('bay37','north','ln7'),('bay2','west','da33')]}
ORIGINALS = {
    'bay35XL': '53593fcadc4748766fe18dd484d380e787c659bdedd7fe774aea2772cba4a67e',
    'floor14L': '82776688f7ec7f14492795282f51d52479ec880aa2b0a0f51d6e93e2fbec1658',
    'floor15L': 'b9b477e94a55314d572eeff5f6c056911e0552e16edf4b3d5da0a44d2fee246c',
}
SIZE = (1920, 3104)

# origin and basis map the black/red lattice onto the horizontal stone bed.
# K compresses the far courses where the camera saw fewer pixels.
BAYS = [
    dict(name='floor14L', origin=[71.8,14.4], basis=[[0,1.8],[1.8,0]],
         rect=[16,16,1888,1120], chart=[2.26,.48,-1.07,2.94],
         white=[160,174,183], tint=[194,226,245], frame=[960,766.5], fov=47.6172,
         eye=[68.72198,1.36238,14.34798], target=[78.721698,-3.104305,14.423079],
         up=[0,1,-.00248]),
    dict(name='floor15L', origin=[16,-14.4], basis=[[0,-1.8],[-1.8,0]],
         rect=[16,1168,1888,1120], chart=[1.32,.87,-.18,2.23],
         white=[155,158,161], tint=[180,203,232], frame=[960,728.25], fov=47.6109,
         eye=[17.3614,1.35321,-14.37918], target=[7.361571,-3.745586,-14.32068],
         up=[0,1,-.00208]),
    dict(name='bay37', origin=[25.728055,-26.283043],
         basis=[[1.730996,.034273],[-.034273,1.730996]],
         rect=[16,2320,1104,432], chart=[2.57,-.23,-1.,1.62],
         black=[30,32,31], white=[90,101,108], frame=[1144,1820], fov=40.79422282,
         eye=[25.4208819,1.5883999,-18.8213055], target=[25.43001317,1.63973522,-19.82126381],
         shift=[.04756148,.03739146],roll=-.0000898),
    dict(name='bay2', origin=[15.9079565,27.3633079], basis=[[-1.8,0],[0,-1.8]],
         rect=[1152,2320,752,432], chart=[2.29,-.413,-.52,.79],
         black=[18,19,21], white=[146,160,171], tint=[180,209,228],
         frame=[960,1286*960/880], fov=56.83242583, roll=-.016180242,
         eye=[16.3307273,1.565818,22.4662957],target=[16.2838913,1.6438217,23.4651983],
         shift=[.038772913,-.048063347]),
    dict(name='bay35XL', origin=[44.8,-25.8], basis=[[1.8,0],[0,1.8]],
         rect=[16,2784,1888,304], chart=[6.95,-.229,-1.25,1.27],
         white=[197,215,224], frame=[1920,1440], fov=55.18117,
         eye=[44.73274,1.817,-17.55918],target=[44.30425,3.82332,-27.34647],
         up=[.00294,.97965,.20069]),
]

# V2, Visconti monument, da33. Two medallion centres, two small flowers
# and the lower corners of the red frame. The plate is oblique to the
# pavement. The wall-based camera alone would stretch the square course.
VISCONTI = np.float64([
    (0,0,522,1260),(-1,0,28,1275),(-.5,.5,239,1376),(.5,.5,854,1343),
    (-.345,.35,340,1334),(.345,.35,739,1315)])


def load(cache, name):
    if name in ORIGINALS:
        url = PLATES[name]['thumbnail'].replace('/thumb/', '/').rsplit('/',1)[0]
        sha = ORIGINALS[name]
    else:
        url, sha = AISLES[name]['src'], AISLES[name]['sha256']
    path = cache/(name+'.jpg')
    if not path.exists():
        request = Request(url, headers={'User-Agent': 'DuomoFloorStudy/1.0 (local reconstruction)'})
        with urlopen(request, timeout=45) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != sha:
            raise ValueError(f'Unexpected revision of {name}')
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        raise ValueError(f'Check cached source {path}')
    return cv.imread(str(path))


def floor_to_photo(b):
    # Registered pinhole and intersection with the actual floor. These are
    # the fixed survey views, *never* the moving camera in the renderer.
    w,h = b['frame']
    fx = h/(2*np.tan(np.deg2rad(b['fov']/2)))
    centre = np.array(b['eye'])
    f = np.array(b['target'])-centre
    f /= np.linalg.norm(f)
    r = np.cross(f,b.get('up',[0,1,0]))
    r /= np.linalg.norm(r)
    up = np.cross(r,f)
    roll = b.get('roll',0)
    orient = np.array([r*np.cos(roll)+up*np.sin(roll),r*np.sin(roll)-up*np.cos(roll),f])
    sx,sy = b.get('shift',[0,0])
    lens = np.array([[fx,0,w*(1-sx)/2],[0,fx,h*(1-sy)/2],[0,0,1]])
    return lens @ np.c_[orient[:,[0,2]], -orient@centre]


def matrices(b):
    # q,p local horizontal and vertical courses. Local UV is a function
    # only of the marble position, with higher texel density in close-ups.
    size,k,lo,hi = b['chart']
    chart = np.array([[1/size,.5*k,.5],[0,-1,hi],[0,k,1.]])
    chart[1] *= (1+k*lo)/(hi-lo)
    plane = np.eye(3)
    plane[:2,:2] = b['basis']
    plane[:2,2] = b['origin']
    return plane,chart


def smooth(t):
    t = np.clip(t,0,1)
    return t*t*(3-2*t)


def mask(name,q,p,u,v):
    if name=='floor14L':
        # End in the stone dividers, before the far oblique tiles,
        # plinths and the foot of the lamp stand at the left edge.
        return (v>177)&(np.abs(q)<1.48)&(p>-1.30)&((u>50)|(v>215))
    if name=='floor15L':
        # Exclude the black stanchion on the right, including its foot.
        return (v>181)&(np.abs(q)<1.46)&(p<2.19)&((u<878)|(v>266))
    if name=='bay37':
        # The dim photo resolves the nearest red shell but blurs the two
        # side medallions. End the chart at the joints between them.
        return (v>1443)&(np.abs(q)<.677)&(p>.21)
    if name=='bay2':
        # The two column plinths occlude the shell at the top corners.
        left = (u>184)&(u<381)&(v<1243)
        right = (u>612)&(u<815)&(v<1228)
        return (v>1206-u*.03)&~left&~right&(p>-.43)
    if name=='bay35XL':
        # Wall, bases and bench on the lower left. Leave the entire
        # moving visitor and the green light around both shoes out.
        bases = (v<1286)&((u<605)|(u>1425))
        bench = (u<845)&(v>1412)
        visitor = (u>991)&(u<1161)&(v<1346)
        return (v>1256)&(np.abs(q)<2.30)&(p> -1.27)&~bases&~bench&~visitor
    raise ValueError(name)


def old_stone(name,q,p):
    atlas = cv.imread(str(DEST.parent/'intarsia.webp'))
    if name=='floor14L':
        u,v = .25+.5*q,-.25+.5*p
    elif name=='floor15L':
        u,v = .75-.5*q,.25-.5*p
    elif name=='bay2':
        u,v = .25+.5*q,.75-.5*p
    else:
        u,v = .25+.5*p,.25+.5*q
    return cv.remap(atlas,u*atlas.shape[1]-.5,(1-v)*atlas.shape[0]-.5,
                    cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP)


def edge_match(image,ground,alpha,depth):
    # The old tiled marble and a real adjoining tile have slightly different
    # outlines. Align only the outer transition before blending at runtime.
    def grey(x):
        y = cv.cvtColor(x,cv.COLOR_BGR2GRAY)
        return cv.resize(y,None,fx=.5,fy=.5,interpolation=cv.INTER_AREA)
    flow = cv.calcOpticalFlowFarneback(grey(ground),grey(image),None,.5,4,21,4,7,1.5,0)
    flow = cv.GaussianBlur(flow,(0,0),4)
    h,w = alpha.shape
    flow = cv.resize(np.clip(flow,-14,14),(w,h))*2*depth[:,:,None]
    y,x = np.indices((h,w),dtype=np.float32)
    x += flow[:,:,0]
    y += flow[:,:,1]
    support = cv.remap(alpha,x,y,cv.INTER_LINEAR)
    return cv.remap(image,x,y,cv.INTER_CUBIC), np.minimum(alpha,support)


def rectify(cache,b):
    name = b['name']
    source = load(cache,name)
    if name in ('bay37','bay2'):
        # Flash grain on the older handheld photographs is not a vein.
        source = cv.bilateralFilter(source,7,16,2.1)
    _,_,w,h = b['rect']
    plane,chart = matrices(b)
    y,x = np.indices((h,w),dtype=np.float32)
    uv = np.stack(((x+.5)/w,(y+.5)/h),axis=-1)
    points = cv.perspectiveTransform(uv,np.linalg.inv(chart))
    q,p = points.transpose(2,0,1)
    hmap = floor_to_photo(b)@plane
    u,v = cv.perspectiveTransform(points,hmap).transpose(2,0,1)
    scale = source.shape[1]/b['frame'][0]
    valid = mask(name,q,p,u,v)&(u>2)&(v>2)&(u<b['frame'][0]-2)&(v<source.shape[0]/scale-2)
    valid[:2] = valid[-2:] = valid[:,:2] = valid[:,-2:] = False
    distance = cv.distanceTransform(valid.astype(np.uint8),cv.DIST_L2,5)
    feather = {'floor14L':103,'floor15L':92,'bay37':42,'bay2':37,'bay35XL':24}[name]
    # Preserve all of the central roundel in the two close-ups. Taper
    # gently where an edge of the photograph crosses the petals.
    if name=='floor14L':
        feather = feather-(64*smooth((.18-np.abs(q))/.13)*smooth((-p-.76)/.17))
    if name=='floor15L':
        feather = feather-(49*smooth((.21-np.abs(q))/.1)*smooth((.3-p)/.15))
    alpha = smooth((distance-2)/feather)
    depth = 1-smooth((distance-3)/np.minimum(feather*1.42,119))
    patch = cv.remap(source,u*scale-.5,v*scale-.5,cv.INTER_LANCZOS4)
    # Compensate for incident light already simulated by shade.js. One
    # white reference per exposure, never re-colour individual tesserae.
    dark = np.float32(b.get('black',[0,0,0]))
    gains = np.float32(b.get('tint',[185,209,224]))/(np.float32(b['white'])-dark)
    patch = np.clip((patch-dark)*gains,0,255).astype(np.uint8)
    strength = .39 if name.startswith('floor') else .28
    patch = cv.addWeighted(patch,1+strength,cv.GaussianBlur(patch,(0,0),1.06),-strength,0)
    if name=='bay37':
        alpha *= 1-smooth((np.abs(q)-.36)/.30)
        alpha *= smooth((p-.26)/.34)
    patch,alpha = edge_match(patch,old_stone(name,q,p),alpha,depth)
    # Bleed *stone* into the gutter for filtered samples, never a column,
    # shadow on the wall or passer-by. Alpha remains authoritative.
    invalid = (alpha<.001).astype(np.uint8)
    _,labels = cv.distanceTransformWithLabels(invalid,cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
    data = patch[invalid==0]
    patch = data[labels-1]
    return np.dstack((patch,np.rint(1+254*alpha).astype(np.uint8)))


def generate(cache,dest):
    cache.mkdir(parents=True,exist_ok=True)
    dest.mkdir(parents=True,exist_ok=True)
    width,height = SIZE
    atlas = np.ones((height,width,4),dtype=np.uint8)
    layout = {'size':SIZE,'bays':[]}
    for b in BAYS:
        x,y,w,h = b['rect']
        patch = rectify(cache,b)
        atlas[y-16:y+h+16,x-16:x+w+16] = cv.copyMakeBorder(patch,16,16,16,16,cv.BORDER_REPLICATE)
        plane,chart = matrices(b)
        # The browser receives no camera calibration. Only a local XZ to UV
        # transform, crop bounds and sub-rectangle in a common atlas.
        transform = chart @ np.linalg.inv(plane)
        layout['bays'].append(dict(name=b['name'],rect=b['rect'],uv=transform.round(11).tolist()))
        print(b['name'], 'valid pixels', int(np.count_nonzero(patch[:,:,3]>1)))
    (dest/'layout.json').write_text(json.dumps(layout,indent=2)+'\n')
    assert cv.imwrite(str(dest/'medallions.webp'),atlas,[cv.IMWRITE_WEBP_QUALITY,86])


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('cache',type=Path)
    parser.add_argument('--dest',type=Path,default=DEST)
    args = parser.parse_args()
    generate(args.cache,args.dest)
