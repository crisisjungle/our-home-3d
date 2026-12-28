"""Rectify the three square elevations of the Prague Knights' monastery.
World coordinates are the IPR 79794 eaves, in metres. Camera controls in
reduced images: window OPENINGS at facade, not the surrounding trim.
The focal settings and detail sizes are estimates, not field measurements.
"""
from pathlib import Path
import sys,json
import numpy as np
from scipy.optimize import least_squares
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'cross'))
from calibration import points, VIEWS
king=json.loads((here.parent/'cross/model.json').read_text())
abc=np.deg2rad(king['bearing'])
cs,sn=np.cos(abc),np.sin(abc)
K={k:king['origin']+np.array([a*cs-c*sn,b,c*cs+a*sn])
   for k,(a,b,c) in points(king['dims'].values()).items()}
# Each corner measured clockwise from the river.
raw=np.array([[150.1,10.5],[158.15,12.7],[160.,5.9],[184.,12.4]])
outline=np.vstack([raw,[157.2,-15.6],raw[0]])
lengths=np.linalg.norm(np.diff(outline,axis=0),axis=1)
def xyz(seg,x,y,d):
    if seg==3:seg=4
    v=np.diff(outline,axis=0)[seg]/lengths[seg]
    x,z=outline[seg]+v*x+np.array([-v[1],v[0]])*d
    return x,y,z
def note(seg,index,row,left,top,right,bottom,dy=0):
    return {(seg,index,row,side,j):(xx,yy+side*dy) for side,xx in enumerate([left,right])
      for j,yy in enumerate([bottom,top]) if xx is not None and yy is not None}
# Cameras in world frame, y upwards. One pixel focal length.
def axes(c):
    phi,theta,rho=np.radians(c[3:6])
    h=np.array([np.cos(phi),0,np.sin(phi)])
    f=np.array([np.sin(phi)*np.cos(theta),np.sin(theta),-np.cos(phi)*np.cos(theta)])
    v=np.cross(h,f)
    return np.array([h*np.cos(rho)+v*np.sin(rho),-v*np.cos(rho)+h*np.sin(rho),f])
def project(P,c,size):
    xyz=(P-c[:3])@axes(c).T
    return np.array(size)*.5+c[6]*(xyz[:,:2]/xyz[:,2:])+c[7:9]
def camera(c,size):
    a=axes(c)
    return dict(eye=c[:3].round(5).tolist(),up=(-a[1]).round(6).tolist(),
         target=(c[:3]+a[2]*22).round(5).tolist(),fov=round(np.degrees(2*np.arctan(size[1]/(2*c[6]))),6),
         shift=round(-2*c[8]/size[1],7),hShift=round(-2*c[7]/size[0],7))
def statue(key,w):
    size,_,marks=VIEWS[key]
    return {a:np.array(b)*w/size[0] for a,b in marks.items() if a[0] in 'cBhCFTSVP'}
photos={
 'ks51L':([960,720],[134.5,13.312,26.829,48.,7.,0.,681.,0.,0.],{
    'crown':(777,396),'S0':(817,548),'S3':(765,548),'C0':(865,596),'C7':(809,597),
    'F0':(856,592),'F7':(807,594),'F6':(734,589),'T6':(734,557),'T7':(806,561),'T0':(855,558),
    **note(0,0,0,381,475,407,547,0),**note(0,0,1,382,350,406,407,2),
    **note(0,0,2,383,230,409,283,7),
    **note(2,1,0,480,484,517,531,-1),**note(2,1,1,480,402,515,439,3),
    **note(2,1,2,479,320,511,356,5),
    **note(2,2,0,555,484,585,526,0),**note(2,2,1,553,410,582,445,2),
    **note(2,2,2,550,336,578,369,4),
    **note(2,3,0,617,486,642,523,0),**note(2,3,1,615,418,638,449,1),
    **note(2,3,2,611,349,633,379,4),
    **note(3,3,0,218,477,256,545,1),**note(3,3,1,225,363,264,417,-10),
    **note(3,3,2,234,251,270,295,-18),
    **note(3,2,0,148,483,173,539,-1),**note(3,2,1,154,382,182,427,-7),
    **note(3,2,2,165,288,190,328,-13),
    **note(3,1,1,104,397,126,437,-6),**note(3,1,2,115,312,136,347,-12),
    **note(3,0,1,66,408,83,439,-4),**note(3,0,2,74,329,89,364,-9),
    (0,'roof',0):(319,162),(0,'roof',1):(473,222),(3,'roof',0):(54,315),
    (0,'rail',0):(324,116),(0,'rail',1):(458,175),(3,'rail',0):(63,288),
    (0,'belt',0):(315,294),(0,'belt',1):(471,328),(3,'belt',0):(46,388),
    (0,'sole',0):(305,584),(0,'sole',1):(470,568)
 }),
 'ks34L':([920,690],[177.,10.576,41.9,-19.,10.,0.,852.,0.,0.],{
    'crown':(362,327),
    **note(0,0,0,204,466,215,506),**note(0,0,1,207,392,218,428),
    **note(0,0,2,211,319,222,351),
    **note(1,0,1,291,398,316,431,4),**note(1,0,2,293,324,322,353,5),
    **note(2,1,0,438,471,475,512),**note(2,1,1,439,391,475,424,-4),
    **note(2,1,2,442,314,476,347,-7),
    **note(2,2,0,527,464,570,510,-2),**note(2,2,1,529,377,571,418,-6),
    **note(2,2,2,530,295,572,330,-9),
    **note(2,3,0,637,458,692,510,-3),**note(2,3,1,637,362,690,407,-7),
    **note(2,3,2,638,269,691,309,-12),
    (0,'rail',1):(251,252),(0,'roof',1):(251,283),(2,'roof',1):(741,207),
    (0,'belt',1):(245,359),(1,'belt',1):(343,378)
 }),

 'ks98L':([1210,807],[179.9,10.55,36.,-27.,8.,0.,1055.,0.,0.],{
    'crown':(582,120),'hand':(525,242),
    'C0':(333,663),'C1':(537,693),'C2':(734,692),'C3':(849,666),
    'F0':(364,655),'F1':(543,677),'F2':(713,677),'F3':(817,656),
    'T0':(367,562),'T1':(545,566),'T2':(713,565),'T3':(814,566),
    'S3':(511,548),'S1':(674,548),
    'P0':(545,343),'P3':(639,336),
    **note(0,0,0,244,456,265,530,-1),**note(0,0,1,254,331,274,388,-6),
    **note(0,0,2,263,209,284,260,-8),
    **note(1,0,0,393,460,451,531,4),**note(1,0,1,398,334,455,392,10),
    **note(1,0,2,405,209,460,262,17),
    **note(2,1,0,660,456,735,535,-3),**note(2,1,1,661,318,736,381,-6),
    **note(2,1,2,662,189,732,247,-13),
    **note(2,2,0,838,443,934,531,-4),**note(2,2,1,833,290,927,359,-11),
    **note(2,2,2,829,144,919,206,-20),
    **note(2,3,0,1069,426,1195,525,-7),**note(2,3,1,1055,250,1178,329,-20),
    **note(2,3,2,1044,84,1163,152,-31),
    (0,'roof',0):(211,188),(0,'roof',1):(332,136),(1,'roof',1):(489,200),
    (0,'rail',0):(225,148),(0,'rail',1):(338,96),(1,'rail',1):(505,173),
    (0,'belt',0):(202,305),(0,'belt',1):(322,269),(1,'belt',1):(490,314),
    (0,'sole',1):(306,555),(1,'sole',1):(470,561)
 }),
 'ke92L':([587,840],[169.4,10.81,35.74,10.4,9.3,-.4,1064,0,0],{
    **statue('ke92L',587),
    **note(2,1,0,35,477,143,573,-3),**note(2,1,1,40,304,142,381,-3),
    **note(2,1,2,44,139,141,210,-4),
    **note(2,2,0,None,469,385,571),**note(2,2,1,None,294,382,376),
    **note(2,2,2,None,124,376,196),
    **note(2,3,0,523,467,None,568),**note(2,3,1,517,287,None,371),
    **note(2,3,2,512,114,None,191)
 }),
 'ke81L':([570,760],[164.428,10.74,32.66,33.5,10,0,808,0,0],{
    **statue('ke81L',570),
    **note(2,2,0,92,419,183,502,3),**note(2,2,1,97,276,186,344,4),
    **note(2,2,2,102,137,187,196,8),
    **note(2,3,0,None,424,369,504),**note(2,3,1,None,296,365,357),
    **note(2,3,2,None,170,362,223),
    (2,'roof',1):(432,137),(2,'belt',1):(429,258)
 })
}
init=np.array([-.402,3.345,6.034,1.507,.624,11.368,13.832,16.14,18.416,20.73,22.83,19.69,10.527,4.83,4.777,23.93,-.076,-.146,.372,1.46,4.,6.15])
std=np.array([.078,.116,.047,.054,.044,.144,.138,.130,.124,.153,.104,.124,.145,.184,.144,.065,.06,.069,.135,.114,.13,.09])
def feature(a,p):
    d,first,step,spread,half,b0,t0,b1,t1,b2,t2,belt,sole,c0,c1,roof,d0,d1,wn,ws,w0,wsx=p
    if isinstance(a,str):return K[a]
    seg,index,row,*extra=a
    ds=[d0,d1,d,-ws]
    d=ds[seg]
    if isinstance(index,str):
        lip,height={'roof':(.332,roof),'rail':(-.09,25.72),'belt':(.387,belt),'sole':(.098,sole)}[index]
        left=[ws-lip,-ds[0]-lip,ds[1]+lip,-lip]
        right=[ds[1]+lip,-ds[2]-lip,.06+lip,d0+lip]
        u=lengths[4 if seg==3 else seg]+right[seg] if row else left[seg]
        if index=='rail':
            u=[[1.37,lengths[0]-.58],[.592,lengths[1]+.805],[],[.62,lengths[4]-.56]][seg][row]
            d,lip=-.455,0
        if seg==3:d=-wn-(ws-wn)*u/lengths[4]
        return xyz(seg,u,height,d+lip)
    side,j=extra
    y=[b0,t0,b1,t1,b2,t2][2*row+j]
    x=[c0,c1,first+index*step,w0+index*wsx][seg]+(2*side-1)*(half+(.5*spread if seg else 0))
    if seg==3:d=-wn-(ws-wn)*x/lengths[4]
    return xyz(seg,x,y,d)
def fit():
    cams0=np.array([v[1] for v in photos.values()])
    obs=[]
    for name,(size,initial,marks) in photos.items():
        weights=(1.2 if name=="ks51L"else 1)*np.array([3.87 if isinstance(a,str) else 3.9 if isinstance(a[1],str) else 2.16 for a in marks])
        obs.append((np.array(list(marks.values())),weights[:,None]))
    def robust(d):return d*np.power(1+(d/2.67)**2,-.245)
    design=[]
    for _,_,marks in photos.values():
        mat=lambda p:np.array([feature(a,p) for a in marks])
        z=mat(init)
        design.append((z,np.stack([mat(init+e)-z for e in np.eye(len(init))],axis=-1)))
    def cost(p,debug=False):
        params=p[:len(init)]
        v=[(params-init)/std*1.9]
        cams=p[len(init):].reshape(-1,9)
        for i,(name,(size,initial,marks)) in enumerate(photos.items()):
            c=cams[i]
            v.append((c-initial)/[8,.037 if name=="ks51L" else .36,.34 if name=="ks51L" else 8,10,10,2,118,9,15])
            pred=project(design[i][0]+design[i][1]@(params-init),c,size)
            target,w=obs[i];diff=pred-target
            v.append(robust(diff/w).ravel())
            if debug:
                print(name,c.round(3).tolist())
                print('RMS',np.mean(np.sum(diff**2,axis=1))**.5,'px',len(marks))
                print(' '.join(f'{a}={x:.0f},{y:.0f}'for a,(x,y) in zip(marks,diff) if np.hypot(x,y)>6.)[:105])
        return np.concatenate(v)
    sol=least_squares(cost,np.r_[init,cams0.ravel()],x_scale='jac',loss='linear',f_scale=1.62,max_nfev=75).x
    cost(sol,True)
    print(sol[:len(init)].round(4))
    return sol[:len(init)],sol[len(init):].reshape(-1,9)
def registry():
    p,mat=fit()
    result={}
    for c,(n,(size,_,marks)) in zip(mat,photos.items()):
        controls=np.array([feature(tag,p) for tag in marks])
        residual=project(controls,c,size)-np.array(list(marks.values()))
        wall=np.array([isinstance(a,tuple) and isinstance(a[1],int) for a in marks])
        rms=lambda r:round(float(np.sqrt(np.mean(np.sum(r*r,axis=1)))),3)
        result[n]=dict(key=n,**camera(c,size),frame=size,rms=rms(residual),points=len(marks),
                windows=int(wall.sum()),windowError=rms(residual[wall]))
    f=here/'monastery.json'
    f.write_text(json.dumps(dict(architecture=p.round(5).tolist(),frames=result),indent=2)+'\n')
if __name__=='__main__':registry()

