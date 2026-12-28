"""Reduced measurements for V25. No church catalogue images are bundled.

The VFD exhibits illustrate individual lights, not the elevation. Match
their subjects against Corpus Vitrearum sheet 5 before measuring them. The
result is a colour chart (6 x 9 approximate swatches per photographed pane)
and the most prominent straight glazing bars. Retain neither pictorial
contours nor imagined scenes in the unphotographed fields.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
# Sequential captions of the publicly displayed Vita di San Giovanni
# Damasceno exhibition. The two 5a captions refer to the same object.
SCENES = {
    "13c": "mercato",
    "5a": "abito da monaco",
    "3a": "Nascita e primo bagno",
    "3b": "Il monaco Cosma",
    "3c": "dodici anni tiene cattedra",
    "4a": "in preghiera davanti alla Madonna",
    "4b": "confida ai parenti",
    "4c": "si ritira in convento",
    "5b": "scuola ai fanciulli",
    "6c": "offre alla Madonna le sue opere",
    "9a": "riceve il figlio del principe",
    "10a": "inganno della falsa lettera",
    "10b": "lettera è recata",
    "10c": "arresto",
    "11b": "supplizio di San Giovanni",
    "11a": "mano di San Giovanni appesa",
    "12a": "è riattaccata",
    "12b": "monaci constatano",
    "12c": "imperatore restituisce",
    "14b": "celebra la messa. Il Santo",
    "15b": "La morte di San Giovanni Damasceno. Il Santo",
}


def chart(work):
    result = {}
    for key, caption in SCENES.items():
        f = work / f"temp-{key}.jpg"
        image = cv.imread(str(f))
        if image is None:
            raise FileNotFoundError(f)
        # 80 x 114 cm. Ignore the photographic border. Keep a minimum
        # measured bar span of 13 cm, reject diagonal robe folds.
        small = cv.resize(image, (160, 228), interpolation=cv.INTER_AREA)
        lum = cv.cvtColor(small, cv.COLOR_BGR2GRAY)
        # A lead line must separate two brighter pieces. Black cloth
        # and the dark arch around each figure cannot be read as cames.
        g = cv.GaussianBlur(np.float32(lum), (0, 0), 0.63)
        found = np.zeros_like(g, dtype=bool)
        for axis in (0, 1):
            for shift in (3, 5, 8):
                found |= np.minimum(np.roll(g, shift, axis), np.roll(g, -shift, axis)) > g + 22
        dark = np.uint8((lum < 59) & found) * 255
        lines = cv.HoughLinesP(dark, 1, np.pi / 180, threshold=27, minLineLength=27, maxLineGap=10)
        segments = []
        for x, y, u, v in lines.reshape(-1, 4) if lines is not None else ():
            if min(abs(x - u), abs(y - v)) > 0.07 * max(abs(x - u), abs(y - v)):
                continue
            if abs(x - u) > abs(y - v) and (y < 6 or y > 222):
                continue
            if abs(y - v) > abs(x - u) and (x < 6 or x > 154):
                continue
            segments.append([int(i) for i in [x, y, u, v]])
        bars = []
        for x, y, u, v in sorted(segments, key=lambda p: -np.hypot(p[2] - p[0], p[3] - p[1])):
            vertical = abs(x - u) < abs(y - v)

            def similar(p, x=x, y=y, u=u, v=v, vertical=vertical):
                a, b, c, d = p
                if vertical != (abs(a - c) < abs(b - d)):
                    return False
                if vertical:
                    return abs(a + c - x - u) < 15 and max(b, d) > min(y, v) and max(y, v) > min(b, d)
                return abs(b + d - y - v) < 15 and max(a, c) > min(x, u) and max(x, u) > min(a, c)

            if any(similar(p) for p in bars):
                continue
            bars.append([x, y, u, v])
            if len(bars) == 14:
                break
        swatches = []
        for cellrow in np.array_split(small, 9):
            row = []
            for c in np.array_split(cellrow, 6, axis=1):
                bright = c[c.max(axis=2) > 53]
                if len(bright) < c.shape[0] * c.shape[1] * 0.18:
                    bright = c.reshape((-1, 3))
                # Quantized dominant colour. The three least significant
                # bits are not physically meaningful in these reproductions.
                c = np.percentile(bright, 55, axis=0)
                row.append("".join(f"{int(np.clip(round(i / 8) * 8, 8, 248)):02x}" for i in c[::-1]))
            swatches.append(row)
        result[key] = {
            "caption": caption,
            "sha256": hashlib.sha256(f.read_bytes()).hexdigest(),
            "bars": bars,
            "chips": swatches,
        }
    (HERE / "measurements.json").write_text(
        "{\n"
        + ",\n".join(
            "  " + json.dumps(k) + ": " + json.dumps(v, separators=(",", ":"), ensure_ascii=False)
            for k, v in result.items()
        )
        + "\n}\n"
    )
    print(len(result), "panes", sum(len(r["bars"]) for r in result.values()), "line candidates")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    chart(parser.parse_args().work)
