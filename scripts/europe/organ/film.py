"""Virtual Tours TV. Hand-picked edges at 34:44 (1107 x 623).
The times are navigable in the source film. No video pixels are stored.
One church frame, X east from inside of the west doors, Z positive south.
"""
from survey import *
a=.7757
trans=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
def window(x,y,d=0):
    return np.array([144.475,5.699661,14.264])+trans@np.array([-x,y,-d])

# Lower points of the four case posts. The last two entries are kept out
# of the lens fit. The lower glazing corners are slightly cut by the reveal.
def marks():
    A=np.array([[121.60+i*7.78/3,5.4,11.528] for i in [-1.5,-.5,.5,1.5]])
    B=np.array([[125.49,8.843,11.54],[124.25,9.36,11.56],
            window(-4.65,.05),window(4.61,.05),
            [117.49,3.29,9.89],[119.53,3.29,9.89],
            [119.539,4.79,9.883],[122.13,4.79,9.883],[124.082,4.79,9.883]])
    uv=np.array([[271,217],[336,326],[382,402],[410,452],
              [427,255],[419,211],[498,620],[693,593],
              [0,463],[106,537],[130,365],[213,441],[265,478]])
    return np.vstack([A,B]),uv

def solve():
    xyz,uv=marks()
    m=np.array([106,1.62,15.,-1.57,.414,.0,970,553.5,311.5,0.0])
    s=[4.,.055,1.5,.13,.093,.013,44.,18.,14.,.038]
    fit=np.array([0,1,2,3,4,6,7,10])
    def cost(p):
        e=(project(p,xyz)-uv)[fit]
        return np.r_[(p-m)/s,(e/4.6).ravel()]
    p=least_squares(cost,m,x_scale='jac',loss='soft_l1',f_scale=1.53).x
    return p

def write():
    p=solve()
    xyz,uv=marks()
    e=np.linalg.norm(project(p,xyz)-uv,axis=1)
    look=rays(p,[[553.5,311.5]])[0]
    cam=dict(eye=p[:3].round(5).tolist(),target=(p[:3]+15*look).round(5).tolist(),
        fov=round(2*np.degrees(np.arctan(311.5/p[6])),6))
    report=dict(time="34:44",fit=p.round(8).tolist(),camera=cam)
    (here/'film.json').write_text(json.dumps(report,indent=2)+'\n')
    print('fit',e[[0,1,2,3,4,6,7,10]].round(2),'screen',e[[9,11,12]].round(2))

if __name__=='__main__':write()
