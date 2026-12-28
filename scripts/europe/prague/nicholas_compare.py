"""Check the local WebGL views against their photographed controls.

Run after nicholas_art.py and verify-nicholas.cjs in the Prague workspace.
Full paired plates, their attributions and the colour report remain in
the disposable QA directory. No source video frame is read or written.
"""
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image,ImageDraw,ImageFont

HERE=Path(__file__).resolve().parent
WORK=Path('/tmp/ai-runs/home/europe/prague')
OUT=WORK/'nicholas'
BOOK=json.loads((HERE/'nicholas_media.json').read_text())['photographs']
REG=json.loads((HERE/'nicholas_registered.json').read_text())
PAIRS=[
    ('east','i129',11,'entrance',{
        'aisle':(594,900,695,959),'pulpit':(386,504,484,668),
        'drum':(556,182,739,314),'altar':(549,490,727,741),
        'nearest-pier':(142,301,202,532),'pew':(894,885,1121,934)}),
    ('west','i130',12,'organ',{
        'aisle':(425,1187,538,1272),'organ':(341,561,583,755),
        'vault':(144,39,756,347),'pier':(769,651,806,913),
        'light':(432,651,524,744),'vestibule':(392,846,546,1042)}),
    ('oblique','i78',27,'from-south-bank',{}),
    ('gallery','i91',31,'north-gallery',{
        'aisle':(336,381,449,422),'south-one':(601,213,671,301),
        'chapel':(439,183,534,292),'east':(858,355,902,394)}),
]


def photograph(key,width):
    f=WORK/BOOK[key]['file']
    with Image.open(f) as img:
        raw=img.convert('RGB')
    return raw.resize((width,round(width*raw.height/raw.width)),Image.Resampling.LANCZOS)


def plate(name,left,right,key,caption):
    assert left.size==right.size
    scale=min(1.,850/left.width,984/left.height)
    w,h=[int(d*scale) for d in left.size]
    out=Image.new('RGB',(2*w+4,h+43),'#171818')
    for i,img in enumerate([left,right]):
        out.paste(img.resize((w,h),Image.Resampling.LANCZOS),(i*(w+4),0))
    ds=ImageDraw.Draw(out)
    author=BOOK[key]['author']
    credit=author+'   /   '+BOOK[key]['license']+'   /   Wikimedia Commons'
    ds.text((10,h+10),credit,font=ImageFont.load_default(size=14),fill='#efeae1')
    ds.text((w+14,h+10),'WebGL   /   '+caption,font=ImageFont.load_default(size=14),fill='#efeae1')
    out.save(OUT/(name+'.jpg'),quality=94,subsampling=0)
    return dict(source=BOOK[key]['source'],author=author,license=BOOK[key]['license'])


def pair(name,key,view,camera,regions):
    pose=next(p for p in REG['views'] if p['id']==camera)
    w,h=pose['frame']
    left=photograph(key,w)
    with Image.open(OUT/f'v{view}.jpg') as img:
        right=img.convert('RGB')
    if left.size!=(w,h) or right.size!=(w,h):raise ValueError((name,left.size,right.size))
    note=plate(name,left,right,key,camera+'   /   '+str(len(pose['controls']))+' landmarks')
    a=np.asarray(left)
    b=np.asarray(right)
    def rgb(s):
        return [int(v) for v in np.rint(s.mean((0,1)))]
    note['fittedRmsPx']=pose['rmsPx']
    note['sRGB']={k:dict(region=box,photo=rgb(a[y:v,x:u]),model=rgb(b[y:v,x:u]))
                  for k,box in regions.items() for x,y,u,v in [box]}
    return note


def polar(img,cx,cy,rad,drift=0.,aspect=1.,turn=0.):
    # Normalise each ring separately, suppressing exposure shifts between
    # photographs. Omit the light well, the drum and the surrounding gilding.
    raw=cv2.cvtColor(np.asarray(img),cv2.COLOR_RGB2GRAY).astype('f4')
    angle=np.linspace(0,2*np.pi,360,endpoint=False)[None,:]+turn
    r=np.linspace(.304,.912,116)[:,None]
    x=cx+rad*r*np.sin(angle)
    y=cy+drift*r*r+rad*r*np.cos(angle)*aspect
    t=cv2.remap(raw,x.astype('f4'),y.astype('f4'),cv2.INTER_CUBIC)
    norm=(t-t.mean(axis=1,keepdims=True))/np.maximum(3.,t.std(axis=1,keepdims=True))
    return cv2.GaussianBlur(norm,(5,5),1.2)


def orientation(reference,test):
    candidates=[]
    for direction in (1,-1):
        scores=np.array([np.mean(reference*np.roll(test[:,::direction],k,axis=1)) for k in range(360)])
        angle=int(scores.argmax())
        candidates.append((float(scores[angle]),angle if angle<=180 else angle-360,direction))
    score,rotation,sign=max(candidates)
    if sign<0 or abs(rotation)>3 or score<.32:
        raise ValueError('Check painted dome registration '+str((score,rotation,sign)))
    return dict(shiftDegrees=rotation,mirrored=sign<0,score=round(score,4))


def dome():
    reference=photograph('i132',1280)
    night=photograph('i46',1920)
    a=polar(reference,637.04,556.64,369.2,15.05,.9615,-.029)
    # The wider shot from Noc kostelů is an independent orientation check.
    b=polar(night,960,593,244)
    result={'crossReference':orientation(a,b),'comparisonPhotograph':BOOK['i46']['source']}
    for key in ('4','n4'):
        with Image.open(OUT/f'v{key}.jpg') as img:
            view=img.convert('RGB')
        if view.size!=(1152,680):raise ValueError('Check Palko camera calibration')
        c=polar(view,576,340,200,1.)
        result[key]=orientation(a,c)
        left=reference.crop((113,34,1161,1082)).resize((564,564),Image.Resampling.LANCZOS)
        right=view.crop((294,58,858,622))
        result[key].update(plate('palko-'+key,left,right,'i132','Palko   /   central projected crop'))
    return result


if __name__=='__main__':
    report={p[0]:pair(*p) for p in PAIRS}
    report['vault']=dome()
    report['note']='sRGB means are rectangular samples, not independent architectural tolerances.'
    (OUT/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    for tag in ('east','west','gallery'):
        print(tag,report[tag]['sRGB']['aisle'])
    print('Dome orientation in degrees', {k:r['shiftDegrees'] for k,r in report['vault'].items() if isinstance(r,dict)})
