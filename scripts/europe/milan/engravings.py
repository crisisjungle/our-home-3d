"""Register three low-resolution west-front subjects to Vallardi's plates.

The colour and broad shading come from the on-axis photograph. The
engraving provides the smaller contours that are unresolved there.
Rebuild requires Poppler's pdftoppm. No OCR or generated imagery.
"""
from pathlib import Path
import hashlib
import subprocess

import cv2 as cv
import numpy as np
from photos import COMMONS


BOOK='5/54/Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_%28IA_gri_33125015575281%29.pdf'
SHA='8e01e56664573682d08dd72731c76c0fec820ed790358191840587a9fc2cd314'
# Plate XVII  = single buttresses, PDF 93
# Coordinates refer to 572 x 546 working proofs of box 300:1420,990:2050.
BOXES={
    7:(93,377,367,493,465),  # Esau and Jacob
    12:(93,89,128,194,211),  # Moses
    17:(93,387,128,490,211), # Elijah
}


def render(root):
    src=Path(root)/'Vallardi.pdf'
    if not src.exists() or src.stat().st_size<14773919:
        subprocess.run(['curl','--fail','--location','--max-time','2400',
                        '--continue-at','-','--output',str(src),COMMONS+BOOK],check=True)
    if hashlib.sha256(src.read_bytes()).hexdigest()!=SHA:
        raise ValueError('Incomplete Vallardi plate book')
    sheets={}
    for page in sorted({box[0] for box in BOXES.values()}):
        raw=subprocess.check_output(['pdftoppm','-f',str(page),'-singlefile',
            '-scale-to','3000','-gray',str(src)])
        im=cv.imdecode(np.frombuffer(raw,np.uint8),cv.IMREAD_GRAYSCALE)
        assert im.shape==(3000,1980)
        sheets[page]=im[990:2050,300:1420]
    return sheets


def register(original,key,sheets):
    page,x,y,u,v=BOXES[key]
    src=sheets[page]
    x,u=round(x*1120/572),round(u*1120/572)
    y,v=round(y*1060/546),round(v*1060/546)
    crop=src[y:v,x:u].astype(np.float32)
    h,w=original.shape[:2]
    # Remove the uneven paper tone. At the scale of the carving, the
    # engraved line marks a recess and its upper rim catches the light.
    paper=cv.morphologyEx(crop,cv.MORPH_CLOSE,np.ones((13,13),np.uint8))
    ink=np.clip((paper-crop)/173.,0,1)
    ink=cv.resize(ink,(w,h),interpolation=cv.INTER_CUBIC)
    ink=cv.GaussianBlur(ink,(0,0),1.22)
    surround=cv.GaussianBlur(ink,(0,0),5.63)
    rim=cv.Sobel(ink,cv.CV_32F,0,1)*.17+cv.Sobel(ink,cv.CV_32F,1,0)*.08
    edge=.45*rim-1.13*ink+.72*surround
    gray=original.astype(np.float32)
    smooth=cv.GaussianBlur(gray,(0,0),4.57)
    hue=np.float32([166.,182.,192.])
    # The west façade overview includes hard sunlight concentrated on
    # sleeves and faces. Do not encode blown highlights as cream marble.
    result=hue+34.*np.tanh((gray*.54+.46*smooth-hue)/46.)+edge[:,:,None]*127.
    return np.uint8(np.clip(result,16.,248.))
