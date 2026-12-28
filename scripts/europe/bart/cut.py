"""Restrict colour segmentation to a narrow band along each traced silhouette."""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from camera import Camera, orbit, read


def trim(im, cam):
    m = cam.raw_mask()
    inner = cv.distanceTransform(m, cv.DIST_L2, 3)
    outer = cv.distanceTransform(255 - m, cv.DIST_L2, 3)
    radius = cam.scale * 3.65
    markers = np.where(m, cv.GC_PR_FGD, cv.GC_PR_BGD).astype(np.uint8)
    markers[inner >= radius] = cv.GC_FGD
    markers[outer >= radius * 1.45] = cv.GC_BGD
    # Force the image bounds outside cropped cameras to stay neutral.
    bg = np.zeros((1, 65), np.float64)
    fg = np.zeros_like(bg)
    cv.setRNGSeed(513)
    marked = cv.grabCut(im, markers, None, bg, fg, 2, cv.GC_INIT_WITH_MASK)[0]
    result = np.where(marked & 1, 255, 0).astype(np.uint8)
    k = cv.getStructuringElement(cv.MORPH_ELLIPSE, (5, 5))
    result = cv.morphologyEx(result, cv.MORPH_CLOSE, k)
    num, cc, sz, cen = cv.connectedComponentsWithStats(result.astype(np.uint8))
    good = sz[:, 4] > 1950
    good[0] = False
    return (255 * good[cc]).astype(np.uint8)


def run(base, subset):
    cv.setNumThreads(3)
    (base / "cut").mkdir(exist_ok=True)
    for q in subset:
        cam = Camera(q)
        im = read(base, q, 1512)
        if im.shape[:2] != (cam.h, cam.w):
            im = cv.resize(im, (cam.w, cam.h))
        m = trim(im, cam)
        cv.imwrite(str(base / "cut" / f"{q}.png"), m)
        overlay = cv.addWeighted(im, 0.38, cv.bitwise_and(im, im, mask=m), 0.87, 0)
        lines = cv.findContours(m, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE)[0]
        cv.drawContours(overlay, lines, -1, (6, 190, 242), 2)
        cv.imwrite(
            str(base / "cut" / f"{q}.jpg"), cv.resize(overlay, (round(cam.w / 3), round(cam.h / 3)))
        )
        print("cut", q, round(m.mean(), 1), flush=True)


if __name__ == "__main__":
    run(Path(sys.argv[1]), list(map(int, sys.argv[2:])) or sorted(orbit))
