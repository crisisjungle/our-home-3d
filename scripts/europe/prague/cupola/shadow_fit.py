"""Afternoon sun at Malá Strana. V43 in original plate pixels.
Use displacement, not absolute position: the cap test remains held out.
The corners are soft on the red tile joints. Do not infer a capture time.
"""
import datetime,json,numpy as np
from scipy.optimize import least_squares
from distant import project,center,B156,HERE
from quad_fit import terrace
raw=np.array(json.loads((HERE.parents[3]/'web/europe/prague/cupola/quad.json').read_text())['stacks'])
q=terrace(43,raw)[0]
hoods=np.array([v[0] for v in B156])
def image43(points):
 return project(q,points,center(43))*np.array([6016/960,4016/641])
# Same front eave and roof plane as nave.js.
eave=hoods+[0,.370-.90824*.561*.133,-.083]
N=np.array([.02299,1,-.90824])
def shadow(S):
 return image43(eave-S*((.755-.90824*.561*.133+.90824*.133)/(N@S)))-image43(eave)
# Two regions of the plate. Left ends of the eaves, approximate
# corners of their shadows. Omit roofs hidden by the hip or a finial.
# Coordinates are offsets from 3020,3360 and 3800,2970 respectively.
fit=np.array([[2,692,190,534,228],[3,469,155,315,192],
              [7,488,149,324,183],[8,224,115,65,153]])
test=np.array([[1,932,233,764,268],[6,707,181,542,214]])
def delta(p,marks):
 return shadow(np.r_[-1,p])[marks[:,0]]-(marks[:,3:]-marks[:,1:3])
p=least_squares(lambda a:delta(a,fit).ravel(),[.14,-.03]).x
print('V43',np.r_[-1,p])
for g in [fit,test]:
 print('hoods',len(g),'shadow vector RMS px',np.round(np.mean(np.sum(delta(p,g)**2,axis=1))**.5,3))
# V156. Public photo record 2014-05-06 18:17:13, assuming CEST.
# Approximate equation of time, declination and local hour angle.
# Q1 and Q30 were exposed three minutes apart on 2015-05-02, Q2 in
# April 2007 and Q24 in September 2014. Use local time as recorded
# in EXIF. V132–134 are in CET. Summer plates are in CEST.
for k,d,t0 in [
    ('V185',(2017,8,10),7+15/60.),
    ('V72',(2015,8,23),9+58/60.),('V72b',(2015,8,23),11+11/60.),
    ('V157',(2018,4,26),12+49/60.),('V10',(2019,8,17),15+8/60.),
    ('V25',(2011,1,16),14+17/60.),('V25b',(2011,1,16),12+54/60.),
    ('V88',(2012,10,17),15+48/60.),
    ('V111',(2019,5,20),10+34/60+24/3600),('V112',(2019,5,20),10+35/60+56/3600),
    ('V132',(2010,1,13),11+40/60),('V133',(2010,1,13),11+41/60),('V134',(2010,1,13),11+46/60),
    ('V156',(2014,5,6),18+17/60.+13/3600),
    ('Q1/Q30',(2015,5,2),15+43.5/60.),('Q2',(2007,4,12),12+53/60.),('Q24',(2014,9,3),16.5)]:
 D=datetime.date(*d).timetuple().tm_yday
 t=np.deg2rad(360*(D-81)/364)
 eot=9.87*np.sin(2*t)-7.53*np.cos(t)-1.5*np.sin(t)
 ha=np.deg2rad((t0+((14.402-(15 if d[1]==1 else 30))*4+eot)/60-12)*15)
 dec=np.deg2rad(23.45*np.sin(2*np.pi*(D+284)/365))
 lat=np.deg2rad(50.088)
 C,S=np.cos,np.sin
 print(k,-C(dec)*S(ha),S(dec)*S(lat)+C(dec)*C(lat)*C(ha),C(dec)*S(lat)*C(ha)-S(dec)*C(lat))
