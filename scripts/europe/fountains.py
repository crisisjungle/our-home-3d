"""Reproject cropped fountain photographs. See the manifests for licences.
Run with a cache directory as argv[1], and optionally 'fountains-ref.json'
from the field survey as argv[2] to read local originals by path.
"""
import sys,json,hashlib,subprocess
from pathlib import Path
from PIL import Image
cache=Path(sys.argv[1])
target=Path(__file__).resolve().parents[2]/'web/europe/place'
refs=json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv)>2 else {}
sources=json.loads(Path(__file__).with_name('paving.json').read_text())
# Frame width, clipping rectangle on the contact proof, texture key.
details={
 'npM_7':(480,(186,14,258,189),'moro'),
 'npM_3':(300,(8,85,263,400),'tritone'),
 'npM_1':(480,(0,0,478,287),'delfini'),
 'npN_6':(300,(69,21,290,424),'nettuno'),
 'npN_1':(300,(28,59,270,391),'ninfa'),
 'npN_8':(480,(11,28,439,287),'bimbo'),
 'npN_2':(480,(55,52,475,311),'putto'),
 'npN_3':(480,(295,126,421,226),'mare'),
 'npM_6':(480,(198,159,324,272),'maschera')
}
for name,(w,box,texture) in details.items():
    info=sources[name]
    f=Path(refs[name]['file']) if name in refs else cache/(name+'.jpg')
    if not f.exists():
        subprocess.run(['curl','-fsSL','--max-time','150',info['thumbnail'],'-o',f],check=True)
    if hashlib.sha256(f.read_bytes()).hexdigest()!=info['sha256']:raise ValueError(name+' changed')
    img=Image.open(f)
    img=img.crop([round(k*img.width/w) for k in box])
    img.thumbnail((776,1016),Image.Resampling.LANCZOS)
    img.save(target/(texture+'.webp'),quality=92,method=6)
