"""Estimate current pavement relative to the 1896 plinth.

The original plate (1,218 by 735) has its own four-metre bar. Its
section height is normalised to the Gazette's 8 m. The current porphyry
outer course dates to 1929. Do not assume its base to be the 1896 datum.
Public references and licences are recorded in galleria/CREDITS.txt.
"""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from rosa import rotation
# elevation intersections digitised from 1218 x 735 public-domain plate.
# x,z half widths in pixels (4 m bar = 186 px), normalise y by 8m.
tiers={0:(252,272,344),1:(214,233,328),2:(191,211,312),3:(171,189,296),4:(148,168,273),5:(144,97,221),6:(112,69,197),7:(96,54,91),8:(130,81,40),9:(103,55,24)}
def point(n,s,t,du=0,dv=0):
 a,b,y=tiers[n]
 x,z=(a+du)/46.5,(b+dv)/46.5
 return [x*s,(390-y)*8/366,z*t]
def front(k,l):
 return [[point(k,+1,+1),*l[:2]],[point(k,+1,-1),*l[2:]]]
def side(k,l,s=1):
 return [[point(k,-s,s),*l[:2]],[point(k,s,s),*l[2:]]]
def p3(k,a,b,l,dx=0,dz=0):
 return [[point(k,a,b,dx,dz),*l]]
# Image size, focal length prior in pixels, starting azimuth, tilt and
# distance, measured points on the original stone and newer outer belt.
# Belt levels 1/0/-1 = upper lip / near-foot joint / pavement. The last
# corner in each close photo is partly obscured by crowd barriers.
data={
 5:((960,720),1037,2.52,.263,24,
  p3(8,1,-1,[414,277])+p3(8,1,1,[345,309])+p3(8,-1,-1,[602,316])+
  p3(7,1,-1,[415,330])+p3(7,1,1,[374,343])+p3(7,-1,-1,[571,356])+
  p3(6,1,-1,[407,422])+p3(6,1,1,[347,435])+p3(6,-1,-1,[589,436])+
  p3(5,1,-1,[391,445])+p3(5,1,1,[312,458])+p3(5,-1,-1,[620,461])+
  p3(4,1,-1,[386,500],0,-73)+p3(4,-1,-1,[620,507],0,-73)+
  p3(0,1,-1,[323,566],0,-68)+p3(0,1,-1,[428,571],-62,0)+p3(0,1,1,[182,565],0,-68)+p3(0,-1,-1,[769,585],-61,0),
  [(+1,-1,1,295,599),(+1,+1,1,78,580),(+1,-1,0,290,678),(+1,-1,-1,283,699)]),
 13:((500,667),717,-.78,.259,18,
  p3(8,-1,1,[191,202])+p3(8,-1,-1,[99,244])+p3(8,1,1,[321,257])+
  p3(7,-1,1,[192,259])+p3(7,1,1,[297,289])+p3(7,-1,-1,[133,277])+
  p3(6,-1,1,[192,338])+p3(6,1,1,[311,366])+p3(6,-1,-1,[116,362])+
  p3(5,-1,1,[194,357])+p3(5,1,1,[344,378])+p3(5,-1,-1,[82,388])+
  p3(4,-1,1,[196,414],0,-73)+p3(0,-1,1,[203,479],0,-68)+p3(0,-1,1,[322,471],-62,0),
  [(-1,1,1,299,497),(-1,1,0,302,604),(-1,1,-1,308,651)]),
 53:((960,514),1368,.013,.194,49,
  side(8,[422,261,579,260])+side(7,[438,292,558,291])+side(6,[423,356,573,356])+side(5,[409,370,591,369])+
  side(4,[410,404,592,403])+side(3,[392,418,610,416])+side(2,[372,426,626,425])+side(1,[362,437,642,435])+side(0,[334,447,670,446]),
  [(-1,1,1,261,464),(1,1,1,740,461)]),
 55:((960,1032),2795,1.569,.086,53,
  front(8,[396,405,578,405])+front(7,[426,467,548,467])+front(6,[410,586,565,587])+front(5,[371,617,603,617])+
  front(4,[290,683,687,683])+front(0,[155,764,810,764])+
  [[[3.204,2.89, .814],442,662],[[3.204,2.89,-.814],534,662],[[3.204,3.426,.814],442,631],[[3.204,3.426,-.814],534,631]],
  []),
 69:((500,750),1880,-3.004,.16,38,
  side(8,[73,329,396,327],-1)+side(7,[114,400,365,400],-1)+side(6,[86,536,382,536],-1)+side(5,[38,562,416,562],-1)+side(4,[32,632,423,631],-1),
  [])
}
def run(i,details=False,d=1.19,pt=1.717,w=7.36,h=7.8,toe=.271,params=None,poses=None):
 (width,height),lens,angle,tilt,distance,knots,outer=data[i]
 pts=np.asarray([row[0] for row in knots])
 measured=np.asarray([row[1:] for row in knots])
 def err(a,show=False):
  yaw,pitch,roll,move,dist,eye,f=a
  R=rotation(yaw,pitch,roll)
  p=np.array([-move,0,dist])@R
  cam=np.r_[-p[0],eye,-p[2]]
  def project(points):
   q=(points-cam)@R.T
   return np.array([width/2,height/2])+q[:,:2]/q[:,2:]*[f,-f]
  uv=project(pts+[0,d,0])
  e=uv-measured
  ext=np.zeros((0,2))
  if outer:
   out=np.array([[a*w,(pt if e==1 else toe if e==0 else 0),z*h] for a,z,e,_,_ in outer])
   ext=project(out)-np.array([row[3:] for row in outer])
  if show:
   print(i,'RMS',round(np.mean(np.sum(e**2,axis=1))**.5,2),'cam',cam.round(2),'f',round(f),'params',a[:5].round(4))
   if len(ext):print('  outer corner RMS',np.mean(np.sum(ext**2,axis=1))**.5)
   if poses is not None:
    centre=cam+[-107.5,0,0]
    angle=np.rad2deg(2*np.arctan(.5*height/f))
    poses.append(['rosa'+str(i),centre.round(6).tolist(),(centre+dist*R[2]).round(6).tolist(),
                  round(float(angle),6),0,R[1].round(8).tolist()])
  return np.r_[(e/3.).ravel(),(np.asarray(ext) / np.array([5.,4.])).ravel(),(eye-1.63)/.135,(f-lens)/(.14*lens),roll/.037]
 if params is not None:return err(params,details)
 fit=least_squares(err,[angle,tilt,0,0,distance,1.64,lens],bounds=([angle-.69,-.2,-.12,-9,6.,1.2,lens*.59],[angle+.69,.82,.12,9.,150,2.21,lens*1.6]),loss='soft_l1')
 return fit.x

def joint(vals,show=False,poses=None):
 d,pt,w,h,toe=vals[:5]
 result=[]
 for i,a in zip(data,vals[5:].reshape((-1,7))):
  result.extend(run(i,show,d,pt,w,h,toe,a,poses))
 return np.asarray(result)

def solve(poses=None):
 x=np.r_[1.19,1.717,7.36,7.8,.271,np.concatenate([run(i) for i in data])]
 free=least_squares(joint,x,loss='soft_l1')
 print('plaza to historic zero, outer lip, half X/Z, plinth toe:',free.x[:5].round(4))
 print('free robust loss',round(free.cost,2))
 # The current mesh keeps two decimal places. Recalibrate the cameras at
 # those actual heights and compare with the counterfactual zero offset.
 physical=np.r_[.90,1.48,7.295,7.664,.40]
 fit=least_squares(lambda v:joint(np.r_[physical,v]),free.x[5:],loss='soft_l1')
 joint(np.r_[physical,fit.x],True,poses)
 low=least_squares(lambda v:joint(np.r_[0,v]),free.x[1:],loss='soft_l1')
 print('zero offset loss',round(low.cost,2), 'toe',round(low.x[3],3),
       'camera heights',low.x[4:].reshape((-1,7))[:,5].round(2))
 return free.x[:5]

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--views',type=Path)
 args=parser.parse_args()
 poses=[]
 solve(poses)
 if args.views:args.views.write_text(json.dumps(poses,indent=1)+'\n')
