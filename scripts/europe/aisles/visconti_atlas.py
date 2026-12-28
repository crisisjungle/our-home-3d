"""Visible stone of V02 after Giovanni Dall'Orto, 8 March and 6 December 2007.

Supply verified photographs from west.json in a local directory. No download.
The photo from above by Paoletti is a geometric reference only.
"""

from pathlib import Path
import argparse
import hashlib
import json
import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1744, 1036


def original(root, name):
    info = json.loads((HERE / "west.json").read_text())["sources"][name]
    paths = (info["path"], name + ".jpg", *(["bay2.jpg"] if name == "da33" else []))
    for rel in paths:
        path = root / rel
        if (
            path.is_file()
            and hashlib.sha256(path.read_bytes()).hexdigest() == info["sha256"]
        ):
            return cv.imread(str(path))
    raise ValueError(f"Need {name} in {root} with SHA-256 {info['sha256']}")


def patch(source, points, w, h):
    src = np.float32(points).reshape(4, 2)
    dst = np.float32([[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]])
    return cv.warpPerspective(
        source, cv.getPerspectiveTransform(src, dst), (w, h), flags=cv.INTER_CUBIC
    )


def corners(b, x, y, w):
    # Limit grazingly visible flanks to the source's red stone. In
    # particular keep the green wall out of the tips of both wings.
    sample=b[y:y+146,x:x+w]
    R,G,B=sample.astype(np.float32).transpose(2,0,1)[::-1]
    keep=((R>G+10)&(R>B+14)&(R>60))|((R>160)&(R>G+4))
    _,label=cv.distanceTransformWithLabels(
        np.uint8(~keep),cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
    return sample[keep][label-1]


def plumage(a):
    # IMG 6926 shows the outline of the beak and the neck more clearly
    # than 3303. Keep only stone. Extrude nearest edge samples through
    # the oblique returns so that no background wall is on the carving.
    assert a.shape[:2] == (1403, 960)
    sample = a[122:228, 146:209]
    inside = np.zeros(sample.shape[:2], np.uint8)
    contour = np.array([
        [146,235],[147,217],[149,207],[151,196],[152,183],
        [157,176],[164,162],[166,155],[160,148],[155,140],
        [155,130],[158,127],[166,131],[172,137],[177,150],
        [182,159],[192,163],[192,170],[201,171],[216,171],
        [210,193],[202,205],[209,216],[237,220],[240,235],
    ], np.int32)
    cv.fillPoly(inside,[contour - [146,122]],1)
    B,G,R=sample.astype(np.float32).transpose(2,0,1)
    inside *= np.uint8(((R > G+7)&(R>37))|((R>76)&(R>=G+2)))
    _, label = cv.distanceTransformWithLabels(
        1 - inside, cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
    )
    edge = sample[inside.astype(bool)][label-1]
    return np.uint8(np.clip(edge * np.array([1.35,1.40,1.48]),0,255))


def underside(src):
    # Rectify the stone between the two capitals of IMG 6927. Remove
    # the tie only from this texture. Its outline must be a solid bar
    # so that it separates from the marble when seen along the wall.
    a = src.copy()
    x = np.arange(a.shape[1])
    y = np.rint(647 - 0.011 * (x - 479)).astype(int)
    for j in range(-16, 14):
        w = (j + 16) / 30.0
        a[y + j, x] = src[y - 33 - j, x] * (1 - w) + src[y + 29 - j, x] * w
    stone = patch(a, [490, 508, 1201, 497, 516, 759, 1090, 749], 346, 240)
    # Only the central 1.17 m is clear in the close-up. On the two
    # obscured ends use its plain breccia, without the rectangular joint.
    left = patch(a, [493, 512, 716, 506, 519, 766, 693, 758], 118, 240)
    right = patch(a, [982, 504, 1197, 501, 901, 756, 1093, 753], 119, 240)
    join = np.concatenate([left, left[:, ::-1], stone, right[:, ::-1], right], axis=1)
    return cv.resize(join, (828, 240), interpolation=cv.INTER_AREA)


def barrel(src, left):
    # The camera flash clips both bright vertical streaks in IMG 6926.
    # Transfer unlit grain from the adjacent stone, retaining the diffuse
    # falloff across the outer arris. This is not a specular-light map.
    ends = (
        [244, 588, 307, 587, 251, 1118, 326, 1116]
        if left
        else [653, 585, 716, 584, 664, 1096, 738, 1095]
    )
    tile = patch(src, ends, 76, 518)
    base = tile.astype(np.float32)
    smooth = cv.GaussianBlur(base, (19, 59), 4.8, sigmaY=13)
    donor = np.roll(base, 19, axis=1)
    glint = cv.GaussianBlur(np.clip((base[:, :, 0] - 111.0) / 102, 0, 1), (7, 7), 1.3)
    detail = base - smooth
    grain = donor - np.roll(smooth, 19, axis=1)
    residual = detail + (grain - detail) * glint[:, :, None]
    # Constrain the broad highlight by the red stone just above and below.
    smooth = np.minimum(smooth, [87, 108, 202])
    return np.uint8(np.clip(smooth + residual, 0, 255))


def inscription(b, c):
    # Rectify the inscription at the scale of IMG 6927. To its right
    # only 3303 continues to the outer edge. The seam runs through the
    # gap between the two columns, not across a line of letters.
    width, height = 1728, 446
    points = np.float32([[82, 132], [420, 134], [61, 235], [438, 237]]) * 1280 / 500
    grid = np.float32([[0, 0], [width, 0], [0, height], [width, height]])
    p = cv.getPerspectiveTransform(points, grid)
    # Fitted to 119 of the 237 surviving correspondences on this
    # plane. See visconti_review.py for the 118 held-out points.
    h = np.array(
        [
            [1.62676305, -0.00682944818, -267.528266],
            [-0.00929649549, 1.26468746, -351.220034],
            [7.05063087e-5, -2.68203664e-4, 1.0],
        ]
    )

    def lift(im, matrix):
        plate = cv.warpPerspective(
            im,
            matrix,
            (width, height),
            flags=cv.INTER_LANCZOS4,
            borderMode=cv.BORDER_REPLICATE,
        ).astype(np.float32)
        low = cv.GaussianBlur(cv.cvtColor(plate, cv.COLOR_BGR2GRAY), (0, 0), 66.0)
        diffuse = np.clip((157.0 / (1.0 + low)) ** 0.92, 0.62, 1.51)
        return plate * diffuse[:, :, None]

    both = lift(b, p)
    close = lift(c, p @ np.linalg.inv(h))
    # The extreme bottom left of 6927 is outside its frame.
    u = np.arange(width, dtype=float)[None, :, None] / width
    mix = np.clip((u - 0.022) / 0.047, 0.0, 1.0) * np.clip((0.52 - u) / 0.039, 0.0, 1.0)
    mix = mix * mix * (3.0 - 2.0 * mix)
    return np.uint8(np.clip(both * (1.0 - mix) + close * mix, 0, 255))


def atlas(cache, out):
    a, b, c = [original(cache, n) for n in ["da33", "da34", "da35"]]
    target = np.zeros((HEIGHT, WIDTH, 3), np.uint8)
    target[:] = [38, 53, 93]
    entries = {}

    def add(tag, x, y, strip):
        h, w = strip.shape[:2]
        assert x >= 4 and y >= 4 and x + w + 4 <= WIDTH and y + h + 4 <= HEIGHT
        for key, (u, v, a, b) in entries.items():
            assert (
                x + w + 8 <= u or y + h + 8 <= v or u + a + 8 <= x or v + b + 8 <= y
            ), (tag, key)
        target[y - 4 : y + h + 4, x - 4 : x + w + 4] = cv.copyMakeBorder(
            strip, 4, 4, 4, 4, cv.BORDER_REPLICATE
        )
        entries[tag] = [x, y, w, h]

    add("underside", 5, 5, underside(c))
    add("east", 846, 5, barrel(a, True))
    add("west", 937, 5, barrel(a, False))
    # Keep the diagonal left joint visible. The lowest leaded panels
    # as well as the iron bars are separate geometry and not in the tile.
    add("sill", 5, 257, patch(a, [238, 42, 694, 41, 267, 172, 693, 173], 479, 139))
    add("plumage", 359, 461, plumage(a))
    add("eagle", 494, 256, corners(b,195,189,164))
    add("angelR", 668, 256, corners(b,936,194,163))
    # 38 channels between the two figures. Neutralize the illumination
    # gradient from left to right, leaving the arrises and carved edges.
    edge = patch(b, [272, 294, 990, 300, 265, 321, 996, 330], 766, 36)
    val = np.mean(edge.astype(np.float32), axis=(0, 2))[None, :]
    level = cv.GaussianBlur(val, (93, 1), 22)
    edge = np.uint8(np.clip(edge * (132 / (level + 1))[:, :, None] ** 0.65, 0, 255))
    add("reeding", 5, 414, edge)
    # The lip recedes behind the lowest line. Avoid copying any of its
    # letters onto the edge, especially the final word of the second column.
    add(
        "footing",
        1032,
        473,
        patch(b, [166, 599, 1118, 612, 175, 611, 1104, 621], 703, 22),
    )
    add(
        "cornice",
        1032,
        504,
        patch(b, [205, 322, 1085, 334, 215, 332, 1078, 345], 703, 20),
    )
    add("iron", 432, 464, patch(c, [496, 639, 1137, 631, 496, 653, 1137, 645], 402, 15))
    # The darker corner return and the sliver of outer flecked red stone.
    add(
        "side",
        1431,
        334,
        np.rot90(patch(c, [88, 116, 151, 115, 13, 453, 113, 450], 114, 272)),
    )
    # No legible detail survives on the oblique part of the lid. Take
    # the colour *only* from the blank margin of the same red tomb.
    grain = patch(c, [89, 126, 163, 124, 27, 450, 119, 453], 83, 345)
    # The sloping lid is distinctly paler and greyer than the body.
    # Use the mean of the unoccluded strip in IMG 6926 as albedo,
    # retaining the local stone grain only, not the raking silhouettes.
    diffuse = a[185:213, 298:654].mean(axis=(0, 1))
    band = cv.cvtColor(grain, cv.COLOR_BGR2GRAY).astype(np.float32)
    fine = band - cv.GaussianBlur(band, (19, 19), 7.0)
    grain = np.uint8(np.clip(diffuse * 1.42 + fine[:, :, None] * 0.38, 0, 255))
    add("breccia", 5, 464, np.rot90(grain))
    if not out.is_dir():
        raise ValueError(f"Missing directory {out}")
    add("letters", 8, 579, inscription(b, c))
    add("capL", 1034, 5, c[532:846, 58:505])
    add("capR", 1494, 5, b[622:830, 829:1069])
    # The bases remain in their positions over the measured floor.
    # Sample their own arrises and bottom courses in IMG 6926.
    add("baseL", 1034, 333, a[1119:1239, 200:381])
    add("baseR", 1230, 333, a[1109:1226, 626:810])
    # Three contiguous light openings from 3303. Cropped, no retouching.
    cv.imwrite(
        str(out / "lowGlass2.webp"), b[:210, 384:912], [cv.IMWRITE_WEBP_QUALITY, 94]
    )
    cv.imwrite(str(out / "visconti.webp"), target, [cv.IMWRITE_WEBP_QUALITY, 93])
    (out / "visconti.json").write_text(
        json.dumps(
            dict(width=WIDTH, height=HEIGHT, regions=entries), separators=(",", ":")
        )
        + "\n"
    )
    print(
        "V02",
        WIDTH,
        HEIGHT,
        len(entries),
        "tiles,",
        (out / "visconti.webp").stat().st_size,
        "bytes",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    atlas(args.cache, args.out)
