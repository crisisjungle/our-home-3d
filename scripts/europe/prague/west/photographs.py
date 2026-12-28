"""Licensed details for the west end of the north frontage.

Use the original files referenced in sources.json, stored by key as
s23.jpg etc., and the adjacent grading/tram26.png from mala_survey.py.
The lower case 'b' files are the west wing (Bašta), the
's' group is the adjoining Smiřický Palace. Coordinates below are
measured on 960-wide proofs. Never use the FAL control as a texture.
"""
import argparse
from functools import lru_cache
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[3]/'web/europe/prague/mala/west'
BOOK = json.loads((HERE/'sources.json').read_text())


@lru_cache(maxsize=2)
def source(path, key):
    p = path/(key+'.jpg')
    if hashlib.sha256(p.read_bytes()).hexdigest() != BOOK[key]['sha256']:
        raise ValueError('Wrong original '+key)
    a = cv.imread(str(p))
    if list(a.shape[1::-1]) != BOOK[key]['size']:
        raise ValueError('Dimensions '+key)
    return a


def sample(path, key, size, corners):
    q = source(path,key)
    w,h = size
    pts = np.float32(corners).reshape(4,2)*np.float32(q.shape[1]/960.)
    image = np.float32([[0,0],[w,0],[0,h],[w,h]])
    H = cv.getPerspectiveTransform(pts,image)
    return cv.warpPerspective(q,H,(w,h),flags=cv.INTER_CUBIC)


def tone(a, levels, target):
    return np.clip(a*np.divide(target,levels),0,255).astype('u1')


def green(path):
    # The embossing above row four is protected by actual geometry.
    # No sky or roof tile outside the measured silhouette is displayed.
    k = 3
    l,t,r,b = 54,64,841,477
    sheet = sample(path,'s23',((r-l)*k,(b-t)*k),[l,t,r,t,l,b,r,b])
    # Both photographed lampposts are in front of, not on, the building.
    # Register the same window on two other dates. The correspondences
    # use the corners of the image patch, independent of the lamp.
    def swap(key,box,quad,limits,balance):
        x,y,u,v = box
        h,w = (v-y)*k,(u-x)*k
        q = sample(path,key,(w,h),quad)
        mask = np.zeros((h,w),np.float32)
        for a,d,c,e in limits:
            mask[(d-y)*k:(e-y)*k,(a-x)*k:(c-x)*k] = 1
        mask = cv.GaussianBlur(mask,(0,0),2.5)[...,None]
        dest = sheet[(y-t)*k:(v-t)*k,(x-l)*k:(u-l)*k]
        dest[:] = np.clip(dest*(1-mask)+mask*q*balance,0,255)
    swap('s26',(71,307,148,474),
         [68.504,332.773,143.808,332.177,68.891,495.49,143.962,494.981],
         [(96,348,130,395),(102,386,114,474)],[1.051,1.021,.99])
    swap('s12',(735,351,829,476),
         [674.574,375.097,781.191,371.184,679.988,513.995,792.305,512.723],
         [(754,393,817,457),(781,447,794,476)],[1.066,1.12,1.125])
    return sheet


def basta(path):
    # 56 px per metre, u = -.31..9.12, h = 31.52..16.91. The upper
    # storeys stand over 3 m behind the pierced balustrade. These are
    # the projected corners on the IPR plane, not the balcony face.
    size = (528,818)
    bright = sample(path,'b16',size,[12.1,111.5,304.2,134.7,-111.5,550.9,272.3,549.6])
    left = sample(path,'b0',size,[122.9,176.4,331.,148.6,85.6,528.6,311.3,521.8])
    left = tone(left,[117,144,156],[180,205,223])
    a = bright.copy()
    # The drain in the foreground belongs to the four-bay building.
    # Complete only the obstructed end of the symmetric pediment.
    a[:178,443:516] = bright[:178,29:102][:,::-1]
    a[178:286,470:512] = bright[178:286,36:78][:,::-1]
    a[285:361,0:130] = bright[285:361,192:322]
    a[356:542,:118] = left[363:549,4:122]
    a[541:588,:207] = bright[541:588,252:459]
    a[589:667,:156] = left[597:675,3:159]
    a[588,:156] = a[587,:156]
    # Retain the visible lower transoms. The remaining panes behind
    # the stone railing are based on the unobstructed upper sashes of
    # the same two windows. They are not directly visible on either view.
    a[667:704,:158] = left[673:710,3:161]
    a[704:775,:505] = a[464:535,:505]
    a[704:775,42:181] = cv.resize(a[464:535,46:181],(139,71))
    a[775:818,:505] = a[535:578,:505]
    a[360:818,505:] = a[360:818,484:507]
    return tone(a,[185,216,243],[170,200,229])


def floor_sample(path,size,corners):
    # S29 includes a pronounced band of sunlight near the right edge.
    # Remove the low-frequency cast before repeating the courses in
    # neighbouring bays. Keep the joint, chip and wear contrast.
    image=sample(path,'s29',size,corners).astype(np.float32)
    h,w=image.shape[:2]
    field=cv.resize(cv.resize(image,(7,5),interpolation=cv.INTER_AREA),(w,h),interpolation=cv.INTER_CUBIC)
    return np.clip(image+.923*(image.mean(axis=(0,1))-field),0,255).astype('u1')


def pieces(path):
    a = np.zeros((1280,1536,3),np.uint8)
    rects = {}
    def put(name,x,y,q):
        h,w = q.shape[:2]
        assert x>=4 and y>=4 and x+w<=1532 and y+h<=1276
        dst = a[y-4:y+h+4,x-4:x+w+4]
        assert not dst.any(),name
        dst[:] = cv.copyMakeBorder(q,4,4,4,4,cv.BORDER_REPLICATE)
        rects[name] = [x,y,w,h]
    def patch(name,x,y,w,h,key,quad):
        put(name,x,y,sample(path,key,(w,h),quad))
    put('basta',4,4,basta(path))
    patch('turret',542,4,136,1248,'s23',[856.83,145.8,886.2,145.0,858.3,472.2,888.2,472.1])
    patch('gate',687,4,319,396,'s23',[664.7,516.4,715.3,516.2,664.6,585.6,715.4,585.1])
    # The bollard at the left of the door is a separate 3D object.
    # Recover the small obscured edge from the opposite door leaf.
    a[304:400,687:738]=a[304:400,953:1004][:,::-1]
    a[304:400,683:687]=a[304:400,687:688]
    a[400:404,683:738]=a[399:400,683:738]
    patch('sash',1016,4,228,257,'s23',[321.2,515.3,356.3,515.5,321.2,559.1,356.2,559.5])
    patch('grille',1254,4,260,228,'b16',[139,633,212,637,132,717,204,722])
    patch('ashlar',1016,272,201,220,'b16',[49.5,539,79.1,539.5,35.3,605,65.6,607])
    patch('pier',1228,272,155,220,'s23',[244,513,273,513,244,558,273,558])
    patch('grate',1392,273,118,136,'s23',[366.5,558.8,375.1,559.,366.3,568.7,375,569])
    patch('six',695,414,66,52,'s23',[137.96,490.28,144.8,490.23,137.96,495.73,144.8,495.72])
    patch('eighteen',774,414,62,53,'s23',[227.0,489.9,232.81,489.9,227.05,494,232.81,494.1])
    patch('tablet',850,414,98,42,'s23',[305.05,492.24,314.58,492.1,305.05,495.98,314.58,496.0])
    # Fresher stone on the balustrade, where the darker old ashlar stops.
    patch('baluster',1392,424,107,69,'b16',[61,495,87,495,58,515,83,515])
    # Courses visible between the rear wall and the inner kerb. The
    # transition to smaller pavers across the gate is another view on S29.
    put('flag',693,509,floor_sample(path,(821,496),[416.43,948.28,788.53,1019.36,216.14,1054.2,686.71,1175.74]))
    put('setts',695,1017,floor_sample(path,(493,250),[624.41,805.148,830.84,841.272,555.715,840.051,812.319,883.41]))
    # Northern recess of the west wing, aimed through the eastern arch.
    patch('deep',1200,1017,205,152,'b14',[126,468,151,468,126,491,151,491])
    # Sloping cellar doors immediately west of the red entrance.
    patch('cellar',1415,1017,117,247,'s29',[410,651,482,647,449,873,516,837])
    patch('jamb',467,1055,55,209,'s29',[372,635,387,627,408,871,433,873])
    patch('lintel',958,413,48,52,'s29',[392,623,482,623,404,649,481,645])
    arc=sample(path,'s29',(247,438),[108,316,280,325,103,707,275,693])
    # The nearer vault edge obscures the top-left pane in S29.
    arc[:129,:99]=arc[:129,-99:][:,::-1]
    put('arcWindow',4,834,arc)
    patch('square',260,834,251,210,'s26',[750.83,550.26,770.79,550.26,751.42,582.17,770.92,582.17])
    patch('badge',1200,1179,59,90,'s23',[748.689,558.755,754.335,558.755,748.689,568.12,754.335,568.12])
    patch('sign',1271,1179,58,57,'s23',[749.58,522.356,752.01,522.356,749.58,524.87,752.01,524.87])
    # An oblique strip projected the adjacent wall onto the roof of
    # Bašta. Ties below are to the 0.05 m plan resampled by mala_survey.
    ortho=cv.imread(str(path.parent/'grading/tram26.png'))
    if ortho is None:raise OSError('Missing 2026 orthophoto from mala_survey.py')
    roof=ortho[390:578,967:1163]
    if hashlib.sha256(roof.tobytes()).hexdigest()!='666f8540591b170996e7d730f00b9788f23d342c25e56780c59d7aae95b2ecfc':
        raise ValueError('Different IPR summer mosaic')
    put('roof',260,1054,roof)
    return a,rects


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('originals',type=Path)
    parser.add_argument('--out',type=Path,default=OUT)
    args=parser.parse_args()
    if not args.out.is_dir():raise OSError(args.out)
    smir=green(args.originals)
    details,rects=pieces(args.originals)
    for name,q in [('smir',smir),('westParts',details)]:
        if not cv.imwrite(str(args.out/f'{name}.webp'),q,[cv.IMWRITE_WEBP_QUALITY,94]):
            raise OSError(name)
        print(name,q.shape[1],q.shape[0])
    (args.out/'rects.json').write_text(json.dumps(rects,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
