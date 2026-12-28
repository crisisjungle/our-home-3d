"""Make extra tiles for Piazza Navona's southern fountain.

The two sculptures use separate silhouettes from the front and rear.
The source photos, their crop windows and licence terms are itemised in
web/europe/place/CREDITS.txt. Only the stone within the traced outlines is
mapped. No spectator, water, sky or railing is part of the sampled texture.
"""

import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

HERE = Path(__file__).resolve().parent
FALLANER = "a9de7dfdf3c5db506a46803751616a6e282fcea979ace997f14ce29275f2f904"
VILLA = "3ef4ad9e0ee77765b455dd4d20cefc28cd8bc6910410bcf3efb64c531e2e44f9"


def read(cache, name, digest):
    path = cache / (name + ".jpg")
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected {name} source")
    return Image.open(path).convert("RGB")


def matte(im, box, outline):
    # Extend the sampled marble through the unused corners, to prevent
    # unrelated background colours bleeding into filtered silhouette edges.
    x, y, u, v = box
    mask = Image.new("L", (u - x, v - y))
    ImageDraw.Draw(mask).polygon([(a - x, b - y) for a, b in outline], 1)
    nearest = distance_transform_edt(1 - np.asarray(mask), return_indices=True, return_distances=False)
    return Image.fromarray(np.asarray(im.crop(box))[tuple(nearest)])


def pad(page, patch, x, y, n=6):
    pixels = np.pad(np.asarray(patch), ((n, n), (n, n), (0, 0)), mode="edge")
    page.paste(Image.fromarray(pixels), (x - n, y - n))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("cache", type=Path)
    p.add_argument("--output", type=Path, default=HERE.parents[2] / "web/europe/place")
    args = p.parse_args()
    back = read(args.cache, "d3_6-raw", FALLANER)
    sea = read(args.cache, "npM_7-full", VILLA)
    reef = read(
        args.cache, "npM_6-full", "7fb25cce0ccc847ccc1c766d1a0e5f3b8743c10be83116c84a765423f3795059"
    )
    carved = matte(
        back,
        (884, 2240, 1080, 2736),
        [
            (989, 2250),
            (1022, 2250),
            (1028, 2264),
            (1016, 2277),
            (1010, 2292),
            (1022, 2314),
            (1047, 2323),
            (1061, 2346),
            (1057, 2377),
            (1050, 2410),
            (1050, 2457),
            (1053, 2499),
            (1047, 2542),
            (1035, 2568),
            (1023, 2595),
            (999, 2668),
            (998, 2695),
            (1014, 2712),
            (979, 2726),
            (958, 2712),
            (976, 2665),
            (979, 2630),
            (988, 2592),
            (968, 2567),
            (945, 2541),
            (928, 2510),
            (916, 2498),
            (895, 2485),
            (895, 2477),
            (914, 2471),
            (922, 2438),
            (928, 2408),
            (928, 2367),
            (940, 2349),
            (973, 2322),
            (975, 2300),
            (963, 2288),
            (965, 2269),
        ],
    )
    triton = matte(
        sea,
        (1112, 592, 1376, 900),
        [
            (1217, 610),
            (1242, 611),
            (1257, 629),
            (1262, 658),
            (1286, 669),
            (1305, 694),
            (1334, 711),
            (1342, 724),
            (1336, 737),
            (1314, 730),
            (1279, 705),
            (1266, 728),
            (1257, 758),
            (1255, 791),
            (1261, 806),
            (1272, 815),
            (1292, 824),
            (1317, 816),
            (1340, 835),
            (1341, 854),
            (1335, 874),
            (1301, 881),
            (1181, 881),
            (1144, 868),
            (1134, 848),
            (1156, 836),
            (1157, 814),
            (1159, 800),
            (1167, 766),
            (1163, 732),
            (1155, 730),
            (1155, 710),
            (1167, 681),
            (1179, 670),
            (1215, 656),
            (1214, 625),
        ],
    )
    page = Image.new("RGB", (816, 512), (151, 148, 143))
    pad(page, carved, 8, 8)
    pad(page, triton, 220, 8)
    # South-east edge between a visitor's sleeve and the reflected iron
    # post. Use two uninterrupted stone bands; neither includes the iron.
    pad(page, back.crop((862, 2817, 1126, 2893)), 220, 334)
    pad(page, back.crop((896, 2917, 1160, 2988)), 220, 426)
    shell = matte(
        reef,
        (786, 465, 1086, 917),
        [
            (921, 496),
            (966, 503),
            (1004, 540),
            (1032, 540),
            (1056, 591),
            (1054, 644),
            (1044, 676),
            (1023, 698),
            (1012, 726),
            (1008, 755),
            (961, 807),
            (951, 895),
            (910, 892),
            (855, 861),
            (822, 840),
            (811, 801),
            (817, 737),
            (824, 714),
            (803, 696),
            (798, 661),
            (806, 653),
            (846, 665),
            (884, 636),
            (925, 630),
            (930, 579),
            (900, 531),
            (906, 509),
        ],
    )
    pad(page, shell, 504, 16)
    args.output.mkdir(exist_ok=True, parents=True)
    page.save(args.output / "moorSouth.webp", quality=92, method=6)


if __name__ == "__main__":
    main()
