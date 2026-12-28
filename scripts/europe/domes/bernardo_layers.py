"""Separate the photographed candles and cross from the recessed canvas.

All coordinates refer to Mattis 011 (1,000 x 1,500) and 012 (950 x 1,500).
Covered pixels are unknown. Interpolate between the observed margins of each
narrow occlusion only. Preserve visible paint and most of the reflected light.
This limits double images in raking views of the physical candlesticks.
"""
import numpy as np
from PIL import Image

def unmask(image,rect,intervals):
    x0,y0,x1,y1=rect
    pixels=np.asarray(image).copy()
    rows,cols=pixels.shape[:2]
    count=np.zeros((rows,cols),bool)
    for first,last,u,v,r0,r1 in intervals:
        for j in range(max(0,round((first-y0)/(y1-y0)*rows)),min(rows,round((last-y0)/(y1-y0)*rows))):
            t=(y0+j*(y1-y0)/rows-first)/(last-first)
            centre=(1-t)*u+t*v
            r=(1-t)*r0+t*r1
            a=max(3,round((centre-r-x0)*cols/(x1-x0)))
            b=min(cols-3,round((centre+r-x0)*cols/(x1-x0)))
            if a>=b:continue
            left=np.mean(pixels[max(0,j-3):j+4,a-3:a],axis=(0,1))
            right=np.mean(pixels[max(0,j-3):j+4,b:b+3],axis=(0,1))
            f=np.arange(1,b-a+1)[:,None]/(b-a+1)
            pixels[j,a:b]=np.rint((1-f)*left+f*right).astype(np.uint8)
            count[j,a:b]=True
    return Image.fromarray(pixels),float(count.mean())

def separate_bernard(images):
    # Four wax tapers overlap the canvas. The two outer ones touch the gilt
    # surround. The central cross and its foot belong to the smaller icon.
    art=[(934,964,224,224,14,12),(964,1165,224,218,8,9),
         (933,965,319,319,12,11),(965,1165,319,317,8,9),
         (934,966,638,638,13,12),(966,1165,638,650,8,9),
         (931,963,746,746,12,12),(963,1165,746,752,8,9),
         (1028,1050,478,478,7,7),(1050,1065,478,478,32,32),
         (1065,1088,478,478,21,8),(1088,1114,478,478,7,7),
         (1114,1131,478,478,13,14),(1131,1147,478,478,43,61),
         (1147,1165,478,478,61,80)]
    wall=[(690,713,292,292,8,6),(713,851,292,288,5,6),
          (688,851,352,347,8,6),(688,851,407,405,8,6),
          (688,851,593,601,9,6),(685,851,657,660,9,6),
          (688,713,721,721,8,6),(713,851,721,724,6,6)]
    images['chapel1'],a=unmask(images['chapel1'],[204,85,765,1164],art)
    images['bernardWall'],b=unmask(images['bernardWall'],[202,83,798,880],wall)
    return [round(v*100,3) for v in (a,b)]
