"""Hradčany gas candelabrum. Two public-domain-era physical examples
survive. Credit modern photographs and preserve the licences on each
separate texture. Pixel coordinates normalised to width 390 px.
"""
import json,hashlib,sys,subprocess
from pathlib import Path
from PIL import Image,ImageOps
directory=Path(__file__).resolve().parents[2]/'web/europe/lamps'
records=json.loads(Path(__file__).with_name('fabric.json').read_text())
for key,rect,name in [('lan10',(139,159,253,479),'caryatid'),('lan3',(96,386,123,437),'shield')]:
    src=records[key]
    path=Path(sys.argv[1])/(key+'.jpg')
    if not path.exists():
        subprocess.run(['curl','-fsSL','--retry','2',src['src'],'-o',str(path)],check=True)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=src['sha256']:raise ValueError(key+' changed')
    img=ImageOps.exif_transpose(Image.open(path)).convert('RGB')
    img=img.crop(tuple(round(v*img.width/390) for v in rect))
    img.save(directory/(name+'.webp'),quality=96,method=6)
