"""Rectify the rooftop and three facades of Staré proboštství (IPR 71271).

The municipal image data are constant in world space. The summer
orthophoto shows relief displacement around these tall eaves. Use the
3D scene layer for placing features and reserve the orthophoto for checks.
Use the same temporary directory as sources.py, with nodes.json and
cache.sqlite present. --fetch adds any missing close-up I3S nodes.
"""
from pathlib import Path
import argparse
import json
import cv2
import numpy as np
from photos import Bake
from sources import visible,refine_window,MeshData

BASE=Path('vri')
ABCD=np.array([[-833.85,-444.75],[-824.4,-422.25],[-804.55,-430.85],[-813.5,-447.2]])
STEP=.04
TOP=90.
BOX=(-838.,-453.,.05,776,720)


def scan(fetch):
    if Path.cwd().is_relative_to(Path(__file__).resolve().parents[3]):
        raise SystemExit('Use the Prague scratch directory for all intermediate rasters')
    BASE.mkdir(exist_ok=True)
    zone=[-836.5,-450.5,-802.,-418.]
    nodes=json.loads(Path('nodes.json').read_text())
    tex=Bake()
    sc=MeshData()
    try:
        refine_window(sc,nodes,zone)
        for group,bias in [('fine',.8),('detail',0),('closeup',0)]:
            areas=[node for node in nodes[group]if visible(node,zone)]
            print(group,len(areas))
            tex.add(sc.download if fetch else sc.read,areas,bias)
        pic,h,m=tex.overhead(*BOX)
        cv2.imwrite(str(BASE/'provTop.png'),pic)
        np.save(BASE/'provTopY',h)
        # Each image reads left to right for an observer outside the house.
        for name,a,b in zip('WSE',ABCD,ABCD[1:]):
            length=np.linalg.norm(b-a)
            dx,dz=(b-a)/length
            w=round(length/STEP)
            ht=468
            patches=[([a[0],TOP,a[1]],[dx,0,dz],[0,-1,0],[-dz,0,dx],STEP,STEP,2.25,0,0,w,ht)]
            pic,_=tex.sample(w,ht,patches)
            cv2.imwrite(str(BASE/f'prov{name}.png'),pic)
    finally:
        tex.close()
        sc.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    scan(parser.parse_args().fetch)
