"""Resample the licensed reference details for the curved meshes. No video frames are distributed."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from atlas import write_collection
from agnese_lead import separate_agnese
from credits import write_credits
from quarto_stones import lay_panels
from bernardo_layers import separate_bernard
from loreto_layers import separate_loreto
from vela_layers import shape_roofs, shape_tribunes

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
OUT = ROOT/'web/europe/domes'
# Coordinates refer to each photograph's annotated frame. Quad inputs are
# TL/TR/BR/BL. Newer roof samples use original pixels where available.
def crop(pic, width, height, rect, resolution):
    u, v = pic.width/width, pic.height/height
    if len(rect) == 4:
        x0, y0, x1, y1 = rect
        return pic.crop((x0*u, y0*v, x1*u, y1*v)).resize(tuple(resolution), Image.Resampling.LANCZOS)
    # Homography: rectify a tile of the sloping roof or a receding wall.
    w, h = resolution
    source = [(0, 0), (w, 0), (w, h), (0, h)]
    target = [(x*u, y*v) for x, y in zip(rect[::2], rect[1::2])]
    a, b = [], []
    for (x,y), (s,t) in zip(source, target):
        a.extend([[x,y,1,0,0,0,-s*x,-s*y],[0,0,0,x,y,1,-t*x,-t*y]])
        b.extend([s,t])
    return pic.transform((w, h), Image.Transform.PERSPECTIVE, np.linalg.solve(a,b),
                         resample=Image.Resampling.BICUBIC)

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def roof_albedo(texture):
    """Factor out broad sunlight on the eave before lighting the roof in 3D."""
    # vetD was taken with the low sun shining in strips through the rail.
    # Average light over a little more than a tile, keeping the individual
    # clay variations, joints and the reference colour in the shaded field.
    illumination = np.asarray(texture.filter(ImageFilter.GaussianBlur(14)), dtype=float)
    reference = np.median(illumination.reshape(-1, 3), axis=0)
    gain = np.maximum(.63, .1 + .9 * illumination / reference)
    values = np.asarray(texture, dtype=float) / gain
    return Image.fromarray(values.clip(0, 255).round().astype(np.uint8))


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--output',type=Path,default=OUT)
    p.add_argument('cache',type=Path)
    args=p.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    args.output.mkdir(parents=True,exist_ok=True)
    images={}
    for item in json.loads((HERE/'photographs.json').read_text()):
        file=args.cache/(item['id']+'.jpg')
        if not file.is_file():
            tmp=file.with_suffix('.jpg.part')
            subprocess.run(['curl','-fsSL','--max-filesize','33000000',
                            '--max-time','150','--retry','2',item['url'],'-o',str(tmp)],check=True)
            if digest(tmp)!=item['sha256']:
                raise RuntimeError(f'{file.name} changed at the source. Inspect the new image before replacing.')
            tmp.rename(file)
        if digest(file)!=item['sha256']:
            raise RuntimeError(f'Check {file.name} before rebuilding')
        image=ImageOps.exif_transpose(Image.open(file)).convert('RGB')
        for name,rect,size in item['details']:
            texture=crop(image,*item['frame'],rect,size)
            if name=='stone':
                texture=ImageOps.grayscale(texture)
                texture=texture.point(lambda x: min(255, round(x*0.64+109)))
            if name in ('agneseTile','navCoppi'):
                texture=roof_albedo(texture)
            if name in images:
                raise ValueError(f'Duplicate image key {name}')
            images[name]=texture
    lay_panels(images)
    separate_bernard(images)
    separate_loreto(images)
    separate_agnese(images)
    shape_roofs(images)
    shape_tribunes(images)
    write_collection(images,args.output)
    write_credits(args.output)
if __name__=='__main__':
    main()
