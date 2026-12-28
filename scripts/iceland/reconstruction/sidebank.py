"""Camera resection from the south side of the Kirkjufellsfoss upper pool.

Pixel coordinates refer to views normalised to 1920 px wide. A cross-season
track is a ray observation, never a 3D ground control point. The 2021 mapped
plan position can be used independently of height on the dry island. Parts
covered by water, grass, or debris in another year have a looser prior.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
from geo import axes,project,ROOT

SIZES={99:(1920.,1281.70),36:(1920.,1280.),32:(1920.,1440.),100:(1920.,1282.08)}
CAMERAS=(99,36,32)
# name, #99, #36, #32, plan and height prior, sigma E N h, pixel uncertainty
tracks=[
 ("bridge roof",[40,484],[195,626],[591,313],[-9.89,2.587,24.075],[.23,.23,.18],2.35),
 ("deck nose",[38,514],[192,649],[588,347],[-9.89,2.587,23.24],[.2,.17,.2],2.35),
 ("beam edge",[33,556],[182,675],[576,380],[-9.89,2.587,22.04],[.41,.42,.35],5.65),
 ("west post",None,[14,611],[421,293],[-7.53,-5.484,24.075],[.28,.23,.18],2.6),
 ("west house",[872,584],[901,659],[1607,393],[-93.1,650.5,22.51],[5.,6.,1.9],2.65),
 ("east house",[913,579],[930,655],[1665,385],[-66.1,630.5,25.1],[4.,6.,2.6],2.65),
 ("summit",[1270,178],[1179,380],None,[238,1452,463],[9.,12.,3.],3.65),
 ("shelf",[122,702],[191,798],[522,519],[1.59,-9.48,19.48],[.71,1.21,.48],7.6),
 ("tooth",[234,681],[312,780],[646,499],[1.36,-8.08,19.44],[.47,.67,.48],5.6),
 ("break",[155,887],[206,954],None,[2.36,-11.3,15.6],[1.2,2.7,1.9],3.),
 ("edge",[159,869],[214,938],None,[2.36,-11.3,16.],[1.2,2.7,1.9],4.),
 ("grotto",[151,922],[210,970],None,[2.36,-11.3,15.1],[1.2,2.7,1.9],4.4),
 ("narrow crest",[509,641],[548,733],None,[4.26,3.35,19.65],[1.04,1.37,.38],5.3),
 ("northern lip",[559,643],[593,733],None,[4.37,5.4,19.49],[.8,.86,.32],5.5),
 ("black tip",[781,752],[781,802],[1270,596],[7.7,14.,15.27],[1.53,2.48,1.1],3.8),
 ("wall",[823,675],[814,746],[1327,514],[8.72,16.77,17.97],[1.7,2.69,1.33],3.5),
 ("pillar",[825,728],[812,781],[1314,571],[8.72,16.13,16.12],[1.7,2.69,1.6],4.1),
 ("fissure",[714,631],[727,709],[1198,444],[6.2,15.4,19.3],[1.9,5.21,1.7],3.2),
 ("talus",[743,657],[746,732],[1226,491],[6.4,15.,18.1],[1.83,5.3,1.66],3.8),
 ("horizon strut",[926,665],[900,737],[1468,503],[11.7,21.,17.9],[3.4,6.5,1.45],3.9),
 ("northern clast",[673,894],[670,923],[1087,735],[7.21,4.04,11.97],[.42,.41,.63],6.1),
 ("flat rock",[606,957],[611,971],[993,803],[6.81,.23,11.16],[.38,.57,.46],6.7),
 ("gravel rock",None,[809,1178],[1149,1091],[16.77,-12.52,11.5],[.42,.47,.41],6.7),
 ("cube",[1047,830],[964,854],[1548,711],[17.96,12.63,12.35],[.24,.24,.55],3.3),
 ("cube east",[1063,835],[980,857],[1576,717],[18.4,12.48,12.22],[.33,.33,.65],3.7),
 ("gray heap",[1211,832],[1083,853],[1795,739],[21.98,11.83,12.5],[1.5,1.9,1.1],5.8),
 ("light heap",[1258,866],[1114,877],[1844,793],[22.53,10.64,12.01],[1.36,1.86,1.1],6.3),
 ("scar",[1058,779],[988,812],[1596,663],[18.72,15.34,13.68],[.53,.84,.73],9.3),
 ("scar bend",[1267,802],[1129,833],[1870,692],[25.22,13.52,13.21],[.58,.72,.77],12.),
 ("islet west",[1053,969],[939,965],[1410,864],[18.60,-4.38,12.62],[.25,.26,.53],3.8),
 ("islet east",[1108,986],[971,982],[1482,900],[19.48,-4.17,12.24],[.32,.34,.66],4.7),
 ("islet south",[1105,1020],[962,1003],[1442,920],[19.12,-5.69,11.85],[.32,.36,.46],4.1),
 ("track stone",[1136,932],[1007,936],[1564,846],[20.18,-1.5,12.16],[1.,1.,.7],7.1),
 ("horn",[1293,1027],[1093,1005],[1657,974],[22.98,-6.29,12.22],[.34,.33,.51],3.3),
 ("horn foot",[1252,1146],[1051,1095],[1550,1073],[22.23,-8.2,10.98],[.82,.73,.47],5.2),
 ("high NW",[1320,711],[1165,760],None,[27.86,16.47,15.6],[.54,.55,.88],3.3),
 ("high tooth",[1347,721],[1179,768],None,[28.64,15.97,15.56],[.77,.65,.77],3.3),
 ("high strut",[1386,720],[1200,767],None,[30.36,15.8,15.16],[1.82,1.69,1.32],4.),
 ("high foot",[1398,767],[1212,800],None,[29.95,14.29,13.73],[.71,.57,.88],4.2),
 ("high crest",[1474,731],[1263,774],None,[32.71,15.64,15.15],[.54,.65,.94],4.3),
 ("high bench",[1486,791],[1273,813],None,[32.81,14.12,13.44],[.61,.61,.79],4.1),
 ("south boulder",[1485,826],[1267,841],None,[32.23,10.83,12.64],[.48,.44,.63],3.6),
 ("south skid",[1518,870],[1288,871],None,[32.42,9.39,12.11],[.46,.48,.52],4.3)]


# Approximate camera priors. Principal point offsets are possible on cropped views.
centre=np.array([[19.1,-32.1,20.35,-.085,-.037,.016,1293.,-.011,.006,0.,0.],
                 [22.4,-28.35,20.2,-.097,.026,.035,873.,.0,-.002,0.,0.],
                 [25.4,-28.6,19.9,-.604,-.228,.008,1358.,-.009,0.,0.,0.]])
deviation=np.array([[3.5,3.9,.69,.012,.014,.014,15.,.012,.008,6.,5.],
                    [4.5,5.1,.98,.074,.095,.067,36.,.025,.012,55.,44.],
                    [4.5,5.6,1.1,.081,.086,.039,65.,.025,.016,16.,13.]])
sh=centre.size
def undist(p,k,uv):
 d=(uv-p[9:]-np.multiply(.5,SIZES[k]))/960.
 m=(d*d).sum(-1,keepdims=True)
 return uv+960*d*(p[7]+p[8]*m)*m
def project_to(p,k,xyz):
 reference=project(p[:7],np.asarray(xyz),*SIZES[k])+p[9:]
 a=reference.copy()
 for j in range(4):a=reference+a-undist(p,k,a)
 return a
def line(p,k,uv):
 a=(undist(p,k,uv)-np.multiply(.5,SIZES[k])-p[9:])/p[6]
 return np.c_[a,np.ones(len(a))]@axes(*p[3:6])
def unpack(x):
 return x[:sh].reshape(centre.shape),x[sh:].reshape(-1,3)
def bundle(verbose=False):
 xyz=np.array([x[4] for x in tracks])
 spatial=np.array([x[5] for x in tracks])
 f=np.array([x[6] for x in tracks])[:,None,None]
 uv=np.array([[ob or (np.nan,np.nan) for ob in v[1:4]] for v in tracks])
 valid=np.isfinite(uv)
 def loss(x):
    P,X=unpack(x)
    # Nuisance points are constrained according to plan position and height
    # separately. Sparse points have projection support from two or three views.
    r=np.empty((len(tracks),9))
    r[:,:3]=(X-xyz)/spatial
    for i,(p,k) in enumerate(zip(P,CAMERAS)):
        a=project_to(p,k,X)
        r[:,3+2*i:5+2*i]=np.where(valid[:,i],(a-uv[:,i])/f[:,0],0.)
    return np.r_[((P-centre)/deviation).ravel(),r.ravel()]
 def jac(x):
    r=loss(x)
    J=np.empty((len(r),len(x)))
    J.fill(0.)
    for i in range(11):
       p=x.copy()
       delta=2.e-7 if i in [3,4,5,7,8] else 2.e-5
       p[i:sh:11]+=delta
       res=(loss(p)-r)/delta
       for j in range(3):
           ix=i+j*11
           J[ix,ix]=res[ix]
           for q in range(sh+3+j*2,sh+5+j*2):J[q::9,ix]=res[q::9]
    for i in range(3):
       p=x.copy()
       p[sh+i::3]+=1.e-5
       res=(loss(p)[sh:]-r[sh:])/1.e-5
       row=np.arange(len(res))
       J[sh+row,sh+3*(row//9)+i]=res
    return J
 x=np.r_[centre.ravel(),xyz.ravel()]
 for mode,s in [('soft_l1',4.),('soft_l1',1.7),('cauchy',2.)]:
    opt=least_squares(loss,x,jac,x_scale='jac',loss=mode,f_scale=s,ftol=1.e-8,max_nfev=40)
    x=opt.x
 P,X=unpack(x)
 drift=np.linalg.norm((X-xyz)/spatial,axis=1)
 errors=np.array([np.linalg.norm(project_to(p,k,X)-uv[:,i],axis=1) for i,(p,k) in enumerate(zip(P,CAMERAS))]).T
 if verbose:
    print(P.round(5))
    for t,v,d,e in zip(tracks,X,drift,errors):
        print('%14s %6.2f %6.2f %5.2f   %.1fσ  %4.1f %4.1f %4.1f'%(t[0],*v,d,*e))
    print('per image, median/p90',np.nanpercentile(errors,[50,90],axis=0).round(2))
 return dict(zip(CAMERAS,P)),X,errors
if __name__=='__main__':
 s,X,errors=bundle(True)
 destination=Path('work/side10')
 destination.mkdir(exist_ok=True,parents=True)
 (destination/'model.json').write_text(json.dumps({k:p.tolist() for k,p in s.items()},indent=1)+'\n')


def register(cams):
 poses,_,_=bundle()
 for k,p in poses.items():
    w,h=SIZES[k]
    for suffix,v in [('full',h),('',w*9/16)]:
        fov=np.degrees(2*np.arctan(v*.5/p[6]))
        look=p[:3]+axes(*p[3:6])[2]*51.
        data=[*p[:3],*look,fov,-p[5],p[9]/w,p[10]/v]
        cams['site'+str(k)+suffix]=[data,data,2]
        cams['site'+str(k)+suffix+'Sun']=[data,data,4]

