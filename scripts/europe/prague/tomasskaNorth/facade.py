"""Frontage and camera registration of Tomášská 26/4 from ZPS and photos."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import numpy as np, json
from scipy.optimize import least_squares
from vitus_west_match import rotation,project
A=np.array([-470.985,-268.266])
C=np.array([-472.519,-247.662])
L=np.linalg.norm(C-A)
DX=(C-A)/L
N=DX[::-1]*[-1,1]
def front(u,h,d=0):
    x,z=A+u*DX+d*N
    return [x,h,z]

def offset(u):
    if u<4.937:return -.0657*u/4.937
    if u<10.116:return -.0657+.1239*(u-4.937)/5.18
    if u<14.363:return -.0906+.15136*(u-10.106)/4.257
    return .06076*(1-(u-14.363)/(L-14.363))

# S4 is fixed to the existing U Schnellů west elevation.
S4=np.array([-482.700894795,10.3492513339,-230.448849882,2.40615185481,.103858052344,-.007872895625,958.783089387,369.151278157])
INITIAL={
# axis, fov estimated from EXIF or neighbouring controls. Last value is the
# principal point y. D4 is a perspective-corrected detail.
 'd3':((960,1385),[-480.1,10.72,-244.4,2.27,.38,.013,941.,692.5]),
 'd6':((960,720),[-481.5,10.49,-244.9,2.51,.268,0.,835.,360.]),
 'v22':((960,1491),[-481.,10.99,-280.,4.23,.267,0.,1266.,745.5]),
}
# Photos in their untrimmed orientations. xl/xh windows at piano nobile,
# yl/yh upper floor, a0/a1 attic, g0/g1 openings at street level.
OBS={
'd3':{
 'xl':[(69,1011),(115,1003),(167,993),(258,974),(338,962),(428,942),(625,902),(795,866)],
 'xh':[(72,920),(115,906),(167,885),(259,853),(338,831),(426,799),(618,732),(785,675)],
 'yl':[(82,790),(127,767),(174,738),(265,689),(342,650),(428,602),(610,512),(768,432)],
 'yh':[(84,711),(127,683),(176,646),(264,592),(345,547),(424,490),(604,385),(753,296)],
 'a0':[(119,583),(146,562),(220,502),(249,480),(349,402),(391,365)],
 'a1':[(121,520),(147,498),(220,441),(249,419),(349,333),(391,297)],
 'g0':[(56,1184),(103,1190),(155,1252),(246,1264),(337,1203),(425,1209),(720,1225)],
 'g1':[(57,1106),(103,1105),(157,1094),(244,1081),(334,1086),(423,1079),(706,1027)],
 'cornice':[(30,1052),(139,1041),(290,1021),(503,997),(936,936)],
 'end':[(25,1227),(289,1270),None]},
'd6':{
 'xl':[(87,520),(136,517),(192,509),(286,502),(361,496),(455,488),(644,470),(797,458)],
 'xh':[(95,450),(144,442),(198,432),(288,415),(368,406),(456,389),(640,356),(789,332)],
 'yl':[(115,360),(165,350),(216,334),(304,303),(382,284),(463,260),(635,213),(773,174)],
 'yh':[(123,307),(171,289),(222,271),(310,237),(385,218),(465,189),(629,133),(762,90)],
 'a0':[(165,227),(193,213),(268,182),(299,166),(399,125),(435,109)],
 'a1':[(174,186),(199,175),(271,135),(301,122),(401,76),(435,56)],
 'g0':[(61,646),(110,650),None,None,None,None,(736,704)],
 'g1':[(67,587),(118,589),(172,585),(266,584),(351,587),(444,588),(720,564)],
 'cornice':[(40,550),(164,546),(329,538),(543,533),(951,510)],
 'end':[(24,676),None,None]},
'v22':{
 'xl':[(209,1014),(288,1031),(372,1040),(450,1052),(486,1058),(531,1067),(582,1075),(608,1077)],
 'xh':[(211,885),(288,907),(372,934),(450,954),(486,971),(529,980),(580,996),(608,1003)],
 'yl':[(209,704),(291,747),(374,784),(451,820),(485,844),(530,869),(582,892),(608,909)],
 'yh':[(213,586),(291,637),(374,685),(450,733),(485,767),(528,794),(582,834),(608,858)],
 'a0':[(253,440),(292,477),(389,565),(421,591),(484,647),(506,665)],
 'a1':[(253,349),(292,385),(389,484),(421,513),(484,576),(506,598)],
 'g0':[None,None,(375,1269),(446,1262),(489,1210),(524,1208),None],
 'g1':[(219,1136),(297,1139),(376,1133),(448,1136),(489,1138),(525,1137),(589,1124)],
 'cornice':[(157,1071),(331,1086),(474,1094),(563,1100),(635,1106)],
 'end':[None,(468,1260),None]},
's4':{
 'xl':[None,None,None,None,(17,365),(44,358),(99,344),(144,334)],
 'xh':[None,None,None,None,(19,300),(45,288),(101,269),(144,252)],
 'yl':[None,None,None,None,(28,219),(53,199),(108,162),(151,137)],
 'yh':[None,None,None,None,(29,157),(54,140),(110,89),(151,64)],
 'g0':[None,None,None,None,(10,482),(37,481),(117,484)],
 'g1':[None,None,None,None,(12,425),(39,423),(114,405)],
 'cornice':[None,None,None,(62,382),None]},
}
# Priors measured on the municipal integrated mesh. Include only the
# unoccluded ends of the eaves and the same sash edges in each view.
INIT=np.array([1.45,3.56,5.95,9.04,11.38,13.24,16.78,18.92,
 13.31,15.12,17.68,19.16,21.68,22.99,10.1,11.63,12.36,.155,
 2.69,7.495,11.41,-.24,-.26,11.55,11.892,9.99])
SCALE=np.array([.116]*8+[.12,.12,.15,.15,.19,.21,.23,.22,.11,.065,.36,.22,.38,.15,.15,.25,.25,.22])
def control(t):
    axes=t[:8]
    xl,xh,yl,yh,a0,a1,g0,g1,stone,projection,r0,r1,r2,da,db,gate,arch,bar=t[8:]
    doors=[axes[0],axes[1],axes[2],axes[3],axes[4],axes[5],(axes[6]+axes[7])/2]
    room=[x+side*.525 for x in [r0,r1,r2] for side in (-1,1)]
    def pt(x,h,k=0):
       return front(x,h,offset(x)+k+(projection if 4.94<x<10.11 else 0))
    return dict(xl=[pt(x,xl) for x in axes],xh=[pt(x,xh) for x in axes],
        yl=[pt(x,yl) for x in axes],yh=[pt(x,yh) for x in axes],
        a0=[pt(x,a0,db if 5<x<10 else da) for x in room],a1=[pt(x,a1,db if 5<x<10 else da) for x in room],
        g0=[pt(x,[g0,g0,9.24,9.19,bar,bar,bar][i],.019) for i,x in enumerate(doors)],
        g1=[pt(x,gate if i in (2,3) else arch if i==6 else g1,.019) for i,x in enumerate(doors)],
        cornice=[pt(x,stone,.038 if x<L-.11 else .29) for x in [.01,4.937,10.105,14.62,L-.015]],
        end=[pt(x,y) for x,y in [(0,9.36),(10.128,9.19),(L,9.012)]])

def fit(verbose=False):
    s=np.concatenate([INIT]+[np.array(p)for _,p in INITIAL.values()])
    scales=np.concatenate([SCALE]+[np.array([2.,.4,5.,.22,.18,.07,360.,h*.128])for (w,h),_ in INITIAL.values()])
    def unpack(z):
        return {k:p for k,p in zip(INITIAL,z[len(INIT):].reshape(-1,8))}|{'s4':S4}
    def each(z):
        points=control(z[:len(INIT)])
        for k,p in unpack(z).items():
            size=INITIAL[k][0] if k!='s4'else(960,720)
            ids,pts,obs=zip(*[(name+str(i),points[name][i],v)for name,marks in OBS[k].items()for i,v in enumerate(marks) if v])
            yield k,p,ids,project(p,size,pts)-obs
    def residual(z):
        return np.concatenate([(z-s)*4/scales]+[d.ravel() for k,p,ids,d in each(z) if k!='s4'])
    q=least_squares(residual,s,loss='soft_l1',f_scale=4,max_nfev=130)
    if verbose:
        print(q.x[:len(INIT)].round(4))
        for k,p,ids,d in each(q.x):
            diff=np.linalg.norm(d,axis=1)
            print(k,p.round(4),len(ids),np.round(np.sqrt((diff**2).mean()),2),np.round(diff.max(),2))
            print([(key,g.round(1).tolist())for key,g in zip(ids,d)if np.linalg.norm(g)>7.5][:14])
    return q.x[:len(INIT)],unpack(q.x)
if __name__=='__main__':fit(True)
