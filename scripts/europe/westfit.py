"""Locate the five-door gallery against the measured openings.

Fits to the two accessible Commons axial views mn53, mn77L, a partial
frontal view sg23L and the 523 reference at 1.08 seconds. Image units are
pixels from centre to edge and from top down. No frame images are shipped.
The priors constrain missing depth. This fits projections, not a survey.
"""
import numpy as np
from scipy.optimize import least_squares
data={
 # y_mid, initial x, eye height, pitch, focal px, observations
 '523':(180,(37,1.63,.75,541), dict(T=(0,124),R=(17.5,137),U=(18,189),P=(0,199),M=(0,249),W=(22.9,269),B=(73.5,311),L=(73.5,330),S=(94,336),E=(92,346),
       A=(151,181),D=(175,246),a=(207,25),d=(230,99),J=(0,90))),
 'mn77':(190,(49,1.49,.34,355),dict(T=(0,33),R=(13,43),U=(13.6,92),P=(0,101),M=(0,133),W=(13.1,146),B=(42.5,174),L=(43,184),S=(52.6,189.5),E=(52,194.5),
       A=(87,118),D=(91,158),a=(113,54),d=(115,114),J=(0,37),C=(31.3,239),F=(32,328))),
 'mn53':(333.5,(56,1.57,.33,463),dict(T=(0,172),R=(13.2,187),U=(14,241),P=(0,256),M=(0,287.5),W=(14.9,301),B=(46,335),L=(46,346.5),S=(58.2,352.6),E=(58,358),
       A=(101,268),D=(105,316),a=(129,208),d=(135,268),J=(0,178),j=(0,106),C=(36.8,412),F=(37.8,518))),
 'sg23':(333,(50,1.63,.57,1750),dict(T=(0,20.5),R=(46,63),U=(48,232),P=(0,272),M=(0,391),W=(53,434),B=(169,560),L=(169,604),S=(204,619),E=(200,640)))
}
seed=dict(rod=32.38,xB=3.71,zB=5.236,yB=21.12,hB=1.31,dx=.52,yP=31.106,yM=26.64,yT=41.97,yU=32.812,xD=2.33,yD=11.94,sz=3.49)
sigma=[.61,.46,.45,.74,.15,.24,.45,.26,.3,.24,.4,.62,.18]
def report(a,show=False):
 m=dict(zip(seed,a))
 s=[(val-start)/err for val,start,err in zip(a,seed.values(),sigma)]
 obs={
 'T':(1.67,m['yT'],0),'R':(1.67,40.61,1.658),'U':(1.67,m['yU'],1.658),'P':(2.91,m['yP'],0),
 'M':(1.67,m['yM'],0),'W':(1.67,m['yM']-1.715,1.715),
 'B':(m['xB'],m['yB'],m['zB']),'L':(m['xB'],m['yB']-m['hB'],m['zB']),
 'S':(m['xB']+m['dx'],m['yB']-m['hB']-.49,6.025),'E':(m['xB']+m['dx'],m['yB']-m['hB']-1.15,6.025),
 'A':(11.2,23.73,9.6),'D':(11.2,17.94,9.6),'a':(20.8,23.73,9.6),'d':(20.8,17.94,9.6),
 'J':(11.2,m['rod'],0),'j':(20.8,m['rod'],0),
 'C':(m['xD'],m['yD'],m['sz']),'F':(m['xD'],0,m['sz'])}
 for i,(name,(ym,guess,marks)) in enumerate(data.items()):
  index=len(seed)+4*i
  X,Y,t,f=a[index:index+4]
  s.extend([(Y-guess[1])/.18,(f/guess[3]-1)/.36,(X-guess[0])/14])
  errors={}
  for k,(u,v) in marks.items():
   x,y,z=obs[k]; co=np.cos(t);si=np.sin(t)
   depth=(X-x)*co+(y-Y)*si
   dy=ym-f*((y-Y)*co-(X-x)*si)/depth-v
   du=z*f/depth-u
   w=4 if k in ['A','D','a','d','F'] else 3 if k in ['S','E','P','W','R'] else 1.8
   if name=='sg23':w*=2.5
   s.extend([dy/w,du/w])
   if abs(dy)>w or abs(du)>w:errors[k]=[round(float(e),1) for e in (du,dy)]
  if show:print(name,np.round([X,Y,t,f,2*np.arctan(ym/f)*180/np.pi,Y+(X-1.668)*np.tan(t)],3),errors)
 return s
sol=least_squares(report,list(seed.values())+sum((list(v[1]) for v in data.values()),[]),loss='soft_l1',max_nfev=350)
print({k:round(float(v),3) for k,v in zip(seed,sol.x)})
report(sol.x,True)
