"""Measure the under-sill trefoils & upper crenellation of the three east bays.

Pass an external directory of framed 1280 px real plates from reuse-study.cjs
and a temporary output directory. Use only the Zairon photographs credited
in web/europe/milan/CREDITS.txt. Alignment is conditional on the estimated
reference planes. No independent assertion about the physical datum.
"""
from pathlib import Path
import argparse
import cv2
import numpy as np
from scipy.spatial.transform import Rotation
import json
papers=json.loads((Path(__file__).resolve().with_name('plates.json')).read_text())
def face(s):
 a=.7757
 M=np.array([[np.sin(a),0,s*np.cos(a)],[0,1,0],[-s*np.cos(a),0,np.sin(a)]]) if s else np.eye(3)
 return M,np.array([s*14.264,0,(144.475-150.249594) if s else 0])
def camera(i,s):
 p=np.array(papers[str(i)])
 M,O=face(s)
 E=(p[:3]-O)@M;R=M.T@Rotation.from_euler('YXZ',p[3:6]).as_matrix()
 return p,E,R
def project(i,s,xyz):
 p,E,R=camera(i,s);cam=(np.asarray(xyz)-E)@R
 uv=cam[...,:2]/(-cam[...,2:])
 r=np.sum(uv**2,axis=-1)[...,None];uv*=1.+p[9]*r
 return uv*[p[6],-p[6]]+p[7:9]
def unproject(i,s,d,xy):
 p,E,R=camera(i,s)
 uv0=(np.array(xy)-p[7:9])/[p[6],-p[6]]
 uv=uv0.copy()
 for _ in range(4): uv=uv0/(1+p[9]*np.sum(uv**2,axis=-1)[...,None])
 ray=np.column_stack((uv,-np.ones(len(uv))))@R.T
 return E+ray*(d-E[2])/ray[:,2:]
def patch(i,s,d,left,right,top,bottom,res,boost=1):
 x,y=np.meshgrid(np.arange(left,right,1/res),np.arange(top,bottom,-1/res))
 xyz=np.stack([x,y,x*0+d],axis=-1)
 src=cv2.imread(str(folder/(('raza' if i<50 else 'incline')+str(i)+'.webp')))
 assert src is not None and src.shape[1]==1280
 xy=project(i,s,xyz)
 rgb=cv2.remap(src,np.float32(xy),None,cv2.INTER_LANCZOS4)
 return np.uint8((rgb[:,:,::-1]/255.)**(1/boost)*255.)

# Crown drops at the lower arrises, read in the projected elevation.
# Pixel size 10 mm at the assumed D = 1.23 m. Intervals use half integers.
STAFF=[
 (50,-1,-6,[241,321,402,479,559,640,719,798,874]),
 (48,0,-8,[96,176,256,336,418,499,579,659,740,821,899,980,1061,1141,1219,1299]),
 (47,1,-8,[86,166,247,329,408,489,570,649,730,809,887,963,1043,1121])]
if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('plates',type=Path)
 parser.add_argument('out',type=Path)
 args=parser.parse_args()
 folder=args.plates
 root=Path(__file__).resolve().parents[3]
 if args.out.resolve().is_relative_to(root):
  raise ValueError("Use a temporary review directory")
 args.out.mkdir(parents=True,exist_ok=True)
 for i,s,j,xs in STAFF:
  row=patch(i,s,1.23,-7.,7.,6.2,3.2,100,2.5 if i<50 else 1.08)
  crest=patch(i,s,1.18 if s else 1.45,-7.,7.,35.5,29.,88,1.12)
  cv2.imwrite(str(args.out/f'foot{i}.png'),row[:,:,::-1])
  cv2.imwrite(str(args.out/f'crest{i}.png'),crest[:,:,::-1])
  x=(np.array(xs)-700)*.01
  axis=np.arange(len(x))+j+.5
  pitch,shift=np.polyfit(axis,x,1)
  residual=axis*pitch+shift-x
  rms=np.sqrt(np.mean(residual**2))
  print(i,len(xs),'pitch / shift / rms on fitted points (m)',np.round([pitch,shift,rms],5))
  assert .775<pitch<.826 and rms<.031
 print('47 north eye, metres from sill',(camera(47,1)[1]-[0,5.699661,0]).round(8))

