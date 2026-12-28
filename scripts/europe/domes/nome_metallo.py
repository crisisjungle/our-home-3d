"""Unwrap lead courses, a carved oculus and the lantern at SS Nome di Maria.

Use --photos DIR with the two unedited Commons JPGs described below.
--write creates the local map. The field numbers match marian-cupola.js.
Row coordinates for Jastrow are relative to (444,802) on the 1850 x 2800
photo. Wilfredor's points are relative to (1130,878) on its 3840 px
derivative. Sample the corresponding pixels of the 8256 x 5504 original.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "web/europe/domes/nome-metallo.webp"
JASTROW = next(r for r in json.loads((HERE / "photographs.json").read_text()) if r["id"] == "d2_10-full")
WILFREDOR = {
    "id": "d2_3-raw",
    "url": "https://upload.wikimedia.org/wikipedia/commons/4/4d/Dome_of_Santissimo_Nome_di_Maria_al_Foro_Traiano%2C_Rome.jpg",
    "sha256": "4f554b22c8fca39f4dddcae4b9ae2331981c19f92f1be5f31392cf4c5c8d7ae2",
}
# Latitude on the segmental section from flashing to lantern. The two
# separately traced sheets agree within about 1.6% of the meridian.
T = [0, 0.033, 0.109, 0.186, 0.264, 0.34, 0.414, 0.492, 0.571, 0.65, 0.727, 0.809, 0.874, 0.936, 1]
# y / visible left & right / optional limits of stonework that must be
# excluded. Rows cross occluded scrolls by reflecting only the narrow
# unoccluded strips. The metal beneath the actual dormers is not visible.
FACES = {
    3: [
        [590, 898, 1103, 911, 1098],
        [574, 896, 1101, 910, 1098],
        [518, 885, 1094, 908, 1090],
        [463, 879, 1088, 923, 1081],
        [407, 869, 1078, 897, 1077],
        [357, 853, 1069, 907, 1061],
        [314, 839, 1053],
        [266, 825, 1031],
        [225, 815, 997],
        [183, 802, 969],
        [150, 784, 937],
        [120, 766, 899],
        [102, 759, 875],
        [82, 741, 833],
        [61, 727, 802],
    ],
    4: [
        [597, 429, 725],
        [574, 429, 726, 467, 692],
        [518, 433, 724, 466, 693],
        [463, 438, 721, 479, 685],
        [407, 447, 718, 484, 680],
        [357, 453, 715, 498, 667],
        [310, 461, 710],
        [260, 474, 704],
        [216, 485, 698],
        [176, 495, 690],
        [138, 516, 686],
        [102, 531, 680],
        [81, 544, 675],
        [62, 555, 670],
        [48, 569, 661],
    ],
    5: [
        [571, 347, 584, 373, 564],
        [550, 348, 583, 372, 565],
        [503, 350, 580, 368, 566],
        [455, 355, 578, 365, 558],
        [409, 359, 576, 365, 555],
        [361, 368, 574, 382, 555],
        [320, 377, 570],
        [280, 385, 565],
        [240, 395, 562],
        [205, 405, 556],
        [175, 416, 549],
        [147, 426, 545],
        [126, 433, 543],
        [110, 442, 539],
        [97, 451, 532],
    ],
    6: [
        [560, 80, 211, 87, 207],
        [546, 80, 210, 87, 206],
        [500, 77, 210, 82, 206],
        [455, 77, 223, 81, 212],
        [406, 99, 230, 103, 224],
        [363, 126, 239, 129, 226],
        [326, 150, 250],
        [283, 178, 267],
        [251, 199, 285],
        [217, 224, 304],
        [181, 261, 321],
        [151, 297, 343],
        [133, 319, 356],
        [121, 349, 367],
        [110, 363, 381],
    ],
}
RIB = [
    [594, 731, 879],
    [574, 731, 878],
    [518, 729, 875],
    [463, 727, 867],
    [407, 724, 861],
    [357, 720, 850],
    [310, 714, 836],
    [260, 707, 823],
    [216, 701, 809],
    [176, 695, 795],
    [138, 690, 776],
    [102, 684, 752],
    [81, 680, 738],
    [62, 676, 725],
    [48, 668, 717],
]


def read(folder, r):
    p = folder / (r["id"] + ".jpg")
    if hashlib.sha256(p.read_bytes()).hexdigest() != r["sha256"]:
        raise ValueError(f"Expected {r['url']}")
    return cv2.imread(str(p))


def normalize(im, rgb, contrast=1, keep=0.44):
    p = im.astype(np.float32)
    med = np.median(p, axis=(0, 1))
    delta = p - med
    # Retain repairs, seams and striations but discount low-frequency
    # colour casts. Local lighting is provided by the city renderer.
    return np.uint8(
        np.clip(
            np.array(rgb)[::-1] + contrast * ((1 - keep) * delta.mean(2, keepdims=True) + keep * delta),
            0,
            255,
        )
    )


def remap(photo, x, y, origin, ratio):
    uv = (np.dstack((x, y)) + np.asarray(origin)) * ratio
    return cv2.remap(photo, uv.astype("f"), None, cv2.INTER_CUBIC)


def metal(photo, rows, width, ratio):
    # The y traces are photographed seam endings. Preserve their spacing
    # in model coordinates instead of stretching the apron across a bay.
    h = 1000
    assert len(rows) == len(T)
    s = np.linspace(1, 0, h)
    cols = np.array([r[:3] for r in rows])
    Y, L, R = [np.interp(s, T, c)[:, None] for c in cols.T]
    u = np.linspace(0, 1, width)[None, :]
    x = L + (R - L) * u
    origin = (1130, 878) if ratio > 1 else (444, 802)
    return remap(photo, x, np.broadcast_to(Y, x.shape), origin, ratio)


def render(folder):
    j = read(folder, JASTROW)
    w = read(folder, WILFREDOR)
    assert j.shape[:2] == (2800, 1850) and w.shape[:2] == (5504, 8256)
    sheet = np.full((1536, 2048, 3), 147, np.uint8)

    def put(tile, x, y):
        v, u = tile.shape[:2]
        sheet[y : y + v + 24, x : x + u + 24] = np.pad(tile, ((12, 12), (12, 12), (0, 0)), mode="edge")

    sample = metal(w, FACES[4], 328, 2.15)
    # The lower halves are hidden in different proportions. Build the
    # lining from the two unobstructed edge strips of the 2024 west photo.
    # Fixed width per strip keeps the lead joints vertical and avoids
    # projecting hoods, masonry shadows or the foreground railing again.
    strips = [sample[:, 4:29], sample[:, 300:324]]
    backing = np.concatenate(
        [np.pad(s, ((0, 0), (0, 164 - s.shape[1]), (0, 0)), mode="reflect") for s in strips], axis=1
    )
    apron = normalize(backing, (148, 144, 137), 0.93)
    vertical = np.linspace(1, 0, 1000)[:, None, None]
    across = np.linspace(0, 1, 328)[None, :, None]
    mask = np.clip((vertical - 0.36) / 0.084, 0, 1)
    for i, rows in FACES.items():
        p = metal(w if i < 5 else j, rows, 328, 2.15 if i < 5 else 1)
        color = (157, 148, 137) if i in (4, 5) else (154, 150, 143)
        field = normalize(p, color, 0.86 if i < 5 else 0.77)
        # Carry the two observed outer margins down to the flashing.
        # The paper-thin channels on the foreshortened sides are below
        # the image resolution needed for this step.
        if i in (4, 5):
            # Limit the foreground to material visible above the hood.
            # The cut follows the arched crown. Continue the leading lip
            # into the covered central area to absorb small tracing errors.
            axis = np.minimum(0.331, np.abs(across - 0.5))
            threshold = 0.359 - 0.045 * (axis / 0.331) ** 2
            clear = np.clip((vertical - threshold) / 0.065, 0, 1)
            for k, row in enumerate(rows):
                if len(row) < 5:
                    continue
                _, lo, hi, a, b = row
                pupil = (vertical >= (T[k - 1] + T[k]) * 0.5 if k else vertical >= 0) & (
                    vertical < (T[k] + T[k + 1]) * 0.5
                )
                wing = np.clip(
                    np.maximum((a - lo) / (hi - lo) - across, across - (b - lo) / (hi - lo)) / 0.065, 0, 1
                )
                clear = np.where(pupil, np.maximum(clear, wing), clear)
            # Retain each sector's distinctive top-down highlights above
            # the opening without stamping the actual window into the dome.
            spline = np.clip((vertical - 0.27) / 0.145, 0, 1)
            high = field[min(999, round((1 - 0.409) * 999))]
            fill = np.clip(
                apron.astype(float) + (high.astype(float) - np.median(high, axis=0)) * spline * 0.63, 0, 255
            )
            local = np.uint8(clear * field + (1 - clear) * fill)
        else:
            clear = np.clip((vertical - 0.367) / 0.118, 0, 1)
            local = np.uint8(clear * field + (1 - clear) * apron)
        put(local, 352 * (i - 3), 0)
    # Unseen fields repeat plain adjoining material only. Do not copy
    # the conspicuous repair above the front oculus onto other sectors.
    strip = sample[:, 31:153]
    plain = normalize(np.pad(strip, ((0, 0), (0, 206), (0, 0)), mode="reflect"), (151, 146, 140), 0.88)
    put(np.uint8(mask * plain + (1 - mask) * apron), 1408, 0)
    rib = metal(w, RIB, 264, 2.15)
    low = cv2.GaussianBlur(rib.astype("f"), (0, 0), 8, 72)
    rib = np.clip(rib - 0.75 * (low - np.median(rib, axis=(0, 1))), 0, 255)
    put(normalize(rib, (186, 189, 193), 0.88), 1760, 0)

    def crop(origin, bounds, rect, rgb, contrast=1, keep=0.68):
        x0, y0, x1, y1 = bounds
        x, y, sx, sy = rect
        u, v = np.meshgrid(np.linspace(x0, x1, sx - 24), np.linspace(y0, y1, sy - 24))
        tile = remap(w, u, v, origin, 2.15)
        put(normalize(tile, rgb, contrast, keep), x, y)

    plate = (1130, 878)
    light = (192, 180, 164)
    crop(plate, (471, 348, 690, 581), (0, 1024, 512, 512), light, 1.04)
    tower = (1543, 180)
    crop(tower, (255, 398, 300, 437), (512, 1024, 192, 192), light, 1.04)
    crop(tower, (265, 448, 284, 594), (704, 1024, 96, 512), (183, 167, 149))
    crop(tower, (194, 430, 240, 637), (800, 1024, 144, 512), (80, 93, 100), 0.53)
    crop(tower, (256, 603, 295, 633), (512, 1216, 192, 128), light)
    crop(tower, (267, 220, 288, 320), (512, 1344, 96, 192), light)
    crop(tower, (143, 230, 161, 317), (608, 1344, 96, 192), light)
    crop(tower, (193, 649, 234, 693), (944, 1024, 160, 160), light)
    crop(tower, (191, 703, 241, 726), (944, 1184, 160, 128), (169, 155, 139))
    crop(tower, (213, 188, 255, 203), (944, 1312, 160, 96), light)
    crop(tower, (206, 359, 248, 409), (944, 1408, 160, 128), light)
    # Lobed lead cap between two raised seams, following the actual
    # convergence from the ogee to the neck. Keep a separate roll sample.
    v = np.linspace(209, 326, 488)
    y, l, r = np.float32(
        [
            [209, 226, 236],
            [232, 221, 241],
            [254, 210, 248],
            [273, 196, 247],
            [297, 194, 242],
            [326, 188, 251],
        ]
    ).T
    a = np.interp(v, y, l)[:, None]
    b = np.interp(v, y, r)[:, None]
    x = a + (b - a) * np.linspace(0, 1, 232)
    tile = remap(w, x, np.broadcast_to(v[:, None], x.shape), tower, 2.15)
    put(normalize(tile, (115, 102, 87), 0.90), 1104, 1024)
    crop(tower, (181, 268, 244, 326), (1360, 1024, 256, 256), (115, 102, 87), 0.95)
    crop(tower, (214, 65, 249, 99), (1360, 1280, 256, 256), (78, 67, 56), 0.83)
    crop(plate, (555, 430, 569, 444), (1616, 1144, 112, 112), (30, 33, 35), 0.78)
    crop(plate, (571, 449, 601, 452), (1616, 1256, 112, 88), (75, 77, 76), 0.71)
    crop(plate, (436, 512, 459, 573), (1616, 1344, 112, 192), (137, 131, 123), 0.74)
    # The underside of a single lantern opening and the stained fascia.
    # Both are isolated from their sloping and projecting neighbours on
    # the closer Vista dal Vittoriano photograph.
    apron = cv2.resize(j[1424:1462, 796:1021], (408, 96), interpolation=cv2.INTER_CUBIC)
    put(normalize(apron, (173, 164, 149), 0.91), 1616, 1024)
    v = np.linspace(0, 1, 208)[:, None]
    u = np.linspace(0, 1, 136)[None, :]
    x = 915 + (39 - v * 9) * u
    tile = remap(j, x, np.broadcast_to(810 + v * 50, x.shape), (0, 0), 1)
    put(normalize(tile, (97, 99, 102), 0.89), 1728, 1144)
    return sheet


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--photos", type=Path, required=True)
    a.add_argument("--write", action="store_true")
    args = a.parse_args()
    image = render(args.photos)
    if args.write:
        assert cv2.imwrite(str(OUT), image, [cv2.IMWRITE_WEBP_QUALITY, 91])
    quality = cv2.PSNR(image, cv2.imread(str(OUT)))
    assert quality > 30
    print(OUT.name, OUT.stat().st_size, round(quality, 2), "dB")
