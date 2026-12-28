"""World-space cloud archive. Axes are west, up, north, in kilometres."""

import base64
import json
import zlib

import numpy as np
from scipy.ndimage import map_coordinates, shift

from sight29 import ROOT as R

sun = np.array(json.loads((R / "web/iceland/summer.json").read_bytes())["sun"])

# The preset keeps the sun direction of the original clear-summer scene.
S = np.array([124, 43, 190], int)
L = np.array([0.016, 1.185, -7.10])
D = np.array([0.054, 0.046, 0.059])
H = L + S * D


def smooth(t, l=0, r=1):
    t = np.clip((t - l) / (r - l), 0, 1)
    return t * t * (3 - 2 * t)


class Work:
    def __init__(self):
        self.rng = np.random.default_rng(173175)
        q = [np.float32(c + (np.arange(n) + 0.5) * d) for n, c, d in zip(S, L, D)]
        self.x, self.y, self.z = np.broadcast_arrays(
            q[0][None, None, :], q[1][None, :, None], q[2][:, None, None]
        )

    def noise(self, step, shred=0.78):
        x, y, z = self.x, self.y, self.z
        # Successive levels use their own rotations, periods and anisotropy.
        phi = self.rng.uniform(-1.2, 1.2)
        u, v = np.cos(phi).astype("f"), np.sin(phi).astype("f")
        coords = np.array(
            [
                (z * u + x * v) / step,
                (y - 0.046 * x - 0.062 * z) / (shred * step),
                (x * u - z * v) / step,
            ],
            "f",
        )
        raw = self.rng.standard_normal((104, 72, 88), dtype="f")
        val = map_coordinates(raw, coords, order=1, mode="grid-wrap")
        return (val - val.mean()) / val.std()

    def shape(self):
        x, y, z = self.x, self.y, self.z
        a, b, c, d, t = [
            self.noise(k, shred)
            for k, shred in [
                (1.19, 0.55),
                (0.55, 0.69),
                (0.278, 0.63),
                (0.116, 0.68),
                (0.061, 0.77),
            ]
        ]

        def dome(xc, yc, zc, rx, ry, rz, s=0.0, tilt=0.0):
            q = x - xc
            return 1 - (
                (q / rx) ** 2
                + ((y - yc - q * tilt) / ry) ** 2
                + ((z - zc - s * q) / rz) ** 2
            )

        # A high inland tower and two outlying shoulders form the broken
        # cumulus visible from opposite sides of the peninsula.
        bulk = np.maximum.reduce(
            [
                dome(1.749, 1.832, -4.062, 1.441, 0.687, 2.426, 0.21, -0.08),
                dome(1.376, 1.715, -4.78, 1.12, 0.441, 1.43, 0.17, 0.13),
                dome(2.352, 2.057, -3.508, 1.374, 0.685, 1.48, 0.29, -0.134),
                dome(2.844, 2.018, 0.548, 1.546, 0.655, 1.509, 0.31, -0.04),
                dome(3.327, 1.727, 2.184, 0.994, 0.368, 0.799, 0.21, -0.17),
                dome(4.746, 1.512, 2.476, 0.726, 0.236, 0.746, 0.41, -0.214),
                dome(2.32, 2.051, -0.557, 1.74, 0.712, 1.59, 0.19, -0.06),
                dome(1.923, 2.087, 0.202, 1.094, 0.642, 0.736, 0.27, 0.01),
                dome(3.677, 1.877, -0.278, 1.62, 0.610, 2.17, 0.18, -0.07),
                dome(3.46, 1.921, -2.15, 1.49, 0.587, 1.26, 0.04, 0.0),
                dome(2.395, 1.985, -2.396, 1.22, 0.728, 1.021, 0.01, -0.03),
                dome(3.948, 1.891, 1.318, 1.491, 0.548, 1.166, 0.18, -0.105),
                dome(4.107, 1.773, 2.174, 0.92, 0.426, 0.792, 0.40, -0.16),
                dome(3.197, 1.864, 2.017, 0.693, 0.353, 0.58, 0.53, -0.21),
                dome(2.614, 1.870, 1.818, 0.798, 0.268, 0.327, 0.44, -0.15) - 0.38,
                dome(3.641, 2.015, 2.414, 0.365, 0.213, 0.19, 0.49, -0.24) - 0.38,
                dome(2.72, 2.171, 2.578, 0.379, 0.187, 0.157, 0.37, -0.139) - 0.63,
            ]
        )
        w = 0.169 * a + 0.203 * b + 0.167 * c + 0.126 * d + 0.055 * t
        bulk += w * (1.113 + 0.13 * a) - 0.51 * smooth(z, 0.07, 1.29) * smooth(
            y, 1.68, 2.31
        )
        env = np.ones_like(bulk)
        for lo, hi, dim in zip(L, H, (x, y, z)):
            env *= smooth(dim, lo + 0.021, lo + 0.152) * smooth(
                dim, hi - 0.021, hi - 0.187
            )
        density = (
            smooth(bulk, -0.083, 0.796)
            * env
            * np.clip(0.744 + 0.14 * a + 0.135 * b + 0.131 * c + 0.128 * d, 0.16, 1.0)
        )
        from fit29 import fit

        limit = env * np.clip(
            0.624 + 0.196 * a + 0.182 * b + 0.179 * c + 0.095 * d, 0.16, 1.0
        )
        return fit(np.float32(4.47 * density), limit, L, D, S)

    def sun(self, dens):
        up = np.cumsum(dens[:, ::-1, :], 1)[:, ::-1, :] * D[1]
        tau = np.zeros_like(dens)
        for j in range(S[1] - 2, -1, -1):
            dz, dx = sun[[2, 0]] / sun[1] * D[1] / D[[2, 0]]
            tau[:, j, :] = shift(
                tau[:, j + 1, :] + dens[:, j + 1, :] * D[1] / sun[1],
                [-dz, -dx],
                order=1,
                mode="constant",
            )
        # Fit only broad irradiance lobes in the optically opaque parts, with
        # the top and low sun paths still integrated in the volume itself.
        skylight = (
            0.068 + 0.099 * np.exp(-up * 0.785) + 0.236 * smooth(self.y, 1.323, 2.247)
        )
        direct = 0.238 * np.exp(-tau * 0.53)
        inland = 0.442 * smooth(self.x, 3.436, 1.616) + 0.036 * smooth(
            self.x, 2.32, 0.898
        )
        flank = 0.273 * smooth(self.z, 0.077, -1.312) + 0.346 * smooth(
            self.z, 2.064, 2.515
        )
        opening = 0.059 * smooth(self.z, 0.31, 1.405) * smooth(self.x, 3.75, 2.09)
        flank += 0.089 * smooth(self.z, 2.014, 2.279) * smooth(self.x, 3.08, 3.51)
        flank -= (
            0.115
            * smooth(self.z, -0.83, 0.39)
            * (1.0 - smooth(self.z, 1.28, 1.993))
            * smooth(self.x, 2.72, 3.9)
        )
        flank += (
            0.082
            * smooth(self.z, 1.027, 1.75)
            * smooth(self.y, 1.44, 1.89)
            * (1.0 - smooth(self.z, 1.941, 2.423))
        )
        flank -= 0.218 * smooth(self.z, 1.862, 2.391) * smooth(self.y, 1.547, 1.821)
        s = (
            skylight
            + direct
            + inland
            + flank
            - opening
            + 0.039 * smooth(dens, 0.49, 3.2)
        )
        s = np.maximum(0.067, 0.452 + 1.204 * (s - 0.44))
        s = np.minimum(0.92, s - 0.726 * np.maximum(s - 0.818, 0.0))
        return s

    def encode(self, folder):
        dens = self.shape()
        emiss = self.sun(dens)
        # Four bits each for extinction and the source function. Interpolate
        # premultiplied density in the runtime, after expanding these nibbles.
        d = np.uint8(np.clip(np.rint(dens * (15.0 / 4.47)), 0, 15))
        light = np.uint8(np.where(d > 0, np.clip(np.rint(emiss * 15.0), 0, 15), 0))
        bytes = d + 16 * light
        data = base64.b64encode(zlib.compress(bytes.tobytes(), 9)).decode()
        print(
            S,
            H,
            "MB",
            bytes.size / 1.0e6,
            "encoded kB",
            len(data) / 1.0e3,
            "opaque%",
            100 * np.mean(dens > 1),
        )
        obj = {
            "size": S.tolist(),
            "lower": L.tolist(),
            "upper": H.tolist(),
            "density": 4.47,
            "data": data,
        }
        from shade29 import projected

        shadow = projected(obj)
        obj["shadow"] = base64.b64encode(zlib.compress(shadow.tobytes(), 9)).decode()
        (folder / "cumulus.json").write_text(
            json.dumps(obj, separators=(",", ":")) + "\n"
        )
