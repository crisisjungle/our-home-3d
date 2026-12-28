"""Oblique roof profiles in the line of sight of reference 44880.

This is an extra fixed camera, south of the walkable survey. Keep the
original IPR 2023 triangles and their own UVs. A metric view wedge removes
the remainder of these tiles. A conservative depth prepass avoids packing
large roof and courtyard charts which are completely hidden in this view.
"""
import numpy as np
import cv2
from photos import decompress
from survey import surface
from landmarks import charts,write_pages
from registration import VIEWS,fit,project


def screen(nodes,read,pose):
    v=pose['pos']
    direction=(np.array(pose['look'])-pose['p'])/500.
    tiles=[]
    for n,points,uv,index,tex in decompress(read,nodes):
        depth=(points-pose['p'])@direction
        xy=project(v,points)[0]
        valid=(depth[index].min(axis=1)>10.)&(points[index][:,:,2].max(axis=1)>798.)
        for c,lo,hi in [(0,-154,1178),(1,-92,668)]:
            q=xy[index,c]
            valid&=(q.max(axis=1)>=lo)&(q.min(axis=1)<=hi)
        if not valid.any():continue
        index=index[valid]
        # Inverse projective depth is affine over screen-space barycentrics.
        projected=np.column_stack((xy[:,0],1./depth,xy[:,1]))
        tiles.append((points[index],uv[index],projected[index],tex))
    return tiles


def keep_visible(tiles):
    extent=(-162,-100,1186,676)
    depth=surface((s for p,u,s,t in tiles),extent,.5)
    # Retain a buffer at silhouettes and depth discontinuities. This also
    # accounts for coordinate packing and depth quantisation on the GPU.
    far=cv2.erode(depth,np.ones((11,11),'u1'))
    count=0
    for p,uv,s,tex in tiles:
        samples=np.concatenate([s,s.mean(axis=1,keepdims=True)],axis=1)
        x,y,z=samples.transpose(2,0,1)
        ix=np.rint((x-extent[0])*2).astype(int).clip(0,far.shape[1]-1)
        iz=np.rint((z-extent[1])*2).astype(int).clip(0,far.shape[0]-1)
        keep=(far[iz,ix]<y*1.0009+.82*y**2).any(axis=1)
        count+=len(p)
        if not keep.any():continue
        yield p[keep],uv[keep],tex
    print('Outlook candidate triangles',count,flush=True)


def outlook(pkg,read,nodes):
    pose=fit(*VIEWS['ref44880'])
    pkg.header['outlook']={k:pose[k] for k in ('p','look','up','fov')}
    tiles=screen(nodes,read,pose)
    packed=[]
    for triangles,uv,tex in keep_visible(tiles):
        im=cv2.imdecode(np.frombuffer(tex,'u1'),cv2.IMREAD_COLOR)
        packed.extend(charts(im,triangles,uv,np.zeros(len(triangles),'i4'),1.))
    write_pages(pkg,packed,'outlook',88)
