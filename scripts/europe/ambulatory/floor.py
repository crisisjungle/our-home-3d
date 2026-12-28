#!/usr/bin/env python3
"""Estimate the two wall-column sections and the north inlay repeat.

Roberto Arsuffi's 30 Nov 2021 wall views (see inside/ambulatory/CREDITS.txt).
Observations native 1024 x 768. Both cameras are solved looking toward
d=0, with +d toward the nave, x east from 126.4, y up. The south
camera uses the mirrored image coordinate. The scale uses pl. XXVI's
profile as a prior, NOT surveyed coordinates. The first lobe's depth and
the actual moulding heights are correlated with f, distance and pitch.
"""
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

def projector(par,side):
    x,y,z,yaw,pitch,roll,f,ox,oy,ds,scale=par
    R=Rotation.from_euler('YXZ',[yaw,pitch,roll]).as_matrix()
    def fn(a):
        q=(np.array(a)-np.r_[x,y,z])@R
        uv=q[:,:2]/(-q[:,2:])*[f,-f]
        return (uv+np.r_[ox,oy])*[side,1]+[512,384]
    fn.R=R
    return fn

def start(side):
    return ([5.24,1.617,6.259,.685,.081,.018,692.,0,0,.395,1.] if side==1 else
        [4.188,1.557,4.185,.602,.025,.022,764.,0,0,.392,1.])
def points(p):
    off=p[9]
    size=p[10]
    pos=[]
    for k in range(3):
        for y,r in [[0,142],[15,142],[34,141],[72,125],[95,108],[223,108]]:
            a=np.radians(45*k)
            R=size*r/79.7
            pos.append([R*np.sin(a),y/79.7,R*np.cos(a)-off])
    return np.array(pos)

reads={}

def unproject(p,side,uv,panel=.065):
    fn=projector(p,side)
    a=(np.asarray(uv)-[512.,384.])*[side,1]-p[7:9]
    r=np.c_[a/[p[6],-p[6]],-np.ones(len(uv))]@fn.R.T
    return (p[:3]+(panel-p[2])*r/r[:,2:])[:,:2]

def solve(side):
    base=np.float64(start(side))
    ref,vp,plate=reads[side]
    ref=np.float64(ref)
    def residual(p):
        fn=projector(p,side)
        g=fn(points(p))-ref
        uv=unproject(p,side,plate)
        x,y=uv.T
        arcs=np.r_[x[1]-x[2],x[0]-x[3],y[1]-y[0],y[2]-y[3]]/.037
        w=[1.42,1.23,1.,1.02,.87,2.05]
        return np.r_[((p-base)/[2,.195,2,.222,.121,.024,55,20,36,.167,.066]), (g/np.outer(np.tile(w,3),[8.,5.])).ravel(),*((fn([[-1e6,0,0]])-vp)/[170,35]),arcs]
    p=least_squares(residual,base,x_scale='jac',loss='soft_l1',f_scale=1.5).x
    return p



xlines={1:[[550,227,752,164],[532,237,752,168],[534,448,769,440],[784,515,981,524],[775,345,1019,320],[772,411,1011,399],[773,247,1016,207],[778,205,1015,142],[654,459,768,460],[567,655,843,719]],-1:[[93,35,497,133],[122,501,466,482],[122,609,465,564],[0,439,118,436],[0,349,184,358],[0,261,178,281],[434,366,615,375],[4,179,180,200],[417,796,553,747],[186,468,428,457]]}
def wall_lines(fn,side):
    x,y,u,v=np.transpose(xlines[side])
    a,b=fn([[-1.e6,0,0]])[0]
    return ((b-y)*(u-x)/(a-x)+y-v)

reads[1]=([[336,655],[336,634],[338,604],[353,540],[361,506],[360,307],[438,664],[439,639],[439,610],[441,545],[441,507],[441,310],[548,655],[548,632],[548,602],[535,538],[528,507],[527,299]],
[[-341.,459.]],[[532,239],[752,165],[764,436],[534,443]])
reads[-1]=([[952,753],[947,720],[940,679],[912,590],[890,539],[878,235],
[784,771],[783,737],[780,699],[772,602],[769,548],[757,237],
[638,752],[636,724],[641,685],[656,599],[672,546],[664,234]],
[[1581.,411.]],[[182,72],[430,125],[430,459],[180,469]])
def horizon_gap(p,side,u):
    fn=projector(p,side)
    x,y=fn([[0,0,0]])[0]
    a,b=fn([[-1e6,0,0]])[0]
    return y+(b-y)*(u-x)/(a-x)

def south_col(n):
    side=-1
    base=np.float64(start(side));base[9:]=n[9:11]
    ref,vp,plate=reads[side]
    ref=np.float64(ref)
    def residual(p):
        fn=projector(p,side)
        g=fn(points(p))-ref
        uv=unproject(p,side,plate,.065)
        x,y=uv.T
        arcs=np.r_[x[1]-x[2],x[0]-x[3],y[1]-y[0],y[2]-y[3],(x[0]-x[1])-.667*(y[0]-y[3])]/.032
        w=[1.66,1.16,.972,1.13,1.13,2.4]
        return np.r_[((p-base)/[2,.165,2,.31,.11,.025,52,24,45,.112,.039]), (g/np.outer(np.tile(w,3),[11.,6.])).ravel(),*((fn([[-1e6,0,0]])-vp)/[148,41]),arcs,wall_lines(fn,-1)/6.,(horizon_gap(p,-1,561)-741)/2.7]
    return least_squares(residual,base,x_scale='jac',loss='soft_l1',f_scale=1.5).x

nEvidence=np.array([[430,670],[204,723],[615,721],[408,722],[360,691],[486,692],[267,653],[148,680],[10,708],[96,648]])
def north_with_grid():
    side=1
    base=np.float64(start(side));base[10]=.69
    ref,vp,plate=reads[side]
    ref=np.float64(ref)
    def residual(v):
        p=v[:11]
        fn=projector(p,side)
        g=fn(points(p))-ref
        uv=unproject(p,side,plate,.169)
        x,y=uv.T
        arcs=np.r_[x[1]-x[2],x[0]-x[3],y[1]-y[0],y[2]-y[3]]/.043
        w=[1.32,1.14,.983,1.52,1.13,4.8]
        cx,cz,ax,az,rot,band=v[11:]
        grid=np.array([[0,0],[0,1],[1,0],[.5,.5],[0,.5],[.5,0]])
        xr,zr=(grid*[ax,az]).T
        xf=xr*np.cos(rot)+zr*np.sin(rot)
        zf=zr*np.cos(rot)-xr*np.sin(rot)
        xf=np.r_[xf,[band-cx]*3]
        zf=np.r_[zf,[az*.5,az,az*1.5]]
        ground=np.c_[cx+xf,xf*0,cz+zf]
        alignment=(fn(ground)-nEvidence[:9])
        tol=np.array([18.,3.,3.,3.,6.,6.,4.,4.,5.])
        return np.r_[((p-base)/[2,.137,2,.36,.121,.025,53,18,49,.159,.085]), (g/np.outer(np.tile(w,3),[9.,5.])).ravel(),*((fn([[-1e6,0,0]])-vp)/[128,32]),(horizon_gap(p,1,596)-662)/3.,arcs,wall_lines(fn,1)/4.,(alignment/tol[:,None]).ravel(),(v[11:]-[1.12,.896,1.768,1.768,0.,0.])/[.366,.522,.079,.079,.032,.37]]
    return least_squares(residual,np.r_[solve(1),.91,.57,1.774,1.764,0,-.31],x_scale='jac',loss='soft_l1',f_scale=1.5).x

def print_views(n,s):
    for side,p in [(1,n[:11]),(-1,s)]:
        fn=projector(p,side)
        eye=p[:3]+[126.4,0,-19.2]
        target=eye-5*fn.R[:,2]
        up=fn.R[:,1]
        camera=[(r*[1,1,side]).round(5).tolist() for r in [eye,target,up]]
        fov=2*np.degrees(np.arctan(384/p[6]))
        shift=[-2*side*p[7]/1024,-2*p[8]/768]
        print(['North','South'][int(side<0)],camera[:2]+[round(fov,4),0,camera[2],False,np.round(shift,6).tolist()])
        ref,vp,plate=reads[side]
        gap=np.linalg.norm(projector(p,side)(points(p))-ref,axis=1)
        print('Base median, max at 1024 px:',np.round([np.median(gap.reshape(3,-1)[:,:5]),np.max(gap.reshape(3,-1)[:,:5])],2))
        print('Offset and scale',p[9:].round(4))
        print('Corners, x relative to 126.4 and y',unproject(p,side,plate,.169 if side==1 else .065).round(3).tolist())
    print('Floor origins, repeats, angle, strip',n[11:].round(5))
if __name__=="__main__":
    n=north_with_grid()
    s=south_col(n)
    print_views(n,s)
