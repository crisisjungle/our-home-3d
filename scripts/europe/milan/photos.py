"""Generate the metric UV atlases for the Duomo. Python 3.12, numpy and OpenCV."""
import argparse
import hashlib
from pathlib import Path
import subprocess

import cv2 as cv
import numpy as np


OUT = Path(__file__).resolve().parents[3] / 'web/europe/milan'
COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/'
FRONT = '2/21/Milan-duomo-front-facade.jpg'  # Skarkkai, CC0
ROOF = 'd/d2/Milano_-_Roof_of_Duomo_-_panoramio.jpg'  # Michael Paraskevas, CC BY-SA 3.0
FLYER = '7/73/Flying_buttress_Milan.jpg'  # Bruno Sudret, CC BY 4.0
NORTH = '6/65/A_bronze_door_at_Duomo_%28Milan%29.jpg'  # Yair Haklai, CC BY-SA 4.0
SOUTH = 'b/ba/A_bronze_door_at_Duomo_%28Milan%29-2.jpg'  # Yair Haklai, CC BY-SA 4.0


def fetch(path, url):
    if not path.is_file():
        subprocess.run(['curl', '--fail', '--location', '--max-time', '480', url, '-o', str(path)], check=True)
    photo = cv.imread(str(path))
    if photo is None:
        raise ValueError(path)
    return photo


def save(name, photo, quality=86):
    file = OUT / (name + '.webp')
    assert cv.imwrite(str(file), photo, [cv.IMWRITE_WEBP_QUALITY, quality])
    print(name, file.stat().st_size)

def blocks(dst):
    # Photograph four individual blocks precisely where the stone runs up
    # to the sloping rib. Reproject the quadrilaterals out of the roof plane.
    roof = fetch(dst / 'm2_5-full.jpg', COMMONS + ROOF)[1099:, 284:]
    assert hashlib.sha256((dst / 'm2_5-full.jpg').read_bytes()).hexdigest() == 'c7675cb3f237e7329fc837e038a773e60a322419139b59ff22c32a8550307ac2'
    stone = fetch(dst / 'm3_0-full.jpg', COMMONS + FLYER)[682:, :]
    assert hashlib.sha256((dst / 'm3_0-full.jpg').read_bytes()).hexdigest() == 'c136ee7a0d1e3827b05201318aa321cb8c50dcd56cbac9fe48f304ec637cfaf4'
    def atlas(src, quads, side, weight):
        patches = []
        for q in quads:
            transform = cv.getPerspectiveTransform(np.float32(q), np.float32([[0, 0], [side, 0], [side, side], [0, side]]))
            im = cv.warpPerspective(src, transform, (side, side), flags=cv.INTER_LANCZOS4).astype(np.float32)
            mean = im.mean(axis=(0, 1))
            # Keep the mineral discolouration but remove the overall cast
            # and exposure. Runtime lighting comes from the city's sun.
            im = 184. + (im - mean) * weight + (mean - mean.mean()) * .33
            patches.append(np.uint8(np.clip(im, 17, 255)))
        return np.vstack([np.hstack(patches[:2]), np.hstack(patches[2:])])
    save('terrace', atlas(roof, [
        [(349, 80), (475, 109), (406, 148), (240, 117)],
        [(514, 115), (633, 150), (597, 190), (441, 150)],
        [(645, 163), (779, 192), (765, 244), (601, 208)],
        [(674, 133), (804, 158), (794, 198), (643, 167)],
    ], 128, 1.28), 95)
    save('marble', atlas(stone, [
        [(40, 127), (81, 130), (81, 202), (43, 198)],
        [(36, 392), (111, 403), (112, 475), (37, 462)],
        [(43, 215), (101, 219), (101, 263), (43, 256)],
        [(57, 270), (103, 272), (102, 319), (59, 313)],
    ], 80, 1.13), 95)

def outer_doors(dst):
    patches = []
    for key, url, points, digest in [
        ('t1_7', NORTH, [(137, 39), (409, 39), (424, 645), (118, 643)],
         '2191bfd4e9a15ba7fc452f8bd485c4fa64d41b257ff667d7a64546a77d996b80'),
        ('d0', SOUTH, [(164, 81), (394, 80), (415, 595), (151, 596)],
         'd10c12847e5717019041087ef3484f02362f3b83aac6e2700c285233da257d7e'),
    ]:
        thumb = 'thumb/' + url + '/960px-' + url.split('/')[-1]
        file = dst / (key + '-960.jpg')
        src = fetch(file, COMMONS + thumb)
        assert src.shape[1] == 960 and hashlib.sha256(file.read_bytes()).hexdigest()==digest
        transform = cv.getPerspectiveTransform(np.float32(points)*(960/500), np.float32([[0, 0], [512, 0], [512, 1088], [0, 1088]]))
        patches.append(cv.warpPerspective(src, transform, (512, 1088), flags=cv.INTER_LANCZOS4))
    save('side', np.hstack(patches), 90)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    dst = parser.parse_args().work
    dst.mkdir(parents=True, exist_ok=True)
    front = fetch(dst / 'front.jpg', COMMONS + FRONT)
    assert hashlib.sha256((dst / 'front.jpg').read_bytes()).hexdigest() == '7a2198576117e0f30b7bff81ca3dd0962639bbda421bfc3a99035ff68eafffbf'
    # Back-project a metric grid to the uncropped 3888x2592 image. Horizontal
    # calibration from the 66 m exterior, centre-line and the five portals.
    # Unlike the portal piers, the upper screens and pinnacles are free standing
    # and get individual geometry. Those pixels are deliberately not projected.
    ppm = 34
    j, i = np.indices((48 * ppm, 68 * ppm), dtype=np.float32)
    z = (i + .5) / ppm - 34
    y = 48 - (j + .5) / ppm
    # The offset portal is obscured by a bird. Use the moulding on its mate
    # only where occluded. Below the spectators use separate steps and plinths.
    z = np.where((z < -20.3) & (z > -27.2) & (y > 10.95) & (y < 21.7), -z - .2, z)
    y = np.maximum(y, 2.37)
    u = (456.5 + (10.46 * z) / (1 + .00275 * y) - .02 * y) * 4.05
    v = (578 - (10.32 * y) / (1 + .00275 * y)) * 4.05
    west = cv.remap(front, u, v, cv.INTER_LANCZOS4)
    save('west', west)
    blocks(dst)
    outer_doors(dst)


if __name__ == '__main__':
    main()
