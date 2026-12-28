"""Compare inlay masks in locally held Due passi photos and QA frames.

Run review.cjs libra sagittarius with its default viewport. The score is
a two-dimensional check on the two source photos, not a held-out survey.
"""
import argparse
from pathlib import Path

import cv2 as cv
import numpy as np

from arrises import data, groups, homography, slabs, transform


# Copy of the west-looking detail poses in review.cjs. Geometry and view
# are fixed before comparing the old and new inlay artwork.
cameras = {
    'libra': ([5.733,1.296,2.177], [7.067,0,2.176], 25),
    'sagittarius': ([5.742,1.296,-26.071], [7.061,0,-26.074], 25)
}


def unit(a):
    return a / np.linalg.norm(a)


def model(key, width, height):
    eye,target,fov = cameras[key]
    D = data['inlayFields'][key][0]
    survey = np.float64(data['stations'])
    d = D-slabs[:,0]
    x = data['origin'][0]+d*np.tan(np.radians(data['bearingArcsec']/3600))
    x -= np.interp(d,survey[:,0],survey[:,1])*.001
    y = np.interp(d,survey[:,0],survey[:,2])*.001
    z = data['origin'][1]-d
    rays = np.stack((x-slabs[:,1],y,z),axis=1)-eye
    axis = unit(np.subtract(target,eye))
    right = unit(np.cross(axis,[0,1,0]))
    down = np.cross(axis,right)
    uv = (rays@np.array([right,down]).T)/(rays@axis)[:,None]
    screen = uv*height*.5/np.tan(np.radians(fov)*.5)+[width/2,height/2]
    return cv.findHomography(slabs,screen,method=0)[0]


def ink(image, camera, points):
    indices = transform(camera,points.reshape(-1,2))
    loc = indices.reshape(*points.shape).astype(np.float32)
    board = cv.remap(image,loc,None,cv.INTER_LINEAR).mean(2)
    dark,white = np.percentile(board,[6,82])
    return board < (dark+white)*.5


def evaluate(source, rendered):
    r,w,h = data['tablet']
    yy,xx = np.mgrid[0:99,0:153]
    scores = []
    for key,group in groups.items():
        image = cv.imread(str(source / group['file']))
        frame = cv.imread(str(rendered / (key+'.jpg')))
        if image is None or frame is None:
            raise FileNotFoundError(group['file']+' and '+key+'.jpg required')
        assert image.shape[1::-1]==group['size']
        assert frame.shape[1::-1]==(960,750)
        registered = homography(group)
        shot = model(key,960,750)
        signs = next(a[1:] for a in data['markers'] if a[1]==key)
        for name,side in zip(signs,(-1,1)):
            # Erode 6 mm to reject the black outer fillet. The common grid
            # supersamples the small source photos, adding no new detail.
            coords = side*np.stack((.006+(xx+.5)*(h-.012)/153,
                                     r+.006+(yy+.5)*(w-.012)/99),axis=-1)
            a,b = ink(image,registered,coords),ink(frame,shot,coords)
            value = np.sum(a&b)/np.sum(a|b)
            print(name,'%.4f'%value)
            scores.append(value)
    print('Mean IoU', '%.4f'%np.mean(scores))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('rendered',type=Path,nargs='+')
    args = parser.parse_args()
    for path in args.rendered:
        print(path)
        evaluate(args.source,path)
