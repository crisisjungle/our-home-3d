"""Check neighbouring OSM lamp heads against four Týn plates.
Run after school.py. Digitising at 3840 px normalised width allows
an estimate of the six hanging arm endpoints, even with overlaps.
"""
import numpy as np, json
from scipy.optimize import least_squares
from pathlib import Path
M=json.loads((Path(__file__).parent/'school.json').read_text())
positions={3:[747.26,7.78718,-111.38],4:[742.21,7.41578,-126.66]}
# The central two globes are hidden behind the outer pairs in loft.
rows=[
 (3,'sn5',[3405,3463,3501,3562,3600,3662],2003.,39.2),
 (3,'sn4',[3234,3271,3305,3351,3379,3415],2075.8,26.8),
 (3,'side',[3184,3237,3272,3330,3365,3421],2203.,39.),
 (4,'sn5',[628,682,719,772,804,856],2066.,33.9),
 (4,'sn4',[1003,1039,1069,1116,1145,1203],2113.,31.2),
 (4,'side',[825,856,900,925,971,1007],2221.5,30.)]
def project(frame,p):
    f=M[frame]
    eye=np.array(f['eye'])
    d=np.array(f['target'])-eye;d/=np.linalg.norm(d)
    r=np.cross(d,f['up']);r/=np.linalg.norm(r)
    up=np.cross(r,d)
    X=(p-eye)@np.array([r,-up,d]).T
    focal=.5*3840*f['h']/f['w']/np.tan(np.deg2rad(.5*f['fov']))
    return X[...,:2]/X[...,2:]*focal+np.r_[1920.,1920.*f['h']/f['w']],focal/X[...,2]
def estimate(parameters,row):
    n,f,x,y,r=row
    length,diameter,a,b,dy=parameters
    angle=a if n==3 else b
    post=np.array(positions[n])+[0.,dy,0.]
    theta=angle+np.arange(6)*np.pi/3
    P=post+np.column_stack([np.cos(theta),np.zeros(6),np.sin(theta)])*length
    pix,scale=project(f,P)
    return pix[np.argsort(pix[:,0])],diameter*.5*scale.mean()
def error(parameters,report=False):
    res=[]
    for row in rows:
        p,r=estimate(parameters,row)
        centre=p.mean(0);x=np.array(row[2])
        if report: print(row[0],row[1],np.round(p[:,0],1),np.round(centre,1),round(float(r),1))
        res.extend((p[:,0]-centre[0])-(x-np.mean(x)))
        res.extend([centre[1]-row[3],(r-row[4])*2])
    return np.array(res)
def run():
    fit=lambda a,b:least_squares(error,[.677,.451,a,b,4.101],loss='soft_l1',f_scale=4.)
    r=min((fit(x,y) for x in np.arange(5)*.21 for y in np.arange(5)*.21),key=lambda z:z.cost)
    print('fit',r.x.round(5))
    e=error(r.x,True)
    print('baseline',np.median(abs(error([.661,.442,.294,.294,4.572]))),'now',np.median(abs(e)))
if __name__=='__main__':run()
