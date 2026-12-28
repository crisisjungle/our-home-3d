"""Differentiable CPU splat rasterizer and standard degree-zero 3DGS export."""
import ctypes as c
from functools import lru_cache
from pathlib import Path
import os, platform, subprocess
import numpy as np
from geo import axes

@lru_cache(None)
def kernel():
    target = Path(os.getenv('SPLAT_SO','work/project.so')).absolute()
    cpp = Path(__file__).with_name('project.cpp')
    if not target.exists() or target.stat().st_mtime < cpp.stat().st_mtime:
        target.parent.mkdir(parents=True,exist_ok=True)
        cmd=['c++','-O3','-ffast-math','-fPIC','-std=c++17']
        if platform.system()=='Darwin':
            omp=subprocess.check_output(['brew','--prefix','libomp'],text=True).strip()
            cmd+=['-dynamiclib','-Xpreprocessor','-fopenmp','-I'+omp+'/include','-L'+omp+'/lib','-Wl,-rpath,'+omp+'/lib','-lomp']
        else:
            cmd+=['-shared','-fopenmp']
        subprocess.run(cmd+[str(cpp),'-o',str(target)],check=True)
    fn=c.CDLL(str(target)).splat
    fn.argtypes=[c.c_int]*3+[c.c_void_p]*6+[c.c_float,c.c_float,c.c_int]
    fn.restype=None
    return fn

def camera(p,w,h):
    R=axes(*p[3:6])
    K=np.array([[p[6],0,w/2],[0,p[6],h/2],[0,0,1.]])
    return np.ascontiguousarray(K@np.column_stack((R,-R@p[:3])),np.float32)

def render(points,M,w,h,background=None,target=None,lowpass=.16,limit=48,threads=6):
    def convert(data,shape):
        if data is None:return None
        data=np.ascontiguousarray(data,dtype=np.float32)
        if data.shape!=shape:raise ValueError(f'Expected {shape}, got {data.shape}')
        return data
    s=convert(points,(len(points),16))
    bg=convert(background,(h,w,3))
    ref=convert(target,(h,w,4))
    m=convert(M,(3,4))
    image=np.empty((h,w,4),np.float32)
    grad=np.empty_like(s) if ref is not None else None
    kernel()(len(s),w,h,*(x.ctypes.data if x is not None else None for x in (s,m,bg,ref,image,grad)),lowpass,limit,threads)
    return (image,grad) if grad is not None else image

def write_ply(path,s):
    """Export in original ENU metres. Each point stores orthogonal scaled axes."""
    from scipy.spatial.transform import Rotation
    props='x y z nx ny nz f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3'.split()
    with open(path,'wb') as fp:
        fp.write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%len(s)+''.join('property float %s\n'%k for k in props)+'end_header\n').encode())
        for start in range(0,len(s),64000):
            row=s[start:start+64000]
            data=np.zeros((len(row),len(props)),'<f4')
            data[:,:3]=row[:,:3]
            data[:,6:9]=(row[:,3:6]-.5)/.28209479177
            data[:,9]=np.log(row[:,6]/(1.-row[:,6]))
            mat=row[:,7:].reshape(-1,3,3)
            scale=np.linalg.norm(mat,axis=2)
            data[:,10:13]=np.log(scale)
            rot=(mat/scale[:,:,None]).transpose(0,2,1)
            data[:,13:]=np.roll(Rotation.from_matrix(rot).as_quat(),1,axis=1)
            data.tofile(fp)

if __name__=='__main__':
    # Use a small field to keep the test inside the truncated support of
    # both Gaussians, including the derivative of foreground alpha.
    s=np.array([[.08,0,4,.86,.25,.29,.7,.95,.27,-.1,-.29,.87,.09,.04,.1,.32],
                [.1,-.15,5,.54,.65,.31,.55,1.2,.23,.21,-.14,1.3,-.04,.25,.25,.5]],np.float32)
    m=np.array([[22,0,6,0],[0,22,6,0],[0,0,1,0]],np.float32)
    bg=np.full((12,12,3),.3,np.float32)
    ref=np.random.default_rng(5).random((12,12,4)).astype(np.float32)
    _,grad=render(s,m,12,12,bg,ref)
    def loss(p):
        rgb=render(p,m,12,12,bg)[:,:,:3].astype(float)
        return ((rgb-ref[:,:,:3])**2*ref[:,:,3:]).sum()/2
    dif=np.zeros_like(grad)
    for i in range(s.size):
        delta=np.zeros_like(s)
        delta.flat[i]=.001
        dif.flat[i]=(loss(s+delta)-loss(s-delta))/.002
    np.testing.assert_allclose(grad,dif,rtol=.01,atol=.0006)
    print('Gradient finite differences passed. Max error',np.abs(dif-grad).max())
