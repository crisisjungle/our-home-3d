"""V28 pavement, October 2007. Use the patch in the photograph
and phase it to the checkerboard in IPR 2026 (5 cm per sample).
Avoid the awning, kerb and people in the 2026 aerial colour samples.
"""
from pathlib import Path
from hashlib import sha256
import json
import argparse
import numpy as np
import cv2
from PIL import Image
from scipy.optimize import minimize
from setts import periodic
HERE=Path(__file__).resolve().parent
A=np.array([.967922,.519335,-.056146])
B=np.array([.561179,-.965509,.220594])
ORIGIN=np.array([-539.,-141.])

def courses(xz):
    a=(xz-ORIGIN)@A[:2]+A[2]
    b=(xz-ORIGIN)@B[:2]+B[2]
    return np.column_stack(((b-a)*.5,(a+b)*.5))

def fit(root):
    aerial=cv2.imread(str(root/'prague/grading/tram26.png'))
    im=aerial[2240:2410,540:756]
    mask=np.zeros(im.shape[:2],'u1')
    def polygon(path):
        cv2.fillPoly(mask,[np.rint(np.array(path)*.25).astype('i4')],255)
    polygon([[463,154],[487,110],[676,232],[639,317],[582,370],[519,358],[505,421],[428,416],[410,320]])
    polygon([[430,418],[494,425],[513,502],[431,523],[379,480]])
    polygon([[9,497],[37,502],[204,570],[201,607],[7,586]])
    polygon([[67,480],[209,507],[224,607],[66,586]])
    polygon([[270,531],[328,563],[354,496],[388,503],[372,571],[265,605]])
    omitted=np.zeros_like(mask)
    omitted[76:91,119:151]=1
    mask[omitted>0]=0
    def plate(m):
        j,i=np.nonzero(m)
        xz=(np.column_stack((i+540.5,j+2240.5))*.05+[-572,-259])
        return xz,im[j,i].mean(1)
    xz,luma=plate(mask)
    slope=xz-ORIGIN
    values=np.clip(luma,163,227)
    values-=values.mean()
    def stripe(v):
        return np.mean(np.exp(2j*np.pi*(slope@v))*values)
    d=np.array([np.cos(np.radians(-13)),np.sin(np.radians(-13))])*.778
    for sign,target in [(1,A),(-1,B)]:
        v=d+np.array([-d[1],d[0]])*sign
        r=minimize(lambda t:-abs(stripe(t)),v,method='Nelder-Mead')
        phase=-np.angle(stripe(r.x))/(2*np.pi)+(.5 if sign<0 else 0.)
        assert max(abs(target-np.r_[r.x,phase]))<.000002
    xh,held=plate(omitted)
    corr=np.corrcoef(held,np.prod(np.sin(courses(xh)*2*np.pi),axis=1))[0,1]
    assert corr>.84
    print('V28 paving samples',len(xz),'holdout',len(xh),'luminance correlation',round(corr,4))

def make(root,out):
    fit(root)
    record=json.loads((HERE/'origins.json').read_text())['v28']
    fp=root/record['file']
    assert sha256(fp.read_bytes()).hexdigest()==record['sha256']
    photo=cv2.imread(str(fp))
    a=np.float32([[1396.129,2197.682],[1894.214,2293.49],[1735.617,2472.357],[1146.326,2348.676]])
    n=396
    m=11
    c=np.float32([[0,0],[n,0],[n,n],[0,n]])+m
    H=cv2.getPerspectiveTransform(a,c)
    swatch=cv2.warpPerspective(photo,H,(n+2*m,n+2*m),flags=cv2.INTER_CUBIC).astype('f4')
    swatch=periodic(periodic(swatch,m).transpose(1,0,2),m).transpose(1,0,2)
    sharpen=swatch-cv2.GaussianBlur(swatch,(0,0),1.29)
    result=(swatch+.41*sharpen)*[1.18,1.148,1.12]
    Image.fromarray(np.clip(result[...,::-1],0,255).round().astype('u1')).save(out,quality=94,method=6)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('out',type=Path)
    opt=parser.parse_args()
    make(opt.root,opt.out)
