"""Colour, inscriptions and crisp shadow lines on the hand-carved marble.

The original photographs are not read. A tilt of the virtual raking light
makes the thinnest grooves legible even at a distance.
"""

import os

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pix import raster, sample, unit
from solari_detail import axes, back, draft, frontal, project, tooling
from wrap import ambient, fill, pack, unwrap


def letter(s, w, h):
    # Distribute serifs independently to retain the small-cap spacing. The
    # R and L have overlines in the lower signature as seen on the stone.
    font = os.getenv("SOLARI_ROMAN", "/System/Library/Fonts/Supplemental/Times New Roman.ttf")
    f = ImageFont.truetype(font, 260)
    raw = Image.new("L", (len(s) * 330, 380))
    draw = ImageDraw.Draw(raw)
    x = 2
    for j, c in enumerate(s):
        if c == "·":
            draw.polygon([(x + 17, 178), (x + 38, 165), (x + 53, 183), (x + 36, 199)], fill=255)
            x += 77
            continue
        draw.text((x, 17), c, fill=255, font=f)
        l, t, r, b = f.getbbox(c)
        if s.startswith("CHRI") and j in (2, 15):
            draw.line((x - 20, t + 1, x + r - 32, t + 1), fill=255, width=8)
        x += round(f.getlength(c)) + 18
    crop = raw.crop(raw.getbbox())
    return np.array(crop.resize((w, h), Image.Resampling.LANCZOS), dtype="f") / 255.0


def lettering():
    # Front of base of the column, then the signed front edge of the slab.
    field = np.zeros((1280, 368), "f")
    for i, (s, w) in enumerate(
        [
            ("TANTI NE", 286),
            ("HVMANVM", 305),
            ("GENVS VT", 303),
            ("SANGVINE", 304),
            ("TE DIVINO", 306),
            ("REDIMEREM", 301),
        ]
    ):
        y = 71 + i * 55
        field[y : y + 32, 30 : 30 + w] = letter(s, w, 32)
    field[514:550, 24:344] = letter("CHRI · GOBI · MLN · OPVS", 320, 36)
    d = cv.GaussianBlur(field, (7, 7), 0.83)
    high = np.clip(np.roll(d, -2, axis=0) - d, 0, 1)
    shade = 1.0 - 0.48 * d - 0.37 * field + 0.19 * high
    return shade


def notices(pic):
    # Only the large, legible headings are transcribed. The smaller museum
    # text is too small in the moving view. No imitation paragraph is used.
    font = os.getenv("BART_SANS", "/System/Library/Fonts/Supplemental/Arial.ttf")
    for x, w, lines, size in [
        (1300, 180, ["CRISTO", "ALLA", "COLONNA"], 25),
        (1485, 175, ["SAN", "BARTOLOMEO"], 19),
    ]:
        field = Image.new("L", (w * 3, 450))
        draw = ImageDraw.Draw(field)
        f = ImageFont.truetype(font, size * 3)
        for i, line in enumerate(lines):
            draw.text((24, 21 + i * size * 3), line, fill=255, font=f)
        data = np.asarray(field.resize((w, 150), Image.Resampling.LANCZOS), "f") / 255.0
        pic[571:721, x : x + w, :] = np.array([244, 244, 237]) - data[:, :, None] * np.array(
            [148, 169, 180]
        )


def incised(v, f, p, n):
    out = np.zeros(len(p), "f")
    for tag, cam in [("front", frontal), ("back", back)]:
        map = draft(tag)
        dv = cv.Sobel(map, cv.CV_32F, 0, 1, ksize=3) * 0.17
        du = cv.Sobel(map, cv.CV_32F, 1, 0, ksize=3) * 0.12
        # Increase the contrast of the small channels around the eyes, curls
        # and mouth. Only recessed cuts carry a shadow, not all dark stone.
        scale = np.maximum(3.0, cv.GaussianBlur(abs(map), (35, 35), 7) * 2.5)
        shadow = np.clip((map + 0.84 * du - 1.4 * dv) / scale, -1.5, 0.54)
        h, w = map.shape
        q = project(v, cam) * 6
        fr = axes(cam[3:6])[0]
        dep, _, _ = raster(np.c_[q, (v - cam[:3]) @ fr], f, w, h)
        u = project(p, cam) * 6
        z = (p - cam[:3]) @ fr
        x, y = np.clip(u.round().astype(int), [0, 0], [w - 1, h - 1]).T
        a = np.clip((dep[y, x] + 0.031 - z) / 0.015, 0, 1)
        a *= np.clip((-n @ fr + 0.13) * 1.55, 0, 1)
        out += a * shadow[y, x]
    return out


def bake(root, v, f, n, res=1280):
    m, ix, uv = unwrap(v, f, n, res)
    uv = uv.copy()
    q = np.column_stack((uv * res, np.zeros(len(uv), "f")))
    _, ids, bary = raster(q, ix, res, res)
    ok = ids >= 0
    p = sample(ids[ok], bary[ok], m[ix], v)
    d = unit(sample(ids[ok], bary[ok], m[ix], n))
    inc = incised(v, f, p, d)
    sel, depth = tooling(p)
    inc[sel] = inc[sel] * 0.24 + np.where(depth < 0, 0.32, 0.145) * depth
    # The larger chisel marks already affect the actual surface normals.
    # Keep the underside below the sash darker in the diffuse texture.
    ao = ambient(v, f, n, N=65, w=768)
    local = sample(ids[ok], bary[ok], m[ix], ao[:, None])[:, 0]
    x, y, z = p.T
    rim = d @ np.array([0.38, 0.84, 0.27])
    bands = 0.019 * np.sin(19.2 * y + 17.1 * x + 11.8 * z + 1.55 * np.sin(x * 39 + y * 27))
    tone = (1.0 + 0.205 * inc + 0.098 * rim + bands) * (0.51 + 0.49 * local)
    pic = np.zeros((1280, 1664, 3), "f")
    valid = np.zeros((1280, 1664), bool)
    pic[:, :res][ok] = tone[:, None] * np.array([169, 194, 210])
    valid[:, :res] = ok
    # The two small UV islands are also used by the independent stonework.
    pic[:, 1296:] = lettering()[:, :, None] * np.array([169, 194, 210])
    valid[:, 1296:] = True
    notices(pic)
    rng = np.random.default_rng(61)
    noise = rng.normal(0, 2.6, pic.shape[:2]).astype("f")
    for r, g in [(3.5, 1.9), (16, 1.37), (46, 0.93)]:
        h = cv.GaussianBlur(noise, (0, 0), r)
        noise += g * h / h.std()
    pic += noise[:, :, None] * np.array([1.08, 1, 0.92])
    out = fill(np.clip(pic, 0, 255).astype("uint8"), valid)
    cv.imwrite(str(root / "solari.webp"), out, [cv.IMWRITE_WEBP_QUALITY, 83])
    uv *= np.array([res / 1664, res / 1280])
    gain = np.clip(ao**0.87 * 0.98, 0, 1)
    (root / "solari.bin").write_bytes(pack(v[m], ix, n[m], uv, gain[m]))
    print("packed", len(m), "vertices", len(ix), "faces,", int(ok.sum()), "samples")
