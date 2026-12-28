"""Build the westward sector from Malá Strana Bridge Tower.

Use a dated external working directory with the Prague scripts on PYTHONPATH.
Use --fetch for the original IPR mesh and textures, otherwise read cache.sqlite.
The chart is a west-facing texture parameterization in the city's metric frame.
No photograph, lens correction or colour adjustment is baked into this layer.
"""
import argparse
import json
from pathlib import Path
from struct import pack
import zlib

import cv2
import numpy as np

from sources import MeshData, bounds, parallel
from photos import decompress
from sightlines import fetch, renderer
from survey import surface

HERE = Path(__file__).resolve().parent
EYE = np.array(json.loads((HERE.parent/'roofline/views.json').read_text())[0]['eye'])
RIGHT = [0.,0.,-1.]
DOWN = [0.,-1.,0.]
FRONT = [-1.,0.,0.]
AXES = np.column_stack([RIGHT, DOWN, FRONT])
F = 1600
RECT = (-468,-202,868,266)
EXTENT = (-483,-228,418,86)
SCALE = 128


def detail(node):
    x,z,r = bounds(node)
    d = -337.75-x
    if x-r > -1274 or d-r > 2030:
        return 0
    if z+93 <= -.264*d-1.064*r or z+93 >= .308*d+1.06*r:
        return 0
    if -1597-r < x < -1531+r and -47-r < z < 47+r:
        return 16
    if (d-r < 1383 and -1683-r < x < -1449+r and -210-r < z < 163+r
            or d-r < 1175 and -420-r < z < -210+r):
        return 15
    return 14 if d-r < 1490 else 13


def select(cache,online=False):
    def page(i):
        load = cache.download if online else cache.read
        return json.loads(load(f'nodepages/{i}?f=json'))['nodes']
    todo = [0]
    result = {}
    for level in range(17):
        if not todo:
            break
        pages = sorted(set(i//64 for i in todo))
        lookup = {n['index']:n for pg in parallel(page,pages,3) for n in pg}
        group, children = [], []
        for index in todo:
            n = lookup[index]
            target = detail(n)
            if not target and level>3:
                continue
            if (level >= target and level>3) or not n.get('children'):
                group.append(n)
            else:
                children.extend(n['children'])
        if group:
            def priority(n):
                x,z,_ = bounds(n)
                return (x+1565)**2 + z*z
            result[level] = sorted(group,key=priority)
        todo = children
    return dict(reversed(list(result.items())))


def camera(vertices):
    x,y,z = np.moveaxis((vertices-EYE)@AXES,-1,0)
    return np.stack([F*x/z,1/z,F*y/z],axis=-1)


def source(cache,plan):
    def geometry(key):
        return cache.read(key) if key.endswith('/1') else None
    for node,vertices,uv,indices,_ in decompress(geometry,[n for g in plan.values() for n in g]):
        q = camera(vertices)
        u = q[:,0][indices]
        x = vertices[:,0][indices]
        keep = (x.min(1)<-1279.78) & (u.min(1)<414) & (u.max(1)>-479) & (x.max(1)>EYE[0]-2030.)
        ids = indices[keep]
        if len(ids):
            yield node,vertices[ids].astype('f4'),uv[ids].astype('f4'),q[ids].astype('f4')


def visible(fields):
    # At least 1.5 px of chart margin on every edge, plus 80 cm in depth.
    # This preserves the backs of roof edges revealed by lateral movement.
    depth = surface([s for _,_,_,s in fields],EXTENT,.25)
    depth = cv2.erode(depth,np.ones((13,13),'u1'))
    for node,points,uv,s in fields:
        refs = np.concatenate([s,s.mean(1,keepdims=True)],1)
        x,y,z = refs.transpose(2,0,1)
        i = np.rint((x-EXTENT[0])*4).astype(int).clip(0,depth.shape[1]-1)
        j = np.rint((z-EXTENT[1])*4).astype(int).clip(0,depth.shape[0]-1)
        mask = (depth[j,i]<y+.8*y**2).any(axis=1)
        if mask.any():
            yield node,points[mask],uv[mask],s[mask]


def stems():
    # Three gaps in the photogrammetry separate measured finials from
    # their shafts. Raw L29 rows 1301-1307, 1304-1310, 1434-1443 show a
    # slender line between them, ~1-2 px at 4.9-5.3 px/m. Interpolate
    # only these unsupported lengths, leaving the IPR apexes untouched.
    rods = [
        ([-1564.92,156.14,10.58],[-1564.88,158.32,10.43],.138),
        ([-1570.47,156.03,-17.58],[-1570.44,158.53,-17.58],.138),
        ([-1493.01,123.37,-191.46],[-1492.97,128.46,-191.47],.097),
    ]
    triangles = []
    angle = np.arange(6)*np.pi/3
    for a,b,r in rods:
        delta = np.c_[np.sin(angle),angle*0,np.cos(angle)]*r
        for i in range(6):
            j = (i+1)%6
            triangles.extend([[a+delta[i],b+delta[i],b+delta[j]],
                              [a+delta[i],b+delta[j],a+delta[j]]])
    return np.array(triangles)


def bake(cache,fields,out):
    from build import Package
    x0,y0,w,h = RECT
    scale = 5
    pixels = np.zeros((h*scale,w*scale,3),'u1')
    depth = np.zeros(pixels.shape[:2],'f4')
    paint = renderer()
    faces = []
    for node,points,uv,s in fields:
        material = node['mesh']['material']['resource']
        data = cache.read(f'nodes/{material}/textures/0')
        colour = cv2.imdecode(np.frombuffer(data,'u1'),cv2.IMREAD_COLOR)
        buf = np.ascontiguousarray(np.concatenate([s[:,:,[0,2,1]],uv],axis=2),'f4')
        buf[:,:,:2] -= [x0,y0]
        buf[:,:,:2] *= scale
        paint(buf.ctypes.data,len(points),colour.ctypes.data,colour.shape[1],colour.shape[0],
              pixels.ctypes.data,depth.ctypes.data,depth.shape[1],depth.shape[0])
        faces.append(points)
    # Fill the UV gutter from adjacent surveyed texels. No geometry is
    # inferred from this bleed and the real skyline is left open to the sky.
    mask = depth>0
    distance,labels = cv2.distanceTransformWithLabels((~mask).astype('u1'),cv2.DIST_L2,5,
                                                      labelType=cv2.DIST_LABEL_PIXEL)
    bleed = (~mask)&(distance<42)
    pixels[bleed] = pixels[mask][labels[bleed]-1]
    photo = cv2.resize(pixels,(w*4,h*4),interpolation=cv2.INTER_AREA)
    assert cv2.imwrite(str(out/'westline.webp'),photo,[cv2.IMWRITE_WEBP_QUALITY,96])
    raw = np.concatenate(faces+[stems()])
    q = np.rint(raw*[SCALE,100,SCALE])
    keep = np.any(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)
    package = Package()
    chart = dict(eye=EYE.tolist(),right=RIGHT,down=DOWN,front=FRONT,f=F,rect=RECT,tiles=len(fields))
    package.header = dict(meshes={},offsets={},frusta=dict(westline=chart),
                          foliage=dict(count=0,pos=0,color=0))
    # Use integer offsets on a common grid. The sub-centimetre XZ
    # steps reduce aliasing along the thin rods on a sideways move.
    points = raw[keep]
    cells = np.floor(points.mean(1)[:,::2]/384).astype(int)
    for i,cell in enumerate(np.unique(cells,axis=0)):
        block = points[(cells==cell).all(1)]
        origin = np.rint(.5*(block.min((0,1))+block.max((0,1))))
        origin[1] = 0
        key = f'westline{i}'
        package.header['offsets'][key] = origin.tolist()
        package.mesh(key,block-origin,scale=SCALE)
    head = json.dumps(package.header,separators=(',',':')).encode()
    block = pack('<I',len(head))+head+bytes((-len(head))%4)+package.data
    (out/'westline.bin').write_bytes(zlib.compress(block,9))
    print('Texture nodes, retained triangles, exposed texels',len(fields),keep.sum(),mask.sum())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--out',type=Path,required=True)
    args = parser.parse_args()
    cache = MeshData()
    try:
        plan = select(cache,args.fetch)
        if args.fetch:
            fetch(plan,cache)
        raw = list(source(cache,plan))
        print('Nodes, raw triangles',sum(map(len,plan.values())),sum(len(p) for _,p,_,_ in raw))
        fields = list(visible(raw))
        if args.fetch:
            ids = {n['index'] for n,_,_,_ in fields}
            fetch({k:[n for n in group if n['index'] in ids] for k,group in plan.items()},cache,True)
        bake(cache,fields,args.out)
    finally:
        cache.close()
