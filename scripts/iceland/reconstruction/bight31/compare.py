"""Read native crop bands. Evaluate near-shore brightness and contrast."""

import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from geo import Ground


def main(target):
    Path("verify").mkdir(exist_ok=True)
    A = json.loads(Path("angles.json").read_bytes())
    g = Ground(True)
    n, e = np.mgrid[890:345:-0.5, 380:791:1].astype("f")
    h = g.height(e, n)
    indices = np.append(np.where((h[:, :-1] > 0) & (h[:, 1:] <= 0))[0], [])
    cols = np.where((h[:, :-1] > 0) & (h[:, 1:] <= 0))[1]
    idx = indices.astype(int)
    points = np.stack([e[idx, cols], n[idx, cols], np.zeros_like(indices)]).T
    report = {}
    for num, v in A.items():
        P = np.array(v["P"])
        q = points @ P[:, :3].T + P[:, 3]
        screen = q[:, :2] / q[:, 2:] - v["box"][:2]
        good = (screen[:, 0] > 6) & (screen[:, 0] < 1272)
        u, c = np.moveaxis(screen[good], 0, 1)
        sl = np.argsort(u)
        u, c = u[sl], c[sl]
        x = np.arange(round(u.min()), round(u.max()))
        y0 = np.interp(x, u, c)
        # Metric scale per metre of height across the near shoreline.
        scale = -P[1, 2] / q[:, 2] + (q[:, 1] * P[2, 2] / q[:, 2] ** 2)
        unit = np.interp(x, u, scale[good][sl])
        result = {}
        for variant in ["ref", "lens-old", target]:
            rgb = cv2.imread(f"{variant}/lens{num}.jpg")[:, :, ::-1]

            def crop(dy, y0=y0, unit=unit, rgb=rgb, x=x):
                y = np.rint(y0 - unit * dy).astype(int)
                return rgb[y, x].astype(float)

            bands = np.stack([crop(j) for j in np.arange(-10, 16, 0.25)])
            luma = bands @ [0.28, 0.57, 0.15]
            grit = luma[44:54]
            turf = luma[78:]
            sea = luma[0:34]
            cl = luma[41:65] - cv2.GaussianBlur(luma[41:65], (0, 0), 4.5)
            lower = np.mean(luma, 1)[17:61]
            shift = (np.argmax(np.abs(np.diff(lower))) + 17 - 40) * 0.25
            result[variant] = [
                round(i, 3)
                for i in [
                    grit.mean(),
                    turf.mean(),
                    sea.mean(),
                    np.mean(grit - turf.mean()),
                    np.mean(cl**2) ** 0.5,
                    shift,
                ]
            ]
        print(
            num,
            x[0],
            x[-1],
            np.round([min(unit), max(unit)], 2),
            np.round([min(y0), max(y0)], 1),
        )
        print(np.array(list(result.values())).round(1))
        report[num] = {
            "span": [int(x[0]), int(x[-1])],
            "rows": [int(min(y0)), int(max(y0))],
            "results": result,
        }
        top = round(np.median(y0) - 54) // 2 * 2
        ff = ["ffmpeg", "-v", "error", "-nostdin", "-y"]
        for i in ["ref", "lens-old", target]:
            ff += ["-i", f"{i}/lens{num}.jpg"]
        ff += [
            "-filter_complex",
            f"[0:v]crop=1280:94:0:{top}[r];[1:v]crop=1280:94:0:{top}[o];[2:v]crop=1280:94:0:{top}[n];[r][o][n]vstack=inputs=3",
            "-frames:v",
            "1",
            "-q:v",
            "1",
            f"verify/{target}-{num}.jpg",
        ]
        subprocess.run(ff, check=True)
    Path("compare-" + target + ".json").write_text(json.dumps(report, indent=1) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
