"""Match Old Town's MHMP poles to recorded head counts.

Source export: see mostecka_lights.py.
OSM extraction © OpenStreetMap contributors, ODbL 1.0:
[out:json];node[highway=street_lamp](50.08685,14.41931,50.08829,14.42237);out;
Use the public pole number in preference to distance. Where the number
is absent, accept an unambiguous match within a metre. Do not apply the
resulting globe fixture to any other district.
"""
from pathlib import Path
import json
import numpy as np
from rasterio.warp import transform
import sys
import cv2 as cv

ROOT=Path(sys.argv[1])
OUT=Path(__file__).resolve().parents[2]/'web/europe/lamps'
crs='+proj=aeqd +lat_0=50.0865 +lon_0=14.4115 +datum=WGS84 +units=m +type=crs'
lamps=np.array([[int(i),x,z] for i,x,z,*_ in json.loads((ROOT/'prague/most/posts.json').read_text())
                if 103962<=int(i)<=103979 or int(i)==105968])
rows=[]
for r in json.loads((ROOT/'reportage/garden.json').read_text())['elements']:
    t=r.get('tags',{})
    if r['type']!='node' or not t.get('light:count') or t.get('highway')!='street_lamp':continue
    x,y=transform('EPSG:4326',crs,[r['lon']],[r['lat']])
    d=np.linalg.norm(lamps[:,1:]-np.array([x[0],-y[0]]),axis=1)
    j=d.argmin()
    if d[j]>1. or np.sum(d<1)>1:
        if not t.get('ref') or int(t['ref'])!=lamps[j,0]:continue
    num,x,z=lamps[j]
    rows.append([int(num),x,z,int(t['light:count']),r['id']])
# Opposite the near white globes. 103972 is present in the municipal
# export but the six clear bulbs are estimated from scene 1 at 00:23.
rows.append([103972,625.19,-146.72,6,12798101103])
assert len(set(a[0] for a in rows))==len(rows)==18
(OUT/'globes.json').write_text('[\n  '+',\n  '.join(json.dumps(r) for r in sorted(rows))+'\n]\n')
# The sign plates are only 55 px wide. Preserve the bars, not invented text.
from hashlib import sha256
import subprocess
f=ROOT/'reportage/ot2.ogg'
assert sha256(f.read_bytes()).hexdigest()=='b55e75302424f61c1657e45c2cd05a1a66b516d3e0a0588716e6b040a11d6396'
raw=subprocess.check_output(['ffmpeg','-loglevel','error','-ss','10','-i',str(f),'-frames:v','1','-f','image2pipe','-vcodec','png','-'])
im=cv.imdecode(np.frombuffer(raw,np.uint8),1)
corners=np.float32([[214,203],[326,206],[201,407],[317,408]])*.5+[292,583]
H=cv.getPerspectiveTransform(corners.astype('f4'),np.float32([[0,0],[112,0],[0,204],[112,204]]))
sign=cv.warpPerspective(im,H,(112,204),flags=cv.INTER_CUBIC)
cv.imwrite(str(OUT/'directory.webp'),sign,[cv.IMWRITE_WEBP_QUALITY,96])
print('Recorded stations',len(rows),'globes',sum(r[3] for r in rows))
