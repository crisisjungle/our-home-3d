"""Hand contacts on HSRD-100 summer poses 137 and 148.

The original upright meshes have either the fingers or cuff attached to
the outer thigh. Separate the two loops in the standing mesh before
rotating the hips. All indices are computed from the welded geometry.
"""

import numpy as np
from visitors import smooth, unit, rotate, align
from scipy.spatial.transform import Rotation

guide = {
    137: [
        [
            [-0.169, 1.346, -0.047],
            [-0.194, 1.074, -0.054],
            [-0.228, 0.839, -0.069],
            [-0.261, 0.754, -0.079],
        ],
        [[0.169, 1.334, -0.032], [0.175, 1.069, 0.005], [0.19, 0.838, 0.041], [0.151, 0.739, 0.083]],
    ],
    148: [
        [
            [-0.223, 1.525, -0.079],
            [-0.247, 1.197, -0.165],
            [-0.248, 0.923, -0.116],
            [-0.242, 0.772, -0.118],
        ],
        [[0.225, 1.54, -0.073], [0.261, 1.215, -0.011], [0.248, 0.921, 0.1], [0.232, 0.801, 0.151]],
    ],
}
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve


def arms(points, p, t, idx):
    x, y, z = p.T
    marks = np.array(points)[::-1]
    u = np.interp(y, marks[:, 1], marks[:, 0])
    v = np.interp(y, marks[:, 1], marks[:, 2])
    k = abs(x) > (0.21 if idx == 148 else 0.174)
    r = 0.082 if idx == 148 else 0.069
    d = np.hypot((x - u) / 0.767, z - v)
    mask = (d < r * 0.922) | ((d < r * 1.284) & k)
    bulk = (d > r * 1.66) | (y < marks[0, 1] - 0.051) | (y > marks[-1, 1] + 0.124)
    seed = mask & ~bulk
    locked = 1.35 * seed + 4 * bulk + 0.00023
    a, b = t.ravel(), t[:, [1, 2, 0]].ravel()
    graph = coo_matrix((np.ones(len(a)), (a, b)), shape=(len(p), len(p))).tocsc()
    graph = 0.5 * (graph + graph.T)
    density = spsolve(diags(locked + np.asarray(graph.sum(axis=1)).ravel()).tocsc() - graph, 1.35 * seed)
    return density


from scipy.sparse.csgraph import maximum_flow, breadth_first_order


def label(d, p, t, m=0.62):
    n = len(p)
    a, b = t.ravel(), t[:, [1, 2, 0]].ravel()
    w = 1 + np.rint(24 * np.linalg.norm(p[a] - p[b], axis=1) * 80)
    anchor = np.arange(n)
    source = np.r_[a, b, anchor, np.repeat(n, n)]
    sink = np.r_[b, a, np.repeat(n + 1, n), anchor]
    regular = 107 * (d - m)
    value = np.r_[w, w, np.maximum(-regular, 0), np.maximum(regular, 0)]
    g = coo_matrix((value.astype(int), (source, sink)), shape=(n + 2, n + 2)).tocsr()
    cut = (g - maximum_flow(g, n, n + 1).flow).tocsr()
    cut.eliminate_zeros()
    L = breadth_first_order(cut, n, return_predecessors=False)
    return np.isin(anchor, L)


def detach(who, p, vi, uv, faces):
    if who not in guide:
        return p, vi, uv, faces, []
    t = vi[faces]
    groups = []
    for marks in guide[who]:
        d = arms(marks, p, t, who)
        arm = label(d, p, t)
        groups.append(arm)
    # The only second contact below the elbow is a small closed ring.
    for j in range(len(groups)):
        arm=groups[j]
        t = vi[faces]
        broken = (arm[t].sum(1) % 3 != 0) & (p[t, 1].mean(1) < p[:, 1].max() * 0.596)
        if not broken.any():
            continue
        tear = faces[broken]
        faces = faces[~broken]
        a, b = tear.ravel(), tear[:, [1, 2, 0]].ravel()
        for part in [False, True]:
            mask = (arm[vi[a]] == part) & (arm[vi[b]] == part)
            u, v = a[mask], b[mask]
            assert len(u) > 3 and sorted(vi[u]) == sorted(vi[v])
            centre = p[vi[u]].mean(0)
            # A triangle fan uses its own UV island on the matching sleeve /
            # trousers. Never interpolate between the skin and clothing islands.
            edge = uv[u[np.argmin(np.linalg.norm(p[vi[u]] - centre, axis=1))]]
            faces = np.vstack([faces, np.column_stack([u, v, np.repeat(len(vi), len(u))])])
            vi = np.r_[vi, len(p)]
            uv = np.vstack([uv, edge])
            p = np.vstack([p, centre])
            groups = [np.r_[m, part if k == j else False] for k, m in enumerate(groups)]
    return p, vi, uv, faces, groups


def hinge(a, b):
    # Map the lateral directions too. Merely aligning the two axes is
    # underconstrained for a knee that turns through more than 120 degrees.
    def basis(x):
        d = unit(x)
        forward = unit(np.cross(d, [1, 0, 0]))
        return np.stack([np.cross(forward, d), forward, d], axis=1)

    return basis(b) @ basis(a).T


def support(who, groups, p, torso, turn, target, lock):
    if not groups:
        return
    y = p[:, 1]
    for j, (active, marks) in enumerate(zip(groups, guide[who])):
        s = j * 2 - 1
        u, e, w, f = np.array(marks)
        a, b = np.linalg.norm(u - e), np.linalg.norm(e - w)
        A = torso[:3, :3] @ u + torso[:3, 3]
        hand = rotate([0, 0, 1], s * 0.921) @ align(f - w, [s * 0.136, -0.183, 1])
        palm = (p[active & (y < w[1] - 0.011)] - w) @ hand.T
        floor = 0.4694 - palm[:, 1].min()
        wrist = np.r_[s * (0.252 if who == 148 else 0.231), floor, 0.128 + 0.029 * j]
        ray = unit(wrist - A)
        length = np.linalg.norm(wrist - A)
        if length > (a + b) * 0.995:
            h = np.hypot(wrist[0] - A[0], wrist[1] - A[1])
            wrist[2] = A[2] + np.sqrt(max(0.0001, ((a + b) * 0.993) ** 2 - h * h))
            ray = unit(wrist - A)
            length = np.linalg.norm(wrist - A)
        along = (a * a - b * b + length * length) / (2 * length)
        perp = np.array([s * 0.447, 0.0, -1.0])
        elbow = A + along * ray + np.sqrt(max(0, a * a - along**2)) * unit(perp - ray * (ray @ perp))
        upper = align(e - u, elbow - A)
        forearm = align(w - e, wrist - elbow)
        top = smooth(e[1] - 0.053, e[1] + 0.052, y)
        bottom = 1 - smooth(w[1] - 0.028, w[1] + 0.038, y)
        rot = np.stack([upper, forearm, hand])
        weights = np.stack([top, 1 - bottom - top, bottom], axis=1)
        axis = Rotation.from_matrix(rot).as_rotvec()
        arm = Rotation.from_rotvec(weights @ axis).as_matrix()
        q = np.stack([(p - u) @ upper.T + A, (p - e) @ forearm.T + elbow, (p - w) @ hand.T + wrist])
        aim = np.einsum("nk,knd->nd", weights, q)
        influence = (1 - smooth(u[1] - 0.162, u[1] + 0.031, y)) * active
        target += (aim - target) * influence[:, None]
        turn[active] = arm[active]
        lock[active] = 0.627 + 18.61 * (weights[active].max(1) ** 5)
