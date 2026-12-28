"""Camera registration for Charles IV and the marble curb on Křižovnické náměstí.
World dimensions in local metres, working copies 720 px wide except the
high view. Each label explicitly denotes a measured physical feature.
"""
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from math import cos, sin, atan2
import argparse
import json
HERE=Path(__file__).resolve().parent
GROUND=8.64

RAD=np.pi/180
def octagon(r,w,y):
    return [[-w,y,r],[w,y,r],[r,y,w],[r,y,-w],[w,y,-r],[-w,y,-r],[-r,y,-w],[-r,y,w]]

def ring(label,r,w,y):
    return {label+str(i):point for i,point in enumerate(octagon(r,w,y))}

# Values, one-sigma priors. The aerial footprint constrains the two rings.
PRIORS={
    'curb':(3.612,.053),'straight':(1.89,.068),'lip':(.219,.035),
    'iron':(3.194,.041),'half':(1.653,.069),'fence':(1.43,.107),
    'low':(2.02,.12),'lw':(1.15,.113),'sill':(.455,.076),
    'high':(1.526,.114),'hw':(.846,.103),'step':(1.035,.13),
    'shelf':(1.625,.129),'sw':(.429,.039),'chair':(2.167,.17),'head':(3.67,.14),
    'spike':(4.757,.14),'canopy':(1.242,.081),'finial':(5.46,.169),'corner':(.835,.09),
    'plaque':(.721,.073),'pw':(.406,.055),'belt':(4.77,.15),'edge':(5.414,.146),
    'crownX':(-.071,.064),'crownZ':(.391,.114),
    'handX':(-.822,.142),'handZ':(.894,.147),'handY':(7.65,.19),
}
def points(g):
    (curb,straight,lip,iron,half,fence,low,lw,sill,high,hw,step,
     shelf,sw,chair,head,spike,canopy,finial,corner,plaque,pw,belt,edge,cx,cz,hx,hz,hy)=g
    p={'crown':[cx,9.48,cz],'hand':[hx,hy,hz]}
    for tag,r,w,y in [('C',curb,straight,lip),('B',curb,straight,0),
                      ('F',iron,half,lip),('T',iron,half,lip+fence),
                      ('D',low,lw,sill),('E',high,hw,sill),('G',high,hw,step),
                      ('L',plaque,pw,belt),('U',plaque,pw,edge),('P',plaque-.055,pw-.037,5.468)]:
        p.update(ring(tag,r,w,y))
    for i in range(4):
        a=i*np.pi/2
        for k,x,y,z in [('A',-sw,chair,shelf),('Z',sw,chair,shelf),('S',0,chair,shelf+.015),
                        ('H',0,head,shelf-.627),('N',0,spike,canopy),('V',corner,finial,corner)]:
            p[k+str(i)]=[x*np.cos(a)+z*np.sin(a),y,z*np.cos(a)-x*np.sin(a)]
    return p

# From the south face, corner indices go from left to right, then turn
# north. C / B = upper and lower curb edges, F / T = iron foot and cap,
# D, E, G = steps, A / Z / S = left, right and outside of the consoles,
# H = seated head, N / V = canopy tips, L / U / P = inscription and cornice.
# A few back corners are partly in shadow. Body profiles are estimated
# independently from the frontal and side pictures, not survey points.
# distance, azimuth, relative eye height, pan, tilt, roll, focal pixels.
# +Z south, +X toward the church. Positive azimuth is toward +X.
VIEWS={
 'ke1L':([720,960],[12.62,2.,1.54,-2.6,13.8,0,974],{
 'crown':(313,120),'hand':(257,249),
 'C0':(120,824),'C1':(499,826),'B0':(123,843),'B1':(501,844),
 'F0':(145,816),'F1':(477,814),'F7':(45,788),'F2':(593,784),
 'T0':(149,665),'T1':(474,665),'T7':(47,666),'T2':(590,664),
 'D0':(209,770),'D1':(427,770),'D7':(151,758),'D2':(483,757),
 'E0':(246,757),'E1':(388,757),'E7':(205,751),'E2':(431,751),
 'A0':(279,636),'Z0':(352,636),'H0':(317,525),'S3':(199,633),'S1':(442,632),
 'N0':(316,421),'N3':(232,452),'N1':(409,452),'V3':(253,404),'V0':(383,404),
 'L0':(289,443),'L1':(346,443),'L7':(264,442),'L2':(373,442),
 'U0':(290,402),'U1':(346,402),'U7':(264,400),'U2':(373,400),
 'P0':(293,381),'P1':(344,381),'P7':(267,379),'P2':(370,379)}),
 'ke92L':([720,1031],[14.9,1.,1.55,0,13.5,0,1340],{
 'crown':(344,83),'hand':(278,258),
 'C0':(107,981),'C1':(585,983),'B0':(108,1006),'B1':(585,1009),
 'F0':(145,968),'F1':(549,969),'F7':(15,940),'F2':(705,941),
 'T0':(147,791),'T1':(547,791),'T7':(22,796),'T2':(699,797),
 'D0':(224,912),'D1':(479,912),'D7':(155,902),'D2':(565,902),
 'E0':(269,896),'E1':(440,896),'E7':(216,888),'E2':(500,888),
 'A0':(308,744),'Z0':(400,744),'H0':(355,606),'S3':(208,742),'S1':(511,742),
 'N0':(354,479),'N3':(246,515),'N1':(471,511),'V3':(273,457),'V0':(434,455),
 'L0':(316,505),'L1':(393,505),'L7':(283,504),'L2':(425,504),
 'U0':(316,451),'U1':(393,451),'U7':(286,449),'U2':(424,449),
 'P0':(322,425),'P1':(389,425),'P7':(290,424),'P2':(418,424)}),
 'ke81L':([720,960],[11.6,-37,1.58,0,14,0,945],{
 'crown':(370,122),'hand':(329,254),
 'C0':(327,889),'C1':(687,856),'C2':(706,822),'C7':(96,864),'C6':(55,816),
 'B0':(326,908),'B1':(684,878),'B7':(98,884),
 'F0':(335,875),'F1':(639,848),'F2':(672,815),'F7':(133,855),'F6':(94,811),
 'T0':(335,720),'T1':(631,702),'T2':(664,698),'T7':(138,704),'T6':(99,697),
 'D0':(355,825),'D1':(528,806),'D7':(228,813),'D6':(184,783),
 'E0':(355,807),'E1':(485,792),'E7':(272,801),'E6':(242,779),
 'A0':(386,676),'Z0':(452,676),'H0':(405,556),'H3':(296,559),
 'A3':(245,675),'S1':(490,672),
 'N0':(398,451),'N3':(288,466),'N1':(453,487),'V3':(345,427),'V0':(457,437),
 'L0':(366,469),'L1':(421,475),'L7':(337,467),'L2':(438,473),
 'U0':(367,421),'U1':(420,428),'U7':(338,415),'U2':(438,427)}),
 'ke8L':([720,960],[10.6,-90,1.54,-2,13.5,0,974],{
 'crown':(357,59),'hand':(393,191),
 'C7':(579,941),'F7':(531,921),'F6':(58,915),'F0':(678,882),
 'T7':(526,713),'T6':(71,706),'T0':(664,708),
 'D6':(168,855),'D7':(442,859),'D0':(540,846),'D5':(80,840),
 'E6':(214,837),'E7':(416,840),'E0':(458,833),'E5':(163,829),
 'A3':(263,675),'Z3':(360,675),'H3':(314,526),'S2':(161,673),'S0':(479,675),
 'N3':(318,392),'N0':(441,429),'N2':(217,421),'V2':(239,377),'V3':(405,379),
 'L6':(279,425),'L7':(359,428),'L5':(251,425),'L0':(395,428),
 'U6':(279,371),'U7':(361,375),'U5':(252,373),'U0':(392,376),
 'P6':(286,349),'P7':(358,353),'P5':(261,351),'P0':(384,353)}),
 'ke101L':([1920,1280],[20.71,-58.08,26.8,26.12,-55.66,-26.41,1553],{
 'C0':(1325,986),'C1':(1485,982),'C4':(1378,676),'C5':(1230,674),'C6':(1179,750),'C7':(1224,912),
 'F0':(1334,961),'F1':(1477,957),'F4':(1377,688),'F5':(1255,687),'F6':(1201,755),'F7':(1242,896),
 'T0':(1375,938),'T1':(1515,931),'T2':(1553,865),'T4':(1413,660),'T5':(1280,660),'T6':(1232,732),'T7':(1274,872),
 'D0':(1346,910),'D1':(1436,907),'D2':(1466,862),'D5':(1288,728),'D6':(1258,772),'D7':(1288,866),
 'E0':(1350,876),'E1':(1428,872),'E5':(1316,739),'E6':(1295,779),'E7':(1317,854),
 'crown':(1626,614)})
}

def project(P,cam,size):
    dist,rot,y,pan,tilt,roll,f=cam
    rot*=RAD; pan*=RAD; tilt*=RAD; roll*=RAD
    right=np.array([np.cos(rot+pan),0,-np.sin(rot+pan)])
    front=np.array([-np.sin(rot+pan),0,-np.cos(rot+pan)])
    vert=np.array([0,1.,0])
    eye=[dist*np.sin(rot),y,dist*np.cos(rot)]
    xyz=P-eye
    x=xyz@right
    u=xyz@vert
    v=xyz@front
    a=u*np.cos(tilt)-v*np.sin(tilt)
    depth=u*np.sin(tilt)+v*np.cos(tilt)
    xr=x*np.cos(roll)-a*np.sin(roll)
    yr=a*np.cos(roll)+x*np.sin(roll)
    return np.array(size)*.5+f*np.c_[xr,-yr]/depth[:,None]

def estimate():
    g,sigma=np.array(list(PRIORS.values())).T
    start=np.array([r[1]for r in VIEWS.values()])
    seq=[]
    for name,(size,initial,marks)in VIEWS.items():
        weights=np.array([2.1 if k in ('crown','hand') else 2.7 if k[0]in 'BCFT' else 4.0 if k[0] in 'HVSZDPAN' else 3.2 for k in marks])
        if name=='ke101L':weights*=1.48
        seq.append((np.array(list(marks.values())),weights[:,None]))
    def cost(params,show=False):
        u=params[:len(g)]
        p=points(u);cams=params[len(g):].reshape(-1,7)
        err=[(u-g)/sigma]
        for i,(name,(size,initial,marks)) in enumerate(VIEWS.items()):
            P=np.array([p[k]for k in marks])
            target,weight=seq[i]
            delta=project(P,cams[i],size)-target
            err.append((delta/weight).ravel())
            err.append((cams[i]-initial)/[7,25,.096 if name!='ke101L' else 12,6,12,2.6,50 if name not in ('ke101L','ke92L')else 340])
            if show:
                rms=np.mean(np.sum(delta**2,axis=1))**.5
                print(name,len(marks),round(rms,3),cams[i].round(3))
                print(' '.join(f'{k}:{a:.1f},{b:.1f}' for k,(a,b)in zip(marks,delta)if np.hypot(a,b)>5.5))
        return np.concatenate(err)
    solution=least_squares(cost,np.r_[g,start.ravel()],max_nfev=65,loss='soft_l1',f_scale=1.35,x_scale='jac').x
    cost(solution,True)
    params=solution[:len(g)]
    print(' '.join(f'{k}:{v:.4f}'for k,v in zip(PRIORS,params)))
    return params,solution[len(g):].reshape(-1,7)
# Curb C, outer fence F. Grid measured on the orthophoto resampled in
# the approximate monument directions. Aerial surface displacements are
# particularly visible at the rear, where the shadow obscures both rings.
ORTHO = [
    [[204,660],[509,660],[645,503],[643,204],[503,61],[208,59],[75,213],[76,507]],
    [[226,613],[486,614],[608,493],[606,208],[496,93],[224,92],[109,208],[111,491]],
]

def orientation():
    def calc(params):
        x,z,deg,*shape=params
        cs,sn=np.cos(deg*RAD),np.sin(deg*RAD)
        pred=[]
        for r,w in [shape[:2],shape[2:]]:
            a=np.array(octagon(r,w,0))[:,[0,2]]
            pred.append(80*(a@np.array([[cs,sn],[-sn,cs]])+[x,z])+360)
        return np.array(pred)
    def err(params):return (calc(params)-ORTHO).ravel()
    p=least_squares(err,[0,0,0,3.6,1.8,3.2,1.65],loss='soft_l1',f_scale=5.).x
    dx,dz,deg,*sizes=p
    print('Ortho, rms m',np.sqrt(np.mean(np.sum((calc(p)-ORTHO)**2,axis=2)))/80)
    print('Ortho, metres',sizes)
    c=cos(12.5*RAD);s=sin(12.5*RAD)
    return [172+c*dx-s*dz,21.6+c*dz+s*dx,12.5+deg]

def world(cam,size,origin):
    x,z,angle=origin
    dist,rot,y,pan,tilt,roll,f=cam
    a=(rot-angle)*RAD;d=a+pan*RAD;t=tilt*RAD;b=roll*RAD
    eye=np.array([x+dist*sin(a),GROUND+y,z+dist*cos(a)])
    front=np.array([-sin(d)*cos(t),sin(t),-cos(d)*cos(t)])
    vert=np.array([sin(d)*sin(t),cos(t),cos(d)*sin(t)])
    right=np.array([cos(d),0,-sin(d)])
    up=cos(b)*vert+sin(b)*right
    return dict(eye=eye.round(7).tolist(),target=(eye+front*19).round(7).tolist(),up=up.round(8).tolist(),fov=round(2*atan2(size[1]/2,f)/RAD,7))


def generate():
    geometry,cameras=estimate()
    centre=orientation()
    model=dict(origin=[round(centre[0],6),GROUND,round(centre[1],6)],bearing=round(centre[2],6),
               dims={key:round(x,5)for key,x in zip(PRIORS,geometry)})
    rows=[]
    pts=points(geometry)
    for (key,(size,seed,marks)),cam in zip(VIEWS.items(),cameras):
        pred=project(np.array([pts[k]for k in marks]),cam,size)
        delta=pred-np.array(list(marks.values()))
        rms=np.linalg.norm(delta)/np.sqrt(len(delta))
        rows.append(dict(key=key,size=size,**world(cam,size,centre),marks=len(marks),rmsPx=round(rms,3)))
    return model,[rows[1],rows[2]],rows


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true',help='replace dimensions and the two published views')
    parser.add_argument('--check-views',type=Path,help='write all five poses to a temporary file')
    args=parser.parse_args()
    config,public,rows=generate()
    if args.write:
        for k,t in [('views',public),('model',config)]:
            (HERE/(k+'.json')).write_text(json.dumps(t,indent=2)+'\n')
    if args.check_views:
        args.check_views.write_text(json.dumps(rows,indent=2)+'\n')
