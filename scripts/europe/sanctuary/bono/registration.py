"""Compare the Milan San Giovanni Bono chapel against seven registered views.

All clicks have the image widths in sizes, not the full 1920-pixel files.
Axes (97.6 - X, Y, Z) are right, up, south. Reprojection errors describe
the photographed views, not ground-survey accuracy. The old controls were
the parameters of chapels.js. The updated controls are sampled on real
triangles by check.cjs. Points on paired features are mirrored about the
centre, so this test does not estimate asymmetry in the sculptures.

Keep tr80 at the published 60.15 degree field of view. Fit homologous
points in tr0, tr54 and tr84 with depth priors from the wall and altar.
Use only the anchor subset to locate tr45, 47 and 53; test other markers
in those three poses. They also inform the glazing or rail appearance,
so these are withheld clicks, not wholly independent photographic surveys.
"""
from argparse import ArgumentParser
from pathlib import Path
import subprocess
import json
import numpy as np
from scipy.optimize import least_squares
h80=963.
f80=h80*.5/np.tan(np.deg2rad(60.15/2))
lock80=np.array([0.,1.638,22.68,0.,np.arctan2(10.98-1.638,39.14-22.68),0.,f80,360.,h80*.5])
def axes(cam):
  _,_,_,yaw,pitch,roll,f,cx,cy=cam
  a,b,c=np.cos(cam[3:6]);d,e,g=np.sin(cam[3:6])
  r=np.array([a,0,-d]);down=np.array([d*e,-b,a*e]);fwd=np.array([d*b,e,a*b])
  return np.array([c*r-g*down,g*r+c*down,fwd])
def project(cam,xyz):
  q=(np.asarray(xyz)-cam[:3])@axes(cam).T
  return cam[6]*q[...,:2]/q[...,2:]+cam[7:9]
def at(cam,xy,d):
  v=np.r_[(xy-cam[7:])/cam[6],1.]@axes(cam)
  return cam[:3]+v*(d-cam[2])/v[2]

# Original section coordinates before the south shrine was separated.
old={
 "arch":[0,27.31,37.624],"boss":[0,26.471,39.695],"centralHead":[0,21.62,43.592],
 "centralFoot":[1.455,12.84,43.592],"centralFrame":[.485,12.84,43.5],"centralLane":[.975,20.082,43.54],
 "wallCap":[2.28,19.9,43.43],"sideInner":[2.552,5.46,43.052],"sideOuter":[3.987,5.46,40.494],
 "sidePeak":[3.267,21.62,41.762],"wallCapFront":[4.335,20.22,37.624],
 "top":[0,12.784,41.884],"pilgrim":[2.301,12.23,41.91],"outer":[2.68,11.88,42.131],
 "outerFeet":[2.613,10.238,42.144],"pilgrimFeet":[2.011,10.28,41.87],
 "summit":[0,11.206,41.446],"archEnd":[2.982,9.755,41.603],
 "plaque":[0,8.924,41.391],"wing":[3.15,9.327,41.69],
 "frame":[0,7.75,41.639],"cap":[1.961,7.661,41.337],"capBack":[2.57,7.512,41.819],
 "base":[1.961,3.30,41.337],"baseBack":[2.57,3.3,41.819],
 "mitre":[0,6.721,41.68],"crook":[.66,7.243,41.447],"pedestal":[0,3.314,41.685],
 "angel":[1.201,4.944,41.43],"angelFeet":[1.201,3.314,41.43],
 "headL":[-3.652,5.344,38.965],"headR":[3.652,5.344,38.965],"socles":[3.652,2.226,39.094],
 "ledge":[0,2.426,41.413],"apron":[0,2.334,40.522]
}
obs={80:{
 "arch":[360,0],"boss":[359,61],"centralHead":[360,254],
 "centralFoot":[323,471,401,471],"centralFrame":[348,471,375,471],"centralLane":[336,303,386,303],
 "wallCap":[259,313,462,314],"sideInner":[186,737,541,733],"sideOuter":[112,715,608,706],
 "sidePeak":[208,207,510,204],"wallCapFront":[162,147,556,147],
 "top":[359,476],"pilgrim":[290,485,426,483],"outer":[260,508,461,506],
 "outerFeet":[263,565,461,562],"pilgrimFeet":[284,559,436,557],
 "summit":[360,555],"archEnd":[253,600,468,599],
 "plaque":[360,617],"wing":[232,615,490,612],
 "frame":[360,670],"cap":[284,674,442,674],"capBack":[250,686,474,685],
 "base":[273,855,450,855],"baseBack":[244,855,481,855],
 "mitre":[353,691],"crook":[385,687],"pedestal":[360,855],
 "angel":[309,778,411,779],"angelFeet":[306,857,418,857],
 "headL":[204,760],"headR":[523,762],"socles":[186,898,543,896],
 "ledge":[360,924],"apron":[360,940]
}}
obs[54]={
 "centralHead":[285,68],"centralFoot":[240,279,334,279],"centralFrame":[266,279,307,279],"centralLane":[257,113,316,113],
 "wallCap":[167,113,402,113],"top":[287,260],"pilgrim":[194,274,380,274],"outer":[157,301,415,304],
 "outerFeet":[159,373,415,373],"pilgrimFeet":[185,355,385,352],"summit":[285,343],"archEnd":[142,402,430,400],
 "plaque":[286,429],"wing":[111,423,463,420],"frame":[285,493],"cap":[178,499,399,497],
 "capBack":[140,516,434,514],"base":[165,735,411,730],"baseBack":[127,742,449,739],
 "mitre":[276,530],"crook":[320,514],"pedestal":[287,738],"angel":[216,631,359,630],"angelFeet":[213,736,365,733],
 "headL":[56,602],"headR":[524,603],"socles":[34,814,553,810],"ledge":[285,844],"apron":[286,868]
}
obs[0]={
 "boss":[302,28],"centralHead":[300,220],"centralFoot":[252,412,350,412],"centralFrame":[283,406,314,406],
 "centralLane":[271,269,328,267],"wallCap":[179,265,421,266],"top":[299,380],"pilgrim":[196,397,401,397],
 "outer":[159,425,444,425],"outerFeet":[153,481,448,481],"pilgrimFeet":[195,466,405,466],
 "summit":[302,456],"archEnd":[134,511,466,511],"plaque":[302,548],"wing":[102,546,501,544],
 "frame":[300,620],"cap":[168,622,436,622],"capBack":[124,646,479,646],
 "mitre":[288,665],"crook":[341,644],"angel":[203,786,397,788]
}
obs[84]={
 "centralFoot":[227,125,335,125],"centralFrame":[255,126,303,126],
 "top":[279,118],"pilgrim":[179,132,381,130],"outer":[142,163,426,161],
 "outerFeet":[140,241,425,241],"pilgrimFeet":[175,227,390,225],"summit":[281,220],"archEnd":[131,286,436,282],
 "plaque":[284,310],"wing":[96,305,471,300],"frame":[284,384],"cap":[170,390,401,385],"capBack":[134,407,437,402],
 "base":[166,628,417,622],"baseBack":[128,634,455,624],"mitre":[280,417],"crook":[320,405],"pedestal":[291,630],
 "angel":[216,522,364,523],"angelFeet":[212,629,374,627],"headL":[56,503],"headR":[525,501],
 "socles":[40,707,542,698],"ledge":[290,729],"apron":[292,745]
}
obs[45]={
 "centralFoot":[251,125,345,125],"centralFrame":[276,126,317,126],
 "sideInner":[100,421,486,412],"sideOuter":[29,401,560,396],
 "top":[290,132],"pilgrim":[206,144,371,142],"outer":[177,167,406,165],
 "outerFeet":[180,238,406,235],"pilgrimFeet":[204,227,375,226],"summit":[290,226],"archEnd":[165,281,405,277],
 "plaque":[289,297],"wing":[138,292,435,289],"frame":[286,357],"cap":[198,361,376,361],"capBack":[168,375,405,373],
 "base":[194,545,388,546],"baseBack":[162,547,411,550],"mitre":[280,385],"crook":[313,373],"pedestal":[288,546],
 "angel":[233,473,344,474],"angelFeet":[224,547,341,549],"headL":[118,451],"headR":[459,452],
 "socles":[101,593,465,591],"ledge":[286,621],"apron":[267,631]
}
obs[47]={
 "centralFoot":[268,182,332,182],"centralFrame":[290,178,308,178],"centralLane":[276,35,316,35],"wallCap":[208,45,382,45],
 "sideInner":[158,406,448,410],"sideOuter":[97,385,504,387],
 "top":[303,181],"pilgrim":[245,187,364,186],"outer":[224,204,385,203],
 "outerFeet":[223,247,385,246],"pilgrimFeet":[242,238,366,238],"summit":[305,240],"archEnd":[220,281,395,281],
 "plaque":[307,296],"wing":[202,291,413,290],"frame":[307,343],"cap":[245,341,371,341],"capBack":[224,350,391,349],
 "base":[239,471,376,471],"baseBack":[218,476,398,475],"mitre":[302,354],"crook":[326,350],"pedestal":[308,473],
 "angel":[267,423,349,423],"angelFeet":[263,479,352,476],"headL":[191,408],"headR":[439,406],
 "socles":[179,514,449,515],"ledge":[309,529],"apron":[311,541]
}
sizes={80:(720,963),54:(600,900),0:(600,911),84:(600,800),45:(600,800),47:(570,760)}
def samples(k,keys=None):
  keys=obs[k].keys() if keys is None else (n for n in keys if n in obs[k])
  tags=[];sign=[];xy=[]
  for name in keys:
    p=obs[k][name]
    if len(p)>2:
      tags.append(name);sign.append([-1,1,1]);xy.append(p[:2])
    tags.append(name);sign.append([1,1,1]);xy.append(p[-2:])
  return tags,np.array(sign),np.array(xy)
def table(k,points,keys=None):
  tags,s,xy=samples(k,keys)
  return np.array([points[n]for n in tags])*s,xy,tags
def intensity(err):
  return np.sqrt(np.mean(np.sum(err**2,axis=1)))
def calibrate(k,pts,keys=None,regular=True,guess=None):
  if k==80:return lock80
  w,h=sizes[k]
  if guess is None:guess=np.array([0.,1.59,27.,0.,{53:.482,54:.454,0:.545,84:.322,45:.319,47:.269}[k],0.,760.,w/2,h/2])
  sd=[2.9,.23,4.5,.13,.24,.03,350,11,11]
  xyz,xy,_=table(k,pts,keys)
  def cost(cam):
    return np.r_[(project(cam,xyz)-xy).ravel(),(cam-guess)/sd*(2.84 if regular else .1)]
  return least_squares(cost,guess,loss='soft_l1',f_scale=3.5).x
def report(k,pts,cam=None,keys=None,verbose=0):
  if cam is None:cam=calibrate(k,pts)
  xyz,xy,tags=table(k,pts,keys)
  delta=project(cam,xyz)-xy
  d=np.sum(delta**2,axis=1)**.5
  if verbose:
    print(k,len(tags),np.round(cam,3),'RMS',round(intensity(delta),3),'median',round(float(np.median(d)),2),flush=True)
    if verbose>=2:
      print(' '.join(f'{tags[i]}:'+str(tuple(map(float,delta[i].round(1)))) for i in np.argsort(d)[::-1][:5]))
  return intensity(delta)
def infer80(pts):
  items={}
  for n,xy in obs[80].items():
    q=at(lock80,np.array(xy[-2:]),pts[n][2])
    if len(xy)==4:
      q=(q+at(lock80,np.array(xy[:2]),pts[n][2])*[-1,1,1])*.5
    if not pts[n][0] and n!='mitre':q[0]=0.
    items[n]=q
  return items
priors={
  **old,'centralFoot':[1.29,13.75,44.145],'centralFrame':[.431,13.75,44.143],
  'centralHead':[0,21.62,44.173],'centralLane':[.86,19.99,44.127],'wallCap':[3.19,19.7,43.98],
  'sideInner':[3.96,5.8,43.514],'sideOuter':[5.376,5.8,40.891],'sidePeak':[4.86,21.62,42.162],
  'wallCapFront':[5.295,20.22,37.585],
  'headL':[-3.45,5.22,40.334],'headR':[3.45,5.21,40.334],'socles':[3.411,2.437,40.416],
  'pilgrim':[1.853,12.156,41.956],'outer':[2.537,11.919,42.23],
  'angel':[1.145,4.85,41.26],'angelFeet':[1.157,3.394,41.284],
  'apron':[0,1.829,40.438]
}
start=infer80(priors)

sizes[53]=(600,800)
obs[53]={
 "boss":[311,26],"centralHead":[311,193],"centralFoot":[277,365,345,365],"centralFrame":[299,364,325,364],
 "centralLane":[289,235,331,235],"wallCap":[227,236,395,236],
 "sideInner":[144,591,484,586],"sideOuter":[75,566,562,562],"sidePeak":[184,148,443,151],
 "wallCapFront":[136,90,498,90],
 "top":[312,347],"pilgrim":[249,371,376,371],"outer":[222,385,405,384],
 "outerFeet":[221,441,404,440],"pilgrimFeet":[246,427,382,428],"summit":[312,426],"archEnd":[217,464,411,464],
 "plaque":[313,481],"wing":[194,478,432,478],"frame":[313,529],"cap":[240,533,391,534],"capBack":[208,542,418,542],
 "base":[225,707,406,710],"baseBack":[195,713,436,715],"mitre":[307,552],"crook":[339,542],"pedestal":[313,709],
 "angel":[264,633,368,634],"angelFeet":[257,710,371,712],"headL":[160,610],"headR":[475,612],
 "socles":[141,765,496,765],"ledge":[310,785]
}

def register():
  tags=list(start)
  # coordinate vector, origin, priors and prior widths
  P=np.array([start[n] for n in tags])
  def p(n):return tags.index(n)
  # common heights for column bases, central sill etc, equal spans
  offsets=[('centralFrame',1,'centralFoot',1),('centralFrame',2,'centralFoot',2),
    ('base',0,'cap',0),('baseBack',0,'capBack',0),('base',1,'baseBack',1),('angelFeet',1,'base',1),
    ('base',1,'pedestal',1),('cap',2,'base',2),('capBack',2,'baseBack',2)]
  orient=(P!=0.)
  for i,n in enumerate(tags):
    if n in ('arch','boss','centralHead','top','summit','plaque','frame','pedestal','ledge','apron'):orient[i,0]=False
  for n,j,_,_ in offsets:orient[p(n),j]=False
  mean=np.array([priors[n]for n in tags])
  sd=np.repeat(np.array([[.29,.55,.331]]),len(P),0)
  for i,n in enumerate(tags):
    if n.startswith(('central','side','wall','arch','boss')):sd[i]=[.17,.506,.139]
    if n in ('headL','headR','socles'):sd[i,2]=.478
    if n in ('top','outer','pilgrim','outerFeet','pilgrimFeet'):sd[i,2]=.295
  mean[p('mitre')]=[-.166,6.699,41.767]
  mean[p('pedestal')]=[0,3.422,41.43]
  mean[p('plaque')]=[0,8.565,41.023]
  mean[p('summit')]=[0,10.189,41.282]
  mean[p('wing')]=[3.132,8.792,41.538]
  mean[p('frame')]=[0,7.352,41.507]
  mean[p('cap'),1]=7.176
  mean[p('capBack'),1]=7.075
  mean[p('archEnd')]=[2.566,9.107,41.455]
  mean[p('ledge')]=[0,2.072,41.201]
  cams=np.stack([calibrate(k,start) for k in (54,0,84)])
  starts=np.r_[cams.ravel(),P[orient]]
  cmean=np.array([[0.,1.63,d,0.,xyz[4],0.,xyz[6],300.,sizes[k][1]/2]for d,k,xyz in zip([29.,31.5,28.5],[54,0,84],cams)])
  csd=np.array([.691,.314,3.2,.078,.135,.024,164.,13.,19.])
  priorsC={}
  for k in (80,54,0,84):
    names,signs,xy=samples(k)
    priorsC[k]=(np.array([tags.index(n)for n in names]),signs,xy)
  def evaluate(x):
    free=x[:27].reshape(-1,9)
    P[orient]=x[27:]
    for n,j,a,b in offsets:P[p(n),j]=P[p(a),b]
    C={80:lock80,54:free[0],0:free[1],84:free[2]}
    cost=[(P-mean)/sd,(free-cmean)/csd]
    for k,(idx,signs,xy) in priorsC.items():
      cost.append((project(C[k],P[idx]*signs)-xy)/(2.24 if k==80 else 3.46))
    cost.append(np.array([
      (P[p('centralFoot'),0]/3-P[p('centralFrame'),0])/.009,
      (P[p('centralFoot'),0]*2/3-P[p('centralLane'),0])/.013,
      (P[p('socles'),2]-P[p('headL'),2])/.23,
      (P[p('socles'),2]-P[p('headR'),2])/.23,
      (P[p('headL'),1]-P[p('headR'),1])/.081,
      (P[p('sideInner'),1]-P[p('sideOuter'),1])/.026,
      (P[p('sideInner'),0]+P[p('sideOuter'),0]-2*P[p('sidePeak'),0])/.053,
      (P[p('sideInner'),2]+P[p('sideOuter'),2]-2*P[p('sidePeak'),2])/.041,
      (P[p('sideOuter'),0]-P[p('sideInner'),0]-1.494)/.118,
      (P[p('sideInner'),2]-P[p('sideOuter'),2]-2.326)/.12,
      (P[p('wallCap'),2]-P[p('centralFoot'),2]+.261)/.111,
    ]))
    return np.concatenate([a.flatten() for a in cost])
  sol=least_squares(evaluate,starts,loss='soft_l1',f_scale=1.2)
  evaluate(sol.x)
  return dict(zip(tags,P)),dict(zip([80,54,0,84],[lock80,*sol.x[:27].reshape(-1,9)]))
fit,cams=register()

# Fit only the orientation of the further photographic controls on these markers.
anchors=['plaque','archEnd','cap','base','wing','pedestal','centralFrame','top','wallCap','headL','headR','outerFeet']
for k in (45,47,53):cams[k]=calibrate(k,fit,anchors)
def render(k,c):
    w,h=sizes[k]
    u,y,z,_,_,roll,f,cx,cy=c
    anchor=np.array([97.6-u,y,z])
    forward=axes(c)[2]*[-1,1,1]
    return {'w':round(w*1.5),'h':round(h*1.5),'eye':anchor.tolist(),'target':(anchor+10*forward).tolist(),
      'roll':round(float(roll),8),'fov':round(np.rad2deg(2*np.arctan(h/(2*f))),8),'shift':1.-2*cy/h,'hShift':1.-2*cx/w}
def cameras():
    return {'tr'+str(k):render(k,c)for k,c in cams.items()}

def error(k,pts,keys):
    xyz,xy,_=table(k,pts,keys)
    return project(cams[k],xyz)-xy

def verify(measured):
    # The two additional standing figures and the pair of lower putti
    # did not have separate surfaces in the earlier representation.
    omit={'outer','outerFeet','angel','angelFeet'}
    totals=[]
    for k in obs:
        keys=[n for n in obs[k] if n not in omit and (k not in (45,47,53) or n not in anchors)]
        previous=error(k,old,keys);updated=error(k,measured,keys)
        initial=intensity(previous);final=intensity(updated)
        mode='check' if k in (45,47,53) else 'fit'
        print(f'tr{k:<2} {mode:>5}  {sizes[k][0]} px {len(updated):>2} points   RMS {initial:.2f} -> {final:.2f} px')
        if final>=initial or not np.isfinite(final):
            raise ValueError(f'Projection regression in tr{k}')
        totals.append((k,len(updated),initial,final))
    return totals

def check_wall():
    # Camera of Chabe01 IT25-15, fitted independently on V14. The
    # earlier four-panel wall has no comparison for these five frames.
    import sys
    sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'southdoor'))
    from bishop import side
    from survey import render as project_wall
    xy=np.array([[85,99,167,131],[98,250,181,279],[103,283,185,310],[114,433,199,461],
       [118,476,205,498],[128,628,222,646],[136,670,226,686],[149,854,246,868],
       [157,900,253,909],[172,1080,278,1088]]).reshape(-1,2)
    ends=[19.701,16.522,15.888,12.976,12.253,9.642,8.973,6.121,5.491,3.013]
    xyz=np.array([[97.6+5.203-.016,h,39.362+1.65*t] for h in ends for t in (0,1)])
    # The image alone constrains quotients, not the actual depth. The
    # plane is chosen in the reveal between the V14 pier and sloping bay.
    from bishop import rays
    photo=(xy+[937,395])/1.5
    ds=rays(photo,side)
    probed=side[:3]+((97.6+5.203-.016-side[0])/ds[:,0,None])*ds
    np.testing.assert_allclose(probed[:,1].reshape(-1,2).mean(axis=1),ends,atol=.001)
    err=project_wall(xyz,side)-photo
    print(f'Chabe01 IT25-15 wall 1008 px {len(err)} points RMS {intensity(err):.2f} px')

if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--lenses',type=Path,help='Optional external JSON for SANCTUARY_LENSES')
    args=parser.parse_args()
    geo=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('check.cjs')),'--points']))
    verify(geo['measured'])
    check_wall()
    if args.lenses:
        args.lenses.write_text(json.dumps(cameras(),indent=1)+'\n')

