"""Register public video reference frames to the piazza. No media embedded.

Image coordinates were read manually from Mti videos, Storyblocks
358300405, 640 x 360. The observed points include partially occluded
bases. A fit measures projective consistency and is not a survey.
"""
import importlib.util
import json
from pathlib import Path
import argparse

module = Path(__file__).resolve().parent.parent / 'milan' / 'calibrate.py'
spec = importlib.util.spec_from_file_location('milan_camera',module)
milan = importlib.util.module_from_spec(spec)
spec.loader.exec_module(milan)

W = (-158.42,-65.98)
E = (-81.86,-66.28)
L = (-65.92,-63.86)
R = (-34.45,-63.98)
SW = (-159.08,61.91)
SE = (-81.62,62.10)
FRAME = {
    'plaza0020':[
        [*W,28.65,50,120,67,186], [*E,28.65,235,118,236,189],
        [*L,36.61,268,103,271,191], [*R,36.61,345,104,345,193],
        [ -2.9,1,32.96,485,348],[-107.5,0,0,98,263],[-107.5,13.61,0,98,218],
        [-50.69,48.9,-158.13,317,61],
    ],
    'plaza1780':[
        [*W,28.65,22,186,48,277],[*E,28.65,241,131,243,206],
        [*L,36.61,276,105,274,195],[*R,36.61,325,95,326,181],
        [-2.9,1,-32.96,413,174],[-2.9,1,32.96,561,208],[-.16,1,0,487,188],
        [-107.5,0,0,323,290],[-107.5,13.61,0,322,244],[-50.69,48.9,-158.13,172,64],
    ],
    'plaza2920':[
        [-2.9,1,-32.96,263,165],[-2.9,1,32.96,394,160],[-.16,1,0,328,161],
        [-.16,33.7,0,328,98],[-1.87,44.85,-31.46,266,76],[-1.87,44.85,31.46,391,69],
        [-107.5,0,0,391,266],[-107.5,13.61,0,390,221],
        [*SE,29.77,537,140,527,215],[-24.61,70.36,30.12,482,108,472,173],[-39.84,70.43,30.12,499,119,494,181],
        [-65.92,-74.46,36.61,149,128,158,225], [W[0],28.65,W[1],113,300],
    ],
    'plaza3812':[
        [*SW,29.77,461,136,454,212],[*SE,29.77,280,113,284,179],
        [-107.5,0,0,263,253],[-107.5,13.61,0,264,214],
        [-24.61,70.36,30.12,177,103,180,165],[-39.84,70.43,30.12,210,107,210,170],
        [-.16,1,0,30,207],[-2.9,1,32.96,98,182],
    ],
}
# The corners of the Portaluppi paving were read separately at 2x.
# Exclude the corners hidden by the foreground roofs.
CHECK = {
    'plaza0020': [(-119,0,-39,124,211),(-29,0,-39,357,216)],
    'plaza1780': [(-119,0,-39,215,260),(-29,0,-39,377,185),(-29,0,39,544,227)],
    'plaza2920': [(-119,0,-39,265,298),(-29,0,-39,249,182),(-29,0,39,418,173),(-119,0,39,523,272)],
    'plaza3812': [(-119,0,39,339,212),(-29,0,39,158,183),(-29,0,-39,6,255)],
}

def points(frame):
    out=[]
    for row in FRAME[frame]:
        if len(row)==5:
            out.append(tuple(row))
        else:
            x,z,h,u,v,a,b=row
            out.extend([(x,h,z,u,v),(x,0,z,a,b)])
    return out

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args=parser.parse_args()
    cameras=[]
    for key in FRAME:
        cam=milan.fit(key,points(key),CHECK[key],640,360,38,95)
        print('eye',*[round(v,2) for v in cam[1]],'fov',round(cam[3],2))
        cameras.append(cam)
    args.output.write_text(json.dumps(cameras),encoding='utf8')

if __name__=='__main__':
    main()
