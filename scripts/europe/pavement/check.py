"""Verify the packed maps. Optionally compare paired photographs and captures."""
import argparse
from pathlib import Path
import json

import cv2 as cv
import numpy as np

from build import AISLES, BAYS, DEST, PLATES, SIZE, SRC, matrices, floor_to_photo


def assets():
    layout = json.loads((DEST/'layout.json').read_text())
    atlas = cv.imread(str(DEST/'medallions.webp'), cv.IMREAD_UNCHANGED)
    credits = (DEST/'CREDITS.txt').read_text()
    w,h = SIZE
    assert layout['size']==[w,h] and atlas.shape==(h,w,4)
    assert cv.imread(str(DEST/'case.webp')).shape==(486,832,3)
    assert sum(p.stat().st_size for p in DEST.glob('*.webp'))<1400000
    altars = json.loads((SRC/'aisles/altars.json').read_text())['sources']
    for source in [*AISLES.values(),altars['rn12'],altars['ln37'],
                   *[PLATES[key] for key in ('floor10L','floor14L','floor15L','im52L')]]:
        assert source.get('url',source.get('page')) in credits
        assert source['license'] in credits and source['author'] in credits
        assert source.get('attribution','') in credits
    taken = np.zeros((h,w),bool)
    thresholds = [1200000,1290000,66000,125000,187000]
    for src,chart,count in zip(BAYS,layout['bays'],thresholds,strict=True):
        name = src['name']
        assert name==chart['name'] and src['rect']==chart['rect']
        plane,local = matrices(src)
        assert np.allclose(local@np.linalg.inv(plane),chart['uv'],atol=1e-10,rtol=0)
        x,y,a,b = src['rect']
        assert x>=16 and x+a+16<=w and y>=16 and y+b+16<=h
        crop = np.s_[y-16:y+b+16,x-16:x+a+16]
        assert not np.any(taken[crop])
        taken[crop] = True
        al = atlas[crop][:,:,3]
        assert al.min()==1 and np.sum(al==255)>count
        assert max(al[:16].max(),al[-16:].max(),al[:,:16].max(),al[:,-16:].max())==1
        print(name, 'opaque pixels', int(np.sum(al==255)))
        if name=='bay35XL':
            # Kamaras, image at 1920 px. A visitor crossing the floor.
            pts = np.float64([[[u,v]] for u in range(995,1160,4) for v in range(1257,1346,3)])
            sample = np.asarray(chart['uv']) @ np.linalg.inv(floor_to_photo(src))
            ix,iy = np.floor(cv.perspectiveTransform(pts,sample)[:,0]*[a,b]).astype(int).T
            cut = (ix>=0)&(iy>=0)&(ix<a)&(iy<b)
            assert cut.sum()>500 and np.all(atlas[y+iy[cut],x+ix[cut],3]==1)


def shell(image):
    grey = cv.cvtColor(image,cv.COLOR_BGR2GRAY)
    lab = cv.cvtColor(image,cv.COLOR_BGR2Lab)
    _,_,size,centres = cv.connectedComponentsWithStats((grey[766:863,330:990]>85).astype('uint8'))
    points = sorted((v+[330,766]).tolist() for box,v in zip(size,centres)
                    if 1200<box[4]<3000 and 40<box[2]<85 and 25<box[3]<55)
    assert len(points)==2
    edges = []
    for x in (505,552,607,664,711,748,804):
        line = grey[757:940,x-1:x+2].mean(axis=1)>90
        edges.extend(np.flatnonzero(line[1:]!=line[:-1])[:3]+757)
    assert len(edges)==21
    x,y = np.subtract(points[1],points[0])
    return dict(centres=np.array(points),edges=np.array(edges),axis=np.rad2deg(np.arctan2(y,x)),
                stain=lab[785:816,304:315,2].mean()-128)


def inlay(image):
    grey = cv.cvtColor(image,cv.COLOR_BGR2GRAY)
    lab = cv.cvtColor(image,cv.COLOR_BGR2Lab)
    _,_,size,centres = cv.connectedComponentsWithStats((grey[810:879,630:692]<60).astype('uint8'))
    centre = centres[1+np.argmax(size[1:,4])]+[630,810]
    grey = cv.GaussianBlur(grey,(5,5),.9)
    edges = []
    for y in (810,835,859):
        diff = np.diff(grey[y-2:y+3].mean(axis=0))
        edges.extend((533+np.argmin(diff[532:570]),750+np.argmax(diff[749:782])))
    for x in (626,654,686):
        diff = np.diff(grey[:,x-2:x+3].mean(axis=1))
        edges.extend((748+np.argmin(diff[747:778]),918+np.argmax(diff[917:951])))
    return dict(centres=centre[None,:],edges=np.array(edges),
                vein=627+np.argmin(lab[850:872,627:725,2].mean(axis=0)),
                stain=lab[850:871,667:677,2].mean()-128,nearby=lab[850:871,688:703,2].mean()-128)


def comparisons(photos,before,after):
    def model(folder,key):
        p = folder/(key+'-model.jpg')
        return cv.imread(str(p if p.exists() else folder/(key+'.jpg')))
    for key in ['shell','inlay','altar37','south2','tarchetta','altar6','altar34']:
        shot = cv.imread(str(photos/(key+'.webp')))
        images = [shot,model(before,key),model(after,key)]
        assert all(im is not None and im.shape==shot.shape for im in images),key
        h,w = shot.shape[:2]
        if key in ('shell','inlay'):
            assert (h,w)==((1022,1280) if key=='shell' else (971,1280))
            crop = np.s_[int(h*.77):int(h*.99),int(w*.27):int(w*.73)]
        elif key in ('altar6','altar34'):
            crop = np.s_[-(413 if key=='altar6' else 308):,:]
        else:
            crop = np.s_[h-int(w*.156):h-6,w//4:3*w//4]
        grey = [cv.cvtColor(im[crop],cv.COLOR_BGR2GRAY) for im in images]
        errors = [cv.absdiff(grey[0],m).mean() for m in grey[1:]]
        print(key,'grey MAE, before and after',np.round(errors,2))
        if key not in ('shell','inlay'):
            continue
        obs = list(map(shell if key=='shell' else inlay,images))
        for name,ref in obs[0].items():
            if name in ('centres','edges'):
                delta = np.array([q[name]-ref for q in obs[1:]])
                error = np.sqrt((delta**2).sum(axis=-1).mean(axis=1)) if name=='centres' else np.sqrt((delta**2).mean(axis=1))
                print('  ',name,'RMS px, before and after',error.round(3))
            else:
                print('  ',name,'photo, before and after',np.round([q[name] for q in obs],3))


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    for key in ('photos','before','after'):
        parser.add_argument('--'+key,type=Path)
    args = parser.parse_args()
    assets()
    if any(vars(args).values()):
        if not all(vars(args).values()):
            parser.error('Supply all of --photos --before --after together.')
        comparisons(**vars(args))
