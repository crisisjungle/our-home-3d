"""Oblique close views of both returns, independent of the six-view fit.
Only the labels above the south entrance and the dome are reused.
Distances use IPR physical coordinates, image pixels use 960px width.
"""
from register import *
size.update({72:1280,185:1438})
# Fixed arch centres and frame corners. The two photos show different faces.
def frame(i,x,h,z,u,v):
 return [*tower(i,h,z,-x),u,v]
def corner(i,y,r,u,v):
 return frame(i+.5,0,y,r,u,v)
def corners72():
 return np.array([
  frame(0,0,82.5,0,498,16),
  frame(0,0,72.5,3.04,542,74),frame(1,0,72.5,3.04,466,66),
  frame(1,0,66.232,3.43,460,117),frame(0,0,66.232,3.43,548,130),
  corner(0,67.878,4.257,506,76),
  frame(1,0,62.251,3.18,463,155),frame(0,0,62.251,3.18,541,160),
  frame(1,0,56.81,3.18,468,216),frame(0,0,56.81,3.18,549,220),
  corner(0,56.77,4.7,511,181),corner(0,51.576,6.815,516,213),
  frame(1,0,51.576,5.1,430,276),frame(0,0,51.576,5.1,599,292),
  frame(1,0,49.07,4.57,450,306),frame(1,0,43.3,4.58,447,404),
  frame(0,0,49.07,4.57,580,321),frame(0,0,43.3,4.58,588,402),
  corner(0,43.17,6.14,527,354),corner(0,41.73,6.35,530,384),
  corner(0,38.97,7.41,534,409),
  frame(1,0,41.56,5.74,421,417),frame(1,0,39.04,5.24,426,482),
  frame(0,0,41.56,5.74,625,431),frame(0,0,39.04,5.24,622,497),
  frame(1,0,36.01,4.72,439,535),frame(1,0,30.46,4.71,436,665),
  frame(0,0,36.01,4.72,605,542),frame(0,0,30.46,4.71,616,655),
  corner(0,29.10,7.39,542,655),
  frame(1,0,28.73,5.34,420,708),
  frame(1,-.249,12.217,5.785,389,1266),
  frame(1,0,25.76,4.732,434,781),frame(1,0,21.3,4.732,430,916),
  [-566.68,12.18,-140.86,236,1264],[-557.36,16.36,-140.38,510,1061],
  [-566.68,16.42,-140.86,253,1076],[-574.89,16.65,-144.25,177,1091],
 ])
def corners185():
 # marks recorded on a reduced copy, 686 × 1028
 P=np.array([
  frame(0,0,84.92,0,278,58),frame(0,0,82.50,0,279,103),frame(0,0,80.16,0,280,142),
  frame(0,0,73,3.03,222,263),frame(3,0,73,3.03,337,262),
  frame(0,0,70.58,3.34,225,295),frame(3,0,70.58,3.34,339,295),
  corner(3,68.495,4.264,285,304),
  frame(0,0,66.23,3.438,224,391),frame(3,0,66.23,3.438,346,391),
  frame(0,0,62.251,3.18,227,477),frame(3,0,62.251,3.18,339,477),
  frame(0,0,56.785,3.18,226,602),frame(3,0,56.785,3.18,342,599),
  corner(3,56.77,4.71,284,565),corner(3,51.55,6.82,286,671),
  frame(0,0,51.55,5.09,180,729),frame(3,0,51.55,5.09,392,730),
  frame(0,0,49.08,4.59,197,778),frame(3,0,49.08,4.59,379,780),
  corner(3,43.2,6.22,291,890),
  [*dome(0,63.86,10.0),636,356],
  [*dome(0,60.23,10.16),643,451],
  [*dome(0,56.04,10.1),655,569],
 ])
 P[:,3:]*=960/686
 return P
def focus(k,keep=True):
 s=np.array([-546.,13.34,-127.4,-132.,34.,1136.,-2.,0.,0.] if k==72 else [-506.,12.6,-200.,135.,30.,3120.,.3,0.,0.])
 w=np.array([7.,.45,7.,9.,9.,526.,3.,15.,18.] if k==72 else [14.,.95,14.,25.,22.,422.,3.,86.,83.])
 pts=corners72() if k==72 else corners185()
 def cost(q):
  v=project(q,pts[:,:3],center(k))-pts[:,3:]
  return np.r_[(q-s)/w,v.ravel()/3.5]
 a=least_squares(cost,s,loss='soft_l1',f_scale=1.41,x_scale='jac').x
 p=project(a,pts[:,:3],center(k))
 v=p-pts[:,3:]
 if not keep:print(np.round(a,4),np.mean(np.sum(v*v,axis=1))**.5,'\n',np.column_stack([pts[:,3:],v]).round(1))
 return a
if __name__=='__main__':
 for k in (72,185):focus(k,False)
