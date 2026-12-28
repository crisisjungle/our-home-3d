"""Run on the same IPR 2023 surface cache as lanes.py.
The middle interval is unoccluded. Adjacent windows include car roofs
and island edges. Show them for comparison, exclude them from the test.
"""
import numpy as np
from lanes import Patch,BBOX,west_grade,levels,carriageway

del levels[-len(carriageway):]
before=west_grade(Patch(BBOX))
levels.extend(carriageway)
after=west_grade(Patch(BBOX))
h=np.load('quad/streets.npz')['y']
for lo,hi in [(-193,-185),(-181,-178),(-177,-173),(-172,-165),(-165,-161.6),(-159,-155.1)]:
 xyz=np.array([[x,z]for z in np.arange(lo,hi,.093)for x in np.arange(-641.267,-640.73,.04)])
 p=np.floor((xyz+[682,242])*40).astype(int)
 obs=h[p[:,1],p[:,0]]
 a=before.sample(xyz)-obs;b=after.sample(xyz)-obs
 def report(e):return np.round([np.median(abs(e)),np.sqrt((e**2).mean()),np.max(abs(e))],4)
 print(lo,len(b),report(a),report(b))
 if lo==-177:
  assert len(b)==616 and np.isfinite(b).all()
  assert np.sqrt((b**2).mean())<.025 and np.max(abs(b))<.037
  assert np.sqrt((a**2).mean())>.16
