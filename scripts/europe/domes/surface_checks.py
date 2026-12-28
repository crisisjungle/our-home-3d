"""Reproject visible changes with frozen station poses. No network by default.

Optional renders include unobstructed aerial and waist-height diagnostic
positions. They are not gallery stations and need not be walkable. The
AGEA products are only for visual inspection in a local scratch directory.
"""
import argparse
import json
from math import cos, radians
from pathlib import Path
import subprocess

import numpy as np

from rome_views import residual
from streets import FRAMES


HERE = Path(__file__).resolve().parent
STATIONS = {p['key']: p for p in json.loads((HERE/'roman_stations.json').read_text())}
WMS = 'https://geoportale.regione.lazio.it/geoserver/wms'
AREAS = {
    # Longitude/latitude bounds in EPSG:4326 WMS 1.1.1, request size,
    # local XZ crop limits and sampling density in pixels per metre.
    'loreto': ((12.4824,41.89432,12.48628,41.89747), 1600, 1750, (-30,110), (-20,110), 7),
    'agnese': ((12.47165,41.89702,12.47415,41.90057), 832, 1584, (-95,55), (-170,170), 4),
}


def reference(directory, site, year, island=False):
    import cv2
    from PIL import Image, ImageDraw

    bbox, w, h, xlim, zlim, res = AREAS[site]
    file = directory/f'agea{year}{site}.jpg'
    layer = 'geonode:2005_IT2000NR_25833_COG' if year==2005 else f'geonode:{year}_AGEA_25833_COG'
    if island:
        xlim,zlim,res = (-10,51),(-70,-5),9
    url = (f'{WMS}?SERVICE=WMS&VERSION=1.1.1&request=GetMap&layers={layer}'
           f'&styles=&FORMAT=image/jpeg&srs=EPSG:4326&bbox={",".join(map(str,bbox))}'
           f'&width={w}&height={h}')
    print(site, year, url)
    if not file.exists():
        part = file.with_suffix('.part')
        subprocess.run(['curl', '-fsS', '--max-time', '60', '--max-filesize', '5000000',
                        '-o', part, url], check=True)
        assert Image.open(part).size == (w, h)
        part.rename(file)
    # Local +Z is right, +X down. The roof eaves in the two years do
    # not coincide due to camera parallax. Retain both unshifted results.
    left, bottom, right, top = bbox
    lon, lat, ox, oz, c, s = FRAMES[site]
    x,z = np.mgrid[xlim[0]:xlim[1]:1/res, zlim[0]:zlim[1]:1/res]
    dx,dz = ox + c*x - s*z, oz + s*x + c*z
    u = (lon+dx/(111320*cos(radians(lat)))-left)/(right-left)*w-.5
    v = (top-lat+dz/111111)/(top-bottom)*h-.5
    pixels = np.asarray(Image.open(file).convert('RGB'))
    image = Image.fromarray(cv2.remap(pixels, u.astype('f'), v.astype('f'), cv2.INTER_LINEAR))
    draw = ImageDraw.Draw(image)
    for X in range(*xlim,10):
        y = res*(X-xlim[0])
        draw.text((1,y+1), str(X), 'yellow', stroke_width=1, stroke_fill='black')
        for Z in range(*zlim,10):
            x = res*(Z-zlim[0])
            draw.line([x-2,y,x+2,y], fill='#efdf47')
            draw.line([x,y-2,x,y+2], fill='#efdf47')
            if X == xlim[0]:
                draw.text((x-4,1), str(Z), 'yellow', stroke_width=1, stroke_fill='black')
    if island:
        outline = json.loads((HERE.parent/'imperiali.json').read_text())['60616316']['line']
        def xy(x,z):
            return round((z-zlim[0])*res),round((x-xlim[0])*res)
        draw.line([xy(*p) for p in outline],fill='#fbdd86',width=2)
        for x,z in [(19.85,-38.84),(22.89,-29.13),(24.06,-24.05),(11.7,-32.66)]:
            u,v = xy(x,z)
            draw.ellipse((u-6,v-6,u+6,v+6),outline='#ffe162',width=2)
        image.save(directory/f'plot{year}.jpg',quality=95)
    else:
        image.save(directory/f'local{site}{year}.jpg', quality=95)


def project(key, points, width):
    station = STATIONS[key]
    size = np.array(station['size'])*width/station['size'][0]
    pos = np.array(station['camera'])
    x,y,z = pos[:3]
    a,b,c = pos[3:6]-pos[:3]
    f = size[1]/(2*np.tan(np.radians(pos[6]/2)))
    pose = [x,y,z,np.arctan2(c,a),np.arctan2(b,np.hypot(a,c)),f]
    return residual(np.c_[points, np.zeros((len(points),2))], size, pose)


def report(label, predicted, measured):
    delta = np.linalg.norm(predicted-np.array(measured), axis=1)
    print(label, len(delta), 'points, RMS px', round(float(np.sqrt(np.mean(delta**2))),3),
          'max', round(float(np.max(delta)),3), 'projected', predicted.round(1).tolist())


def check():
    # Centreline of the lip of the conch, on the 960 px upright views.
    # Each set records the springing, crown and opposite springing.
    for key, measures in [('loretoin_5', [[313,264],[470,103],[628,264]]),
                          ('loretoin_0', [[373,224],[470,115],[571,224]])]:
        for label, spring, crown in [('before floor',5.627,8.153),('current',5.101,7.664)]:
            pts = [[23.004,spring,-2.245],[23.004,crown,0],[23.004,spring,2.245]]
            report(key+' '+label, project(key, pts, 960), measures)
    # Nome – base of the segment and apex on the front course, in the
    # Loreto frame. The fourth shaft cuts off the end on the photo's left.
    arch = [[-20.629,15.538,65.7],[-20.629,12.641,70.93]]
    report('d2_3 pediment', project('d2_3', arch, 960), [[420,562.5],[499,607]])
    # Three centres of partly occluded courtyard shutters and the long
    # ridge. These were used to shape the model, not as pose controls.
    a,c = np.array([64.613,28.819]),np.array([65.343,47.444])
    marks = []
    for j in (0,1,2):
        x,z = a+(c-a)*(j+.5)/5
        marks.append([x-.058,17.02,z])
    marks.append([78.048,23.141,28.381])
    report('d2_3 court',project('d2_3',marks,960),
           np.array([[424,2140],[614,2140],[806,2140],[420,1846]])/4)


INTERIORS = {
    'fiore': [[40,27,0,40.001,0,0,78],[98,17.5,12,102,0,7,72],
              [31,1.63,0,24,0,1.3,71],[92,1.63,-2,99,0,-1,70],
              [118,24.41,0,124,0,0,64]],
    'agnese': [[16.02,21,0,16.021,0,0,62],[10.02,3,1,19.02,0,0,67],
               [13.02,1.63,-.74,17.02,0,.22,72],[20.22,2.1,-4,23.02,0,1,68],
               [16.02,3.33,0,16.021,0,0,54],[13.58,1.63,.14,16.02,0,0,57]],
    'loreto': [[10,21,0,10.001,0,0,62],[4,3,1,13,0,0,67],[7,1.63,-.74,11,0,.22,72],
               [14.2,2.1,-4,17,0,1,68],[15.71,1.63,.42,18.43,.3,0,66],
               [13.24,1.63,.178,23.004,6.601,0,46],[10,12,0,10.001,0,0,67]],
    'nome': [[12.41,21,0,12.411,0,0,62],[6.41,3,1,15.41,0,0,67],
             [9.41,1.63,-.74,13.41,0,.22,72],[16.61,2.1,-4,19.41,0,1,68]],
}
EXTERIORS = {
    'fiore': [[64,214,0,64.01,0,0,48],[8,128,65,87,33,-2,62],[117,176,0,117.001,33,0,45],
              [140,98,-56,114,64,3,54],[28,64,-7,41,40,1,62],[-15,38,0,-15.01,0,0,68],
              [32,1.63,29,27,0,24,76],[-16,1.63,7,-10,0,1,61]],
    'agnese': [[14,104,0,14.001,0,0,45],[34,68,41,15,36,0,62],[32,83,-8,19,19,-3,55],
               [-25,1.63,12,-16,0,8,64],[-14,38,0,-14.001,0,0,58],
               [5,32.4,38,5.1,29.1,41,54],[17,115,-71,17.001,0,-71,52]],
    'loreto': [[-2,123,31,-2.001,0,31,49],[12,84,0,12.001,0,0,49],
               [-12,91,66,-11.999,0,66,44],[23,65,90,-7,26,64,58],
               [-25,49,-3,9,21,-1,51],[-8,1.63,3,-3,0,2,71],[-24,1.63,65,-18,0,64,71],
               [-19,63,22,-18.999,0,22,72],[26,104,42,26.001,0,42,61],
               [-81,16,40,24,17,40,31],[44,12,32,62,17,35,60],[14,73,-16,35,8,33,63]],
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plates', type=Path, help='write the two --plates input files')
    parser.add_argument('--orthos', type=Path, help='AGEA 2014/2023 scratch directory')
    parser.add_argument('--island', type=Path, help='IT2000NR and AGEA before/after the Loreto works')
    args = parser.parse_args()
    check()
    if args.plates:
        args.plates.mkdir(parents=True, exist_ok=True)
        for prefix, shots in [('in', INTERIORS),('out', EXTERIORS)]:
            rows = [dict(id=site,key=f'{prefix}{site}{i}',camera=camera,size=[960,640])
                    for site, group in shots.items() for i,camera in enumerate(group)]
            (args.plates/f'{prefix}.json').write_text(json.dumps(rows, indent=2)+'\n')
    if args.orthos:
        args.orthos.mkdir(parents=True, exist_ok=True)
        for year in (2014,2023):
            for site in AREAS:
                reference(args.orthos, site, year)
    if args.island:
        args.island.mkdir(parents=True, exist_ok=True)
        for year in (2005,2008,2011,2014):
            reference(args.island,'loreto',year,True)


if __name__ == '__main__':
    main()
