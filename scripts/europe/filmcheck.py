"""Check deterministic cut lengths, luminance, jumps and single-frame errors.
Usage: python -B scripts/europe/filmcheck.py "$work/studio/film" [first [end]]
Screenshots, metrics and videos stay under the external cache.
"""
import sys, json, cv2 as cv, numpy as np
from pathlib import Path
import subprocess as sp
d=Path(sys.argv[1])
start=int(sys.argv[2]) if len(sys.argv)>2 else 0
end=int(sys.argv[3]) if len(sys.argv)>3 else 9999
out=d.parents[1]/'qa'
out.mkdir(exist_ok=True)
stats=[]
for f in sorted(d.glob('s??.json')):
    name=f.stem
    idx=int(name[1:])
    if idx<start or idx>=end:continue
    a=json.loads(f.read_text())
    w,h=416,234
    # Read every frame, including the handles used for motion in and out
    # of the edit. Avoid high frame sizes in this diagnostic.
    data=sp.check_output(['ffmpeg','-v','error','-threads','3','-i',str(f.with_suffix('.mp4')),
        '-filter_threads','2','-vf',f'scale={w}:{h},format=gray','-c:v','rawvideo','-f','rawvideo','-'])
    frames=np.frombuffer(data,np.uint8).reshape(-1,h,w)
    assert len(frames)==a['frames']==a['seconds']*24
    old=frames.astype('i2')
    delta=np.diff(old,axis=0)
    x=np.abs(delta)
    m=x.mean(axis=(1,2))
    s=frames.mean(axis=(1,2))
    speed=m/(np.median(np.vstack([np.roll(m,j) for j in range(-4,5)]),0)+.22)
    loc=x.astype('f').reshape(len(x),13,18,16,26).mean((2,4))
    # A flash changes a pixel in one direction then immediately reverses.
    reversals=np.where(np.sign(delta[1:])!=np.sign(delta[:-1]),np.minimum(x[1:],x[:-1]),0)
    av=reversals.mean(axis=(1,2))
    score=loc.max(axis=(1,2))
    stats.append(dict(shot=idx,t=round(a['start'],1),ratio=float(speed.max()),i=int(np.argmax(speed))+1,
        peak=float(m.max()),minimum=float(m.min()),average=float(m.mean()),blip=float(av.max()),
        local=float(score.max()),j=int(np.argmax(score))+1,brightness=[round(float(k),2) for k in (s.min(),s.max())],
        frames=len(frames),duplicates=int(np.sum(m<.004))))
    print(name,*[round(float(z),3) for z in [speed.max(),m.max(),av.max(),score.max(),m.min(),s.min()]],flush=True)
print('Frame count',sum(o['frames'] for o in stats))
(out/f'filmstats-{start}.json').write_text(json.dumps(stats))
