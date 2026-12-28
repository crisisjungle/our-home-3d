"""Local photometric check for west-interior.cjs --piers. No network access."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

# Fixed in the comparison frame, not individually aligned on the renders.
# Some bordering stone or background remains due to perspective differences.
BOXES = {
    'mn53': {
        'capital': [(386,103,411,155),(103,218,127,250),(356,212,381,252),(154,275,165,300)],
        'shaft': [(396,203,423,282),(39,216,57,277),(101,288,114,373),(367,283,390,361),
                  (133,340,151,437),(342,331,355,406),(6,407,31,495),(446,411,467,502),(90,416,104,509)]
    },
    'mn77': {
        'capital': [(264,144,335,215),(808,147,873,218)],
        'shaft': [(181,135,213,246),(927,128,982,284),(288,284,320,402),(846,282,887,405),
                  (341,394,358,509),(785,417,811,541),(266,603,289,741),(903,558,925,686)]
    }
}


def image(file, size=None):
    with Image.open(file) as src:
        rgb = src.convert('RGB')
        if size:
            rgb = rgb.resize(size, Image.Resampling.BICUBIC)
        return np.asarray(rgb, dtype=np.float32) @ np.float32([.2126,.7152,.0722])


def measure(img, boxes):
    crops = [img[y:b, x:a] for x,y,a,b in boxes]
    return np.array([[v.mean(),v.std(),(v>=250).mean()] for v in crops])


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('photos', type=Path, help='local directory with mn53.jpg and mn77L.jpg')
    args.add_argument('before', type=Path)
    args.add_argument('after', type=Path)
    opts = args.parse_args()
    plates = json.loads(Path(__file__).resolve().parents[1].joinpath('plates.json').read_text())
    views = json.loads((opts.before/'cameras.json').read_text())
    assert views == json.loads((opts.after/'cameras.json').read_text())
    assert len(views) == 24
    for name, regions in BOXES.items():
        key = name if name == 'mn53' else 'mn77L'
        file = opts.photos/(key+'.jpg')
        assert hashlib.sha256(file.read_bytes()).hexdigest() == plates[key]['sha256']
        frames = [image(folder/(name+'.jpg')) for folder in [opts.before,opts.after]]
        orig = image(file, frames[0].shape[::-1])
        night = image(opts.after/(name+'-night.jpg'))
        for label, boxes in regions.items():
            ref,old,new,dark = [measure(i, boxes) for i in [orig,*frames,night]]
            print(name, label, len(boxes), 'reference, baseline, day, night means',
                  np.round([s[:,0].mean() for s in [ref,old,new,dark]],2),
                  'mean absolute regional error (brightness, contrast)',
                  np.round(abs(ref-old).mean(0)[:2],2),'->',np.round(abs(ref-new).mean(0)[:2],2))
            assert abs(ref[:,0]-old[:,0]).mean() > abs(ref[:,0]-new[:,0]).mean()
            assert dark[:,0].mean() < new[:,0].mean()
    for shot in views:
        name = shot['key'] + shot['suffix'] + '.jpg'
        old, new = [folder/name for folder in [opts.before,opts.after]]
        if shot['key'] in {'pipes','altar','glass'}:
            assert old.read_bytes() == new.read_bytes(), name
        else:
            a,b = image(old), image(new)
            print(name,'mean absolute change',round(float(np.abs(a-b).mean()),3),
                  'bright >=250 (%)',round(float((b>=250).mean()*100),3))


if __name__ == '__main__':
    main()
