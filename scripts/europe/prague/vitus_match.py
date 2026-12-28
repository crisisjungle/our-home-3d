"""Report sRGB averages in ten corresponding regions of the nave.

These diagnostic samples reuse the source used for lighting calibration.
They are not a geometric accuracy test. A crest, pane or column can move
inside the rectangle without materially changing a mean.
"""
from pathlib import Path
import argparse
import cv2
import numpy as np
import vitus_art as art

SAMPLES=[
    ('first pier',80,201,151,525),('second pier',227,243,279,526),
    ('nave',375,260,433,518),('east windows',510,245,597,341),
    ('vault',485,24,584,171),('pavement',290,680,390,729),
    ('pew',45,645,211,686),('Adalbert',482,560,536,594),
    ('wall',145,200,218,513),('choir',446,422,503,512),
]


def compare(path):
    view=cv2.imread(str(path))
    if view is None or view.shape[:2]!=(734,1100):
        raise ValueError('Run verify-vitus.cjs 12 first')
    source=cv2.resize(art.photo('u5'),(1100,734),interpolation=cv2.INTER_AREA)
    print(art.SOURCE['u5']['author'],art.SOURCE['u5']['source'])
    print('                     photo RGB     model RGB    15th–85th percentiles')
    for label,x,y,X,Y in SAMPLES:
        regions=[im[y:Y,x:X,::-1].astype('f4') for im in (source,view)]
        means=[np.rint(r.mean(axis=(0,1))).astype(int) for r in regions]
        contrast=[np.percentile(r.mean(axis=-1),[15,85]).astype(int) for r in regions]
        print(f'{label:18}',*means,'  ',*contrast)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--view',type=Path,default=Path('room/v12.jpg'))
    if Path.cwd().is_relative_to(art.ROOT):
        raise SystemExit('Use a scratch directory to keep source photos out of the repository')
    compare(parser.parse_args().view)
