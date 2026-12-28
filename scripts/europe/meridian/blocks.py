"""Project the two first-bay photographs onto surveyed floor coordinates.

The atlas includes a transition to the rest of the nave using the *same*
registered intarsia and the existing pitch. No visitors, guide text or
specular solar spot are baked into this texture. See CREDITS.txt.
"""

import argparse, json, subprocess
from pathlib import Path
import cv2 as cv
from PIL import Image
import numpy as np
from survey import CAM, KAM, projection, survey, web

# (x, y, w, h) in atlas pixels and (west, east, south, north) relative
# to the Leo/Gemini corner. Field boundaries meet at D=0.70 m.
extent = (2048, 3072)
patches = {
    "ala": [(8, 8, 1728, 1904), (-1.21, 1.47, -2.50, 0.70)],
    "kam": [(8, 1928, 1170, 1136), (-1.94, 2.62, 0.70, 5.12)],
    "grain": [(1754, 8, 230, 1904), (-0.191, 0.191, 0.75, 3.95)],
    "brass": [(2000, 8, 32, 1904), (-0.0072, 0.0072, -2.10, 0.86)],
    "plate": [(1200, 1928, 555, 524), (-0.362, 0.362, -0.299, 0.299)],
    "gemini": [(1773, 1928, 251, 524), (-0.183746, -0.010417, -0.26509, 0)],
    "leo": [(1200, 2470, 305, 470), (0.010417, 0.183746, 0, 0.26509)],
    "cancer": [(1521, 2470, 300, 470), (0.010417, 0.183746, -1.576863, -1.311773)],
    "taurus": [(1837, 2470, 184, 268), (-0.183746, -0.010417, 4.56491, 4.83)],
    "virgo": [(1837, 2754, 184, 268), (0.010417, 0.183746, 4.83, 5.09509)],
}


def mix(back, front, alpha):
    a = alpha[..., None].astype(np.float32)
    return back * (1 - a) + front * a


def smooth(v, a, b):
    f = np.clip((v - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)


def limit(src):
    return np.clip(src, 0, 255).astype(np.uint8)


def sample(frame, cam, x, d):
    # Input coords are in the leveled, local frame of the two photographs.
    p = projection(cam)
    p[0] *= frame.shape[1] / (818 if cam is CAM else 1280)
    p[1] *= frame.shape[0] / (818 * 4 / 3 if cam is CAM else 1707)
    div = p[2, 0] * x + p[2, 1] * d + p[2, 2]
    u, v = [((a * x + b * d + c) / div).astype(np.float32) for a, b, c in p[:2]]
    edge = np.minimum(np.minimum(u, v), np.minimum(frame.shape[1] - 1 - u, frame.shape[0] - 1 - v))
    raw = cv.remap(frame, u, v, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)
    return raw.astype(np.float32), smooth(edge, 4, frame.shape[1] * 0.046)


def coords(name):
    (_left, _top, w, h), (x0, x1, d0, d1) = patches[name]
    return np.meshgrid(np.linspace(x0, x1, w, dtype=np.float32), np.linspace(d1, d0, h, dtype=np.float32))


def base(atlas, x, d):
    x0, z0, px, pz, r = survey["fields"][0]
    xb, zb, pb, qb, s = survey["fields"][1]
    t = smooth(d, 0.28, 2.5)
    x0 += (xb - x0) * t
    z0 += (zb - z0) * t
    px += (pb - px) * t
    pz += (qb - pz) * t
    a = r + (s - r) * t
    u = x - x0
    v = z0 - d
    U = 0.75 + (v * np.cos(a) + u * np.sin(a)) / (2 * pz)
    V = 0.75 + (-u * np.cos(a) + v * np.sin(a)) / (2 * px)
    return cv.remap(
        atlas,
        (U * atlas.shape[1] - 0.5).astype(np.float32),
        (V * atlas.shape[0] - 0.5).astype(np.float32),
        cv.INTER_CUBIC,
        borderMode=cv.BORDER_WRAP,
    ).astype(np.float32)


def twins(img, x, d):
    # White marble washes into the clipped lower edge of Gemini.
    # Replace only the lost area with a sample from a clear part of
    # this same tablet. Drawing the missing mouth would be speculation.
    blank, _ = sample(
        img, CAM, -0.084 + 0.047 * np.cos(45 * x + 34 * d), -0.244 + 0.010 * np.sin(54 * x - 45 * d)
    )
    return blank


def approach(x, d):
    xS, dS = survey["gemini"]
    return np.hypot((x - xS) / 0.118, (d - dS) / 0.131)


def composite(frame, x, d, floor, side):
    isA = side == "ala"
    img, cover = sample(frame, CAM if isA else KAM, x, d)
    # Grain to the west of the Leo tablet is a continuation of the
    # calibrated floral slabs interrupted only by the black fillet.
    basis = base(floor, x, d)
    if isA:
        rho = approach(x, d)
        # Omit diffuse glare surrounding the solar disc but preserve the
        # dark engraved details as they meet the edge of the white core.
        haze = np.exp(-np.maximum(0, rho - 1.02) * 0.97)
        img -= haze[..., None] * np.float32([10, 8, 5])
        # Exposure is uneven toward the sun-facing outer edge. Samples on
        # the two black inlays estimate the veiling colour of each side.
        west = smooth(-x, 0.01, 0.172) * smooth(-d, -0.28, 0.36)
        west *= smooth(-d, 2.18, 1.44)
        west *= 1 + 0.81 * smooth(-d, 0.8, 1.56)
        east = smooth(x, 0.01, 0.17) * np.exp(-(((d + 0.345) / 0.32) ** 2))
        flare = west[..., None] * np.float32([63, 44, 31]) + east[..., None] * np.float32([44, 34, 24])
        img -= flare * (1 - smooth(img, 47, 210))
        img = np.minimum(img, np.float32([238, 237, 239]))
        cover *= smooth(rho, 1.08, 1.37)
        # The zonal blue reflection over the western flower belongs to
        # the exposure. Use the original nave inlay over that small area.
        cover *= 1 - smooth(-d, 0.17, 0.5) * smooth(-x, 0.191, 0.198)
    else:
        img *= np.float32([0.995, 0.936, 0.938])
        # The real runner itself begins just beyond Virgo. Do not
        # transplant the adjacent band into the photographic field.
        cover *= 1 - smooth(d, 4.72, 5.06)
    _, _, a, b = patches[side][1]
    l, r = patches[side][1][:2]
    fade = smooth(x, l, l + 0.22) * smooth(x, r, r - 0.22)
    if isA:
        fade *= smooth(d, a, a + 0.23)
    else:
        fade *= smooth(d, b, b - 0.3)
    return img, cover, fade, basis


def band(fA, fK, x, d, key):
    if key == "brass":
        # The metal is re-cut at its measured width. Read the centre and
        # two arrises, never the dark joints either side.
        src, _ = sample(fA, CAM, x * 0.913 - 0.00046, d)
        return src
    if key == "plate":
        # Use an unlettered leaf of the same striated marble for the
        # six-sided southern end. The black surround is cut geometrically.
        sx = 0.081 + 0.059 * np.sin(5 * x)
        out, _ = sample(fA, CAM, sx, d - 0.78)
        return out
    out, _ = sample(fK, KAM, x, d)
    return out * np.float32([0.995, 0.936, 0.938])


def panel(fA, fK, x, d, key):
    if key in ("taurus", "virgo"):
        # Reproject the four visible tablet arrises themselves. The
        # tiny register in the long perspective is only about 116 × 51
        # pixels in the original. Do not upsample a made-up bull or face.
        pts = {
            "taurus": [[1395, 1345], [1511, 1346], [1364, 1396], [1480, 1397]],
            "virgo": [[1537, 1298], [1656, 1301], [1516, 1347], [1638, 1350]],
        }
        h, w = d.shape
        m = cv.getPerspectiveTransform(
            np.float32(pts[key]), np.float32([[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]])
        )
        return cv.warpPerspective(fK, m, (w, h), flags=cv.INTER_CUBIC) * np.float32([1.04, 0.966, 0.95])
    src, _ = sample(fA, CAM, x, d)
    if key == "gemini":
        rho = approach(x, d)
        blank = twins(fA, x, d)
        # Keep dark lines whose edges the halo does not obscure.
        clipped = smooth(1.18 - rho, 0, 0.16) * smooth(src.min(axis=2), 104, 215)
        src = mix(src, blank, clipped)
        src = np.minimum(src, blank + 10)
    return src


def field(fA, fK, x, d, floor, key):
    frame = fA if key == "ala" else fK
    raw, mask, fade, atlas = composite(frame, x, d, floor, key)
    # Suppress the overlapping edge of a tablet in the long view.
    # The marginal crops terminate at the measured edges themselves.
    if key == "kam":
        for side, a, b in [(-1, 4.56491, 4.83), (1, 4.83, 5.09509)]:
            zone = (x * side > 0) & (x * side < 0.213) & (d > a - 0.05) & (d < b + 0.049)
            if np.any(zone):
                xr = x[zone]
                dr = d[zone]
                gap = np.where(dr < 0.5 * (a + b), a - 0.043, b + 0.043)
                replacement, _ = sample(fK, KAM, xr, gap)
                weight = smooth(dr, a - 0.05, a - 0.039) * smooth(dr, b + 0.049, b + 0.032)
                replacement *= np.float32([0.995, 0.936, 0.938])
                raw[zone] = mix(raw[zone], replacement, weight)
    # In gaps use the registered nave pattern. The white and black
    # marble of the strip are always from the photographic samples.
    grain = band(fA, fK, np.clip(x, -0.191, 0.191), np.mod(d + 2.5, 2.9) + 0.75, "grain")
    basis = mix(atlas, grain, 1 - smooth(abs(x), 0.19, 0.194))
    if key == "kam":
        # Left/top and bottom borders of both large fields must agree.
        # Keep the real band between them, even when the lighting changes.
        mask = np.where(abs(x) < 0.19, 1, mask)
    else:
        rawK, cov = sample(fK, KAM, x, d)
        blend = cov * smooth(d, 0.69, 0.96)
        raw = mix(raw, rawK * np.float32([0.995, 0.936, 0.938]), blend)
        mask = np.maximum(mask, blend)
    if key == "kam":
        area = d[:, 0] < 1.05
        if area.any():
            aRaw, aMask = sample(fA, CAM, x[area], d[area])
            aMask *= 1 - smooth(d[area], 0.69, 0.96)
            raw[area] = mix(raw[area], aRaw, aMask)
            mask[area] = np.maximum(mask[area], aMask)
    return mix(basis, raw, mask * np.maximum(fade, 1 - smooth(abs(x), 0.19, 0.194)))


def build(fA, fK, review=None):
    W, H = extent
    floor = cv.imread(str(web.parent / "intarsia.webp"))
    quilt = np.zeros((H, W, 3), np.uint8)
    images = {}
    for key, ((u, v, w, h), bounds) in patches.items():
        x, d = coords(key)
        if key in ("ala", "kam"):
            im = field(fA, fK, x, d, floor, key)
        elif key in ("grain", "brass", "plate"):
            im = band(fA, fK, x, d, key)
        else:
            im = panel(fA, fK, x, d, key)
        patch = limit(im)
        quilt[v - 8 : v + h + 8, u - 8 : u + w + 8] = cv.copyMakeBorder(
            patch, 8, 8, 8, 8, cv.BORDER_REPLICATE
        )
        images[key] = [
            [round(a, 10) for a in [(u + 0.5) / W, 1 - (v + h - 0.5) / H, (w - 1) / W, (h - 1) / H]],
            bounds,
        ]
        if review is not None:
            cv.imwrite(str(review / (key + ".jpg")), patch, [cv.IMWRITE_JPEG_QUALITY, 95])
    target = web / "dialStone.webp"
    Image.fromarray(cv.cvtColor(quilt, cv.COLOR_BGR2RGB)).save(target, quality=91, method=5)
    (web / "blocks.json").write_text(json.dumps(images, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(target, target.stat().st_size, "bytes", quilt.shape)
    # Also restore the six extra tablet coordinates when replacing the atlas.
    subprocess.run(["node", str(Path(__file__).with_name("tavolette.cjs"))], check=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("alaexis", type=Path)
    p.add_argument("kamaras", type=Path)
    p.add_argument("--review", type=Path)
    cfg = p.parse_args()
    a = cv.imread(str(cfg.alaexis))
    k = cv.imread(str(cfg.kamaras))
    assert a.shape[:2] == (2560, 1920) and k.shape[:2] == (4608, 3456)
    if cfg.review:
        cfg.review.mkdir(parents=True, exist_ok=True)
    build(a, k, cfg.review)
