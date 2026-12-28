"""Upper ledge of Kirkjufellsfoss. Local stereo, in east/north/up metres.

Two same-day images resolve short sections of exposed cliff. The extra
photographs are for view checks, and have very different discharge. Masks
are image-space polylines on the 3840 pixel copies, excluding air, moving
water and foreground. The masks are not silhouettes for extrusion.
"""
import cv2
import json
import numpy as np
from pathlib import Path
from cataract import DIR,CACHE,score
from tie import camera

DEST=Path('work/upper')
# Offsets of crops on the 3840 wide (Wikimedia) proxies.
ORIGIN=[(0,648),(920,917)]
DRY=[
 [
 [(0,140),(83,142),(120,156),(206,176),(276,198),(353,215),(375,247),
  (368,273),(334,327),(321,368),(294,367),(245,351),(117,333),(3,304)],
 [(756,264),(768,229),(786,224),(773,320),(752,306)],
 [(794,262),(804,224),(843,232),(837,380),(824,391),(794,391)],
 [(873,274),(884,236),(896,226),(914,229),(941,237),(958,381),(920,384),(865,387)],
 [(980,255),(987,264),(996,305),(993,343),(985,344)],
 [(1112,255),(1195,246),(1329,237),(1456,226),(1458,385),(1365,399),(1320,396),
  (1290,370),(1234,349),(1146,343),(1127,319)]
 ],
 [
 [(0,198),(126,223),(250,238),(335,267),(366,320),(315,436),(232,444),(0,420)],
 [(728,343),(758,270),(774,269),(757,351),(741,351)],
 [(773,370),(782,300),(797,264),(826,268),(817,390)],
 [(850,300),(868,266),(897,260),(926,264),(942,443),(900,441),(866,417),(842,397)],
 [(971,286),(976,282),(986,310),(985,364),(967,399)],
 [(1077,284),(1110,269),(1240,254),(1501,230),(1516,332),(1461,355),
  (1412,348),(1377,373),(1286,402),(1153,412),(1138,365),(1120,312)]
 ]]
def load(pair,full=False):
    k=83+pair
    path=Path('refs/native')/f'{k}.jpg'
    if not full or not path.exists():path=CACHE/path.name
    raw=cv2.imread(str(path))
    h,w=raw.shape[:2]
    mask=np.zeros((h,w),np.uint8)
    for poly in DRY[pair]:
        q=(np.array(poly)+ORIGIN[pair])*[w/3840,h/2564]
        cv2.fillPoly(mask,[np.rint(q).astype('i4')],255)
    gray=cv2.cvtColor(raw,cv2.COLOR_BGR2GRAY).astype('f')/255.
    P=camera(np.load(DIR/'metric.npz')['pose'][pair],(960,641))
    P[:2]*=np.array([[w/960],[h/641]])
    return (raw,gray,mask,P.astype('f'))
def take(im,xy):
    return cv2.remap(im,np.ascontiguousarray(xy,'f'),None,cv2.INTER_LINEAR)
def project(P,G):
    p=G@P[:,:3].T+P[:,3]
    return p[:,:,:2]/p[:,:,2:]
def sweep(full=False):
    cv2.setNumThreads(3)
    DEST.mkdir(exist_ok=True,parents=True)
    views=[load(i,full) for i in range(2)]
    x0=np.arange(-21.,19.,.026,dtype='f')
    y0=np.arange(21.,10.75,-.026,dtype='f')
    n,h=np.meshgrid(x0,y0)
    base=np.stack((np.zeros_like(n),n,h),axis=2)
    orig=[base@P[:,:3].T+P[:,3] for raw,gray,mask,P in views]
    planes=np.arange(-1.55,8.56,.06,dtype='f')
    scores=np.full((len(planes),*n.shape),-2.,dtype='f')
    for i,d in enumerate(planes):
        images=[]
        for o,(raw,gray,mask,P) in zip(orig,views):
            q=o+P[:,0]*d
            uv=q[:,:,:2]/q[:,:,2:]
            images.append((take(gray,uv),take(mask,uv)>225))
        (a,u),(b,v)=images
        contrast=cv2.boxFilter(a*a,-1,(9,9))-cv2.boxFilter(a,-1,(9,9))**2
        val=.37*score(a,b,17)+.63*score(a,b,9)
        scores[i]=np.where(u&v&(contrast>.00028),val,-1.)
    best=scores.argmax(axis=0)
    def at(idx):return np.take_along_axis(scores,idx[None],axis=0)[0]
    hi=at(best)
    left=at(np.maximum(best-1,0));right=at(np.minimum(best+1,len(planes)-1))
    subpixel=.5*(right-left)/np.maximum(.0001,2.*hi-left-right)
    depth=planes[best]+.06*np.clip(subpixel,-.5,.5)
    alt=np.full_like(hi,-1)
    for i,q in enumerate(scores):np.maximum(alt,q,out=alt,where=abs(best-i)>8)
    valid=(hi>.55)&(hi-alt>.079)&(depth>.06)&(depth<7.85)&(abs(depth-cv2.medianBlur(depth,5))<.16)
    confidence=(hi*np.clip((hi-alt)*3.26,0.,1.)*valid).astype('f')
    summary=dict(native=full,widths=[r[0].shape[1] for r in views],
        common=int(np.count_nonzero(hi>-.99)),accepted=int(np.count_nonzero(valid)),
        ncc=float(np.median(hi[valid])),strips={})
    for y in range(-21,19):
        m=valid&(n>=y)&(n<y+1)
        if np.sum(m)<12:continue
        stats=np.percentile(depth[m],[10,50,90])
        print(y,int(np.sum(m)),*stats.round(2),np.round(np.max(h[m]),2),np.round(np.min(h[m]),2))
        summary['strips'][str(y)]={'samples':int(np.sum(m)),'east':stats.tolist(),
                                   'height':np.percentile(h[m],[1,99]).tolist()}
    print('accepted',summary['accepted'],'ncc',summary['ncc'])
    np.savez(DEST/'dense.npz',n=n,h=h,depth=depth,weight=confidence,score=hi)
    (DEST/'dense.json').write_text(json.dumps(summary,indent=1)+'\n')
if __name__=='__main__':
    import sys
    sweep('native' in sys.argv)

