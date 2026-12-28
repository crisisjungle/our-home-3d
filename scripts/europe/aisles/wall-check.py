"""Compare actual WebGL renders with fixed strips of the seven photographs.

The 50 appearance boxes are in-sample. Only the left edge of the Brentano
view was reserved to test the joint heights fitted from the other two views.
"""
from pathlib import Path
import argparse, json
import numpy as np
import cv2 as cv
from PIL import Image
from walls import PHOTO, DEST, heights, datum, cloud

BOX={
 'south1':[(6,28,39,160),(6,181,37,343),(398,34,437,340),(6,451,24,522),
           (125,555,325,579),(76,27,125,66),(302,22,359,70)],
 'south2':[(13,170,51,252),(20,316,84,405),(10,442,74,506),(177,267,272,335),
           (178,350,269,460),(184,478,267,510),(382,162,429,217),(381,297,429,464)],
 'south3':[(8,6,136,27),(280,4,399,25),(12,549,147,593),
           (167,557,304,595),(307,549,423,595),(14,611,422,626)],
 'south4':[(27,10,136,26),(343,14,415,29),(3,90,29,194),(412,93,434,158),
           (410,205,436,227),(6,249,27,279),(413,253,433,281)],
 'south5':[(25,30,111,138),(307,54,421,128),(10,246,88,356),(8,390,35,531),
           (340,239,432,356),(410,390,438,473),(423,565,438,679)],
 'brentano':[(15,8,128,42),(162,4,321,42),(320,15,428,44),(415,121,432,219),
             (415,343,432,481),(415,501,432,610),(65,635,325,657)],
 'editto':[(23,79,117,134),(17,185,91,251),(16,321,84,438),(11,470,80,552),
           (329,108,366,171),(348,277,385,331),(348,358,382,482),(27,595,307,629)]}
LUMA=np.float32([.2126,.7152,.0722])
def load(path):
    return np.array(Image.open(path).convert('RGB'),dtype='f')
def image(k,d=None):
    p=load(PHOTO/(k+'.webp') if d is None else d/(k+'.jpg'))
    return cv.resize(p,(440,round(440*p.shape[0]/p.shape[1])),interpolation=cv.INTER_AREA)
def appearance(ds):
    total=[]
    for k,rects in BOX.items():
        ref=image(k);draws=[image(k,d) for d in ds]
        _,mask=cloud(k)
        safe=cv.resize(mask.astype('f'),(440,len(ref)),interpolation=cv.INTER_AREA)
        rows=[]
        for l,t,r,b in rects:
            p=np.s_[t:b,l:r]
            # The source masks have eroded margins at the consoles. Only
            # score pixels completely inside the exposed-stone mask.
            support=safe[p]>.999
            assert support.mean()>.90,(k,l,t,r,b)
            err=np.array([q[p][support]-ref[p][support] for q in draws])
            light=err@LUMA
            rows.append(np.stack([abs(light.mean(1)),abs(light).mean(1),abs(err).mean((1,2))],axis=1))
        avg=np.mean(rows,axis=0,dtype=float)
        print(k,len(rects),avg.round(2).tolist())
        assert avg[1,2]<avg[0,2],k
        total.extend(rows)
    assert len(total)==50
    stats=np.mean(total,axis=0,dtype=float)
    print('50 boxes: |mean luma bias|, pixel luma MAE, pixel RGB MAE',stats.round(2).tolist())
    assert (stats[1]<.52*stats[0]).all()
def joints(ds):
    # Fixed five observations, in the 440px guide. Each line is read on a
    # short section of the stone at x=6..23. Test the rendering as well as
    # the analytic plane fit: take the strongest narrow dark line in each
    # interval, not the closest one to the annotated coordinate.
    manual=np.array([132,187,258,325,423])
    windows=[(105,159),(159,222),(222,291),(291,374),(374,470)]
    _,mask=cloud('brentano')
    assert not mask[210:940,12:48].any()
    y=heights('brentano',15,manual)
    delta=datum()[3:8]-y
    print('Brentano left edge, vertical error in mm',np.round(delta*1000,1).tolist())
    assert max(abs(delta))<.025
    scores=[]
    for d in ds:
        k='brentano'
        profile=(image(k,d)[:,6:24]@LUMA).mean(axis=1)
        detail=profile-cv.GaussianBlur(profile[:,None],(1,27),5)[:,0]
        centers=np.array([lo+np.argmin(detail[lo:hi]) for lo,hi in windows])
        scores.append(np.sqrt(np.mean((centers-manual)**2)))
        print('Line contrast, 440px, signed pixel offsets',np.round(detail[centers].astype(float),2).tolist(),
              (centers-manual).tolist(),'RMS',round(scores[-1],2))
    assert scores[1]<scores[0] and scores[1]<7
def isolation(ds):
    left,right=ds
    metadata=[json.loads((d/'stats.json').read_text()) for d in ds]
    before,after=[{v['key']:v for v in a['stats']} for a in metadata]
    assert before.keys()==after.keys() and len(after)==28
    assert all(not a['blocked'] and a['stations']>=314 for a in metadata)
    assert all(after[k]['walk'] and before[k]['walk'] and before[k]['triangles']==after[k]['triangles'] for k in after)
    assert all(abs(after[k]['calls']-before[k]['calls'])<=1 for k in after)
    m=after['nextAltar']['edge']
    assert m['point'][0]<49.6 and m['material'].endswith(' / lowerWall')
    assert np.array_equal(load(left/'north.jpg'),load(right/'north.jpg'))
    # The extreme right edge of this wide V06 frame includes V05.
    # Check the entire altar and the responding pier independently.
    a,b=(load(d/'nextAltar.jpg') for d in ds)
    assert np.array_equal(a[:,:1000],b[:,:1000])
    for k in ('south2','editto'):
        day=image(k,right);night=image(k+'Night',right)
        slopes=[]
        for l,t,r,b in BOX[k]:
            a=day[t:b,l:r]@LUMA;c=night[t:b,l:r]@LUMA
            slopes.append(c.mean()/a.mean())
        assert max(slopes)<1 and min(slopes)>.6
        print(k,'night/day range',np.round(np.array([min(slopes),max(slopes)],float),3).tolist())
    p=DEST/'lower-wall.webp'
    assert p.stat().st_size<950000 and Image.open(p).size==(4096,608)
    print('All stations clear',metadata[1]['stations'],'views',len(after),'bytes',p.stat().st_size)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('before',type=Path)
    p.add_argument('after',type=Path)
    opts=p.parse_args()
    files=(opts.before,opts.after)
    appearance(files)
    joints(files)
    isolation(files)
