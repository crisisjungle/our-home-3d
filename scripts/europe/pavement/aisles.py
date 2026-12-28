"""Check the photographed slabs and the suspended barrier at V6 and V34.
Run with --case <directory> to re-sample the unobstructed copper case.
Coordinates U,Y,D face the altar, with D measured from the masonry.
"""
import argparse
from pathlib import Path
import hashlib
import json
import urllib.request
import numpy as np
import cv2 as cv
from scipy.optimize import least_squares
from build import SRC, DEST

RECORDS = json.loads((SRC/'aisles/altars.json').read_text())


class Camera:
    def __init__(self,n,width):
        self.u,self.h,self.d,t,f,cx,cy = RECORDS['altars'][str(n)]['camera']
        self.c,self.s = np.cos(t), np.sin(t)
        self.f,self.cx,self.cy = np.array([f,cx,cy])*width/500

    def project(self,xyz):
        u,y,d = np.float64(xyz).T
        depth = (self.d-d)*self.c+(y-self.h)*self.s
        v = (self.d-d)*self.s-(y-self.h)*self.c
        return np.stack([self.cx+self.f*(u-self.u)/depth,self.cy+self.f*v/depth],axis=-1)

    def plane(self,xy,d):
        x,y = np.float64(xy).T
        ray = (self.cy-y)/self.f
        h = self.h+(self.d-d)*(self.s+ray*self.c)/(self.c-ray*self.s)
        u = self.u+(x-self.cx)*((self.d-d)*self.c+(h-self.h)*self.s)/self.f
        return np.stack([u,h],axis=-1)


def rms(a):
    return np.sqrt(np.mean((a*a).sum(axis=1)))


def agata():
    camera = Camera(6,880)
    # Centres of two medallions, two small flowers and two ivory dots
    # in Darafsh (165), in the bottom 245 rows at a width of 880.
    marks = np.float64([[0,0,456,159],[1,0,748,158],[-.5,.5,291,199],
                        [.5,.5,628,200],[-.28,.28,367,181],[.28,.28,548,181]])
    edges = [[241,185],[334,189],[582,189],[677,186]]
    target = np.vstack((marks[:,2:],edges))+[0,1084]

    def residual(params):
        u,d,p,r,edge = params
        xyz = [[u+x*p,0,d+y*p] for x,y in marks[:,:2]]
        xyz += [[u+x*p+s*r,0,edge] for x,s in [(-1,1),(0,-1),(0,1),(1,-1)]]
        return camera.project(xyz)-target

    old = [0,4.8,1.8,.646,5.505]
    p = least_squares(lambda x:residual(x).flatten(),old).x
    print('V6. U, D, pitch, half width, rear edge',p.round(7))
    print('V6. 10 marks at 880, RMS',round(rms(residual(old)),3),'to',round(rms(residual(p)),3))
    assert np.allclose(p,[-.0334413,5.4020997,1.4405426,.5153983,5.9481984],atol=1e-5)
    # The cabinet and a short length of carved frieze, no ironwork.
    cabinet = Camera(6,3264).plane([[1552,3427],[1820,3634]],3.3)
    print('V6. Two corners of the bronze case',cabinet.round(4).tolist())


def carlo():
    camera = Camera(34,1380)
    # Extracted at the colour transition through the red braid on (105).
    # Alternating measurements are reserved for verifying the curvature.
    xy = np.float64([(160,405),(298,451.5),(367,472.5),(505,504.5),(574,516),
                     (643,523),(712,526),(781,528),(850,526),(919,522.5),
                     (988,513.5),(1057,502),(1126,486.5),(1195,468),(1264,446)])+[0,1555]
    d = 5.44
    u,y = camera.plane(xy,d).T
    def height(p,x):
        centre,low,r = p
        return low+r*(np.cosh((x-centre)/r)-1)
    p = least_squares(lambda x:(height(x,u)-y)[::2],[.29,.46,5.77]).x
    diff = camera.project(np.c_[u,height(p,u),np.full(len(u),d)])-xy
    print('V34. Catenary',p.round(6),'eight fitted, seven reserved at 1380',
          round(rms(diff[::2]),3),round(rms(diff[1::2]),3))
    assert np.allclose(p,[.300102,.460283,6.142679],atol=1e-5)
    assert rms(diff[1::2])<1.7


def case_texture(cache):
    cache.mkdir(exist_ok=True,parents=True)
    rec = RECORDS['sources']['rn12']
    path = cache/'bay6.jpg'
    if not path.exists():
        req = urllib.request.Request(rec['src'],headers={'User-Agent':'DuomoFloorStudy/1.0'})
        with urllib.request.urlopen(req,timeout=45) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest()!=rec['sha256']:
            raise ValueError('Check revision of Darafsh 165')
        path.write_bytes(data)
    assert hashlib.sha256(path.read_bytes()).hexdigest()==rec['sha256']
    image = cv.imread(str(path))
    assert image.shape[:2]==(4928,3264)
    # Retain natural reflection on the door and the broken highlights
    # on the relief. Do not sample the figure, the rail or its finials.
    top = image[3427:3634,1552:1825]
    band = image[3657:3707,1430:1940]
    # Pale stone between the iron pickets only. The support intervals
    # exclude the standing figures, candles, iron, its shadow and highlights.
    # Blend into the plain background at occluded stone. Do not mirror veins.
    front = image[3910:4091,1258:2077]
    visible = np.zeros(front.shape[:2],np.uint8)
    for x,X in [(14,45),(69,115),(176,218),(250,285),(318,357),(386,424),
                (455,496),(523,564),(593,636),(665,700),(755,791)]:
        visible[4:-4,x:X] = 1
    fade = np.minimum(cv.distanceTransform(visible,cv.DIST_L2,5)/8,1)[:,:,None]
    plain = np.median(front[visible>0],axis=0)
    front = np.clip(front*fade+plain*(1-fade),0,255).astype(np.uint8)
    out = np.vstack((cv.copyMakeBorder(top,8,8,8,551,cv.BORDER_REPLICATE),
                     cv.copyMakeBorder(band,8,8,8,314,cv.BORDER_REPLICATE),
                     cv.copyMakeBorder(front,8,8,8,5,cv.BORDER_REPLICATE)))
    assert out.shape==(486,832,3)
    assert cv.imwrite(str(DEST/'case.webp'),out,[cv.IMWRITE_WEBP_QUALITY,94])


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--case',type=Path)
    args = parser.parse_args()
    agata()
    carlo()
    if args.case:
        case_texture(args.case)
