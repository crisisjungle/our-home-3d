"""Search in the easting direction with and without local image registration."""

import cv2
import numpy as np
from projection import G, contacts, east_strip, ptab, save, shifts
from scipy.ndimage import gaussian_filter, uniform_filter


def section(key, p, align):
    src, P = ptab(key)
    dz = shifts[key] if align else 0.0
    p = p.copy()
    p[:, :, 2] += dz
    src = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY)
    P = P.astype("f")
    num = p @ P[:, :3].T + P[:, 3]
    K = np.arange(-6.5, 6.51, 0.5, dtype="f")
    stack = []
    for dx in K:
        uv = num + P[:, 0] * dx
        xy = uv[:, :, :2] / uv[:, :, 2:]
        img = cv2.remap(src, xy - 0.5, None, cv2.INTER_CUBIC)
        stack.append(np.log(10.0 + img.astype("f")))
    return np.stack(stack), K


def correlate(qa, qb, scale):
    def gl(a):
        u = gaussian_filter(a, (0, 0.33 * scale, 0.58 * scale))
        return u - gaussian_filter(a, (0, 4.0 * scale, 5.2 * scale))

    def corr(a, b):
        def box(x):
            return uniform_filter(x, (1, round(scale * 5) + 1, round(scale * 9) + 1))

        ma, mb = box(a), box(b)
        aa = np.maximum(0.00006, box(a * a) - ma**2)
        bb = np.maximum(0.00006, box(b * b) - mb**2)
        return (box(a * b) - ma * mb) / np.sqrt(aa * bb)

    a, b = gl(qa), gl(qb)
    dx, dy = np.gradient(a, axis=(1, 2))
    ux, uy = np.gradient(b, axis=(1, 2))
    return 0.69 * corr(a, b) + 0.17 * corr(dx, ux) + 0.14 * corr(dy, uy)


def scan(align):
    s = 2
    p, _good = east_strip(1040, 1310, 126, 164, s)
    e, n, h = p.transpose(2, 0, 1)
    planes = {}
    for k in ("bay97", "bay166", "bay170", "bay168", "bay172"):
        planes[k], shifts = section(k, p, align)
    data = {}
    i, j = np.indices(h.shape)
    costs = []
    for a, b in [
        ("bay97", "bay166"),
        ("bay97", "bay170"),
        ("bay97", "bay168"),
        ("bay97", "bay172"),
    ]:
        cost = correlate(planes[a], planes[b], s)
        costs.append(cost)
    for m, c in enumerate(costs):
        print(["97/166", "97/170", "97/168", "97/172"][m])
        for code, n0, n1, z0, r in contacts:
            sel = (n > n0) & (n < n1) & (abs(h - z0 - r * (n - n0)) < 1.7)
            cc = c[:, sel].mean(axis=1)
            k = np.argmax(cc)
            print(
                code,
                round(float(cc.max()), 3),
                round(float(cc[13]), 3),
                float(shifts[k]),
                end=" | ",
            )
        print()
    cc = 0.5 * costs[0] + 0.5 * costs[1]
    hold = 0.5 * costs[2] + 0.5 * costs[3]

    def best(c):
        ix = np.argmax(c, axis=0)
        best = c[ix, i, j]
        alt = np.max(
            np.where(abs(shifts[:, None, None] - shifts[ix]) >= 2.0, c, -1.0), axis=0
        )
        return shifts[ix], best, best - alt

    u, x, d = best(cc)
    v, _y, _delta = best(hold)
    fine = (x > 0.58) & (d > 0.035) & (abs(u) < 5.8)
    for code, n0, n1, z0, r in contacts:
        deltaH = h - z0 - r * (n - n0)
        sel = (n > n0) & (n < n1) & (abs(deltaH) < 1.7)
        q = sel & fine
        diff = G.height(e + u, n) - h

        def stats(t):
            return (
                np.round(np.percentile(t, [10, 25, 50, 75, 90]), 3).tolist()
                if len(t)
                else []
            )

        data[code] = {
            "total": int(sel.sum()),
            "selected": int(q.sum()),
            "delta_e": stats(u[q]),
            "delta_h": stats(diff[q]),
            "holdout": stats(v[q]),
            "fit": stats(x[q]),
            "base": stats(cc[13][q]),
        }
        print(code, data[code])
    save("contact-rect.json" if align else "contact-report.json", data)
