"""Compare four additional photographs to the base eight-web UV survey.

The camera origins are model-space estimates. Southwest and north arch
silhouettes were used to select two open floor positions. The other eyes
are 1.63 m above the two gallery pavements. Record actual focal length in
pixels only during the solve. The viewer needs vertical FOV and camera up.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

from ceiling_checks import DATA, features, observations, surface

HERE = Path(__file__).resolve().parent
OUTPUT = HERE/'fiore_stations.json'
# Local metres, then approximate Rodrigues vector and focal length (px).
# The last photograph is retained as an independent upper-gallery check.
PROBES = {
    'c3_4_38': ([88.49, 1.63, 15.31], [1.892, .735, 1.317, 1590]),
    'c3_4_6':  ([128.373, 42.48, -1.57], [1.519, -.961, -1.529, 1676]),
    'c3_4_10': ([115.05, 1.63, -31.38], [.379, -1.633, -2.527, 3570]),
    'c3_4_39': ([120.889, 55.48, 15.888], [1.972, -.465, -.776, 774]),
}


def source(root, key):
    item = next(i for name in ('fiore_sources', 'photographs')
                for i in json.loads((HERE/(name+'.json')).read_text()) if i['id'] == key+'-raw')
    file = root/'photos'/(item['id']+'.jpg')
    if not file.is_file():
        raise FileNotFoundError(f'{file} — {item["url"]}')
    if hashlib.sha256(file.read_bytes()).hexdigest() != item['sha256']:
        raise ValueError(f'Reference changed at {item["url"]}')
    return file


def station(key, size, data):
    eye, seed = PROBES[key]
    width, height = size
    delta, pixel = data[:, :3] - eye, data[:, 3:5]
    train = data[:, 5] == 0

    def residual(q):
        coords = delta @ cv2.Rodrigues(q[:3])[0].T
        return coords[:, :2]*q[3]/coords[:, 2:] + np.array(size)*.5 - pixel

    def error(q):
        return np.linalg.norm(residual(q), axis=1)

    # Exclude the spatially reserved cells throughout, including the first
    # rejection pass. No fitting to the final colour of the detail map.
    q = np.array(seed)
    for threshold in (130, 40, 20, 12, 12, 12):
        mask = train & (error(q) < threshold)
        if mask.sum() < 30:
            raise ValueError(f'Not enough training matches on {key}')
        q = least_squares(lambda p: residual(p)[mask].ravel(), q, loss='soft_l1', f_scale=2).x
    err = error(q)
    r = cv2.Rodrigues(q[:3])[0]
    cam = np.r_[eye, eye+40*r[2], np.degrees(2*np.arctan2(height*.5, q[3])), 0, -r[1]]
    chosen = train & (err < width/80)
    held = ~train
    row = dict(key=key, id='fiore', source=key+'-raw', inside=True, walkable=eye[1] == 1.63,
               size=list(size), camera=cam.round(8).tolist(), marks=int(chosen.sum()),
               rmsPx=round(float(np.mean(err[chosen]**2)**.5), 3),
               holdout=int(held.sum()), matched=int((held & (err < width/80)).sum()),
               medianPx=round(float(np.median(err[held])), 3))
    print(key, row['marks'], 'fit RMS', row['rmsPx'], 'holdout', row['matched'],
          '/', row['holdout'], 'median', row['medianPx'])
    return row


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path('/tmp/ai-runs/home/europe/domes'))
    parser.add_argument('--write', action='store_true', help='replace the three display positions')
    args = parser.parse_args()
    cv2.setNumThreads(2)
    base, bounds = DATA['fiore'][:2]
    src = features(source(args.cache, base), 1920)
    chart = args.cache/'renders/chart-fiore.f32'
    result = []
    for key in PROBES:
        other = features(source(args.cache, key), 1536)
        size, matches = observations(src, other, .801)
        row = station(key, size, surface(chart, bounds, matches))
        if key != 'c3_4_39':
            result.append(row)
    if args.write:
        OUTPUT.write_text(json.dumps(result, indent=2)+'\n')
    else:
        for actual, saved in zip(result, json.loads(OUTPUT.read_text()), strict=True):
            np.testing.assert_allclose(actual.pop('camera'), saved.pop('camera'), atol=1e-5, rtol=0)
            assert actual == saved, (actual, saved)


if __name__ == '__main__':
    main()
