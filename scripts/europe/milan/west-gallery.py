"""Check the two western gallery light banks without fetching video or photos.

Use existing west-interior.cjs --piers renders. Optional --frames reads local
player captures only. Retain watermarks and do not ship those images.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares, linear_sum_assignment

HERE = Path(__file__).resolve().parent
BANKS = json.loads((HERE.parents[2]/'web/europe/inside/west-lamps.json').read_text())
PLATES = json.loads((HERE.parent/'plates.json').read_text())
# Storyblocks SBV-349049523, public player. Measured medians of the same
# pier, masonry and vault patches in 640 x 360. Only 1.08 s sets positions.
FILM = {'1.08': (59,81,60), '2.5': (59,81,59), '4.5': (59,81,60),
        '7': (60,81,60), '10': (59,80,61), '14': (59,80,61), '18': (60,80,60)}
# Optical centre of each bright spot, in the native frame, +Z side first.
# mn53 is withheld from the bank fit. These cameras predate the lamp survey.
SIZES = {'upper': (640,360), 'mn77': (1920,1459), 'mn53': (500,667)}
POINTS = {
    3: {'upper': [(212.8,154.2),(214.5,161.5),(216.1,166.9),(442.5,152),(440.6,160.2),(439.5,165.5)],
        'mn77': [(674.5,299.7),(679.2,313),(682,323.1),(1214.9,296.2),(1210.5,309.8),(1207.7,320)]},
    4: {'upper': [(188,45.5),(191,57),(192.5,65.5),(195.2,77.4),(465.2,40.6),(462.5,53.5),(460.5,62.5),(458.5,71.5)],
        'mn77': [(615.9,104.7),(622.8,125.2),(626.9,138.9),(633.1,162.3),(1266.7,100.5),(1260.2,122.4),(1256.2,136.6),(1251.3,153.7)],
        'mn53': [(146.1,169.3),(149,175.3),(150.7,179.8),(153,186.3),(341.7,161.2),(339.9,168.3),(338.9,172.9),(338.2,178.2)]}
}
# Isolated lights beside each bank, reviewed separately. The westernmost
# pair only covers about four pixels in the video so its depth is uncertain.
SINGLES = {
    3: {'upper': [(227.5,194.5),(426.8,194.0)], 'mn77': [(707.5,370.9),(1179.6,366.4)]},
    4: {'upper': [(208.5,101.5),(444.2,99.8)], 'mn77': [(664.3,202.2),(1219.1,200.3)]}
}
# Fixed regions in the --piers output dimensions. All values are display
# grey levels, not illuminance. The glazed portion is not part of the wall.
BOXES = {
    'mn53': ('mn53', [(109,296,113,371),(371,296,382,358)], [(191,261,218,282),(282,266,306,284)]),
    'mn77': ('mn77L', [(288,284,320,402),(846,282,887,405)], [(453,286,481,320),(664,273,689,317)]),
    'glass': ('sg23L', [], [(154,455,246,550),(572,455,663,550)])
}


def grey(path, size=None):
    rgb = cv.imread(str(path))
    assert rgb is not None, path
    if size:
        rgb = cv.resize(rgb, size, interpolation=cv.INTER_AREA)
    return cv.cvtColor(rgb, cv.COLOR_BGR2GRAY)


def upper(img):
    def region(vertices, both=False):
        mask = np.zeros_like(img)
        cv.fillPoly(mask, [np.int32(vertices)], 1)
        if both:
            mask |= mask[:, ::-1]
        return np.median(img[mask > 0])
    return np.array([region([(59,156),(82,164),(44,242),(18,237)],True),
                     region([(245,212),(280,212),(280,231),(245,231)],True),
                     region([(302,27),(344,27),(354,45),(293,45)])])


def project(cam, points):
    w,h = SIZES[cam['key']]
    forward = np.subtract(cam['target'], cam['eye'])
    forward /= np.linalg.norm(forward)
    side = np.cross(forward,cam['up'])
    side /= np.linalg.norm(side)
    basis = np.stack((side,np.cross(forward,side)))
    p = np.subtract(points,cam['eye'])
    f = h*.5/np.tan(np.radians(cam['fov'])*.5)
    return (p @ basis.T) * f / (p @ forward)[:,None] + [w*.5,h*.5]


def error(projection, measured):
    # Allow the best correspondence within each side, including omitting
    # one obsolete light when matching the old pair-of-pairs to three.
    distance = []
    for proj,obs in zip(np.split(projection,2),np.split(np.asarray(measured),2)):
        cost = np.linalg.norm(proj[:,None]-obs,axis=2)
        distance.extend(cost[linear_sum_assignment(cost)])
    return np.round([np.mean(distance), max(distance)], 2)


def gallery(cams, img):
    count,_,stats,centres = cv.connectedComponentsWithStats(np.uint8(img > 182))
    candidates = centres[1:count][(stats[1:,-1] >= 3) & (stats[1:,-1] <= 24)]
    for mid,bank in zip([6.4,16.0],BANKS):
        n = bank['count']
        def row(p):
            x,y,z,pitch = p
            steps = (n-1)*.5 - np.arange(n)
            return [(x+pitch*d,y,s*z) for s in (1,-1) for d in steps]
        def objective(p):
            return np.concatenate([((project(cams[k],row(p))-POINTS[n][k])*640/SIZES[k][0]).ravel()
                                   for k in ['upper','mn77']])
        result = least_squares(objective,[mid,30.,8.5,.72])
        p = [*bank['centre'],bank['pitch']]
        print('bank',n,'fit x y |z| pitch',result.x.round(3),'stored',p)
        assert np.max(np.abs(result.x-p)) < .01
        old = [(x,29.39,z*s) for s in (1,-1) for x in [mid-2.94,mid+2.94] for z in (8.799,9.129)]
        for k,observed in POINTS[n].items():
            before,after = [error(project(cams[k],pts),observed) for pts in [old,row(p)]]
            print(k,'projected mean, max px',before,'->',after)
            assert np.all(after < before)
        x,y,z = bank['single']
        single = [(x,y,z),(x,y,-z)]
        for k,observed in SINGLES[n].items():
            print(k,'single mean, max px',error(project(cams[k],single),observed))
        # Check that a bright lens, not merely its 3-D coordinate, is visible.
        projected = project(cams['upper'],row(p)+single)-.5
        cost = np.linalg.norm(projected[:,None]-candidates,axis=2)
        dist = cost[linear_sum_assignment(cost)]
        assert len(dist) == len(projected) and max(dist)<2, dist
        print('rendered spots, max centre delta',len(dist),round(float(max(dist)),2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photos',type=Path)
    parser.add_argument('renders',nargs='+',type=Path,help='--piers folders, newest last')
    parser.add_argument('--frames',type=Path,help='optional local 349049523-{seconds}.jpg captures')
    args = parser.parse_args()
    if args.frames:
        for t,expected in FILM.items():
            sample = upper(grey(args.frames/f'349049523-{t}.jpg',SIZES['upper']))
            print('film', t, sample)
            assert np.max(np.abs(sample-expected)) <= 1
    for folder in args.renders:
        shots = json.loads((folder/'cameras.json').read_text())
        cams = {s['key']:s for s in shots if not s['night']}
        assert len(shots) == 24 and len(cams) == 12
        for suffix in ['', '-night']:
            image = grey(folder/('upper'+suffix+'.jpg'),SIZES['upper'])
            levels = upper(image)
            print(folder.name,'upper'+suffix,'pier, wall, web',levels,'ratios',(levels[[0,2]]/levels[1]).round(3))
        for k,(key,shafts,wall) in BOXES.items():
            photo = args.photos/(key+'.jpg')
            assert hashlib.sha256(photo.read_bytes()).hexdigest() == PLATES[key]['sha256']
            for label,path in [('photo',photo),(folder.name,folder/(k+'.jpg'))]:
                img = grey(path,tuple(cams[k]['frame']))
                values = [np.median(np.concatenate([img[y:b,x:a].ravel() for x,y,a,b in boxes]))
                          for boxes in [shafts,wall] if boxes]
                print(label,k,'medians',np.round(values,1),'pier/wall',round(values[0]/values[-1],3) if shafts else '-')
    gallery(cams,grey(folder/'upper.jpg',SIZES['upper']))


if __name__ == '__main__':
    main()
