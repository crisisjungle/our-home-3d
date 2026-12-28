"""Metric texture readings from the same measured fragment as survey.py.
Requires the 'depth' executable in the current work directory.
"""
from survey import load, measured, Path, np, cv, sp
import argparse
def texture(obj,axes,rect,ppm=180,maxedge=.35,zrange=(-1,30)):
    p,uv,faces,tex=obj
    x,y,r,t=rect
    w,h=round((r-x)*ppm),round((t-y)*ppm)
    pos=p[:,axes]
    X,Y,Z=pos.T
    valid=(X>x-maxedge)&(X<r+maxedge)&(Y>y-maxedge)&(Y<t+maxedge)&(Z>zrange[0])&(Z<zrange[1])
    ids=faces[valid[faces].all(1)]
    data=np.hstack([pos[ids].reshape(-1,9),uv[ids].reshape(-1,6)])
    out=sp.run(['./depth',str(w),str(h),str(ppm),str(x),str(y),str(maxedge),'uv'],
        input=np.asarray(data,'<f4').tobytes(),stdout=sp.PIPE,check=True)
    a=np.frombuffer(out.stdout,'<f4')
    d=a[:w*h].reshape(h,w)
    st=a[w*h:].reshape(h,w,2)
    u,v=cv.split(st)
    image=cv.remap(tex,u*tex.shape[1]-.5,v*tex.shape[0]-.5,cv.INTER_CUBIC)
    return d,image

def open_scan(file):
    p,u,f,tex=load(file)
    return measured(p),u,f,tex

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('glb',type=Path)
    opt=ap.parse_args()
    obj=open_scan(opt.glb)
    D,A=texture(obj,[0,2,1],[-3,0,18,8.5],200,.6,(-.44,.108))
    cv.imwrite('floor.png',A)
    D,B=texture(obj,[0,1,2],[3.8,0,11.8,11],210,.42,(1.4,5))
    cv.imwrite('reliefs.png',B[::-1])
