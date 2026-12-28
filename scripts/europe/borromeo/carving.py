"""Make the fine masonry as one connected relief with through holes.

Coordinates come from pattern.py. Each band's width is measured from its
boundary, not from a rectangular texture or overall panel brightness.
Observed VFD outlines, including differences of height between the inner
and outer pair, are independent of the estimated carved return in depth.
"""

import json
import struct

import numpy as np
import shapely as sp

from pattern import APEX, CLEAR, LIGHT, PITCH, RISE, STEP, all_stone
from sources import FRONT, HERE


def pack():
    g = sp.set_precision(all_stone().simplify(0.003), 0.001)
    assert g.is_valid
    # Full outline first, then cut at centre X=0. The saw cut does
    # not produce a fictitious bevel on the principal centre mullion.
    half = sp.box(0, -1, 3, 25)
    outline = g.intersection(half)
    planes = [(0, 0.061, 0.45), (0.013, 0.083, 0.66), (0.031, 0.1, 0.76), (0.049, 0.145, 0.95)]
    vertices = {}
    faces = []

    def vertex(x, y, d, gain):
        key = (round(x * 1000), round(y * 1000), round(d * 1000), round(gain * 1024))
        if key not in vertices:
            vertices[key] = len(vertices)
        return vertices[key]

    def tri(a, b, c):
        if a != b and b != c and a != c:
            faces.append([a, b, c])

    def side(x, y):
        a, b = vertex(*x, 0.009, 0.245), vertex(*y, 0.009, 0.245)
        c, d = vertex(*x, 0.061, 0.45), vertex(*y, 0.061, 0.45)
        tri(a, c, d)
        tri(a, d, b)

    for p in sp.get_parts(outline):
        for r in [p.exterior, *p.interiors]:
            for u, v in zip(r.coords, r.coords[1:]):
                if u[0] > 0.0005 or v[0] > 0.0005:
                    side(u, v)
    nside = len(faces)
    for i, (dist, depth, gain) in enumerate(planes):
        final = i == len(planes) - 1
        if not final:
            nextdist, nextdepth, nextgain = planes[i + 1]
            sub = g.buffer(-nextdist, quad_segs=2, join_style="mitre", mitre_limit=1.6)
            outer = outline
            outline = sp.set_precision(sub.simplify(0.0025).intersection(half), 0.001)
            part = outer.difference(outline)
            bd = sp.boundary(outline)
        else:
            part = outline
        tris = sp.get_parts(sp.constrained_delaunay_triangles(part))
        assert abs(sp.area(tris).sum() - part.area) < 0.0009
        coords = sp.get_coordinates(tris).reshape(-1, 4, 2)[:, :3]
        high = np.zeros((len(tris), 3), bool)
        if not final:
            high = sp.distance(sp.points(coords), bd) < 0.00055
        for t, q in zip(coords, high):
            a, b, c = t
            h = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            idx = [
                vertex(*pt, nextdepth, nextgain) if hi else vertex(*pt, depth, gain) for pt, hi in zip(t, q)
            ]
            tri(*idx[:: 1 if h > 0 else -1])
    assert len(vertices) < 65536
    raw = struct.pack("<HH", len(vertices), len(faces))
    raw += np.asarray(list(vertices), "<i2").tobytes()
    raw += np.asarray(faces, "<u2").tobytes()
    (FRONT / "lace.bin").write_bytes(raw)
    data = {
        "oneSideVertices": len(vertices),
        "oneSideTris": len(faces),
        "oneSideWalls": nside,
        "holes": len(g.interiors),
        "solidArea": round(g.area, 4),
        "width": LIGHT,
        "height": APEX,
        "pitch": PITCH,
        "step": STEP,
        "clear": round(CLEAR, 5),
        "rise": RISE,
        "bytes": len(raw),
    }
    print(data)
    (HERE / "lace.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    pack()
