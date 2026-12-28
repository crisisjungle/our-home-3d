"""Two-band height and fracture detail of exposed rock, packed as one tile.
Only used for the fine surface, independently of the broad geology.
The four input diffuse maps are CC0 Poly Haven scans.
"""
from pathlib import Path
import os
from PIL import Image
from scipy.ndimage import gaussian_filter
import numpy as np
from geo import ROOT

def high(a,s):return a-gaussian_filter(a,s,mode='wrap')
def contrast(x):
    x=x-x.mean()
    return .9*np.tanh(x/(x.std()*2.14))
def scan(name):
    image=Image.open(Path(os.environ['I'])/'study/mats'/(name+'.jpg')).convert('L')
    a=np.asarray(image.resize((1024,1024),Image.Resampling.LANCZOS),np.float32)
    return np.log(a+9)
def pack():
    # Suppress broad lighting gradients from the capture. The colour
    # components come from the observations at Kirkjufell itself.
    cleft=scan('dark_rock_02')
    bed=scan('cliff_side')
    joint=scan('rock_face_03')
    moss=scan('lichen_rock')
    layer=contrast(.75*high(bed,60.)+.51*high(bed,9.))
    chips=contrast(.81*high(joint,79.)+.61*high(joint,6.))
    crack=contrast(.63*high(cleft,126.)+.53*high(cleft,18.))
    speckle=contrast(.5*high(moss,58.)+.59*high(moss,7.))
    # Keep high frequencies in luminance as far as possible, since
    # chroma is sub-sampled in the runtime WebP.
    rock=np.dstack([.84*layer+.28*chips,.88*crack+.19*chips,.73*speckle+.37*chips])
    tex=Image.fromarray(np.uint8(np.clip(128.+136.*rock,1.,254.)))
    tex.save(ROOT/'web/iceland/joints.webp',quality=86,method=5)
if __name__=='__main__':pack()
