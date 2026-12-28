"""Observed stonework of two successive flying arches at G54.

Create a sheared orthographic texture in metres from individually masked
stone surfaces. Only the marked in-plane parts of the two photographs are
sampled. No visitors, background or openings are mapped onto the web.
Obscured blocks use the corresponding part of the adjacent arch or
an unmarked patch of the same stone. The curled leaves are separate 3D
surfaces with their own atlas. See passage.py for measured camera poses.
"""
from argparse import ArgumentParser
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.ndimage import distance_transform_edt

from passage import poses, project, source, keys
from summit import output

# Half resolution. The right boundary on the first arch and the lower
# return on the second lie outside the frame or behind a carved scroll.
near = np.array([
    [438, 4],[1004,4],[1916,589],[1916,1210],[1861,1191],[1788,1179],
    [1693,1188],[1619,1204],[1544,1241],[1521,1221],[1556,1167],
    [1597,1066],[1611,979],[1600,864],[1567,771],[1500,695],
    [1415,636],[1334,609],[1243,591],[1171,590],[1123,598],
    [1092,476],[1030,395],[967,345],[841,302],[677,244],[454,193]])
far = np.array([
    [438,757],[440,682],[866,958],[1284,1249],[1502,1399],
    [1511,1562],[1607,1748],[1513,1780],[1463,1791],[1388,1728],
    [1328,1716],[1262,1723],[1199,1741],[1152,1760],[1123,1762],
    [1164,1718],[1201,1651],[1220,1581],[1218,1491],[1193,1414],
    [1152,1350],[1094,1305],[1006,1272],[924,1274],[894,1202],
    [825,1123],[727,1088],[599,1046],[466,1004],[454,887]])
foot = np.array([
    [1254,1969],[1286,1908],[1287,1850],[1262,1800],[1290,1780],
    [1344,1871],[1353,1942],[1362,2028],[1345,2054],[1310,2004]])
rim = np.array([[1002, 40],[1873,602],[1856,741],[946,124]])
shadow = np.array([[461,83],[1014,285],[975,338],[466,184]])
streak = np.array([[1711,836],[1820,866],[1834,1102],[1696,1124]])


def sample(image, cam, x, shape, outlines):
    h, w = shape
    mask = np.zeros(image.shape[:2],np.uint8)
    for poly in outlines:
        cv.fillPoly(mask, [np.int32(poly*2)], 255)
    mask = cv.erode(mask,np.ones((13,13),np.uint8))
    # Positive r points towards the north eave. Transform the same two
    # coordinates on the front, return and corbel, independent of eye.
    r = np.linspace(19.42,24.18,w)
    d = np.linspace(.094,4.274,h)[:,None]
    y = 49.904-.701*r-d
    key = np.stack([np.full_like(y,x), y, np.broadcast_to(-r,y.shape)],-1)
    grid = np.float32(project(cam,key))
    stone = cv.remap(image,grid,None,cv.INTER_CUBIC)
    valid = cv.remap(mask,grid,None,cv.INTER_NEAREST)>0
    return stone,valid


def assemble(folder):
    sources = [source(folder,key) for key in keys]
    sheet = np.zeros((1024,2048,3),np.uint8)
    def add(block, x, y, pad=9):
        h,w = block.shape[:2]
        sheet[y:y+h+2*pad,x:x+w+2*pad] = cv.copyMakeBorder(
            block, pad, pad, pad, pad, cv.BORDER_REPLICATE)
    # Fill vacant texels using the second registered stone and feather
    # newly exposed margins into a clean undercut. No unrelated pixels.
    for i,(w,x) in enumerate(((1134,0),(878,1152))):
        a,b = sources
        s = (822,w)
        first,m1 = sample(a,poses[0],49.78,s,[near])
        second,m2 = sample(b,poses[1],40.18,s,[far,foot])
        if i:
            first,second,m1,m2=second,first,m2,m1
        print('web',i,'samples',m1.sum(),'neighbour',(m2&~m1).sum())
        v = m1|m2
        f = np.minimum(1.,distance_transform_edt(m1)/9.)
        f[~m2] = 1.
        both = first*f[...,None]+second*(1-f[...,None])
        dist,idx = distance_transform_edt(~v,return_indices=True)
        plate = both[tuple(idx)]
        piece = a[1696:2202,3417:3664]
        grain = np.tile(piece,(2,5,1))[:s[0],:s[1]]
        falloff = np.clip((dist-4.)/39.,0,1)[...,None]
        plate = (1-falloff)*plate+grain*falloff
        # Lift dark patina slightly. Directional shading and occlusion
        # are applied at runtime, even on the unrecovered rear surface.
        plate = np.clip(plate*(1.05+.21*(1-plate/255.))+4,0,255)
        add(np.uint8(plate),x,0)
    for points,x,w in ((rim,0,1262),(shadow,1280,494),(streak,1792,238)):
        out = np.float32([[0,0],[w-1,0],[w-1,165],[0,165]])
        m = cv.getPerspectiveTransform(np.float32(points*2),out)
        piece = cv.warpPerspective(a,m,(w,166),flags=cv.INTER_AREA)
        add(piece,x,840)
    return sheet


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--source',required=True,type=Path)
    parser.add_argument('--out',type=Path,default=output)
    args=parser.parse_args()
    atlas=assemble(args.source)
    if not cv.imwrite(str(args.out/'cove.webp'),atlas,[cv.IMWRITE_WEBP_QUALITY,94]):
        raise IOError(args.out)
