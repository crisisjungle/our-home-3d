"""Horizontal light trails in 27452, 1024 x 576 coordinates.

Frame labels use the browser presentation time (1001/30000 s). For a few
frames the centre lies outside the crop. Extrapolate the measured edge.
No observation determines the scale of a passing light unambiguously.
In particular none of these points is a vessel outline or a hull survey.
"""
import json, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from registration import project

# (assumed height, guide marks, observations for checking interpolation).
# Columns are frame, centre U, V and horizontal width. Check marks were
# inspected while locating the trail. Exclude them from the interpolation.
tracks={
 'A': (4.36,
 [[65,-97,378,71],[67,72,377,69],[70,324,375,67],[74,644,374,64],[78,956,373,63],[80,1111,372,62]],
 [[68,155,376,70],[69,239,376,68],[71,405,375,66],[72,485,375,64],[73,566,374,64],[75,724,373,63],[76,802,373,63],[77,879,373,62]]),
 'B': (4.11,
 [[92,1482,410,123],[95,923,421,128],[97,554,428,127],[99,166,435,137],[101,-230,440,139]],
 [[96,745,424,126],[98,340,432,97]]),
 'C': (4.2,
 [[116,1447,408,96],[120,879,413,106],[122,592,416,115],[124,302,419,113],[126,33,420,110],[129,-360,422,107]],
 [[121,737,414,110],[123,448,417,116],[125,169,419,102]]),
 'D': (4.11,
 [[142,-168,394,47],[146,107,386,54],[148,251,383,62],[150,418,380,70],[153,700,376,75],[155,907,373,80],[160,1454,365,91]],
 [[147,178,384,57],[149,329,382,64],[151,506,379,72],[152,605,377,74],[154,793,375,70]]),
 'F': (3.14,
 [[181,-134,392,64],[184,55,388,70],[186,170,390,73],[189,361,389,80],[191,498,389,83],[192,578,388,100],[194,876,386,105],[196,1160,386,109]],
 [[185,112,390,69],[187,231,390,74],[188,296,388,77],[190,429,389,82],[193,724,386,103]]),
 'G': (3.11,
 [[189,1340,402,162],[192,881,405,162],[193,645,401,168],[195,219,406,150],[196,16,406,158],[198,-376,408,156]],
 [[194,426,401,161]])
}

def solve(camera):
 p=camera['pos']
 _,forward,up=project(p,[0,0,0])
 right=np.cross(forward,up)
 groups={}
 checks=[]
 for key,(level,marks,reserved) in tracks.items():
  def at(u,v):
   ray=forward+right*((u-512.)/p[-1])+up*((288.-v)/p[-1])
   return p[:3]+(level-p[1])*ray/ray[1]
  rows=[]
  for frame,u,v,width in marks:
   x,y,z=at(u,v)
   size=np.linalg.norm(at(u-width*.5,v)-at(u+width*.5,v))
   depth=np.dot(np.array([x,y,z])-p[:3],forward)
   rows.append([frame,x,y,z,size,depth])
  table=np.round(rows,4)
  groups[key]=table.tolist()
  for frame,u,v,width in reserved:
   # Trails have nearly constant *angular* speed within each segment.
   # Weight the two world samples by the reciprocal of their depths.
   z=table[:,5]
   blend=lambda q: np.interp(frame,table[:,0],q)
   f=np.array([blend(q/z)/blend(1/z) for q in table.T[1:4]])
   uv=project(p,[f])[0][0]
   d=np.linalg.norm(uv-[u,v])
   checks.append(d)
   print(key,frame,'%.2f px'%d)
 print('interpolation',len(checks),'median, max',np.round(np.percentile(checks,[50,100]),2))
 return groups
if __name__=='__main__':
 catalog=Path(__file__).resolve().parents[1]/'registered.json'
 result=solve(json.loads(catalog.read_text())['ref27452'])
 Path(sys.argv[1]).write_text(json.dumps(result,separators=(',',':'))+'\n')
