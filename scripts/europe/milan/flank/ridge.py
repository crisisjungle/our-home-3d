"""West arm above the clerestory. Refit the apparent upper courses.

python ridge.py [--source path/to/north_photos]

The fit uses the original projection with distortion and fixed extrinsics
from survey.py, not a fit to the silhouettes of the sculptures. Optional
check: compare the outline of the detailed mesh with the six gables in the
fourth bay. The apparent heights describe the skyline in the two photographs.
They are not the heights of individual joints in the three-dimensional stone.
"""
import argparse
import json
import subprocess
from pathlib import Path

from survey import cameras, cv, here, least_squares, np, original, pose, project

# key, bay counting from west, zoom on working image, course, left index,
# coloured frame picks at that zoom. Missing points are left at zero.
# 0 flower, 1 pinnacle, 2 clear apex, 3 sill. Integral indices are posts.
picks = [
    ('ZN49', 4, 9, 0, -2.5, [(4905, 1647), (5046, 1644), (5189, 1641), (5332, 1638), (5471, 1637), (5613, 1636)]),
    ('ZN49', 4, 9, 1, -2, [(4976, 1644), (5118, 1643), (5260, 1639), (5400, 1637), (5538, 1638)]),
    ('ZN49', 4, 9, 2, -2.5, [(4903, 1835), (5046, 1833), (5190, 1834), (5332, 1832), (5475, 1833), (5618, 1831)]),
    ('ZN49', 4, 9, 3, -2.5, [(4901, 1997), (5045, 1995), (5189, 1995), (5334, 1994), (5479, 1994), (5624, 1993)]),
    ('ZN48', 4, 8, 0, -2.5, [(5153, 1099), (5224, 1054), (5300, 1007), (5376, 964), (5452, 915), (5530, 870)]),
    ('ZN48', 4, 8, 1, -2, [(5187, 1077), (5262, 1035), (5336, 988), (5412, 940), (5490, 900)]),
    ('ZN48', 4, 8, 2, -2.5, [(5155, 1253), (5231, 1210), (5309, 1169), (5388, 1121), (5462, 1077), (5542, 1028)]),
    ('ZN48', 4, 8, 3, -.5, [(5315, 1290), (5391, 1246), (5470, 1201), (5548, 1155)]),
    ('ZN48', 3, 7, 0, -.5, [(5210, 536), (5292, 488), (5375, 440), (5457, 391)]),
    ('ZN48', 3, 7, 1, 0, [(5252, 514), (5331, 469), (5416, 422)]),
    ('ZN48', 3, 7, 2, .5, [(5308, 635), (5388, 588), (5473, 538)]),
    ('ZN49', 3, 5, 0, .5, [(3595, 905), (3672, 905), (3752, 907)]),
    ('ZN49', 3, 5, 1, 0, [(3555, 904), (3631, 905), (3711, 906)]),
    ('ZN49', 3, 5, 2, 1.5, [(3681, 1011), (3761, 1013)]),
    ('ZN49', 3, 5, 3, 1.5, [(3683, 1102), (3765, 1102)]),
    ('ZN49', 2, 5, 0, -2.5, [(3987, 911), (0, 0), (4147, 912), (4225, 912), (4305, 912), (4384, 917)]),
    ('ZN49', 2, 5, 1, 0, [(4185, 910), (4264, 910), (4344, 912)]),
    ('ZN49', 2, 5, 2, -.5, [(4165, 1019), (4243, 1021), (4325, 1023)]),
]
root = here.parents[3]
# For the old eight-part parapet compare the central six, anchoring on
# the same central post. Neither deleted outer panel is penalized.
previous = [.962, -9.634, 45.98 + .87*(4.601+.43*2.019),
            45.98 + .87*(4.901+.227*2.019), 45.98+.87*3.254, 45.98+.87*1.17]


def residual(key, p, hold=False):
    pitch, z, *heights = p
    xyz, pixels = [], []
    for ref, bay, zoom, kind, first, pairs in picks:
        if ref != key or hold != (ref == 'ZN49' and bay < 4):
            continue
        for i, (u, v) in enumerate(pairs):
            if u:
                xyz.append([6.4+(bay-1)*9.6-(first+i)*pitch, heights[kind], z])
                pixels.append([u/zoom, v/zoom])
    return project(pose(key), xyz) - pixels


def fit():
    def objective(p):
        return np.concatenate([residual(k, p) for k in ('ZN49', 'ZN48')]).ravel()
    return least_squares(objective, [1.2, -9.63, 49.6, 49.6, 47.5, 45.72],
                         loss='soft_l1', f_scale=1.43).x


def settings():
    script = """
    import {naveRail} from './web/europe/milan/nave-frame.js'
    const {count,pitch,z,palm,post,aperture,rail}=naveRail
    console.log(JSON.stringify([count,pitch,-z,palm,post,aperture,rail]))
    """
    count, *p = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', script], cwd=root))
    assert count == 6
    np.testing.assert_allclose(p, fit(), atol=.000006)
    return p


def actual_mesh(legacy):
    # The choir retains the eight-part assembly, the same geometry that
    # occupied the west arm in v72. Use the current Stone code for both.
    script = """
    import {Stone} from './web/europe/milan/stone.js'
    import {naveScreen,falconatura} from './web/europe/milan/falconatura.js'
    const b=new Stone(2)
    const build=process.argv[1]==='old'?v=>falconatura(v,45.98,.014):naveScreen
    b.at(35.2,0,-9.62,Math.PI,build)
    for(const a of [new Uint32Array([b.p.length]),new Float64Array(b.p),new Uint32Array(b.i)]){
      process.stdout.write(Buffer.from(a.buffer))
    }
    """
    raw = subprocess.check_output(['node', '--input-type=module', '-e', script,
                                   'old' if legacy else 'new'], cwd=root)
    n = int(np.frombuffer(raw, np.uint32, 1)[0])
    return (np.frombuffer(raw, np.float64, n, 4).reshape(-1, 3),
            np.frombuffer(raw, np.uint32, offset=4+n*8).reshape(-1, 3))


def silhouettes(folder, params):
    pitch, z, head = params[:3]
    key = 'ZN49'
    original_photo = original(folder, key)
    lens = pose(key)
    ratio = np.array(original_photo.shape[1::-1])/cameras[key]['work']
    # All six full gables, 90 samples/m. The rectangle ends above the
    # projecting sill. Use the same windows on the photo and both models.
    centres = 35.2+(2.5-np.arange(6))*pitch
    height, width, density = 360, 162, 90
    row, col = np.indices((height, width))
    patches = []
    for centre in centres:
        grid = np.stack([centre+.9-col/density, head+.35-row/density,
                         np.full_like(row, z, dtype=float)], -1)
        xy = (project(lens, grid)+.5)*ratio-.5
        patches.append(cv.remap(original_photo, xy.astype(np.float32), None, cv.INTER_CUBIC))
    # The sky in this part of the original is clipped. This threshold
    # is specific to this exposure, not a generic marble classifier.
    target = np.median(patches, axis=0).astype(np.uint8).min(-1) < 241

    def overlap(legacy):
        points, triangles = actual_mesh(legacy)
        eye = lens[:3]
        plane = eye + (points-eye)*(z-eye[2])/(points[:, 2:]-eye[2])
        scale = 3
        xy = ([centres[0]+.9, head+.35]-plane[:, :2])*(scale*density)
        xy = np.int32(np.around(xy))
        offsets = np.round((centres[0]-centres)*scale*density).astype(int)
        mask = np.zeros((scale*height, offsets[-1]+scale*width), np.uint8)
        for tri in xy[triangles]:
            cv.fillConvexPoly(mask, tri, 255)
        results = [cv.resize(mask[:, u:u+width*scale], (width, height),
                            interpolation=cv.INTER_AREA) for u in offsets]
        model = np.median(results, axis=0).astype(np.uint8) >= 124
        return (model & target).sum()/(model | target).sum()
    before, after = overlap(True), overlap(False)
    print('ZN49 median silhouette IoU, fixed datum, no translation', round(before, 4), round(after, 4))
    assert after > .74 and after > before+.22


def check(p):
    for key, hold, count, ceiling in [('ZN49', False, 23, 1.16), ('ZN48', False, 31, 1.37),
                                      ('ZN49', True, 21, 2.69)]:
        def rms(q):
            delta = residual(key, q, hold)
            assert len(delta) == count
            return np.linalg.norm(delta)/np.sqrt(count)
        a, b = rms(previous), rms(p)
        print(key, 'held' if hold else 'fit', count, 'RMS px', round(a, 3), round(b, 3))
        assert b < ceiling and b < .2*a


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path)
    args = parser.parse_args()
    fitted = settings()
    check(fitted)
    if args.source:
        silhouettes(args.source, fitted)
