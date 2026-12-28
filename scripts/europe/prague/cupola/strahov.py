"""Offline V88 silhouette and depth check from the two actual geometry files.

Only the distant layer is measured, not the foreground church or nearer
rooflines. The offsets are parallel to the image plane and in metres.
Run from the external cupola work directory to keep the rasterizer there.
"""
import argparse, json, zlib
from pathlib import Path
from struct import unpack_from
import numpy as np
from sightlines import lens, coords
from survey import surface


def sector(path, names=None):
    data = zlib.decompress(path.read_bytes())
    size = unpack_from('<I', data)[0]
    header = json.loads(data[4:4+size])
    start = (size + 7) & ~3
    for key in names or header['offsets']:
        rec = header['meshes'][key]
        pos = np.frombuffer(data, '<i2', 3 * rec['count'], start + rec['pos']).reshape(3, -1)
        points = pos.cumsum(1).astype('<i2').T / [rec['scale'], 100, rec['scale']]
        points += header.get('offsets', {}).get(key, [0, 0, 0])
        indices = np.frombuffer(data, '<i4', rec['length'], start + rec['ind']).cumsum()
        assert np.all(np.isfinite(points)) and indices.min() >= 0 and indices.max() < len(points)
        yield points[indices.reshape(-1, 3)]


def depth(triangles, shift=0., limit=None):
    eye, axes, f = lens(88)
    projected = []
    for tri in triangles:
        camera = (tri - eye) @ axes
        camera[:, :, 0] -= shift
        visible = (camera[:, :, 2].min(axis=1) > 900)
        visible &= ((np.abs(tri[:, :, 0]) >= 1279.97) | (np.abs(tri[:, :, 2]) >= 799.97)).any(axis=1)
        x, y, z = camera[visible].transpose(2, 0, 1)
        projected.append(np.stack([f*x/z, 1/z, f*y/z], axis=2))
    # Native pixel centres in the upper 320 rows, including the small
    # principal point offsets in the original station registration.
    row = coords[88]
    w, h = row['frame']
    x0 = .5 + w * .5 * (row['hShift'] - 1)
    y0 = .5 + h * .5 * (row['shift'] - 1)
    inv = surface(projected, (x0, y0, x0 + w - 1, y0 + 319), 1)
    hit = inv > 0
    if limit:
        hit &= inv >= 1. / limit
    assert hit.any(axis=0).all()
    top = np.argmax(hit, axis=0)
    distance = 1 / inv[top, np.arange(inv.shape[1])]
    print(f'{shift:+5.1f} m, top row min/p50/max', np.percentile(top, [0,50,100]),
          'depth range m', np.round([distance.min(), distance.max()], 1),
          'pixels', hit.sum())
    return top


def inspect(folder, survey):
    original = list(sector(folder.parent / 'data/city.bin', ['distant']))
    print('Original distant layer, excluding local roofs')
    old = depth(original, limit=4930.)
    current = list(sector(folder / 'strahov.bin'))
    print('Municipal survey, triangles', sum(map(len,current)))
    new = depth(current)
    print('Median rise in distant silhouette (px)', np.median(old - new))
    views = {0.:new}
    for dx in (-6., -3.5, 3.5, 6.):
        views[dx] = depth(current, shift=dx)
    if not survey:
        return
    # Compare projections with the data before quantisation and visibility
    # pruning. The depth test uses the full-precision winding and position.
    from sightlines import MeshData, frustum
    plan = json.loads(Path('quad/horizon88.json').read_text())
    cache = MeshData()
    try:
        source = [tri for _, tri, _, _ in frustum(88, cache, plan)]
    finally:
        cache.close()
    print('Unpacked municipal triangles', sum(map(len,source)))
    for dx, packed in views.items():
        delta = packed - depth(source, shift=dx)
        print('Deviation from municipal skyline, RMS and max (px)',
              np.round([np.sqrt(np.mean(delta**2)), np.abs(delta).max()], 3))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder', type=Path, help='web/europe/prague/cupola, absolute path')
    p.add_argument('--survey', action='store_true', help='compare the original mesh in cache.sqlite')
    args = p.parse_args()
    inspect(args.folder, args.survey)
