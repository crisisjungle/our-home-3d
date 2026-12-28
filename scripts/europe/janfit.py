"""Three-view registration of the Nepomuk stone support by Jan B. Mathey.

Lengths are in metres. Image coordinates are manual picks from:
  Agnija Fedukovičiūtė, File:21.socha sv. Jana Nepomuckého.jpg, at 500 px.
  GHMP, Jana Křemenáková (2018), pp. 9, 10, rendered with pdftoppm
  -scale-to 1360 and cropped to [163,187,782,1077]. No reproduction.
  https://www.ghmp.cz/wp-content/uploads/2022/07/priloha-c-1-podstavec-sochy-svateho-jana-nepomuckeho.pdf
The published 2.50 m for the bronze including its platform sets the scale
(Prague City Tourism https://prague.eu/en/objevujte/charles-bridge-karluv-most/).
The silhouette of the halo is not treatable as a measured point.
"""
import numpy as np
from scipy.optimize import least_squares

# Front, right and left photographs. Mirror each side on the left view.
front={'corner':(432,613),'corner2':(36,613),'cstep':(315,617),
       'cstep2':(148,616),'crest':(327,338),'crest2':(141,338),'arch':(290,572),'arch2':(176,573),
       'sleeve':(401,573),'sleeve2':(66,573),'scroll':(394,432),'scroll2':(74,432),
       'stone':(236,331),'star':(247,58),'arm':(288,378),'arm2':(182,377),
       'ins1':(193,451),'ins2':(273,451),'ins3':(190,552),'ins4':(274,552),
       'left1':(93,455),'left2':(168,455),'left3':(85,553),'left4':(166,553),
       'right1':(300,455),'right2':(376,455),'right3':(303,553),'right4':(384,553)}
right={'corner':(309,740),'rear':(559,714),'corner2':(58,634),'cstep':(174,699),'cstep2':(82,660),
       'crest':(197,118),'crest2':(61,205),'rearTop':(450,155),'arch':(194,617),
       'sleeve':(330,643),'rearBase':(503,625),'scroll':(321,302),'scroll2':(91,381),'rearScroll':(501,312),
       'arm':(190,216),'arm2':(124,258),
       'ins1':(138,397),'ins2':(188,386),'ins3':(138,566),'ins4':(191,577),
       'right1':(243,381),'right2':(311,368),'right3':(246,581),'right4':(318,595)}
left={'corner':(355,804),'rear':(65,775),'cstep':(498,736),'cstep2':(578,683),
      'crest':(449,96),'crest2':(582,205),'rearTop':(167,158),'arch':(464,651),
      'sleeve':(325,678),'rearBase':(136,671),'scroll':(308,302),'scroll2':(553,393),'rearScroll':(119,331),
      'arm':(451,217),'arm2':(516,265),
      'ins1':(511,409),'ins2':(464,397),'ins3':(518,589),'ins4':(468,600),
      'right1':(408,393),'right2':(328,377),'right3':(415,611),'right4':(336,625)}
def points(v):
    H,X,Z,C,A,K,SH,W,p,step,CW,CH,F0,FH,FW,L0,LH,LW,U,R=v
    m={'corner':(X,0,Z),'rear':(X,0,-Z),'cstep':(C,0,A),'crest':(K,H,R),
       'rearTop':(K,H,-R),'sleeve':(W,step,p),'rearBase':(W,step,-p),
       'arch':(CW,step,CH),'arm':(CW,H-.25,CH),'scroll':(W+.045,SH,p+.045),
       'rearScroll':(W+.045,SH,-p-.045),'stone':(0,H+.036,.277),'star':(0,H+2.5,0)}
    for name in ['corner','cstep','crest','sleeve','scroll','arch','arm']:
        x,y,z=m[name]
        m[name+'2']=(-x,y,z)
    for tag,y,h,w,z,x in [('ins',F0,FH,FW,CH,0),('left',L0,LH,LW,p,-U),('right',L0,LH,LW,p,U)]:
        for j,(s,k) in enumerate([(-1,1),(1,1),(-1,0),(1,0)]):
            m[tag+str(j+1)]=(x+w*s/2,y+k*h,z)
    return m
def uv(P,c,w,h):
    yaw,D,eye,aim,pan,tilt,f=c
    x,y,z=P.T
    u=np.cos(yaw)*x-np.sin(yaw)*z
    v=y-eye
    d=D-(np.sin(yaw)*x+np.cos(yaw)*z)
    u,d=u*np.cos(pan)+d*np.sin(pan),d*np.cos(pan)-u*np.sin(pan)
    v,d=v*np.cos(aim)-d*np.sin(aim),d*np.cos(aim)+v*np.sin(aim)
    return np.column_stack([w/2+f*(u*np.cos(tilt)-v*np.sin(tilt))/d,h/2-f*(u*np.sin(tilt)+v*np.cos(tilt))/d])
x0=[2.03,1.36,.52,.59,.63,.70,1.27,1.18,.354,.245,.40,.446,.39,.705,.575,.39,.68,.55,.781,.43]
p0=[[-.02,5,.63,.255,-.024,0,671],[1.07,2.81,.57,.089,-.01,0,765],[-1.,2.76,.6,.087,.01,0,791]]
def diff(x,report=False):
    m=points(x[:20]);r=[]
    for i,(data,cam) in enumerate(zip((front,right,left),x[20:].reshape(3,7))):
        P=np.array([m[name] for name in data])
        if i==2:P[:,0]*=-1
        Y=uv(P,cam,*((500,691) if i==0 else (619,890)))
        dr=Y-np.array(list(data.values()))
        if report:print('median error',np.median(np.linalg.norm(dr,axis=1)),np.round(cam,3),
                         [(k,np.round(d,1).tolist()) for k,d in zip(data,dr) if np.linalg.norm(d)>12])
        r.extend(dr.flatten()/(1.6 if i==0 else 3.4))
        r.extend([(cam[2]-.57)/.22,(cam[5])/.04])
    r.extend((x[:20]-x0)/np.array([.40,.36,.18,.16,.15,.19,.25,.28,.15,.08,.11,.15,.14,.17,.14,.15,.17,.15,.20,.1]))
    # Right and left conservation images have a common lens.
    r.append((x[-1]-x[-8])/80)
    return r
if __name__=='__main__':
    res=least_squares(diff,np.r_[x0,np.ravel(p0)],loss='soft_l1',f_scale=1.8,x_scale='jac',max_nfev=500)
    diff(res.x,True)
    print(np.round(res.x[:20],4))
