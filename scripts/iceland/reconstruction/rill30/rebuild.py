"""Build an inset to the 4 m peninsula around the ascent path.

The first channel is relative film contrast, the second is the consensus
of dark depressions and the estimated late-season moss cover. The third is the broken late-season pale cover.
Only compact scalar coefficients and height offsets enter the client.
"""

import argparse
import base64
import json
import warnings
import zlib

import cv2
import numpy as np
from frost import consensus, datum, local_pad, scarps
from post import anchor
from rays import ROOT, W, ortho
from surface import BOX, STEP, check, crop, ground, lane, on
from swales import KEYS, blur, ramp
from verge import centreline, check_shoulder


def cover(p, solution):
    group = []
    for year, frames in KEYS.items():
        q = p.copy()
        datum, dz, w = solution[year]
        q[:, :, 2] += datum + np.clip(dz * w, -1.0, 1.0)
        tone = []
        for k in frames:
            if k == 2984:
                continue
            a = ortho(k, q).astype("f")
            d = a - blur(a, 7.0)
            valid = blur(((a > 12) & (a < 251)).astype("f"), 2.0)
            tone.append(
                np.where(valid > 0.89, d / (6.0 + np.sqrt(blur(d * d, 8.0))), np.nan)
            )
        with warnings.catch_warnings():
            # Outside the optical mask there may be no valid values for
            # this year. Preserve NaN so the other flights decide.
            warnings.filterwarnings("ignore", "All-NaN slice encountered")
            a = np.nanmedian(np.array(tone), axis=0)
        group.append(on(year, a))
    signal = np.nan_to_num(np.nanmedian(np.stack(group), axis=0))
    # Check against the 1991 independent survey mosaic. This raster never
    # contributes a colour or a height value.
    test = ortho("map", p).astype("f")
    test = test - blur(test, 7.0)
    e, n, _z = p.transpose(2, 0, 1)
    road = lane(e, n)
    use = crop(road) > 6.0
    print(
        "tone vs 1991",
        np.corrcoef(crop(blur(signal, 0.69))[use], crop(test)[use])[1, 0],
    )
    return signal


def packet(delta, values):
    def encode(a):
        return base64.b64encode(zlib.compress(a.tobytes(), 9)).decode()

    heights = crop(np.rint(delta / 0.008))
    assert np.max(abs(heights)) < 128
    grid = heights.astype("i1")
    assert not np.any(grid[:, [0, -1]]) and not np.any(grid[[0, -1]])
    out = {
        "e": BOX[0],
        "n": BOX[1],
        "nx": grid.shape[1],
        "ny": grid.shape[0],
        "step": STEP,
        "unit": 0.008,
        "rise": encode(grid),
    }
    codes = crop(values)
    for key, a in zip(["tone", "cuts", "frost", "light"], codes.transpose(2, 0, 1)):
        out[key] = encode(a.copy())
    return out


def build(audit):
    p, base, dz, _w, s = ground()
    pad = local_pad(p)
    if audit:
        print(check(p, base, s))
        print("board free fit")
        anchor(p, dz)
        print("board grounded fit")
        anchor(p, dz + pad)
    h = dz + pad
    field = cover(p, s)
    axis, half, live, track = centreline(p, h)
    shoulder = ramp(half + 0.77, half + 2.74, abs(axis))
    h *= 1.0 - live * (1.0 - shoulder)
    shift = datum()
    prior = h
    h = scarps(p, h, axis, half, shift)
    mask, fields, _upper = consensus(p, h, s, shift)
    e, n, _z = p.transpose(2, 0, 1)
    edge = np.minimum.reduce([e - BOX[0], BOX[1] - n, BOX[2] - e, n - BOX[3]])
    fade = ramp(0.6, 4.5, edge)
    # Exclude the bright lane centre, keep the side verge. Combine a dark
    # print on successive flights with a depression in the stereo surface.
    road = lane(e, n) * (1.0 - live) + live * abs(axis)
    foot = fade * ramp(2.0, 4.0, road)
    exposure = blur(field, 0.34)
    path = blur(ramp(0.11, 1.52, -exposure), 0.64)
    basin = ramp(0.03, 0.49, -dz)
    wet = np.clip(0.89 * path + 0.55 * basin + 0.48 * blur(mask, 1.4), 0.0, 1.0) * foot
    tone = foot * exposure
    # The three largest pale clusters are beside the gravel, outside
    # the wheel paths. Discard empty pixels at the lower camera border.
    sunny = fields[:, 3].sum(0)
    crest = fields[:, 0].max(0)
    frost = (
        fade
        * ramp(half - 0.68, half + 0.06, road)
        * np.maximum(
            mask,
            0.75
            * crest
            * live
            * ramp(1.0, 3.0, sunny)
            * ramp(1.0, 2.5, axis)
            * (1.0 - ramp(4.5, 7.0, axis)),
        )
    )
    # The thin aprons are partly occluded from the lowest views. Retain
    # highlights that recur in at least two exposures, including grey snow
    # over gravel, whose blue excess is weaker than the central ice.
    bank = axis - half
    belt = (
        live * ramp(-0.97, -0.12, bank) * ramp(4.2, 2.25, bank) * ramp(399.0, 387.0, n)
    )
    walk = ramp(381.0, 396.0, n) * ramp(444.0, 431.0, n)
    walk *= ramp(7.0, 2.2, abs(e + 18.3 - 0.30 * (n - 418.0)))
    blue = fields[:, 5]
    cool = ramp(-38.0, -11.0, fields[:, 2]) * ramp(37.0, 91.0, blue)
    flecks = np.partition(cool, -2, axis=0)[-2]
    patch = np.partition(
        ramp(-18.0, 3.0, fields[:, 2]) * ramp(29.0, 68.0, blue), -2, axis=0
    )[-2]
    frost = np.maximum(
        frost, fade * np.maximum(0.81 * belt * flecks, 0.61 * walk * patch)
    )
    frost = np.maximum(frost, 0.47 * blur(frost, 0.33) * np.maximum(belt, walk))

    # Broad tonal differences on the stubble. Ignore isolated rocks, sky,
    # blocked views, the road and reflective ice. No RGB samples exported.
    source = fields[:, 1]
    valid = fields[:, 3] * (1.0 - fields[:, 0]) * ((source > 14) & (source < 86))
    weights = valid.sum(0)
    value = (valid * source).sum(0) / np.maximum(weights, 1.0)
    grass = (1.0 - live * (1.0 - shoulder)) * ramp(0.18, 3.0, weights)
    light = blur(grass * (value - 40.0), 1.3) / np.maximum(0.31, blur(grass, 1.3))
    light *= fade * ramp(0.02, 0.72, blur(grass, 1.3)) * (1.0 - ramp(432.0, 487.0, n))
    # Resolve lichen and moss where several views find stronger green
    # than red stubble. Keep 3 bits per half metre. No single-view marks.
    plant = fields[:, 4]
    leaf = (plant * valid).sum(0) / np.maximum(weights, 1.0)
    blend = blur(leaf, 0.61) * ramp(1.3, 3.3, blur(weights, 0.77))
    leaf = (
        foot
        * ramp(0.09, 0.75, 0.61 * blend + 0.39 * leaf)
        * ramp(0.021, 0.124, blur(blend, 1.97))
    )
    print("excess green", np.sum(crop(leaf) > 0.2), np.sum(crop(leaf) > 0.6))
    light += (
        grass
        * fade
        * ramp(1.4, 4.41, weights)
        * np.clip(value - blur(value, 0.96), -12.0, 12.0)
        * (1.0 - ramp(432.0, 467.0, n))
        * 0.49
    )
    # Retain local contrast above the two low spurs, even under a tall
    # canopy. Combine several dark observations before classifying damp
    # soil. Exclude isolated highlights and retain the film outside.
    side = (
        fade
        * ramp(322.0, 334.0, n)
        * ramp(421.0, 397.0, n)
        * ramp(0.1, 1.7, bank)
        * ramp(42.0, 28.0, bank)
    )
    quality = ramp(1.3, 4.7, weights)
    wall = np.maximum(0.1, blur(quality, 0.27))
    detailed = blur(quality * (value - 40.0), 0.27) / wall
    detailed += 0.31 * np.clip(detailed - blur(detailed, 1.44), -11.0, 11.0)
    reach = side * ramp(0.22, 0.79, wall)
    light += reach * (detailed - light)
    dark = ramp(-1.2, -15.0, detailed)
    rough = ramp(1.2, 9.0, abs(detailed - blur(detailed, 1.82)))
    wet += 0.76 * reach * (np.clip(0.98 * dark + 0.13 * rough, 0.0, 1.0) - wet)

    # Use a finer quantiser on the rare, bright sections only.
    values = np.stack(
        [
            128 + np.clip(np.rint(tone * 15.0), -31, 31),
            np.rint(wet * 31.0) + 32 * np.rint(leaf * 7.0),
            np.rint(frost * 127.0),
            128 + np.clip(np.rint(1.56 * light), -31, 31),
        ],
        -1,
    ).astype("u1")
    out = packet(h, values)
    out["drive"] = track
    if audit:
        check_shoulder(prior, h, track, out["unit"])
    frame = crop(np.stack([127.0 + tone * 63.0, wet * 228.0, frost * 255.0], -1))
    cv2.imwrite(str(W / "rebuild.png"), np.uint8(np.clip(frame, 0, 255)))
    print(
        "nonzero vertices",
        np.count_nonzero(crop(abs(h)) > 0.004),
        "max",
        np.round(np.max(abs(crop(h))), 3),
        "wet",
        np.count_nonzero(crop(wet) > 0.3),
        "snow",
        np.count_nonzero(crop(frost) > 0.25),
    )
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audit", action="store_true")
    ap.add_argument("--verify", action="store_true")
    args = ap.parse_args()
    data = build(args.audit)
    encoded = json.dumps(data, separators=(",", ":")) + "\n"
    (W / "rill.json").write_text(encoded)
    if args.verify:
        assert encoded == (ROOT / "web/iceland/rill.json").read_text()
