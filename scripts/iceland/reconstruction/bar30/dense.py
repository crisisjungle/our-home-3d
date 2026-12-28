"""Optional two-view surface check with the existing outdoor RoMa weights."""
import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np

from fit import CAM, original, project, radial


def estimate(path):
    a, b = "23", "68"
    d = np.load(path)
    ok = (d["certainty"] > .27) & (d["fb"] < 1.1)
    tries = len(d["xy"])
    x, y = np.split(d["xy"][ok].astype("d"), 2, axis=1)
    p, q = [np.array(CAM[k]["projection"]) for k in (a, b)]
    u, v = radial(a, x, True), radial(b, y, True)
    h = cv2.triangulatePoints(p, q, u.T, v.T)
    pts = (h[:3]/h[3:]).T
    err = np.maximum(np.linalg.norm(project(a, pts) - x, axis=1),
                     np.linalg.norm(project(b, pts) - y, axis=1))
    D, E = [pts + np.linalg.solve(m[:, :3], m[:, 3]) for m in (p, q)]
    sine = np.linalg.norm(np.cross(D, E), axis=1)/(np.linalg.norm(D, axis=1)*np.linalg.norm(E, axis=1))
    east, north, z = pts.T
    match = (sine > .055) & (err < 6.) & (east > 72) & (east < 89)
    match &= (north > 2) & (north < 12) & (z > .9) & (z < 4.1)
    focus = match & (np.abs(north - 8.96) < .34) & (np.abs(east - 78.10) < .38)
    face = pts[focus]
    assert np.count_nonzero(focus) > 300 and np.median(sine[focus]) > .28
    bands = []
    for centre in [2.62, 2.70, 2.78, 2.82]:
        rows = face[(np.abs(face[:, 2]-centre) < .02) & (np.abs(face[:, 1]-9.011) < .067)]
        bands.append([centre, len(rows), round(float(np.median(rows[:, 0])), 4)])
    return dict(total=tries, quality=int(ok.sum()), calibrated=int(match.sum()),
                face=len(face), angle=float(np.rad2deg(np.arcsin(np.median(sine[focus])))),
                medianError=float(np.median(err[focus])), heightCountEast=bands)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache", type=Path, help="Parent of refs/ and work/match13/")
    p.add_argument("--pair", required=True, type=Path)
    args = p.parse_args()
    if not args.pair.exists():
        if not args.cache:
            p.error("Creating a pair needs --cache")
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
        import alcove_match
        alcove_match.WORK = args.cache/"work/match13"
        net = alcove_match.model("cpu", size=(336, 504), up=(448, 672))
        args.pair.parent.mkdir(exist_ok=True, parents=True)
        alcove_match.save(net, args.pair, original(args.cache, "23"), original(args.cache, "68"),
                          (2790, 2430, 3420, 2850), (3900, 2200, 4530, 2620))
    print(json.dumps(estimate(args.pair), indent=1))


if __name__ == "__main__":
    main()
