"""UV panels and detail templates on the measured architectural planes.

Use the published Commons originals for the three relief sources. Each
sample belongs to one of the two registered buildings.
Output is a per-part atlas for 3D materials, never a screen overlay.
"""
from pathlib import Path
from hashlib import sha256
from functools import lru_cache
from register import read, dome, tower, center, project
import cv2
import numpy as np
import json

DATA=Path(__file__).resolve().parents[4]/'web/europe/prague/cupola'
assert DATA.is_dir()
SUM={38:"74393659784d4010ecd205c6a47aa81c9f51b466c8da271bfc0e9d7542f1ea33",
     43:"a8f0a7117f842481b359155f59e58c99bef1c654e517bcbf3872379e87c13fdb",
     24:"6735ac1e0cbee29c5fbdc7e00968d706804c6abfd21a231579f37bd7fb114479",
     72:"bb8f207af2f7b99ecb147ca6db26b01926342db9dce2e2ff07139ce25189e3a1",
     185:"5bb55b2f5c1a4fbeb8030106751e962cad1b7882801f96e7649310b78a706544",
     25:"a62cd5b63cc6a8b147d31b299b4af715ab79b0428e09fb56d73e3ef3aadbc79d",
     191:"d870cc0058895d00c5fdfb1bf3ca8d0ae7914a327a2721f3190681ebd7d746bc",
     192:"e8a18f474c72ad23294c512310c76b4af3cd6616bb7f8991775d878dcdd9ec05"}
@lru_cache
def frame(i):
 f=Path(('v' if i in (24,72,185)else 'l')+str(i)+'.jpg')
 assert sha256(f.read_bytes()).hexdigest()==SUM[i],f
 return cv2.imread(str(f))

def im8(a):
 return np.clip(np.rint(a),0,255).astype('u1')
def colour(img,mid=None,s=.52,sharp=.4):
 a=img.astype('f4')
 val=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
 if mid is not None:
  mean=np.percentile(val,65)
  c=np.clip((mid/mean)**.91,.78,1.85)
  field=cv2.GaussianBlur(val,(0,0),min(52,min(img.shape[:2])*.28))
  g=c*np.clip(((np.maximum(field,7)+25)/(np.percentile(field,57)+25))**-s,.78,1.34)
  a*=g[:,:,None]
 return im8(a+sharp*(a-cv2.GaussianBlur(a,(5,5),1.1)))

def image(i,pos):
 src=frame(i)
 uv=project(read()[i],pos,center(i))*src.shape[1]/960
 return cv2.remap(src,uv.astype('f4'),None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def flat(i,sector,y0,y1,r,s,width,height,dx=0.,dy=0.,rounding=0.):
 t,u=np.mgrid[0:height,0:width]
 h=y1+(y0-y1)*(t+.5)/height+dy
 x=dx+((u+.5)/width-.5)*s*2
 p=(tower if i==25 else dome)(sector,h,r-rounding*x*x,-x)
 return image(i,p)
def crop(i,x,y,w,h,W,H):
 return cv2.resize(frame(i)[y:y+h,x:x+w],(W,H),interpolation=cv2.INTER_LANCZOS4)

def bare_dial(face):
 # The V25 hands are gold in front, blue-black behind the spindle.
 # If left in the diffuse atlas they show through at every other reading.
 # Recover the XI and I sectors from the unobstructed north dial of V185.
 s=next(t for t in json.loads((Path(__file__).parent/'views.json').read_text()) if t['key']=='crown185')
 eye=np.array(s['eye'])
 ahead=np.subtract(s['target'],eye)
 ahead/=np.linalg.norm(ahead)
 right=np.cross(ahead,s['up']);right/=np.linalg.norm(right)
 axes=np.stack((right,np.cross(ahead,right),ahead))
 w,h=s['frame']
 f=.5*h/np.tan(np.deg2rad(s['fov']*.5))
 x0,y0=(1-s['hShift'])*w/2,(1-s['shift'])*h/2
 v,u=np.mgrid[0:288,0:288]
 # The tower projects to <105 px across before rectification. Register
 # the crowns of the numerals, not the centre of the brass spindle.
 x=(u+2.9-143.5)*1.617/143.5
 y=66.232-(v+6.16-143.5)*1.617/143.5
 projected=(tower(3,y,3.456,-x)-eye)@axes.T
 uv=(projected[...,:2]/projected[...,2:]*f+[x0,y0])*frame(185).shape[1]/960
 donor=cv2.remap(frame(185),uv.astype('f4'),None,cv2.INTER_CUBIC)
 r=np.hypot(u-143,v-145)
 a=np.arctan2(u-143,145-v)
 donor=im8(donor.astype('f4')*[.964,.907,.89]+[3.,3.,2.])
 f=np.clip((r-71)/9,0,1)*np.clip((138-r)/11,0,1)
 f*=np.maximum(np.clip((.333-abs(a+.567))/.084,0,1),np.clip((.273-abs(a-.449))/.081,0,1))
 col=face+(donor.astype(float)-face)*f[...,None]
 # Reuse unoccluded V25 enamel at the same radius. Retain r > 84
 # around the Roman numerals. Small register dot covered by the hub.
 direction=np.where(u>143,1.588,-1.64)+.212*np.cos(a*4+.04*r)
 sample=np.dstack([143.5+(r*.77+15)*np.sin(direction),145-(r*.77+11)*np.cos(direction)])
 shade=cv2.remap(face,sample.astype('f'),None,cv2.INTER_LINEAR)
 q=np.clip((86.-r)/9.,0.,1.)
 return im8(col*(1.-q[...,None])+shade*q[...,None])

def patches():
 # Unwrap the eight-sided drum and the projecting corner pilasters.
 f={}
 f['opening']=colour(flat(192,5,48.51,58.79,10.15,2.315,552,880),186)
 f['urn']=colour(flat(192,5.5,46.7,55.03,11.08,.749,208,880),120,.37)
 f['pilasters']=colour(flat(192,5.5,48.36,58.79,10.81,1.708,346,880),184,.33)
 # Separate stock behind the three-dimensional flame urn. Restrict it
 # to the clean reveal between the two volutes of the same bay.
 p=f['pilasters']
 for y in range(286,len(p)):
  l,r=(127,230) if y<432 else (104,239)
  xx=np.linspace(l,r-1,r-l)
  t=(xx-l)/(r-l-1)
  q=(p[y,l-7:l].mean(0)*(1-t[:,None])+p[y,r:r+7].mean(0)*t[:,None])
  p[y,l:r]=im8(q*(1-.149*np.sin(t[:,None]*np.pi)))
 f['plinth']=colour(crop(192,1678,3453,220,169,252,190),177,.18)
 # Consecutive lozenges in a single field, avoiding the vertical crossbar.
 patch=f['opening'][432:505,220:297]
 f['lead']=np.concatenate([np.concatenate([patch,patch[:,::-1]],axis=1),
                           np.concatenate([patch[::-1],patch[::-1,::-1]],axis=1)],axis=0)
 f['attic']=colour(flat(192,5,59.18,61.58,10.22,2.53,524,229,rounding=.04),187)
 f['panel']=colour(flat(192,5.5,59.22,61.49,10.94,1.71,384,224),187)
 f['flower']=colour(crop(192,1819,1790,201,167,160,130),153)
 f['cloth']=colour(crop(192,1138,2108,374,305,288,252),171)
 f['lancet']=colour(flat(191,4,69.82,73.31,2.86,.924,400,805),171,.36)
 f['cap']=colour(flat(191,4.5,72.76,73.52,2.985,.4,181,172),166)
 f['cowl']=colour(flat(191,4,74.90,75.92,2.22,.548,235,235),117,.32)
 f['arch']=colour(flat(25,0,56.42,63.73,3.31,2.91,400,453),156)
 f['entry']=colour(flat(25,0,43.12,50.93,4.61,2.81,370,503),152)
 f['dial']=colour(flat(25,0,64.49,67.98,3.425,1.735,258,258),36,.16,.54)
 f['dentil']=colour(flat(25,0,50.09,51.71,4.93,3.33,428,104),155)
 f['guard']=colour(flat(25,0,51.49,53.53,4.68,3.28,423,129),146)
 # One wrought panel, rectified from the right bay of the belfry.
 q=f['guard'][24:82,235:379]
 gray=cv2.cvtColor(q,cv2.COLOR_BGR2GRAY)
 blue,green,red=cv2.split(q.astype('f4'))
 a=np.uint8((gray<np.percentile(gray,37))|((red-blue)>23))
 f['screen']=np.dstack([q,cv2.dilate(a,np.ones((2,2),'u1'))*255])
 f['clocks']=colour(flat(25,0,63.56,68.43,3.22,3.22,428,328),165)
 # Circular image coordinates on the black edge of the clock face.
 # Recenter before placing the projecting rim and hands.
 dial=f['dial']
 yy,xx=np.mgrid[0:288,0:288]
 uv=np.dstack([131.25+(xx-143.5)*121.1/143.5,124.91+(yy-143.5)*122.4/143.5])
 f['dial']=bare_dial(cv2.remap(dial,uv.astype('f4'),None,cv2.INTER_CUBIC))
 f['vane']=colour(flat(25,0,68.7,72.57,3.27,1.67,237,265),106,.21)
 f['slats']=colour(flat(25,0,43.56,47.91,4.08,.947,139,296),46,.18)
 # Breaks in the plate and the water staining beneath the lantern are
 # retained on the upper slope. The darker areas are protected in linear light.
 f['verdigris']=colour(crop(191,1640,2519,615,470,384,304),123,.27)
 f['roll']=colour(crop(192,1258,1313,273,269,207,206),129,.19)
 f['grain']=colour(crop(191,1763,1846,77,235,96,234),164)
 return f

def motifs():
 # Isolate the gilded letter groups between the two scrolls. Common
 # threshold, apart from the dark reflection on the west side. The
 # pedestal and scrolls have solid profiles and their own geometry.
 m={}
 for name,x,y,w,h in [('west',2441,2144,192,232),('northwest',1625,2170,168,222)]:
  v=frame(191)[y:y+h,x:x+w]
  b,g,r=v.astype('f4').transpose(2,0,1)
  metal=(g-b>21)&(r-b>29)&(r>78)
  a=cv2.morphologyEx(np.uint8(metal),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
  a=cv2.dilate(a,np.ones((2,2),np.uint8))
  rgb=np.stack([76+b*.21,144+g*.42,191+r*.31],axis=2)
  m[name]=np.dstack([im8(rgb),255*a])
 return m

def additional():
 f=motifs()
 f['pin']=colour(crop(191,2063,1851,106,286,134,305),112,.27)
 f['railBase']=colour(crop(191,1984,2155,276,289,258,270),113,.4)
 f['niche']=colour(crop(192,1331,2607,125,215,108,276),99,.18)
 f['stone']=colour(crop(192,1181,2521,43,503,92,327),178,.3)
 f['round']=colour(crop(192,1763,1309,253,259,282,278),136)
 f['field']=colour(crop(192,1869,1417,44,67,136,117),94,.26)
 f['copper']=colour(crop(191,2183,2577,161,275,219,314),126,.32)
 f['orb']=colour(crop(25,713,193,82,81,113,111),143,.17)
 f['swag']=colour(crop(25,473,1188,146,96,173,113),171)
 return f

def belfry():
 # Only the lower portal is visible in VitVit's south-east view. Its
 # curved outline and the two levels above it need distinct plane maps.
 f={}
 f['pediment']=colour(flat(25,0,38.35,42.11,5.12,3.785,448,242),168,.32)
 f['face']=colour(flat(25,0,53.329,56.9,3.341,2.747,324,193),176,.4)
 f['angle']=colour(flat(25,.5,42.634,50.722,6.18,1.266,163,513),175,.4)
 f['angel']=colour(flat(25,.5,51.504,53.45,6.32,1.425,198,141),167,.38)
 f['canopy']=colour(flat(25,0,41.73,43.323,4.67,1.287,183,104),168,.37)
 f['goldrail']=colour(crop(25,731,1901,126,95,164,114),140,.11)
 def rect(k,points,w,h,mid=169,s=.27):
  goal=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
  matrix=cv2.getPerspectiveTransform(np.float32(points),goal)
  a=cv2.warpPerspective(frame(k),matrix,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
  return colour(a,mid,s)
 # The visible window, shield and stonework retain a direct V24
 # mapping. The street placard and visitors are excluded.
 gate=frame(24)[:1090,180:780].copy()
 gate[756:,196:410]=[20,17,15]
 gate[1016:,178:196]=gate[1016:,177:178]
 f['gate']=colour(gate,179,.102,.275)
 f['foot']=colour(crop(24,787,241,164,792,183,791),168,.16)
 f['nave']=rect(72,[[381,527],[487,508],[485,651],[377,692]],215,317,180,.29)
 f['atticS']=rect(72,[[384,775],[483,752],[482,906],[370,930]],217,314,165,.39)
 f['oculus']=rect(72,[[382,937],[448,929],[446,995],[376,1003]],124,114,163,.38)
 f['pilasterS']=rect(72,[[494,710],[524,710],[513,985],[478,987]],108,526,178,.41)
 f['return']=rect(185,[[981,2045],[1166,2132],[1167,2550],[975,2473]],215,421,156,.48)
 f['scroll']=rect(185,[[700,2006],[906,2011],[910,2111],[698,2109]],197,103,175,.27)
 f['lowerCap']=rect(72,[[478,712],[588,715],[587,750],[473,745]],185,64,166,.36)
 f['plainS']=rect(72,[[331,844],[351,840],[340,1001],[321,1007]],65,340,178,.43)
 return f

def pavement():
 # Surveyed black/white field (eight visible squares), white edge,
 # slate run, pink divider, cover and road south of the doorway.
 def rectify(quad,width,height,mid=172):
  dst=np.float32([[0,0],[width-1,0],[width-1,height-1],[0,height-1]])
  p=cv2.getPerspectiveTransform(np.float32(quad),dst)
  img=cv2.warpPerspective(frame(24),p,(width,height),flags=cv2.INTER_CUBIC)
  img=cv2.cvtColor(img,cv2.COLOR_BGR2LAB)
  img=img.astype('f4')
  img[:,:,1:]=128+.31*(img[:,:,1:]-128.)
  return colour(cv2.cvtColor(im8(img),cv2.COLOR_LAB2BGR),mid,.12,.56)
 f={}
 f['checks']=rectify([[420,1117],[850,1133],[924,1208],[403,1184]],498,319,177)
 f['slate']=rectify([[74,1112],[344,1121],[321,1183],[9,1171]],338,296,117)
 f['border']=rectify([[431,1181],[800,1198],[814,1210],[421,1194]],369,52,178)
 f['edge']=rectify([[143,1173],[450,1187],[459,1212],[114,1197]],332,52,130)
 f['cover']=rectify([[478,1104],[544,1104],[562,1117],[486,1117]],89,79,78)
 f['pavers']=rectify([[129,1218],[559,1234],[540,1278],[65,1264]],499,217,118)
 return f

def small():
 # V38 and V43 are 6016 x 4016 originals. Only patinated metal on the
 # front octants. Preserve rain streaks, folded laps and shaded mouldings.
 f={}
 def band(key,i,x,y,w,h,m):
  f[key]=colour(crop(i,x,y,w,h,2*w,2*h),m,.29,.21)
 band('turretBody',43,2174,3418,79,99,122)
 band('turretHip',38,1675,2463,107,63,125)
 band('turretPier',43,2157,3154,23,170,142)
 band('turretBell',38,1663,2185,93,61,136)
 band('turretBase',43,2175,3350,81,63,117)
 band('turretTop',43,2183,3075,82,49,114)
 band('turretTrim',38,1696,2425,55,39,118)
 band('turretUpper',43,2175,2782,52,74,136)
 return f

def pack(pieces,out):
 # Deterministic ordering and independent gutters for anisotropic sampling.
 W=2048
 sheet=np.full((4096,W,4),(107,117,125,255),dtype='u1')
 free=np.zeros(W,dtype=int)
 loc={}
 for k,t in sorted(pieces.items(),key=lambda z:-z[1].shape[0]):
  h,w=t.shape[:2]
  b=7
  if t.shape[2]==3:t=cv2.cvtColor(t,cv2.COLOR_BGR2BGRA)
  box=cv2.copyMakeBorder(t,b,b,b,b,cv2.BORDER_REPLICATE)
  u,v=box.shape[:2]
  highs=np.lib.stride_tricks.sliding_window_view(free,v).max(axis=1)
  x=int(highs.argmin())
  y=int(highs[x])
  sheet[y:y+u,x:x+v]=box
  free[x:x+v]=y+u
  loc[k]=[x+b,y+b,w,h]
 height=(int(free.max())+15)//16*16
 meta=dict(width=W,height=height,map=loc)
 out.mkdir(exist_ok=True)
 print(len(pieces),'surfaces',W,height)
 (out/'panels.json').write_text(json.dumps(meta,indent=1)+'\n')
 cv2.imwrite(str(out/'panels.webp'),sheet[:height],[cv2.IMWRITE_WEBP_QUALITY,94])
 return meta

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser()
 parser.add_argument('--out',type=Path,default=Path('uv'))
 opt=parser.parse_args()
 from choir_stone import graphic
 from clock_wall import courses,placards
 opt.out.mkdir(exist_ok=True,parents=True)
 detail=graphic(frame,colour,opt.out)
 pack(dict(patches(),**additional(),**belfry(),**pavement(),**small(),**detail,**courses(colour),**placards()),opt.out)
