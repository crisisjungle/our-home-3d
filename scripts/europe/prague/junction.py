"""Malá Strana, visible tram span and street furniture survey.

Run next to the unmodified ortho / survey cache, as letenska.py. XZ
stations use the two measured rail splines. Span ties have to be inferred
when a contact point is behind the field of view. They are visual estimates
for these photographs, not asset data for railway operation.
"""
import json
from pathlib import Path
import numpy as np
from letenska import stern,tomas7,tomas11,project,rotation,ts
from velikovsky import solve,FRAMES
from hill_ipr import data
from mala_terrain import patch
from mala_rails import fitted
from functools import lru_cache
import struct
import shapely as sh
from scipy.optimize import minimize_scalar
@lru_cache
def walls(h=15.89):
 raw,meta,start=data()
 lines=[];owners=[]
 for name,g in meta['meshes'].items():
  if not name.startswith('wall') or 'owner'not in g:continue
  def read(key,dtype,n):
   return np.frombuffer(raw,dtype,count=n,offset=start+g[key])
  p=read('pos','<i2',3*g['count']).reshape(3,-1).cumsum(1,dtype=np.int16).T/[g['scale'],100,g['scale']]
  i=read('ind','<u4',g['length']).cumsum(dtype='u4').reshape(-1,3)
  owner=read('owner','<u2',len(i))
  v=np.all((p[:,::2]>[-590,-268])&(p[:,::2]<[-426,-81]),1)
  mask=v[i].any(1)
  for tri,o in zip(p[i[mask]],owner[mask]):
   a,b=tri,np.roll(tri,1,axis=0)
   u=(a[:,1]>=h)!=(b[:,1]>=h)
   if u.sum()!=2:continue
   q=a[u]+(b[u]-a[u])*((h-a[u,1])/(b[u,1]-a[u,1]))[:,None]
   lines.append(q[:,::2]);owners.append(meta['features'][o][0])
 return sh.linestrings(lines),np.array(owners)
def hit(start,end,h=15.84):
 p,q=np.asarray(start),np.asarray(end)
 d=(q-p);d=d/np.linalg.norm(d)
 l=sh.LineString([p,p+d*68])
 lines,oids=walls()
 ix=np.where(sh.intersects(lines,l))[0]
 if not len(ix):return None
 pts=sh.intersection(l,lines[ix])
 j=np.argmin(sh.distance(pts,sh.Point(p)))
 return oids[ix[j]],np.array(pts[j].coords[0])+.09*d
def rail(i,s,u=0.,h=5.38):
 f=fitted(i)[0]
 v=f(s,1);v/=np.linalg.norm(v)
 q=f(s)+u*np.r_[v[1],-v[0]]
 return np.r_[q[0],patch().sample(f(s))+h,q[1]]
def matching(s):
 p=fitted(0)[0](s)
 return minimize_scalar(lambda t:np.linalg.norm(p-fitted(1)[0](t)),bounds=(s-8,s+8),method='bounded').x

OUTPUT=Path(__file__).resolve().parents[3]/'web/europe/prague/mala/spans.json'

@lru_cache
def cameras():
 import schnell
 d={k:(p,FRAMES[k])for k,p in solve()[1].items()}
 d.update(t7=tomas7(),t11=tomas11(),**stern(street=True))
 d.update({'s'+str(k):v for k,v in schnell.solve()[1].items()})
 return {k:(p,size)for k,(p,size,*_)in d.items()}

def screen(k,x):
 p,s=cameras()[k]
 return project(p,s,x)+([p[8],0.] if len(p)>8 else [0.,0.])
def measure():
 from scipy.optimize import least_squares
 def fit2(obs,initial):
  def err(x):
   return np.concatenate([screen(k,x)-p for k,p in obs.items()])
  q=least_squares(err,initial)
  e=np.linalg.norm(q.fun.reshape(-1,2),axis=1)
  print(*obs.keys(),q.x.round(3),'world H',round(float(q.x[1]-patch().sample(q.x[::2])),3),'px',e.round(2))
  return q.x
 # Heights in these plates refer to distinct parts of the same object.
 q=fit2(dict(stern14=[674,430],t35=[510,1384]),[-494,15,-207])
 assert np.linalg.norm(q-[-494.617,15.404,-207.73])<.2
 fit2(dict(s2=[642,223],t7=[298,195]),[-478.3,15.4,-232.4])
 fit2(dict(stern0=[608,643],stern14=[354,499]),[-505.26,12.57,-228.64])
 fit2(dict(stern14=[438,504],v6=[478,1052]),[-502.68,12.39,-216.26])
 for s,x,y,u,v in [(55.48,484,688,871,630),(49.27,600,794,795,806),(42.88,737,857,824,899)]:
  # The third ordinate is carried by tangents to the wire, not its
  # insulator. Keep the uncertainty in the two dates visible.
  fit2(dict(v3=[x,y],v6=[u,v]),rail(0,s))
 old=[(10.216,.106),(26.57,-.121)]
 chosen=[(15.217,.057),(26.087,-.021)]
 for lamps in [old,chosen]:
  def centre(x,_,z):
   y=patch().sample([x,z])
   return screen('t7',[[x,y,z],[x,y+3.974,z]])
  e=np.vstack([centre(*ts(u,0,d))for u,d in lamps])-[[225,767],[225,550],[365,747],[365,590]]
  print('Lamp feet and finials T7',np.sqrt(np.mean(np.sum(e*e,axis=1))).round(2), 'px')
  if lamps==chosen:assert np.sqrt(np.mean(np.sum(e*e,axis=1)))<5.5

# OSM nodes 11824157656-58 govern three western suspension posts.
# The eastern mast (11824157659) is close to a stop case; its 2026
# inventory position cannot be reconciled with the two earlier views.
poles=[
 [-512.44,16.889,-209.79],
 [-513.56,17.616,-199.15],
 [-514.79,17.004,-181.6]]
# s on the first spline, estimated left and right offsets, height above
# the track, optional north/west and south/east anchor points.
# Older views V3/V6, T7 determine the transition into the bend. The new
# suspension visible in T11 is higher. Do not add a second pair of wires.
def spans():
 return [
    (5.,-.11,.14,5.21,None,None),
    (14.85,.12,-.12,5.234,[-466.87,14.449,-233.183],None),
    (25.02,-.018,.16,5.21,[-481.857,15.109,-245.013],None),
    (35.69,.212,.17,5.333,[-488.29,15.3,-228.986],None),
    (42.876,.357,.226,5.393,[-502.315,15.953,-229.713],None),
    (49.267,.385,.174,5.309,None,None),
    (55.481,.329,.207,5.263,None,None),
    (63.974,-.101,.167,5.381,poles[0],None),
    (70.71,.087,.04,5.467,poles[1],None),
    (88.544,-.122,-.055,5.805,poles[2],None),
    (103.606,.049,.16,5.148,None,None),
    (112.35,.033,.153,5.251,None,None),
    (118.97,.198,.238,5.323,None,None),
    (125.82,.167,.207,5.337,None,None),
    (132.8,.156,.195,5.39,None,None),
    (142.9,.051,.131,5.42,None,None)]
def export():
 rows=[]
 for j,(s,ua,ub,h,l,r) in enumerate(spans()):
  t=matching(s)
  p,q=rail(0,s,ua,h),rail(1,t,ub,h)
  a,b=rail(0,s)[::2],rail(1,t)[::2]
  def end(point,ext,head):
   k,w=hit(point,ext)
   y=head+.494+np.linalg.norm(w-ext)*.018
   # Beseda and the two surveyed shops have a more precise facade than
   # the old thermal wall. Ensure the tie actually reaches the masonry.
   if k=='75723':w[1]-=.65
   return [w[0],y,w[1]]
  behind=l or end(b,a,p[1])
  ahead=r or end(a,b,q[1])
  rows.append([behind,p,q,ahead])
 rows=np.round(rows,3)
 for k in range(2):
  vals=[]
  for i,(u,v)in enumerate(zip(rows,rows[1:])):
   t=np.linspace(0,1,81)
   w=u[k+1]+np.outer(t,v[k+1]-u[k+1])
   h=w[:,1]-patch().sample(w[:,::2])
   s0,s1=[z[0]for z in spans()[i:i+2]]
   if k:s0,s1=matching(s0),matching(s1)
   route=fitted(k)[0](np.linspace(s0,s1,len(w)))
   vals.append([np.linalg.norm(route-w[:,::2],axis=1).max(),h.min(),h.max()])
  v=np.array(vals)
  print('Span',k, 'max plan delta',v[:,0].max().round(3),'min and max clearance',v[:,1].min().round(3),v[:,2].max().round(3))
  assert v[:,0].max()<.65 and v[:,1].min()>4.86 and v[:,2].max()<6.1
 # A tie branches at Tomášská rather than continuing into open air
 # above the crossing. The three end locations are visible in T7/S1.
 spur=[-476.20,14.86,-229.56]
 ob={'poles':poles,'rows':rows.tolist(),'spur':spur}
 OUTPUT.write_text(json.dumps(ob,indent=1)+'\n')
if __name__=='__main__':
 measure()
 export()
