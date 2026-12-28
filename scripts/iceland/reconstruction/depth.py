import ctypes as c
from functools import lru_cache
import subprocess
from pathlib import Path
import numpy as np
import os,platform
from scipy.ndimage import map_coordinates

@lru_cache(None)
def kernel():
    target=Path(os.getenv('DEPTH_SO','work/_depth.so')).absolute()
    src=Path(__file__).with_suffix('.cpp')
    if not target.exists() or target.stat().st_mtime<src.stat().st_mtime:
        target.parent.mkdir(exist_ok=True,parents=True)
        flag='-dynamiclib' if platform.system()=='Darwin' else '-shared'
        subprocess.run(['c++','-O3','-std=c++17','-fPIC',flag,src,'-o',target],check=True)
    fn=c.CDLL(str(target)).depthbuffer
    fn.argtypes=[c.c_int,c.c_int,c.c_void_p,c.c_void_p,c.c_int,c.c_int,c.c_void_p]
    fn.restype=None
    return fn

def depth(grid,P,w,h,z=None):
    pts=np.ascontiguousarray(grid,np.float32)
    M=np.ascontiguousarray(P,np.float32)
    if z is None:z=np.full((h,w),1.e6,np.float32)
    assert pts.shape[2]==3 and M.shape==(3,4) and z.shape==(h,w) and z.dtype==np.float32 and z.flags.c_contiguous
    kernel()(*pts.shape[:2],pts.ctypes.data,M.ctypes.data,w,h,z.ctypes.data)
    return z

@lru_cache(None)
def mesh_kernel():
    kernel()
    target=Path(os.getenv("DEPTH_SO","work/_depth.so")).absolute()
    fn=c.CDLL(str(target)).triangles
    fn.argtypes=[c.c_int,c.c_void_p,c.c_void_p,c.c_int,c.c_int,c.c_void_p]
    fn.restype=None
    return fn

def triangle_depth(xyz,P,w,h,z=None):
    pts=np.ascontiguousarray(xyz,np.float32)
    M=np.ascontiguousarray(P,np.float32)
    if z is None:z=np.full((h,w),1.e6,np.float32)
    if not (pts.shape==(len(pts),3,3) and M.shape==(3,4) and z.shape==(h,w) and z.dtype==np.float32 and z.flags.c_contiguous):
        raise ValueError("Invalid triangle or depth buffer layout")
    mesh_kernel()(len(pts),pts.ctypes.data,M.ctypes.data,w,h,z.ctypes.data)
    return z

def backproject(P,d):
    """Pixel centres at the camera-space depths returned by depth()."""
    h,w=d.shape
    v,u=np.indices((h,w),np.float32)+.5
    return (np.stack([u*d,v*d,d],axis=-1)-P[:,3])@np.linalg.inv(P[:,:3]).T

def frontal(grid):
    dY,dX=np.gradient(grid[:,:,2],axis=(0,1))
    Ne=-dX/(grid[0,1,0]-grid[0,0,0])
    Nn=-dY/(grid[1,0,1]-grid[0,0,1])
    n=np.stack((Ne,Nn,np.ones_like(Ne)),axis=2)
    return n/np.linalg.norm(n,axis=2)[:,:,None]

def centre(P):
    return -np.linalg.solve(P[:,:3],P[:,3])

def visibility(grid,normal,P,Z,epsilon=3.,edge=8):
    # Higher confidence for front-facing faces well inside the lens and
    # away from silhouettes. Avoid blending the ocean or sky onto the land.
    delta=centre(P)-grid
    cos=np.sum(normal*delta,axis=-1)/np.linalg.norm(delta,axis=-1)
    q=grid@P[:,:3].T+P[:,3]
    z=q[...,2]
    x,y=(q[...,:2]/np.maximum(z[...,None],.01)).transpose(2,0,1)
    d=map_coordinates(Z,[y-.5,x-.5],order=0)
    margin=np.minimum.reduce([x,y,Z.shape[1]-x,Z.shape[0]-y])
    wt=np.clip(margin/edge,0,1)*np.clip(1-np.abs(z-d)/epsilon,0,1)
    return wt*np.clip(cos*1.4-.18,0,1),x,y
