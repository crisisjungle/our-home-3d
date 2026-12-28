"""Detect horizontal strips and flicker in a surveyed flight, using the
submitted WebGL positions. Flat reprojection estimates the added motion
between adjacent frames. Far curvature, wind and encoding remain in the
residual, as does moving light. Do not apply across a cut or to land.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np


def image_matrix(pose, w, h):
    assert len(pose) == 7
    at = np.array(pose[:3])
    aim = np.subtract(pose[3:6], at)
    aim = aim / np.linalg.norm(aim)
    side = np.cross(aim, [0, 0, 1])
    side = side / np.linalg.norm(side)
    down = np.cross(aim, side)
    R = np.stack((side, down, aim))
    f = h * 0.5 / np.tan(np.radians(pose[6] * 0.5))
    K = np.array([[f, 0, w * 0.5 - 0.5], [0, f, h * 0.5 - 0.5], [0, 0, 1]])
    return K @ R @ np.column_stack((np.eye(3)[:, :2], -at))


def report(dir):
    manifest = json.loads((dir / "survey.json").read_text())
    cap = cv2.VideoCapture(str(dir / "survey.mp4"))
    w, h = manifest["w"], manifest["h"]
    assert manifest["mode"] == "motion"
    # Common central open water rectangles from the 35 s review.
    zones = {
        "crossing33": [0.38, 0.9, 0.609, 0.775],
        "water33": [0.138, 0.348, 0.628, 0.775],
        "pitch33": [0.38, 0.83, 0.572, 0.747],
    }
    for key, data in manifest["info"].items():
        if key not in zones:
            for _ in range(data["count"]):
                assert cap.grab()
            continue
        a, b, c, d = zones[key]
        x0, x1, y0, y1 = int(a * w), int(b * w), int(c * h), int(d * h)
        last = prev = None
        report = []
        for pose in data["cameraPath"]:
            ok, im = cap.read()
            assert ok
            if key == "crossing33" and pose[2] < 126:
                continue
            M = image_matrix(pose, w, h)
            lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
            if last is not None:
                A = M @ np.linalg.inv(prev)
                A[:2] -= np.array([[x0], [y0]]) * A[2]
                old = cv2.warpPerspective(
                    last, A, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR
                )
                crop = lum[y0:y1, x0:x1]
                residual = cv2.absdiff(old, crop)
                hp = crop.astype("f") - cv2.GaussianBlur(crop.astype("f"), (0, 0), 2.2)
                report.append(
                    [
                        residual.mean(),
                        np.percentile(residual, 97),
                        hp.std(),
                        np.mean(np.abs(hp.mean(1))),
                        np.mean(np.abs(hp.mean(0))),
                        crop.mean(),
                        crop.std(),
                    ]
                )
            last, prev = lum, M
        r = np.array(report)
        if len(r):
            print(
                dir.name,
                key,
                len(r),
                np.round(np.median(r, axis=0), 3),
                "max",
                round(r[:, 0].max(), 2),
            )
    cap.release()


if __name__ == "__main__":
    cv2.setNumThreads(3)
    for name in sys.argv[1:]:
        report(Path("qa") / (name + "-mist33"))
