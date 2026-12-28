"""Křižovnické náměstí, IPR 80666. All offsets in metres.

Use nodes.json and the existing Prague IPR downloads in the scratch
directory. The two ends of the southern cornice anchor the local frame.
"""
import json
from pathlib import Path
import cv2
import numpy as np
from photos import Bake, decompress
from sources import MeshData, refine_window, visible

ROOT = Path('fri')
A, B = np.array([[187.95, 19.15], [205.05, 23.70]])
W = np.linalg.norm(B - A)
X = (B - A) / W
D = X[::-1]*[-1, 1]
C = (A + B)*.5
ORIGIN = (176., -18.)
STEP = .032


def plan(u,d):
    return C + np.asarray(u)[..., None]*X + np.asarray(d)[..., None]*D


def xyz(u,h,d=0.):
    a = plan(u,d)
    return np.stack(np.broadcast_arrays(a[..., 0], h, a[..., 1]),axis=-1)


def local(pts):
    delta = pts[..., ::2]-C
    return np.stack([delta@X, pts[..., 1], delta@D], axis=-1)


def generate():
    ROOT.mkdir(exist_ok=True)
    nodes = json.loads(Path('nodes.json').read_text())
    extent = [177., -16., 218., 32.]
    source, scene = MeshData(), Bake()
    try:
        refine_window(source, nodes, extent)
        cloud = []
        for key, bias in [('fine', .8), ('detail', .2), ('closeup', 0)]:
            tiles = [n for n in nodes[key] if visible(n, extent)]
            scene.add(source.download, tiles, bias)
            if key == 'fine':
                continue
            for node,points,_,_,_ in decompress(source.download,tiles):
                x, y, z = points.T
                subset = points[(abs(x-200.)<21)&(abs(z-6.)<24)&(y>4)]
                if len(subset):
                    cloud.append(np.rint(100*local(subset)).astype('<i2'))
        roof, height, valid = scene.overhead(*ORIGIN, STEP, 1470, 1612)
        cv2.imwrite(str(ROOT/'roof.png'), roof)
        np.savez_compressed(ROOT/'height.npz', cm=np.rint(height*100).astype('<i2'), valid=valid,
                            survey=np.unique(np.vstack(cloud), axis=0))
        for name, left, outward, y, turn, width, height, reach in [
            ('face',-14.,-.3,29.,0,1120,972,4.5),
            ('west',-12.45,-29.,31.,1,1330,1052,3.2),
            ('east',12.38,2.,31.,-1,1560,1052,3.2),
            ('drum',-12.,-7.,51.5,0,960,1000,11.),
        ]:
            direction=np.array([np.cos(turn*np.pi*.5), np.sin(turn*np.pi*.5)])
            normal=direction[::-1]*[-1,1]
            line=direction[0]*X+direction[1]*D
            n=normal[0]*X+normal[1]*D
            patches=[(xyz(left,y,outward), [line[0],0,line[1]], [0,-1,0],
                      [n[0],0,n[1]], .025,.025,reach,0,0,width,height)]
            image,score=scene.sample(width,height,patches)
            if (score<12).mean()<.12:
                raise ValueError(name)
            cv2.imwrite(str(ROOT/(name+'.png')),image)
    finally:
        scene.close()
        source.close()


if __name__=='__main__':
    generate()
