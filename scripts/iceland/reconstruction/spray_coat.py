"""Reconstruct damp rock and moss along the side of the summer jet.

Measurements constrain a small displacement field beneath the stone.
A single dry summer exposure guides the thin strip facing the water.
The turn behind it and the unresolved last centimetres are a regularized
model. No colour of water or spray is used on the surface. Fine relief
comes from the same CC0 sample as the main divider.
"""

import base64
import json
import zlib

import cv2
import numpy as np
from banks import smooth
from chute_cloud import image
from depth import triangle_depth
from facet_depth import triangles
from moss_rim import cushion_scan
from scipy.ndimage import gaussian_filter, maximum_filter
from scipy.ndimage import gaussian_filter as blur
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
from spray_wall import (
    SITES,
    D,
    cameras,
    centre,
    distance,
    distort,
    local,
    operator,
    pick,
    screen,
)


def delta(g, p):
    # displacement only on south wall under the fitted overhang.
    a = operator(g, p)
    xyz = g.reshape(-1, 3)
    e, n, h = xyz.T
    eff = (
        smooth(-12.98, -12.64, n)
        * smooth(-11.56, -12.01, n)
        * smooth(13.05, 13.45, h)
        * smooth(15.66, 15.25, h)
    )
    mask = eff > 0.0005
    gap = p[:, 0] - a @ e
    close = (a @ eff > 0.004) & (gap < 0.553) & (gap > -0.166)
    q = p[close]
    r = gap[close]
    mat = a[close][:, mask]
    # Avoid shrinking the substrate. Corners are well localized even in autumn
    # when darker foliage shades almost all the talus beneath the ledge.
    color = smooth(0.28, 0.78, q[:, 10])
    wt = (
        q[:, 5]
        * np.minimum(1.0, q[:, 12] / 0.14)
        * np.exp(-0.39 * q[:, 11] ** 2)
        * (0.68 + 1.83 * color)
    )
    mass = mat.T @ wt
    wt *= mat @ np.minimum(1.0, 10.0 / np.maximum(0.0001, mass))
    edge = triangles(g)
    i = np.r_[edge[:, 0], edge[:, 1]]
    j = np.r_[edge[:, 1], edge[:, 2]]
    reg = 0.91 / (1.0 + 0.64 * ((e[i] - e[j]) / 0.17) ** 2)
    L = coo_matrix(
        (np.r_[reg, reg, -reg, -reg], (np.r_[i, j, i, j], np.r_[i, j, j, i])),
        shape=(len(e), len(e)),
    ).tocsr()
    L = L[mask][:, mask] + diags(0.046 / (0.089 + eff[mask]) + 0.017)
    d = np.zeros(mask.sum())
    for b in [0.22, 0.16, 0.126, 0.094, 0.075, 0.058]:
        w = wt / (1.0 + ((r - mat @ d) / b) ** 2)
        d = spsolve((L + mat.T @ mat.multiply(w[:, None])).tocsc(), mat.T @ (w * r))
        d = d.clip(0, 0.448)
    d *= eff[mask]
    lift = np.zeros_like(e)
    lift[mask] = d
    print(
        "underhang",
        len(q),
        "support",
        np.count_nonzero(mass > 1.0),
        "peak",
        round(max(d), 3),
    )
    for m in (color > 0.62, color <= 0.62):
        print(
            m.sum(),
            np.percentile(np.abs(r[m]), [50, 90]).round(3),
            np.percentile(np.abs((r - mat @ d)[m]), [50, 90]).round(3),
        )
    return lift.reshape(g.shape[:2])


def wet(dry, grid):
    positions = grid.reshape(-1, 3)
    normals = np.cross(*np.gradient(blur(grid, (0.86, 0.86, 0)), axis=(1, 0)))
    normals /= np.maximum(0.0001, np.linalg.norm(normals, axis=-1, keepdims=True))
    M = cameras()
    verts = positions[triangles(grid)]
    tri = np.concatenate([verts, dry.reshape(-1, 3)[triangles(dry)]])
    weight = np.zeros(len(positions))
    cover = weight.copy()
    lum = weight.copy()
    for k, confidence in ((32, 1.44), (36, 0.87), (99, 0.84), (76, 0.42), (135, 0.35)):
        l, t, r, b = SITES[k]
        mat = M[k]
        coords = screen(mat, positions)
        raw = distort(k, coords)
        distance0 = distance(k, raw)
        xyz = centre(mat) - positions
        cos = (normals.reshape(-1, 3) * xyz).sum(axis=1) / np.linalg.norm(xyz, axis=1)
        rect = np.array([[1.0, 0, 16 - l], [0, 1.0, 16 - t], [0, 0, 1.0]]) @ mat
        vis = triangle_depth(tri, rect, r - l + 32, b - t + 32)
        sub = (coords - [l - 16, t - 16] - 0.5).astype("f")
        ix = np.rint(sub).astype("i")
        d = vis[ix[:, 1].clip(0, vis.shape[0] - 1), ix[:, 0].clip(0, vis.shape[1] - 1)]
        depth = positions @ mat[2, :3] + mat[2, 3]
        c, y = pick(k, raw, True)
        halo = smooth(0.7, 6.71, distance0)
        m = (
            smooth(0.084, 0.018, depth - d)
            * smooth(0.021, 0.39, cos)
            * halo
            * confidence
        )
        hue = smooth(0.37, 0.95, c)
        if k == 99:
            hue *= smooth(0.54, 0.97, c)
        w = m * smooth(217.0, 121.0, y)
        bright = smooth(9, 164, y)
        cover += w * hue
        weight += w
        lum += w * hue * bright
        print(k, (w > 0.14).sum(), (w * hue > 0.11).sum())
    shape = grid.shape[:2]

    def prep(a):
        return blur(a.reshape(shape), 0.91)

    plant = prep(cover) / np.maximum(0.024, prep(weight))
    tone = prep(lum) / np.maximum(0.024, prep(cover))
    return plant, tone, prep(weight)


# Regular metric sample centred on the south return to keep plants from
# stretching across the folded triangle diagonals of the cliff underneath.
ORIGIN = [-13.14, 12.024]
RES = 1.0 / 72
NX, NY = 146, 439


def bake():
    g = np.load(D / "scallop.npy")
    p = np.load(D / "cloud.npy")
    d = delta(g, p)
    j, i = np.mgrid[:NY, :NX]
    base = np.stack([np.zeros_like(i), ORIGIN[0] + RES * i, ORIGIN[1] + RES * j], 2)
    a = operator(g, base.reshape(-1, 3))
    base[:, :, 0] = (a @ g[:, :, 0].ravel()).reshape(j.shape)
    rise = (a @ d.ravel()).reshape(j.shape)
    rise = gaussian_filter(rise, 1.07)
    lift = base.copy()
    lift[:, :, 0] += rise
    print("corner", base[:, :, 0].min())
    site, tone, mass = wet(g, lift)
    _e, n, h = base.transpose(2, 0, 1)
    support = (
        smooth(0.041, 0.442, mass)
        * smooth(-13.05, -12.79, n)
        * smooth(-11.31, -11.89, n)
    )
    support *= smooth(12.17, 12.66, h) * smooth(18.02, 17.75, h)
    green = smooth(0.22, 0.76, site) * support
    return base, rise, green, tone


def output(base, skin, ink, gloss, show):
    surface = skin.copy()
    n, m = surface.shape
    show = maximum_filter(show, 3)
    show[[0, -1]] = False
    show[:, [0, -1]] = False
    # Store eastings in two mm units relative to the 1 m origin.
    depth = np.rint(np.maximum(0, surface - 1) * 500).astype("u2")
    low, high = depth.astype("u1"), (depth >> 8).astype("u1")
    for row in (low, high, ink, gloss):
        row[~show] = 0
    raw = np.stack((low, high, ink, gloss)).tobytes()
    stats = {
        "n": ORIGIN[0],
        "h": ORIGIN[1],
        "step": RES,
        "width": m,
        "height": n,
        "bytes": base64.b64encode(zlib.compress(raw, 9)).decode(),
    }
    (D / "bank-moss.json").write_text(json.dumps(stats, separators=(",", ":")) + "\n")
    print(
        "samples",
        show.sum(),
        len(stats["bytes"]),
        round(float((skin - base[:, :, 0])[show].max()), 4),
    )
    # Cross-check active set and cut-edges
    for axis in (0, 1):
        dx = np.abs(np.diff(surface, axis=axis))
        inside = np.diff(show.astype(int), axis=axis)
        l = show[:-1, :] if axis == 0 else show[:, :-1]
        print(
            axis,
            "inside",
            np.percentile(dx[l & (inside == 0)], [50, 90, 99, 100]).round(3),
            int((dx[l & (inside == 0)] > 0.25).sum()),
        )
    cv2.imwrite(str(D / "coverage.png"), np.dstack([high * 18, ink, gloss])[::-1])


def variation(rng, shape):
    def get(s):
        a = gaussian_filter(rng.normal(size=shape), s)
        return a / np.maximum(0.0001, a.std())

    return get


def paint32(p):
    cam = cameras()[32]
    raw = distort(32, screen(cam, p.reshape(-1, 3)))
    r = distance(32, raw).reshape(p.shape[:2])
    uv = local(32, raw).reshape(*p.shape[:2], 2)
    a = cv2.remap(
        image(32), raw.reshape(*p.shape[:2], 2).astype("f") - 0.5, None, cv2.INTER_CUBIC
    )
    b, g, r0 = a.astype(float).transpose(2, 0, 1)
    y = 0.65 * g + 0.245 * r0 + 0.105 * b
    score = smooth(0.096, 0.56, (g - b) / (20 + y)) * smooth(-12, 4, g - r0)
    # Thin moss hangs across a shadowed side face. Never use the
    # colour at a splash or over the water. Map vigour, not lighting.
    x, v = uv.transpose(2, 0, 1)
    target = np.interp(
        v,
        [0, 24, 52, 82, 136, 171, 200, 231, 250, 272, 286, 350, 370, 431, 459, 476],
        [
            196,
            196,
            181,
            180,
            194,
            214,
            220,
            224,
            211,
            191,
            178,
            184,
            140,
            169,
            187,
            246,
        ],
    )
    weight = (
        smooth(-4, 7, r)
        * smooth(-6, 5, x - target)
        * smooth(-19, -3, v)
        * smooth(498, 440, v)
    )
    render = smooth(-28, -7, x - target) * smooth(-46, -6, v)
    return weight, score, smooth(12, 163, y), render


def shapes():
    base, rise, cover, tone = bake()
    e, n, h = base.transpose(2, 0, 1)
    rng = np.random.default_rng(482)
    noise = variation(rng, h.shape)
    a, b, c, d = noise((6.17, 4.62)), noise(1.19), noise(0.56), noise((12.12, 0.98))
    edge = noise((6.71, 2.64))
    # Return behind the hanging strands. Only the side silhouette is
    # observed. Fade back into the nearer, stereo-measured cushions.
    center = (
        np.interp(
            h,
            [12, 12.71, 13.92, 14.35, 15.21, 15.8, 16.3],
            [-11.65, -11.45, -11.555, -11.62, -11.71, -11.855, -12.02],
        )
        + 0.014 * a
    )
    envelope = (
        smooth(0.437, 0.113, abs(n - center))
        * smooth(12.08, 12.7, h)
        * smooth(16.36, 15.73, h)
    )
    envelope *= smooth(-11.17, -11.34, n) * smooth(-12.273, -12.088, n)
    lip = np.interp(
        h,
        [12.0, 12.57, 12.9, 13.75, 14.19, 15.01, 15.36, 15.7, 16.25],
        [2.046, 2.371, 2.285, 2.304, 2.48, 2.31, 2.41, 2.529, 2.814],
    )
    bulk = lip + 0.039 * a + 0.012 * b + 0.028 * d - e
    rise = np.maximum(0.91 * rise, envelope * bulk)
    rise = gaussian_filter(rise, 2.13)
    rise = np.minimum(rise, 0.645) * smooth(16.37, 15.82, h)
    surface = base.copy()
    surface[:, :, 0] += rise
    seen, score, key, possible = paint32(surface)
    # Primary growth confirmed on the face; keep the wet runout dark.
    cover = cover * smooth(12.18, 13.15, h) * smooth(18.53, 18.16, h)
    exposed = smooth(15.86, 17.04, h) * smooth(-13.02, -12.62, n)
    easement = smooth(13.12, 14, h) * smooth(15.86, 15.5, h)
    bridge = gaussian_filter(maximum_filter(cover, 5), 1.8)
    cover *= np.maximum(smooth(15.63, 15.31, h), exposed)
    cover *= 0.15 + 0.85 * possible
    cover = np.maximum(cover, bridge * (0.24 + 0.29 * easement) * possible)
    skin = (
        smooth(-12.86, -12.29, n) * smooth(-11.04, -11.28, n) * smooth(12.28, 12.72, h)
    )
    coat = skin * seen * (0.66 + 0.34 * possible)
    cover = cover * (1.0 - 0.75 * coat) + score * coat * 0.82
    hidden = smooth(0.031, 0.21, rise) * (0.37 + 0.38 * edge + 0.21 * d)
    cover = np.maximum(cover, 0.48 * hidden)
    cover *= smooth(-11.19, -11.34, n) * smooth(18.6, 18.01, h)
    cover = np.clip(cover, 0, 1)
    u = seen * skin
    brightness = tone * (1.0 - u * 0.88) + key * u * 0.88
    # The sloping dark side is richer in long wet threads than in dry moss.
    creep = smooth(0.26, 0.84, envelope) * (0.09 + 0.136 * edge + 0.29 * d + 0.12 * a)
    cover = np.clip(cover + np.maximum(0, creep - 0.032), 0.0, 1.0)
    # The wet return drops out of the photographs at grazing incidence.
    # Project only to those faces where its ground sampling distance is small.
    _dh, dn = np.gradient(gaussian_filter(e + rise, 1.8), 1.0 / 72.0)
    upper = smooth(15.79, 16.27, h)
    cover *= 1.0 - upper
    cover *= 1.0 - 0.43 * smooth(0.44, 2.96, -dn)
    # Individual upright ribbons follow the gravity vector around the two lobes.
    line = noise((9.7, 1.39))
    pole = (
        smooth(-12.49, -12.04, n)
        * smooth(-11.15, -11.49, n)
        * smooth(12.19, 12.68, h)
        * smooth(16.79, 16.02, h)
    )
    cover = np.clip(cover + pole * (0.058 + 0.18 * line + 0.112 * d), 0.0, 1.0)
    brightness = np.clip(
        brightness + 0.123 * pole * line + 0.02 * line + 0.041 * pole, 0.0, 1.0
    )
    cover = np.maximum(0, cover) * smooth(18.0, 17.73, h) * smooth(12.24, 12.53, h)

    # Height from the wrapped moss scan with local growth noise.
    _, broad = cushion_scan()
    st = np.dstack([(0.663 * n + 0.32 * e + 0.036 * a) * 1.49, (h + 0.03 * b) * 0.856])
    hummock = cv2.remap(
        broad.astype("f"),
        st.astype("f") * 672,
        None,
        cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_WRAP,
    )
    ph = (
        0.94 * brightness
        + 0.071 * a
        + 0.038 * b
        + 0.041 * c
        + 0.027 * d
        + 0.021 * hummock
    )
    coat = smooth(0.151, 0.336, cover) * smooth(
        0.172, 0.61, cover + 0.057 * b + 0.084 * hummock + 0.082 * d
    )
    # Two green patches supported by the #32–36 and #36–135 pairs.
    # Support, rather than a full rectangle of projected colour.
    toe = np.exp(
        -(((n + 12.622 + 0.021 * d) / 0.114) ** 2)
        - ((h - 17.676 + 0.042 * a) / 0.129) ** 2
    )
    ledge = np.exp(
        -(((n + 12.758 - 0.052 * b) / 0.099) ** 2)
        - ((h - 17.15 - 0.048 * a) / 0.199) ** 2
    )
    slot = np.exp(
        -(((n + 12.27 + 0.037 * d) / 0.108) ** 2)
        - ((h - 15.791 - 0.027 * a) / 0.139) ** 2
    )
    lobe = np.clip(1.084 * toe + 1.032 * ledge + 1.41 * slot, 0.0, 1.0)
    cover = np.maximum(cover, lobe * 0.997)
    coat = np.maximum(coat, lobe**0.71)
    ph = np.maximum(ph, lobe * (0.369 + 0.063 * a + 0.057 * d + 0.02 * b))
    strength = np.clip(
        0.23 + 0.51 * ph + 0.116 * a + 0.072 * edge + 0.043 * hummock, 0.0, 0.92
    )
    touch = np.maximum(smooth(0.0, 0.04, rise), coat)
    pad = (
        coat
        * (0.019 + 0.107 * strength + 0.006 * b + 0.005 * hummock + 0.011 * line)
        * (1.0 + 0.39 * pole)
    )
    surface = e + rise + pad + 0.019 * lobe - 0.024 * (1 - touch)
    dz = gaussian_filter(surface, 1.98) - surface
    surface += np.clip(0.59 * dz, -0.086, 0.086)
    surface += 0.006 * c * touch
    surface = np.where(
        (rise < 0.005) & (touch < 0.01), np.minimum(surface, e - 0.026), surface
    )
    mask = surface - e > 0.002

    ink = np.rint(
        255
        * np.clip(
            0.91 * cover + 0.1 * coat + 0.083 * coat * b + 0.085 * coat * d, 0.0, 1.0
        )
    ).astype("u1")
    gloss = np.rint(
        255 * np.clip(0.165 + 1.065 * ph + 0.131 * coat + 0.058 * edge, 0.01, 1.0)
    ).astype("u1")
    output(base, surface, ink, gloss, mask)


if __name__ == "__main__":
    shapes()
