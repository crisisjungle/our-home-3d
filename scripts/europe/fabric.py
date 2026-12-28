"""Rectify the local tile courses and street samples for near-field shading.
Usage: python scripts/europe/fabric.py /tmp/ai-runs/home/europe/tiled
"""
import cv2 as cv, numpy as np
from pathlib import Path
from PIL import Image
import sys,subprocess,json,hashlib
work=Path(sys.argv[1])
work.mkdir(parents=True,exist_ok=True)
out=Path(__file__).resolve().parents[2]/'web/europe/fabric'
records=json.loads(Path(__file__).with_suffix('.json').read_text())
def photo(id):
    entry=records[id]
    path=work/(id+'.jpg')
    if not path.exists():
        subprocess.run(['curl','-fsSL','--retry','2',entry['src'],'-o',str(path)],check=True)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=entry['sha256']:raise ValueError('Changed source '+id)
    return np.asarray(Image.open(path).convert('RGB'))
def register(id,corners,w,h):
    m=cv.getPerspectiveTransform(np.float32(corners),np.float32([(0,0),(w,0),(w,h),(0,h)]))
    return cv.warpPerspective(photo(id),m,(w,h),flags=cv.INTER_CUBIC)
def sample():
    # Pálffy Palace, Valdštejnská 14. Nine full tile pitches, five courses
    # between two dormers in shade, below the sunlit part of the roof.
    w,h=504,352
    a=register('mal12',[(465.8,454.5),(644.9,455.7),(650.6,567.5),(466.5,565.9)],w,h)
    l=a.astype('f').mean(2)
    # Large spatial variations belong to the registered aerial imagery.
    l=l/(cv.GaussianBlur(l,(0,0),36)+.02)
    # Form a continuous border between photographed courses.
    for i in range(6):
        mix=(6-i)/13
        l[:,i],l[:,-1-i]=l[:,i]*(1-mix)+l[:,-1-i]*mix,l[:,i]*mix+l[:,-1-i]*(1-mix)
        l[i],l[-1-i]=l[i]*(1-mix)+l[-1-i]*mix,l[i]*mix+l[-1-i]*(1-mix)
    # Relief is inferred from local contrast and fitted pitch, not captured
    # height data. The front edge and troughs were checked at Fürstenberg.
    rolled=np.roll(l,-4,axis=1)
    light=cv.GaussianBlur(rolled,(0,0),2.6)
    dx=(np.roll(light,-4,axis=1)-np.roll(light,4,axis=1))
    dy=(np.roll(light,-3,axis=0)-np.roll(light,3,axis=0))
    tex=np.stack([l*128,128-dx*205,128-dy*135],axis=2)
    Image.fromarray(np.uint8(tex.clip(0,255))).save(out/'prejz.webp',lossless=True,method=6)
if __name__=='__main__':sample()
def palace():
    # Roof details behind the master roof. The visible band of undisturbed
    # tiles is rectified separately from the louvres and the chimney cap.
    im=photo('mal12')
    a=im[0:696,:,:]
    Image.fromarray(a).save(out/'palffy.webp',quality=97,method=6)
    a=register('mal12',[(449.8,161.3),(607.5,160.7),(644.2,651.5),(443.5,647.5)],360,688)
    g=a.astype('f')
    l=g.mean(2)
    scale=.40+.60*118/np.clip(cv.GaussianBlur(l,(0,0),46),50,215)
    # The low sun creates a few near-white highlights. Suppress those for
    # the repeated sample. The original photograph is registered once only.
    t=g*scale[:,:,None]
    glare=np.uint8(cv.dilate(np.uint8(l>164),np.ones((5,5),'u1'))*255)
    t=cv.inpaint(np.uint8(t.clip(0,255)),glare,8,cv.INPAINT_TELEA).astype('f')
    t=t*[1.018,1.082,.96]
    for i in range(5):
        s=.44-i*.08
        t[:,i],t[:,-1-i]=t[:,i]*(1-s)+t[:,-1-i]*s,t[:,i]*s+t[:,-1-i]*(1-s)
        t[i],t[-1-i]=t[i]*(1-s)+t[-1-i]*s,t[i]*s+t[-1-i]*(1-s)
    Image.fromarray(np.uint8(t.clip(0,255))).save(out/'palffy-tile.webp',quality=97,method=6)
if __name__=='__main__':palace()
def tablet():
    a=register('sett0',[(228,271),(858,284),(900,437),(181,410)],790,266)
    Image.fromarray(a).save(out/'polednik.webp',quality=97,method=6)
if __name__=='__main__':tablet()
def brass():
    # 4 rows of granite on the centre line. Repeat only the undecorated
    # section to the left of the photographed plate.
    block=register('sett0',[(6,274),(272,279),(232,410),(1,404)],374,182)
    strip=np.concatenate((block,np.fliplr(block)),axis=1)
    Image.fromarray(strip).save(out/'meridian.webp',quality=96,method=6)
if __name__=='__main__':brass()
def staromestske():
    # Texture atlas for the photographed column face and its actual
    # relief, measured at the 500px reproduction. Reproject only stone.
    base=np.empty((800,512,3),dtype=np.uint8)
    base[:]=[175,162,146]
    base[:320,:180]=photo('marian7')[347:667,250:430]
    base[332:648,:163]=register('marian0',[(182,221),(344,223),(345,537),(183,536)],163,316)
    base[4:465,192:454]=register('marian13',[(612,115),(661,121),(660,287),(611,291)],262,461)
    base[500:780,182:502]=register('marian0',[(195,0),(301,0),(301,76),(193,76)],320,280)
    Image.fromarray(base).save(out/'marian.webp',quality=96,method=6)
    # Undecorated sandstone on the western lintel, neutralised for the
    # other mouldings. Edge replication avoids cracks where UVs repeat.
    stone=photo('marian0')[648:679,204:369].astype('f')
    stone=np.uint8(np.clip(231+0.38*(stone-stone.mean((0,1))),178,255))
    stone=np.hstack([stone,stone[:,::-1]])
    stone=np.vstack([stone,stone[::-1]])
    Image.fromarray(stone).save(out/'column-stone.webp',quality=94)
if __name__=='__main__':staromestske()
def memorial():
    # Separate the granite of the plinth from the flower bed. These are
    # local detail samples; the actual bed outline comes from the ortho.
    stone=photo('jan1')[408:469,203:284].astype('f')
    stone=stone/stone.mean((0,1))*[177,176,171]
    flower=photo('jan5')[577:599,525:596]
    for arr,label in [(stone,'granite'),(flower,'pinks')]:
        a=np.uint8(np.clip(arr,0,255))
        a=np.hstack([a,a[:,::-1]])
        a=np.vstack([a,a[::-1]])
        Image.fromarray(a).save(out/('hus-'+label+'.webp'),lossless=True)
if __name__=='__main__':memorial()
