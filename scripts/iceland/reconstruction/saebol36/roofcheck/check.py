r"""Same-source Sæból roof alignment, using the municipal 2025 ortho as a reference.

From the project root with the Iceland geo environment (numpy, pyproj,
opencv-python-headless, rasterio, certifi) and the project's node modules:

  p=scripts/iceland/reconstruction/saebol36/roofcheck/check.py
  w=/tmp/ai-runs/home/$(date +%F)-roofcheck
  python "$p" "$w" --fetch
  EXTRA="$w/angles.json" WIDTH=1920 HEIGHT=1080 node scripts/iceland/survey.cjs \
    "我们的家.html" "$w/shots" still roofNW,roofNE,roofMW,roofME,roofSW,roofSE
  python "$p" "$w" --shots "$w/shots"

Use --tiles CACHE in both Python commands for an existing town*.png cache.
The first command measures CPU geometry without rendering. The last adds visual
comparisons from the matching built page. Optional --before takes v5 survey
frames from the same six poses. No screenshots are used to calculate overlap.
Each *-compare.png shows ortho, optional v5 and current shots, then outlines
on ortho (amber v5, cyan current). In *-mask.png, RGB means photo, v5, current.

windows.json records each fixed [u0,vTop,width_px,height_px] crop, primary
camera, v5 reference triangles [u,v,height] emitted before the shape updates,
and optional tint/seed points in street metres. Pixel centres are
(u0+(column+0.5)/10, vTop-(row+0.5)/10). The 0.10 m sample grid does
not establish survey precision. Color thresholds and seeds were selected on
the same imagery used to model the lots. Nine ambiguous groups (e.g. glazing,
paving or shadow) remain visual checks. This tests alignment, not independent
accuracy, height or the hidden walls of buildings.
"""
import argparse
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

import cv2 as cv
import numpy as np
from pyproj import Transformer

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2]))
from fetch import LOCAL, download

cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)
ORTHO = 'https://storage.googleapis.com/gru_ortho2025/tiles/19/{}/{}.png'
MERCATOR = 20037508.3427892
PROJECT = Transformer.from_crs(LOCAL, 3857, always_xy=True)


def en(u, v):
    # Freeze the street frame used to trace the source and capture v5.
    c, s = np.cos(.34), np.sin(.34)
    return 2146+c*u-s*v, -78+s*u+c*v


def poses():
    out = {}
    for row, v in zip('NMS', (42, -38, -114)):
        for column, u in zip('WE', (-59, 24)):
            pose = [*en(u, v), 93, *en(u, v+.1), 11, 62]
            out['roof'+row+column] = [pose, pose, 2]
    return out


def sample(image, x, y):
    return cv.remap(image, x.astype('f'), y.astype('f'), cv.INTER_LINEAR)


def orthophotos(folder, fetch, hashes):
    folder.mkdir(parents=True, exist_ok=True)

    @lru_cache(None)
    def tile(i, j):
        url = ORTHO.format(228258+i, 136694+j)
        file = folder/('town0.png' if i == j == 0 else f'town{i}_{j}.png')
        source = file.with_suffix('.png.url')
        if fetch and not file.exists():
            download(file, url)
            source.write_text(url+'\n')
        if not file.is_file() or not source.is_file() or source.read_text().strip() != url:
            raise ValueError(f'Expected {file} and matching .url for {url}')
        hashes[url] = sha256(file.read_bytes()).hexdigest()
        img = cv.imread(str(file), cv.IMREAD_UNCHANGED)
        if img is None or img.shape != (256, 256, 4):
            raise ValueError(f'Expected a 256x256 RGBA tile: {file}')
        return img

    def read(u, v):
        x, y = PROJECT.transform(*en(u, v))
        x = ((x+MERCATOR)*2**18/MERCATOR-228258)*256-.5
        y = ((MERCATOR-y)*2**18/MERCATOR-136694)*256-.5
        # Include the neighbour needed by bilinear interpolation at a tile seam.
        i0, i1 = int(x.min()//256), int((x.max()+1)//256)
        j0, j1 = int(y.min()//256), int((y.max()+1)//256)
        mosaic = np.vstack([np.hstack([tile(i, j) for i in range(i0, i1+1)])
                            for j in range(j0, j1+1)])
        return sample(mosaic, x-i0*256, y-j0*256)
    return read


def coverage(vertices, u, v):
    # Z buffer in street coordinates. Seams of intersecting roof planes count once.
    heights = np.full(u.shape, -np.inf)
    for triangle in vertices:
        x, y, z = np.asarray(triangle).T
        i, j = np.where((u >= x.min()) & (u <= x.max()) & (v >= y.min()) & (v <= y.max()))
        weights = np.linalg.solve([x, y, [1, 1, 1]], np.vstack([u[i,j], v[i,j], np.ones(len(i))]))
        h = np.where(weights.min(axis=0) >= -1e-5, z @ weights, -np.inf)
        heights[i,j] = np.maximum(heights[i,j], h)
    roof = np.isfinite(heights)
    if not roof.any() or roof[[0,-1]].any() or roof[:,[0,-1]].any():
        raise ValueError('Empty or clipped roof. Recheck crop and geometry.')
    # Project the margin on an eave plane. Adjacent ground and facade pixels
    # are illustrative only, and excluded from all quantitative comparisons.
    return roof, np.where(roof, heights, np.percentile(heights[roof], 5))


def photo_mask(case, image):
    b, g, r, a = cv.split(image.astype('f'))
    tint = case['tint']
    if tint == 'red':
        color = (r > 82) & (r > 1.31*g) & (r-b > 20)
    elif tint == 'blue':
        color = ((b-r > 31) & (b > 108) & (g > 69)) | ((b > 161) & (r > 147) & (b >= r) & (b-g < 36))
    else:
        color = ((r+g+b)/3 > tint) & (np.minimum(np.minimum(r,g),b) > tint-20) & (g+10 >= r)
    closed = cv.morphologyEx(color.astype('u1'), cv.MORPH_CLOSE, np.ones((4,4), 'u1'))
    clean = cv.morphologyEx(closed, cv.MORPH_OPEN, np.ones((3,3), 'u1'))
    _, groups = cv.connectedComponents(clean)
    x, y, _, _ = case['window']
    ids = [groups[int((y-v)*10), int((u-x)*10)] for u, v in case['seeds']]
    if 0 in ids:
        raise ValueError('Seed outside the source mask at '+case['id'])
    return np.isin(groups, ids) & (a > 247)


def survey(folder):
    meta = json.loads((folder/'survey.json').read_text())
    expected = poses()

    @lru_cache(None)
    def frame(name):
        image = cv.imread(str(folder/(name+'.jpg')))
        view = meta['info'][name]
        pose = view['start']
        if view['sky'] != 2 or image is None or image.shape[:2] != (1080,1920) or not np.allclose(
                pose, expected[name][0], rtol=0, atol=.00001):
            raise ValueError(f'Wrong pose or resolution for {folder}/{name}')
        return pose, image

    def view(case, u, v, h):
        def project(name):
            (a,b,z,c,d,t,fov), image = frame(name)
            e,n = en(u,v)
            delta = np.stack((e-a, n-b, h-z), axis=-1)
            axis = np.array([c-a,d-b,t-z])
            axis /= np.linalg.norm(axis)
            right = np.array([d-b,a-c,0])
            right /= np.linalg.norm(right)
            scale = 540/np.tan(np.deg2rad(.5*fov))/(delta @ axis)
            return sample(image, 959.5+scale*(delta @ right), 539.5-scale*(delta @ np.cross(right,axis)))

        out = project(case['camera'])
        # Each of the two longest groups crosses a frame edge. Join between buildings.
        if case['id'] == '46':
            out[v > -72.54] = project('roofMW')[v > -72.54]
        elif case['id'] == 'east':
            out[v < -74.62] = project('roofSE')[v < -74.62]
        return out
    return view


def save(file, image):
    if not cv.imwrite(str(file), image):
        raise OSError(file)


def run(work, tiles=None, fetch=False, shots=None, before=None):
    work.mkdir(parents=True, exist_ok=True)
    (work/'angles.json').write_text(json.dumps(poses(), indent=1)+'\n')
    live = json.loads(subprocess.check_output(['node', HERE/'surface.cjs']))
    cases = json.loads((HERE/'windows.json').read_text())
    if set(live) != {c['id'] for c in cases}:
        raise ValueError('Review new or removed buildings')
    hashes, rows = {}, {}
    photo = orthophotos(tiles or work/'tiles', fetch, hashes)
    past = survey(before) if before else None
    now = survey(shots) if shots else None
    for case in cases:
        site = case['id']
        left, top, w, h = case['window']
        u, v = np.meshgrid(left+(np.arange(w)+.5)/10, top-(np.arange(h)+.5)/10)
        image = photo(u,v)
        valid = image[:,:,3] > 247
        old, z0 = coverage(case['v5'], u, v)
        new, z1 = coverage(live[site], u, v)
        result = rows[site] = dict(v5_m2=old.sum()/100, current_m2=new.sum()/100,
                                   valid_fraction=valid[old | new].mean())
        # Encode PNG masks in RGB order: ortho color component, v5, current.
        # An empty red channel means this crop is for visual review only.
        ref = np.zeros_like(old)
        if 'tint' in case and valid[old | new].all():
            ref = photo_mask(case, image)
            def iou(shape):
                return (shape & ref).sum()/(shape | ref).sum()
            result.update(ortho_m2=ref.sum()/100, v5_iou=iou(old), current_iou=iou(new))
        save(work/(site+'-mask.png'), np.dstack([new,old,ref]).astype('u1')*255)
        overlay = image[:,:,:3].copy()
        for mask, color, width in [(old,(10,157,255),3), (new,(235,252,8),1)]:
            paths,_ = cv.findContours(mask.astype('u1'), cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)
            cv.drawContours(overlay, paths, -1, color, width, cv.LINE_AA)
        panels = [image[:,:,:3]]
        if past:
            panels.append(past(case, u, v, z0))
        if now:
            panels.append(now(case, u, v, z1))
        save(work/(site+'-compare.png'), np.hstack([*panels, overlay]))
    selected = [r for r in rows.values() if 'ortho_m2' in r]
    medians = {key: float(np.median([r[key] for r in selected]))
               for key in ('v5_iou','current_iou')} if selected else {}
    report = dict(scored=len(selected), median=medians, sites=rows, source_sha256=hashes)
    (work/'alignment.json').write_text(json.dumps(report, indent=2)+'\n')
    print(f'{len(selected)}/{len(rows)} photo masks, same-source median IoU', medians)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('work', type=Path)
    parser.add_argument('--tiles', type=Path)
    parser.add_argument('--fetch', action='store_true')
    parser.add_argument('--shots', type=Path)
    parser.add_argument('--before', type=Path)
    run(**vars(parser.parse_args()))
