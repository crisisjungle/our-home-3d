"""Rectify five Joe deSousa photographs, then fit the south-side splats.
All use the same ENU frame as the terrain. The preferred order is
rectify, mesh fusion (south_stereo.py), then train. A new camera solve
is optional. See south_registration.py and south-lenses.json.
"""

import gc
import hashlib
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np

import consensus
import crown
import terracefit
from colour import initialise, projected
from depth import frontal
from fit import fit
from geo import Ground
from tie import camera

OUT = Path("work/cross11")
sources = json.loads(Path(__file__).with_name("south-lenses.json").read_text())["photos"]
ids = (99, 100, 82, 81, 98)
files = {k: "refs/native/" + str(k) + ".jpg" for k in ids}
dims = {k: np.array(sources[str(k)]["size"], float) for k in ids}
size = {k: d * 1920 / d[0] for k, d in dims.items()}


def poses(key="solved"):
    return {k: np.array(sources[str(k)][key]) for k in ids}


def fetch():
    from urllib.request import Request, urlopen

    for k in ids:
        p = Path(files[k])
        entry = sources[str(k)]
        if not p.exists():
            p.parent.mkdir(parents=True, exist_ok=True)
            req = Request(entry["url"], headers={"User-Agent": "Home-Iceland-Survey/1.0 (CC0 imagery)"})
            with urlopen(req, timeout=145) as response:
                raw = response.read(34_000_000)
            if hashlib.sha256(raw).hexdigest() != entry["sha256"]:
                raise ValueError(f"Unexpected file for {k}")
            p.write_bytes(raw)
        if hashlib.sha256(p.read_bytes()).hexdigest() != entry["sha256"]:
            raise ValueError(f"Check {p}")


def raw(p, k, U, W):
    # U coordinates in rectified 1920px frame to raw samples
    d = (U - 0.5 * size[k]).astype("f") / 960.0
    t = d.copy()
    for _ in range(6):
        a = (t * t).sum(-1, keepdims=True)
        t = d / (1.0 + np.float32(p[7]) * a + np.float32(p[8]) * a * a)
    return (t * 960.0 + (0.5 * size[k]).astype("f")) * np.float32(W / 1920.0)


def rectified(p, k, width, colour=False):
    src = cv2.imread(files[k], int(colour))
    H = round(size[k][1] * width / 1920.0)
    dst = np.zeros((H, width, *src.shape[2:]), np.uint8)
    for i in range(0, H, 256):
        y, x = np.mgrid[i : min(i + 256, H), :width]
        uv = (np.stack((x, y), axis=-1).astype("f") + 0.5) * (1920.0 / width)
        st = raw(p, k, uv, src.shape[1])
        dst[i : i + 256] = cv2.remap(src, st - 0.5, None, cv2.INTER_LANCZOS4)
    return dst


def bake(state, keys=ids):
    cams = {}
    for k in keys:
        p = state[k]
        w = int(dims[k][0])
        f = str(OUT / f"raw{k}.png")
        im = rectified(p, k, w, True)
        cv2.imwrite(f, im, [cv2.IMWRITE_PNG_COMPRESSION, 1])
        M = np.diag([w / 1920.0, w / 1920.0, 1.0]) @ camera(p[:7], size[k])
        cams[k] = dict(file=f, id=k, P=M.tolist())
    (OUT / "raw.json").write_text(json.dumps(cams))


def setup(key, pitch, g=None, mode="normal"):
    c = key == "crown"
    if g is None:
        g = Ground(True)
    if c:
        G, N = crown.surface(g, pitch)
        land = g.points(-51, 603, 724, 2130, 0.5)[::-1].copy().astype("f")
        weights = [(82, 0.85), (99, 0.93), (100, 0.97), (98, 0.50)]
        if mode == "four":
            weights.insert(2, (81, 0.84))
    else:
        G, N = terracefit.surface(g, pitch)
        land = g.points(-184.0, 904.0, 160.0, 1140.0, 0.5)[::-1].copy().astype("f")
        weights = [(82, 0.88), (99, 0.92), (81, 0.86), (100, 0.98), (98, 0.50)]
    cams = {int(k): v for k, v in json.load(open(OUT / "raw.json")).items()}
    views = [projected(cams[k], G, N, land, ratio) for k, ratio in weights]
    density = np.array([v["ref"][:, :, 3].sum() for v in views[:-1]])
    for v, w in zip(views, (density.mean() / density) ** (0.84 if c else 0.71)):
        v["ref"][:, :, 3] *= np.float32(w)
    p, rot, sigma, pitch, V, grid, mask = initialise(G, N, pitch, views)
    inc = (
        (N[mask, 2] - N[mask, 1]) * np.float32(0.5**0.5)
        if c
        else N[mask, 2] * np.float32(0.75**0.5) - N[mask, 1] * 0.5
    )
    sigma[:, 1] = (0.722 if c else 0.744) * pitch / np.clip(inc, 0.3, 1.0)
    sigma[:, 2] = (0.142 if c else 0.176) * pitch
    return p, rot, sigma, pitch, V, grid, mask


def broad(g, pitch=0.62):
    G = g.points(-16.0, 488.0, 815.0, 1515.0, pitch)[::-1].copy().astype("f")
    N = frontal(G)
    land = g.points(-250, 780, 370, 2050, 0.72)[::-1].copy().astype("f")
    cams = {int(k): v for k, v in json.load(open(OUT / "raw.json")).items()}
    views = [projected(cams[k], G, N, land, s) for k, s in [(82, 0.64), (99, 0.82), (100, 0.86), (98, 0.5)]]
    return initialise(G, N, pitch, views)


def run_all(folder):
    g = Ground()
    g.details(json.load(open(OUT / f"{folder}.json")))
    for name, pitch in [("face", 0.62), ("crown", 0.32), ("terrace", 0.34)]:
        for train in ("adam", "robust"):
            if name == "face" and train == "robust":
                continue
            start = time.time()
            tag = name + "-" + folder
            s = broad(g, pitch) if name == "face" else setup(name, pitch, g)
            if train == "adam":
                fit(tag, 64 if name == "face" else 56 if name == "crown" else 48, s)
            else:
                consensus.train(tag, iters=9, setup=s)
            print("done", tag, train, time.time() - start, flush=True)
            del s
            gc.collect()


def train_crags():
    """Regenerate the two affected fits on the corrected crown. Neither
    climbing report nor drone view is used as a colour target."""
    from crown_views import WORK
    g = Ground()
    g.details(json.loads((WORK / 'candidate.json').read_text()))
    for tag, pitch, epochs in [('face',.62,72),('crown',.32,72),('crown4',.32,80)]:
        start=time.time()
        if tag=='face':
            inputs=broad(g,pitch)
        else:
            inputs=setup('crown',pitch,g,'four' if tag=='crown4' else 'normal')
        fit(tag+'-crags',epochs,inputs)
        print(tag,'seconds',round(time.time()-start,1),flush=True)
        del inputs
        gc.collect()


if __name__ == "__main__":
    cv2.setNumThreads(4)
    OUT.mkdir(parents=True, exist_ok=True)
    if "fetch" in sys.argv:
        fetch()
    if "rectify" in sys.argv:
        state = poses()
        if "refit" in sys.argv:
            state = {int(k): np.array(v) for k, v in json.load(open(OUT / "poses1.json")).items()}
        bake(state)
    if "train" in sys.argv:
        run_all("ridge")
    if "crags" in sys.argv:
        train_crags()
