"""Validate the turf, rock section and seeded blades on the downstream rim.
All inputs here are exported from the live, indexed meshes by probe.cjs.
"""

import numpy as np


def stations(q, bed):
    """Outer edge within 174 mm of the local high point on each section."""
    t = bed({"R": q}, step=0.009, e0=-0.5, n0=-10.85, w=690, h=1140)
    n, e = np.meshgrid(
        -12.42 - 0.17 * np.arange(29), np.linspace(1.65, 4.75, 311), indexing="ij"
    )
    h = t(e, n)
    top = np.where((e >= 2.37) & (e < 3.9), h, 0).max(1)
    outer = np.where(h > top[:, None] - 0.174, e, 0).max(1)
    return np.stack([outer, top], 1)


def verify_cap(g, p, t, bed):
    surface = p[t[:, 3] == 1.25]
    ribbon = surface.reshape(-1, 12, 3)
    controls = stations(g["R"], bed)
    print("North-to-south pairs, starting at N -12.42, spaced 0.17 m")
    print(controls.round(3).tolist())
    edge = np.concatenate([ribbon[0], ribbon[:, -1], ribbon[-1, ::-1], ribbon[::-1, 0]])
    # Omit duplicated corners, keeping 37 samples on each edge segment.
    nxt = np.roll(edge, -1, axis=0)
    keep = (edge != nxt).any(1)
    a = edge[keep]
    b = nxt[keep]
    s = np.linspace(0, 1, 37)[None, :, None]
    samples = (1 - s) * a[:, None] + s * b[:, None]
    z = bed({"R": g["R"], "T": g["T"]}, step=0.005, e0=1.3, n0=-11.64, w=620, h=1300)
    x, n, y = np.moveaxis(samples, -1, 0)
    depth = z(x, n) - y
    print("Rim seam", depth.size, f"samples, minimum depth {depth.min():.4f} m")
    assert depth.min() > 0
    assert len(controls) == (len(ribbon) - 1) // 4 + 1


def verify_roots(folder, g):
    """Use every overlapping triangle. A high overhang is not a root bed."""
    p = np.fromfile(folder / "shoots.bin", "f").reshape(-1, 4).astype(float)
    ret = np.fromfile(folder / "return.bin", "f").reshape(-1, 3, 3)
    f = np.concatenate([g["R"], g["T"], ret]).astype(float)
    # Endpoints are in metres, kept at their actual submillimetre addresses.
    lo = f[:, :, :2].min(1)
    hi = f[:, :, :2].max(1)
    f = f[((hi >= p[:, :2].min(0)) & (lo <= p[:, :2].max(0))).all(1)]
    lo = f[:, :, :2].min(1)
    hi = f[:, :, :2].max(1)
    bins, inv = np.unique(np.floor(p[:, :2] * 17), axis=0, return_inverse=True)
    supports = []
    for key in bins:
        candidates = np.flatnonzero(((hi >= key / 17) & (lo <= (key + 1) / 17)).all(1))
        assert len(candidates)
        supports.append(candidates)
    width = max(map(len, supports))
    indices = np.array([np.pad(i, (0, width - len(i)), mode="edge") for i in supports])[
        inv
    ]
    a, b, c = np.moveaxis(f[indices], -2, 0)

    def det(a, b):
        return a[:, :, 0] * b[:, :, 1] - a[:, :, 1] * b[:, :, 0]

    d = det(b - a, c - a)
    div = np.where(abs(d) < 1e-13, 1, d)
    w = det(p[:, None, :3] - a, c - a) / div
    v = det(b - a, p[:, None, :3] - a) / div
    dz = (
        p[:, 2, None]
        - a[:, :, 2]
        - w * (b[:, :, 2] - a[:, :, 2])
        - v * (c[:, :, 2] - a[:, :, 2])
    )
    inside = (v >= -1e-5) & (w >= -1e-5) & (w + v <= 1.00001) & (abs(d) > 1e-13)
    # Choose the actual supporting level nearest the intended embedment.
    pick = np.argmin(np.where(inside, np.abs(dz + 0.028), np.inf), axis=1)
    assert inside[np.arange(len(p)), pick].all()
    d = dz[np.arange(len(p)), pick]
    print(
        "Old tufts",
        len(np.unique(p[:, 3])),
        "base corners",
        len(p),
        "above surface",
        int((d > 0).sum()),
        "depth %.5f m" % -d.max(),
    )
    assert d.max() <= 0
