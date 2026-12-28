"""Interpolate only the dry slope and exposed rock above the north pool.

Preserve the native 0.5 m lattice, footpath grade and its posts. Two finer
surveys are indexed in (east, north + slope * (height - offset)). Oblique
depth supports overhangs. Neither survey is tied to a viewing direction.
"""

import base64
import os
import zlib
from pathlib import Path

import numpy as np
from depth import triangle_depth
from landing19.check import planes
from peat_match import WORK as CLOUD
from peat_mesh import smooth
from scipy.ndimage import (
    binary_dilation,
    map_coordinates,
    maximum_filter,
    minimum_filter,
)
from scipy.ndimage import gaussian_filter as blur

HERE = Path(__file__).resolve().parent
BASE = Path(os.environ.get("SCARP_ROOT", HERE.parents[3]))
TMP = Path(os.environ.get("SCARP_WORK", "work/scarp20"))

DEST = Path(os.environ.get("SCARP_RQ", TMP / "out"))


def read_scene(folder=TMP, keys="REKD"):
    n, e = np.mgrid[100:-20.001:-0.5, -6:97.001:0.5]
    z = np.fromfile(folder / "surface.bin", "f").reshape(n.shape)
    p = np.stack([e, n, z], 2).astype("f")
    g = {
        "T": np.stack(
            [p[:-1, :-1], p[1:, :-1], p[:-1, 1:], p[1:, 1:], p[:-1, 1:], p[1:, :-1]], 2
        ).reshape(-1, 3, 3)
    }
    for key in keys:
        r = np.fromfile(folder / (key + ".bin"), "f").reshape(-1, 3, 3)
        if len(r):
            g[key] = r
    return g, p


def encode(x):
    return base64.b64encode(zlib.compress(x.tobytes(), 9)).decode()


def cast(g, keys, e, t, dx, dt, w, h, slope=0, offset=0):
    z = np.full((h, w), 1e6, "f")
    m = np.eye(3, 4)
    for key in keys:
        p = g[key].copy()
        q = 30 - p[:, :, 2]
        p[:, :, 0] = ((p[:, :, 0] - e) / dx + 0.5) * q
        p[:, :, 1] = ((p[:, :, 1] + slope * (p[:, :, 2] - offset) - t) / dt + 0.5) * q
        p[:, :, 2] = q
        triangle_depth(p, m, w, h, z)
    return 30 - z


def tris(grid, mask):
    p = np.stack(
        [grid[:-1, :-1], grid[:-1, 1:], grid[1:, :-1], grid[1:, 1:], grid[1:, :-1], grid[:-1, 1:]],
        2,
    )
    return p[mask].reshape(-1, 3, 3)


def frost(x, s=1.0):
    return blur(x, s, mode="nearest")


def blend(x, y, m):
    return x + (y - x) * m


class Survey:
    def __init__(self, e, t, dx, dt, nx, ny, slope, offset, tag):
        self.e = e
        self.t = t
        self.dx = dx
        self.dt = dt
        self.slope = slope
        self.offset = offset
        self.nx = nx
        self.ny = ny
        self.tag = tag
        self.E, self.T = np.meshgrid(e + dx * np.arange(nx), t + dt * np.arange(ny))

    def ray(self, g, keys):
        return cast(
            g, keys, self.e, self.t, self.dx, self.dt, self.nx, self.ny, self.slope, self.offset
        )

    def locate(self, h):
        return self.T - self.slope * (h - self.offset)

    def sample(self, g, e, t):
        return map_coordinates(
            g, [(t - self.t) / self.dt, (e - self.e) / self.dx], order=1, mode="nearest"
        )

    def solve(self, d, prior):
        e, n, z, w = d[:, :4].T
        t = n + self.slope * (z - self.offset)
        i = np.rint((e - self.e) / self.dx).astype("i")
        j = np.rint((t - self.t) / self.dt).astype("i")
        ok = (i >= 0) & (i < self.nx) & (j >= 0) & (j < self.ny) & (w > 0.018)
        i, j, e, n, z, w, t = [x[ok] for x in (i, j, e, n, z, w, t)]
        delta = z - self.sample(prior, e, t)
        # Separate the stable dark crags from the collapsed edge that has
        # retreated since the original 0.5 m survey.
        limit = 0.41 + 0.215 * smooth(17.46, 22.05, e)
        rel = abs(delta) / limit
        weight = w * np.exp(-(rel**4))
        mask = rel < 1.15
        print(self.tag, "candidates", len(i), "accepted", mask.sum(), flush=True)

        def hist(v, x, y):
            a = np.zeros(prior.shape, "f")
            np.add.at(a, (j, i), v)
            return frost(a, (y / self.dt, x / self.dx))

        u = np.zeros_like(prior)
        gain = weight
        for a, b, sigma in [
            (0.54, 0.63, 0.20),
            (0.224, 0.28, 0.146),
            (0.139, 0.17, 0.091),
            (0.082, 0.12, 0.068),
            (0.043, 0.069, 0.042),
            (0.028, 0.058, 0.036),
        ]:
            mass = hist(gain, a, b)
            filt = hist(gain * delta, a, b) / (mass + 0.00002)
            conf = smooth(0.003, 0.061, mass)
            u = blend(u, filt, conf)
            dev = delta - self.sample(u, e, t)
            gain = weight * np.exp(-((abs(dev) / sigma) ** 1.47))
        # Bring back large features only if the fine-scale observations agree.
        for a in (0.037, 0.031):
            r = delta - self.sample(u, e, t)
            q = weight * np.exp(-((abs(r) / 0.069) ** 1.41))
            u += 0.71 * hist(q * r, a, a * 1.34) / (hist(q, a, a * 1.34) + 0.032)
        stats = mask & (weight > 0.095)
        print(
            "internal |predicted - measured| p50/p90",
            np.quantile(abs(delta - self.sample(u, e, t))[stats], [0.5, 0.9]).round(4),
        )
        self.support = mass
        return u

    def build(self, g, native, d):
        surface = self.ray(g, "TE")
        road = self.ray(g, "D")
        ground = self.ray(g, "T")
        assert ground.min() > 0
        prior = frost(surface, 1.14)
        delta = self.solve(d, prior)
        solved = prior + delta
        e = self.E
        n = self.locate(ground)
        hit = self.locate(solved)
        variation = (
            0.176 * np.sin(hit * 2.15 + 0.61 * e)
            + 0.163 * np.sin(0.325 * hit + e)
            + 0.087 * np.sin(5.92 * hit + 1.07 * e)
        )
        wick = np.interp(
            e,
            [
                5.5,
                6.5,
                7.6,
                8.95,
                10.6,
                12.0,
                13.7,
                15.5,
                17.8,
                20.6,
                22.3,
                23.21,
                24.56,
                25.6,
                27.19,
                30.65,
            ],
            [
                21.37,
                21.66,
                22.11,
                22.58,
                23.04,
                23.29,
                23.67,
                24.08,
                24.56,
                24.87,
                25.16,
                22.92,
                19.94,
                18.3,
                16.14,
                14.3,
            ],
        )
        toe = np.interp(
            e,
            [
                5.35,
                6.18,
                7.72,
                9.9,
                11.5,
                13.6,
                15.02,
                15.71,
                16.61,
                17.54,
                18.36,
                19.84,
                22.75,
                24.61,
                26.95,
                30.9,
            ],
            [
                18.07,
                16.81,
                15.69,
                14.16,
                14.09,
                14.01,
                14.21,
                13.66,
                11.79,
                10.92,
                9.82,
                8.21,
                7.45,
                7.12,
                8.83,
                9.38,
            ],
        )
        east = smooth(21.71, 24.61, e)
        old = self.locate(surface)
        lip = old + variation * (0.06 + east * 0.43)
        zone = smooth(5.61, 6.51, e + 0.41 * variation) * smooth(31.64, 27.28, e + 0.91 * variation)
        zone *= smooth(toe, toe + 1.71, old + 0.76 * variation)
        zone *= smooth(wick + 0.03, wick - 0.43 - east * 1.94, lip)
        zone *= smooth(10.96, 11.22, surface)
        zone *= 1.0 - smooth(0.02, 0.28, maximum_filter((road > 0).astype("f"), 3))
        bump = 0.043 + 0.017 * smooth(17.13, 18.54, surface)
        lift = 0.44 + 0.287 * smooth(17.97, 22.97, e)
        zone = minimum_filter(frost(zone, 0.83), 3)
        # The two patches are cut from the original surface. Surround every
        # exposed transition with a hidden rim embedded inside solid ground.
        strict = minimum_filter((road <= 0), 3)
        zone *= strict
        zone[[0, -1]] = 0
        zone[:, [0, -1]] = 0
        low = frost(surface, 0.65)
        # A small separation prevents coplanar triangles on the shared grade.
        out = surface + bump + np.maximum(-0.013, np.minimum(solved - low - bump * 0.32, lift))
        # A few boulder caps and their flight heights were independently
        # measured before this refinement. Fit around them while retaining
        # their original crowns and contact below the new fractured skin.
        rock = self.ray(g, "RK")
        inc = np.maximum(0.0, rock + 0.022 - out)
        separate = smooth(14.15, 14.95, e) * smooth(16.27, 17.05, surface)
        rough = maximum_filter(inc, 3)
        large = frost(maximum_filter(inc, (9, 8)), (5.87, 5.35))
        mask = np.maximum(0.978 * rough, blend(frost(rough, (1.31, 1.17)), large, separate))
        mask *= np.maximum(
            smooth(6.38, 7.13, e) * smooth(16.0, 17.0, surface), smooth(20.24, 21.4, e)
        )
        cap = smooth(wick - 1.06, wick - 0.12, n) * smooth(0.5, 0.92, zone) * (1.0 - east)
        ramp = frost(surface, (2.35, 1.15)) + 0.038
        out = blend(out, ramp, 0.67 * cap)
        # Reduce inferred relief toward the eastern grass margin where the
        # bank has moved since the original survey. Make a gradual transition
        # back to the local ground and retain the shape of the lone blocks.
        out = blend(surface + bump, out, smooth(30.3, 26.42, e + 0.61 * variation))
        out = blend(
            surface + bump, out, 1.0 - smooth(22.11, 24.62, e) * smooth(16.74, 18.42, surface)
        )
        out += mask
        out = frost(out, (0.53, 0.51))
        out = blend(surface - 0.084, out, smooth(0.034, 0.75, zone))
        active = zone > 0.006
        active = binary_dilation(active, iterations=2)
        active[[0, -1]] = False
        active[:, [0, -1]] = False
        # Quantise before fitting colours or computing the flight envelope.
        unit = 0.001
        self.dz = np.rint((out - self.offset) / unit).astype("<i2")
        self.dz[~active] = -32768
        self.unit = unit
        z = self.offset + np.rint((out - self.offset) / unit) * unit
        self.mesh = np.stack([e, self.locate(z), z], 2).astype("f")
        self.active = active
        self.cells = active[:-1, :-1] & active[1:, :-1] & active[:-1, 1:] & active[1:, 1:]
        self.faces = tris(self.mesh, self.cells)
        self.zone = zone.astype("f")
        self.raiseBy = (z - ground).astype("f")
        print(
            self.tag,
            "triangles",
            len(self.faces),
            "extent",
            self.faces.min((0, 1)).round(2),
            self.faces.max((0, 1)).round(2),
            "above",
            np.quantile((z - surface)[zone > 0.85], [0.05, 0.5, 0.95, 1]).round(3),
        )
        np.savez(
            TMP / (self.tag + ".npz"),
            mesh=self.mesh,
            zone=self.zone,
            active=active,
            dz=self.dz,
            support=self.support,
            base=ground,
            observed=solved,
            surface=surface,
        )

    def load(self):
        x = np.load(TMP / (self.tag + ".npz"))
        self.mesh = x["mesh"]
        self.zone = x["zone"]
        self.dz = x["dz"]
        self.active = x["active"]
        active = self.active
        self.cells = active[:-1, :-1] & active[1:, :-1] & active[:-1, 1:] & active[1:, 1:]
        self.faces = tris(self.mesh, self.cells)
        self.unit = 0.001
        self.support = x["support"]

    def pack(self):
        attr = {
            key: getattr(self, key)
            for key in ["tag", "e", "t", "dx", "dt", "nx", "ny", "slope", "offset", "unit"]
        }
        h = np.diff(self.dz, axis=1, prepend=np.zeros((self.ny, 1), "<i2")).astype("<i2")
        return {**attr, "profile": encode(h)}


class Apron(Survey):
    def build(self, g, native, d):
        # Only the dry interior. Keep the original lattice and render a
        # centimetre-scale gravel cover over the mapped path and alluvium.
        e, n = self.E, self.T
        path = np.interp(
            e,
            [18.1, 19.2, 19.97, 20.76, 21.44, 22.43, 23.7, 25.9],
            [-4.48, -4.04, -3.83, -3.95, -3.18, -2.19, -2.08, -1.73],
        )
        toe = np.interp(
            e, [18.2, 19.36, 21.09, 22.81, 24.25, 26.4], [6.35, 4.95, 3.62, 2.63, 2.29, 2.15]
        )
        top = np.interp(e, [18.2, 19.11, 20.83, 24.01, 26.4], [9.72, 9.37, 8.38, 7.44, 8.88])
        spread = abs(n - path) + 0.082 * np.sin(e * 4.35 + 0.19 * n)
        track = smooth(1.588, 0.676, spread) * smooth(18.56, 19.64, e) * smooth(25.56, 24.62, e)
        track *= smooth(-4.78, -4.1, n)
        gravel = smooth(18.61, 19.72, e) * smooth(26.55, 25.43, e)
        gravel *= smooth(toe, toe + 1.16, n + 0.14 * np.sin(e * 4.27)) * smooth(top, top - 1.04, n)
        z = planes(native, e, n)
        self.zone = zone = np.maximum(track, gravel).astype("f")
        # Cut a wavy rim into solid soil, including in the drainage swales.
        off = np.minimum(
            0.042,
            0.027 + 0.009 * np.cos(0.75 * n + 2.85 * e) + 0.007 * np.sin(14.7 * n + 17.23 * e),
        )
        dz = blend(-0.069, off, smooth(0.013, 0.54, zone))
        active = binary_dilation(zone > 0.006, iterations=2)
        active[[0, -1]] = False
        active[:, [0, -1]] = False
        self.unit = 0.001
        self.dz = np.rint((z + dz - self.offset) / self.unit).astype("<i2")
        self.mesh = np.stack([e, n, self.dz * self.unit + self.offset], 2).astype("f")
        self.dz[~active] = -32768
        self.active = active
        self.cells = active[:-1, :-1] & active[1:, :-1] & active[:-1, 1:] & active[1:, 1:]
        self.faces = tris(self.mesh, self.cells)
        np.savez(
            TMP / (self.tag + ".npz"),
            mesh=self.mesh,
            zone=self.zone,
            active=active,
            dz=self.dz,
            support=self.zone,
            base=z,
        )
        print(self.tag, len(self.faces), "triangles")


def surveys():
    return [
        Survey(5.38, 6.37, 0.053, 0.082, 501, 474, 1.9, 11.0, "bank"),
        Apron(18.34, -4.97, 0.052, 0.052, 161, 278, 0.0, 11.0, "interior"),
    ]


if __name__ == "__main__":
    g, native = read_scene()
    d = np.load(CLOUD / "surface.npy", mmap_mode="r")
    for s in surveys():
        s.build(g, native, d)
