"""Praha 1, čp. 35/21. Register the restored roof of Malostranská beseda.

Neither LoD2 nor the orthophoto resolves all three lanterns. The 2023
mesh supplies the central cupola, two roof axes and the surveyed courses.
Two photographs from opposite ends of the frontage constrain their height
and the two smaller gables independently of the tracks in the foreground.
"""
from mala_ipr import *
from mala_match import rotation,project
from mala_terrain import patch
from scipy.optimize import least_squares
import json
from functools import lru_cache
from pathlib import Path
B=F['B']
# Public ZPS pier edges on the colonnade, in metres along the frontage.
OPEN=np.array([[1.94,5.88],[6.78,10.76],[11.82,16.11],[17.16,21.39],[22.45,26.24],[27.27,31.10]])
AX=OPEN.mean(axis=1)
POST=np.r_[.49,(OPEN[:-1,1]+OPEN[1:,0])*.5,31.967]
SIZE={'b22':(1920,2877),'b32':(1920,2348)}
# Images measured at 675 px wide (B32), 771 px high (B22).
PIX={
'b32':{
 'arch':[(190,626),(301,628),(401,629),(494,631),(565,632),(625,631)],
 'low':[(190,581),(298,587),(401,591),(493,594),(560,596),(627,597)],
 'high':[(193,440),(300,455),(399,470),(491,481),(550,488),(620,496)],
 'corn':[(92,320),(242,351),(349,371),(442,387),(517,400),(590,413),(658,426)],
 'waist':[(87,447),(240,466),(349,480),(441,491),(517,500),(592,508),(658,514)],
 'left':[74,753],
 'ball':[(148.5,99),(396,87.5),(589,243)],
 'gable':[(302,222),(530,284)],
 'outer':[(146,297),(431,356),(621,400)],
},
'b22':{
 'arch':[(782,660),(819,659),(858,654),(914,648),(979,644),(1061,636)],
 'low':[(784,629),(819,624),(859,617),(916,609),(981,598),(1064,585)],
 'high':[(784,556),(819,544),(862,527),(916,506),(985,480),(1064,453)],
 'corn':[(760,498),(794,478),(833,458),(884,433),(944,401),(1018,360),(1131,282)],
 'waist':[(761,567),(794,554),(845,539),(887,522),(942,504),(1019,478),(1129,443)],
 'right':(1147,761),
 'ball':[(803,330),(923,118),(1122,20)],
 'gable':[(827,351),(979,227)],
 'outer':[(798,466),(889,406),(1097,280)]
}}
X0={
 'b32':[-511.,11.61,-227.,3.81,.11,-.015,2215.,1611.,0.],
 'b22':[-501.4,12.04,-175.,2.09,0.,0.,2111.,2205.,0.]}
def photo(key):
    return cv2.imread(str(TEMP/'refs'/f'{key}-1920.jpg'))

@lru_cache
def street():
    paths=[]
    for (x,z),(u,v),(a,b),(c,d),rise in [
      ((1548,1180),(1478,2100),(92,2364),(1638,2777),.0),
      ((1624,1248),(1594,1641),(360,2337),(1685,2555),.0),
      ((1429,1336),(1408,2050),(12,2608),(430,2874),.0)]:
        X=np.array([x*.05-572,z*.05-259]);V=np.array([u*.05-572,v*.05-259])
        if rise==0 and x==1429:X,V=np.array([-500.55,-173.55]),np.array([-501.77,-157.14])
        slope=(V-X)/(V[1]-X[1])
        z0=np.linspace(-191.6,-177.3,5) if x!=1429 else np.linspace(-180.3,-176.2,4)
        xz=X+(z0-X[1])[:,None]*slope
        xyz=np.c_[xz[:,0],patch().sample(xz)+rise,xz[:,1]]
        paths.append((xyz,np.linspace([a,b],[c,d],6)))
    return paths

def camera(p,key,xyz):
    return project(p,SIZE[key],xyz)+[p[8],0.]
def obs(key):
    k=675/1920. if key=='b32'else 771/2360.
    return {a:(np.array(v)-np.array([675. if key=='b22'else 0.,0.]))/k for a,v in PIX[key].items()}
def initial():
    return np.array([1.78,16.45,30.36,-2.31,-2.88,-2.12,38.89,45.16,38.98,33.22,33.27,26.39,21.09])
def controls(q):
    pos={}
    for key,y,d in [('arch',14.413,-.407),('low',16.17,-.336),('high',21.96,-.331)]:
        pos[key]=np.stack([B(u,y,d)for u in AX])
    for key,y,d in [('corn',q[11],.327),('waist',q[12],.21)]:
        pos[key]=np.stack([B(u,y,d)for u in POST])
    pos['left']=B(0,9.42,.015)
    pos['right']=B(32.35,9.774,.01)
    pos['ball']=np.stack([B(q[i],q[6+i],q[3+i])for i in range(3)])
    pos['gable']=np.stack([B(u,y,-.367) for u,y in zip([9.07,23.72],q[9:11])])
    pos['outer']=np.stack([B(q[i],27.783,-.035)for i in range(3)])
    return pos
def errors(p,k,q):
    pos=controls(q)
    return {m:camera(p,k,pos[m])-v for m,v in obs(k).items()}

@lru_cache
def solve(verbose=False):
    q0=initial()
    sigma=[.23,.16,.136,.29,.135,.17,.36,.28,.25,.21,.21,.075,.116]
    def obj(x):
        q=x[:len(q0)]
        residual=list((q-q0)/sigma)
        for i,k in enumerate(PIX):
            p=x[len(q0)+i*9:len(q0)+i*9+9]
            residual.extend((p-X0[k])/[9,.22,12,.41,.12,.036,372,324,96])
            if k=='b22':
                for xyz,uv in street():
                    screen=camera(p,k,xyz)
                    q0x=uv[-1]-uv[0]
                    tangent=q0x/np.linalg.norm(q0x)
                    residual.extend((screen-uv[0])@np.array([tangent[1],-tangent[0]])/20.)
            for key,e in errors(p,k,q).items():
                tol=32 if key in ['right','left','outer']else 14 if key in ['waist','corn']else 9.
                residual.extend((e/tol).ravel())
        return residual
    z=least_squares(obj,np.r_[q0,*list(X0.values())],loss='soft_l1',f_scale=1.31).x
    q=z[:len(q0)]
    cams={k:z[len(q0)+i*9:len(q0)+i*9+9]for i,k in enumerate(PIX)}
    if verbose:
        print(q.round(5))
        for k,p in cams.items():
            print(k,p.round(5),round(float(p[1]-patch().sample(p[[0,2]])),3))
            e=errors(p,k,q)
            for m,delta in e.items():print(m,np.rint(delta).astype(int).ravel())
            raw=photo(k)
            for key,arr in controls(q).items():
                for xy in np.atleast_2d(camera(p,k,arr)):
                    cv2.circle(raw,np.int32(xy),6,(32,188,244),-1)
            cv2.imwrite(str(TEMP/f'fit{k}.jpg'),raw,[1,95])
    return cams,q

if __name__=='__main__':solve(True)
