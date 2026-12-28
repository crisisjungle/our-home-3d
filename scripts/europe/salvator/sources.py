"""Checked source frames, projected patches, reusable padded UV atlas."""
import argparse
import hashlib
import json
import subprocess
import sys
import time
from pathlib import Path
from functools import lru_cache
import cv2
import numpy as np
from PIL import Image,ImageOps

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'web/europe/salvator'
ROOT=Path('/tmp/ai-runs/home/europe')
CACHE=ROOT/'domes/salvator/im'
REF=ROOT/'reference'
G=json.loads((OUT/'model.json').read_text())
RECORDS=json.loads((HERE/'photographs.json').read_text())
sys.path.insert(1,str(HERE.parent/'cross'))
from materials import Sheet, Mesh


class Photos:
    def __init__(self,cache=CACHE,reference=REF):
        self.cache=cache
        self.reference=reference
        self.checked=set()

    def locate(self,key):
        for base in (self.cache,self.reference):
            p=base/(key+'.jpg')
            if p.is_file():
                if key not in self.checked:
                    if hashlib.sha256(p.read_bytes()).hexdigest()!=RECORDS[key]['sha256']:
                        raise ValueError(f'Registered pixels changed for {key}')
                    self.checked.add(key)
                return p
        raise FileNotFoundError(key+' '+RECORDS[key]['page'])

    @lru_cache(maxsize=3)
    def load(self,key):
        with Image.open(self.locate(key)) as source:
            return np.asarray(ImageOps.exif_transpose(source).convert('RGB'))

    def patch(self,key,width,quad,w,h,finish=None):
        src=self.load(key)
        # Controls ordered clockwise from upper left, measured on the
        # upright photograph normalized to width (isotropic pixel scale).
        pts=np.float32(quad)*src.shape[1]/width
        M=cv2.getPerspectiveTransform(pts,np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
        pixels=cv2.warpPerspective(src,M,(w,h),flags=cv2.INTER_CUBIC)
        if finish is not None:pixels=finish(pixels)
        return pixels

    def fetch(self):
        self.cache.mkdir(parents=True,exist_ok=True)
        for key,rec in RECORDS.items():
            try:
                self.locate(key)
                continue
            except FileNotFoundError:pass
            data=subprocess.check_output(['curl','-fsSL','--max-time','90','--user-agent',
                'SacredArchitectureStudy/1.0 (architectural reference via Wikimedia Commons)',rec['thumbnail']])
            if hashlib.sha256(data).hexdigest()!=rec['sha256']:raise ValueError('Recheck '+rec['page'])
            (self.cache/(key+'.jpg')).write_bytes(data)
            self.locate(key)
            time.sleep(2.6)
        print(len(self.checked),'verified Wikimedia Commons frames')


def pack(photos,items,size=(2048,2048)):
    sheet=Sheet(photos,*size)
    patches={}
    # Descending height, then best-fit width. Duplicate six pixels on
    # every edge so distant mip levels do not read the next photograph.
    rows=[]
    for tag,img,rect in sorted(items,key=lambda row:-row[1].shape[0]):
        h,w=img.shape[:2]
        fit=[r for r in rows if r[0]+w+6<=size[0]]
        if fit:
            row=max(fit,key=lambda r:r[0])
        else:
            y=rows[-1][1]+rows[-1][2]+12 if rows else 6
            assert y+h+6<=size[1],(tag,y,h,w)
            row=[6,y,h]
            rows.append(row)
        patches[tag]=sheet.put(tag,img,tuple(row[:2]),rect)
        row[0]+=w+12
    return sheet,patches


def args():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=CACHE)
    cli.add_argument('--reference',type=Path,default=REF)
    return cli.parse_args()


if __name__=='__main__':
    opt=args()
    Photos(opt.cache,opt.reference).fetch()
