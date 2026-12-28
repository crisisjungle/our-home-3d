"""Recover the rounded corners of Fákafell's gravel track on the GRU ortho.

Run with a work folder containing gru (or add --fetch). No pixels are
written to the game. The residuals measure the same ridges used in fitting,
not independent geodetic accuracy.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse
import json
import hashlib
import subprocess

import cv2
import numpy as np
from scipy import ndimage as ndi
from scipy.optimize import least_squares
from pyproj import Transformer

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[3] / 'web/iceland'
URL = 'https://storage.googleapis.com/gru_ortho2025/tiles/19/{}/{}.png'
cv2.setNumThreads(1)


def tiles(work, fetch=False):
    folder = work / 'gru'
    folder.mkdir(exist_ok=True, parents=True)

    def acquire(record):
        x, y, sha = record
        dst = folder / f'{x}_{y}.png'
        if not dst.exists() and fetch:
            subprocess.run(['curl', '-fsSL', '--max-time', '40', '--retry', '2',
                            URL.format(x, y), '-o', str(dst)], check=True)
        assert hashlib.sha256(dst.read_bytes()).hexdigest() == sha, dst
        return (x, y), dst

    source = json.loads((HERE/'pasture-tiles.json').read_text())
    with ThreadPoolExecutor(4) as pool:
        return dict(pool.map(acquire, source))


def rectify(files):
    lat, lon = json.loads((WEB/'map.json').read_text())['origin']
    proj = Transformer.from_crs(f'+proj=aeqd +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=m',
                                3857, always_xy=True)
    c, s = np.cos(.367), np.sin(.367)
    k = 2**18 / 20037508.3427892
    u, v = np.meshgrid(np.arange(130*8)/8-149, 90-np.arange(59*8)/8)
    corners = np.array([[-149,90],[-19,90],[-19,31],[-149,31]])
    x0, y0 = corners.T
    x, y = proj.transform(1530+c*x0-s*y0, -590+s*x0+c*y0)
    xy = 2**18 + k*np.stack([x, -y], axis=1)
    a, b = np.floor(xy.min(axis=0)).astype(int)
    w, h = np.ceil(xy.max(axis=0)).astype(int) - (a, b)
    grid = np.zeros((256*h,256*w,3), np.uint8)
    for (x,y), src in files.items():
        if a <= x < a+w and b <= y < b+h:
            i, j = x-a, y-b
            grid[256*j:256*j+256,256*i:256*i+256] = cv2.imread(str(src))
    target = np.float32((corners+np.array([149, -90])) * [8, -8])
    tr = cv2.getPerspectiveTransform(np.float32((xy-[a,b])*256-.5), target)
    plane = cv2.warpPerspective(grid, tr, (u.shape[1],u.shape[0]))
    return plane, u, v


def distance(params, u, v):
    x, y, a, b, r, yaw = params[:6]
    c, s = np.cos(yaw), np.sin(yaw)
    dx = abs((u-x)*c+(v-y)*s) - a + r
    dy = abs((v-y)*c-(u-x)*s) - b + r
    return np.hypot(np.maximum(0,dx),np.maximum(0,dy)) + np.minimum(np.maximum(dx,dy),0) - r


def fit(im, u, v):
    # Neutral grey, lighter than the inner grass and the culvert.
    b,g,r = im.astype(float).transpose(2,0,1)
    value = ndi.gaussian_filter(b*.6+g*.07+r*.3-np.maximum(abs(b-r),abs(g-b))*1.35,1.4)
    params = [-82,57.65,55,17.8,14.3,-.008]
    for _ in range(4):
        d = distance(params,u,v)
        dy,dx = np.gradient(d)
        change = (np.gradient(value,axis=0)*dy+np.gradient(value,axis=1)*dx)*64
        usable = ((u>=-134)|(v<=66)) & np.any(im,axis=2)
        edge = (abs(d)<3.3)&(abs(d)>1.1)&(np.sign(d)*change<-44)&usable&(value>58)
        x, y, sign = u[edge],v[edge],np.sign(d[edge])
        def residual(p):
            return distance(p,x,y)-sign*p[-1]
        params = least_squares(residual,[*params[:6],1.89],loss='soft_l1',f_scale=.14).x
    length = 4*(params[2]+params[3]-2*params[4])+2*np.pi*params[4]
    return dict(shape=np.round(params,5).tolist(),length=round(float(length),3),
                edges=len(x),errors=np.percentile(abs(residual(params)),[50,95]).round(4).tolist())


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    stats=fit(*rectify(tiles(args.work,args.fetch)))
    print(stats)
    (args.work/'track-fit.json').write_text(json.dumps(stats,indent=2)+'\n')
    if args.check:
        assert (','.join(map(str,stats['shape']))) in (WEB/'saebol-track.js').read_text()
