"""Supplementary camera check from the eastern Arengario landing.
Relies on the surveyed location of UN_VOL 74990 and the corresponding stair.
"""
from pathlib import Path
import argparse, json, sys
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'milan'))
from calibrate import SOUTH, SOUTH_CHECK

def aligned(source,out):
    ref=next(row for row in json.loads(source.read_text()) if row[0]=='south016')
    forward=(np.array(ref[2])-ref[1])/100
    up=np.array(ref[5])
    axis=np.stack([np.cross(forward,up),-up,forward])
    sample=np.array(SOUTH+SOUTH_CHECK,dtype=float)
    sample[:,1]+=1
    poses=[]
    for i,eye in enumerate([[-14.564,7.713,95.231],[-14.545,7.66,94.924],
                            [-14.422,7.78,94.907],[-14.76,7.744,95.203]]):
        def diff(a):
            rotation=Rotation.from_rotvec(a[:3]).as_matrix()
            p=(sample[:,:3]-eye)@rotation.T
            uv=p[:,:2]*a[3]/p[:,2:]+[471,265]
            return uv-sample[:,3:]
        init=np.r_[Rotation.from_matrix(axis).as_rotvec(),461]
        fit=least_squares(lambda p:diff(p)[:len(SOUTH)].ravel(),init)
        mat=Rotation.from_rotvec(fit.x[:3]).as_matrix()
        rms=lambda d:np.sqrt(np.mean(np.sum(d*d,axis=1)))
        errors=diff(fit.x)
        print('arengario'+str(i),round(rms(errors[:len(SOUTH)]),3),
              'px, control',round(rms(errors[len(SOUTH):]),3),'px')
        poses.append(['arengario'+str(i),eye,(eye+100*mat[2]).tolist(),
                      np.rad2deg(2*np.arctan(265/fit.x[3])),0,(-mat[1]).tolist()])
    out.write_text(json.dumps(poses)+'\n')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    aligned(args.source,args.output)
