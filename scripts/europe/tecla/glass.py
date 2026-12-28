"""Glazing V24 / V25. Project only the visible crown of each Dall'Orto
photograph. The hanging Quadroni obscure the rest. Below, use the chart
measurements for V25 and repeat the measured diamond spacing for V24.
"""

import argparse
from pathlib import Path

import cv2 as cv
import numpy as np
from damasceno import damasceno
from plates import ROOT, source


def coordinates(w, h, samples):
    nx = samples
    ny = round(h * samples / w)
    return np.meshgrid(np.linspace(-w / 2, w / 2, nx, dtype="f"), np.linspace(0, h, ny, dtype="f"))


def v24(work):
    # Dall'Orto 3360, 2048 x 1360. Centres of the visible Lancets near
    # (1069,195), (1145,204), (1220,183). The two mullions stay dark.
    w = 3.2
    h = 11.234
    x, t = coordinates(w, h, 358)
    u = 1144.6 + 70.9 * x - 1.56 * (t - 1.46)
    v = 63.5 + 42.5 * t - 5.4 * x + 0.85 * t * t
    upper = cv.remap(source(work, "quad15"), u, v, cv.INTER_CUBIC).astype("f")
    upper *= np.float32([1.38, 1.58, 1.65])
    upper += 0.53 * (upper - cv.GaussianBlur(upper, (0, 0), 1.78))
    # Narrow lead lattice in the last strip above the canvas. The lower
    # sill is seen in Bisi's view, but its present transparency is unknown.
    step = w / 3
    j = np.clip(np.rint(x / step), -1, 1)
    a = x / step - j
    y = h - t
    sx = 3.08 * a
    sy = y / 0.401
    diagonal = np.minimum(abs(sx + sy - np.rint(sx + sy)), abs(sx - sy - np.rint(sx - sy)))
    central = np.exp(-((a * 35) ** 2))
    lead = 0.34 + 0.66 * np.minimum(1, diagonal / 0.047)
    lead *= 1 - 0.31 * central
    lead *= 0.44 + 0.56 * np.clip((0.425 - abs(a)) * 38, 0, 1)
    light = np.clip(0.75 + 0.21 * np.exp(-(((t - 3.76) / 1.64) ** 2)) + 0.034 * np.cos(j * 3), 0.1, 1)
    light *= 0.18 + 0.82 * np.clip((y - 0.95) / 0.46, 0, 1)
    light *= 0.32 + 0.68 * np.clip((t - 2.47 - 0.221 * (j == 0) - 0.94 * abs(a)) / 0.29, 0, 1)
    base = np.float32([202, 171, 154]) * np.float32(light * lead)[:, :, None]
    f = np.clip((3.43 - t) / 0.40, 0, 1)[:, :, None]
    result = base * (1 - f) + upper * f
    return np.uint8(np.clip(result, 4, 248))


def prepare(work):
    work.mkdir(parents=True, exist_ok=True)
    for filename, img in [("diamonds", v24(work)), ("damasceno", damasceno(work))]:
        target = ROOT / (filename + ".webp")
        cv.imwrite(str(target), img, [cv.IMWRITE_WEBP_QUALITY, 92])
        print(filename, img.shape[:2], target.stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    prepare(parser.parse_args().work)
