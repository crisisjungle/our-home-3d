"""Metric coastal fan chart. Do not transfer sea or grazing light into the ground colour."""

from pathlib import Path

import cv2
import numpy as np

from coast19 import read
from field19 import blur, observe, ortho, out, p, start, step


def local(v, confidence, s):
    return blur(v * confidence, s / p) / np.maximum(0.02, blur(confidence, s / p))


def boat(k, G, Q, normal):
    raw = observe(k, G, Q, normal)
    r, g, b, vis, cos = raw.transpose(2, 0, 1)
    h = Q[:, :, 2]
    lower = step(248.0, 48.0, h)
    lum = 0.29 * r + 0.58 * g + 0.13 * b
    logy = np.log(lum + 14.0)
    mask = (
        vis * step(0.087, 0.51, cos) * step(146.0, 118.0, lum) * step(10.0, 38.0, lum)
    )
    mask *= step(5.0, 39.0, h)
    below = blur(mask, 1.3 / p)
    weight = step(0.08, 0.64, below) * mask
    f = logy - blur(logy, 0.89 / p)
    m = logy - local(logy, mask, 5.4)
    b0 = logy - local(logy, mask, 24.0)
    pulse = blur(abs(f), 1.6 / p)
    texture = blur(abs(m), 2.65 / p)
    # Sun and blue haze differ between the two sea positions.
    if k == 94:
        relief = step(0.029, 0.127, 0.84 * texture + 0.61 * pulse)
        chroma = 0.55 * ((g - r) - 13.0 + 3.0 * lower) + 0.45 * (
            (g - b) + 14.0 - 13.0 * lower
        )
        brown = step(11.0, 3.0, g - r) * step(-9.0, 8.0, g - b)
        dark = step(5.0, -8.0, chroma)
    else:
        relief = step(0.026, 0.118, 0.67 * texture + 0.73 * pulse)
        chroma = 0.52 * (g - r - 5.0) + 0.48 * (g - b + 6.0 - 19.0 * lower)
        brown = step(8.0, -0.7, g - r) * step(4.0, 18.0, g - b)
        dark = step(2.0, -11.0, chroma)
    vegetation = step(-5.0, 7.0, chroma)
    warmth = brown * (1.0 - 0.82 * relief)
    tone = 0.43 * f + 0.4 * m + 0.34 * b0
    return (np.clip(tone, -0.41, 0.41), relief, dark, vegetation, warmth, weight)


def film(k, G, Q, normal):
    a, vis, _ = observe(k, G, Q, normal).transpose(2, 0, 1)
    mean = blur(a, 1.25 / p)
    low, high, scale = {
        7654: (44.0, 97.0, 1.12),
        7717: (47.0, 110.0, 1.16),
        7726: (69.0, 138.0, 0.94),
        3638: (76.0, 113.0, 1.72),
        5631: (72.0, 133.0, 1.0),
    }[k]
    mask = step(low, high, mean) * step(245.0, 202.0, mean) * vis
    lum = np.log(a + 22.0)
    # Do not reproduce a historical field boundary not seen in another year.
    fine = lum - blur(lum, 0.83 / p)
    mid = lum - blur(lum, 4.17 / p)
    broad = lum - blur(lum, 12.0 / p)
    tone = scale * (0.21 * fine + 0.50 * mid + 0.29 * broad)
    noise = blur(abs(fine), 1.1 / p)
    val = step(0.018, 0.129, scale * (0.69 * blur(abs(mid), 1.55 / p) + 0.58 * noise))
    mask *= step(0.46, 0.14, abs(mid))
    mask *= step(0.166, 0.036, blur(np.maximum(0.0, abs(broad) - 0.27), 1.64 / p))
    return np.clip(tone, -0.28, 0.28), val, mask


def make():
    G, Q, normal = start()
    x, y, h = Q.transpose(2, 0, 1)
    normalup = normal[:, :, 2]
    steep = step(0.91, 0.53, normalup)
    # Relative green excess at the two transfer stations.
    a, b = (boat(k, G, Q, normal) for k in [78, 94])
    wa, wb = a[-1], b[-1]
    den = np.maximum(0.09, wa + wb)
    tone, rough, bare, leaf, warm = [
        (aa * wa + bb * wb) / den for aa, bb in zip(a[:-1], b[:-1])
    ]
    mask = step(0.073, 0.94, blur(wa + wb, 0.74 / p))
    both = step(0.03, 0.55, blur(np.minimum(wa, wb), 0.74 / p))
    confidence = mask * (0.83 + 0.17 * both)
    print(
        "boat supported",
        int((mask > 0.3).sum() * p * p),
        "both",
        int((both > 0.5).sum() * p * p),
        flush=True,
    )
    films = [film(k, G, Q, normal) for k in [7717, 5631, 3638]]
    film_weight = sum(r[2] for r in films)
    accept = step(0.04, 1.31, blur(film_weight, 0.9 / p))
    signal, grain = [
        sum(r[i] * r[2] for r in films) / np.maximum(0.34, film_weight)
        for i in range(2)
    ]
    # The 1991 negative has particularly sharp west-facing flutes.
    # Transfer detail only away from the deep cast shadow and edge.
    extra, rough91, ok = film(7654, G, Q, normal)
    q = (
        (0.693 + 0.044 * step(83.0, 13.0, h))
        * step(0.128, 0.67, blur(ok, 1.72 / p))
        * ok
    )
    extra += 0.091 * blur(extra, 2.1 / p)
    signal += q * (extra - signal)
    grain += q * (rough91 - grain)
    signal *= accept
    grain *= accept
    jul = ortho(Q, "2023")
    aug = read(Q, "20230813")
    historic = ortho(Q, "1991")
    red, green, blue = jul.transpose(2, 0, 1)
    r1, g1, b1 = aug.transpose(2, 0, 1)

    def blades(a, b, c):
        return step(-0.03, 0.246, (b - a) / (a + b + 4.0)) * step(
            0.016, 0.21, (b - c) / (b + c + 8.0)
        )

    valid = step(139.0, 92.0, red) * step(12.0, 39.0, green)
    cover = blades(red, green, blue) * valid + 0.61 * (1.0 - valid)
    v = step(121.0, 87.0, r1) * step(9.0, 33.0, g1)
    cover = (cover + 0.69 * v * blades(r1, g1, b1)) / (1.0 + 0.69 * v)
    exposed = step(0.35, 0.075, cover)
    regional = step(0.15, 0.48, cover)
    stone = step(0.13, 1.04, 0.58 * rough + 0.58 * bare + 0.4 * steep)
    earth = warm * (1.0 - stone * 0.88)
    # Several years of film supply low-relief texture in the
    # northern plain, where the boat cameras are nearly tangent.
    mark = step(0.029, 0.143, blur(abs(signal), 2.78 / p))
    strata = step(0.12, 0.78, 0.43 * grain + 0.92 * steep + 0.32 * mark)
    sparse = (
        0.36 + 0.21 * exposed + 0.16 * (1.0 - regional) + 0.14 * strata + 0.16 * mark
    )
    observed = 0.19 + 0.35 * (1.0 - leaf) + 0.52 * earth + 0.21 * bare + 0.09 * steep
    substrate = sparse + confidence * (observed - sparse)
    rubble = 0.51 * stone * confidence + 0.61 * strata + 0.22 * grain
    rubble = step(0.26, 0.89, rubble)
    # The lower cliffs are broken. A pocket of black rock should
    # require independent local roughness or a strong slope break.
    cleft = rubble * step(0.23, 0.78, steep + 0.4 * grain + 0.22 * rough * confidence)
    sediment = step(0.24, 1.08, substrate)
    greenish = 0.42 * sediment + 0.58 * step(0.13, 0.93, substrate)
    orange = np.maximum(greenish, 0.79 * confidence * earth)
    texture = np.clip(
        0.72 * tone * confidence + signal * (0.93 - 0.41 * confidence), -0.37, 0.42
    )
    texture += 0.025 * mark - 0.028 * strata + 0.036 * earth * confidence
    # White dry sand, silty channels and winter patina are separable
    # on the paired summer composites. Clamp to the low north-west edge.
    chroma = 0.62 * step(45.0, 111.0, red) + 0.38 * step(46.0, 117.0, r1)
    sand = step(0.05, 0.84, chroma) * step(10.0, 3.0, h)
    sand *= 0.54 + 0.46 * step(99.0, 206.0, blur(historic, 2.3 / p))
    sand *= step(436.0, 273.0, x) * step(2095.0, 2228.0, y)
    sand *= step(-1.0, 0.48, h)
    dry = np.clip(sand, 0.0, 1.0)
    near = step(8.6, 1.87, h)
    # A 4 m coastline and a 10 m composite cannot locate single rocks.
    # Texture changes only occur where the aerial grain has support.
    low = blur(historic, 1.8 / p)
    shingle = np.log(historic + 23.0) - np.log(blur(historic, 8.3 / p) + 23.0)
    texture += near * (0.11 * shingle * step(39.0, 115.0, low) + 0.082 * (chroma - 0.5))
    tone = np.tanh(3.56 * texture)
    confidence = (h > -0.55) & (y > 1860.0) & (h < 302.0) & (x > -607.0) & (x < 651.0)
    colors = np.dstack(
        [orange, 0.5 + 0.493 * tone, cleft, 0.36 + 0.64 * np.round(dry * 25.0) / 25.0]
    )
    colors[~confidence] = [0.44, 0.5, 0.0, 0.36]
    for j, name in enumerate(["dry", "light", "rock", "sand"]):
        data = colors[:, :, j]
        print(
            name, np.percentile(data[confidence], [2, 10, 25, 50, 75, 90, 98]).round(3)
        )
        out(data * 255, "result" + name)
    image = np.uint8(np.clip(colors * 255.0 + 0.5, 0.0, 255.0))
    assert cv2.imwrite(
        "northern.webp", image[:, :, [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 88]
    )
    print("bytes", Path("northern.webp").stat().st_size)


if __name__ == "__main__":
    make()
