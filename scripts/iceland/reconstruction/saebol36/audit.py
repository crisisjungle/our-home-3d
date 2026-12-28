"""Withhold spatial blocks of contour vertices during the final correction.

The same source influenced manual grading. This is a sensitivity check,
not a set of independent survey stations or an accuracy certificate.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

from yard import E, N, C, S, LINES, Ground, stack, grade, shore, terraces, offsets, constrain


def summarize(group):
    a = np.abs(group)
    return dict(n=len(a), median=round(float(np.median(a)), 4),
                p95=round(float(np.percentile(a, 95)), 4), maximum=round(float(a.max()), 4))


def evaluate(work,block=12.):
    parent = Ground()
    base = parent._at(parent.layers[1], E, N)
    height, _ = stack(work)
    surface = shore(terraces(grade(height)))
    game = Ground(True)
    points = np.array([(u,v,float(k)) for k, line in LINES.items() for u,v in line])
    u,v,y = points.T
    e,n = 2146+C*u-S*v,-78+S*u+C*v
    q = np.column_stack((e,n))
    central = (e>1974)&(e<2246)&(n<86)&(n>-246)
    # Withhold all vertices in each group of blocks at once and
    # remove nearby observations to avoid scoring adjacent control points.
    fold = (np.floor((e-1960)/block)+2*np.floor((100-n)/block))%5
    tested = np.zeros_like(y, int)
    held = np.full_like(y, np.nan)
    for k in range(5):
        test = central&(fold==k)
        distance,_ = cKDTree(q[test]).query(q)
        train = central&(fold!=k)&(distance>4.)
        used = {key:points[train&(y==float(key)),:2] for key in LINES}
        assert not (train&test).any()
        delta,bounded = offsets(constrain(surface.copy(), used), base)
        assert not bounded
        tile = (2,1960,100,2260,-260,base+.035*delta)
        held[test] = game._at(tile,e[test],n[test])
        tested[test] += 1
    assert (tested[central]==1).all() and np.isfinite(held[central]).all()
    before = parent._at(parent.layers[1], e, n)
    final = game.height(e,n)
    results = {}
    for name, field in [('parent',before), ('withheld',held), ('all_inputs',final)]:
        results[name] = {}
        for tag in ['5','10','all']:
            mask = central if tag=='all' else central&(y==float(tag))
            results[name][tag] = summarize((y-field)[mask])
    (work/f'blocks-{block:g}.json').write_text(json.dumps(results,indent=2)+'\n')
    print(json.dumps(results))


if __name__=='__main__':
    for block in (12.,18.):
        evaluate(Path(sys.argv[1]),block)
