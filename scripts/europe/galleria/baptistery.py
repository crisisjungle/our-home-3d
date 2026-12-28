"""Estimate the position of the octagonal sagrato incision and check the shader.

Input is the unmodified Duomo visitor plan from the link in the credits.
Centred coordinates use metres from the bronze sill. The plan is schematic.
"""
from pathlib import Path
import hashlib
import math
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import numpy as np


def trace(plan):
    assert hashlib.sha256(plan.read_bytes()).hexdigest() == '4397e81e57eec8b278e6eb02a66f70e292881e1618f0acc2660e13fb10e13515'
    with tempfile.TemporaryDirectory(dir=plan.parent) as directory:
        svg = Path(directory)/'plan.svg'
        subprocess.run(['pdftocairo','-svg', str(plan),str(svg)],check=True)
        root = ET.parse(svg)
    for line in root.iter():
        d = line.get('d','').split('Z')[0]
        if 'stroke-dasharray' not in line.attrib or 'C' in d or d.count('L') != 7:
            continue
        transform = line.get('transform','')
        a,b,c,e,X,Y = np.fromstring(transform.removeprefix('matrix(').rstrip(')').replace(',',' '),sep=' ')
        if abs(X-120.242)>.15 or abs(Y-647.217)>.15:
            continue
        path = np.fromstring(re.sub('[ML]',' ', d),sep=' ').reshape(-1,2)
        u,v = path.T
        # Transverse and longitudinal scale are taken separately from the
        # basilica's 9.6 m column spacing. The PDF sightline is rotated.
        x = (615.689 - (Y+b*u+e*v))/(24.148/9.6)
        z = (X+a*u+c*v-160.835)/(95.112/38.4)
        return np.c_[x,z]
    raise ValueError('No matching octagon. Recheck visitor plan or pdftocairo output.')


def fit(points):
    middle = points.mean(axis=0)
    x,z = (points-middle).T
    directions = np.arctan2(z,x)
    angle = np.angle(np.mean(np.exp(8j*directions)))/8
    # TESS 12326 gives the external diameter 19.30 m.
    radius = 19.30/2
    sides = np.round((directions-angle)*4/np.pi)*np.pi/4 + angle
    regular = radius*np.c_[np.cos(sides),np.sin(sides)]+middle
    residual = np.linalg.norm(regular-points,axis=1)
    print('centre, vertex direction (deg)',middle.round(4), round(np.degrees(angle),4))
    print('radial regularisation at each vertex (m)',residual.round(3))
    normal = angle-np.pi/8
    values = [*middle,np.cos(normal),np.sin(normal),radius*math.cos(math.pi/8)]
    print('shader parameters',np.round(values,6))
    assert max(residual)<1.
    assert np.allclose(values,[-13.918,-6.049,.968148,-.25038,8.91544],atol=.0015)


if __name__=='__main__':
    fit(trace(Path(sys.argv[1])))
