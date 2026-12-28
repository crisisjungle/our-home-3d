"""Malostranské náměstí 5–10. Orthorectification and inner floors.

Run from the external Prague folder. The output folder must already
exist and contain the measured arcades.json. No city source is edited.
"""
import argparse
import json
import sys
from pathlib import Path
from hashlib import sha256
from functools import lru_cache
import cv2
import numpy as np
import shapely as sh
from PIL import Image

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_zps import rows
from mala_terrain import Patch

CELLS=2048
SCALE=50
TILE=972
PHOTO=json.loads((HERE/'origins.json').read_text())
# Street elevations stop at the actual spring line of the arches. Door
# signs are extracted individually. The courtyard side stays in shadow.
PAL=[(193,203,219),(162,171,172),(130,165,198),(177,192,208),(159,178,193),(198,198,198)]
def width(section):
    return float(np.linalg.norm(np.subtract(section['end'],section['start'])))
def homography(section):
    z,lo,hi=section['datum']
    w=width(section)
    return cv2.getPerspectiveTransform(np.float32(section['marks']),np.float32([[0,z],[w,z],[w,hi],[0,lo]]))
def sheet(root,out,sections):
    @lru_cache
    def image(key):
        info=PHOTO[key]
        path=root/info['file']
        assert sha256(path.read_bytes()).hexdigest()==info['sha256'],key
        return cv2.imread(str(path))
    data={}
    atlas=np.full((CELLS,CELLS,3),178,'u1')
    for i,row in enumerate(sections):
        k=i+5
        x=6 if i%3==0 else x+n+12
        y=(i//3)*1024+6
        n=int(np.ceil(width(row)*SCALE))+1
        pic=image('s'+str(k))
        matrix=np.diag([558/pic.shape[1],558/pic.shape[1],1])
        M=np.array([[SCALE,0,0],[0,-SCALE,TILE+row['base']*SCALE],[0,0,1]])@homography(row)@matrix
        a=cv2.warpPerspective(pic,M,(n,TILE),flags=cv2.INTER_CUBIC,borderValue=PAL[i])
        py,px=np.indices(a.shape[:2])
        u=px/SCALE
        h=row['base']+(TILE-py)/SCALE
        # Keep the plaster and the sculpted spandrels only. This also
        # removes pedestrians, menus on the road, cars and umbrellas.
        cut=[15.64,16.12,15.836,16.213,18.122,17.941][i]
        inside=h<cut
        for m,r,s,t in row['arches']:
            v=np.abs(u-m)/(r+.071)
            inside|=(v<1)&(h<s+(t-s)*np.sqrt(np.clip(1-v*v,0,1)))
        if k==6:
            # In June 2008 a resident stood at the second top window.
            # Project a closed light from the same storey in its place.
            y0,y1=int(TILE-(27.48-row['base'])*SCALE),int(TILE-(26.025-row['base'])*SCALE)
            l,r=round(3.11*SCALE),round(4.321*SCALE)
            shift=round((5.836-3.71)*SCALE)
            a[y0:y1,l:r]=a[y0:y1,l+shift:r+shift]
        if k==7:inside|=(u<.323)&(h<24.124)
        if k==8:inside|=(u<.41)|(u>width(row)-.249)
        if k==9:inside|=(u>13.46)&(h<20.244)
        if k==10:
            inside|=(u<.495)&(h<21.232)
            inside|=(u>width(row)-.094)
        # Blank sky outside the measured gables, including the rising
        # cables which leave the neighbouring frame.
        if k==5:inside|=h>np.maximum(27.992,30.78-.646*np.abs(u-6.97))
        if k==6:inside|=h>30.61
        if k==7:inside|=h>25.949
        if k==8:inside|=h>26.268
        if k==9:inside|=h>np.maximum(28.203,29.113-.676*np.abs(u-7.936))
        if k==10:inside|=h>np.maximum(29.765,32.38-.795*np.abs(u-4.36))
        a[inside]=PAL[i]
        atlas[y-5:y+TILE+5,x-5:x+n+5]=cv2.copyMakeBorder(a,5,5,5,5,cv2.BORDER_REPLICATE)
        data['s'+str(k)]=[x,y,n,TILE]
        assert x+n<1812
    v=8
    def clip(key,source,ref,region,*size):
        nonlocal v
        pic=image(source)
        l,t,r,b=region
        m=pic.shape[1]/ref
        w,h=size
        a=cv2.resize(pic[round(t*m):round(b*m),round(l*m):round(r*m)],(w,h),interpolation=cv2.INTER_CUBIC)
        assert v+h+8<=CELLS
        x=1826
        data[key]=[x,v,w,h]
        atlas[v-5:v+h+5,x-5:x+w+5]=cv2.copyMakeBorder(a,5,5,5,5,cv2.BORDER_REPLICATE)
        v+=h+12
    clip('five','s5',854,[354,928,402,1050],71,174)
    clip('six','s6',1180,[234,1298,355,1379],197,128)
    clip('seven','s7',971,[198,1232,252,1306],90,126)
    clip('bar','s7',971,[405,1114,592,1340],156,190)
    clip('eight','s8rear',902,[344,131,554,165],206,36)
    clip('eightDoor','s8rear',902,[193,208,366,313],198,119)
    clip('wines','s8rear',902,[415,183,489,279],99,126)
    clip('nine','s9rear',694,[319,764,370,849],91,133)
    clip('nineDoor','s9rear',694,[193,729,277,865],156,241)
    clip('tenDoor','s10rear',1055,[351,1238,565,1451],194,187)
    clip('tenSide','s10rear',558,[452,255,470,321],54,150)
    clip('tenMark','s10rear',1055,[628,1160,675,1228],62,86)
    print('photo cells',len(data),'last',v)
    Image.fromarray(atlas[:,:,::-1]).save(out/'arcades.webp',quality=92,method=6)
    (out/'panels.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

def triangulate(zone):
    face=Patch((-640.,-139.,-560.,-120.))
    ids,clips=face.overlap(zone)
    good=(sh.area(clips)>1e-8)&(np.linalg.norm(face.dy[ids],axis=1)<.36)
    idx=ids[good]
    polys,groups=sh.get_parts(sh.constrained_delaunay_triangles(clips[good]),return_index=True)
    uv=sh.get_coordinates(polys).reshape(-1,4,2)[:,:3]
    owners=idx[groups]
    y=np.sum(uv*face.dy[owners,None],axis=2)+face.intercept[owners,None]
    xyz=np.stack([uv[...,0],y,uv[...,1]],axis=-1)
    rev=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])[:,1]<0
    xyz[rev]=xyz[rev,::-1]
    assert sh.area(polys).sum()>.993*zone.area
    return xyz

def pavement(out,sections):
    # ZPS wallhouse footprints. The public walkway belongs to the survey
    # outside this module. Even in the corner by no.10 it remains separate.
    records={i:sh.force_2d(g)for k,i,g,t in rows('OPL',(-636,-138,-563,-121),{'wallhouse','walk'})}
    ids=[9725,9727,9726,9715,9714,1581]
    walls=sh.union_all([records[1000423760000+i]for i in ids])
    path=records[1000423761710]
    parts=[]
    for p in sections:
        a,e=np.array(p['start']),np.array(p['end'])
        v=(e-a)/np.linalg.norm(e-a)
        n=v[::-1]*[-1,1]
        l=a-v*.141;r=e+v*.141
        # The 9/10 shop doors step behind the original rear line.
        # Keep the material bound to the same clipped city triangles.
        rear=[r-n*3.571,l-n*3.571]
        if p['id']=='77211':
            lip=a+v*10.357
            rear=[r-n*4.339,lip-n*4.339,lip-n*3.571,l-n*3.571]
        if p['id']=='77185':
            rear=[r-n*4.539,a+v*2.272-n*4.539,a+v*.971-n*3.571,l-n*3.571]
        parts.append(sh.Polygon([l+n*.46,r+n*.46,*rear]))
    zone=sh.union_all(parts).intersection(walls).difference(path)
    assert zone.intersection(path).area<1e-7
    t=triangulate(zone).reshape(-1,3)
    print('arcade floor',round(float(zone.area),3),len(t)//3)
    (out/'passage.json').write_text(json.dumps(t.round(6).tolist(),separators=(',',':'))+'\n')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('out',type=Path)
    opt=parser.parse_args()
    sections=json.loads((opt.out/'arcades.json').read_text())
    sheet(opt.root,opt.out,sections)
    pavement(opt.out,sections)
