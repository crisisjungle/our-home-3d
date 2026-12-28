"""Refine a 45-view COLMAP block against *independent* terrain.
Run from the capture root. No point has fixed XYZ, and we never constrain
height to a displacement inferred from the same oblique drone cameras.
"""

import json
from pathlib import Path

import numpy as np
import pycolmap as pc
from anchor import BORESIGHT, extrinsics, to_map
from geo import Ground, axes
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.sparse import bsr_matrix, csr_matrix, vstack
from scipy.spatial.transform import Rotation

W = Path("work/bench32")
W.mkdir(exist_ok=True)
S = Path("work/sfm")
EYE = 6
LENS = 7


def observations():
    a = json.loads((S / "metric.json").read_bytes())
    r = pc.Reconstruction(S / "map/0")
    R, C = extrinsics(r.find_image_with_name(BORESIGHT))
    align = np.array(a["alignment"])
    pt = sorted(r.points3D.items())
    m = len(pt)
    lookup = {k: i for i, (k, p) in enumerate(pt)}
    x = to_map((np.array([p.xyz for k, p in pt]) - C) @ R.T, align)
    error = np.array([p.error for k, p in pt])
    observations = []
    centres = []
    rotations = []
    tags = []
    for i, item in enumerate(a["views"]):
        im = r.find_image_with_name(item["name"])
        u, eye = extrinsics(im)
        centres.append(to_map((eye - C) @ R.T, align))
        rotations.append(u @ R.T @ axes(*align[3:6]))
        name = Path(item["name"]).stem
        tags.append(("A" if name.startswith("caio_") else "B") + name[-3:])
        for p in im.points2D:
            if p.has_point3D():
                observations.append((i, lookup[p.point3D_id], *p.xy))
    j, k, u, v = np.array(observations).T
    j = j.astype("i")
    k = k.astype("i")
    n = len(tags)
    assert np.array_equal(np.unique(k), np.arange(m))
    return {
        "j": j,
        "k": k,
        "xy": np.stack([u, v], 1),
        "x": x,
        "eyes": np.array(centres),
        "r": np.array(rotations),
        "error": error,
        "tags": np.array(tags),
        "lens": np.array([a["focal"], 1200.0, 675.0, 0.0, 0.0, 0.0, 0.0]),
        "n": n,
    }


class Terrain:
    def __init__(self, x, err, count):
        g = Ground()
        h = g.points(-500, 960, 300, 1940, 1.0)[:, :, 2].copy()
        self.h = gaussian_filter(h, 0.75)
        self.dn, self.de = np.gradient(self.h)
        d, u = self.sample(x)
        m = (
            (x[:, 0] > -377)
            & (x[:, 0] < 860)
            & (x[:, 1] > 414)
            & (x[:, 1] < 1762)
            & (x[:, 2] > 8)
            & (x[:, 2] < 482)
        )
        m &= (count >= 4) & (err < 1.05) & (abs(d) < 12) & (u[:, 2] > 0.25)
        self.good = m
        # Omit whole spatial cells so adjacent features do not determine
        # the withheld point's local surface distance.
        self.hold = (np.floor(x[:, 0] / 42) * 37 + np.floor(x[:, 1] / 42) * 71) % 7 == 0
        self.train = m & ~self.hold

    def sample(self, x):
        coords = [x[:, 1] - 300, x[:, 0] + 500]

        def at(a):
            return map_coordinates(a, coords, order=1, mode="nearest")

        normal = np.stack([-at(self.de), -at(self.dn), np.ones(len(x))], 1)
        normal /= np.linalg.norm(normal, axis=1, keepdims=True)
        return (x[:, 2] - at(self.h)) * normal[:, 2], normal


def project(r, c, x, lens, j, k, partials):
    f, cx, cy, k1, k2, p1, p2 = lens
    a = (r[j] @ (x[k] - c[j])[:, :, None]).squeeze(2)
    u, v = (a[:, :2] / a[:, 2:]).T
    q = u * u + v * v
    m = 1 + k1 * q + k2 * q * q
    w = u * m + 2 * p1 * u * v + p2 * (q + 2 * u * u)
    h = v * m + p1 * (q + 2 * v * v) + 2 * p2 * u * v
    xy = np.stack([cx + f * w, cy + f * h], 1)
    if not partials:
        return xy
    zero = np.zeros_like(q)
    one = np.ones_like(q)
    lens_deriv = np.stack(
        [
            w,
            one,
            zero,
            f * u * q,
            f * u * q * q,
            2 * f * u * v,
            f * (q + 2 * u * u),
            h,
            zero,
            one,
            f * v * q,
            f * v * q * q,
            f * (q + 2 * v * v),
            2 * f * u * v,
        ],
        1,
    ).reshape(-1, 2, LENS)
    a2 = 2 * k1 + 4 * k2 * q
    cross = a2 * u * v + 2 * (p1 * u + p2 * v)
    lin = (
        np.stack(
            [
                m + a2 * u * u + 2 * p1 * v + 6 * p2 * u,
                cross,
                cross,
                m + a2 * v * v + 6 * p1 * v + 2 * p2 * u,
            ],
            1,
        ).reshape(-1, 2, 2)
        * f
    )
    dx = (
        lin @ np.stack([one, zero, -u, zero, one, -v], 1).reshape(-1, 2, 3) @ r[j]
    ) / a[:, 2, None, None]
    dr = lin @ np.stack([-u * v, one + u * u, -v, -1 - v * v, u * v, u], 1).reshape(
        -1, 2, 3
    )
    return xy, dx, np.concatenate([-dx, dr, lens_deriv], 2)


def add(k, g, m):
    z = np.empty((m, g.shape[1]))
    for i in range(g.shape[1]):
        z[:, i] = np.bincount(k, weights=g[:, i], minlength=m)
    return z


def camera_blocks(j, J, residual, n):
    D = EYE * n + LENS
    lhs = np.zeros((D, D))
    rhs = np.zeros(D)
    ii = np.r_[0, np.cumsum(np.bincount(j, minlength=n))]
    for t in range(n):
        a, b = ii[t : t + 2]
        k = np.r_[EYE * t : EYE * (t + 1), -LENS:0]
        H = J[a:b].reshape(-1, EYE + LENS)
        lhs[np.ix_(k, k)] += H.T @ H
        rhs[k] += H.T @ residual[a:b].ravel()
    return lhs, rhs


def solve(j, k, dx, dc, ev, n, x, u, d, w, prior, precision, damping, links):
    # Block elimination: each 3x3 point Hessian is independent.
    m = len(x)
    D = (dx.swapaxes(1, 2) @ dx).reshape(len(dx), 9)
    pp = (
        add(k, D, m).reshape(m, 3, 3) + u[:, :, None] * u[:, None, :] * w[:, None, None]
    )
    pp[:, np.arange(3), np.arange(3)] += 1e-9
    inv = np.linalg.inv(pp)
    g = add(k, (dx.swapaxes(1, 2) @ ev[:, :, None])[:, :, 0], m) + u * (w * d)[:, None]
    ij = np.r_[0, np.cumsum(np.bincount(j, minlength=n))].astype("i")
    cp = dc.swapaxes(1, 2) @ dx
    pose = bsr_matrix((cp[:, :EYE].copy(), k, ij), shape=(EYE * n, m * 3))
    cam = add(k, cp[:, EYE:].reshape(len(k), -1), m).reshape(m, LENS, 3)
    B = vstack(
        [pose.tocsr(), csr_matrix(cam.transpose(1, 0, 2).reshape(LENS, -1))],
        format="csr",
    )
    I = bsr_matrix((inv, np.arange(m), np.arange(m + 1)), shape=(3 * m, 3 * m))
    A, b = camera_blocks(j, dc, ev, n)
    if links is not None:
        A += links[0]
        b += links[1]
    b += prior * precision
    A[np.diag_indices_from(A)] += precision
    U = B @ I
    H = A - (U @ B.T).toarray()
    H = (H + H.T) * 0.5
    H[np.diag_indices_from(H)] *= 1.0 + damping
    step = np.linalg.solve(H, U @ g.ravel() - b)
    delta = -(inv @ (g + (B.T @ step).reshape(m, 3))[:, :, None])[:, :, 0]
    return step, delta


class Anchors:
    def __init__(self, tags, stdev, roof, sky):
        from control import groups

        a = np.vstack(
            [
                np.c_[np.full(train.sum(), list(tags).index(key)), z[train]]
                for key, photo, z, train in groups(tags)
            ]
        )
        a = np.c_[a, np.full(len(a), stdev)]
        if roof:
            import cottages

            xyz = cottages.game()[0]
            for index, (name, marks) in enumerate(cottages.FIT.items()):
                # Skip the middle frame and last view for checking.
                if index in (3, 6):
                    continue
                key = ("A" if name.startswith("caio_") else "B") + name[-3:]
                image = np.array(marks).reshape(8, 2) / 4.8
                a = np.vstack(
                    [
                        a,
                        np.c_[
                            np.full(8, list(tags).index(key)),
                            xyz,
                            image,
                            np.ones(8),
                            np.full(8, roof),
                        ],
                    ]
                )
        a = np.c_[a, np.zeros((len(a), 2))]
        if sky:
            from ridge import silhouette

            for key, ref in silhouette().items():
                n = len(ref)
                a = np.vstack(
                    [
                        a,
                        np.c_[
                            np.full(n, list(tags).index(key)),
                            ref[:, :5],
                            np.ones(n),
                            np.full(n, sky),
                            ref[:, 5:],
                        ],
                    ]
                )
        p = a[np.argsort(a[:, 0], kind="stable")]
        self.normal = p[:, 8:]
        self.stdev = p[:, 7]
        self.j = p[:, 0].astype("i")
        self.k = np.arange(len(p))
        self.xyz = p[:, 1:4]
        self.obs = p[:, 4:6]
        self.match = p[:, 6]

    def blocks(self, c, r, f):
        pred, _, jac = project(r, c, self.xyz, f, self.j, self.k, True)
        d = pred - self.obs
        z = self.normal
        sky = np.sum(z * z, axis=1) > 0.01
        d[sky] = z[sky] * np.sum(z[sky] * d[sky], axis=1)[:, None]
        jac[sky] = (
            z[sky, :, None] * np.sum(z[sky, :, None] * jac[sky], axis=1)[:, None, :]
        )
        w = np.sqrt(np.clip(1.6 * self.match, 0.48, 1.0)) / (
            self.stdev * (1 + np.sum(d * d, axis=1) / 2.2**2) ** 0.25
        )
        return camera_blocks(self.j, jac * w[:, None, None], d * w[:, None], len(c))


def adjust(tag="a", rounds=12, sigma=0.83, free=1, ground=0.0, roof=0.0, sky=0.0):
    data = W / "matches.npz"
    if not data.exists():
        np.savez(data, **observations())
    with np.load(data) as a:
        x = a["x"]
        m = len(x)
        j, k, xy = a["j"], a["k"], a["xy"]
        count = np.bincount(k, minlength=m)
        terrain = Terrain(x, a["error"], count)
        c0, r0, f0, tags = a["eyes"], a["r"], a["lens"], a["tags"]
    n = len(c0)
    test = (count[k] >= 7) & (k % 5 == 3) & ((j + k) % 9 == 4)
    train = ~test
    anchors = Anchors(tags, ground, roof, sky) if ground else None
    j1, k1, xy1 = j[train], k[train], xy[train]
    c, r, f = c0.copy(), r0.copy(), f0.copy()
    # Rotation increments act on sensor axes. Priors are weak relative
    # to measured residuals; radial and tangential terms are normalized.
    scale = np.r_[
        np.tile([7, 9, 4, 0.009, 0.009, 0.013], n),
        [29, 13, 14, 0.014, 0.022, 0.0015, 0.0015],
    ]
    if free < 1:
        scale[-4:] = 1e-7
    if free < 0:
        scale[-LENS:] = 1e-7
    print(
        tag,
        len(k),
        int(test.sum()),
        int(terrain.train.sum()),
        int((terrain.good & terrain.hold).sum()),
        flush=True,
    )
    rows = []
    for i in range(rounds + 1):
        pred, dx, dc = project(r, c, x, f, j1, k1, True)
        ev = pred - xy1
        d, u = terrain.sample(x)
        dtest = project(r, c, x, f, j[test], k[test], False) - xy[test]
        stats = np.r_[
            np.percentile(np.linalg.norm(ev, axis=1), [50, 90]),
            np.percentile(np.linalg.norm(dtest, axis=1), [50, 90]),
            np.percentile(abs(d[terrain.hold & terrain.good]), [50, 90]),
            np.median(abs(d[terrain.hold & terrain.good & (x[:, 2] > 260)])),
        ]
        print(i, stats.round(3), f.round(6), flush=True)
        rows.append({"i": i, "residuals": stats.tolist(), "lens": f.tolist()})
        if i == rounds:
            break
        pose = np.c_[c - c0, Rotation.from_matrix(r @ r0.swapaxes(1, 2)).as_rotvec()]
        diff = np.r_[pose.ravel(), f - f0]
        o = np.sum(ev * ev, 1)
        pixel = 0.52
        t = 1.0 / pixel / (1 + o / 1.35**2) ** 0.25
        w = (
            terrain.train
            / (sigma * sigma)
            / np.sqrt(1 + (d / (0.8 + 0.65 * max(0, 3 - i))) ** 2)
        )
        t2 = t[:, None, None]
        change, delta = solve(
            j1,
            k1,
            dx * t2,
            dc * t2,
            ev * t[:, None],
            n,
            x,
            u,
            d,
            w,
            diff,
            1 / scale**2,
            max(1.0e-11, 1.0e-6 * (0.24**i)),
            anchors.blocks(c, r, f) if anchors else None,
        )
        cd = change[:-LENS].reshape(n, EYE)
        c += cd[:, :3]
        r = Rotation.from_rotvec(cd[:, 3:]).as_matrix() @ r
        f += change[-LENS:]
        # Avoid moving weakly triangulated distant tracks to infinity.
        x += (
            delta
            * np.minimum(1, (40 / np.maximum(0.001, np.linalg.norm(delta, axis=1))))[
                :, None
            ]
        )
    np.savez(W / (tag + ".npz"), eyes=c, r=r, lens=f, x=x, tags=tags)
    (W / (tag + ".json")).write_text(json.dumps(rows, indent=1) + "\n")


def basis32():
    from hashlib import sha256

    from geo import ROOT

    a = ROOT / "web/iceland"
    m = json.loads(Path(__file__).with_name("grid.json").read_bytes())
    assert sha256((a / "relief.json").read_bytes()).hexdigest() == m["relief"]
    found = {q["kind"]: q for q in json.loads((a / "detail.json").read_bytes())}
    layers = []
    for kind, digest in m["layers"].items():
        blob = found[kind]
        value = json.dumps(blob, sort_keys=True, separators=(",", ":")).encode()
        assert sha256(value).hexdigest() == digest
        layers.append(blob)
    terrain = Ground()
    terrain.details(layers)
    return terrain


if __name__ == "__main__":
    import argparse

    p = argparse.ArgumentParser()
    p.add_argument("label")
    p.add_argument("--iterations", default=11, type=int)
    p.add_argument("--sigma", default=0.83, type=float)
    p.add_argument("--free", default=1, type=int)
    p.add_argument("--ground", default=0.0, type=float)
    p.add_argument("--roof", default=0.0, type=float)
    p.add_argument("--sky", default=0.0, type=float)
    args = p.parse_args()
    adjust(
        args.label,
        args.iterations,
        args.sigma,
        args.free,
        args.ground,
        args.roof,
        args.sky,
    )
