"""Check fixed frames rendered with martin-review.cjs. No registration, shifts
or exposure normalisation. Optional --before compares the common visible
interior of each material, not silhouettes reclassified by a mesh edit."""
from pathlib import Path
import argparse
import json
import cv2
import numpy as np
from PIL import Image

PHOTOS = Path(__file__).resolve().parents[3] / 'web/europe/photographs/milan'
VIEWS = ('wall190', 'wall191', 'wall193', 'wall132')
NEAR = ('wall136', 'wall137', 'wall140', 'caracciolo')
UNRELATED = ('wall141', 'vestry127', 'vestry197', 'bart2025', 'rosario', 'south2')


def rgb(path, shape=None):
    with Image.open(path) as im:
        im = im.convert('RGB')
        if shape is not None and im.size != shape:
            im = im.resize(shape, Image.Resampling.LANCZOS)
        return np.asarray(im, dtype=np.float32)


def luma(a):
    return a @ np.float32([.2126, .7152, .0722])


def show(nums):
    return ' / '.join(f'{x:.2f}' for x in nums)


def run(after, before):
    dirs = [before, after] if before else [after]
    stats = [json.loads((d / 'stats.json').read_text()) for d in dirs]
    ids = stats[-1]['ids']
    for data in stats:
        assert data['ids'] == ids and data['stations'] >= 314 and not data['blocked']
        assert len(data['stats']) == 29 and all(s['walk'] for s in data['stats']), 'Run the full review without --quick.'
    if before:
        assert stats[0]['low'] == stats[1]['low']
        assert [(s['key'], s['calls']) for s in stats[0]['stats']] == [
            (s['key'], s['calls']) for s in stats[1]['stats']]
    print('Display Y and RGB MAE on 0..255. Dirs', *dirs)
    for key in (*VIEWS, *NEAR, *UNRELATED):
        model = [rgb(d / (key + '.jpg')) for d in dirs]
        # The original input for wall136 is 764x1096. Only adjacent
        # reference views can need uniform resampling onto the pair canvas.
        shape = model[-1].shape[1::-1] if key not in VIEWS else None
        photo = rgb(PHOTOS / (key + '.webp'), shape)
        assert all(a.shape == photo.shape for a in model)
        diff = [np.abs(luma(a) - luma(photo)) for a in model]
        errors = [d.mean() for d in diff]
        print(key, 'Y', show(errors), 'RGB', show([abs(a-photo).mean() for a in model]))
        if key in UNRELATED and before:
            print('  changed pixels', np.any(model[-1] != model[0], axis=2).sum())
            assert abs(model[-1]-model[0]).mean() < .5
        if key in NEAR and before:
            assert errors[-1] < errors[0] + 1
        if key not in VIEWS:
            continue
        assert errors[-1] < 39
        if before:
            assert errors[-1] < errors[0]
        stages = [rgb(d / (key + '-id.png'))[:, :, 0] for d in dirs]
        for i, name in enumerate(ids):
            overlap = np.logical_and.reduce([s == 25*(i+1) for s in stages])
            interior = cv2.erode(overlap.astype('uint8'), np.ones((9,9), np.uint8)) > 0
            if interior.sum() >= 250:
                print(' ', name, interior.sum(), 'Y', show([d[interior].mean() for d in diff]))
        if key == 'wall193':
            # Crop at the join between left bevel and front. With an open
            # seam the backing stone is visible behind the sculpted vines.
            bare = [np.count_nonzero(s[2:111,350:369] == 25*(ids.index('stone')+1))
                    for s in stages]
            print('  exposed backing', *bare)
            assert bare[-1] == 0
        night = luma(rgb(after / (key + 'Night.jpg'))).mean()
        day = luma(model[-1]).mean()
        print('  day/night mean Y', show([day,night]))
        assert day > night > 0


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('after', type=Path)
    args.add_argument('--before', type=Path)
    cfg = args.parse_args()
    run(cfg.after, cfg.before)
