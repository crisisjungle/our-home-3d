"""Project northern 5th bay in the Milan Duomo. Arc centres in a
9.6m grid. Recover a camera from the frame of the wall first, then
use the local floor centres. Distances on the floor are NOT to be reused
as independent measurements of the original pitch."""
import numpy as np
from scipy.optimize import least_squares
data=[]
def wall(x,y,z,u,v,w=1):
    data.append([x,y,z,u,v,w])
def floor(x,z,u,v,w=1):
    # Image bottom strip at 1540px wide, origin y=1190 at width 1920
    wall(x,0,z,u*694/1540,v*694/1540+1190*694/1920,w)
wall(0,0,0,371,451)
wall(-4.8,0,1.392,142,463,.45)
wall(4.8,0,1.392,602,466,.45)
wall(-4.8,1.242,.915,141,394,.81)
wall(4.8,1.242,.915,594,396,.81)
wall(-3.11,.0,.28,229,452,.81)
wall(3.11,0,.28,529,454,.81)
wall(-2.84,4.55,.18,246,245)
wall(2.84,4.55,.18,505,245)
wall(0,5.372,-.511,372,198)
wall(0,4.36,.56,371,245)
for i,u in enumerate([328,416]):wall((i-.5)*2.17,5.372,-.511,u,198,.7)
for i,(u,v) in enumerate([(299,453),(442,453)]):wall((i-.5)*3.17,0,.76,u,v,.71)
# Local application coordinates: +X east, +Z south (from the wall).
for j,(x,y) in enumerate([(422,65),(622,69),(830,72),(1043,73),(1255,77)]):floor(1.8*(j-2),1.2,x,y,.81)
for j,(x,y) in enumerate([(318,111),(569,115),(826,120),(1094,122),(1369,126)]):floor(1.8*(j-2),3,x,y)
for j,(x,y) in enumerate([(187,177),(498,186),(826,194)]):floor(1.8*(j-2),4.8,x,y,.65)
for j,(x,y) in enumerate([(488,87),(711,90),(946,93),(1178,95)]):floor(1.8*(j-1.5),2.1,x,y,.8)
for j,(x,y) in enumerate([(392,144),(678,151),(974,154),(1277,161)]):floor(1.8*(j-1.5),3.9,x,y,.79)
A=np.array(data)
def project(x):
    ex,ey,ez,yr,pi,ro,f=x
    k=np.array([ex,ey,ez])
    R=np.array([np.cos(yr),0,np.sin(yr)])
    V=np.array([np.sin(yr)*np.cos(pi),np.sin(pi),-np.cos(yr)*np.cos(pi)])
    T=np.cross(R,V)
    B=np.array([np.cos(ro)*R-np.sin(ro)*T,-np.sin(ro)*R-np.cos(ro)*T,V])
    M=((A[:,:3]-k)@B.T)
    P=M[:,:2]/M[:,2:]*f+[347,260.25]
    return P,(P-A[:,3:5])*A[:,5:],k,V,-B[1],B
def cost(x):
    P,w,*_=project(x)
    return np.r_[w.flatten(),(x[1]-1.67)*42,(x[6]-481)/4,x[5]*54]
fit=least_squares(cost,np.array([-.21,1.52,12,-.04,.235,0,520]),bounds=([-4,1,6,-.4,.12,-.2,301],[4,1.817,20,.4,.51,.2,1000]))
x=fit.x
P,w,eye,V,T,B=project(x)
O=np.array([44.8,0.,-28.8])
print(np.round(x,5))
print('residual px',np.sqrt(np.mean(np.sum((P-A[:,3:5])**2,axis=1))).round(3),np.sqrt(np.mean(np.sum((P[15:]-A[15:,3:5])**2,axis=1))).round(3))
print('camera',np.round(eye+O,5),np.round(eye+O+10*V,5),np.round(T,5),np.rad2deg(2*np.arctan(260.25/x[6])))
print(np.round(np.column_stack([A[:,3:5],P,P-A[:,3:5]]),1))
