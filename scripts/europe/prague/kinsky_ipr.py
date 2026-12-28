"""IPR Praha, 2023. Register the surveyed Kinský Palace front in metres.
Generate a scratch elevation, roof survey and the two visible returns.
Run alongside nodes.json in the temporary Prague workspace.
"""
from pathlib import Path
import json
import cv2
import numpy as np
from photos import Bake
from sources import MeshData, refine_window, visible

ROOT = Path('kin')
FACADES = {
    'main': [(715.42, -179.02), (719.60, -159.56), (725.46, -139.51)],
    'north': [(730.06, -183.15), (716.40, -180.04), (715.42, -179.02)],
    'south': [(725.46, -139.51), (726.64, -138.93), (737.79, -144.54)],
}
TOP = 34.
STEP = .04
ORIGIN = (708., -188.)


def generate():
    ROOT.mkdir(exist_ok=True)
    nodes = json.loads(Path('nodes.json').read_text())
    extent = [702., -199., 750., -131.]
    source, scene = MeshData(), Bake()
    try:
        refine_window(source, nodes, extent)
        for key, bias in [('fine', .8), ('detail', 0), ('closeup', 0)]:
            tiles = [n for n in nodes[key] if visible(n, extent)]
            scene.add(source.download, tiles, bias)
        roof, height, valid = scene.overhead(*ORIGIN, STEP, 962, 1386)
        cv2.imwrite(str(ROOT / 'roof.png'), roof)
        np.savez_compressed(ROOT / 'height.npz', cm=np.rint(height*100).astype('i2'), valid=valid)
        for key, line in FACADES.items():
            width = 0
            shots = []
            for (x, z), (X, Z) in zip(line, line[1:]):
                n = np.hypot(X-x, Z-z)
                dx, dz = (X-x)/n, (Z-z)/n
                columns = round(n/STEP)
                shots.append(([x, TOP, z], [dx,0,dz], [0,-1,0], [-dz,0,dx],
                              STEP, STEP, 3.4, width, 0, columns, 760))
                width += columns
            pixels, score = scene.sample(width, 760, shots)
            if np.mean(score<12) < .19:
                raise ValueError('No facade for '+key)
            cv2.imwrite(str(ROOT / (key+'.png')), pixels)
    finally:
        scene.close()
        source.close()


if __name__ == '__main__':
    generate()
