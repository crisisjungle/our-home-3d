"""Root controls and short-range ambient occlusion in metre coordinates."""

import numpy as np
from peat_material import lum, normals, resize, to8
from peat_mesh import ridge, smooth

from scarp import encode


def coverage(b):
    """A nonzero entry selects a surveyed cell. Negative entries hang."""
    e, n, h = b.mesh.transpose(2, 0, 1)
    c = resize(b.color.astype("f"), e.shape)
    r, g, t = c.transpose(2, 0, 1)
    y = lum(c)
    upward = normals(b.mesh)[:, :, 2]
    leaf = smooth(7.0, 39.0, g - t) * smooth(-0.23, 0.061, (g - r) / (y + 18.0))
    v = np.minimum(1.0, leaf) * smooth(-0.09, 0.81, upward)
    crest = smooth(18.25, 19.16, h) * smooth(21.43, 20.55, h)
    base = smooth(17.23, 16.18, h) * smooth(14.6, 15.5, h)
    eye = smooth(25.85, 25.1, e) * smooth(16.25, 17.11, e)
    q, z, _u = ridge(e)
    lip = np.exp(-(((n - q) / 0.35) ** 2) - ((h - z) / 0.26) ** 2) * eye
    edge = smooth(0.48, 0.96, b.zone)
    patch = 0.51 + 0.23 * np.sin(3.78 * e + 1.94 * n) + 0.24 * np.sin(6.8 * n + 4.61 * e + h)
    probability = v * (0.016 + 0.041 * patch + 0.139 * crest + 0.035 * base)
    probability += 0.56 * lip * (0.43 + 0.67 * leaf)
    if b.tag == "interior":
        probability = v * 0.032 * smooth(0.61, -1.4, n)
    probability *= edge
    rng = np.random.default_rng(921434)
    value = rng.random(e.shape)
    eligible = value < probability
    eligible[:-1, :-1] &= b.cells
    eligible[:, -1] = False
    eligible[-1] = False
    size = np.clip(49 + 47 * rng.random(e.shape) + 25 * patch + 9 * crest, 52.0, 126.0)
    falling = (lip > 0.093) & (upward < 0.63) & (h < z + 0.039)
    size[falling] *= -1
    d = np.where(eligible, size, 0).astype("i1")
    print(b.tag, "plant clumps", np.count_nonzero(d), "hanging", (d < 0).sum())
    return encode(d)


def contact(b, faces):
    # Use distance to the actual closed rock rather than an overhead
    # blob. On the underside of the turf also catch rolled intersections.
    from scipy.spatial import cKDTree

    xyz = faces.reshape(-1, 3)
    if not len(xyz):
        return
    dense = np.vstack((xyz, faces.mean(1)))
    dist = cKDTree(dense).query(b.mesh.reshape(-1, 3), distance_upper_bound=0.21)[0]
    shadow = smooth(0.182, 0.011, dist.reshape(b.mesh.shape[:2]))
    factor = 1.0 - 0.295 * shadow
    b.color = to8(b.color * resize(factor.astype("f"), b.color.shape[:2])[:, :, None])
