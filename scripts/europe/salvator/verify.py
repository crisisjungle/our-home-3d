"""Cross-check the published exterior without rewriting project files."""
from pathlib import Path
import tempfile
import json
import numpy as np
from PIL import Image
from sources import G,Photos,OUT,HERE,ROOT,RECORDS
import bendl
import credits
import surfaces
import register

WORK=ROOT/'domes/salvator'


def rebuild():
    ph=Photos()
    for key in RECORDS:ph.locate(key)
    print(len(ph.checked),'verified photo SHA256 values')
    with tempfile.TemporaryDirectory(dir=WORK) as temp:
        path=Path(temp)
        bendl.OUT=path
        surfaces.OUT=path
        bendl.build(ph)
        surfaces.build(ph)
        credits.publish(path)
        for p in path.iterdir():
            assert (OUT/p.name).read_bytes()==p.read_bytes(),'Review regenerated '+p.name
            print(p.name,p.stat().st_size,'bytes identical')


def stations():
    model,views=register.generate()
    assert model==G,'Scene model and station solution differ'
    assert json.loads((HERE/'views.json').read_text())==views,'Published cameras differ'
    data=json.loads((HERE/'survey.json').read_text())
    pairs=[('towerN',register.LAND['towerN'][1]),('towerS',register.LAND['towerS'][1]),
           ('octagon',register.LAND['cupTip'][1]),('west3',G['height'])]
    for key,h in pairs:
        print(key,'model minus top vertex',round(h-data[key][1],4),'m')
    for view in views:
        h,w=view['size'][1],view['size'][0]
        print(view['key'],view['marks'],'marks',view['rmsPx'],'px',
              round(100*view['rmsPx']/np.hypot(w,h),4),'% diagonal')


def browser():
    report=json.loads((WORK/'city-check.json').read_text())
    frames={r['key']for r in report['frames']}
    assert {'ks85L','ks83L','sv35L','sv143L','night','walk','floor','collegeDoor','spire'}<=frames
    assert report['old']==3843 and report['walkCount']==153
    print(len(frames),'frames',report['meshes'],'meshes',report['triangles'],'rendered triangles')
    a=np.asarray(Image.open(WORK/'city-night.jpg').convert('RGB'))
    assert a.shape==(1128,1007,3)
    middle=a[201:460,285:732]
    n=int((middle.max(2)>=250).sum())
    print('Upper west front at night',n,'of',middle.shape[0]*middle.shape[1],
          'pixels with a channel >=250, max',middle.max((0,1)))
    assert n<middle.shape[0]*middle.shape[1]*.01,'Upper façade lost detail'


if __name__=='__main__':
    WORK.mkdir(parents=True,exist_ok=True)
    rebuild()
    stations()
    browser()
