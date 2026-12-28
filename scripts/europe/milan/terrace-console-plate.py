"""Build only the G61/62 weathering swatches. No image downloads.

Zairon, Strebewek 10, CC BY-SA 4.0. See the adjacent Milan credits.
The local coordinates refer to the same two edge crops as the fixed
terrace-figures calibration. No person, sculpture, skyline, column
outline or cast shadow is projected onto the mesh.
"""
import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

MILAN = Path(__file__).resolve().parents[3] / 'web/europe/milan'
DIGEST = '6dc6df9c4a021fd8ac48c68b09813368cfa6150ef248c52905f34f133205d75a'
# Clockwise, from top left. Spotted blade, pale stem, lighter and darker
# lower weathering. Stay inside the marble, clear of the edges and joints.
SAMPLES = (
    (62, [(146, 70), (170, 66), (227, 292), (198, 299)]),
    (61, [(439, 361), (490, 379), (446, 484), (409, 460)]),
    (62, [(260, 885), (309, 883), (345, 1047), (298, 1057)]),
    (61, [(381, 913), (418, 913), (373, 1053), (342, 1047)]),
)


def photograph(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Expected the original Strebewek 10, 3840 x 3007')
    return Image.open(path).convert('RGB')


def crop(image, tower):
    x = 3096 if tower == 61 else 0
    return image.crop((x, 625, x + 744, 1689))


def swatch(image, quad):
    xy = sum((quad[i] for i in (0, 3, 2, 1)), ())
    cut = image.transform((56, 160), Image.Transform.QUAD, xy, Image.Resampling.BICUBIC)
    rgb = np.asarray(cut, dtype=np.float32)
    # Retain the local variation, without baking the exposure or colour
    # temperature into the marble. Middle grey 174 sRGB = 0.423 linear.
    rgb *= 174 / np.median(rgb, axis=(0, 1))
    rgb = np.uint8(np.clip(np.rint(rgb), 44, 242))
    return np.pad(rgb, ((8, 8), (8, 8), (0, 0)), mode='edge')


def build(image):
    return Image.fromarray(np.hstack([swatch(crop(image, i), q) for i, q in SAMPLES]))


# Recorded before applying the finish. These polygons in the original
# two 744 x 1064 crops include real changes of relief and cast shadows.
# They are samples from the fitting image, not a held-out photograph.
REGIONS = {
    61: {
        'pillar': [(446,355),(487,380),(430,517),(397,483)],
        'aged':[(137,941),(167,924),(209,965),(180,989),(151,983)],
        'shield':[(459,335),(505,199),(588,67),(508,309)],
        'cap':[(415,57),(475,49),(447,120),(398,111)],
        'hood':[(327,329),(369,191),(441,130),(387,302)],
        'hood2':[(546,365),(635,189),(665,208),(630,356)],
        'hoodlow':[(496,492),(548,389),(597,393),(578,567),(494,562)],
        'shaded':[(370,963),(402,930),(415,986),(379,1057),(343,1051)],
        'body':[(398,491),(418,486),(423,501),(422,522),(463,531),(468,547),(444,556),(404,572),(375,618),(357,604),(346,567),(343,548),(351,525)],
        'seat':[(346,631),(381,659),(350,693),(336,725),(296,710),(314,665)],
        'neck':[(297,728),(341,743),(322,780),(295,797),(267,782)],
        'leaf':[(270,832),(306,848),(264,934),(232,959),(202,939),(218,898)]},
    62: {
        'pillar':[(255,339),(298,330),(319,407),(305,427),(338,495),(303,512)],
        'aged':[(145,87),(174,53),(250,234),(248,306),(209,330)],
        'shield':[(193,48),(207,10),(238,41),(283,243),(253,266)],
        'cap':[(65,293),(81,276),(127,298),(122,337),(83,329)],
        'hood':[(111,384),(150,390),(232,489),(234,548),(137,572)],
        'hood2':[(351,212),(373,222),(397,357),(351,355)],
        'hoodlow':[(385,345),(421,316),(460,445),(390,478)],
        'shaded':[(226,912),(350,889),(351,1011),(286,1001)],
        'body':[(306,445),(332,439),(365,472),(365,507),(381,576),(383,613),(345,614),(321,575),(314,526),(299,480)],
        'seat':[(342,643),(407,628),(431,673),(378,702)],
        'neck':[(365,703),(425,683),(441,751),(397,763),(375,733)],
        'leaf':[(407,788),(450,774),(503,890),(524,1028),(494,1053),(453,959)]}}


def compare(image, before, after):
    """Score unchanged review.cjs crop61 and crop62 views, no image alignment."""
    luma = np.array([.2126, .7152, .0722])
    results = []
    for tower, regions in REGIONS.items():
        ref = crop(image, tower)
        frames = [ref] + [Image.open(root / f'crop{tower}.jpg').convert('RGB')
                          for root in (before, after)]
        assert all(frame.size == ref.size for frame in frames)
        rgb = [np.asarray(frame) for frame in frames]
        group = []
        for name, polygon in regions.items():
            mask = Image.new('L', ref.size)
            ImageDraw.Draw(mask).polygon(polygon, 255)
            region = np.asarray(mask) > 0
            samples = [frame[region] for frame in rgb]
            medians = [np.rint(np.median(p, axis=0)).astype(int) for p in samples]
            err = [np.mean(abs((p.astype(float) - samples[0]) @ luma)) for p in samples[1:]]
            group.append(err)
            print(tower, name, 'RGB', *medians, 'Y MAE', np.round(err, 3))
        print(tower, 'mean over 12', np.mean(group, axis=0).round(3))
        results.extend(group)
    values = np.asarray(results)
    print('Mean over 24', values.mean(axis=0).round(3))
    print('Lower MAE', int(np.sum(values[:, 1] < values[:, 0])), 'of', len(values))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('original', type=Path)
    parser.add_argument('--output', type=Path, default=MILAN / 'terrace-console.webp')
    parser.add_argument('--compare', type=Path, nargs=2, metavar=('BEFORE', 'AFTER'),
                        help='Read two review.cjs output directories instead of writing the plate')
    args = parser.parse_args()
    image = photograph(args.original)
    if args.compare:
        compare(image, *args.compare)
        return
    base = np.asarray(Image.open(MILAN / 'attic.webp').convert('RGB'))
    assert base.shape == (2048, 1536, 3)
    assert np.all(base[276:496, 704:1056] == 171), 'Attic atlas region occupied'
    atlas = build(image)
    assert atlas.size == (288, 176)
    atlas.save(args.output, quality=92, method=6)
    print(args.output, args.output.stat().st_size)


if __name__ == '__main__':
    main()
