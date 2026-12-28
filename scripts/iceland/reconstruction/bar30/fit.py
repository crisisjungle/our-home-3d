"""Reproject lower foreshore controls. Use original files only if requested."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
CAM = json.loads((HERE / "lenses.json").read_text())
FIT = ("84", "23", "68", "137")
TEST = "G"


def radial(k, xy, inverse=False):
    w, h = CAM[k]["size"]
    k1, k2 = CAM[k]["radial"]
    centre = np.array([w, h]) * .5
    rays = xy - centre
    q = rays
    for _ in range(5 if inverse else 1):
        r2 = (q*q).sum(axis=-1, keepdims=True) * (2/w)**2
        scale = 1. + r2*(k1 + r2*k2)
        q = rays/scale if inverse else rays*scale
    return q + centre


def project(k, xyz):
    m = np.array(CAM[k]["projection"])
    a = np.asarray(xyz) @ m[:, :3].T + m[:, 3]
    return radial(k, a[..., :2]/a[..., 2:])


def controls():
    result = {}
    for name in CAM["84"]["marks"]:
        def residual(p, subset=FIT):
            return np.array([project(k, p) - CAM[k]["marks"][name] for k in subset])

        def solve(keys):
            fit = least_squares(lambda p: residual(p, keys).ravel(), [78, 9, 2.6],
                                loss="soft_l1", f_scale=5.67)
            return fit.x

        full = solve(FIT)
        jack = np.array([solve([i for i in FIT if i != k]) for k in FIT])
        errors = np.linalg.norm(residual(full, [*FIT, TEST]), axis=1)
        loo = [float(np.linalg.norm(residual(p, [k]))) for k, p in zip(FIT, jack)]
        result[name] = dict(enu=full.round(4).tolist(), errors=errors.round(3).tolist(),
                            leaveOneOut=np.round(loo, 3).tolist(), range=np.ptp(jack, 0).round(4).tolist())
    return result


def original(root, k):
    src = json.loads((HERE.parent / "return22_sources.json").read_text())
    extra = {"file": "refs/commons/137.jpg",
             "sha256": "7b6d53d99c9ad5c64f61bee30ab53f94f4f3dd83bc7a5318bce0896bb56466cd"}
    d = extra if k == "137" else src["referenceOnly"] if k == TEST else src["originals"][k]
    f = root / d["file"]
    with f.open("rb") as fp:
        if hashlib.file_digest(fp, "sha256").hexdigest() != d["sha256"]:
            raise ValueError(f"Wrong file {f}")
    return f


def read(root, k):
    import cv2
    f = original(root, k)
    if k == TEST:
        video = cv2.VideoCapture(str(f))
        try:
            for _ in range(31):
                ok, a = video.read()
                assert ok
        finally:
            video.release()
    else:
        a = cv2.imread(str(f), cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
    assert list(a.shape[1::-1]) == CAM[k]["size"]
    return a


def references(root, folder):
    """Rectified views for local comparison. No raw image enters the game."""
    import cv2
    folder.mkdir(parents=True, exist_ok=True)
    y, x = np.mgrid[:648, :1152]
    for k in CAM:
        a = read(root, k)
        u, v, w = CAM[k]["window"]
        uv = radial(k, (np.stack([x, y], -1)+.5) * w/1152 + [u, v]) - .5
        dst = cv2.remap(a, uv.astype("f"), None, cv2.INTER_CUBIC)
        file = folder/f"bar{k}.jpg"
        if not cv2.imwrite(str(file), dst, [cv2.IMWRITE_JPEG_QUALITY, 97]):
            raise OSError(file)


def front(source):
    """Read the ten inclined facets and verify the actual pore samples."""
    asset = json.loads(source.read_text())
    ring, inner = np.array(asset["front"]), np.array(asset["pore"])
    assert ring.shape == inner.shape == (10, 3)
    return asset["luminance"], ring, inner


def readings(native84, source):
    """Sample only Joe deSousa's CC0 #84 on the visible east-facing facets."""
    js, ring, inner = front(source)
    pos = []
    steps = 6
    for j in range(len(ring)):
        k = (j+1) % len(ring)
        for a, b, c in [(inner[j], ring[j], ring[k]), (inner[j], ring[k], inner[k])]:
            for row in range(steps+1):
                for i in range(steps+1-row):
                    pos.append(a + (b-a)*i/steps + (c-a)*row/steps)
    # Use the median over 7 x 7 native pixels. Blend uncertain rims and
    # the far side in the shader instead of projecting a world photograph.
    lum = []
    for x, y in np.floor(project("84", pos)).astype(int):
        if y + 3 >= native84.shape[0]:
            lum.append(0)  # buried under the toe, outside #84
            continue
        stamp = native84[y-3:y+4, x-3:x+4].astype(float) @ [.0722, .7152, .2126]
        lum.append(round(float(np.median(stamp))))
    encoded = base64.b64encode(bytes(lum)).decode()
    return encoded, encoded == js


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache", type=Path)
    p.add_argument("--out", type=Path)
    p.add_argument("--source", type=Path, default=Path("web/iceland/forebank.json"))
    args = p.parse_args()
    print(json.dumps(controls(), indent=1))
    if args.cache:
        code, ok = readings(read(args.cache, "84"), args.source)
        if args.out:
            references(args.cache, args.out)
        if not ok:
            print(code)
            raise ValueError("The east face luminance differs from forebank.json")
        print("Verified", sum(v > 0 for v in base64.b64decode(code)), "valid #84 readings")


if __name__ == "__main__":
    main()
