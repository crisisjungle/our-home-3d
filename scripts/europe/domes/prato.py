"""Two small rectangles of lawn from the actual Loreto island, not the
green-tinted masonry used by the earlier model. Same projection as vetC,
Pe-Jo CC BY-SA 3.0, View from Vittoriano (Rome)3.JPG, February 2006.
Coordinates are metres from the main door in the old Forum layout.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image


HERE = Path(__file__).resolve().parent
TARGET = HERE.parents[2]/'web/europe/place/prato.webp'
CACHE = Path('/tmp/ai-runs/home/europe/domes/photos')
CENTRES = [(15.90,-32.55),(18.18,-36.57)]
SOURCE = 'https://upload.wikimedia.org/wikipedia/commons/6/6e/View_from_Vittoriano_%28Rome%293.JPG'
SHA = '1ea4d11ccb654b2b07ae88e022f2cd43ee13a3e7e03e5de4e2d2160f9d2f570a'
W,H = 3.58,4.10


def crops(folder):
    source = (folder/'vetC-raw.jpg').read_bytes()
    if hashlib.sha256(source).hexdigest()!=SHA:
        raise ValueError('Check the original 2576 px Pe-Jo image, '+SOURCE)
    photo = cv.imdecode(np.frombuffer(source,'u1'),cv.IMREAD_COLOR)
    h,w = photo.shape[:2]
    station = next(p for p in json.loads((HERE/'views.json').read_text()) if p['key']=='vetC')
    c = np.array(station['camera'])
    eye = c[:3]
    f = c[3:6]-eye
    f /= np.linalg.norm(f)
    r = np.cross(f,[0,1,0])
    r /= np.linalg.norm(r)
    u = np.cross(r,f)
    focal = h*.5/np.tan(np.deg2rad(c[6])*.5)
    border = json.loads((HERE.parent/'imperiali.json').read_text())['60616316']['line']
    # Four visible trunks. Palm crown centres and pine tops. The dark
    # trunk to the right of the central palm is partially in shadow.
    for x,y,top in [(52,1321,1022),(183,1259,938),(252,1231,814),(334,1309,815)]:
        ray = f+((x-w*.5)*r-(y-h*.5)*u)/focal
        v = ray*((.123-eye[1])/ray[1])
        a,b = (eye+v)[::2]
        assert cv.pointPolygonTest(np.float32(border),(a,b),False)>0
        k = (h*.5-top)/focal
        height = (u@v-k*(f@v))/(k*f[1]-u[1])+.123
        print(f'{x} {y} -> trunk ({a:.2f}, {b:.2f}), crown {height:.2f}')
    rz = f[::2]/np.linalg.norm(f[::2])
    patches = []
    for centre in CENTRES:
        pixels = []
        for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            a,b = centre+W*.5*x*r[::2]-H*.5*z*rz
            assert cv.pointPolygonTest(np.float32(border),(a,b),False)>0
            v = np.array([a,.123,b])-eye
            pixels.append([w*.5,h*.5]+(np.array([r,-u])@v)/(f@v)*focal)
        print(centre,np.round(pixels,1).tolist())
        M = cv.getPerspectiveTransform(np.float32(pixels),np.float32([[0,0],[91,0],[91,25],[0,25]]))
        patch = cv.warpPerspective(photo,M,(92,26),flags=cv.INTER_CUBIC).astype('f')
        # Discard the isolated light patches of litter on the grass.
        low,high = np.percentile(patch,[1,98.6],axis=(0,1))
        patches.append(np.clip(patch,low,high).astype('f'))
    # Retain the observed local colour and irregular grass. Fade the
    # distant illumination gradient at the edge of the two samples.
    def repeat(im):
        row = np.hstack((im,np.fliplr(im)))
        return np.vstack((row,np.flipud(row)))
    first,second = [repeat(im) for im in patches]
    iz,ix = np.mgrid[0:256,0:256].astype('f')*.05
    def read(im,dx,dz,shift,width,depth):
        x,z = (dx*ix+dz*iz+shift)*width,(dx*iz-dz*ix)*depth
        # Explicit wrap avoids replicating the last texel on some
        # OpenCV floating-point interpolation backends.
        x,z = np.mod(x,im.shape[1]),np.mod(z,im.shape[0])
        return cv.remap(im,x,z,cv.INTER_CUBIC,borderMode=cv.BORDER_WRAP)
    # Keep the colour at its true projected scale. Recover only the
    # shorter visible grain at the camera's lateral sampling density,
    # to avoid stretching every 26 px row right across the lawn.
    tone = .5*(first.mean((0,1))+second.mean((0,1)))
    a = read(first,-.892,.452,.833,92/W,26/H)
    b = read(second,.6,.8,1.56,92/W,26/H)
    amount = .5+.38*np.sin(.517*ix-.357*iz)[:,:,None]
    low = cv.GaussianBlur(a*amount+b*(1-amount),(0,0),3.26)
    def fine(q):
        im = repeat(q.astype('f'))
        return np.clip(im-cv.GaussianBlur(im,(0,0),1.38),-9,9)
    c = read(fine(photo[1286:1305,227:284]),.454,.891,.44,18.4,18.4)
    d = read(fine(photo[1303:1321,106:155]),-.975,.222,.19,19.2,19.2)
    image = np.clip(tone+(low-tone)*.74+1.28*(c+d),0,255)
    return np.round(image[:,:,::-1]).astype('uint8')


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--photos',type=Path,default=CACHE)
    cli.add_argument('--write',action='store_true')
    args = cli.parse_args()
    data = crops(args.photos)
    if args.write:
        Image.fromarray(data).save(TARGET,lossless=True,method=6)
    assert np.array_equal(np.asarray(Image.open(TARGET)),data)
    print('12.8 m mirrored lawn:',data.shape,'mean RGB',data.mean((0,1)).round(1))
