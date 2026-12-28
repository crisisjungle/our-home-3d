"""Compare the west pier strips at the existing unmodified camera poses.

Use --plates DIR (glass2.jpg, reliefCat87-960.jpg), --render DIR
once per render set and optionally --front front.jpg. Use the Wglass
and Wwheel views exported by west-arcade-fit.py --views FILE.
The small, clipped Wglass regions are deliberately included. The
camera was fit to the window frame. These are source-plate checks,
not independent measurements of shape or depth.
"""
import argparse
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np

arcade = runpy.run_path(str(Path(__file__).with_name('west-arcade-fit.py')))
MARKS = {
    'Wglass': ('glass2', (1533, 960), [
        ('heads', [16, 159, 775, 932], 427, 16, 21),
        ('niches', [17, 159, 775, 931], 367, 17, 36),
        ('upper', [15, 159, 775, 933], 463, 15, 53),
        ('lower-N', [15, 154], 970, 15, 51),
        ('lower-S', [777, 931], 982, 25, 52),
        ('brackets-N', [17, 154], 1043, 17, 23),
        ('brackets-S', [776, 931], 1052, 22, 23),
        ('caps', [85, 158, 774, 846, 920], 100, 35, 50),
        ('tympana', [75, 154, 771, 846, 921], 677, 33, 75),
        ('middle', [75, 154, 771, 846, 921], 799, 34, 46),
        ('toe', [75, 154, 771, 846, 921], 1145, 34, 45)]),
    'Wwheel': ('reliefCat87-960', (1508, 960), [
        ('leaf-tips', [69, 873], 160, 34, 49),
        ('ogees', [56, 890], 259, 44, 54),
        ('arris-hi', [60, 897], 406, 54, 88),
        ('arris-mid', [60, 897], 587, 54, 88),
        ('arris-lo', [60, 897], 778, 54, 88),
        ('fillets', [60, 897], 888, 54, 40),
        ('leaves', [71, 876], 934, 34, 49),
        ('volutes', [55, 895], 1021, 44, 54)]),
}
# Wider photograph checks only the two inner axes. Those four figures
# were registered from Wglass, not the distant view. The rest of the wide
# photograph contributes the outer figures and upper gable outlines.
WIDE = [
    ('inner-up', [496, 645], 263, 10, 19),
    ('inner-low', [497, 646], 379, 10, 21),
]


def score(directory, plates, front, verbose):
    observed = []
    for view, (source, shape, marks) in MARKS.items():
        model = cv.imread(str(directory/(view+'.jpg')), cv.IMREAD_GRAYSCALE)
        photo = cv.imread(str(plates/(source+'.jpg')), cv.IMREAD_GRAYSCALE)
        assert photo.shape == model.shape == shape
        print(directory.name, view)
        # Same search window across versions. Report the fixed-pixel value
        # separately. The local 18 px search is a diagnostic, not a warp.
        points = arcade['measure'](photo, model, marks, 18, verbose)
        arcade['summary'](view, points)
        observed.append(points)
    arcade['summary']('Strips', np.vstack(observed))
    if front:
        model = cv.imread(str(directory/'west.jpg'), cv.IMREAD_GRAYSCALE)
        photo = cv.imread(str(front), cv.IMREAD_GRAYSCALE)
        assert model.shape == (800, 1200) and photo.shape == (1280, 1920)
        photo = cv.resize(photo, (1200, 800), interpolation=cv.INTER_AREA)
        points = arcade['measure'](photo, model, WIDE, 15, verbose)
        arcade['summary']('Wider view, two inner axes', points)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plates', type=Path, required=True)
    parser.add_argument('--front', type=Path)
    parser.add_argument('--render', type=Path, action='append', required=True)
    parser.add_argument('--verbose', action='store_true')
    args = parser.parse_args()
    for directory in args.render:
        score(directory, args.plates, args.front, args.verbose)
