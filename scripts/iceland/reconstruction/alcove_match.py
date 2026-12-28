"""Cross-season measurements below the upper lookout at Kirkjufellsfoss.

These are image measurements only. Work in the original (undownsampled)
photo coordinate systems. Do not count overlapping crops as new cameras.
The released outdoor model is used offline for inference. No training,
network access, or photo decoding in the game is required for matching.
"""

import argparse
import hashlib
import os
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

WORK = Path("work/match13")
ROMA = "c7a45c80d41ad788a63c641d1b686d7cb3f297f40097c6f4e75039889e5cc8ba"
DINO = "d5383ea8f4877b2472eb973e0fd72d557c7da5d3611bd527ceeb1d7162cbf428"
IMAGES = {
    76: (
        "refs/air14/candidates/g076.jpg",
        "d8ed91e1d1adb6093fa0febeec27dc8dbb375d884f8030cd9b31343e6bdd2b43",
    ),
    24: (
        "refs/air14/candidates/g024.jpg",
        "09820bbafb766953391e68ce8257ded00ba8b8841aefb3c8ee4f630486387e15",
    ),
    83: (
        "refs/native/83.jpg",
        "2aab2bc07ae6dede096bde8999915346ca149b729128b551caff35d8eea80989",
    ),
    84: (
        "refs/native/84.jpg",
        "6c87b72179b0642a398c878db82d638c5864ed03742bfae7fdb205a634fd12a0",
    ),
    135: (
        "refs/commons/135.jpg",
        "391b3d5eaceaf4f34a3ef25a67ea79b22b627f413d32a77cf4d49c0f9251751f",
    ),
    137: (
        "refs/commons/137.jpg",
        "7b6d53d99c9ad5c64f61bee30ab53f94f4f3dd83bc7a5318bce0896bb56466cd",
    ),
    68: (
        "refs/extra/geo-68-full.jpg",
        "dc552996e4df4daa8ee3c408567c99b270fe7f8efe52666d7e211661d9cacf38",
    ),
    145: (
        "refs/field13/originals/g145.jpg",
        "507e9dc129d7033cb18d1af259db41319ad271e7a49ab9ad29ce1b60901abbb0",
    ),
}
# (first image, second image, first crop, second crop). The adjacent
# view of the old footbridge constrains scale. The July and May views
# are reserved for corroboration, including different levels of spray.
COMMON = (2280, 580, 4350, 1960)
WEST = (2540, 689, 3755, 1499)
PAIRS = {
    "qa": (76, 135, (625, 1750, 1333, 2222), (106, 1657, 1462, 2561)),
    "qb": (76, 135, (497, 1869, 1349, 2437), (0, 1811, 1605, 2881)),
    "qc": (76, 135, (583, 1954, 1249, 2398), (288, 2011, 1500, 2819)),
    "qd": (76, 135, (824, 1780, 1280, 2084), (723, 1739, 1461, 2231)),
    "qe": (76, 135, (698, 2040, 1202, 2376), (508, 2076, 1396, 2668)),
    "qf": (76, 24, (853, 1373, 1453, 1773), (0, 0, 1170, 780)),
    "qg": (76, 24, (898, 1659, 1378, 1979), (0, 675, 1182, 1463)),
    "qh": (76, 24, (850, 1830, 1372, 2178), (0, 996, 1116, 1740)),
    "qi": (76, 24, (752, 1456, 1364, 1864), (0, 130, 1248, 962)),
    "qj": (135, 24, (700, 1258, 1540, 1818), (0, 0, 996, 664)),
    "qk": (135, 24, (838, 1730, 1504, 2174), (0, 796, 1296, 1660)),
    "ql": (135, 24, (781, 1920, 1507, 2404), (0, 1073, 1320, 1953)),
    "qm": (76, 84, (675, 1518, 1239, 1894), (1505, 1742, 1985, 2062)),
    "qn": (76, 84, (714, 1668, 1356, 2096), (1514, 1797, 2084, 2177)),
    "qo": (76, 84, (570, 1809, 1278, 2281), (1368, 1847, 1986, 2259)),
    "qp": (76, 84, (617, 1433, 1283, 1877), (1472, 1658, 2108, 2082)),
    "qq": (76, 145, (656, 1392, 1298, 1820), (3392, 850, 4142, 1350)),
    "qr": (76, 145, (715, 1634, 1243, 1986), (3375, 1020, 4143, 1532)),
    "qs": (76, 24, (970, 1242, 1762, 1770), (300, 692, 1650, 1592)),
    "qt": (76, 24, (1260, 1136, 2040, 1656), (802, 937, 1834, 1625)),
    "qu": (76, 24, (1210, 1430, 1894, 1886), (681, 1200, 1797, 1944)),
    "qv": (76, 24, (1104, 1544, 2034, 2164), (530, 1497, 1880, 2397)),
    "qw": (76, 24, (1300, 1124, 2260, 1764), (897, 1067, 2097, 1867)),
    "qx": (135, 76, (1800, 1010, 3954, 2446), (1118, 1199, 2114, 1863)),
    "qy": (76, 135, (60, 1290, 990, 1910), (0, 1047, 1350, 1947)),
    "qz": (76, 135, (1615, 1312, 2563, 1944), (3988, 1052, 5872, 2308)),
    "ra": (84, 145, (852, 1520, 2040, 2312), COMMON),
    "rb": (84, 145, (834, 1566, 1614, 2086), WEST),
    "rc": (84, 145, (1230, 1620, 2040, 2160), (3140, 690, 4220, 1410)),
    "rd": (84, 145, (515, 1460, 1805, 2320), (1870, 568, 3820, 1868)),
    "xd": (83, 84, (0, 1150, 720, 1630), (1130, 1576, 2210, 2296)),
    "xe": (84, 137, (852, 1520, 2040, 2312), (572, 915, 1772, 1715)),
    "xf": (84, 68, (852, 1520, 2040, 2312), (666, 638, 1638, 1286)),
    "xg": (68, 145, (666, 638, 1638, 1286), COMMON),
    "xh": (68, 145, (808, 693, 1348, 1053), WEST),
    "ka": (137, 145, (572, 915, 1772, 1715), COMMON),
    "kb": (137, 145, (695, 952, 1505, 1492), WEST),
    "kc": (137, 145, (1034, 952, 1844, 1492), (3140, 690, 4220, 1410)),
    "kd": (137, 145, (400, 900, 1570, 1680), (1870, 568, 3820, 1868)),
    "xc": (135, 84, (0, 1130, 1470, 2110), (1166, 1560, 2096, 2180)),
    "na": (135, 84, (1190, 774, 2618, 1726), (2210, 1540, 3080, 2120)),
    "nb": (135, 84, (3390, 920, 5868, 2572), (2660, 1420, 4220, 2460)),
    "nc": (135, 83, (3390, 920, 5868, 2572), (1250, 1005, 2564, 1881)),
    "nd": (135, 83, (0, 1244, 1470, 2224), (0, 1144, 840, 1704)),
    "ne": (135, 83, (1219, 842, 2539, 1722), (841, 1111, 1579, 1603)),
    "ng": (135, 84, (0, 1180, 1440, 2140), (1320, 1636, 2100, 2156)),
    "nf": (135, 145, (0, 1230, 1230, 2050), (3230, 730, 4070, 1290)),
    "nh": (135, 137, (0, 1180, 1440, 2140), (999, 991, 1905, 1595)),
    "nk": (135, 68, (0, 1180, 1440, 2140), (1040, 716, 1670, 1136)),
    # Higher-resolution crops for the dark east-facing elbow. The liquid
    # veil in 135 covers most of the northern side. Do not infer an edge
    # from the drop-off of the correlation on that side.
    "sa": (135, 84, (0, 1460, 1380, 2380), (1318, 1680, 2098, 2200)),
    "sb": (135, 84, (0, 1690, 1410, 2630), (1339, 1780, 2059, 2260)),
    "sc": (135, 84, (0, 1100, 1830, 2320), (1090, 1560, 2350, 2400)),
    "sd": (135, 83, (0, 1540, 1470, 2520), (0, 1150, 720, 1630)),
    "se": (135, 83, (0, 938, 2040, 2298), (0, 930, 1044, 1626)),
    "sf": (135, 145, (0, 1400, 1560, 2440), (3035, 825, 4265, 1645)),
    "sg": (135, 145, (0, 1630, 1380, 2550), (3190, 925, 4300, 1665)),
    "sh": (135, 145, (0, 1450, 960, 2090), (3434, 935, 4034, 1335)),
    "si": (135, 145, (0, 1930, 1200, 2730), (3220, 1160, 4210, 1820)),
    "sj": (84, 145, (1280, 1680, 2015, 2170), (2830, 630, 4180, 1530)),
    "sk": (84, 145, (1270, 1760, 2050, 2280), (2772, 860, 4167, 1790)),
    "sl": (83, 145, (0, 1040, 1020, 1720), (3100, 772, 4330, 1592)),
    "sm": (83, 84, (0, 1028, 888, 1620), (1310, 1590, 2270, 2230)),
    "sn": (135, 137, (0, 1240, 1788, 2432), (916, 925, 1906, 1585)),
    "so": (135, 68, (0, 1174, 1764, 2350), (984, 775, 1719, 1265)),
    # CC0 near field. Keep the visitors above the cliff in 76 and the
    # observer in 24 outside all photometric masks.
    "pa": (76, 135, (0, 1330, 1632, 2418), (0, 1094, 2130, 2514)),
    "pb": (76, 135, (390, 1380, 1380, 2040), (129, 1214, 1515, 2138)),
    "pc": (76, 135, (352, 1660, 1312, 2300), (70, 1560, 1570, 2560)),
    "pd": (76, 135, (568, 1840, 1318, 2340), (300, 1800, 1512, 2608)),
    "pe": (76, 135, (0, 980, 2160, 2420), (0, 700, 2790, 2560)),
    "pf": (76, 135, (1398, 895, 3090, 2023), (3260, 704, 5834, 2420)),
    "pg": (76, 84, (0, 1230, 1590, 2290), (1080, 1510, 2100, 2190)),
    "ph": (76, 84, (370, 1456, 1426, 2160), (1330, 1650, 2074, 2146)),
    "pi": (76, 84, (582, 1573, 1362, 2093), (1482, 1784, 2040, 2156)),
    "pj": (76, 83, (289, 1270, 1951, 2378), (0, 940, 1020, 1620)),
    "pk": (76, 83, (431, 1402, 1325, 1998), (0, 1182, 660, 1622)),
    "pl": (76, 145, (0, 1244, 1638, 2336), (2508, 660, 4128, 1740)),
    "pm": (76, 145, (94, 1410, 1318, 2226), (2992, 836, 4162, 1616)),
    "pn": (76, 137, (174, 1346, 1614, 2306), (902, 892, 1886, 1548)),
    "po": (76, 68, (323, 1400, 1391, 2112), (946, 690, 1666, 1170)),
    "pp": (76, 135, (1465, 1734, 2899, 2690), (1050, 2188, 3648, 3920)),
    "pq": (76, 24, (744, 1175, 2214, 2155), (0, 558, 2280, 2078)),
    "pr": (76, 24, (1540, 1125, 3064, 2141), (567, 741, 3015, 2373)),
    "ps": (76, 24, (1750, 1120, 3700, 2420), (1344, 1199, 3504, 2639)),
    "pt": (76, 24, (490, 1425, 1360, 2005), (0, 524, 1308, 1396)),
    "pu": (135, 24, (0, 1180, 1524, 2196), (0, 286, 1410, 1226)),
    "pv": (135, 24, (3050, 635, 5840, 2495), (692, 835, 3302, 2575)),
    "pw": (76, 84, (350, 950, 2840, 2610), (1400, 1280, 4232, 3168)),
    "px": (76, 84, (680, 847, 1940, 1687), (1500, 1245, 2820, 2125)),
    "py": (76, 84, (1310, 1120, 2660, 2020), (2560, 1560, 3982, 2508)),
    "pz": (76, 83, (1338, 1012, 2796, 1984), (1220, 980, 2660, 1940)),
}


def check(path, expected):
    with open(path, "rb") as f:
        sha = hashlib.file_digest(f, "sha256").hexdigest()
    if sha != expected:
        raise ValueError(f"Unexpected SHA256 {sha} for {path}")
    return path


def model(device, size=(448, 672), up=(608, 912)):
    import romatch
    import torch

    def load(name, checksum):
        return torch.load(
            check(WORK / name, checksum), map_location="cpu", weights_only=True
        )

    torch.manual_seed(317)
    torch.set_num_threads(6)
    cv2.setNumThreads(3)
    with torch.inference_mode():
        return romatch.roma_outdoor(
            device=device,
            weights=load("roma_outdoor.pth", ROMA),
            dinov2_weights=load("dinov2_vitl14_pretrain.pth", DINO),
            upsample_preds=True,
            coarse_res=size,
            upsample_res=up,
            amp_dtype=torch.float16 if device == "mps" else torch.float32,
            symmetric=True,
            use_custom_corr=False,
        ).eval()


def measurements(net, pa, pb, ba, bb):
    import torch

    def read(p, box):
        with Image.open(p) as f:
            return f.crop(box).convert("RGB")

    with torch.inference_mode():
        w, c = net.match(read(pa, ba), read(pb, bb))
        w = w.float().cpu().numpy().squeeze()
        c = c.float().cpu().numpy().squeeze()
    h, width = c.shape
    width //= 2
    scale = np.array([width, h, width, h], dtype="f")
    a = (w + 1) * scale / 2 - 0.5
    fwd = np.ascontiguousarray(a[:, :width])
    rev = np.ascontiguousarray(a[:, width:])
    x, y = np.split(fwd, 2, -1)
    # Reject one-way hits (e.g. a bright sliver of spray rather than
    # the stone under it). The error is in matcher pixels, not metres.
    b = cv2.remap(rev[:, :, :2], y, None, cv2.INTER_LINEAR)
    z = cv2.remap(c[:, width:], y, None, cv2.INTER_LINEAR)
    error = np.linalg.norm(b - x, axis=-1)
    sure = np.sqrt(z * c[:, :width])
    src = np.array([*ba[:2], *bb[:2]], "f")
    dst = np.array([*ba[2:], *bb[2:]], "f")
    pts = src + (fwd + 0.5) * (dst - src) / scale
    return pts, sure, error


def save(net, path, pa, pb, ba, bb):
    pts, c, d = measurements(net, pa, pb, ba, bb)
    use = (c > 0.065) & (d < 4.5)
    print(
        path,
        "of",
        c.shape,
        "two-way",
        int(use.sum()),
        "above 0.65",
        int(((c > 0.65) & (d < 1.25)).sum()),
        flush=True,
    )
    tmp = path.with_suffix(".temp.npz")
    np.savez_compressed(
        tmp, xy=pts[use], certainty=c[use], fb=d[use], a=ba, b=bb, size=c.shape
    )
    os.replace(tmp, path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    parser.add_argument("--pairs", nargs="+", choices=list(PAIRS), default=list(PAIRS))
    args = parser.parse_args()
    net = model(args.device)
    for key in args.pairs:
        i, j, a, b = PAIRS[key]
        save(net, WORK / f"{key}.npz", check(*IMAGES[i]), check(*IMAGES[j]), a, b)
