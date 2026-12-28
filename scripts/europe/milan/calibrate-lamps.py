"""Reproject the current lamp centres onto three long-lens photographs.

This is an in-sample registration check. The crop scale comes from the
EXIF focal lengths and the DSC-HX200V sensor pitch estimate. The unknown
camera roll, yaw, elevation and translation were adjusted together with
the centres from ring ellipses, staff and star landmarks. Azimuths of the
two most obstructed views were constrained by the foreground spires. The
camera positions are effective, not surveyed. No downloaded images needed.
"""
from pathlib import Path
import argparse
import json
import math
import subprocess

import numpy as np

ROOT=Path(__file__).resolve().parents[3]
# Ibex73, La Madonnina (Milano), 2022 (3), (1), (10), respectively.
# All three have independent image crops. Pixel positions below refer to
# downsized proofs, not native resolution or the pre-crop sensor frame.
# Width, height, EXIF mm, source height, yaw, elevation, roll, distance,
# screen location of the centre of the cloud base.
PLATES = [
    ['M35',670,1200,130.91,4550,.364982411,.664409389,-.0724277929,162.025811,363.661178,875.799539],
    ['M30',659,1000,144.00,4173,-.329807101,.492754286,-.0895744864,209.910693,324.101165,814.230730],
    ['M31',657,1000,141.39,3785,.044515403,.429338640,-.0979554638,240.150028,338.465667,761.733354],
]
# '-': hidden or too poorly resolved to identify the lamp.
OBSERVED = [
    [(220,774),(349,745),(497,765),(604,855),(589,942),(504,998),
     (254,1028),(153,950),(144,844),None,(122,811),(222,690),(429,692),
     (555,727),(598,855),(159,907),None,None,(160,466),None,None],
    [(332,732),(432,749),(501,792),(483,859),None,None,(160,872),
     (156,811),(230,751),None,(204,711),(335,670),(474,721),(503,761),
     (436,841),(137,762),(188,842),None,(239,423),(204,464),(204,477)],
    [None,(379,699),(474,722),(511,771),(473,817),None,(219,836),
     (174,792),(203,734),None,(182,697),(283,644),(432,656),(501,683),
     (488,754),(167,744),None,None,(218,398),(248,425),(247,440)]
]


def camera(row):
    key,w,h,mm,full,phi,theta,r,d,cx,cy=row
    f=mm*4896*h/(6.17*full)
    right=np.array([math.cos(phi),0.,-math.sin(phi)])
    up=np.array([math.sin(phi)*math.sin(theta),math.cos(theta),math.cos(phi)*math.sin(theta)])
    eye=np.cross(right,up)
    orientation=np.array([[math.cos(r),math.sin(r),0.],
                           [math.sin(r),-math.cos(r),0.],[0.,0.,1.]])@np.array([right,up,eye])

    def world(u): return np.array([-u[2],u[1],u[0]])

    target=np.array([97.6,104.34,0.])
    position=target+world(eye*d)
    angle=math.degrees(2.*math.atan(.5*h/f))
    view=[key,position.tolist(),target.tolist(),angle,0,world(-orientation[1]).tolist(),[.5-cx/w,.5-cy/h]]

    def project(points):
        q=points@orientation.T
        return q[:,:2]*f/(d-q[:,2:])+[cx,cy]

    return view,project


def measure(out):
    code="import {lamps} from './web/europe/milan/gilt.js'; console.log(JSON.stringify(lamps))"
    records=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT))
    assert len(records)==21
    xyz=np.array([lamp['p'] for lamp in records])
    assert [lamp['estimated'] for lamp in records]==[all(v is None for v in obs) for obs in zip(*OBSERVED)]
    errors=[]
    cameras=[]
    for row,marks in zip(PLATES,OBSERVED):
        view,project=camera(row)
        cameras.append(view)
        predicted=project(xyz)
        d=[np.linalg.norm(a-b) for a,b in zip(predicted,marks) if b is not None]
        errors.extend(d)
        print(view[0],len(d),'matches, max residual',round(max(d),3),'px')
    rms=np.sqrt(np.mean(np.square(errors)))
    print(len(errors),'observations on 19 lamps, reprojection RMS',round(rms,3),'px')
    if rms>4.: raise ValueError('Recheck lamp positions against the three source photographs')
    out.write_text(json.dumps(cameras,separators=(',',':'))+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('views',type=Path)
    measure(parser.parse_args().views)
