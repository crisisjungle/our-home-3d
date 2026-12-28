"""Painted saucer and scalloped canopy over SS Nome di Maria.

Rebuild with --photos DIR --write. Use nomein_1-full.jpg and nomein_2-full.jpg
from photographs.json (Mattis 005 and 006, CC BY-SA 4.0). The two least exposed
zones of the photograph are lifted with a single continuous luminance
curve. The model uses measured points in this 1920 x 2880 frame.
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from nome_metallo import HERE, OUT, read

TARGET = OUT.with_name("nome-abside.webp")
MATTIS = next(r for r in json.loads((HERE / "photographs.json").read_text()) if r["id"] == "nomein_1-full")


ALTAR = next(r for r in json.loads((HERE / "photographs.json").read_text()) if r["id"] == "nomein_2-full")


def image(folder):
    original = read(folder, MATTIS)
    assert original.shape[:2] == (2880, 1920)
    patch = original[500:1652, 320:1600].astype("f") / 255
    # Preserve small colour changes in shadow. For dark pixels, expose
    # the surface about one photographic stop above the dark master.
    luminance = np.maximum(patch.mean(axis=2, keepdims=True), 0.012)
    colour = patch * np.power(luminance, -0.25)
    exposed = np.rint(np.clip(colour, 0, 1) * 255).astype(np.uint8)
    # The back of the conch is hidden by the suspension, angels and
    # canopy. Fill only their silhouette with adjacent unpainted stone.
    # The canopy uses its own true silhouettes from the unmodified image.
    lining = exposed[610:1074, 128:1152].copy()
    wall = exposed[785:826, 516:554]
    sample = np.pad(wall, ((0, 464 - wall.shape[0]), (0, 1024 - wall.shape[1]), (0, 0)), mode="reflect")
    polygon = np.array(
        [
            [947, 1173],
            [981, 1173],
            [994, 1240],
            [999, 1285],
            [1027, 1330],
            [1061, 1331],
            [1092, 1350],
            [1127, 1349],
            [1162, 1413],
            [1155, 1475],
            [1144, 1498],
            [1167, 1574],
            [754, 1574],
            [755, 1514],
            [779, 1499],
            [770, 1457],
            [776, 1398],
            [798, 1350],
            [832, 1350],
            [862, 1330],
            [895, 1323],
            [920, 1280],
            [921, 1232],
        ]
    )
    hidden = cv2.fillPoly(np.zeros(lining.shape[:2], np.float32), [polygon.astype("i") - [448, 1110]], 1)
    mask = cv2.GaussianBlur(hidden, (13, 13), 3.1)[..., None]
    lining = np.rint(lining * (1 - mask) + sample * mask).astype("uint8")
    front = read(folder, ALTAR)
    assert front.shape[:2] == (3000, 2000)
    # Retain the native sampling for the scalloped gilt border, small
    # hanging ornaments, candle holders, and the two closest statuettes.
    hem = front[103 * 4 : 197 * 4, 160 * 4 : 322 * 4]
    figures = front[442 * 4 : 538 * 4, 169 * 4 : 319 * 4]
    aprons = np.hstack(
        (
            np.pad(hem, ((8, 16), (8, 8), (0, 0)), mode="edge"),
            np.pad(figures, ((8, 8), (8, 8), (0, 0)), mode="edge"),
        )
    )
    return np.vstack((exposed, np.pad(lining, ((16, 16), (128, 128), (0, 0)), mode="edge"), aprons))


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--photos", required=True, type=Path)
    a.add_argument("--write", action="store_true")
    args = a.parse_args()
    pixels = image(args.photos)
    if args.write:
        assert cv2.imwrite(str(TARGET), pixels, [cv2.IMWRITE_WEBP_QUALITY, 94])
    decoded = cv2.imread(str(TARGET))
    quality = cv2.PSNR(pixels, decoded)
    assert quality > 30
    print(TARGET.name, TARGET.stat().st_size, round(quality, 2), "dB")
