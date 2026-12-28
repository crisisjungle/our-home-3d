"""Compare mapped Route 54 against the ArcticDEM crown and independent road image traces."""

import numpy as np
import rasterio
from rasterio.warp import transform

from core30 import LOCAL, G, R, project, projection, read

ways = {i[0]: (i[1], np.array(i[2])) for i in read(R / "web/iceland/map.json")["roads"]}


def inproj(e, n, name="arctic2.tif"):
    with rasterio.open(name) as im:
        x, y = transform(LOCAL, im.crs, e.ravel(), n.ravel())
        vals = np.array([r[0] for r in im.sample(zip(x, y))]).reshape(e.shape)
        if name == "arctic2.tif":
            vals -= 63.92
        return vals


from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares

# Middle of the asphalt at sampled image columns. The first photograph
# faces diagonally across the roadway, the second looks along the coast.
image_rise = {
    "native174": [
        [0, 632],
        [103, 629],
        [210, 626],
        [305, 622],
        [416, 618],
        [517, 615],
        [625, 610],
        [726, 607],
        [829, 604],
        [932, 601],
        [1036, 598],
        [1140, 595],
        [1245, 591],
    ],
    "native173": [
        [0, 670],
        [100, 666],
        [194, 661],
        [295, 655],
        [397, 652],
        [460, 648],
        [483, 646],
    ],
}


def grade(k, e, h):
    r = ways[372165162][1]
    n = np.interp(e, *r.T)
    p = projection(int(k[-3:]))
    use = e < 1292
    u, v = project(p, np.c_[e, n, h + 0.092][use]).T
    t = np.array(image_rise[k])
    return np.interp(t[:, 0], u[::-1], v[::-1]) - t[:, 1]


def profile():
    r = ways[372165162][1]
    e = np.arange(1120, 1361, dtype=float)
    z = np.interp(e, *r.T)
    h = G.height(e, z)
    n = z + np.array([-2.0, 0.0, 2.0])[:, None]
    pgc = gaussian_filter1d(np.median(inproj(e + 0 * n, n), 0), 3.0) - 0.73
    is10 = gaussian_filter1d(np.median(inproj(e + 0 * n, n, "is10.tif"), 0), 3.0)
    u = np.arange(1120, 1361, 10)

    def error(v):
        y = PchipInterpolator(u, v)(e)
        out = [(y - pgc) * 0.96, (y - is10) * 0.42, 147 * np.diff(v, 2) * 0.131]
        for k in image_rise:
            out.append(grade(k, e, y) * 0.126)
        return np.concatenate(out)

    final = least_squares(error, np.interp(u, e, pgc), loss="soft_l1", f_scale=0.63)
    y = PchipInterpolator(u, final.x)(e)
    for k in image_rise:
        print(
            k,
            "old",
            grade(k, e, h).round(1),
            "PGC",
            grade(k, e, pgc).round(1),
            "new",
            grade(k, e, y).round(1),
        )
    for a, b, c, d, f in zip(e[::10], h[::10], pgc[::10], is10[::10], final.x):
        print(*np.round([a, b, c, d, f], 2))
    print(",".join(map(str, final.x.round(3))))
    print("left max diff", max(abs(y - h)), max(abs(np.diff(y))))
    return u, final.x


if __name__ == "__main__":
    profile()
