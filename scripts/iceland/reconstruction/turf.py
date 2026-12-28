"""Pack two CC0 grass details and the fine gravel relief in one GPU read."""
import os
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from geo import ROOT

def band(name):
    texture=Image.open(Path(os.environ['I'])/'study/mats'/(name+'.jpg')).convert('L')
    image=np.asarray(texture.resize((1024,1024),Image.Resampling.LANCZOS),np.float32)
    detail=.38*(image-image.mean())+.75*(image-gaussian_filter(image,7.,mode='wrap'))
    return np.clip(128.+detail*37./detail.std(),1.,254.)

if __name__=='__main__':
    sedge=band('sparse_grass')
    straw=band('withered_grass')
    # Luminance at full resolution. Lower frequency colour variations can
    # tolerate the chroma sub-sampling of the WebP file.
    out=np.stack([straw,sedge,band('aerial_ground_rock')],-1)
    Image.fromarray(out.astype(np.uint8)).save(ROOT/'web/iceland/turf.webp',quality=89,method=5)

