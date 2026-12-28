"""Register the Florence north aisle and the fourth bay of the nave.

The Opera del Duomo film at 00:09 and Rijksmuseum RP-P-OB-39.191 identify
the fields. The print distinguishes the star wheels in the fourth aisle
from the earlier perspective wheel in the third. The latter is located
by the photograph, including two piers, the organ archivolts and a
separate check at the corner roundel. Local metres, X east, Z south.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

from intarsia import station, camera_axes, project, arc_error, line_error, rms

HERE = Path(__file__).resolve().parent
THIRD = 51.445
SOURCE = dict(id='ficant_9-raw', title='Florència, Santa Maria del Fiore, interior.JPG',
              author='Joanbanjo', license='CC BY-SA 3.0', frame=[1080,810],
              page='https://commons.wikimedia.org/wiki/File:Flor%C3%A8ncia%2C_Santa_Maria_del_Fiore%2C_interior.JPG',
              url='https://upload.wikimedia.org/wikipedia/commons/5/51/Flor%C3%A8ncia%2C_Santa_Maria_del_Fiore%2C_interior.JPG',
              sha256='1a9b9d42c11669637805af0e10e701f96ffabf15df4ad226a4ac6151e05ef446')
CHECK = dict(id='fiZen_11-raw', title='Santa Maria del Fiore 0036.jpg',
             author='Arnaud 25', license='CC BY-SA 3.0', frame=[1200,1600],
             page='https://commons.wikimedia.org/wiki/File:Santa_Maria_del_Fiore_0036.jpg',
             url='https://upload.wikimedia.org/wikipedia/commons/0/0c/Santa_Maria_del_Fiore_0036.jpg',
             sha256='623c429b6c44127b321d0b8f3ca9a76af096472614304fa3f6f3e8a93c5c51de')


RETURN = dict(id='fipair9',title='Santa Maria del Fiore, Florence Cathedral, interior, 223756.jpg',
              author='Zde',license='CC BY-SA 4.0',frame=[960,640],
              page='https://commons.wikimedia.org/wiki/File:Santa_Maria_del_Fiore,_Florence_Cathedral,_interior,_223756.jpg',
              url='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Santa_Maria_del_Fiore%2C_Florence_Cathedral%2C_interior%2C_223756.jpg/960px-Santa_Maria_del_Fiore%2C_Florence_Cathedral%2C_interior%2C_223756.jpg',
              sha256='e7435132da040d5eb6960faa9cbbff1c3d74699fda8049d74c038d11d51fca18',
              details=[['fiGlazedPanel',[139,481,164,486,162,522,135,518],[108,114]]])
FRAME = dict(id='fiFrame-raw',title='Dante and His Poem by Domenico di Michelino on the north wall of Santa Maria del Fiore.jpg',
             author='Yair Haklai',license='CC BY-SA 4.0',frame=[720,1280],
             page='https://commons.wikimedia.org/wiki/File:Dante_and_His_Poem_by_Domenico_di_Michelino_on_the_north_wall_of_Santa_Maria_del_Fiore.jpg',
             url='https://upload.wikimedia.org/wikipedia/commons/7/7a/Dante_and_His_Poem_by_Domenico_di_Michelino_on_the_north_wall_of_Santa_Maria_del_Fiore.jpg',
             sha256='8fd86e210519eb6124db015d6447c48052543914cf5c553c8d93976a4e496fec')


def transform(q, w, h):
    front, up = camera_axes(q)
    basis = np.array([np.cross(front,up), -up, front])
    ground = np.c_[basis[:,0],basis[:,2],-basis@q[:3]]
    return np.array([[q[5],0,w*.5],[0,q[5],h*.5],[0,0,1]])@ground


def pose(src, q, **data):
    front, up = camera_axes(q)
    eye = q[:3]
    fov = np.degrees(2*np.arctan(src['frame'][1]*.5/q[5]))
    camera = np.r_[eye,eye+front*20,fov,0,up].round(9).tolist()
    return dict(id='fiore', key=src['id'].split('-')[0], source=src['id'],
                index=14 if src['id']==SOURCE['id'] else 15,
                inside=True, walkable=True, size=src['frame'], camera=camera, **data)


def absolute(q):
    out = q.copy()
    out[:3] += [THIRD-q[7],0,-q[14]]
    return out


def image_of(eye, pts):
    front, up = camera_axes(eye)
    delta = np.array(pts)-eye[:3]
    scale = eye[5]/(delta@front)
    return np.c_[540+(delta@np.cross(front,up))*scale, 405-(delta@up)*scale]


def architecture(q):
    camera = absolute(q)
    angles = np.arange(8)*np.pi/4+np.pi/8

    def pier(x,r,y):
        ring = np.c_[x+r*np.cos(angles),np.full(8,y),-9.94+r*np.sin(angles)]
        p = image_of(camera,ring)
        return np.r_[p[:,0].min(),p[:,0].max(),p[:,1].min(),p[:,1].max(),p[np.argmin(p[:,0]),1]]

    # Plinth corners at the inner edges of both octagons. Use the
    # projected silhouette, not the vertical axis through the plinth.
    near = np.r_[pier(41.522,1.54,.57)[[0,4]]-[729,634],
                 pier(41.522,1.54,1.49)[[0,4]]-[732,360],
                 pier(41.522,1.708,.363)[[0,4]]-[675,683]]
    far = np.r_[pier(61.368,1.677,0)[[0,1,3]]-[390,539,385],
                pier(61.368,1.65,1.72)[[0,1,2]]-[392,534,302]]
    organs = image_of(camera,[[122.87,19.36,z*14.86] for z in (-1,1)])-[[311,63],[679,75]]
    return near,far,organs


def aisle():
    # Joins around the red and blue-grey circular strips. The corners on
    # the near panel are intersections, not centres of the two black stones.
    outer = [[425,440],[418,430],[388,421],[337,416],[283,411],[230,409],
             [172,407],[110,408],[40,408],[412,455],[380,464],[340,472],
             [300,478],[250,485],[200,490],[160,494],[110,496],[40,499]]
    inner = [[389,439],[382,433],[346,425],[315,422],[275,420],[214,417],
             [133,416],[72,416],[34,416.5],[5,417.5],[382,446.5],[360,454],
             [332,460],[300,466],[250,474.5],[200,480],[160,483],[110,486],[40,490]]
    q0 = [-8.5,1.68,1.84,.15,-.10,1132,.008,5.86,2.925,2.539,3.4,3.06,1.81,2.81,14.53]
    prior = [2.3,.25,1.2,.2,.13,152,.056,.27,.27,.27,.35,.4,.45,.13,.27]

    def errors(q):
        h = transform(q,*SOURCE['frame'])
        x,r,s,z,hi,lo,d = q[7:14]
        pts = np.array([[x,0,106,440],[-d,lo,310,704],[-d,hi,580,687],
                        [d,lo,329,497],[d,hi,454,495],[0,lo,322,563],
                        [0,hi,500,559],[x-r,r,453,489],[x+r,r,401,411]])
        inv = np.array([[1,0,-x],[0,1,0],[0,0,1]])@np.linalg.inv(h)
        marks = project(h,pts)-pts[:,2:]
        arcs = np.r_[arc_error(inv,r,outer),arc_error(inv,s,inner)]
        joints = line_error(h,z,[[440,408],[524,510],[593,609],[654,702]])
        return marks,arcs,joints

    def residual(q):
        m,a,j = errors(q)
        near,far,organs = architecture(q)
        return np.r_[m[0]/[8,1.1],m[1:].ravel()/4,a/1.5,j/6,
                     near/[3,8,3,12,5,12],far/7,organs.ravel()/8,(q-q0)/prior]

    q = least_squares(residual,q0).x
    h = transform(q,*SOURCE['frame'])
    m,a,j = errors(q)
    # Two centre marks on the dark inserts reserved for a check. The
    # rectangular frames furnish the fitted corners above.
    _,_,_,_,hi,lo,d = q[7:14]
    checks = [[-d*.5,(lo+hi)/2],[d*.5,(lo+hi)/2]]
    other = project(h,checks)-np.array([[429,619],[403,522]])
    corner = image_of(absolute(q),[[THIRD+6.919,0,-6.919]])-[[634,390]]
    near,far,organs = architecture(q)
    fields = dict(marks=len(m),rmsPx=rms(m),arcSamples=len(a),arcRmsPx=rms(a),
                  lineSamples=len(j),lineRmsPx=rms(j),checks=len(other),
                  checkRmsPx=rms(other),dimensions=q[7:].round(5).tolist(),
                  dimensionsOrder=['wheelOffset','radius','innerRadius','joint','hi','lo','tablet','north'],
                  nearSilhouetteRmsPx=rms(near.reshape(-1,2)),farAxisRmsPx=rms(far),
                  organTipsRmsPx=rms(organs),cornerRoundelCheckPx=rms(corner))
    return pose(SOURCE,absolute(q),**fields),h


def nave():
    # The relevant floor occupies only the last 107 rows of a portrait.
    # Constrain the visible quincunx, leave the adjoining square alone.
    q0 = [-13.5,1.62,2.6,.09,.427,1250,0.,1.669,5.57]
    prior = [3,.185,1.4,.376,.174,188,.014,.089,.117]

    def errors(q):
        h = transform(q,*CHECK['frame'])
        a,w = q[7:]
        pts = np.array([[0,0,380,1546.6],[a,-a,275,1532.8],[a,a,524,1532.8],
                        [-a,-a,212,1562.6],[-a,a,501,1563.1]])
        joint = line_error(h,w/2,[[618,1509],[611,1522],[575,1575],[558,1596]])
        return project(h,pts)-pts[:,2:],joint

    def residual(q):
        m,j = errors(q)
        return np.r_[(m/[5,1.3]).ravel(),j/7,(q-q0)/prior]

    q = least_squares(residual,q0).x
    m,j = errors(q)
    fields = dict(marks=len(m),rmsPx=rms(m),lineSamples=len(j),lineRmsPx=rms(j),
                  dimensions=q[7:].round(5).tolist(),referenceOnly=CHECK)
    # A repeated module, therefore no unique camera station.
    return dict(key='fiZen_11',**fields),transform(q,*CHECK['frame'])


def project_wall(q,pts):
    front,up = camera_axes(q)
    delta = pts-q[:3]
    t = q[5]/(delta@front)
    return np.c_[360+(delta@np.cross(front,up))*t,640-(delta@up)*t]


def north_fit():
    # Aperture centre and lower corners refer to the glass, inside the splays.
    # The eastern attached pier is partly hidden behind the free pier.
    q0 = np.array([74.2,1.58,13.7,-1.625,.17,864.,.005])
    sigma = np.array([3.,.184,2.,.131,.056,74,.031])
    pts = np.array([
        [61.368,3.181,-18.96,104,758],[61.368,13.1,-18.96,111,517],
        [71.291,3.618,-18.559,355,738],[71.291,5.938,-18.559,354,678],
        [71.291,6.898,-18.49,354,652],[69.841,3.618,-18.559,317,739],
        [72.741,3.618,-18.559,399,737],[76.36,.01,-16.13,499,859],
        [76.36,3.472,-16.13,497,740],[76.36,7.23,-17.59,496,630],
        [74.119,7.23,-17.59,429,635],[78.601,7.23,-17.59,564,628],
        [71.291,10.42,-18.89,352,566],[71.291,20.88,-18.89,348,313],
        [70.041,10.42,-18.89,318,566],[72.541,10.42,-18.89,383,565]])
    hold = np.array([[61.368,0,-18.96,96,853],[81.214,13.10,-18.96,614,499],
                     [71.291,9.42,-18.64,351,593]])
    weight = np.array([13,14,6,6,7,6,6,7,15,9,15,15,10,12,10,10])
    def projection(q,points):
        return project_wall(q,points[:,:3])
    def seam(q):
        h = transform(q,*FRAME['frame'])
        return line_error(h,8.238,[[453,1074],[506,1079],[616,1083],[694,1083]])
    def score(q):
        unscaled = projection(q,pts)-pts[:,3:]
        return np.r_[(unscaled/weight[:,None]).ravel(),seam(q)/5,(q-q0)/sigma]
    q = least_squares(score,q0).x
    fitted = projection(q,pts)-pts[:,3:]
    checked = projection(q,hold)-hold[:,3:]
    data = dict(marks=len(pts),rmsPx=rms(fitted),checks=len(hold),checkRmsPx=rms(checked),
                lineSamples=len(seam(q)),lineRmsPx=rms(seam(q)))
    return pose(FRAME,q,**data),transform(q,*FRAME['frame'])


def crop_list(wheel,flower,frame):
    # One crop per subject. fiQuarto is a bank of local stone samples
    # used by quarto_stones.py to cut the three patterns in the engraving.
    def tile(name,h,x,z,u,v,width,height):
        p = project(h,[[x,z],[u,z],[u,v],[x,v]])
        return [name,p.round(6).ravel().tolist(),[width,height]]

    seal = tile('fiSeal',flower,-2.32,-2.32,2.32,2.32,912,912)
    tiles = [tile('fiAxle',wheel,-2.42,0,2.42,3.47,1056,704),
             tile('fiSill',wheel,-3.179,1.538,-2.551,3.445,182,474),
             tile('fiWheel',wheel,2.42,-3.48,9.38,3.48,990,990),
             tile('fiChain',wheel,1.696,3.437,3.836,6.28,387,448),
             tile('fiLedger',wheel,3.836,3.437,7.057,6.28,458,372),
             tile('fiQuarto',wheel,-2.434,2.024,2.476,3.492,980,269),
             tile('fiSpokes',wheel,-2.434,2.024,2.476,3.492,980,269)]
    # No visitor silhouettes in these source rectangles. The dark stone
    # shaft and the small side panel are taken from their shaded faces.
    tiles.extend([
        ['fiPlinth',[738,364,976,387,965,762,735,635],[611,679]],
        ['fiDado',[62,249,114,257,114,310,62,308],[208,176]],
        ['fiWoodGrain',[136,160,163,161,164,281,138,281],[127,384]]
    ])
    # A four-panel upper shutter, the five recesses, a strip of the
    # wood rail, and the actual red diamond by the south-side barrier.
    north = [
        ['fiBooth',[438,648,552,644,553,723,440,726],[209,151]],
        ['fiCrest',[311,653,399,649,399,673,311,675],[197,59]],
        ['fiPew',[236,924,394,921,394,930,236,935],[321,24]],
        tile('fiRosa',frame,74.68,10.152,75.014,10.367,211,117),
        tile('fiLace',frame,74.051,9.147,75.291,9.962,416,274)
    ]
    return seal,tiles,north


def depth_plates(north):
    """Repeat each oblique detail with the near plane farther from the eye."""
    c = np.array(north['camera'])
    eye,up = c[:3],c[8:]
    front = c[3:6]-eye
    front /= np.linalg.norm(front)
    right = np.cross(front,up)
    focal = 405/np.tan(np.deg2rad(c[6]/2))
    for key,u,v,fov in [('timber',184,222,10.7),('arch',548,157,9.6),('cornice',534,81,7.6)]:
        look = front+right*(u-540)/focal-up*(v-405)/focal
        for tag,near in [('near',.043),('far',.5)]:
            camera = np.r_[eye,eye+22*look,fov,0,up]
            yield dict(id='fiore',key='north-'+key+'-'+tag,size=[729,612],
                       inside=True,walkable=True,camera=camera.tolist(),nearClip=near)


def read_depth(folder):
    import cv2 as cv
    for name in ('timber','arch','cornice'):
        def read(tag):
            filename = folder/('view-north-'+name+'-'+tag+'.jpg')
            data = cv.imread(str(filename))
            if data is None:
                raise FileNotFoundError(filename)
            return data.astype('f')
        delta = np.abs(read('near')-read('far')).mean(axis=2)
        n,_,stats,_ = cv.connectedComponentsWithStats(np.uint8(delta>42))
        print('near-plane difference',name,'mean',round(float(delta.mean()),3),
              'pixels over 42',int(np.sum(delta>42)),
              'largest region',int(stats[1:,4].max()) if n>1 else 0)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--write',action='store_true')
    p.add_argument('--photos',type=Path,help='Optional cache. Only check files, never fetch.')
    p.add_argument('--depth-plates',type=Path,help='Write optional comparison views for check.cjs')
    p.add_argument('--depth-renders',type=Path,help='Read the matching rendered views')
    args = p.parse_args()
    a,h = aisle()
    if args.depth_plates:
        args.depth_plates.write_text(json.dumps(list(depth_plates(a)),indent=2)+'\n')
    if args.depth_renders:
        read_depth(args.depth_renders)
    n,_ = nave()
    f,flower = station(1,False)
    y,v = north_fit()
    seal,tiles,north = crop_list(h,flower,v)
    src = HERE/'photographs.json'
    sheets = HERE/'atlases.json'
    records = HERE/'quarto.json'
    checks = HERE/'quarto_checks.json'
    data = json.loads(src.read_text())
    atlas = json.loads(sheets.read_text())
    by_id = {row['id']:row for row in data}
    previous = by_id[f['source']]
    present = [tile for tile in previous['details'] if tile[0]=='fiSeal']
    current = dict(SOURCE,details=tiles)
    keys = [seal[0]]+[key for key,_,_ in tiles+RETURN['details']+north]
    for row in (a,n,y):
        print(row['key'], row['marks'], 'points RMS px', row['rmsPx'], 'dimensions',row.get('dimensions',[]))
    if args.photos:
        for item in (SOURCE,CHECK,previous,RETURN,FRAME):
            file = args.photos/(item['id']+'.jpg')
            if sha256(file.read_bytes()).hexdigest()!=item['sha256']:
                raise ValueError(f'Check file and provenance of {file} before using')
    if args.write:
        def write(path, value):
            path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
        previous['details'] = [tile for tile in previous['details'] if tile[0]!='fiSeal']+[seal]
        data = [row for row in data if row['id'] not in [SOURCE['id'],RETURN['id'],FRAME['id']]]+[current,RETURN,dict(FRAME,details=north)]
        atlas['atlasQuarto'] = keys
        write(records,[a,y])
        write(checks,n)
        write(src,data)
        write(sheets,atlas)
        return
    source = by_id[SOURCE['id']]
    if any(by_id[row['id']]['sha256']!=row['sha256'] for row in (SOURCE,RETURN,FRAME)):
        raise ValueError('The registered photograph has changed')
    if atlas.get('atlasQuarto')!=keys:
        raise ValueError('The registered source or atlas has changed')
    known = present+source['details']+by_id[RETURN['id']]['details']+by_id[FRAME['id']]['details']
    if len(known)!=len(keys):
        raise ValueError('Missing crop')
    for x,expected in zip(known,[seal]+tiles+RETURN['details']+north):
        if x[0]!=expected[0] or x[2]!=expected[2]:
            raise ValueError(f'Crop {x[0]} changed')
        np.testing.assert_allclose(x[1],expected[1],atol=.03,rtol=0)
    for fitted,stored in zip([a,y],json.loads(records.read_text()),strict=True):
        if any(fitted[key]!=stored[key] for key in ['id','key','source','index','size']):
            raise ValueError('The recorded station is no longer the one in the room')
        for key in ('rmsPx','checkRmsPx','lineRmsPx'):
            np.testing.assert_allclose(fitted[key],stored[key],atol=.015,rtol=0)
        np.testing.assert_allclose(fitted['camera'],stored['camera'],atol=.001,rtol=0)
    np.testing.assert_allclose(n['dimensions'],json.loads(checks.read_text())['dimensions'],atol=.001)
    print(len(known),'source crops, 2 stations and 1 relative pattern verified')


if __name__=='__main__':
    main()
