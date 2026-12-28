"""Measurement windows on six independent photographs of the upper pool.

The Pexels photographs are external references only. Use their landmarks
to register cameras, not as textures or Gaussian training images. Keep
the wet shelf measurements separate from both dry registration windows.
"""

import argparse
import json
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import IMAGES

HERE = Path(__file__).parent
PHOTOS = json.loads((HERE / "chute-reference.json").read_text())
DIR = Path("work/south18")
TARGETS = {
    "island": json.loads((HERE / "tooth-control.json").read_text())["island"],
    "wall": json.loads((HERE / "throat-crops.json").read_text())["wall"],
    "ledge": json.loads((HERE / "chute-crops.json").read_text())["ledge"],
}
# Top left and bottom right in each native sensor.
CROPS = {
    "A": [[287, 1541, 1217, 2334], [1046, 1584, 1870, 2328], [0, 1458, 794, 1987]],
    "M": [[658, 1930, 1942, 3052], [1556, 1840, 2844, 3028], [0, 1764, 1234, 2587]],
    "Z": [[775, 1652, 1904, 2630], [1672, 1594, 2794, 2613], [0, 1520, 1265, 2364]],
    "G": [[225, 2432, 1307, 3416], [997, 2434, 2046, 3391], [0, 2224, 1035, 2914]],
    "D": [[691, 1750, 1772, 2661], [1452, 1752, 2439, 2702], [0, 1612, 1170, 2392]],
    "K": [[784, 1878, 1841, 2796], [1398, 1819, 2523, 2884], [0, 1701, 1287, 2559]],
}


def pairs():
    for k, windows in CROPS.items():
        for (group, ref), crop in zip(TARGETS.items(), windows):
            views = (
                [32, 36, 99, 76]
                if group == "ledge"
                else [32, 36, 99, 76, 24, 83, 84, 106]
            )
            for b in views:
                yield k, b, crop, ref[str(b)], group, DIR / f"eval-{k}-{group}-{b}.npz"


def detail_pairs():
    # Independent feature checks on the low-water steps. Localize the
    # bright falling branches by measuring the rock in the gaps.
    caps = {
        "A": [0, 1557, 761, 2064],
        "M": [91, 1986, 1264, 2768],
        "Z": [105, 1697, 1191, 2421],
        "G": [0, 2438, 719, 2918],
        "D": [0, 1715, 1118, 2460],
        "K": [0, 1830, 1280, 2684],
    }
    for i, a in enumerate(caps):
        for b in list(caps)[i + 1 :]:
            yield a, b, caps[a], caps[b], DIR / f"control-{a}-{b}.npz"


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    arg = p.parse_args()
    DIR.mkdir(exist_ok=True, parents=True)
    net = model(arg.device, size=(560, 560), up=(784, 784))
    assets = {k: check(PHOTOS[k]["path"], PHOTOS[k]["sha256"]) for k in CROPS}
    refs = {k: check(*IMAGES[k]) for k in {pair[1] for pair in pairs()}}
    for k, b, u, v, group, f in pairs():
        if not f.exists():
            save(net, f, assets[k], refs[b], u, v)
    for a, b, u, v, f in detail_pairs():
        if not f.exists():
            save(net, f, assets[a], assets[b], u, v)
