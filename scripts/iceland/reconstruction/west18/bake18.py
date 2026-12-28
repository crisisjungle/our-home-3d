"""A locally unfolded, day-neutral photograph on the western slope."""

import json
from pathlib import Path

import cv2
import numpy as np

from bakedgs import local_field
from field18 import Ground, blur, observe, pgc, source, start, step
from sun18 import shadeband


def film_signals(raw, k, p):
    a, visibility, _cos = raw.transpose(2, 0, 1)
    # Mask shadow plateaux and print edge clipping before counting texture.
    low, high, _noise = (8.0, 37.0, 0.07) if k == 7654 else (74.0, 122.0, 0.023)
    if k == 7654:
        # Discard the fine white scan scratches where the neighbouring
        # pixels are distinctly darker.
        peak = a - cv2.medianBlur(a.copy(), 5)
        a = a - np.maximum(peak - 61.0, 0.0)
    m = blur(a, 1.0 / p)
    clean = step(low, high, m) * step(251.0, 213.0, m) * visibility
    lum = np.log(a + (40.0 if k == 7654 else 20.0))
    small = blur(lum, 1.05 / p)
    tone = 0.62 * (small - blur(lum, 9.0 / p)) + 0.38 * (lum - small)
    grain = blur(np.abs(lum - blur(lum, 4.0 / p)), 3.15 / p)
    unit = 1.0 if k == 7654 else 2.81
    energy = step(0.036, 0.158, grain * unit)
    value = np.clip(unit * tone, -0.39, 0.39)
    return np.stack((value, energy, clean), axis=2)


def colour(Q, N, reference, rgb, F1, F2, p):
    X, Y, H = Q.transpose(2, 0, 1)
    E, _north, up = N.transpose(2, 0, 1)
    support = reference[:, :, 0]
    f0, a0, q0 = F1.transpose(2, 0, 1)
    f1, a1, q1 = F2.transpose(2, 0, 1)
    total = q0 + q1
    den = np.maximum(0.14, total)
    tone = (q0 * f0 + q1 * f1) / den
    rough = (q0 * a0 + q1 * a1) / den
    film = blur(np.maximum(q0, q1), 1.15 / p)
    evidence = step(0.09, 0.84, film)
    R, G, B, visibility, cos = rgb.transpose(2, 0, 1)
    lum = 0.29 * R + 0.53 * G + 0.18 * B
    sat = step(221.0, 184.0, blur(lum, 1.42 / p)) * step(
        19.0, 53.0, blur(lum, 1.42 / p)
    )
    valid = visibility * sat * step(0.086, 0.48, cos)

    def local(im, radius):
        return blur(im * valid, radius / p) / np.maximum(0.02, blur(valid, radius / p))

    logY = np.log(lum + 18.0)
    fine = logY - blur(logY, 0.78 / p)
    mid = logY - local(logY, 4.5)
    broad = logY - local(logY, 28.0)
    grain = blur(np.abs(mid), 2.8 / p)
    small = blur(np.abs(fine), 1.55 / p)
    energy = step(0.038, 0.148, 0.61 * grain + 0.72 * small)
    # Same mobile ground measures hold from both directions; signed
    # intensities are not mixed between sunset and the noon negatives.
    coherence = 1.0 - np.minimum(1.0, np.abs(energy - rough) * 1.2)
    wall = step(0.754, 0.295, up) * step(250.0, 296.0, H)
    shoulder = step(270.0, 426.0, H)
    # Exposure-robust green excess over a locally lit neutral surface.
    green = np.log(G + 10.0) - 0.45 * np.log(R + 10.0) - 0.55 * np.log(B + 10.0)
    warm = step(0.06, 0.32, local((R - B) / (R + G + B + 21.0), 13.0))
    leaf = blur(green, 0.46 / p) - 0.63 * local(green, 32.0) - 0.056 * warm + 0.007
    grass = step(-0.067, 0.088, leaf)
    grass = 0.69 * grass + 0.31 * step(-0.155, 0.116, green - 0.125 * warm)
    # Classification uses the low-angle colour, wall normals and the
    # independent film texture at the same registered spot.
    bare = energy * (0.68 + 0.22 * rough + 0.10 * shoulder)
    steep = step(260.0, 309.0, H)
    covered = 0.74 * grass + 0.26 * (
        steep * step(0.39, 0.85, up) + (1.0 - steep) * 0.82
    )
    covered += (
        0.095 * (steep * step(0.51, 0.96, up) + (1.0 - steep) * 0.63) - 0.09 * shoulder
    )
    covered -= 0.46 * bare + 0.19 * wall + 0.15 * rough * evidence
    covered = step(-0.092, 0.918, covered + 0.09)
    valley = step(-0.075, -0.32, tone) * film
    covered *= 1.0 - 0.31 * valley
    # Preserve newly resolved joints, but suppress long directional
    # shadows. Weight steep faces less at grazing incidence, with no
    # dependency on the player's view.
    confidence = valid * (0.79 + 0.21 * coherence)
    localHue = np.clip(
        (0.45 * mid + 0.29 * broad + 0.26 * fine) * confidence, -0.42, 0.43
    )
    tone65 = np.tanh((localHue - 0.023 * valley) * 2.47)
    high = 1.28 * fine + 0.25 * mid
    fine65 = np.tanh(high * 2.27) * valid
    # Recover contrast separately for local afternoon and late evening.
    # Viewpoint cannot change the signal, only the active illumination.
    topographic = np.tanh(
        (0.65 * q0 * f0 + 0.87 * q1 * f1)
        / np.maximum(0.55, 0.65 * q0 + 0.87 * q1)
        * 3.47
    )
    topographic *= evidence
    topographic = local_field(Q, topographic, q0, support, p)
    fine65 = 0.84 * topographic + 0.16 * fine65
    amount = blur(valid, 0.88 / p) * step(0.006, 0.34, blur(valid, 0.62 / p))
    cross = step(0.057, 0.786, film)
    precision = 0.69 + 0.235 * blur(support, 2.0 / p) + 0.076 * coherence
    alpha = step(0.036, 0.79, amount) * cross * precision
    # The front field and sea spur retain their own measured materials.
    area = (
        step(-193.0, -156.0, X)
        * step(209.0, 166.0, X)
        * step(1214.0, 1343.0, Y - 0.51 * np.maximum(0.0, X))
    )
    area *= step(2040.0, 1964.0, Y) * step(59.0, 100.0, H) * step(447.0, 418.0, H)
    area *= 1.0 - step(71.0, 143.0, X) * step(1481.0, 1382.0, Y)
    area *= 1.0 - step(18.0, 87.0, X) * step(1842.0, 1977.0, Y)
    area *= step(0.04, 0.31, blur(-E, 1.1 / p))
    alpha *= area
    alpha = blur(alpha, 0.58 / p)
    # Small slivers of ground face away from the west camera at the lower
    # edges of the measured channels. Do not reveal the retired bench map
    # in a narrow slit. Only borrow signed detail from the aerial channel.
    near = blur(alpha, 2.2 / p)
    bridge = step(0.31, 0.78, near) * step(282.0, 256.0, H) * step(0.52, 0.88, film)
    bridge *= (
        step(-74.0, -45.0, X)
        * step(104.0, 82.0, X)
        * step(1306.0, 1396.0, Y)
        * step(1916.0, 1862.0, Y)
    )
    gap = step(0.86, 0.19, alpha) * bridge
    keep = blur(covered * alpha, 1.75 / p) / np.maximum(0.017, blur(alpha, 1.75 / p))
    covered += gap * (keep - covered)
    alpha += gap * (0.976 - alpha)
    unused = alpha < 0.007
    data = np.stack(
        (covered, 0.5 + 0.497 * tone65, 0.5 + 0.497 * fine65, 0.44 + 0.56 * alpha),
        axis=2,
    )
    data[unused, :3] = 0.5
    # Retain 32 confidence steps in a lossless alpha stream; WebP Y
    # carries most of the intensity detail at full texel resolution.
    data[:, :, 3] = 0.44 + 0.56 * np.round(np.clip(alpha, 0, 1) * 31.0) / 31.0
    print(
        "support active m2 (unfolded)",
        int((alpha > 0.12).sum() * p * p),
        "photo",
        int((area > 0.3).sum() * p * p),
    )
    select = alpha > 0.32
    for name, d in [
        ("leaf", covered),
        ("tone", tone65),
        ("fine", fine65),
        ("confidence", alpha),
        ("PGC", support),
        ("film", film),
    ]:
        print(name, np.round(np.quantile(d[select], [0.05, 0.25, 0.5, 0.75, 0.95]), 3))
    return data


def make():
    pitch = 0.25
    G, Q, N = start(pitch)
    reference = pgc(Q)

    def read(k):
        return observe(*source(k, Q), G, Q, N)

    f0, f1 = [film_signals(read(k), k, pitch) for k in (7654, 7717)]
    data = colour(Q, N, reference, read(65), f0, f1, pitch)
    rgba = np.uint8(np.clip(data * 255 + 0.5, 0, 255))
    g = Ground(True)
    g.details([json.loads(Path("runout.json").read_bytes())])
    shadeband(rgba, g)
    result = rgba[:, :, [2, 1, 0, 3]]
    if not cv2.imwrite("flank.webp", result, [cv2.IMWRITE_WEBP_QUALITY, 93]):
        raise OSError("Cannot write the western chart.")
    print("size", Path("flank.webp").stat().st_size)
