"""Interpolate measured depths locally and retain the foreground at folds."""

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree


def support(cam, step=4):
    p = cam.seen
    x, y, d = cam.project(p)
    Y, X = np.mgrid[0 : cam.h : step, 0 : cam.w : step].astype("f")
    tree = cKDTree(np.column_stack((x, y)))
    dst, id = tree.query(np.column_stack((X.ravel(), Y.ravel())), k=9)
    r = dst.astype("f") * d[id] / cam.focal
    depth = d[id]
    radius = np.maximum(0.009, r[:, 2:3] * 0.72)
    gain = np.exp(-0.5 * (r / radius) ** 2)
    mu = (depth * gain).sum(1) / np.maximum(gain.sum(1), 1e-9)
    std = np.sqrt((np.square(depth - mu[:, None]) * gain).sum(1) / np.maximum(gain.sum(1), 1e-9))
    excess = np.maximum(0, r[:, 0] - 0.027)
    near = mu - std * 0.42 - 0.0033 - r[:, 0] * 0.163 - excess * 0.9
    # Strong depth discontinuities and sparse regions are weak constraints.
    near -= np.clip((r[:, 0] - 0.055) * 6.5, 0, 0.27) + np.maximum(std - 0.026, 0) * 0.48
    return gaussian_filter(near.reshape(X.shape), 0.72)
