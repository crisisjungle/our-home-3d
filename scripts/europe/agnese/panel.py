"""Tools for splitting two photographed reredoses into independent surfaces.

Quadrilaterals and profiles are traced in the 832-pixel study frames.
All long image edges, crops and camera correspondences use the orientation
of the upright image. Missing backs retain the light marble material.
"""

import json

import cv2 as cv
import numpy as np
from common import ROOT, atlas, snap, source


def patch(photo, corners, width, height):
    axes = np.float32([[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]])
    H = cv.getPerspectiveTransform(np.float32(corners) * max(photo.shape[:2]) / 832, axes)
    return cv.warpPerspective(
        photo, H, (width, height), flags=cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE
    )


def white_balance(img, brightness, neutral, shade):
    """Leave intentional colour in coloured marble. Compress the white
    highlights from the flash at the centre of 5873 and the amber cast of
    the floodlights at the foot of Busti's relief."""
    bgr = np.float32(img)
    bgr *= np.float32([1 + 0.257 * neutral, 1 + 0.006 * neutral, 1 - 0.137 * neutral])
    g = cv.cvtColor(bgr, cv.COLOR_BGR2GRAY)
    # Avoid amplifying high-ISO chroma noise from the 2007 flash.
    chroma = cv.GaussianBlur(bgr - g[:, :, None], (0, 0), 1.6)
    bgr = g[:, :, None] + 0.789 * chroma + 0.211 * (bgr - g[:, :, None])
    level = cv.GaussianBlur(g, (0, 0), min(37.0, max(5.0, max(g.shape) / 18)))
    bgr *= ((145 / (10 + level)) ** shade * brightness)[:, :, None]
    bgr += 0.19 * (bgr - cv.GaussianBlur(bgr, (0, 0), 1.12))
    return np.uint8(np.clip(np.rint(bgr), 4, 251))


def depth(img, shape, magnitude=0.016):
    g = cv.cvtColor(cv.resize(np.float32(img), shape, interpolation=cv.INTER_AREA), cv.COLOR_BGR2GRAY)
    mid = cv.GaussianBlur(g, (0, 0), 0.63)
    # Preserve the carved folds and recessed seams after removing the
    # broad light gradient within a single face.
    return np.clip((mid - cv.GaussianBlur(mid, (0, 0), 2.9)) / 64.0, -1.0, 1.0) * magnitude


class Book:
    def __init__(self, work, name):
        self.work = work
        self.name = name
        self.photos = {}
        self.record = {"plates": {}, "profiles": {}, "fields": {}}
        self.chunk = bytearray()
        self.record["measures"] = {}
        self.patches = {}

    def field(self, key, z):
        h, w = z.shape
        lo = float(np.min(z))
        pitch = max(0.000001, (float(np.max(z)) - lo) / 255)
        self.record["fields"][key] = [w, h, len(self.chunk), round(lo, 7), round(pitch, 9)]
        self.chunk += np.uint8(np.rint((z - lo) / pitch)).tobytes()

    def plate(self, key, img, box=(0, 0, 1, 1)):
        assert key not in self.patches
        self.patches[key] = img, box

    def crop(self, key, photo, pts, w, h, g=1, n=0.25, shade=0.21):
        if photo not in self.photos:
            self.photos[photo] = source(self.work, photo)
        img = patch(self.photos[photo], pts, w, h)
        self.plate(key, white_balance(img, g, n, shade))
        return self.patches[key][0]

    def profile(
        self, key, photo, rows, foot, high, x, tall, span, g=1.22, n=0.22, shade=0.37, roundback=0.131
    ):
        # Each horizontal section records the visible left and right
        # silhouette and the depth of the two cut edges and front crest.
        points = np.array(rows, dtype=float)
        assert (np.diff(points[:, 0]) > 0).all() and (points[:, 1] < points[:, 2]).all(), key
        x0, x1 = points[:, 1].min(), points[:, 2].max()
        y0, y1 = points[0, 0], points[-1, 0]
        width = round(tall * (x1 - x0) / (y1 - y0))
        img = self.crop(key, photo, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], width, tall, g, n, shade)
        coords = []
        for py, pl, pr, d, D in points:
            t = (py - y0) / (y1 - y0)
            l, r = (pl - x0) / (x1 - x0), (pr - x0) / (x1 - x0)
            coords.append(
                [high + (foot - high) * t, x + span * (l - 0.5), x + span * (r - 0.5), d, D, l, r, 1 - t]
            )
        self.record["profiles"][key] = [roundback, snap(coords, 6)]
        self.field(key, depth(img, (max(9, round(width / 4)), max(13, round(tall / 4))), 0.021))

    def save(self, width, height):
        sheet, rects = atlas(self.patches, width, height, 8)
        for key, uv in rects.items():
            self.record["plates"][key] = [*self.patches[key][1], *uv]
        encoded = cv.imencode(".webp", sheet, [cv.IMWRITE_WEBP_QUALITY, 93])[1]
        print(self.name, len(encoded), "image bytes", len(self.chunk), "depth bytes")
        for ext, data in [
            (".json", (json.dumps(self.record, separators=(",", ":")) + "\n").encode()),
            (".bin", bytes(self.chunk)),
            (".webp", encoded.tobytes()),
        ]:
            (ROOT / (self.name + ext)).write_bytes(data)
