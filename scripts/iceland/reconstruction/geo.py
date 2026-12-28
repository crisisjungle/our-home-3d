"""Read precisely the elevation triangles used in the browser, in east/north/up metres."""
from pathlib import Path
import numpy as np
import base64, zlib, json

ROOT = Path(__file__).resolve().parents[3]
class Ground:
    def __init__(self,details=False):
        self.layers = []
        for obj in json.loads((ROOT/'web/iceland/relief.json').read_text()):
            nx,ny,scale,step,e,n = (obj[k] for k in ('nx','ny','scale','step','e','n'))
            v = np.frombuffer(zlib.decompress(base64.b64decode(obj['z'])),dtype='<i2').reshape(ny,nx)
            h = v.cumsum(axis=0,dtype=np.int16).cumsum(axis=1)/scale
            parent = min(2,len(self.layers)-1)
            if parent>=0:
                rows,cols=np.indices(h.shape)
                t=1-np.minimum(np.minimum(rows,ny-1-rows),np.minimum(cols,nx-1-cols))*step/(1.42*self.layers[parent][0])
                idx=t>0
                h[idx]+=(self._at(self.layers[parent],e+step*cols[idx],n-step*rows[idx])-h[idx])*t[idx]**2*(3-2*t[idx])
            self.layers.append((step,e,n,e+(nx-1)*step,n-(ny-1)*step,h.astype(np.float32)))
        if details:self.details()

    def details(self,records=None):
        if records is None:
            records=json.loads((ROOT/'web/iceland/detail.json').read_text())
            records.append(json.loads((ROOT/'web/iceland/crest-tip.json').read_text()))
            records.append(json.loads((ROOT/'web/iceland/saebol-grid.json').read_text()))
        for d in records:
            p=self.layers[d['parent']]
            x,n,nx,ny,step=[d[k] for k in ('e','n','nx','ny','pitch')]
            raw=zlib.decompress(base64.b64decode(d['offsets']))
            add=np.frombuffer(raw,dtype=np.int8).reshape(ny,nx)*d['unit']
            if step==p[0]:
                col,row=round((x-p[1])/step),round((p[2]-n)/step)
                p[5][row:row+ny,col:col+nx]+=add
            else:
                row,col=np.indices((ny,nx))
                u,v=x+col*step,n-row*step
                h=self._at(p,u,v)
                for k in d.get('insets',[]):
                    _,l,t,r,b,_=self.layers[k]
                    use=(u>=l)&(u<=r)&(v<=t)&(v>=b)
                    h[use]=self._at(self.layers[k],u[use],v[use])
                h+=add
                self.layers.append((step,x,n,x+(nx-1)*step,n-(ny-1)*step,h.astype(np.float32)))

    @staticmethod
    def _at(layer,e,n):
        step,w,top,right,bottom,h=layer
        u=np.clip((e-w)/step,0,h.shape[1]-1)
        v=np.clip((top-n)/step,0,h.shape[0]-1)
        x=np.minimum(u.astype(np.int32),h.shape[1]-2)
        y=np.minimum(v.astype(np.int32),h.shape[0]-2)
        a,b=u-x,v-y
        t=np.maximum(a+b-1,0)
        return (1-a-b+t)*h[y,x]+(a-t)*h[y,x+1]+(b-t)*h[y+1,x]+t*h[y+1,x+1]

    def height(self,e,n):
        e,n=np.broadcast_arrays(e,n)
        ans=np.empty(e.shape,np.float32)
        todo=np.ones_like(ans,dtype=bool)
        for i in range(len(self.layers)-1,-1,-1):
            step,x,y,end,bt,h=self.layers[i]
            m=todo&(e>=x)&(n<=y)&(e<=end)&(n>=bt) if i else todo
            ans[m]=self._at(self.layers[i],e[m],n[m]);todo[m]=False
            if not todo.any():break
        return ans
    def points(self,x0,x1,y0,y1,step=2):
        x,y=np.meshgrid(np.arange(x0,x1,step),np.arange(y0,y1,step))
        return np.stack([x,y,self.height(x,y)],-1)

def axes(a,b,r=0):
    """Yaw from north, upward pitch and clockwise image roll (radians)."""
    sa,sb,sr=np.sin([a,b,r])
    ca,cb,cr=np.cos([a,b,r])
    x=np.array([ca,-sa,0.])
    view=np.array([sa*cb,ca*cb,sb])
    y=np.cross(view,x)
    return np.array([x*cr+y*sr,y*cr-x*sr,view])

def project(params,xyz,w=1200,h=675):
    e,n,z,yaw,pitch,roll,focal=params
    q=(xyz-params[:3])@axes(yaw,pitch,roll).T
    return q[...,:2]*(focal/np.maximum(q[...,2:],.0001))+[w/2,h/2]

def decompose(R):
    ray=R[2]
    return np.arctan2(ray[0],ray[1]),np.arcsin(ray[2]),np.arctan2(-R[0,2],-R[1,2])

