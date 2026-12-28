"""Milan west doors. Check the two calibrated views and first-bay joint.

Use --views for the input of sanctuary/review.cjs. --compare accepts
successive output directories. No downloads, edits to cameras or image
registration against the renders.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from survey import CAM, KAM, camera, profile, projection, survey, web

patch = json.loads(Path(__file__).with_name('scallop.json').read_text())
origin_x, origin_z = survey['origin']
leo = survey['markers'][1][0]
photos = web.parents[1] / 'photographs/milan'
# The production plates have a common display size. survey.py uses
# different widths for the two underlying camera solutions.
frames = {
    'kam': ('dialKamaras', 'dialKamaras', KAM, 1280, 1707),
    'ala': ('Alaexis', 'meridian', CAM, 818, 818*4/3),
}


def projection_check():
    for key, (_, source, cam, width, height) in frames.items():
        matrix = projection(cam)
        matrix[:2] *= (np.array(patch['size']) / [width, height])[:, None]
        assert np.max(abs(matrix / matrix[2, 2] - patch[key])) < 1.e-8
        path = photos / (source + '.webp')
        if key == 'kam':
            assert sha256(path.read_bytes()).hexdigest() == patch['sha256']
        assert cv.imread(str(path)).shape[:2] == tuple(patch['size'][::-1])


def view(eye, target, fov, w=900, h=554):
    return dict(eye=eye, target=target, fov=fov, w=w, h=h)


def lenses():
    result = {}
    for name, _, cam, w, h in frames.values():
        p = camera(cam, w, h)
        result[name] = {**p.pop('camera'), **p, 'w': 900, 'h': 1200}
    for tag, z in [('north', -13.819), ('south', 13.659)]:
        for suffix, x, dx, y, fov in [
            ('', 3.15, 100, 15.68, 65), ('Ground', 2.79, 4.275, -.01, 67),
            ('Close', 4.034, 1.226, 0, 62), ('Steps', 5.345, 1.602, 0, 64),
            ('Beyond', 9.33, -2.45, 0, 68),
        ]:
            result[tag+suffix] = view([x, 1.63, z], [x+dx, y, z], fov)
        for suffix, value in [('Dusk', .54), ('Night', 1.)]:
            result[tag+suffix] = {**result[tag+'Ground'], 'night': value}
    result.update({
        'scallop': view([7.875,1.58,14.461],[7.876,0,14.461],47,892,692),
        'shellNorth': view([7.811,1.48,13.590],[7.765,0.,14.489],40,892,692),
        'shellWest': view([6.556,1.634,14.21],[7.814,0,14.592],46,880,692),
        'shellSouth': view([8.754,1.27,15.658],[7.813,0,14.307],54,880,692),
        'lowNorth': view([4.788,.087,-13.938],[5.4,0,-13.77],30,800,392),
        'lowSouth': view([4.788,.087,13.60],[5.4,0,13.676],30,800,392),
        'edge': view([6.31,.257,13.737],[7.836,0.,14.431],29,848,429),
        'upper': view([2.79,1.63,13.659],[110,31,13.659],35,840,480),
        'altar': view([58.733,1.502,0],[158.733,7.103,0],14.29,752,536),
        'track': view([6.675,1.432,12.346],[7.126,-.006,10.258],57.35,820,563)
    })
    for name, z in [('Libra',2.17554), ('Scorpio',-10.15446), ('Sagittarius',-26.07446)]:
        result[name] = view([7.062,1.145,z+.0001],[7.064,0,z],40,726,576)
    for suffix, value in [('Dusk', .54), ('Night', 1)]:
        result['shell'+suffix] = {**result['shellSouth'], 'night': value}
    return result


def project(cam, xyz):
    eye = np.array(cam['eye'])
    ray = np.array(cam['target']) - eye
    ray /= np.linalg.norm(ray)
    side = np.cross(ray,[0,1,0])
    side /= np.linalg.norm(side)
    roll = cam.get('roll',0)
    right = side*np.cos(roll) + np.cross(side,ray)*np.sin(roll)
    w, h = cam['w'], cam['h']
    r = np.array(xyz) - eye
    origin = [w*.5*(1-cam.get('hShift',0)), h*.5*(1-cam.get('shift',0))]
    xy = (r @ np.stack([right,np.cross(ray,right)]).T) / np.expand_dims(r @ ray,-1)
    return origin + xy*h*.5 / np.tan(np.radians(cam['fov'])*.5)


def former_strip(views):
    # The old brass-coloured box was 35 mm wide, 4 mm thick. Measure its
    # visible projection from the band to the centre aisle, excluding a
    # one-pixel rim to avoid counting the background as part of the box.
    box = [[x,y,z] for x in [5.26-.0175,5.26+.0175]
           for y in [.013,.017] for z in [1.4,11.26]]
    coords = project(views['dialKamaras'],box)
    mask = np.zeros((1200,900),np.uint8)
    hull = cv.convexHull(np.rint(coords*64).astype(np.int32))
    cv.fillConvexPoly(mask,hull,1,shift=6)
    return cv.erode(mask,np.ones((3,3),np.uint8)) == 1


def regions(key, views):
    y, x = np.indices((1200,900))
    p = np.linalg.inv(patch[key]) @ np.vstack([x.ravel(),y.ravel(),np.ones(x.size)])
    east, north = (p[:2]/p[2]).reshape(2,1200,900)
    left, right, south, far = json.loads((web/'blocks.json').read_text())['scallop'][1]
    tests = {
        'coverage': (east>left)&(east<right)&(north>south)&(north<far),
        'field': (east>.191)&(east<1.47)&(north>.12)&(north<1.06),
        'scallop': (east>.20)&(east<.908)&(north>.285)&(north<.934),
    }
    if key == 'kam':
        tests['joint'] = (east>.20)&(east<1.46)&(abs(north-.70)<.021)
        tests['old line'] = former_strip(views)
        tests['foreground'] = y>=385
    return tests


def report(views, folders):
    # Sample both sides of the same physical joint on the vertical view.
    dx, height = profile(leo+.70)
    points = [[origin_x+dx+u,height,origin_z-leo-.70] for u in np.linspace(.20,1.45,481)]
    x, y = np.floor(project(views['scallop'],points)).astype(int).T
    for folder in folders:
        for name, lens in views.items():
            im = cv.imread(str(folder/(name+'-model.jpg')))
            if im is None or im.shape[:2] != (lens['h'],lens['w']) or im.std()<1:
                raise ValueError('Missing, blank or resized render '+str(folder/name))
            if name == 'scallop':
                delta = abs(im[y,x-1].astype(float)-im[y,x+1]).mean()
                print(folder.name, 'joint RGB jump', round(delta,2))
    for key, (name, source, *_) in frames.items():
        ref = cv.imread(str(photos/(source+'.webp')))
        tests = regions(key,views)
        for folder in folders:
            im = cv.imread(str(folder/(name+'-model.jpg')))
            diff = cv.absdiff(ref,im)
            for region, mask in tests.items():
                print(folder.name, name, region, int(mask.sum()), 'px, RGB MAE', round(diff[mask].mean(),2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--views',type=Path)
    parser.add_argument('--compare',type=Path,nargs='+')
    args = parser.parse_args()
    projection_check()
    views = lenses()
    if args.views:
        args.views.write_text(json.dumps(views))
    if args.compare:
        report(views,args.compare)
