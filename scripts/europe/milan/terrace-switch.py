"""Measure one-millimetre crossings of the gallery detail threshold.

Read the 960 x 752 frames from review.cjs at terrace-switch.mjs poses.
The projected polygons are fixed in metres. They also include stonework
and shadows in front of or behind the openings; this is a continuity
measurement, not a comparison to photographs or a geometric distance.
"""
import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np


def project(pose):
    _, eye, aim, fov, _, up, shift = pose
    def unit(x):
        return x/np.linalg.norm(x)
    front = unit(np.subtract(aim,eye))
    right = unit(np.cross(front,up))
    R = np.array([right,np.cross(front,right),front])
    f = 376/np.tan(np.deg2rad(fov*.5))
    centre = [960,752]*(.5-np.array(shift))

    def image(xyz):
        p = (np.array(xyz)-eye)@R.T
        return centre+f*p[...,:2]/p[...,2:]
    return image


def mask(pose, axis):
    points = []
    for u in (3.71119,7.16,7.69,8.1,11.574):
        lower = 3.06508+.65725*(u-3.71119)-.014
        upper = 7.05856+.77033*(u-3.71119)+.625
        for h in [lower,upper]:
            for d in [-.347,.347]:
                points.append([axis+d,25.36+h,31.18-u])
    xy = project(pose)(points)
    roi = np.zeros((752,960),'u1')
    cv.fillConvexPoly(roi,cv.convexHull(np.int32(np.round(xy))),255)
    return roi>0


def check(views,folder):
    rows = []
    for key,centre in [('flight',35.2),('west',25.6),('east',44.8)]:
        for direction,axis in [('R',centre-4.8),('L',centre+4.8)]:
            name = key+direction
            first,second = [views[name+str(i)] for i in range(2)]
            assert abs(np.linalg.norm(np.subtract(first[1],second[1]))-.001)<1e-8
            zone = mask(first,axis)
            images = []
            for view in [first,second]:
                path = folder/(view[0]+'.jpg')
                image = cv.imread(str(path))
                if image is None or image.shape!=(752,960,3):
                    raise ValueError(f'Expected 960 x 752 render at {path}')
                images.append(image[zone].astype(float))
            diff = np.abs(images[0]-images[1]).mean(axis=1)
            row = [diff.mean(), np.percentile(diff,90), (diff>20).mean()*100]
            rows.append(row)
            print(name, round(axis,1), len(diff), np.round(row,2))
    print(folder.name,'mean of 6 windows',np.round(np.mean(rows,axis=0),2))


if __name__=='__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('views',type=Path,help='Output of terrace-switch.mjs')
    p.add_argument('folders',nargs='+',type=Path)
    args = p.parse_args()
    views = {v[0]:v for v in json.loads(args.views.read_text())}
    print('View, bay X, pixels, mean absolute channel difference, p90, % above 20')
    for folder in args.folders:
        check(views,folder)
