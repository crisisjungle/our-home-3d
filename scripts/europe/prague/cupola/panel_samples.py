"""Surface samples on two photographed vehicles. No camera-facing sprites.
All rectangles are in V111/112 at width 1920. Exclude people and number
plates. Opaque finish to glass is an estimate of the cabin interior.
"""
from pathlib import Path
import cv2,numpy as np,json,argparse
from functools import lru_cache
from inn import photo
source=lru_cache(None)(photo)
def surface(k,w,h,upper,lower):
 a=np.asarray(upper,dtype='f')
 b=np.asarray(lower,dtype='f')
 t,v=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
 def band(p):
  return np.stack([np.interp(t,p[:,0],p[:,i])for i in [1,2]],axis=2)
 p=band(a)*v[:,:,None]+band(b)*(1.-v[:,:,None])
 assert np.min(p)>0 and np.max(p[:,:,0])<1920 and np.max(p[:,:,1])<source(k).shape[0]-2
 # Reject registration fields even for partly hidden cars.
 if k==112:assert not np.any((p[:,:,0]>308)&(p[:,:,0]<421)&(p[:,:,1]>2908))
 return cv2.remap(source(k),p.astype('f'),None,cv2.INTER_LANCZOS4)
def strip(k,w,h,a,b,c,d):
 return surface(k,w,h,[[0,*a],[1,*b]],[[0,*d],[1,*c]])
def disk(k,c,dx,dy,r):
 u,v=np.meshgrid((np.arange(r)+.5)*2/r-1,1-(np.arange(r)+.5)*2/r)
 coords=(u[:,:,None]*dx+v[:,:,None]*dy+np.array(c)).astype('f')
 return cv2.remap(source(k),coords,None,cv2.INTER_LANCZOS4)
def panels():
 a={}
 # Nearest two cars. The side elevation is parameterized from front to
 # tail. Crop within metal and glazing. Wheel openings are actual voids.
 a['M1rim']=disk(111,(1028,2700),(46,-1),(0,47),120)
 a['M2rim']=disk(112,(710,2975),(50,-8),(2,58),120)
 a['M1hood']=strip(112,256,128,(1325,2676),(1513,2674),(1363,2716),(1262,2708))
 a['M2hood']=strip(112,256,128,(583,2816),(739,2819),(498,2868),(385,2879))
 a['M1pane']=strip(112,304,144,(1408,2590),(1547,2579),(1500,2660),(1316,2667))
 a['M2pane']=strip(112,288,124,(731,2723),(829,2714),(751,2799),(589,2800))
 a['M1lamp']=strip(112,124,54,(1322,2740),(1415,2724),(1393,2753),(1314,2760))
 a['M2lamp']=strip(112,166,80,(445,2895),(589,2863),(557,2910),(438,2917))
 a['M1rear']=strip(111,46,86,(1701,2553),(1727,2554),(1731,2611),(1716,2612))
 a['M2rear']=strip(112,91,54,(1224,2752),(1259,2741),(1268,2772),(1227,2767))
 a['M1light']=surface(111,592,118,
  [(0,1256,2453),(.279,1350,2452),(.647,1490,2449),(1,1631,2447)],
  [(0,1156,2551),(.279,1340,2543),(.647,1542,2534),(1,1714,2523)])
 a['M2light']=surface(112,480,130,
  [(0,868,2704),(.323,965,2698),(.703,1055,2691),(1,1174,2688)],
  [(0,783,2806),(.323,986,2772),(.703,1118,2746),(1,1221,2729)])
 # Include only original sheet metal. Restrict the two body panels
 # laterally to clear the wheel arches and the adjacent parked vehicle.
 a['M1door']=surface(111,440,170,
  [(0,1129,2562),(.488,1346,2547),(.867,1534,2539),(1,1584,2534)],
  [(0,1117,2691),(.488,1344,2682),(.867,1448,2674),(1,1468,2653)])
 a['M2door']=surface(112,426,176,
  [(0,805,2816),(.495,995,2783),(1,1162,2747)],
  [(0,804,2963),(.495,993,2912),(1,1122,2873)])
 a['A7lamp']=strip(133,78,24,(849,1054),(890,1054),(885,1062),(843,1066))
 a['A7rear']=strip(133,64,47,(1179,1008),(1195,1014),(1215,1034),(1170,1033))
 return a
def build(out):
 pics=panels()
 sheet=np.zeros((1120,1152,3),'u1')
 meta={}
 pad=7;y=0;x=0;level=0
 for k,t in sorted(pics.items(),key=lambda o:-o[1].shape[0]):
  h,w=t.shape[:2]
  if x+w+2*pad>sheet.shape[1]:
   x=0;y=level
  sheet[y:y+h+2*pad,x:x+w+2*pad]=cv2.copyMakeBorder(t,pad,pad,pad,pad,cv2.BORDER_REPLICATE)
  meta[k]=[x+pad,y+pad,w,h]
  x+=w+2*pad;level=max(level,y+h+2*pad)
 result=sheet[:(level+3)//4*4]
 assert cv2.imwrite(str(out/'coachwork.webp'),result,[cv2.IMWRITE_WEBP_QUALITY,96])
 print('surface atlas',result.shape,len(pics))
 (out/'coachwork.json').write_text(json.dumps({'width':result.shape[1],'height':result.shape[0],'rects':meta},indent=1)+'\n')
if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('--out',type=Path,required=True)
 build(cli.parse_args().out)
