"""V31. Sample the lead layout and glass tone on six documented panels.

The annotated source is Buganza, Nuovi Annali 2010, p. 164, figs. 3,4.
The first figure is in colour. The other two are black and white.
Vertical bounds anchored at a central saddle bar. Two plates share
one 81 cm wide upright, each 117 cm tall. No colour extrapolation.
"""

import argparse
from pathlib import Path
import hashlib
import tempfile
import subprocess
import json

import numpy as np
import cv2 as cv

here = Path(__file__).resolve().parent
web = here.parents[2] / "web/europe/inside/nord"
sha = "3b809fa503e1ff4da95e085937e8a796c887eeb4c2b390859eb93c277c9baa9f"
spec = [
    ("2c–3c", "Paolo", 1, [[15, 7, 307, 8], [14, 336, 314, 337], [22, 746, 314, 745]]),
    ("4b–5b", "Giuda Taddeo", 2, [[1, 1, 238, 1], [0, 347, 237, 347], [1, 691, 236, 691]]),
    ("4c–5c", "Mattia", 2, [[256, 1, 495, 1], [256, 351, 495, 351], [256, 691, 495, 691]]),
]
# Measured rows of the thinner transverse lengths of lead between the
# borders of a panel. Distances below the top edge in the published photo.
rails = [
    [68, 112, 152, 221, 276, 383, 462, 540, 623, 705],
    [50, 116, 157, 186, 239, 294, 395, 444, 497, 548, 602, 657],
    [49, 136, 188, 264, 311, 407, 463, 513, 561, 611, 657],
]


def rectify(photo, stops):
    rows = []
    for a, b in zip(stops, stops[1:]):
        l, r = np.reshape(a, (2, 2))
        p, q = np.reshape(b, (2, 2))
        transform = cv.getPerspectiveTransform(
            np.float32([l, r, p, q]), np.float32([[0, 0], [216, 0], [0, 312], [216, 312]])
        )
        rows.append(cv.warpPerspective(photo, transform, (216, 312), flags=cv.INTER_AREA))
    return np.vstack(rows)


def field(registered, mono):
    # Record a compact palette, preserving the colour filtration in the
    # right light and the lack of hue information in the other two.
    c = registered.astype("f")
    if mono:
        L = cv.cvtColor(c, cv.COLOR_BGR2GRAY)
        q = np.maximum(L - 31, 0) / 206.0
        c = np.repeat((7 + 187 * np.clip(q, 0, 1) ** 0.93)[:, :, None], 3, axis=2)
    else:
        q = np.maximum(c - 5, 0) / 250.0
        c = 5 + 193 * np.clip(q, 0, 1) ** 0.874
    b = cv.bilateralFilter(c, 5, 21, 1.75)
    return np.uint8(np.clip(np.round((b + 0.24 * (c - b)) / 6.0) * 6.0, 0, 245))


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path, help="local annali.pdf")
    args = cli.parse_args()
    assert hashlib.sha256(args.source.read_bytes()).hexdigest() == sha
    out = np.zeros((640, 672, 3), dtype="u1")
    parts = []
    with tempfile.TemporaryDirectory(dir=args.source.parent, prefix="apostoli-") as dest:
        name = Path(dest) / "f"
        subprocess.run(
            ["pdfimages", "-f", "164", "-l", "164", "-png", str(args.source), str(name)], check=True
        )
        for i, (code, saint, fig, stations) in enumerate(spec):
            photo = cv.imread(str(Path(dest) / f"f-{fig:03}.png"))
            assert photo.shape[:2] == ((752, 330) if fig == 1 else (693, 496))
            fixed = rectify(photo, stations)
            block = field(fixed, fig == 2)
            left = i * 224
            out[:, left : left + 224] = np.pad(block, [(8, 8), (4, 4), (0, 0)], mode="edge")
            h = np.interp(rails[i], np.mean(np.asarray(stations)[:, 1::2], axis=1), [2.34, 1.17, 0])
            parts.append(
                dict(
                    cell=code,
                    saint=saint,
                    mono=fig == 2,
                    sourceFigure=2 + fig,
                    bars=h.round(5).tolist(),
                    plate=[round((left + 4) / 672, 9), 8 / 640, round(216 / 672, 9), 624 / 640],
                )
            )
    assert cv.imwrite(str(web / "apostoli.webp"), out, [cv.IMWRITE_WEBP_QUALITY, 94])
    (web / "apostoli.json").write_text(json.dumps(parts, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    run()
