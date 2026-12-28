"""Belfry 556/29. Frontal door photo V24 and V72 from the street corner.

Datum in metres relative to the virtual Vltava. Recover scale and the
recess of the entrance from the oblique view and measured pavement.
The foreground projects to JTSK records 100021799404 and 100021799405.
"""
from returns import *
size[24]=1280
# V24 pixel location, depth from face of the jambs, V72 pixel tie.
# The lower entrance is partially obscured by an A-frame in both views.
TIE=np.array([
 [375,1090,0,370,1265],[591,1090,0,399,1265],
 [256,1019,-.04,352,1251],[710,1019,-.04,417,1249],
 [256,631,-.04,349,1150],[709,631,-.04,421,1148],
 [375,657,0,374,1154],[590,657,0,404,1153],
 [238,492,.178,350,1118],[716,492,.178,430,1110],
 [480,645,.238,382,1151],[479,383,.234,381,1091],
 [479,263,-.102,392,1060],
 [378,403,-.11,374,1096],[583,403,-.11,407,1093],
 [480,85,.123,385,1021],[166,168,.05,335,1040],[759,170,.05,443,1032],
 [285,0,-.027,365,1005],[674,0,-.027,447,991]])
def geometry(v,p=TIE):
 x,z,y,h,phi=v
 r=np.deg2rad(phi)
 u=(p[...,0]-481)/h
 d=p[...,2]
 return np.stack((x+u*np.cos(r)-d*np.sin(r),y+(1091-p[...,1])/h,z+u*np.sin(r)+d*np.cos(r)),axis=-1)
def model():
 ob=focus(72)
 init=np.array([-563.274,-142.47,12.343,178.,2.21])
 st=np.array([.072,.075,.004,5.86,.56])
 def dist(v):
  delta=(project(ob,geometry(v),center(72))-TIE[:,3:]).ravel()/2.65
  return np.r_[delta,(v-init)/st]
 r=least_squares(dist,init,loss='soft_l1',f_scale=1.466,x_scale='jac').x
 return r
def locate(m):
 s=np.array([m[0]-.277,13.782,-133.291,-87.7,5.32,1695.,.0,.0,.0])
 w=np.array([.43,.009,1.425,5.,6.0,238.,.26,3.8,264.])
 # Straight joint on the near side of the full white mosaic border.
 # The connecting kerbstones are visibly lower than the footway.
 def kerb(q):
  u=project(q,np.array([[-564.267,12.35,-140.158],[-562.149,12.24,-140.026]]),center(24))
  return u[:,1]-(1183.+u[:,0]*.0296)
 def fn(q):
  delta=project(q,geometry(m,TIE[:18]),center(24))-TIE[:18,:2]
  return np.r_[delta.ravel()/3.51,kerb(q)/4.83,(q-s)/w]
 return least_squares(fn,s,loss='soft_l1',f_scale=1.8,x_scale='jac').x
def main():
 m=model();a=locate(m)
 result=dict(eye=station(24,a),axes=m.tolist(),q=a.tolist())
 print(m,a)
 for k,q,p,v in [(72,focus(72),TIE,TIE[:,3:]),(24,a,TIE[:18],TIE[:18,:2])]:
  e=project(q,geometry(m,p),center(k))-v
  print(k,len(p),np.mean(np.sum(e*e,axis=1))**.5)
  print(e.round(1).tolist())
 print(result['eye'])
 Path('entry.json').write_text(json.dumps(result,indent=2))
if __name__=='__main__':main()
