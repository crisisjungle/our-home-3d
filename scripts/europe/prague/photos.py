"""Convert City of Prague's textured integrated mesh to local metres."""
from pathlib import Path
from struct import pack, unpack_from
from subprocess import run
from io import BytesIO
from PIL import Image
import numpy as np
from survey import project, RIVER


def decompress(cache, nodes):
    for start in range(0,len(nodes),32):
        source=nodes[start:start+32]
        request=bytearray()
        for n in source:
            i=n['mesh']['geometry']['resource']
            buf=cache(f'nodes/{i}/geometries/1')
            request.extend(pack('<I',len(buf)))
            request.extend(buf)
        result=run(['node',str(Path(__file__).with_name('draco.cjs'))],
                   input=request,stdout=-1,check=True).stdout
        pos=0
        for n in source:
            i=n['mesh']['material']['resource']
            num,faces=unpack_from('<II',result,pos)
            offset=pos+8
            vertices=np.frombuffer(result,'<f4',num*3,offset).reshape(-1,3)+n['obb']['center']
            uv=np.frombuffer(result,'<f4',num*2,offset+12*num).reshape(-1,2)
            index=np.frombuffer(result,'<u4',faces*3,offset+20*num).reshape(-1,3)
            pos=offset+20*num+12*faces
            x,z=project(vertices[:,0],vertices[:,1],src='EPSG:3857')
            points=np.column_stack([x,vertices[:,2]-RIVER,z])
            texture=cache(f'nodes/{i}/textures/0')
            yield n,points,uv,index,texture
        assert pos==len(result)

import ctypes as C
import cv2

PATCH = np.dtype([('base','<f4',3), ('along','<f4',3), ('down','<f4',3), ('normal','<f4',3),
                  ('du','<f4'), ('dv','<f4'), ('reach','<f4'),
                  ('x','<i4'), ('y','<i4'), ('w','<i4'), ('h','<i4')])


class Bake:
    def __init__(self):
        source = Path(__file__).with_name('bake.cpp')
        lib = Path('bake.so').resolve()
        if not lib.exists() or source.stat().st_mtime>lib.stat().st_mtime:
            run(['c++','-std=c++17','-O3','-shared','-fPIC',str(source),'-o',str(lib)],check=True)
        self.library = C.CDLL(str(lib))
        self.library.make_scene.restype = C.c_void_p
        self.p = C.c_void_p(self.library.make_scene())
        self.images = []

    def close(self):
        if self.p:
            self.library.free_scene(self.p)
            self.p = None
            self.images.clear()

    def add(self,cache,nodes,bias):
        for node,xyz,uv,index,tex in decompress(cache,nodes):
            image = cv2.imdecode(np.frombuffer(tex,np.uint8), cv2.IMREAD_COLOR)
            h,w = image.shape[:2]
            self.images.append(image)
            vertices = np.ascontiguousarray(np.column_stack((xyz,uv)),np.float32)
            self.library.add_tile(self.p, C.c_void_p(vertices.ctypes.data),C.c_void_p(index.ctypes.data),
                                  len(index),C.c_void_p(image.ctypes.data),w,h,C.c_float(bias))

    def overhead(self,x,z,step,width,height):
        rgb=np.zeros((height,width,3),np.uint8)
        data=np.zeros((height,width),np.float32)
        valid=np.zeros((height,width),np.uint8)
        self.library.overhead(self.p,C.c_float(x),C.c_float(z),C.c_float(step),width,height,
                              C.c_void_p(rgb.ctypes.data),C.c_void_p(data.ctypes.data),C.c_void_p(valid.ctypes.data))
        return rgb,data,valid

    def sample(self, width, height, patches, close=True):
        patches = np.ascontiguousarray(patches, PATCH)
        pixels = np.zeros((height,width,3),np.uint8)
        depth = np.full((height,width),100.,np.float32)
        args = (C.c_void_p(patches.ctypes.data), len(patches), width,
                C.c_void_p(pixels.ctypes.data), C.c_void_p(depth.ctypes.data))
        self.library.project_scene(self.p, *args)
        if close:
            self.library.close_gaps(*args)
        return pixels,depth


def high_detail(x,z):
    locations = [(-785,-480,97,68),(-595,-160,59,48),(144,34,45,56),(-313,-75,48,50),
                 (790,-132,52,44),(634,-58,54,47),(600,-154,35,34)]
    near = (np.abs(x)<358)&(np.abs(z-.215*x-2)<17)
    for a,b,r,h in locations:
        near |= (np.abs(x-a)<r)&(np.abs(z-b)<h)
    return near


def wall_charts(triangles, group, kind, res=.43, height=None, coverage=None):
    # Group nearly coplanar vertical triangles within each municipal building.
    # Leave upward faces available for orthophotos.
    n = np.cross(triangles[:,1]-triangles[:,0],triangles[:,2]-triangles[:,0])
    area2 = np.linalg.norm(n,axis=1)
    h = np.ptp(triangles[:,:,1],axis=1)
    x,_,z = triangles.mean(axis=1).T
    key = high_detail(x,z)
    shore = (((x>-310)&(x<-68)&(z>-276)&(z<216)) |
             ((x>64)&(x<232)&(z>-268)&(z<410)))
    lanes = ((x>-649)&(x<-210)&(z>-199)&(z<62))
    klarov=(x>-544)&(x<-341)&(z>-534)&(z<-426)
    key |= shore | lanes | klarov
    # Retain narrow party walls, chimneys and eaves too. A planar map
    # stretched along a near-vertical surface causes conspicuous pinstripes.
    q = ((np.abs(n[:,1])<area2*np.where(key,.57,.27)) &
         (area2>np.maximum(.004,h*.035)) & (h>.07))
    if height is not None:
        q &= (triangles[:,:,1].min(axis=1)<height[group])
    ids = np.flatnonzero(q)
    p = triangles[ids]
    theta = np.rint(np.mod(np.arctan2(n[ids,2],n[ids,0]),np.pi)*600.)/600.
    nx,nz = np.cos(theta),np.sin(theta)
    # Dormers and the steep upper floors of historic houses can slope by
    # several metres. Group them by the *inclined* plane, not a vertical
    # plane through the centre, to retain the original roof texture.
    sign=np.sign(n[ids,0]*nx+n[ids,2]*nz)
    tilt=np.rint(np.arcsin(n[ids,1]*sign/area2[ids])*600.)/600.
    cosine,sine=np.cos(tilt),np.sin(tilt)
    across=np.column_stack((nz,np.zeros(len(nz)),-nx))
    down=np.column_stack((nx*sine,-cosine,nz*sine))
    normal=np.column_stack((nx*cosine,sine,nz*cosine))
    offsets=np.einsum('ijk,ik->ij',p,normal)
    keys=np.column_stack((group[ids],np.round(theta*600),np.round(tilt*600),
                          np.round(offsets.mean(axis=1)*13)))
    _,first,charts=np.unique(keys,axis=0,return_index=True,return_inverse=True)
    count=len(first)
    offset=offsets.mean(axis=1)[first]
    u=np.einsum('ijk,ik->ij',p,across)
    v=np.einsum('ijk,ik->ij',p,down)
    def bounds(a):
        lo = np.full(count,np.inf)
        hi = np.full(count,-np.inf)
        np.minimum.at(lo,charts,a.min(axis=1))
        np.maximum.at(hi,charts,a.max(axis=1))
        return lo,np.maximum(.01,hi-lo)
    ulo,w = bounds(u)
    vlo,h = bounds(v)
    center=ids[first]
    priority = key[center]
    # Street-level cameras enter at the bridge and new church squares.
    zones=[(330,337,222,243),(459,-500,171,115),(735,212,158,122),(647,84,95,75)]
    sx,sz=x[center],z[center]
    for a,b,r,d in zones:
        priority |= (np.abs(sx-a)<r)&(np.abs(sz-b)<d)
    center_city=((sx>-876)&(sx<850)&(sz>-549)&(sz<379))
    # ArcGIS's 2023 mesh has measured median facade sampling of 7.5 cm
    # in the detailed nodes and 15 cm in the lower-resolution districts.
    focus = (((sx>-241)&(sx<-71)&(sz>-269)&(sz<117)) |
             ((sx>85)&(sx<202)&(sz>-113)&(sz<318)) |
             ((sx>145)&(sx<295)&(sz>203)&(sz<302)))
    historic = (((sx>-713)&(sx<-227)&(sz>-245)&(sz<58)) |
                ((sx>531)&(sx<806)&(sz>-209)&(sz<59)))
    pitch = np.where(center_city,.282,res)
    pitch[priority] = .159
    pitch[historic] = .154
    pitch[key[center]] = .12
    pitch[focus|klarov[center]] = .085
    # Screen the occluded party walls before spending texture memory on
    # them. A coarse first pass preserves alleys sampled by an oblique view.
    if coverage is None:
        pitch[:] = .72
    else:
        pitch = np.where(coverage<.10,.72,np.where(coverage<.28,
                         np.maximum(.36,pitch),pitch))
    # Retain edge texels in a narrow guard strip. This matters in a moving
    # view with anisotropic filtering.
    pad = np.where(priority,2,1)
    cols,rows = np.ceil(w/pitch).astype(int),np.ceil(h/pitch).astype(int)
    du,dv = np.maximum(.06,w/cols),np.maximum(.06,h/rows)
    patches = np.zeros(count,PATCH)
    patches['w'] = cols+2*pad
    patches['h'] = rows+2*pad
    start = ulo+(.5-pad)*du
    patches['base'] = (normal[first]*offset[:,None]+across[first]*start[:,None]+
                       down[first]*(vlo+(.5-pad)*dv)[:,None])
    patches['along'] = across[first]
    patches['down'] = down[first]
    patches['normal'] = normal[first]
    patches['du'],patches['dv'] = du,dv
    patches['reach'] = np.where(priority,1.88,2.35)
    uv = np.stack(((u-ulo[charts,None])/du[charts,None]+pad[charts,None],
                   (v-vlo[charts,None])/dv[charts,None]+pad[charts,None]),axis=-1)
    return ids,charts,patches,uv


def pack_atlas(patches,width):
    # Height-sorted shelves with a short list of alternative gaps per height.
    pages = np.zeros(len(patches),int)
    cursor = 0
    page = 0
    limit = width
    rows = []
    needed = []
    w,h = patches['w'],patches['h']
    for i in np.lexsort((-w,-h)):
        a,b = int(w[i]),int(h[i])
        assert max(a,b)<=width
        row = next((r for r in reversed(rows) if r[0]+a<=limit),None)
        if row is None:
            if cursor+b>limit:
                page+=1
                needed.append(cursor)
                cursor = 0
                rows.clear()
            row=[0,cursor]
            rows.append(row)
            cursor+=b
        pages[i]=page
        patches['x'][i]=row[0]
        patches['y'][i]=row[1]
        row[0]+=a
        if row[0]+2>=limit:
            rows.remove(row)
    needed.append(cursor)
    return pages,needed
