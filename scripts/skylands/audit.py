"""Decode every frame, check cadence and rank unusual changes within shots."""
import json
import subprocess as sp
import sys
from pathlib import Path

import numpy as np

folder = Path(sys.argv[1])
films,fps,total = json.loads(sp.check_output(['node','--input-type=module','-e',
  "import {film,fps,frames} from './scripts/skylands/route.js';console.log(JSON.stringify([film,fps,frames]))"]))
final = folder.is_file()

def decode(file, count):
    packets=json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
        'packet=pts_time','-of','json',str(file)]))['packets']
    pts=np.sort([float(p['pts_time']) for p in packets])
    assert len(pts)==count and np.allclose(pts,np.arange(count)/fps,rtol=0,atol=.000001), file
    args=['ffmpeg','-v','error','-xerror','-nostdin','-i',str(file),'-map','0:v:0','-vf',
          'scale=320:180:flags=area,format=rgb24','-fps_mode','passthrough','-f','rawvideo','pipe:1']
    if final:
        args+=['-map','0:a:0','-vn','-f','null','-']
    return sp.Popen(args,stdout=sp.PIPE)

if final:
    stream=decode(folder,total)
n = 0
for shot in films:
    if not final:
        clip = next((p for p in folder.glob(shot['id']+'.*') if '.work.' not in p.name), None)
        if not clip:
            raise FileNotFoundError(shot['id'])
        stream=decode(clip,shot['frames'])
    diffs = []
    luma = []
    bright = []
    for i in range(shot['frames']):
        frame = np.frombuffer(stream.stdout.read(320*180*3),np.uint8).reshape(180,320,3).astype(np.float32)
        if i:
            diffs.append(np.abs(frame-prior).mean())
        prior=frame
        luma.append(frame.mean())
        bright.append((frame.min(axis=2)>250).mean())
        n+=1
    if not final:
        assert stream.stdout.read(1)==b'' and stream.wait()==0
    d=np.array(diffs)
    idx = np.argsort(d)[-3:][::-1]+1
    print(shot['id'].ljust(13), f'{min(luma):5.1f}…{max(luma):5.1f}  white {max(bright):.3%}  diff {d.min():.3f} {np.median(d):.2f} {d.max():.2f} @', *idx,flush=True)
    begin=round(shot.get('fadeIn',0)*fps)
    end=len(luma)-round(shot.get('fadeOut',0)*fps)
    assert min(luma[begin:end])>4 and max(luma[begin:end])<250, shot['id']
    assert d[begin:end-1].min()>.025, (shot['id'],np.argmin(d))
if final:
    assert stream.stdout.read(1)==b'' and stream.wait()==0
assert n==total
print(f'Checked {n} frames')
