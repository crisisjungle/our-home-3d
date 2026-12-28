"""Independent north window view, Sony DSLR-A200, 28 mm. Keep this
photograph independent of both stone and glazing textures."""

from hashlib import sha256

import numpy as np
from scipy.optimize import least_squares

from common import SILL, WORK, absolute, camera, loc, plate, save, stats


def measure(code=21):
    from calibrate import obsFor, pairs, reports
    from measure import flat, project, unproject

    img = plate(code)
    h, w = img.shape[:2]
    a, b = [], []
    for q in 64, 40:
        _, u, v = pairs(loc(q), loc(code), 2180, 2110, 0.756, 12)
        pts = unproject(camera(q), u * plate(q).shape[1] - 0.5)
        keep = (np.abs(pts[:, 0]) < 4.65) & (pts[:, 1] > 0.02) & (pts[:, 1] < 18.98)
        a.extend(pts[keep])
        b.extend(v[keep] * w - 0.5)
    a, b = np.asarray(a), np.asarray(b)
    initial = np.r_[8.9, 1.587 - SILL, 12.0, 0.637, 0.545, -0.033, w * 1.78, w * 0.5, h * 0.5, -0.01]
    sd = np.r_[4.0, 0.198, 4.0, 0.24, 0.184, 0.113, w * 0.183, w * 0.072, h * 0.096, 0.04]
    mask = np.arange(len(a)) % 5 != 1

    def residual(x):
        return np.r_[((project(x, a[mask]) - b[mask]) / 2.02).ravel(), (x - initial) / sd]

    opt = least_squares(residual, initial, loss="soft_l1", x_scale="jac").x
    print(code, len(a), opt.round(3))
    _, checks = obsFor(opt, img)
    keep = (checks[:, 0] == 0) | (checks[:, 2] > 0)
    chk = checks[keep]

    def errors(x):
        q = flat(chk[:, 1:3])
        dep = np.where(chk[:, 0] == 1, 0.032, np.where(chk[:, 1] % 2 == 1, 0.035, 0.042))
        return np.sum((project(x, q, dep) - chk[:, 5:7]) * chk[:, 7:9], axis=1)

    pixels = np.linalg.norm(project(opt, a) - b, axis=1)
    profile = stats(errors(opt))
    print("profiles", profile, "features", reports(pixels, mask))
    return {
        "camera": opt.round(10).tolist(),
        "eye": absolute(opt[:3]).round(4).tolist(),
        "features": reports(pixels, mask),
        "profiles": profile.tolist(),
    }


if __name__ == "__main__":
    p = measure()
    save("cameras", {21: p})
    save(
        "photographs",
        {
            21: {
                "author": "Spens03 · 2012",
                "license": "CC BY-SA 3.0",
                "file": "milan/" + loc(21),
                "size": list(plate(21).shape[:2][::-1]),
                "page": "https://commons.wikimedia.org/wiki/File:Duomo_In_S16.jpg",
                "url": "https://upload.wikimedia.org/wikipedia/commons/f/f5/Duomo_In_S16.jpg",
                "sha256": sha256((WORK / loc(21)).read_bytes()).hexdigest(),
            }
        },
    )
