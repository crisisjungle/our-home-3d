"""Compare the two roof recesses to cached AGEA imagery and the browser.

The 2014 and 2023 flights have different parallax. The image coordinates
below refer to surface_checks.py --orthos, 'localagnese{year}.jpg', at
4 px/m (+Z right, +X down). A translation from the two facade ends is
estimated separately for each building and each flight. The other marks
were not used to find this translation. They *were* inspected while
modeling, so these are replication residuals, not independent accuracy.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import cv2
import numpy as np
from PIL import Image

from navona_roofs import cuore, moro, pamphilj, lorenesi, ROOT

SHOTS = [
    [-27,188,-14,-27,0,-14,45,0,0,0,1],[-30,165,62,-30,0,62,48,0,0,0,1],
    [-128,93,-42,-67,13,-35,58],[-9,55,-28,-73,13,-48,57],
    [83,78,-103,11,18,-71,55],[-50,61,-52,11,21,-68,51],
    [83,78,119,18,24,77,58],[-41,29,-75,-80,15,-67,56],
    [-26,28,-35,-65,18,-27,47],[-34,26,76,-64,16,62,61],
    [-66,47,162,-72,17,106,69],[-67,47,100,-72,20,62,56],
    [-76,31,-64,-62,16,-64,64],[-71,35,-53,-66,14,-87,64],
    [-65,34,-82,-75,16,-97,69],[4,49,-108,8,22,-53,68],
    [-26,1.69,-22,-61,10,-26,52],[-22,1.7,58,-62,13,59,50],
    [-28,2,-69,-66,11,-64,46],[-31,1.65,-77,-6,19,-73,48],
    [-122,120,4,-19,16,-15,53],[-186,145,84,-8,10,-2,48],
    [31,29,112,16.4,10.4,120.3,48],[15,28,115,16.5,9.6,121.4,41],
    [37.7,2.1,122.5,29,7.1,120.36,81],[34.2,11.7,115,27.8,11,122.6,65],
    [8,52,147,-7,15,142,73],[-51,64,124,6,12,146,65],
    [-68,79,-85,-3,13,-133,66],[44,61,-93,2,29,-132,68],
    [25,72,-180,-9,22,-143,66],[-17,64,-125,-48,16,-131,64],
    [-34,32,-135,-1,20,-142,59],[49,34,111,17,16,128,56],
]
ORTHOS = [('main',-20,0,340,150),('east',-69,-35,153,59),
          ('west',14,-73,96,61),('north',-74,96,134,64),
          ('bend',-6,142,82,95),('south',-8,-141,82,125),
          ('nicola',21,121,31,25)]


def views(out):
    work = [dict(id='agnese',key=f'nr{i:02d}',camera=pose,size=[1232,754])
            for i,pose in enumerate(SHOTS)]
    for k,x,z,w,h in ORTHOS:
        work.append(dict(id='agnese',key='roof'+k,camera=[x,131,z,x,0,z,64,0,1,0,0],
                         size=[6*w,6*h],orthoWidth=w))
    out.write_text(json.dumps(work,indent=2)+'\n')


def ortho(xz):
    return (np.asarray(xz)[:,::-1]+[170,95])*4


def rms(d):
    return np.sqrt((np.asarray(d)**2).sum(axis=-1).mean())


def compare(name,year,ref,marked,points,observed):
    residuals = np.asarray(marked)-ortho(ref)
    offset = np.mean(residuals,axis=0)
    delta = ortho(points)+offset-observed
    print(f'{name} {year} | {len(ref)} eaves, offset {offset.round(2)} px, '
          f'RMS {rms(residuals-offset):.3f} px | {len(points)} checkpoints, '
          f'RMS {rms(delta):.3f} px, median {np.median(np.linalg.norm(delta,axis=1)):.3f} px')
    return offset


def corners(path,expected):
    coords = np.asarray(path.coords[:-1])
    return np.array([coords[np.argmin(np.linalg.norm(coords-p,axis=1))] for p in expected])


def comparisons():
    # Sacro Cuore: the six corners at either end of the long red roofs and
    # the slot. The facade is the shallow west (Piazza) end of the block.
    site = cuore()
    church = corners(site.area.exterior,[[-56,-78],[-56,-50]])
    clay = [p.area.exterior for p in site.panels if p.kind==3]
    tips = np.vstack([corners(r,[[-81.65,-79],[-59.34,-79],[-65.64,-68.39],
                                [-65.64,-61.75],[-81.65,-50],[-59.34,-50]]) for r in clay])
    expected = [[-81.65,-79],[-59.34,-79],[-65.64,-68.39],
                [-65.64,-61.75],[-81.65,-50],[-59.34,-50]]
    tiled = np.array([tips[np.argmin(np.linalg.norm(tips-p,axis=1))] for p in expected])
    south = moro()
    south_anchor = corners(south.area.exterior,[[-55.6,-107.5],[-55.58,-78.15]])
    well = corners(south.area.interiors[0],[[-82,-93],[-82,-80],[-77,-80],
                                            [-77,-84],[-70,-84],[-70,-93]])
    # The second palace court is retained from OSM. Its roof shadow
    # is offset in both flights even after registering the two front corners.
    palace = pamphilj()
    palace_anchor = corners(palace.area.exterior,[[-2.3,-112],[-3.17,-34]])
    opening = corners(palace.area.interiors[1],[[12,-81],[12,-68],[26,-67],[27,-81]])
    for year,anchors,marks,left,wells,edge,court in [
        (2014,[[350,150.5],[466,150.7]],
            [[349,45],[349,130],[390,111],[415,111],[462,44],[460,130]],
            [242,150],[[290,46],[350,46],[350,65],[332,65],[332,93],[290,93]],
            [[227,360],[540,357]],[[333,423],[390,421],[391,480],[333,481]]),
        (2023,[[377,190.5],[489.5,189.4]],
            [[379,86],[377,174],[419,144],[446,144],[488,86],[486,174]],
            [256,191],[[324,88],[378,88],[378,94],[348,94],[350,136],[323,136]],
            [[250,402],[559,401]],[[369,465],[421,467],[421,522],[363,521]])]:
        compare('Sacro Cuore',year,church,anchors,tiled,marks)
        compare('Moro court',year,south_anchor,[left,anchors[0]],well,wells)
        compare('Pamphilj court',year,palace_anchor,edge,opening,court)
    # The cap is in the shadow of the taller buildings. Its centre was
    # estimated in both flights, then constrained to the OSM church axis.
    church = corners(lorenesi().area.exterior,[[30.53,116.8],[30.11,124.86]])
    for year,ends,mark in [(2014,[[1142,492],[1175,490]],[1157.7,433.8]),
                           (2023,[[1162,523],[1197,523]],[1178.7,469.2])]:
        compare('Lorenesi dome',year,church,ends,[[16.453,120.319]],[mark])


def texture_checks():
    # Cross-gradient of the luminance distinguishes projected, slanted
    # smears from course-to-course variation. It does not identify tiles.
    for name,cols,rows in [('agneseTile',13,11),('navCoppi',5,6)]:
        a = np.array(Image.open(ROOT/(name+'.webp')).convert('L'),dtype=np.float32)
        assert a.shape==(rows*16,cols*24)
        dx = cv2.Sobel(a,cv2.CV_32F,1,0)
        dy = cv2.Sobel(a,cv2.CV_32F,0,1)
        skew = np.mean(dx*dy)/np.mean(dx*dx)
        print(name,'decoded derivative cross term',round(float(skew),4))
        assert abs(skew)<.19


def check_render(directory):
    # Re-extract roof/stone transitions in an orthographic WebGL capture.
    # First find the red tile band by hue, only then compare with the plan.
    a = np.array(Image.open(directory/'view-roofeast.jpg').convert('RGB'),dtype=np.float32)
    assert a.shape[:2]==(354,918)
    clay = a[:,:,0]-a[:,:,2]
    v,u = np.indices(clay.shape)
    x = -69-(v+.5-177)/6
    z = -35+(u+.5-459)/6
    rows = []
    for centre in [-73.61,-56.04]:
        q = np.median(clay[:,abs(z[0]-centre)<1.344],axis=1)
        active = x[(q>60)&(x[:,0]>-84)&(x[:,0]<-58),0]
        rows.extend([active.min(),active.max()])
    line = np.median(clay[abs(x[:,0]+74)<2.11,:],axis=0)
    gap = z[0,(line<60)&(z[0]>-70)&(z[0]<-60)]
    strip = np.median(clay[:,abs(z[0]+65.07)<1.244],axis=1)
    slot = x[(strip>60)&(x[:,0]>-71)&(x[:,0]<-58),0]
    rows.extend([gap.min(),gap.max(),slot.min()])
    errors = np.array(rows)-[-81.65,-59.34,-81.65,-59.34,-68.39,-61.75,-65.64]
    print('browser red/stone cuts',np.round(rows,3),'maximum offset',round(abs(errors).max()*6,3),'render pixels')
    assert np.max(abs(errors))<.64


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--views',type=Path)
    cli.add_argument('--renders',type=Path,help='directory with WebGL captures from check.cjs --plates')
    args=cli.parse_args()
    comparisons()
    texture_checks()
    if args.views:
        views(args.views)
    if args.renders:
        check_render(args.renders)


if __name__ == '__main__':
    main()
