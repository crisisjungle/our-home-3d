"""Build the small, offline Kirkjufell terrain layers from local geographic crops.

Coordinates are metres east, north relative to the Visit West Iceland falls marker.
The visual reference is late summer. See docs/modules/iceland.md for source credits.
"""
import argparse
import base64
import json
from pathlib import Path
import zlib

import cv2
import numpy as np
import rasterio as rio
from rasterio.features import rasterize
from rasterio.enums import Resampling
from rasterio.warp import reproject, transform
from scipy.ndimage import gaussian_filter, median_filter, distance_transform_edt
from shapely.geometry import LineString, Polygon

from fetch import LOCAL
from aerial import aerial

OUT = Path(__file__).resolve().parents[2]/'web/iceland'


def crop(src, e, n, columns, rows, step, band=1):
    a = np.empty((rows, columns), dtype=np.float32)
    with rio.open(src) as data:
        reproject(rio.band(data, band), a, dst_crs=LOCAL, dst_nodata=-100,
                  dst_transform=rio.transform.from_origin(e-step/2, n+step/2, step, step),
                  resampling=Resampling.bilinear)
    return a


def fade(x):
    x = np.clip(x, 0, 1)
    return x*x*(3-2*x)


def blend(a, b, weight):
    return a*(1-weight)+b*weight


def shore_distance(shores, e, n, columns, rows, step):
    # Follow the connected coastline from Grundarfjörður around Kirkjufell.
    # Extend beyond the working rectangle before closing the offshore polygon.
    lines = dict(shores)
    path = []
    for key in [593444818,947806447,947806440,947806437,947806434,1560785126,7993023]:
        if path and not np.allclose(path[-1],lines[key][0],atol=.2):
            raise ValueError('Coastline changed, check OSM connectivity')
        path += lines[key]
    offshore = Polygon(path+[[path[-1][0],10000],[path[0][0],10000]]).buffer(0)
    mask = rasterize([offshore], out_shape=(rows,columns),
                     transform=rio.transform.from_origin(e-step/2,n+step/2,step,step))
    if not np.any(mask):
        return np.full((rows,columns),500)
    if np.all(mask):
        return np.full((rows,columns),-500)
    distance = distance_transform_edt(1-mask)-distance_transform_edt(mask)
    return gaussian_filter(distance,.76)*step


def coastline(h, distance, x, y):
    # Narrow shingle margin with a small, deterministic rough edge.
    edge = distance + .8*np.sin(.47*y+.2*x)*np.cos(.9*x+.4*y) + .63*np.sin(.16*x-.29*y)
    sea = np.minimum(-.14,-.52+.14*edge)
    dry = np.maximum(h,np.minimum(1.4,.27+.26*edge))
    aligned = blend(sea, dry, fade((edge+1.8)/4.0))
    weight = fade((x+1390)/430)*fade((y+470)/167)*fade((3100-y)/320)*fade((2340-x)/470)
    return blend(h,aligned,weight)


def riverbed(x, y, h):
    # Neither DEM resolves a vertical drop. The two bed steps, pools and shore
    # are fitted by hand from the 1991 orthomosaic and ground photographs.
    reach = np.array(json.loads((OUT/'river.json').read_text()))
    center, width, level = [np.interp(x, reach[:, 0], c) for c in reach.T[1:]]
    offset = y-center
    small = np.sin(x*1.87+y*1.34)*np.sin(y*.86+x*.16)
    rough = .7*np.cos(y*1.42+x*.8)+.7*np.sin(x*2.13-y)+.72*small
    edge = np.abs(offset)-width + rough*.55 + .82*np.cos(.73*y+.41*x)
    upper = x-3.3-.42*y
    lower = x-57+.43*(y-6)
    water = np.where((x > -2) & (x < 16), blend(19.47, 10.85, fade((upper+.7)/2.0)), level)
    water = np.where((x > 48) & (x < 71), blend(8.91, 2.23, fade((lower+.4)/2.4)), water)
    # Low, wet shelves behind the two lips. Retain a high edge only outside the river.
    bed = water - 1.18 + rough*.29 + .19*np.sin(offset*.84+x*.16)
    bed -= 1.3*np.exp(-np.square((upper-6)/4))+.65*np.exp(-np.square((lower-6)/4))
    bank = np.maximum(h, water+.85+rough*.29)
    g = fade((edge+1.6)/3.8)
    banks = blend(bed, bank, g)
    # Joined rock shelves at asymmetric positions in the two falls. Each
    # outcrop reaches from the bed to the crest, with recesses for the jets.
    def shoulder(banks, lip, top, rock, gap):
        for n, radius, extend in rock:
            across = np.abs(y-n)/(radius + .2*small + .1*np.sin(y*7))
            release = lip-extend+.25*rough+gap*np.cos(1.2*y+.31*x)
            face = fade((.91-release)/1.31)*fade((lip+6)/4)*fade((1.12-across)/.42)
            peak = top+.69-.58*np.minimum(1,across**2)+.25*rough
            banks = blend(banks,np.maximum(banks,peak),face)
        return banks
    banks = shoulder(banks,upper,19.49,
                     [(-12,3.28,1.85),(-7.25,.65,1.35),(1.8,2.96,2.94),(11.4,3.9,2.5)],.4)
    banks = shoulder(banks,lower,8.96,
                     [(-6,2.8,2.7),(2.1,.83,1.88),(7.95,2.31,2.72),(19,4.1,3.0)],.51)
    # A shallow sill interrupts the southern jet of the lower fall, three
    # metres above the plunge pool. Anchor the two whitewater meshes to it.
    shelf = fade((lower+.32)/1.56)*fade((4.35-lower-.29*y+.19*rough)/1.42)
    shelf *= fade((y+6.1)/2.4)*fade((4.55-y+.46*small)/2.84)
    banks = blend(banks, np.maximum(banks, 5.47+.19*rough-.07*y), shelf)
    influence = fade((7-edge)/5.6)*fade((y+36)/16)*fade((100-x)/18)
    return blend(h, banks, influence)


def channel(x, y, h):
    # This reach meanders back on itself. Parameterise its centre by northing
    # using the 1991 orthomosaic and the low cells in the two metre survey.
    reach = np.array(json.loads((OUT/'upstream.json').read_text()))
    center, width, level = [np.interp(y, reach[:, 0], c) for c in reach.T[1:]]
    offset = np.abs(x-center)
    texture = .33*np.sin(.86*x+.5*y)+.45*np.cos(.4*y-.22*x)+.28*np.cos(x*.3+y*.74)
    margin = width-offset+texture
    bed = level-.87+.29*texture
    edge = blend(np.maximum(h,level+.65+.27*texture),bed,fade((margin+1.36)/3.6))
    influence = fade((margin+6.3)/5.4)*fade((-y-17)/12)*fade((y+858)/68)
    return blend(h,edge,influence)


def grids(src, shores):
    # Median height offset measured over overlapping terrestrial cells. This
    # local alignment avoids mixing an ellipsoid with mean sea level.
    bb = [-1200, 2800, 601, 921, 4]
    national = crop(src/'is10.tif', *bb)
    arctic = crop(src/'arctic2.tif', *bb)
    mask = (national > 10) & (national < 450)
    offset = float(np.median(arctic[mask]-national[mask]))
    print('ArcticDEM -> ÍslandsDEM local vertical offset', round(offset, 3), 'm')
    for e,n,cols,rows,step,q in [
            (-25600,25600,257,257,200,1), (-4800,4800,481,481,20,4),
            (*bb,10), (-148,120,705,545,.5,40), (-200,2152,441,701,2,20)]:
        opts = (e,n,cols,rows,step)
        x,y = np.meshgrid(e+np.arange(cols)*step, n-np.arange(rows)*step)
        national = crop(src/('is50.tif' if step > 20 else 'is10.tif'), *opts)
        h = np.maximum(-4,national)
        if step <= 4:
            a = crop(src/'arctic2.tif', *opts)-offset
            # Preserve ridges. Remove rare isolated spikes and lower-confidence sea ice / water.
            med = median_filter(a, size=3)
            a = np.clip(a, med-4, med+4)
            h = blend(h, a, fade((h+1)/7))
            if step>=2:
                summit = (x>-460) & (x<940) & (y>580) & (y<2460)
                high = h[summit].max()
                print('Uncorrected local peak', round(high, 2), 'm')
                h -= (high-463)*fade((h-330)/120)*summit
                if step == 2:
                    # Limit the edge sharpening to actual changes of gradient
                    # in steep rock. Do not lift the measured peak or the coast.
                    dz, dx = np.gradient(h,step)
                    slope = np.hypot(dx,dz)
                    weight = fade((slope-.35)/.58)*fade((463-h)/8.)
                    # Never introduce repeating steps on the mountain. Sharpen
                    # the observed ledges, keeping horizontal extent and density
                    # tied to the measured breaks of slope on each aspect.
                    ledges = h-gaussian_filter(h,2.32)
                    fine = h-gaussian_filter(h,.89)
                    h += weight*np.clip(.56*ledges+.66*fine,-1.12,1.12)
            else:
                h = riverbed(x,y,a)
            if step in (.5,4):
                h = channel(x,y,h)
        if step <= 20:
            # Sentinel dark-water classification removes spurious dry patches in the ocean.
            rgb = np.stack([crop(src/'july.tif', *opts, i) for i in [1,2,3]])
            sea = ((rgb[2]>rgb[0]*1.21) & (rgb[0]<38) & (rgb[1]<68) &
                   (h<3.8) & ((x>140)|(y>130)|(x<-160)))
            h = np.where(sea, np.minimum(h,-1.2), h)
            dist = shore_distance(shores,*opts)
            if step==.5:
                # The mapped shoreline extends into the lower plunge pool.
                h = blend(h,coastline(h,dist,x,y),fade((x-77)/17))
            elif step!=2:
                h = coastline(h,dist,x,y)
        # Only low-frequency surfaces meet at ring seams. Runtime matches the exact
        # interpolant of the coarser layer along those seams.
        values = np.rint(np.maximum(-4,h)*q).astype('<i2')
        # Predict each row using the left neighbour, then difference those gradients vertically.
        values[:,1:] -= values[:,:-1]
        values[1:,:] -= values[:-1,:]
        yield dict(e=e,n=n,nx=cols,ny=rows,step=step,scale=q,
                   z=base64.b64encode(zlib.compress(values.tobytes(),9)).decode('ascii'))


def osm(src):
    # Only a geometric extract. Exclude names, addresses, contributors and other metadata.
    data = json.loads((src/'osm.json').read_text())
    result = dict(license='© OpenStreetMap contributors · ODbL 1.0',
                  source='https://www.openstreetmap.org/copyright',
                  date=data['osm3s']['timestamp_osm_base'], origin=[64.926214,-23.312376],
                  units='local AEQD, metres east and north', roads=[], houses=[], shores=[])
    widths = dict(primary=7.2,tertiary=6,residential=5.2,unclassified=4,service=3.4,
                  path=1.26,footway=1.4,steps=1.4,track=2.7)
    for obj in data['elements']:
        tags = obj['tags']
        if not obj.get('geometry') or tags.get('tunnel') or not (
                tags.get('natural')=='coastline' or
                tags.get('building') or tags.get('highway') in widths):
            continue
        nodes = obj['geometry']
        x,y = transform('EPSG:4326',LOCAL,[p['lon'] for p in nodes],[p['lat'] for p in nodes])
        if min(np.hypot(x,y)) > 4500:
            continue
        p = np.column_stack((x,y))
        if tags.get('natural')=='coastline':
            result['shores'].append([obj['id'],np.round(p,1).tolist()])
        elif tags.get('building') and len(p)>=4:
            c = p[:-1].mean(axis=0)
            edges = np.diff(p, axis=0)
            longest = edges[np.argmax(np.linalg.norm(edges,axis=1))]
            angle = np.arctan2(longest[1],longest[0])
            s,k = np.sin(angle),np.cos(angle)
            w,d = np.ptp((p-c) @ [[k,-s],[s,k]],axis=0)
            if min(w,d)<2:
                continue
            result['houses'].append([obj['id'],round(c[0],1),round(c[1],1),round(w,1),
                                     round(d,1),round(angle,3)])
        elif tags.get('highway') in widths:
            coords = np.round(np.asarray(LineString(p).simplify(.44).coords),1).tolist()
            result['roads'].append([obj['id'], widths[tags['highway']], coords])
    return result


def texture(name, a, quality=86):
    ok = cv2.imwrite(str(OUT/(name+'.webp')), a, [cv2.IMWRITE_WEBP_QUALITY, quality])
    if not ok:
        raise ValueError(name)


def textures(src,shores):
    # Bake local land cover only, avoiding dark water bleed and bright green L2A artefacts on crags.
    args = (-4995,5995,1000,900,10)
    rgb = np.stack([crop(src/'july.tif',*args,i) for i in (3,2,1)],axis=2)
    b,g,r = rgb.transpose(2,0,1)
    invalid = ((b>r*1.17)&(r<50))|(g>151)|(r<24)
    yy,xx = distance_transform_edt(invalid,return_distances=False,return_indices=True)
    rgb[invalid] = rgb[yy[invalid],xx[invalid]]
    ortho = crop(aerial(src),-699.5,2399.5,1800,2600,1)
    # Suppress old cast shadows and large-scale differences in exposure.
    band = ortho-gaussian_filter(ortho, 9.)
    relief = .66*band+.74*(ortho-gaussian_filter(ortho,1.9))
    contrast = 1+gaussian_filter(np.abs(band),11.)/17.
    texture('crags',np.clip(128+relief*3.47/contrast,19,236).astype(np.uint8),87)
    texture('land',np.clip(rgb,0,255).astype(np.uint8),90)
    shadows(src,shores)
    materials(src)


def shadows(src,shores):
    # Separate large-scale visibility from the albedo. Red and green store
    # terrain shadows in the two solar directions, blue is distance to shore.
    args = (-4997.5,5997.5,2000,1800,5)
    dem = crop(src/'is10.tif', *args)
    d = shore_distance(shores, *args)
    yy,xx = np.mgrid[:1800,:2000]
    inside = (xx>800) & (xx<1390) & (yy>620) & (yy<1270)
    water = np.where(inside, d<0, dem<.1)
    dem[water] = 0
    shore = np.clip(distance_transform_edt(water)*12.75,0,255)
    def sunlight(azimuth, altitude, reach):
        horizon = np.zeros_like(dem)
        for d in np.geomspace(1,reach,60):
            dx = round(d*np.sin(azimuth))
            dy = round(d*np.cos(azimuth))
            block = np.roll(dem,(dy,dx),(0,1))-dem-d*5*np.tan(altitude)
            horizon = np.maximum(horizon,block/(3+d*.015))
        return gaussian_filter(255*(1-fade(horizon)),.68)
    sun=json.loads((OUT/'sun.json').read_text())
    def visibility(name,reach):
        west,up,north=sun[name]
        return sunlight(np.arctan2(west,north),np.arctan2(up,np.hypot(west,north)),reach)
    texture('shade',np.stack([shore,visibility('dusk',820),visibility('day',152)],
                            axis=2).astype(np.uint8),94)


def materials(src):
    for i,name in enumerate(['aerial_rocks_01','aerial_rocks_04','rock_face_04']):
        a = cv2.imread(str(src/(name+'.jpg')))
        texture(['grass','lichen','basalt'][i],cv2.resize(a,(768,768),interpolation=cv2.INTER_AREA),84)
    for name,key in [('kloppenheim_07_puresky','night'),('kloppenheim_03_puresky','day'),('belfast_sunset_puresky','dusk')]:
        a = cv2.imread(str(src/(name+'.hdr')),cv2.IMREAD_UNCHANGED)[:1024]
        # Log compression to retain the radiance range of the sky, not the black lower hemisphere.
        packed = np.clip(np.log2(1+a*dict(day=2.2,dusk=.68,night=4.)[key])*68.,0,255).round().astype(np.uint8)
        if key=='night':
            packed=cv2.resize(packed,(2048,512),interpolation=cv2.INTER_AREA)
        texture(key,packed,94)


def run(src):
    survey = osm(src)
    for label, data in [('relief',list(grids(src,survey['shores']))),('map',survey)]:
        (OUT/(label+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    textures(src,survey['shores'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    run(parser.parse_args().folder)
