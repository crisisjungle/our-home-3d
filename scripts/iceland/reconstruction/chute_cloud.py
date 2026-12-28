"""Triangulate the static caps behind the southern fall.

Keep a reprojection / angle weight and conservative colour flag, as
well as a 960 by 540 projection of each point onto the #32 detail view.
A colour test by itself does not guarantee static ground. Additional dry
masks and cross-view tests are applied before using these points.
"""

from functools import lru_cache

import cv2
import numpy as np
from chute_adjust import ACTIVE, adjusted, cameras, matches
from chute_cameras import distort, pose
from chute_reference import DIR, PHOTOS
from depth import centre
from nose_check import crop_camera
from nose_views import cross, sam, screen
from tooth_registration import calibrated
from tooth_views import IMAGES, lens


@lru_cache(None)
def sensor(k):
    A = calibrated()[k]
    _, o, s = crop_camera(A, [1.84, -6.85, 18.91], 5.24)
    B = A.copy()
    B[:2] = (A[:2] - o[:, None] * A[2]) / s
    return B


def uv(k, p):
    return screen(sensor(k), p) * (2 / 3)


@lru_cache(5)
def image(k):
    return cv2.imread(PHOTOS[k]["path"] if isinstance(k, str) else IMAGES[k][0])


def raw(k, q):
    if isinstance(k, str):
        return distort(q, pose(k)[0], PHOTOS[k]["size"])
    return lens(k, q)


def surface(k, q):
    xy = raw(k, q).astype("i")
    p = image(k)
    h, w = p.shape[:2]
    b, g, r = (
        p[np.clip(xy[:, 1], 0, h - 1), np.clip(xy[:, 0], 0, w - 1)].astype(float).T
    )
    brightness = r * 0.24 + g * 0.61 + b * 0.15
    # Grass or moss, dark damp basalt, or light warm lichen.
    return ((b < (r + g) * 0.5 - 5) & (brightness < 217)) | (
        (b < r + 13) & (b < g + 10) & (brightness < 115)
    )


def gather():
    c = adjusted()
    pts = []
    prior = cameras()
    for (a, b), q in matches(1.88, 0.292).items():
        if len(q) < 18:
            continue
        A, B = c[a], c[b]
        hidden = surface(a, q[:, :2]) & surface(b, q[:, 2:4])
        epi = np.maximum(abs(sam(q[:, :4], A, B)), abs(sam(q[:, [2, 3, 0, 1]], B, A)))
        p = cross(q[:, :4], A, B)
        old = cross(q[:, :4], prior[a], prior[b])
        l = p - centre(A)
        r = p - centre(B)
        parallax = np.linalg.norm(np.cross(l, r), axis=1) / np.maximum(
            0.01, np.linalg.norm(l, axis=1) * np.linalg.norm(r, axis=1)
        )
        e, n, h = p.T
        mask = (
            (e > -8.8)
            & (e < 4.7)
            & (n > -13.8)
            & (n < -0.29)
            & (h > 13.6)
            & (h < 21.9)
            & (parallax > 0.09)
            & (epi < 1.84)
        )
        weights = q[:, 4] * np.clip((parallax - 0.08) / 0.4, 0.07, 1) / (1 + epi**2)
        keys = [ACTIVE.index(a), ACTIVE.index(b)]
        pts.append(
            np.c_[
                p,
                np.repeat([keys], len(p), axis=0),
                weights,
                hidden,
                parallax,
                epi,
                uv(32, p),
                q,
                old,
            ][mask]
        )
    return np.vstack(pts)


if __name__ == "__main__":
    q = gather()
    np.save(DIR / "dense.npy", q)
    print(len(q), int(q[:, 6].sum()), "matches / colour screened")
