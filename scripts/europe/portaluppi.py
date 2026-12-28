"""Rasterise 107 individually surveyed inlay outlines.

Usage: python scripts/europe/portaluppi.py [path/to/milan.osm]
Omit the argument to build from the included local-metre extraction.
The source area is 45.46355,9.18770,45.4651,9.19176 (south, west, north, east).
© OpenStreetMap contributors, Open Database Licence 1.0
https://www.openstreetmap.org/copyright
"""
from pathlib import Path
from xml.etree import ElementTree as ET
import json, math, sys
import cv2 as cv
from PIL import Image
import numpy as np

path=Path(__file__).with_suffix('.json')
if len(sys.argv)>1:
    data=ET.parse(sys.argv[1]).getroot()
    phi=math.radians(45.4641899)
    # Tangent plane at the gate aligned on Madonnina.
    e=.0066943799901413165
    k=1-e*math.sin(phi)**2
    m=6378137*(1-e)/k**1.5
    n=6378137/k**.5*math.cos(phi)
    angle=math.atan2((45.4641835-45.4641899)*m,(9.1918972-9.1906333)*n)
    cs,sn=math.cos(angle),math.sin(angle)
    def local(node):
        u=math.radians(float(node.get('lon'))-9.1906333)*n
        v=math.radians(float(node.get('lat'))-45.4641899)*m
        return [round(cs*u+sn*v,3),round(sn*u-cs*v,3)]
    pts={q.get('id'):local(q) for q in data.iter('node')}
    result={}
    for way in data.iter('way'):
        tags={i.get('k'):i.get('v') for i in way.iter('tag')}
        if tags.get('man_made')!='artwork' or tags.get('surface')!='paving_stones':continue
        coords=[pts[o.get('ref')] for o in way.iter('nd')]
        if coords[0]!=coords[-1] or not all(-120<x<-27 and abs(z)<40 for x,z in coords):continue
        result[way.get('id')]=coords[:-1]
    assert len(result)==107,'Review changes against city survey and photographs.'
    path.write_text('{\n'+',\n'.join('  "'+k+'":'+json.dumps(p,separators=(',',':')) for k,p in sorted(result.items()))+'\n}\n')
data=json.loads(path.read_text())
# The two narrow eastern wings continue beyond the 107 main inlays.
# A single-channel local mask. The stone grain is sampled independently.
m=36
img=np.full((78*m,112*m),145,dtype=np.uint8)
def pixel(x,z):return (round((x+119)*m),round((z+39)*m))
def line(points,c,w):
    cv.polylines(img,[np.int32([pixel(*p) for p in points])],True,c,max(1,round(m*w)),cv.LINE_AA)
def box(x,z,w,d):
    return [(x+a*w*.5,z+b*d*.5) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
def fill(points,c):
    cv.fillPoly(img,[np.int32([pixel(*p) for p in points])],c,cv.LINE_AA)
# Dark granite borders are visible between the white lines. Their exact
# widths and stone colour are taken from photos, not encoded in OSM.
for x in [-98.12,-87.73,-68.75,-58.46,-39.98]:
    cv.line(img,pixel(x,-38.2),pixel(x,38.2),120,round(m*.22),cv.LINE_AA)
for z in [-19.55,-9.58,9.76,19.64]:
    cv.line(img,pixel(-116.99,z),pixel(-29.81,z),120,round(m*.2),cv.LINE_AA)
    for x in [-98.12,-87.73,-68.75,-58.46,-39.98]:fill(box(x,z,.41,.42),92)
line(box(-73.49,0,87.52,76.4),109,.41)
line(box(-73.49,0,86.78,75.64),135,.17)
# Missing eastern outer quadrants are interrupted by the metro entrances.
# They are reconstructed from their photographed borders.
for side in (1,-1):
    line(box(-49.04,side*29.18,17.4,17.39),131,.28)
    line(box(-49.04,side*29.18,14.26,14.21),207,.185)
def draw_plate(points):
    xx,zz=zip(*points)
    dx=max(xx)-min(xx); dz=max(zz)-min(zz)
    x=(max(xx)+min(xx))*.5; z=(max(zz)+min(zz))*.5
    size=dx*dz
    if len(points)>9:
        fill(points,221)
    elif size>250 or 125<size<180:
        line(points,128,.28)
    elif size>=180:
        line(points,218,.21)
        if len(points)==4:
            line(box(x,z,dx-.34,dz-.34),154,.10)
            line(box(x,z,dx*.70,dz*.70),133,.215)
            line(box(x,z,dx*.32,dz*.32),126,.148)
    elif size>67:
        ow,oh=(dx+2.96,dz+3.22) if dx>dz else (dx+3.22,dz+2.96)
        line(box(x,z,ow,oh),127,.27)
        fill(box(x,z,dx-.16,dz-.16),117)
        line(points,221,.175)
    elif size>40:
        line(points,215,.176)
        fill(box(x,z,dx-.35,dz-.35),133)
        fill(box(x,z,4.06,4.15),117)
    else:
        line(points,220,.148 if size<1 else .18)
for points in sorted(data.values(),key=lambda p:-cv.contourArea(np.float32(p))):
    draw_plate(points)
# At the eastern corners the photo shows a small tablet and lamp inset.
# No closed artwork outline was mapped there beyond the inner squares.
for z in (-29.19,29.17):
    x=-34.79
    line(box(x,z,8.16,17.39),127,.269)
    fill(box(x,z,4.85,13.98),117)
    line(box(x,z,5.06,14.18),218,.176)
    for dz in (-4.62,4.62):
        line(box(x,z+dz,2.89,2.83),220,.171)
        line(box(x,z+dz,.752,.802),220,.147)
    fill(box(x,z,3.05,3.84),221)
    for t in (-1,1):
        cv.circle(img,pixel(x,z+t*1.97),round(.81*m),117,-1,cv.LINE_AA)
    for x in (-63.59,-92.93):
        sign=1 if z>0 else -1
        for width in (.75,2.83):
            line(box(x,z+sign*4.65,width,width),220,.171)
# The two eastern chevrons have no OSM artwork tag. Cross-checked by
# eye against the city's 2024 ortho. Each successive isosceles triangle
# points the other way. No aerial pixels are used in the material.
for side in (1,-1):
    def orient(points):
        return [(x,z*side) for x,z in points]
    west=-29.74
    z0=33.76;zd=38.22
    fill(orient([(west,z0-4.54),(west+4.55,z0),(-7.63,z0),(-7.63,zd),(west,zd)]),144)
    line(orient([(west,z0-4.54),(west+4.55,z0),(-7.63,z0),(-7.63,zd),(west,zd)]),112,.19)
    line(orient([(west,zd),(west,z0-4.54),(west+4.57,z0)]),117,.18)
    fill(orient([(-28.87,30.99),(-26.02,33.76),(-28.87,36.51)]),123)
    fill(orient([(-28.15,32.67),(-27.01,33.76),(-28.15,34.85)]),222)
    for i in range(4):
        x=-25.15+i*4.59
        start,end=(zd,z0) if i%2==0 else (z0,zd)
        def triangle(scale):
            mid=(start*2+end)/3
            return orient([(x+v*scale,mid+(z-mid)*scale) for v,z in ((-4.59,start),(0,end),(4.59,start))])
        line(triangle(1),114,.141)
        fill(triangle(.68),128)
        fill(triangle(.24),227)
    fill(orient([(-8.37,33.81),(-7.65,33.81),(-7.65,38.21),(-8.37,38.21)]),102)
    line(orient([(-7.53,33.68),(-7.53,38.27)]),93,.16)
# Trim the final diagonal at the coping rather than the texture edge.
img[:,pixel(-7.43,0)[0]:]=145
Image.fromarray(img).save(path.parents[2]/'web/europe/place/portaluppi.webp',lossless=True,method=6)
