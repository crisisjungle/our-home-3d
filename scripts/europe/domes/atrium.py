"""IPR feature 71428 on Pařížská, outside the north edge of Florence.

The August 2009 mesh describes a glazed pool hall with its lowest face at
+7.15 m. The later terrain and construction-year aerial no longer coincide
with this volume. Keep the original survey and use its facets as the sole
support for the visible mullions. Historical orthos are measurement only.
"""
import argparse
import hashlib
import json
import struct
import sys
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

import cv2 as cv
import numpy as np


HERE = Path(__file__).resolve().parent
WEB = HERE.parents[2]/'web/europe'
CACHE = Path('/tmp/ai-runs/home/europe/domes/study/edges')
SERVER = 'https://gs-pub.praha.eu/arcgis/rest/services/ort/ortofotomapa_archiv/MapServer/export'
GRID = (-743036,-1042574,-742868,-1042406)
# Screen-space transects in the two local rectifications, 16 px/m.
# First the descending glass to the right of the rounded ridge, then
# courses away from the hotel. Do not combine offsets between flights.
MARKS = {
    64:([79,100,122,143,164,186,207,229,250,271,293,314],
        [180,199,218,238,257,276,296,315,335,354,373]),
    132:([127,148,168,189,210,231,253,274,295,318],
         [177,196,215,233,253,272,290,309,328]),
}


def shell():
    raw = zlib.decompress((WEB/'prague/data/city.bin').read_bytes())
    size = struct.unpack_from('<I',raw)[0]
    metadata = json.loads(raw[4:4+size])
    base = (size+7)&~3
    owner = metadata['features'].index(['71428','200908','7-1'])

    def read(m,k,dtype,n):
        return np.frombuffer(raw, dtype, n, base+m[k])

    def group(key):
        m = metadata['meshes'][key]
        ids = read(m,'owner','<u2',m['length']//3)
        faces = read(m,'ind','<u4',m['length']).cumsum(dtype='uint32').reshape(-1,3)
        xyz = read(m,'pos','<i2',m['count']*3).reshape(3,-1).cumsum(axis=1).astype('<i2').T
        xyz = xyz/[m['scale'],100,m['scale']]
        which = faces[ids==owner]
        uv = None
        if 'uv' in m:
            pages = metadata['atlas']['wallPages']
            uv = read(m,'uv','<u2',m['count']*2).reshape(2,-1).T
            uv = uv*np.array([4096.,pages[int(key[4:])]])/65535.
        return xyz,which,uv

    a,ids,_ = group('roofs')
    triangles = a[ids]
    baseY = float(triangles[:,:,1].min())
    shell = triangles[triangles[:,:,1].max(axis=1)>baseY]
    assert len(shell)==8
    verts,faces = np.unique(shell.reshape(-1,3),axis=0,return_inverse=True)
    faces = faces.reshape(-1,3)
    rows = json.loads((WEB/'prague/streets/gable.json').read_text())
    # Continue the same assigned masonry down from each exposed bottom
    # edge, using the UV coordinates of that edge in the actual gable atlas.
    walls = []
    for key,entries in rows['faces'].items():
        choices = [r for r in entries if r[0]==owner]
        if not choices:
            continue
        a,ids,uv = group(key)
        for face in ids:
            bottom = face[a[face,1]==baseY]
            if len(bottom)!=2:
                continue
            (u,v),(u2,v2) = uv[bottom]
            rec = next(r for r in choices if r[2]-.04<=u<=r[4]+.04 and r[3]-.04<=v<=r[5]+.04)
            _,_,l,t,r,b,x,y,w,h = rec
            u0,u1 = [round((x+w*(q-l)/(r-l))/rows['size'][0],7) for q in (u,u2)]
            v = round((y+h*(v-t)/(b-t))/rows['size'][1],7)
            walls.append([*a[bottom[0],::2],*a[bottom[1],::2],u0,u1,v,
                          round((y+2)/rows['size'][1],7)])
    assert len(walls)==4
    print('IPR',owner,'lower face',baseY,'glass',len(shell),'supports',len(walls))
    return dict(owner=owner,base=baseY,vertices=verts.tolist(),facets=faces.tolist(),walls=walls)


def controls():
    for layer,marks in MARKS.items():
        for key,v in zip(('u','v'),marks):
            i = np.arange(len(v))
            slope,b = np.polyfit(i,v,1)
            error = np.sqrt(np.mean((v-b-slope*i)**2))
            print(f'Layer {layer} axis {key} | {len(v)} marks, pitch {slope/16:.4f} m, RMS {error:.3f} px')


def ground(cache):
    """Raise the exposed excavation to the neighbouring surveyed relief.

    ČÚZK DMR 5G uses the same S-JTSK and Bpv as IPR. Its 2 m ground
    model is served on a 1 m interpolated grid for this check. Never
    overwrite the IPR source. Save only affected vertex references and
    centimetres in the app's composite mode.
    """
    import rasterio
    sys.path.insert(0,str(HERE.parent/'prague'))
    from survey import TO_GRID,convert,RIVER
    cache.mkdir(parents=True,exist_ok=True)
    img = cache/'dem5.tif'
    if not img.exists():
        url = 'https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer/exportImage'
        params = dict(f='image',bbox=','.join(map(str,GRID)),bboxSR=5514,imageSR=5514,
                      size='168,168',pixelType='F32',interpolation='RSP_BilinearInterpolation',format='tiff')
        with urllib.request.urlopen(url+'?'+urllib.parse.urlencode(params),timeout=48) as source:
            buf = source.read()
            if buf[:2] not in (b'II',b'MM'):
                raise ValueError('The ČÚZK service did not return a GeoTIFF')
            img.write_bytes(buf)
    with rasterio.open(img) as ds:
        assert tuple(ds.bounds)==GRID and ds.height==ds.width==168
        dem = ds.read(1)
    checksum = hashlib.sha256(dem.astype('<f4').tobytes()).hexdigest()
    if checksum!='656f18482097f0f7ce80e94d6c9cb0cb7b9f80008e02a119376c580d7ed35e13':
        raise ValueError('The relief has been revised. Recheck ground levels against 71428 before using it.')
    raw = zlib.decompress((WEB/'prague/data/city.bin').read_bytes())
    size = struct.unpack_from('<I',raw)[0]
    m = json.loads(raw[4:4+size])['meshes']['terrain']
    pos = np.frombuffer(raw,'<i2',m['count']*3,((size+7)&~3)+m['pos']).reshape(3,-1)
    x,y,z = pos.cumsum(axis=1).astype('<i2')/np.array([[m['scale']],[100],[m['scale']]])
    # Limit the change to the old forecourt, bounded to the north by
    # Dvořákovo nábřeží, and to the east by the surviving service wing.
    margin = np.minimum.reduce((x-459,505-x,-589-z,z+628.7+.423*(x-476)))
    ids = np.where(margin>0)[0]
    a,b = convert(x[ids],z[ids],TO_GRID)
    sample = cv.remap(dem,np.float32(a-GRID[0]-.5),np.float32(GRID[3]-b-.5),cv.INTER_LINEAR).ravel()-RIVER
    weights = np.clip(margin[ids]/5.8,0,1)
    rise = np.maximum(0,sample-y[ids])*weights**2*(3-2*weights)
    slots = np.where(rise>.038)[0]
    print(f'ČÚZK | {len(slots)} excavation vertices, median {np.median(rise[slots]):.3f}, max {max(rise):.3f} m')
    return [[int(q),float(x[q]),float(z[q]),int(round(y[q]*100)),int(round((y[q]+rise[j])*100))]
            for j in slots for q in [ids[j]]]


def archive(cache):
    sys.path.insert(0,str(HERE.parent/'prague'))
    from survey import TO_GRID,convert
    cache.mkdir(parents=True,exist_ok=True)
    for index in MARKS:
        pic = cache/f'prague{index}.jpg'
        params = dict(bbox=','.join(map(str,GRID)),bboxSR=5514,imageSR=5514,size='1344,1344',
                      format='jpg',f='image',layers='show:'+str(index))
        if not pic.exists():
            with urllib.request.urlopen(SERVER+'?'+urllib.parse.urlencode(params),timeout=48) as source:
                data = source.read()
                if not data.startswith(b'\xff\xd8'):
                    raise ValueError('IPR archive unavailable')
                pic.write_bytes(data)
        im = cv.imread(str(pic))
        xx,zz = np.meshgrid(435+np.arange(928)/8,-659+np.arange(888)/8)
        a,b = convert(xx,zz,TO_GRID)
        ortho = cv.remap(im,np.float32((a-GRID[0])*8-.5),np.float32((GRID[3]-b)*8-.5),cv.INTER_CUBIC)
        ax = np.array([15.35,-6.50])/np.hypot(15.35,6.50)
        normal = np.array([ax[1],-ax[0]])
        src = np.float32([8*([482.05,-594.65]+ax*u+normal*v-[435,-659])
                          for u,v in [(-3,26),(24,26),(-3,-2)]])
        deskew = cv.getAffineTransform(src,np.float32([[0,0],[432,0],[0,448]]))
        aligned = cv.warpAffine(ortho,deskew,(432,448))
        cv.imwrite(str(cache/f'w{index}.jpg'),aligned)
        p = np.array([(482.05,-594.65),(479.05,-601.75),(491.5,-618.2),(497.4,-601.15)])
        cv.polylines(ortho,[np.int32(np.rint((p-[435,-659])*8))],True,(0,255,255),2)
        cv.line(ortho,(0,576),(928,576),(0,177,198),1)
        cv.imwrite(str(cache/f'prDraw{index}.jpg'),ortho)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',action='store_true')
    parser.add_argument('--relief',action='store_true',help='Recalculate ground corrections from ČÚZK')
    parser.add_argument('--write',action='store_true')
    parser.add_argument('--cache',type=Path,default=CACHE)
    args = parser.parse_args()
    data = shell()
    path = WEB/'place/atrium.json'
    if args.relief or args.write:
        data['relief'] = ground(args.cache)
    else:
        data['relief'] = json.loads(path.read_text())['relief']
    if args.write:
        path.write_text(json.dumps(data,separators=(',',':'))+'\n')
    elif json.loads(path.read_text())!=data:
        raise ValueError('The Prague survey has changed, recheck feature 71428')
    controls()
    if args.archive:
        archive(args.cache)
