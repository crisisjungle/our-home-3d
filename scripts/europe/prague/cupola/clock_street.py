"""Field props visible in crown24 and crown72, Malá Strana.
Run in the cupola cache with the raw views of the two dated surveys.
Solve on the current model ground, not on a horizontal plane.
"""
from pathlib import Path
import subprocess,json,numpy as np
from scipy.optimize import least_squares
from scipy.interpolate import RegularGridInterpolator
from hands import cam

HERE=Path(__file__).resolve().parent
def grade():
 data=subprocess.check_output(['node',str(HERE/'clock_street.cjs'),'--grade'])
 table=np.frombuffer(data,dtype='<f8').reshape(401,129)
 return RegularGridInterpolator((np.arange(401)/8-584,np.arange(129)/8-146),table)
floor=grade()
def tw(x,z):
 return floor(np.stack(np.broadcast_arrays(x,z),-1))

marks={
24:np.array([[365,1103],[384,1087],[471,1105],[489,1090],[422,925],[440,919],[464,1070],[478,1058]],float),
72:np.array([[658,2533],[0,0],[701,2532],[734,2530],[682,2408],[716,2406],[699,2507],[731,2503]],float)*.5}
def board(k,p):
 x,z,theta,L,W,H,base=p
 i=np.array([-1,-1,1,1,0,0,1,1])*L*.5
 j=np.array([1,-1,1,-1,1,-1,1,-1])*W*.5
 h=np.array([0.,0,0,0,H,H,base,base])
 i*=1.-h/H
 u,v=np.cos(theta),np.sin(theta)
 xx=x+u*i-v*j
 zz=z+v*i+u*j
 ground=tw(xx,zz)
 return np.stack([xx,h+ground,zz],axis=-1)
def fit(k):
 target=marks[k].copy()
 if k==72:
  # Keep the station's absolute mismatch at door-foot level. A shift
  # of 6.7 pixels puts the left jamb at its actual projected sill.
  target[:,1]-=6.7
 initial=([-563.36,-142.46,.199,.592,.462,1.,.2] if k==24 else [-563.896,-142.104,-.11,.73,.63,1.344,.269])
 def res(p):
  pos=board(k,p)
  errors=(cam(k,pos)-target)[target[:,0]>1].ravel()
  base=np.array(initial)
  return np.r_[errors,(p[:2]-base[:2])/[.087,.082],(p[2:]-base[2:])/[.44,.132,.142,.13,.074]]
 s=least_squares(res,initial)
 b=board(k,s.x)
 uv=cam(k,b)
 use=target[:,0]>1
 print('V%d stand'%k,int(sum(use)),'points; relative / absolute radial RMS at 960',
       rms(uv[use]-target[use]),rms(uv[use]-marks[k][use]))
 return s.x
# Crown72. Plates at 1920 px width. u points forward and v towards
# right. Fit broadside, axle and glazing controls in the actual street.
def car(k,x,z,a,U,V,Y):
 c,s=np.cos(a),np.sin(a)
 xx=x+c*U-s*V
 zz=z+s*U+c*V
 p=np.stack([xx,tw(xx,zz)+Y,zz],-1)
 return cam(k,p)*2
def coach(p):
 x,z,a,l,w,h,R,A,B=p
 # Outside wheel centres, both main lamps, windscreen, radiator,
 # rear hood and roll over hoop. Separate wheelbase and front station.
 return np.array([
  [-A,.487*w,R],[B,.487*w,R],[B,-.487*w,R],
  [.427*l,.198*w,.49*h],[.427*l,-.233*w,.49*h],
  [.182*l,.389*w,h],[.17*l,-.351*w,h],[.18*l,.401*w,.738*h],[.18*l,-.401*w,.738*h],
  [.405*l,0,.688*h],[.472*l,0,.208*h],
  [-.503*l,.455*w,.719*h],[-.353*l,.368*w,.966*h],
  [-.016*l,.294*w,1.042*h],[-.062*l,.373*w,.736*h],
  [-.253*l,.417*w,.713*h],
 ])
red=np.array([[155,2492],[285,2502],[403,2515],
 [345,2458],[389,2463],
 [287,2385],[366,2388],[278,2417],[357,2423],
 [361,2434],[371,2502],
 [157,2404],[198,2382],
 [263,2372],[242,2414],[205,2419]],float)
def fitCoach(k,p0,ref,std,weights=None,layout=coach):
 if weights is None:weights=np.ones(len(ref))
 def loss(p,display=False):
  uv=car(k,*p[:3],*layout(p).T)
  error=(uv-ref)
  if display:return error
  edge=0 if layout==coach else max(0.,-138.224-p[1]+abs(p[2]-.076)*1.84+.484*(p[4]-1.73))/.032
  return np.r_[edge,(error*weights[:,None]).flatten()/4.5,(p-p0)/std]
 p=least_squares(loss,p0,loss='soft_l1',f_scale=1.7).x
 error=loss(p,True)*.5
 print('V%d'%k,layout.__name__,'points, fit / withheld RMS, radial px at 960',
   int(sum(weights)),len(ref)-int(sum(weights)),rms(error[weights>0]),rms(error[weights==0]))
 return p
seed=[-567.638,-138.499,.049,4.432,1.581,1.552,.341,1.613,1.561]
sd=[1.272,.48,.061,.149,.068,.047,.021,.106,.101]
ivory=np.array([
 [1371,2432],[1442,2434],[1375,2492],[1445,2491],
 [1537,2506],[1513,2523],[1594,2548],
 [1009,2474],[1062,2458],[1090,2524],
 [1117,2503],[1286,2512],
 [1065,2487],[1361,2511],
 [1253,2418],[1227,2481],
 [1094,2435],[1152,2431]
 ],float)
def phaeton(p):
 x,z,a,l,w,h,R,A,B=p
 return np.array([
  [.204*l,.382*w,h],[.204*l,-.392*w,h],[.21*l,.382*w,h*.747],[.21*l,-.392*w,h*.747],
  [.417*l,0,.725*h],[.411*l,.158*w,.688*h],[.435*l,-.254*w,.486*h],
  [-.497*l,.462*w,.709*h],[-.457*l,.11*w,.778*h],[-A,.503*w,R*2.256],
  [-.268*l,.446*w,.644*h],[.067*l,.446*w,.644*h],
  [-.385*l,.441*w,.689*h],[.196*l,.441*w,.689*h],
  [-.024*l,.322*w,h*1.039],[-.067*l,.398*w,h*.746],
  [-.365*l,.265*w,.932*h],[-.353*l,-.212*w,.932*h]])
paleSeed=[-552.948,-138.034,.099,5.58,1.721,1.712,.357,1.927,1.761]
paleSd=[.765,.46,.127,.237,.096,.084,.034,.183,.141]
def run():
 poses=[]
 for seed0,target,std,design,held in [(seed,red,sd,coach,[10,14,4,12]),(paleSeed,ivory,paleSd,phaeton,[3,6,11,14])]:
  wt=np.ones(len(target))
  wt[held]=0.
  p=fitCoach(72,seed0,target,std,wt,design)
  poses.append(p)

 return poses

def rms(e):return round(float(np.mean(np.sum(e*e,axis=1))**.5),3)
def april():
 # The awning and pedestrians hide the far wheel and the radiator.
 # The tread, folded top and steering screen constrain the profile.
 # Only use the known street tangent for Z and bearing. Use the wheel
 # radius and widths of the longer tourer as priors, not a make or ID.
 marks=np.array([[1325,2013],[1352,2032],[1434,2013],[1436,1991]])
 p=[-547.02,-137.547,.104,5.127,1.71,1.689,.363,1.688,1.778]
 def controls(x):
  X,Z,A,L,W,H,R,b,c=p
  physical=np.array([[-.485*L,.42*W,.742*H],[-b,.49*W,R],[.174*L,.389*W,.695*H],[.174*L,.389*W,H]])
  return car(157,x[0],Z,A,*physical.T)
 p[0]=least_squares(lambda x:(controls(x)[:2]-marks[:2]).flatten(),[p[0]]).x[0]
 e=(controls(p)-marks)*.5
 print('V157 red side calibrated rear and predicted windscreen rms at 960',rms(e[:2]),rms(e[2:]))
 return p
if __name__=='__main__':
 import sys
 poses=run()
 data={'stands':[], 'vehicles':[]}
 for k in marks:
  spec=fit(k)
  if k==72:spec[1]+=.024 # clearance to the right leg at the stone return
  data['stands'].append(['crown%d'%k]+np.round(spec,5).tolist())
 for key,p in zip(['crown72','crown72','crown157'],[*poses,april()]):
  data['vehicles'].append([key]+np.round(p,5).tolist())
 target=HERE.parents[3]/'web/europe/prague/cupola/tower_street.json'
 if '--write' in sys.argv:target.write_text(json.dumps(data,indent=1)+'\n')
 else:assert data==json.loads(target.read_text())
 if '--glass' in sys.argv:
  from parking import glass
  glass(target.parent,512,source=Path('quad/clock'),count=len(data['vehicles']),name='tour-glass.webp')
