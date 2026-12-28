"""Axial camera regression for the Milan presbytery. Run with NumPy + SciPy.

Use two independent pier locations, 88 and 107.2 m from our x origin, and
choose the lower robust objective across seven views. Read this alongside
plates.json (Zairon ccs11,12,13,14,19) and the interior 514 and 517 references
at 4.50 and 1.25 seconds (640x360). Only coordinates from those clips are used.
All dimensions in metres. Unknown cropping, cloth overhang, and decorations
occluding the stone edges make these estimates and not survey dimensions.
"""
import numpy as np
from scipy.optimize import least_squares
# frontal registration. measurements: (half width in pixels, image y)
# w,h,focal length prior, pulpit cap, bottom, cover, 140m B/T, window point, rose,
# ciborium cap, base columns, pinnacle, upper step, mensa, bishops, central step
def run(cx=107.2,verbose=False):
 init=dict(pR=2.65,pBase=4.8,pTop=5.9,pCap=8.6,el=1.12,mt=2.31,mx=104,ml=1.8,bx=118,bz=3.8,by=5.9,bB=3.9,cx=118,cR=1.65,cCap=6.91,cBase=3.4,cCrown=9.8,cXt=11.7,zp=3.98,rose=24.2)
 err=dict(pR=.28,pBase=.8,pTop=.8,pCap=1,el=.115,mt=.14,mx=4,ml=.13,bx=4,bz=.8,by=1,bB=.5,cx=5,cR=.22,cCap=.8,cBase=.5,cCrown=1,cXt=1,zp=.08,rose=.65)
 ref={
 '514':(640,360,1500,(61,1.58,.071),dict(pc=(300,54),pt=(300,141),pb=(300,176),pi=(218,155),ap=(54,51),c=(39,129),cd=(0,86),ct=(0,43),cl=(0,237),ms=(59.5,263),mb=(49,301),bi=(100,171),bb=(100,227))),
 '517':(640,360,3000,(61,1.58,.053),dict(ap=(105,85),c=(78,54),cl=(0,266),ms=(118,319),bi=(201,138),bb=(201,246))),
 '13':(960,710,1640,(54,1.55,.21),dict(pc=(293,472),pt=(294,550),pb=(294,584),pi=(210,566),pl=(281,211),ph=(274,48),ap=(50,481),al=(75,396),ah=(75,290),rose=(0,337),c=(41,545),cd=(0,499),ct=(0,448),cl=(0,644),ms=(61,674),bi=(100,584),bb=(100,633))),
 '14':(1280,957,3100,(54,1.55,.14),dict(pc=(548,465),pt=(550,632),pb=(550,695),pi=(410,655),ap=(96,455),al=(139,331),ah=(139,129),rose=(0,218),c=(79,615),cd=(0,526),ct=(0,447),cl=(0,805),ms=(116,858),mb=(93,938),bi=(190,685),bb=(190,791))),
 '12':(500,752,2650,(24,1.55,.14),dict(pi=(207,576),ap=(60,499),al=(88,339),ah=(88,211),rose=(0,251),c=(45,534),cd=(0,484),ct=(0,440),cl=(0,646),ms=(59,676),mb=(48,715),bi=(108,573),bb=(108,634))),
 '19':(960,726,3300,(44,1.55,.10),dict(ap=(103,164),c=(85,238),cd=(0,142),ct=(0,52),cl=(0,444),ms=(123,493),mb=(100,572),bi=(201,311),bb=(201,418))),
 '11':(500,711,1800,(22,1.55,.19),dict(pc=(180,536),pt=(180,594),pi=(134,598),pl=(171,368),ph=(167,248),ap=(39,513),al=(57,454),ah=(57,369),rose=(0,395),c=(28,578),cd=(0,545),cl=(0,650),ms=(38,670),mb=(32,694),bi=(69,603),bb=(69,641)))}
 additional={'514':(1520,.45),'517':(3040,.45)}
 def cost(a,report=False):
  k=len(init);m=dict(zip(init,a[:k]))
  s=[(v-init[i])/err[i] for i,v in m.items()];points={}
  for key,v in [('pc','pCap'),('pt','pTop'),('pb','pBase')]:points[key]=(cx,m[v],9.6)
  points['pi']=(cx,m['pTop']-.51,9.6-m['pR'])
  points.update(pl=(cx,17.50,9.6),ph=(cx,24,9.6),ap=(140,None,m['zp']-1.33),al=(140,17.50,m['zp']),ah=(140,24,m['zp']),rose=(150.164,m['rose'],0),c=(m['cx'],m['cCap'],m['cR']),cd=(m['cx'],m['cCrown'],0),ct=(m['cx'],m['cXt'],0),cl=(m['cx']-1.35,m['cBase'],0),ms=(m['mx']-1.35,m['mt'],m['ml']),mb=(m['mx']-1.15,m['el'],1.50),bi=(m['bx'],m['by'],m['bz']),bb=(m['bx'],m['bB'],m['bz']))
  for name,(w,h,F,guess,obs) in ref.items():
   x,y,t,f=a[k:k+4];k+=4
   if name=='514':x0,y0,f0=x,y,f
   if name=='517':s.extend([(x-x0)/2,(y-y0)/.08,(f/f0-2)/.035])
   s.extend([(y-1.54)/.15,(f/F-1)/(.55 if name in additional else .14), max(0,5-x,x-84)*.2])
   residual={}
   for key,(u,v) in obs.items():
    X,Y,Z=points[key];d=X-x;co=np.cos(t);si=np.sin(t)
    if Y is None: depth=d/(co-si*(h/2-v)/f)
    else:
     depth=d*co+(Y-y)*si
     res=h/2-f*((Y-y)*co-d*si)/depth-v
     s.append(res/(6 if key in ['ct','pc','pt','pb','pl','ph'] else 2.5))
     residual[key]=round(float(res),1)
    if Z:
     a1=Z*f/depth-u
     s.append(a1/(10 if key in ['pc','pb','pt'] else 5 if key in ['pi','pl','ph'] else 2.5))
     if abs(a1)>3:residual[key+'Z']=round(float(a1),1)
   if report:print(name,'x,y,pitch,focal,fov',[round(float(z),3) for z in [x,y,t*180/np.pi,f,np.arctan(h*.5/f)*360/np.pi]],{k:v for k,v in residual.items() if abs(v)>3})
  s.extend([(m['mt']-m['el']-1.14)/.065,(m['bx']-m['cx'])/.5,(m['pTop']-m['pBase']-1.12)/.12])
  return s
 x0=list(init.values())
 for w,h,F,guess,obs in ref.values():x0+=[*guess,F]
 sol=least_squares(cost,x0,loss='soft_l1',max_nfev=250)
 print(cx,sol.cost,'rms normalized',np.sqrt(np.mean(sol.fun**2)))
 print({k:round(float(v),3) for k,v in zip(init,sol.x)})
 if verbose:cost(sol.x,True)
run(88);run(107.2,True)
