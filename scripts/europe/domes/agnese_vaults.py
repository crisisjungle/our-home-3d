"""Recheck Sant'Agnese from cached photographs, never from rendered points alone.

Use check.cjs --inside --charts agnese before running this script. The two
camera poses are estimated from Ferri's dome only. Gaulli's pendentives and
the lateral coffer patterns are checked separately at those fixed poses. One
photo (c4_3) drives the actual texture, the other (c4_0) does not.
"""
from argparse import ArgumentParser
from pathlib import Path
import hashlib
import json
import cv2
import numpy as np

from ceiling_checks import DATA, features, fit, observations, surface

HERE = Path(__file__).resolve().parent
CACHE = Path('/tmp/ai-runs/home/europe/domes')
# Source boxes in a 960-wide zenithal view. Each target triplet is an
# angular quadrant and two approximate crop centres in the source views.
# In the wide plate (+X down, +Z right) Justice is bottom right.
DETAILS = [
    ('agmaster_5-raw',960,[(7,268,518,107,220),(1,691,518,811,182)]),
    ('agmaster_19-full',1920,[(5,268,96,1208,522),(3,691,96,750,522)]),
]
# Mirror the diagnostic windows, not the images. The outer regions do
# include parts of the frames and trim; this is a local appearance check.
# Each row is |x|min, |y|min, |x|max, |y|max, r_min relative to the centre.
ZONES = {
    'c4_3': ((480,302),[(85,85,270,273,202),(213,0,389,116,215)]),
    'c4_0': ((480,301),[(118,118,338,294,271),(288,0,476,141,278)]),
}
RECORDS = {p['id']:p for name in ('photographs','agnese_sources')
           for p in json.loads((HERE/(name+'.json')).read_text())}


def photo(cache, key):
    record = RECORDS[key]
    filename = cache/'photos'/(key+'.jpg')
    if not filename.exists():
        raise FileNotFoundError(record['url'])
    if hashlib.sha256(filename.read_bytes()).hexdigest() != record['sha256']:
        raise ValueError('Source file changed: '+key)
    return filename


def rms(delta):
    return float(np.sqrt(np.mean(np.asarray(delta)**2)))


def station(cache,key,src):
    target = features(photo(cache,key+'-full'),1920)
    size,pairs = observations(src,target,.78)
    chart = cache/'renders/chart-agnese.f32'
    data = surface(chart,DATA['agnese'][1],pairs)
    print(key, 'dome image matches before pose fit',len(data))
    camera = fit(data,size,16.02,6.5)
    c = np.asarray(camera)
    forward,up = (c[3:6]-c[:3])/40,c[8:]
    rays = (data[:,:3]-c[:3]) @ np.array([np.cross(forward,up),-up,forward]).T
    focus = size[1]*.5/np.tan(np.radians(c[6]/2))
    pix = rays[:,:2]*focus/rays[:,2:]+np.array(size)*.5
    errors = np.linalg.norm(pix-data[:,3:5],axis=1)
    used = errors < 6.5
    held = data[:,5] > 0
    return dict(id='agnese',inside=True,key=key,source=key+('-raw' if key=='c4_3' else '-full'),
                size=list(size),camera=camera,walkable=True,marks=int((used&~held).sum()),
                rmsPx=round(rms(errors[used&~held]),2),holdouts=int((used&held).sum()),
                holdoutRmsPx=round(rms(errors[used&held]),2))


def luminance(path,w):
    img = cv2.imread(str(path))
    img = cv2.resize(img,(2*w,round(2*w*img.shape[0]/img.shape[1])),interpolation=cv2.INTER_AREA)
    return cv2.createCLAHE(clipLimit=2.6,tileGridSize=(20,16)).apply(cv2.cvtColor(img,cv2.COLOR_BGR2GRAY))


def local_features(img,x,y,r):
    left,top = max(0,2*(x-r)),max(0,2*(y-r))
    region = img[top:2*(y+r),left:2*(x+r)]
    keys,desc = cv2.SIFT_create(nfeatures=3400,contrastThreshold=.015,edgeThreshold=12).detectAndCompute(region,None)
    pts = (np.array([k.pt for k in keys])+[left,top])/2
    return pts,np.sqrt(desc/np.maximum(desc.sum(1,keepdims=True),1e-8))


def lamp_registration(cache):
    first = luminance(photo(cache,'c4_3-raw'),960)
    result = {}
    for key,w,marks in DETAILS:
        other = luminance(photo(cache,key),w)
        for quadrant,x,y,u,v in marks:
            a,d = local_features(first,x,y,108)
            b,e = local_features(other,u,v,223)
            nearest = cv2.BFMatcher().knnMatch(d,e,k=2)
            link = np.array([[*a[p.queryIdx],*b[p.trainIdx]] for p,q in nearest if p.distance<.92*q.distance])
            h,mask = cv2.findHomography(link[:,:2],link[:,2:],cv2.RANSAC,6,maxIters=9500)
            chosen = link[mask.ravel()>0]
            warp = chosen[:,:2] @ h[:,:2].T+h[:,2]
            err = np.linalg.norm(warp[:,:2]/warp[:,2:]-chosen[:,2:],axis=1)
            print(f'  quadrant {quadrant} -> {key}: {len(chosen)} / {len(link)} local matches, RMS {rms(err):.3f} px')
            # Move the origin to the light. This avoids a large constant
            # in the shader when it samples the other side of the atlas.
            h[:,2] = h @ [x,y,1]
            coeffs = (h/h[2,2]).ravel()[:8].round(7).tolist()
            result[str(quadrant)] = [x,y,'gaSanctuary' if w==960 else 'gaOrgan',coeffs]
    return result


def texture_audit(cache):
    # Vertex order follows armVault and pendentive. The transverse tips,
    # window surround and right/left pendentives are distinct UV charts.
    # Do not count the overlap between unrelated returns as a fold.
    count = 0
    for name in ('gaSanctuary','gaOrgan','gaSAgnes','gaSebastian'):
        f = cache/'renders'/f'chart-{name}.f32'
        uv = np.fromfile(f,np.float32).reshape(-1,3,5)[:,:,:2]
        bounds = [0,1344,3360] if name in ('gaSanctuary','gaOrgan') else [0,2304,3648,5664,6720,7496,7498,9802]
        if len(uv) != (3456 if name=='gaSanctuary' else bounds[-1]):
            raise ValueError(f'Unexpected vertex order in {name}, revise chart ranges')
        d = np.linalg.det(uv[:,1:]-uv[:,0:1])
        for low,high in zip(bounds,bounds[1:]):
            a = d[low:high]
            if not (np.all(a>1e-10) or np.all(a< -1e-10)):
                raise ValueError(f'Fold or zero area UV in {name} at {low}..{high}')
            count += high-low
    print('  half-vault, side-window and pendentive UV triangles without reversal:', count)


def compare(cache,key,render):
    s,desc,_,_ = features(photo(cache,key+'-full'),1536)
    p,feat,_,_ = features(render,1536)
    pairs = cv2.BFMatcher().knnMatch(desc,feat,k=2)
    points = np.array([[*s[a.queryIdx],*p[a.trainIdx]] for a,b in pairs if a.distance<.8*b.distance])*960/1536
    if not points.size:
        raise ValueError(f'No direct texture correspondences in {render}')
    for index in [0,2]:
        _,keep = np.unique(np.rint(points[:,index:index+2]),axis=0,return_index=True)
        points = points[keep]
    err = np.linalg.norm(points[:,:2]-points[:,2:4],axis=1)
    centre,regions = ZONES[key]
    x,y = np.abs(points[:,:2]-centre).T
    for label,(l,t,r,b,k) in zip(('pendentives','coffers'),regions):
        mask = (x>l)&(x<r)&(y>t)&(y<b)&(x*x+y*y>k*k)
        kept = err[mask & (err<28)]
        print(key,label,'within 28 px',len(kept),'/',int(mask.sum()),end=' ')
        if len(kept):
            print(f'RMS {rms(kept):.2f} px, median {np.median(kept):.2f} px')
        else:
            print('no matches')


def lighting(cache):
    files = [photo(cache,'c4_3-raw'),cache/'renders/view-c4_3.jpg']
    images = [cv2.resize(cv2.imread(str(path)),(960,602),interpolation=cv2.INTER_AREA)[:,:,::-1]
              for path in files]
    centres = []
    for img in images:
        light = []
        for _,_,data in DETAILS:
            for _,x,y,_,_ in data:
                roi = img[y-22:y+22,x-22:x+22]
                v,u = np.where(roi.mean(2)>237)
                if not len(u):
                    raise ValueError('No bright fixture. Render the evening plates first.')
                light.append([x-22+np.mean(u),y-22+np.mean(v)])
        centres.append(np.asarray(light))
    e = np.linalg.norm(centres[1]-centres[0],axis=1)
    print('c4_3 lamp centroids (quadrants 7, 1, 5, 3) px',e.round(3),'RMS',round(rms(e),3))
    bins = [0,11,17,24,40,60,81,98,105,114,127,137,146,152,165,178,185,195]
    y,x = np.mgrid[:602,:960]
    radius = np.hypot(x-480,y-302)
    for lo,hi in zip(bins,bins[1:]):
        ring = (radius>=lo)&(radius<hi)
        # Display-encoded values after averaging an approximate linear signal.
        colours = [np.mean((img[ring]/255)**2.2,axis=0)**(1/2.2)*255 for img in images]
        print('  radial interval',lo,hi,'photo/render RGB',np.rint(colours).astype(int).tolist())
    for label,sign in [('left',-1),('right',1)]:
        u,v = sign*(x-480), y-302
        r2 = ((u-418)/43)**2 + (v/79)**2
        areas = [('glass',(r2<.9)&(u<414)),('sill',(abs(v)<72)&(u>422)&(u<437)),
                 ('border',(r2>1.1)&(r2<1.65)&(u<414)),('arch',(r2>1.65)&(r2<2.8)&(u<414))]
        for zone,roi in areas:
            colours = [np.mean((img[roi]/255)**2.2,axis=0)**(1/2.2)*255 for img in images]
            print('  lunette',label,zone,'photo/render RGB',np.rint(colours).astype(int).tolist())


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=CACHE)
    parser.add_argument('--views',type=Path,help='write two QA plates to a temporary file')
    parser.add_argument('--renders',action='store_true',help='compare registered browser captures')
    parser.add_argument('--lighting',action='store_true',help='check the c4_3 evening fixture centres and colour profile')
    parser.add_argument('--write',action='store_true',help='replace station and supplementary mappings')
    args = parser.parse_args()
    src = features(photo(args.cache,'c4_2-raw'),1920)
    plates = [station(args.cache,key,src) for key in ('c4_3','c4_0')]
    lamps = lamp_registration(args.cache)
    texture_audit(args.cache)
    cameras = HERE/'agnese_stations.json'
    supplement = HERE/'agnese_lights.json'
    if args.write:
        cameras.write_text(json.dumps(plates[:1],indent=2)+'\n')
        supplement.write_text(json.dumps(lamps,indent=2)+'\n')
    else:
        np.testing.assert_allclose(plates[0]['camera'],json.loads(cameras.read_text())[0]['camera'],atol=.001,rtol=0)
        saved = json.loads(supplement.read_text())
        for q,row in lamps.items():
            np.testing.assert_allclose(row[3],saved[q][3],atol=.005,rtol=0)
    if args.views:
        args.views.write_text(json.dumps(plates,indent=2)+'\n')
    if args.renders:
        for p in plates:
            key = p['key']
            compare(args.cache,key,args.cache/'renders'/('view-'+key+'.jpg'))
    if args.lighting:
        lighting(args.cache)


if __name__ == '__main__':
    main()
