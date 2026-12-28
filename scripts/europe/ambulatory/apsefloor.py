#!/usr/bin/env python3
"""Recover both south-window inlay units, not the standard aisle swatch.
Pixel rays use the solved 23 mm-equivalent plate. Export is the physical
2 by 2 repeat only, without bench reflections or temporary furnishings.
"""
from rosario import field,here,rotate
from plates import work,out,image,patches
import numpy as np, json, os
import cv2 as cv
from PIL import Image
v=np.array(json.loads((here/'rosario.json').read_text())['pose'])
cam,_,_=rotate(v)
im=image('mx0H')
s,c=np.sin(v[12]),np.cos(v[12])
def px(X,Y):
    a,b=X*v[13],Y*v[14]
    P=np.stack([v[10]+a*c-b*s,0.*X,v[11]+a*s+b*c],-1)
    return cam(P)
def sample(X,Y):
    p=px(X,Y)
    return cv.remap(im,np.float32(p*(im.shape[1]/1248.)),None,cv.INTER_LANCZOS4)
def sheet(w,x,y,d):
    row=np.linspace(-.5,.5,w)*d
    xx,yy=np.meshgrid(row,row)
    return sample(xx+x,yy+y)
def proof(k,v):
    Image.fromarray(np.clip(v,0,255).astype('u1')).save(work/('milan/choirWalls/'+k+'.jpg'),quality=97)
def plate():
    # Two adjoining centres, each with four half-rosettes shared at the
    # corners. Use a single homography per two-unit band after removing
    # lens distortion. Never project the far gate, visitors or wall.
    nx,ny=1152,576
    quad=np.float32([[731,630],[1709,651],[1687,1133],[733,1116]])
    corners=np.float32([[0,0],[nx,0],[nx,ny],[0,ny]])
    transform=cv.getPerspectiveTransform(corners,quad)
    row,col=np.mgrid[:ny,:nx].astype('f4')+.5
    # Tie the black square borders flanking each half-flower, including
    # the short joins on the top left. This is a residual surface map,
    # not a new camera solution. Original corner centres remain in field.
    top=np.interp(col,[0,58,86,288,490,518,576,634,662,864,1066,1094,1152],
         [-4,57,85,280,476,502,567,630,656,858,1060,1086,1148])
    bottom=np.interp(col,[0,58,86,288,490,518,576,634,662,864,1066,1094,1152],
         [0,60,88,285,483,509,573,636,662,864,1070,1096,1154])
    u=top+(bottom-top)*row/ny
    v0=np.interp(col,[0,91,288,495,576,662,864,1067,1152],[3,3,0,-1,0,0,1,4,7])
    v1=np.interp(col,[0,91,288,495,576,662,864,1067,1152],[-6,-7,-9,-13,-12,-12,-10,-9,-10])
    y=row+v0+(v1-v0)*np.clip((row-78)/420,0,1)
    grid=cv.perspectiveTransform(np.float32(np.stack((u,y),2)),transform)
    u,d=(grid/(1800-1)-.5).transpose(2,0,1)*3.74
    raw=sample(u-.15,d+.05).astype('f4')
    # Balance uneven light along the row, retaining the floor grain.
    raw=raw*np.interp(col,[0,280,534,720,925,1135],[1.056,1.054,1.039,1.003,.996,.993])[:,:,None]
    # A small amount of local contrast to counter oblique foreshortening.
    soft=cv.GaussianBlur(raw,(13,13),2.25)
    raw=np.clip(raw+.36*(raw-soft),0,252)
    # Staggered joint in each alternate course, the two types of
    # rosette meeting in the middle of the square white flower.
    pair=np.vstack((raw,np.roll(raw,ny,axis=1)))
    # Restore continuous illumination across the joins. Preserve the
    # coloured pieces (each correction varies slowly along a cut).
    for axis in range(2):
        for y in (0,ny):
            d=pair[y:y+6].mean(0)-np.take(pair,range(y-6,y),axis=0).mean(0)
            d=cv.GaussianBlur(d[None],(55,1),17.)[0].clip(-29,29)
            for i in range(25):
                g=.5*(1-i/25)**2
                pair[y-i-1]+=d*g
                pair[y+i]-=d*g
        pair=pair.transpose(1,0,2)
    pair=feather(pair,4).clip(0,255)
    return pair
def feather(tile,w):
    H,W=tile.shape[:2]
    for step in [0,1]:
        if step==0:tile=tile.transpose(1,0,2)
        for y in [0,W//2]:
            for i in range(w):
                a=tile[y-i-1]
                b=tile[y+i]
                diff=(b-a)*(.5*(1-i/w)**2)
                a+=diff
                b-=diff
        if step==0:tile=tile.transpose(1,0,2)
    return tile
if __name__=='__main__':
    swatch=plate()
    if os.environ.get('PROOF'):
        proof('marble',sheet(1800,-.15,.05,3.74))
        proof('studyFloor',swatch)
    dest=out/'acanthus.webp'
    Image.fromarray(np.uint8(swatch)).save(dest,quality=95,method=6)
    print(dest.name,dest.stat().st_size)
    corners=np.float32([[2886,1962],[3245,2003],[3182,2082],[2788,2029]])
    A=cv.getPerspectiveTransform(corners,np.float32([[0,0],[384,0],[384,368],[0,368]]))
    hatch=cv.warpPerspective(im,A,(384,368),flags=cv.INTER_LANCZOS4)
    Image.fromarray(hatch).save(out/'bottola.webp',quality=95,method=5)
    for key,pts in [('fasteners',[(2895,2002),(3145,2036)])]:
        print(key,cv.perspectiveTransform(np.float32([pts]),A)[0].round(1))
