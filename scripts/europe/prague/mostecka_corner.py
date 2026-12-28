"""Extend the Mostecká surface to the actual kerb of the U Hradeb corner.

Run this after mostecka_grade.py. Uses the same clipped terrain and format.
E2 is a 3840 by 2560 registered photograph. G10 is the recorded 1920 by
1440 approach from the bridge. The opposite footway has visible black and
white squares with contrasting centres. The joint detail is representative
of the same public square. Sources and reuse terms are in Mostecká/CREDITS.
"""
import argparse
import hashlib
from pathlib import Path

import cv2
import numpy as np
import shapely as sh
import mostecka_grade as grade

# The wall is from the municipal model. The high lip of each of the
# original breakline triangles agrees with ZPS OPL 1000424566360.
LIP = [(-493.05,-144.40),(-496.7,-136.35),(-497.5,-135.0),(-498.35,-133.8),
       *grade.NORTH_W[:6]]
base_regions = grade.regions
base_uv = grade.surface


def flags(source, dest):
    if hashlib.sha256(source.read_bytes()).hexdigest() != '30fcb3ff193379045c0b96d25a691815727cf2f84b775550271f1060cb915bdf':
        raise ValueError('Use the original E2 file from mostecka_media.json')
    image = cv2.imread(str(source))
    # Corners of one repeat fitted across six unobstructed tiles on E2.
    src = np.float32([[198.75,2328.55],[458.13,2303.98],[298.24,2351.29],[561.88,2324.63]])
    h = cv2.getPerspectiveTransform(np.float32([[0,0],[1,0],[0,1],[1,1]]),src)
    t,s = (np.mgrid[:512,:512]+.5)/512
    samples = []
    for a,b in [(0,0),(0,-1),(.5,-.5),(.5,.5),(-.5,.5)]:
        u,v = s+a,t+b
        den = h[2,0]*u+h[2,1]*v+1
        x = (h[0,0]*u+h[0,1]*v+h[0,2])/den
        y = (h[1,0]*u+h[1,1]*v+h[1,2])/den
        q = cv2.remap(image,x.astype('f4'),y.astype('f4'),cv2.INTER_CUBIC).astype('f4')
        q[(x<39)|(x>693)|(y<2254)|(y>2377)] = np.nan
        samples.append(q)
    levels = np.nanmedian(samples,axis=0)
    # The shallow sightline resolves the squares but not their individual
    # stones. Preserve the E2 motif. Only the luminance relief comes from
    # Tiia Monto's close view of the mosaic on this same square.
    stone = cv2.imread(str(grade.BASE/'mala/checker.webp'),cv2.IMREAD_GRAYSCALE)
    relief = np.tile(cv2.resize(stone,(256,256),interpolation=cv2.INTER_AREA),(2,2)).astype('f4')
    base = cv2.GaussianBlur(relief,(0,0),8)
    grain = np.clip((relief+21)/(base+21),.32,1.48)
    out = np.clip((levels-101)*1.12+112,20,228)*grain[...,None]
    assert np.isfinite(out).all()
    if not cv2.imwrite(str(dest/'bankMosaic.webp'),np.clip(out,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,87]):
        raise OSError('bankMosaic.webp')


def lines():
    # G10 source corners lifted back onto the IPR triangle planes.
    # [1473,1294]–[1682,1284], [1734,1295]–[1894,1338],
    # [1553,1304]–[1910,1355], [1480,1298]–[1907,1396].
    markings = [
        [(-388.283,-90.843),(-389.056,-89.382)],
        [(-389.389,-89.452),(-390.343,-89.903)],
        [(-388.731,-90.711),(-390.488,-90.279)],
        [(-388.364,-90.923),(-390.653,-91.254)],
        [(-386.907,-95.060),(-387.733,-95.238),(-387.542,-95.959)]]
    white = [sh.LineString(s).buffer(.046,cap_style='flat',join_style='mitre') for s in markings]
    # E2 at x=1370..2090, y=2150..2211. The crossing is also marked
    # at OSM 320231544. The north edge follows the lowered kerb. Spacing
    # of the partially obscured bars follows those visible on E2.
    yellow = []
    for i in range(7):
        x,z = -490.10-.177*i,-126.0+.938*i
        a = (x-1.937,z-.438)
        b = (x+1.912,z+.432)
        white.append(sh.LineString([a,b]).buffer(.227,cap_style='flat'))
        yellow.append(sh.LineString([(a[0]-.161,a[1]-.039),a]).buffer(.217,cap_style='flat'))
    return sh.union_all(white),sh.union_all(yellow)


def regions():
    whole,old = base_regions()
    lip = sh.LineString(LIP)
    addition = sh.Polygon([*LIP,(-489.26,-129.15),(-488.21,-144.44)]).difference(whole)
    border = addition.intersection(lip.buffer(.238,cap_style='flat',join_style='mitre'))
    walk = addition.difference(border)
    areas = [('kerb',border,0,lip)]
    white,yellow = lines()
    for key,sheet,ink,edge in old:
        if key=='diamond':
            bank = sheet.intersection(sh.box(-500,-133,-488.51,-123.8))
            walk = walk.union(bank)
            sheet = sheet.difference(bank)
        if key=='setts' and not ink:
            for paint,value in [(white,1),(yellow,-1)]:
                areas.append((key,sheet.intersection(paint),value,None))
                sheet = sheet.difference(paint)
        areas.append((key,sheet,ink,edge))
    areas.append(('bankMosaic',walk,0,None))
    whole = whole.union(addition)
    err = abs(sum(area.area for _,area,_,_ in areas)-whole.area)
    if err>.003 or not whole.is_valid: raise ValueError('Inconsistent perimeter')
    print('Bank addition %.3f m², mosaic %.3f m², material overlap %.7f m²'%(addition.area,walk.area,err))
    return whole,areas


def surface(key,x,y,z,edge,steep,ink):
    if key=='bankMosaic':
        # Two squares per repeat, estimated from the projected width in E2.
        a,b = x+493,z+136
        return (round(x,5),round(y,5),round(z,5),round((.064*a+.998*b)/1.261,5),
                round((.998*a-.064*b)/1.261,5),234,0)
    return base_uv(key,x,y,z,edge,steep,ink)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photo',type=Path)
    parser.add_argument('--output',type=Path,default=grade.OUT)
    args = parser.parse_args()
    flags(args.photo,args.output)
    # Only the material polygons and the additional UV system differ.
    # Use the original full-resolution paving compiler and normal tests.
    grade.KEYS = (*grade.KEYS,'bankMosaic')
    grade.OUT = args.output
    grade.regions = regions
    grade.surface = surface
    grade.main()


if __name__=='__main__':
    main()
