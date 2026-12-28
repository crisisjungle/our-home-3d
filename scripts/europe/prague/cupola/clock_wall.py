"""Per-course UV charts of the south foot of Malostranská zvonice.

Two different surveys. Use the front (V24) wherever the stone can be
seen clearly, the oblique (V72) for the longer uninterrupted courses.
Occluded parts reuse unshadowed stone from the same horizontal course.
"""
from hashlib import sha256
from pathlib import Path
import numpy as np
import cv2
from hands import cam,photo

def aperture(u,y,d):
 a=np.deg2rad(1.85808332)
 c,s=np.cos(a),np.sin(a)
 return np.stack(np.broadcast_arrays(-563.059411+c*u-s*d,y,-142.510409+c*d+s*u),-1)

def sample(k,u,y,d):
 im=photo(k)
 rays=cam(k,aperture(u,y,d))*im.shape[1]/960
 return cv2.remap(im,rays.astype('f'),None,cv2.INTER_CUBIC)

def courses(colour):
 p=Path('../../navona/svSouth/v72original.jpg')
 assert sha256(p.read_bytes()).hexdigest()=='d40cf2e96c8d60bccf103625bb3bc59928732204d50c02ed85d86f51e2446c75'
 def clip(x):return np.clip(x,0.,1.)
 out={}
 for key,sign,end in [('baseWest',-1,6.714),('baseEast',1,5.844)]:
  h=706
  w=round((end-1.187)*103)
  v,u=np.mgrid[:h,:w]
  s=1.187+(end-1.187)*u/(w-1)
  y=18.595-(18.595-11.694)*v/(h-1)
  # V24 joint ordinates intersect the front at 16.08, 14.96, 13.82
  # and 12.69 metres. Register the V72 seams against the same heights.
  level=y+np.maximum(0,12.45-y)*2.
  a=level-(.044 if sign>0 else .116)*clip((17.42-level)*.6)
  # The long view has a lamp, two wedges of its shadow, the no-entry
  # disc and parked vehicles. The south side has no unobscured photo
  # of the area behind them. Use adjacent stone in that course only.
  far=4.519-abs(s-4.519)
  extra=sample(72,-far,a,-.277)
  if sign>0:
   valid=clip((3.135-s)/.26)*clip((a-14.19)/.212)
   extra=sample(72,s,a,-.277)*valid[...,None]+(1-valid[...,None])*extra
  # The top course continues behind the projecting cornice. Exclude
  # the shadow of the cornice, which is already cast by its own mesh.
  near=sample(24,sign*np.clip(1.865+np.abs(s-1.865),1.865,2.575),level,-.277)
  keep=clip((2.657-s)/.211)
  if sign>0:
   extra=np.where(((s<2.93)&(level<14.601))[...,None],sample(72,-3.72+.85*(s-2.66),a,-.277),extra)
  # The A-board cannot contaminate the albedo.
  if sign<0:
   extra=np.where(((s<2.93)&(level<14.145))[...,None],sample(72,-s-1.45,a,-.277),extra)
  extra=extra*np.array([1.684,1.376,1.141])
  # Remap the band between corbel and cornice from the close photo.
  # Use the measured two returns next to the arch and continuous
  # ashlar under the stone shelf, with an unlit upper band.
  beyond=1.944+.648*np.abs(((s-1.944)/.648+1.)%2.-1.)
  beyond=np.where(s<2.596,np.maximum(s,1.86),beyond)
  high=sample(24,sign*beyond,level,-.277).astype('f')
  shallow=sample(24,-beyond,16.396+.182*np.sin(6.18*level+1.9),-.277)
  turn=np.maximum(clip((s-2.53)/.32)*clip((level-17.649)/.132),clip((17.478-level)/.102))
  high=high+(shallow-high)*turn[...,None]
  highMask=clip((y-16.969)/.122)
  wall=near*keep[...,None]+extra*(1.-keep[...,None])
  wall=wall+(high-wall)*highMask[...,None]
  out[key]=colour(np.clip(np.rint(wall),0,255).astype('u1'),173,.108,.237)
 return out

def placards():
 # The two A-frames have different widths, colours and display fields.
 # Use the printed faces only, keeping the handles and legs geometric.
 out={}
 for k,key,rect,size in [
    (24,'whiteNotice',[[427,929],[440,924],[477,1056],[464,1064]],(53,177)),
    (72,'blackNotice',[[684,2413],[714,2409],[730,2501],[700,2505]],(66,144)),
    (72,'topNotice',[[681,2396],[710,2393],[713,2406],[682,2409]],(66,29)),
    (72,'tour',[[1376,2444],[1441,2445],[1441,2490],[1377,2490]],(116,83))]:
  w,h=size
  perspective=cv2.getPerspectiveTransform(np.float32(rect),np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
  out[key]=cv2.warpPerspective(photo(k),perspective,size,flags=cv2.INTER_CUBIC)
 return out
