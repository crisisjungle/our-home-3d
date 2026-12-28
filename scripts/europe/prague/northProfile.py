"""Check the south face of the Old Town St Nicholas against IPR's I3S survey.

Run in the external Prague scratch directory containing nodes.json and
cache.sqlite. Horizontal distances are positive out of the wall. The LOD2
solids approximate the roof cornice. Do not use those corners at eye level.
"""
import json
from pathlib import Path
import numpy as np
from sources import MeshData, visible
from photos import decompress


def measure():
    area = (580, -151, 623, -134)
    tiles = [q for q in json.loads(Path('nodes.json').read_text())['detail'] if visible(q, area)]
    cache = MeshData()
    try:
        p = np.vstack([m for _, m, *_ in decompress(cache.download, tiles)])
    finally:
        cache.close()
    p[:, [0, 2]] = (p[:, [0, 2]] - [601, -142.82]) @ np.array([[.98335, .18172], [-.18172, .98335]])
    for key, x0, x1 in [('west', -17.42, -10.35), ('east', 9.75, 17.56)]:
        mask = (p[:, 0] > x0) & (p[:, 0] < x1) & (p[:, 2] > -1.71) & (p[:, 2] < .45)
        for y0, y1 in [(6.45, 8.2), (8.2, 12), (13, 20), (20, 23), (23, 25), (25, 26)]:
            d = p[mask & (p[:, 1] > y0) & (p[:, 1] < y1), 2]
            print(key, y0, y1, 'observations', len(d), 'median', round(np.median(d), 3))
            if key == 'east' and y0 == 13:
                assert len(d) > 35 and -1.24 < np.median(d) < -1.01


if __name__ == '__main__':
    measure()
