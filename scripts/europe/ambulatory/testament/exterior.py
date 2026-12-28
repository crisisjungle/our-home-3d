"""Exterior control at the northern apse bay. The reversal of the
survey sheet is geometrical only. No glass colour comes from this side.
The marked heart tips are read on the initial 77 px/m plate, then
re-fitted at full precision along with the posts and the transoms.
"""

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares

from calibrate import pairs
from measure import PITCH, QA, STEP, homogeneous, image, stats, write


def H54():
    uv = np.array([[109, 1038], [630, 1038], [591, 492], [151, 493]], float)
    R = cv.getPerspectiveTransform(
        np.float32([[0, 0], [12, 0], [12, 10], [0, 10]]), np.float32(uv) * 1920.0 / 745.0
    )
    return R


def elevation(H, im, name="wide", ppu=78, upper=23.70, base=0, gain=0.68, mirror=False, sz=10, step=1.2):
    q, r = np.meshgrid(
        (np.arange(round(ppu * sz)) + 0.5 - ppu * sz / 2) / ppu,
        upper - (np.arange(round(ppu * (upper - base))) + 0.5) / ppu,
    )
    pix = homogeneous(H, np.stack([6 + q / PITCH * (-1 if mirror else 1), r / step], axis=-1))
    a = cv.remap(im, pix.astype("f"), None, cv.INTER_LANCZOS4)
    a = np.uint8(255 * (a.astype("f") / 255.0) ** gain)
    cv.imwrite(str(QA / (name + ".jpg")), a, [1, 96])
    return a


def hh():
    h, _u, _v = pairs("choir54-1920.jpg", "choir55-1280.jpg", 2700, 1280, 0.73, 3.0)
    return np.diag([1280, 1280, 1]) @ h @ np.diag([1 / 1920, 1 / 1920, 1])


inner = np.array(
    [[524, 386], [507, 498], [417, 567], [307, 548], [239, 452], [254, 338], [350, 275], [457, 295]]
)


def controls(log=False):
    im = image("choir54-1920.jpg")
    H = H54()
    verts = []
    for axis in [0, 1]:
        t = np.linspace(-0.259, 0.259, 151)
        v = np.linspace(-0.262, 0.262, 67) if axis == 0 else np.linspace(-0.259, 0.259, 46)
        cells = (
            [
                (x + 0.5, y)
                for y in range(1, 12)
                for x in range(12)
                if (3 < x < 8 or y < 5 or y >= 9) and not (y < 3 and x >= 9) and not (y == 11 and 3 < x < 8)
            ]
            if axis
            else [
                (x, y + 0.5)
                for x in range(1, 12)
                for y in range(11)
                if (x % 2 == 0 or y < 4 or 3 < x < 8 and y < 10 or 7 < y < 10) and not (y < 4 and x >= 9)
            ]
        )
        q = np.asarray(cells)
        xy = (
            q[:, None, None, :]
            + np.stack(np.meshgrid(t, v, indexing="ij"), -1)[None, :, :, :: 1 - axis * 2]
        )
        uv = homogeneous(H, xy)
        warped = cv.remap(im, np.float32(uv.reshape(-1, len(v), 2)), None, cv.INTER_LINEAR)
        light = cv.cvtColor(warped, cv.COLOR_BGR2GRAY).reshape(len(q), len(t), -1).astype(float)
        for cell, row in zip(q, light):
            sample = gaussian_filter1d(np.median(row, axis=1), 1.6)
            if axis:
                detail = sample - gaussian_filter1d(sample, 9.0)
                intensity = np.abs(detail) * np.exp(-0.5 * (t / 0.082) ** 2)
                k = np.argmax(intensity)
                if intensity[k] < 1.5:
                    continue
                measured = (t * intensity**2).sum() / (intensity**2).sum()
            else:
                if sample.max() < 67:
                    continue
                intensity = np.clip((sample - 40) / 116, 0, 1)
                measured = (t * intensity).sum() / intensity.sum()
            b = cell + [measured * (1 - axis), measured * axis]
            pts = homogeneous(H, np.array([b, b + np.eye(2)[1 - axis]]))
            n = np.diff(pts, axis=0)[0][::-1] * [1, -1]
            verts.append([axis, *cell, measured, *pts[0], *(n / np.linalg.norm(n))])
    obs = np.array(verts)

    def err(x):
        return np.sum((homogeneous(np.r_[x, 1].reshape(3, 3), obs[:, 1:3]) - obs[:, 4:6]) * obs[:, 6:8], 1)

    r = least_squares(err, H.flatten()[:8], loss="soft_l1", f_scale=1.62)
    if log:
        for axis in (0, 1):
            rows = []
            for j in range(1, 12):
                k = (obs[:, 0] == axis) & (obs[:, axis + 1] == j)
                rows.append([j, int(k.sum()), np.median(obs[k, 3]) * 100, np.median(err(r.x)[k])])
            print(np.array(rows).round(2).T)
        print("R", stats(err(r.x)))
    return np.r_[r.x, 1].reshape(3, 3), stats(err(r.x))


def exterior():
    H, stats54 = controls(False)
    W = hh()
    f = homogeneous(
        np.linalg.inv(H) @ H54(),
        np.array([(6 - (u - 385) / 77 / PITCH, (23.7 - v / 77) / 1.2) for u, v in inner]),
    )
    print("inner", f.round(3))
    t = np.arange(8) * np.pi / 4

    def loss(a):
        j, x, y, d, s = a
        return (np.stack([x - d * np.cos(j + t) / PITCH, y - d * np.sin(j + t) / s], -1) - f).ravel()

    r = least_squares(loss, [-0.225, 6, 15, 1.91, 1.2])
    print(r.x, stats(r.fun))
    print("tip", homogeneous(np.linalg.inv(W @ H), np.array([[160 + 1.225 * 395, 90 + 1.225 * 149]])))
    apex = homogeneous(np.linalg.inv(W @ H), np.array([[160 + 1.225 * 395, 90 + 1.225 * 149]]))[0]
    assert abs(r.x[4] - STEP) < 0.02
    assert abs(apex[1] * STEP - 22.34) < 0.11
    print(
        "Step", round(r.x[4], 5), "rose centre", round(r.x[2] * STEP, 4), "apex", round(apex[1] * STEP, 4)
    )
    for number, high, low, ppu, M in [(54, 10, 4, 125, H), (55, 23, 11.2, 100, W @ H)]:
        src = image("choir54-1920.jpg" if number == 54 else "choir55-1280.jpg")
        elevation(M, src, f"survey{number}", ppu, high, low, 0.87, True, 10, step=STEP)
    write(
        "exterior",
        {
            "axes54": H.round(10).tolist(),
            "axes55": (W @ H).round(10).tolist(),
            "profiles_px": stats54.tolist(),
            "phase_centre_radius_step": r.x.round(6).tolist(),
            "apex": float(apex[1] * STEP),
        },
    )


if __name__ == "__main__":
    exterior()
