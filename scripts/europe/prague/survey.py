"""Read IPR Praha Multipatch/TIN sheets directly from ZIP, in local X,Y,Z metres."""
from pathlib import Path
from zipfile import ZipFile
from struct import unpack_from
import numpy as np
import rasterio.warp
from mapbox_earcut import triangulate_float64

WORLD = '+proj=aeqd +lat_0=50.0865 +lon_0=14.4115 +datum=WGS84 +units=m +type=crs'
JTSK = 'EPSG:5514'
RIVER = 184.76


def project(x, y, src=JTSK):
    a, b = rasterio.warp.transform(src, WORLD, x, y)
    return np.array(a), -np.array(b)


def local_affine():
    # A 2-D linear transform around the centre. The maximum error over the
    # export is checked against a dense sampling of the complete reprojection.
    xx, yy = rasterio.warp.transform(WORLD, JTSK, [0, 100, 0], [0, 0, -100])
    x, y = xx[0], yy[0]
    m = np.array([[(xx[1]-x)/100, (xx[2]-x)/100, x],
                  [(yy[1]-y)/100, (yy[2]-y)/100, y], [0, 0, 1]])
    return m, np.linalg.inv(m)


TO_GRID, FROM_GRID = local_affine()


def convert(x, y, affine=FROM_GRID):
    return (affine[0,0]*x + affine[0,1]*y + affine[0,2],
            affine[1,0]*x + affine[1,1]*y + affine[1,2])


def layer(file):
    with ZipFile(file) as archive:
        def read(ext):
            return archive.read(next(name for name in archive.namelist() if name.lower().endswith(ext)))
        return read('.shp'), read('.shx'), read('.dbf')


def buildings(file, rect=None):
    """Iterate (municipal object ID, survey month, triangles). No simplification."""
    geom, index, fields = layer(file)
    count, start, stride = unpack_from('<IHH', fields, 4)
    assert (len(index)-100)//8 == count
    for i in range(count):
        at = int.from_bytes(index[100+8*i:104+8*i], 'big')*2 + 8
        kind, x0, y0, x1, y1, parts, size = unpack_from('<i4dii', geom, at)
        assert kind == 31
        if rect:
            x, z = convert((x0+x1)/2, (y0+y1)/2)
            r = (x1-x0+y1-y0)/2
            if x+r<rect[0] or z+r<rect[1] or x-r>rect[2] or z-r>rect[3]:
                continue
        pos = at+44+8*parts
        pts = np.frombuffer(geom, '<f8', 2*size, pos).reshape(-1,2)
        elev = np.frombuffer(geom, '<f8', size, pos+16*size+16)
        x, z = convert(pts[:,0], pts[:,1])
        xyz = np.column_stack((x, elev-RIVER, z))
        tags = np.frombuffer(geom, '<i4', parts, at+44+parts*4)
        if np.all(tags == 1) and parts*3 == size:
            tri = xyz.reshape(-1, 3, 3)
        else:
            first = np.frombuffer(geom, '<i4', parts, at+44)
            triangles = []
            for j, tag in enumerate(tags):
                points = xyz[first[j]:first[j+1] if j+1<parts else size]
                if tag==2:
                    # The bridge archive has an outer ring per 3-D facet, no holes.
                    # Drop the least stable axis to triangulate vertical and horizontal faces.
                    normal = np.sum(np.cross(points[:-1]-points[0], points[1:]-points[0]), axis=0)
                    axis = np.argmax(np.abs(normal))
                    plane = points[:,[(axis+1)%3,(axis+2)%3]]
                    ids = triangulate_float64(plane, np.array([len(plane)], np.uint32)).reshape(-1,3)
                    triangles.extend(points[ids if normal[axis]>0 else ids[:,::-1]])
                    continue
                if tag not in (0, 1):
                    raise ValueError(f'Unexpected Multipatch part code {tag} for {file} #{i}')
                for k in range(2, len(points)):
                    a, b = (0, k-1) if tag==1 else (k-2+(k%2), k-1-(k%2))
                    triangles.append(points[[a, b, k]])
            tri = np.array(triangles)
        item = fields[start+stride*i+1:start+stride*(i+1)]
        yield item[:10].strip().decode(), item[10:16].strip().decode(), tri


def tin(file):
    geom, index, fields = layer(file)
    offsets = np.frombuffer(index, '>i4', offset=100).reshape(-1,2)[:,0].astype(np.int64)*2+8
    values = np.frombuffer(geom, '<i4')
    assert np.all(offsets%4 == 0)
    pos = offsets//4
    assert np.all(values[pos] == 31) and np.all(values[pos+9] == 1)
    sizes = values[pos+10]
    assert np.all(np.isin(sizes, [3,4]))
    xy = np.ndarray((len(geom)//4-1,), '<f8', geom, strides=(4,))
    ix = pos[:,None]+13+np.arange(3)*4
    x, z = convert(xy[ix], xy[ix+2])
    h = xy[pos[:,None]+13+sizes[:,None]*4+4+np.arange(3)*2]
    return np.stack([x, h-RIVER, z],axis=-1)


def surface(tris, rect=(-1400,-950,1300,950), step=1):
    """Sample only the highest intersecting triangle. Uncovered cells stay -1000."""
    import ctypes as C
    import subprocess
    path = Path('prague-raster.so')
    src = Path(__file__).with_name('raster.c')
    if not path.exists() or path.stat().st_mtime<src.stat().st_mtime:
        subprocess.run(['cc','-O3','-fPIC','-shared',str(src),'-o',str(path)],check=True)
    lib = C.CDLL(str(path.resolve()))
    p = np.ctypeslib.ndpointer(dtype=np.float32, flags='C_CONTIGUOUS')
    lib.raster.argtypes = [p,C.c_int,C.c_float,C.c_float,C.c_float,C.c_int,C.c_int,p]
    lib.raster.restype = None
    x0,z0,x1,z1 = rect
    w,h = int(round((x1-x0)/step))+1,int(round((z1-z0)/step))+1
    grid = np.full((h,w),-1000,dtype=np.float32)
    for tri in tris:
        xyz = np.ascontiguousarray(tri,dtype=np.float32)
        lib.raster(xyz,len(xyz),x0,z0,step,w,h,grid)
    return grid
