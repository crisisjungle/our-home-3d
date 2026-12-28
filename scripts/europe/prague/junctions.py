"""Conform boundaries between the 3.2 m refinement and the original TIN.

Work on integer positions *after* export quantisation. A rounded midpoint
on only one side of an edge can leave a centimetre of visible sky. Split
the other triangle only when an entire reversed chain is already present.
Never create a surface between unmatched walls or move a survey vertex.
"""
from collections import defaultdict
import numpy as np
from scipy.spatial import cKDTree


def boundary(points, index):
    # Match physical vertices across UV chart boundaries.
    coords, first, inverse = np.unique(points.astype('i4'), axis=0,
                                       return_index=True, return_inverse=True)
    face = inverse.ravel()[index].reshape(-1, 3)
    a = face.ravel()
    b = face[:, [1, 2, 0]].ravel()
    key = np.minimum(a, b).astype('i8') * len(coords) + np.maximum(a, b)
    _, loc, counts = np.unique(key, return_counts=True, return_index=True)
    exposed = loc[counts == 1]
    return coords, first, np.column_stack((a[exposed], b[exposed])), exposed


def chains(coords, edges, exposed):
    outgoing = defaultdict(set)
    for a, b in edges:
        outgoing[a].add(b)
    labels = np.unique(edges)
    tree = cKDTree(coords[labels])

    def trace(a, b, level=0):
        if b in outgoing.get(a, ()):
            return [a, b]
        if level > 7 or np.max(abs(coords[a] - coords[b])) < 4:
            return None
        mid = (coords[a] + coords[b]) * .5
        # The ends and the midpoint each have half a grid step of
        # rounding in each of the three axes.
        for n in tree.query_ball_point(mid, 1.733):
            c = labels[n]
            if c == a or c == b:
                continue
            start = trace(a, c, level+1)
            if start:
                end = trace(c, b, level+1)
                if end:
                    return start[:-1] + end
        return None

    def survey_cut(a, b):
        # Some source-sheet edges are split off centre. Join only
        # three-edge closed loops with one collinear inner survey point.
        d = coords[b] - coords[a]
        if max(abs(d[0]), abs(d[2])) < 4:
            return None
        for c in outgoing.get(a, ()):
            if b not in outgoing.get(c, ()):
                continue
            v = coords[c] - coords[a]
            t = np.dot(v, d) / np.dot(d, d)
            if .02 < t < .98 and np.max(abs(v - t*d)) <= 1.01:
                return [a, c, b]

    for edge, (a, b) in zip(exposed, edges):
        if max(abs(coords[a, 0]), abs(coords[b, 0])) >= 25597:
            continue
        if max(abs(coords[a, 2]), abs(coords[b, 2])) >= 15997:
            continue
        path = trace(b, a) or survey_cut(b, a)
        if path and len(path) > 2:
            yield int(edge), path[::-1]


def conform(points, uv, indices):
    coords, first, edges, at = boundary(points, indices)
    triangles = indices.reshape(-1, 3).copy()
    splits = defaultdict(list)
    for edge, path in chains(coords, edges, at):
        splits[edge // 3].append((edge % 3, path))
    if not splits:
        return points, uv, indices
    extra, new_uv, extra_points = [], [], []
    for i, changes in splits.items():
        faces = [triangles[i].tolist()]
        for j, path in changes:
            a, b = triangles[i, [j, (j+1) % 3]]
            current = next(t for t in faces if a in t and b in t)
            faces.remove(current)
            other = current[(current.index(a) + 2) % 3]
            line = [a]
            for vertex in path[1:-1]:
                mid = first[vertex]
                # The reverse side may be in another texture chart.
                # Reuse its position, preserving UVs on this side.
                d = points[b].astype(float) - points[a]
                alpha = np.dot(coords[vertex]-points[a], d) / np.dot(d, d)
                tex = np.rint(uv[a]*(1-alpha) + uv[b]*alpha).astype(uv.dtype)
                if not np.array_equal(tex, uv[mid]):
                    extra_points.append(points[mid])
                    new_uv.append(tex)
                    mid = len(points) + len(extra_points) - 1
                line.append(mid)
            line.append(b)
            faces.extend([u, v, other] for u, v in zip(line, line[1:]))
        triangles[i] = faces[0]
        extra.extend(faces[1:])
    if extra_points:
        points = np.vstack((points, extra_points))
        uv = np.vstack((uv, new_uv))
    out = np.vstack((triangles, np.asarray(extra, indices.dtype))).ravel()
    # Check the three-dimensional orientation, not a plan projection.
    # At a vertical quay the signed horizontal area can be zero.
    parent = np.repeat(list(splits), [sum(len(line)-2 for _, line in s) for s in splits.values()])
    scale = [20., 100., 20.]
    def normals(ids):
        a, b, c = (points[ids] / scale).transpose(1, 0, 2)
        return np.cross(b-a, c-a)
    before = normals(indices.reshape(-1, 3)[np.r_[list(splits), parent]])
    after = normals(out.reshape(-1, 3)[np.r_[list(splits), np.arange(len(triangles), len(triangles)+len(extra))]])
    if np.any(np.einsum('ij,ij->i', before, after) <= 0):
        raise ValueError('TIN seam introduced a folded or degenerate face')
    print('TIN', len(edges), 'boundary edges,', sum(map(len, splits.values())),
          'joined edges,', len(extra), 'extra triangles,', len(new_uv), 'UV duplicates')
    return points, uv, out


if __name__ == '__main__':
    from pathlib import Path
    import json
    import zlib
    root = Path(__file__).resolve().parents[3]
    raw = zlib.decompress((root/'web/europe/prague/data/city.bin').read_bytes())
    n = int.from_bytes(raw[:4], 'little')
    entry = json.loads(raw[4:4+n])['meshes']['terrain']
    base = (n+7) & ~3
    p = np.frombuffer(raw, '<i2', count=entry['count']*3, offset=base+entry['pos'])
    points = p.reshape(3, -1).cumsum(1).astype('i2').T
    ix = np.frombuffer(raw, '<i4', count=entry['length'], offset=base+entry['ind']).cumsum()
    nodes, first, edges, exposed = boundary(points, ix)
    remaining = list(chains(nodes, edges, exposed))
    assert not remaining, remaining[:1]
    # Regression for the seam across the forecourt below the red stars.
    metric = nodes[edges] / [20., 100., 20.]
    zone = (abs(metric[:, :, 0]-195.) < 13.) & (abs(metric[:, :, 2]-25.) < 10.)
    assert not zone.any(), metric[zone.any(1)][:3]
    print(len(ix)//3, 'terrain triangles. No further matching splits.')
