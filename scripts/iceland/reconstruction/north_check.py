"""Calibrated comparison through the same crop on every build.

Photos 94, 78 used in the reconstruction. Photo 93 serves as a distant
view check, taken from a different boat position under a break in the
clouds. Measure structure and relative greenness separately, without a
post-hoc shift or colour match. Values between builds are comparable
only on the same grid and mask. No absolute accuracy claim.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from albedo import terrain_poses
from depth import backproject, depth
from geo import Ground

FRAMES = {94: (842, 1154, 2240, 1260), 78: (1100, 1320, 1760, 990), 93: (470, 1028, 1760, 990)}


def lens(k):
    data = terrain_poses() + json.loads(Path(__file__).with_name("validation-cameras.json").read_text())
    m = next(t for t in data if t["id"] == k)
    l, t, w, h = FRAMES[k]
    P = np.array(m["P"])
    P[:2] -= np.array([[l], [t]])*P[2]
    px = cv2.imread(f"refs/native/{k}.jpg")
    H, W = cv2.imread(m["file"], cv2.IMREAD_GRAYSCALE).shape
    if abs(px.shape[1]/px.shape[0] - W/H) > .002:
        raise ValueError("Camera aspect changed")
    return P, (W, H), px


def ref(k, width):
    P, size, photo = lens(k)
    dest = (width, width*9//16)
    l, t, w, h = FRAMES[k]
    # Antialiased resampling at pixel centres in the source frame.
    a = cv2.resize(photo, size, interpolation=cv2.INTER_AREA)[t:t+h, l:l+w]
    return np.diag([dest[0]/w, dest[1]/h, 1.])@P, cv2.resize(a, dest, interpolation=cv2.INTER_AREA)


def features(img):
    b, g, r = img.astype("f").transpose(2, 0, 1)
    light = np.log(10.+.31*r+.57*g+.12*b)
    chroma = (g-r)/(g+r+25.)
    def blur(a, s):
        return cv2.GaussianBlur(a, (0, 0), s*img.shape[1]/1760)

    x, y, z = (blur(light, s) for s in (1.25, 5., 17.))
    return (x - y, y - z, blur(chroma, 4.) - blur(chroma, 57.))


def check(paths):
    saved = {key: {} for key in paths}
    land = Ground(True).points(-330, 902, 953, 2517, .5)[::-1].astype("f")
    for k in FRAMES:
        tag = f"ship{k}"
        imgs = {f: cv2.imread(str(Path(f)/(tag+".jpg"))) for f in paths}
        h, w = imgs[paths[0]].shape[:2]
        P, a = ref(k, w)
        Z = depth(land, P, w, h)
        e, n, z = backproject(P, Z).transpose(2, 0, 1)
        inside = cv2.erode((Z < 8.e3).astype('u1'), np.ones((31,31),'u1')) > 0
        inside &= (e > 68) & (e < 463)
        areas = dict(talus=inside & (n > 2030) & (z > 51) & (z < 177),
                     head=inside & (n > 1720) & (z > 210) & (z < 406))
        test = features(a)
        for path, pic in imgs.items():
            if a.shape != pic.shape:
                raise ValueError('Use matching 16:9 captures')
            other = features(pic)
            saved[path][tag] = {}
            for label, mask in areas.items():
                cs = [float(np.corrcoef(x[mask], y[mask])[0,1]) for x, y in zip(test, other)]
                print(path, tag, label, mask.sum(), *(f"{v:.4f}" for v in cs))
                saved[path][tag][label] = dict(count=int(mask.sum()),fine=cs[0],coarse=cs[1],green=cs[2])
    for path in paths:
        (Path(path)/'boat-check.json').write_text(json.dumps(saved[path], indent=1)+'\n')


if __name__ == "__main__":
    cv2.setNumThreads(4)
    check(sys.argv[1:])

