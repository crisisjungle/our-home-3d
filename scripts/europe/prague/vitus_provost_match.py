"""Register the entrance, eaves and corner of Staré proboštství.

Survey Y is ground-relative to the city's river datum. Probe the 2023
photogrammetry in the exact frame of the 2009 municipal footprint.
"""
import numpy as np
import cv2
from scipy.optimize import least_squares
from vitus_provost_ipr import ABCD,BASE,BOX
from vitus_west_art import HERE,json
from vitus_west_match import project,rotation
MEDIA=json.loads((HERE/'vitus_provost_media.json').read_text())

def stairs():
    # The 3D textured mesh is smooth at these stairs. Fit the circular
    # envelope independently of the number and position of visible treads.
    img=np.load(BASE/'provTopY.npy')
    x0,z0,step,_,_=BOX
    axis=ABCD[1]-ABCD[0]
    axis/=np.linalg.norm(axis)
    lateral=np.array([-axis[1],axis[0]])
    v,u=np.mgrid[.24:4.6:.075,5.2:18.6:.08]
    xy=ABCD[0]+u[...,None]*axis+v[...,None]*lateral
    y=cv2.remap(img,np.float32((xy-[x0,z0])/step-.5),None,cv2.INTER_LINEAR)
    keep=(y<74.23)&(y>72.50)
    u,v,y=u[keep],v[keep],y[keep]
    def error(p):
        center,setback,radius,h,rise,run=p
        d=np.hypot(u-center,v+setback)
        return h+rise*np.clip((radius-d)/run,0.,1.)-y
    res=least_squares(error,[11.95,3.24,6.65,72.67,1.42,3.23],loss='soft_l1',f_scale=.065)
    print('Entrance envelope',np.round(res.x,4),'RMS',np.mean(res.fun**2)**.5)
    return res.x



A,B,C,D=ABCD
def pt(a,y):
    return [a[0],y,a[1]]

def coord(u,v,h):
    return [-838+u*.05,h,-453+v*.05]

def face(a,b,u,h,d=0):
    ax=(b-a)/np.linalg.norm(b-a)
    return pt(a+ax*u+d*np.array([-ax[1],ax[0]]),h)

def west(u,h,d=0):
    return face(A,B,u,h,d)

def south(u,h,d=0):
    return face(B,C,u,h,d)


# Silhouette of St Vitus's south tower and the court obelisk are separate
# IPR landmarks. Keep the western doorway just inside the courtyard wall.
CROWN=[-788.2,165.88,-461.7]
OBELISK=[-817.12,72.21,-416.30]
HIGH1=coord(217,259,89.72)
HIGH2=coord(366,364,94.26)
HIGH3=coord(438,265,92.31)
HIGH4=coord(489,341,93.22)
RIDGE=[coord(174,201,88.17),coord(224,323,88.13),coord(342,380,93.08),coord(442,339,92.99)]
F,G=coord(220,107,85.74),coord(263,211,85.74)
HIP=[pt(k,85.74)for k in ABCD]

# The large stack obscures the near end of the central ridge in M72.
# Register the three other ridge nodes and all four chimney tops.
M72=list(zip(HIP+[F,G,RIDGE[0],RIDGE[1],RIDGE[3],HIGH1,HIGH2,HIGH3,HIGH4],
             np.array([[825,13],[59,101],[27,740],[731,590],[863,201],[676,217],[728,54],[515,85],
                       [315,268],[610,60],[308,114],[452,311],[263,346]])+[275,160]))
M11=list(zip([pt(A,72.72),pt(B,72.74),pt(A,84.94),pt(B,84.94),west(11.856,74.19),west(11.856,72.79,3.44),
              CROWN,HIGH2,west(11.8559,78.71,.20),west(11.856,82.23,.14),west(11.856,84.03,.14)],
             [[104,1130],[1105,1119],[111,627],[1083,618],[590,1061],[583,1167],[500,112],[671,518],
              [591,882],[591,744],[591,672]]))
M0=list(zip([pt(A,72.72),pt(B,72.74),pt(C,72.30),pt(A,84.94),pt(B,84.94),pt(C,84.94),
             west(11.856,74.19),west(11.856,78.71,.15),RIDGE[2],HIGH2,HIGH4,
             west(2.49,78.67,.1),west(21.46,78.67,.1),south(3.43,78.70,.12),south(18.11,78.70,.12),
             OBELISK, np.array(OBELISK)+[0,1.27,0]],
            [[314,746],[637,760],[1157,745],[323,436],[626,284],[1111,365],[439,701],[433,570],[654,154],[690,132],[845,184],
             [343,599],[586,537],[725,531],[1083,562],[1044,796],[1042,746]]))
CAMERAS={
    'm11':((1200,1200),M11,[-843.47,74.37,-427.,2.75,.05,0.,684.,1051.],[.32,.15,1.6,.13,.11,.022,80.,46.]),
    'm72':((1920,1277),M72,[-791.,130.8,-455.,-.54,-.9,.0,1790.,638.5],[4.,.64,4.,.24,.24,.21,136.,36.]),
    'm0':((1200,900),M0,[-828.15,74.15,-391.23,1.78,.24,0.,1120.,450.],[.41,.17,1.5,.22,.16,.037,166.,52.]),
}

def solve(key,inspection=True):
    size,rows,prior,sigma=CAMERAS[key]
    q0=np.array(prior)
    p,t=map(np.asarray,zip(*rows))
    def err(q):
        return project(q,size,p)-t
    def fn(q):
        return np.r_[err(q).ravel()/4,(q-q0)/sigma]
    q=least_squares(fn,q0,loss='soft_l1',f_scale=2.).x
    if key=='m72' and inspection:
        # A merged part of the gallery in the municipal mesh intersects
        # the ray for the unconstrained perspective camera. Keep that fit
        # for deriving the tiles. Move the viewing eye just past the outer
        # parapet and adjust focal length for a stationary inspection.
        prior=q.copy()
        prior[:3]+=rotation(q)[2]*2.58
        prior[6]*=.95
        q=least_squares(lambda v:np.r_[err(v).ravel()/4,
          (v-prior)/[.034,.034,.034,.015,.015,.02,78,25]],prior).x
    rms=np.mean((err(q)**2).sum(axis=1))**.5
    print(key,np.round(q,4),'RMS',round(rms,3))
    print(np.round(err(q),1).tolist())
    return q,rms


# M56 is an independent, unobstructed photograph of the entire stair
# fan. Keep the 12 circles fixed at the IPR fit. The front of a projected
# arc is not the same as the centre of a projected doorway. For each
# course retain the intersection at x=1274 and the visible left spring.
STEP_XY=np.array([[298,1086],[365,1062],[432,1034],[473,1001],[532,978],[592,951],
                  [650,923],[713,901],[787,876],[854,850],[932,823],[1029,796]])
STEP_Y=np.array([1250,1188,1131,1078,1032,991,953,918,885,853,825,797])-5


def step_arc(i,t):
    r=6.8315-i*.2865
    a=np.arccos(3.3697/r)*t
    u=11.8559+r*np.sin(a)
    d=r*np.cos(a)-3.3697
    axis=(B-A)/np.linalg.norm(B-A)
    y=72.748+(i+1)*.1234
    return np.stack((A[0]+axis[0]*u-axis[1]*d,np.full_like(u,y),
                     A[1]+axis[1]*u+axis[0]*d),axis=-1)


def fit_front():
    size=(1920,1282)
    def carving(x,y,d):
        return west(11.864+(x-201)*.00807,74.229+(609-y)*.00794,d)
    references=[carving(201,49,.315),carving(22,130,.304),carving(375,130,.304),
                carving(49,607,.13),carving(354,607,.13),west(10.324,75.114,.241)]
    pixels=[[1261,109],[1040,221],[1493,220],[1084,791],[1434,791],[1054,647]]
    fixed=np.vstack([references,step_arc(np.arange(12),-1)])
    target=np.vstack([pixels,STEP_XY])
    arcs=step_arc(np.arange(12)[:,None],np.linspace(-.68,.69,64))
    prior=np.r_[west(9.8,74.59,9.31),2.743,.01,0.,1393.,650.]
    sigma=np.r_[1.7,.28,1.7,.08,.13,.017,115.,90.]
    def err(q):
        ys=[np.interp(1274,*xy.T)for xy in project(q,size,arcs)]
        return np.r_[(project(q,size,fixed)-target).ravel(),ys-STEP_Y]
    q=least_squares(lambda v:np.r_[err(v)/6.,(v-prior)/sigma],prior,
                    loss='soft_l1',f_scale=1.23).x
    residual=err(q)
    print('M56, centre-line height RMS',np.mean(residual[-12:]**2)**.5)
    return q,(np.sum(residual**2)/30)**.5


def export():
    result={}
    for key,((w,h),rows,*_)in {**CAMERAS,'m56':((1920,1282),range(30))}.items():
        q,rms=fit_front() if key=='m56' else solve(key)
        m=rotation(q)
        result[key]=dict(w=w,h=h,n=len(rows),rms=round(rms,2),
            eye=list(np.round(q[:3],7)),target=list(np.round(q[:3]+m[2]*18,7)),
            up=list(np.round(-m[1],8)),shift=round(1.-2*q[7]/h,8),
            fov=round(np.degrees(2*np.arctan(.5*h/q[6])),7),
            photo={k:MEDIA[key][k] for k in ('file','source','author','license')})
    (HERE/'vitusProvost.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    stairs()
    export()
