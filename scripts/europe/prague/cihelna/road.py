"""Cihelná in front of house 102. Geometric observations from the pavement.

Input rows are fitted stone centres (0.1 rectified pixel), bearing in
pi/48 steps, half-extents (0.1 px), mean and weakest joint score (0.01).
The X direction follows the side of 102, the Z direction points into
the street. One metre is 144 px. No source colours are distributed.
A visible iron cover is overlaid just once. Complete gaps beneath it and
the occluded band before tiling for the rest of the lane. Do not infer a
measured joint outside the actual rectification.
"""

from pathlib import Path
import sys, json
import numpy as np
from PIL import Image
import cv2 as cv
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

X, Y, W, H = 682, 415, 830, 438
SCALE = 2


def read():
    vals = np.array(json.loads(Path(__file__).with_name("road_cells.json").read_text()))
    a = vals * np.array([0.1, 0.1, np.pi / 48, 0.1, 0.1, 0.01, 0.01])
    a[:, :2] = (a[:, :2] - [X, Y]) % [W, H]
    return a


def candidates(a):
    dim = np.array([W, H])
    tree = cKDTree(a[:, :2], boxsize=dim)
    d, idx = tree.query(a[:, :2], k=9)
    # Each stone contributes four directions. Pool bearings modulo pi/2,
    # accounting for occluded seams and unstable fits towards the curb.
    angle = np.exp(4j * a[:, 2])
    quality = np.clip(a[:, 6], 0.6, 1.83) ** 2
    votes = angle[idx] * quality[idx] * np.exp(-0.001 * d * d)
    field = votes[:, 1:].sum(1)
    score = quality * (0.242 + a[:, 5])
    agreement = np.cos(np.angle(field) - np.angle(angle))
    fit = np.angle(votes[:, 0] + 0.421 * field) / 4
    front = (a[:, 6] > 0.719) & (a[:, 5] > 1.151)
    keep = front & ((agreement > -0.209) | (a[:, 6] > 1.287))
    order = np.argsort(-score)
    for i in order:
        if keep[i]:
            p = tree.query_ball_point(a[i, :2], 12.25)
            keep[p] = False
            keep[i] = True
    x, y = a[:, 0] + X, a[:, 1] + Y
    clear = ((x - 1100) ** 2 + (y - 658) ** 2 > 62**2) & ((x - 1234) ** 2 + (y - 727) ** 2 > 17**2)
    keep &= clear
    chosen = a[keep, :5].copy()
    flip = np.cos(2 * (fit[keep] - chosen[:, 2])) < 0
    chosen[flip, 3:5] = chosen[flip, 4:2:-1]
    chosen[:, 2] = fit[keep]
    chosen[:, 3:] = np.clip(0.757 * chosen[:, 3:] + 0.243 * 8.64, 7.08, 10.19)
    print("candidates, joint quality, retained", len(a), int(front.sum()), len(chosen))
    return chosen


def add_edges(cells):
    # Fill places with no resolved centre from the adjoining row. Extend
    # on a torus so opposite boundaries also share the same joint.
    dim = np.array([W, H])
    y, x = np.mgrid[0:H:2.0, 0:W:2.0]
    centers = np.c_[x.ravel(), y.ravel()]
    while True:
        tree = cKDTree(cells[:, :2], boxsize=dim)
        d, j = tree.query(centers)
        viable = d > 13.764
        if not viable.any():
            break
        added = []
        for ii in np.argsort(-d):
            if not viable[ii]:
                break
            point = centers[ii]
            support = cells[j[ii]].copy()
            delta = point - support[:2]
            delta -= np.round(delta / dim) * dim
            cos, sin = np.cos(support[2]), np.sin(support[2])
            frame = np.array([[cos, -sin], [sin, cos]])
            step = delta @ frame / 17.86
            p = (support[:2] + np.rint(step) @ frame.T * 17.86) % dim
            if tree.query(p)[0] < 12.64:
                p = point
            if added:
                diff = p - np.array(added)[:, :2]
                if np.min(np.linalg.norm(diff - dim * np.round(diff / dim), axis=1)) < 14.4:
                    continue
            added.append([*p, support[2], 8.8, 8.8])
        if not added:
            break
        cells = np.r_[cells, np.array(added)]
    return cells


def construct(cells):
    width, height = W * SCALE, H * SCALE
    cost = np.full((height, width), 1e6, "f4")
    ids = np.zeros((height, width), "i4")
    # Per-cell norm retains the measured straight sides. Nearest Euclidean
    # distance suppresses sharp, diagonal spikes at four-stone junctions.
    half = 24 * SCALE
    j, i = np.mgrid[-half : half + 1, -half : half + 1]
    for k, (x, y, a, w, h) in enumerate(cells):
        c, s = np.cos(a), np.sin(a)
        col, row = i + round(x * SCALE), j + round(y * SCALE)
        u, v = (col + 0.5) / SCALE - x, (row + 0.5) / SCALE - y
        sharp = ((u * c + v * s) ** 6 / w**6 + (v * c - u * s) ** 6 / h**6) ** (1 / 6)
        score = sharp + 0.25 * np.sqrt(u * u + v * v) / 8.9
        pos = row % height, col % width
        inside = cost[pos] > score
        cost[pos] = np.where(inside, score, cost[pos])
        ids[pos] = np.where(inside, k, ids[pos])
    if cost.max() > 4:
        raise ValueError("Void in periodic infill")
    labels = np.pad(ids.astype("uint16"), 28, mode="wrap")
    k = np.ones((3, 3), "u1")
    edge = cv.erode(labels, k) != cv.dilate(labels, k)
    radius = distance_transform_edt(~edge)
    pitch = np.maximum(radius - 0.193, 0)
    bevel = cv.GaussianBlur(np.minimum(pitch * 0.278, 1), (0, 0), 0.795)
    # A bounded variation in granite value. No colour samples from the tour.
    base = (np.rint(cells[:, 0] * 63 + cells[:, 1] * 97).astype("i4") % 397) / 397.0
    field = np.stack([0.112 + base[labels] * 0.777, np.minimum(pitch * 0.179, 1.0), bevel], axis=2)
    return field[28:-28, 28:-28], ids


def render(output, visual=None):
    observed = candidates(read())
    cells = add_edges(observed)
    image, ids = construct(cells)
    count = np.bincount(ids.ravel(), minlength=len(cells))
    print(
        "observed / infill",
        len(observed),
        len(cells) - len(observed),
        "observed area",
        round(float(np.mean(ids < len(observed))), 4),
    )
    print("step in mm", np.round(np.percentile(np.sqrt(count), [5, 50, 95]) * 1000 / (144 * SCALE), 1))
    Image.fromarray(np.uint8(image * 255 + 0.5)).save(output, lossless=True, method=6)
    if visual:
        gray = (116 + image[:, :, 0] * 74) * (0.244 + 0.756 * image[:, :, 2])
        Image.fromarray(np.uint8(gray)).save(visual)


if __name__ == "__main__":
    render(*sys.argv[1:])
