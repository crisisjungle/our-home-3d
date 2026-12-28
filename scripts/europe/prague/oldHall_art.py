"""Photogrammetric plates for the Old Town Hall, object 80697.

Run from the temporary Prague workspace, with the four sources pinned
in oldHall_media.json. All crops are reprojected at their measured depth.
The old hand positions on the 2014 and 2015 faces are never baked.
"""
from functools import lru_cache
import hashlib
from oldHall_register import *

OUT=HERE.parents[2]/'web/europe/prague/oldHall'
C,P=bundle()
@lru_cache(None)
def image(k):
 m=MEDIA[str(k)]
 assert hashlib.sha256(Path(m['file']).read_bytes()).hexdigest()==m['sha256']
 return photo(k)

def plate(k,u0,u1,y0,y1,d,w,h,fn=None):
 u,hgt=np.meshgrid(np.linspace(u0,u1,w),np.linspace(y1,y0,h))
 if fn is None:p=np.stack([u,hgt,np.ones_like(hgt)*d],-1)
 else:p=fn(u,hgt,d)
 xy=project(k,C[k],p)
 return cv2.remap(image(k),xy.astype('f4'),None,cv2.INTER_LANCZOS4)

def northFace(u,y,d):return np.stack([np.ones_like(y)*d,y,-u],axis=-1)

def adjusted(a,gain=1,add=0):
 return np.clip(np.float32(a)*gain+add+.5,0,255).astype('u1')

def match(b,a):
 # Use robust channel percentiles outside borders and occlusions.
 p,q=np.percentile(b,[8,92],axis=(0,1))
 r,t=np.percentile(a,[8,92],axis=(0,1))
 gain=np.clip((t-r)/np.maximum(q-p,1),.48,1.64)
 return adjusted(b,gain,r-p*gain)

def combine(a,b,alpha,blur=3.):
 weight=cv2.GaussianBlur(alpha.astype('f4'),(0,0),blur)[...,None]
 return adjusted((1-weight)*a+weight*b)

arts={}
def put(key,im):
 arts[key]=im

def tower():
 def east(k):
  return plate(k,-5.2,5.05,28.,48.65,4.678,410,826)
 # At H67 the chapel fleche obscures a strip 2 rows into the ashlar.
 # H65 sees that same strip from the south before the new covering.
 a,b=east(67),east(65)
 a=adjusted(a,[1.18,1.14,1.11],14)
 bb=match(b[339:669,46:211],a[339:669,46:211])
 x,y=np.meshgrid(np.arange(410),np.arange(826))
 crop=b.copy()
 crop[339:669,46:211]=bb
 a=combine(a,crop,(y>426)&(y<658)&(abs(x-156)<np.maximum(15,(y-505)*.21)),3.1)
 a[658:]=a[350:518,::-1]
 # The high corners are in the shadow of projecting corbels, never sky.
 a[:68,:26]=a[:68,26:52]
 a[:68,385:]=a[:68,359:384]
 put('east',a[:,16:397])
 n=plate(62,-5.08,5.12,28.,48.65,4.833,408,826,northFace)
 n=adjusted(n,[.95,.93,.91],-8)
 n[:67,:38]=n[:67,38:76]
 n[:67,369:]=n[:67,330:369]
 n[564:,:171]=n[301:563,:171]
 n[648:,171:]=n[384:562,171:]
 # Only the black/gold 2019 disk replaces the old 2014 one. The lower
 # north lunette remains unpierced and the archivolt keeps its own hue.
 cx,cy=201.3,121.7
 xx,yy=np.meshgrid(np.arange(n.shape[1]),np.arange(n.shape[0]))
 disk=cv2.remap(a,np.stack([(xx-cx)*.964+206.45,(yy-cy)*.964+117.85],-1).astype('f4'),None,cv2.INTER_CUBIC)
 n=combine(n,disk,(xx-cx)**2+(yy-cy)**2<71.8**2,1.)
 put('north',n[:,19:386])
 arc=plate(67,-5.34,5.18,47.,52.85,4.986,631,351)
 put('blind',adjusted(arc[202:251,107:545],1.18,15))
 put('corbel',adjusted(arc[249:301,111:538],1.22,19))
 pre=plate(65,-5.34,5.18,47.,52.85,4.986,631,351)
 put('rosette',adjusted(pre[194:236,580:623],[1.069,.996,.979],14))
 put('arch',adjusted(arc[78:204,213:280],1.22,23))
 put('balcony',adjusted(arc[78:111,147:483],1.121,12))
 put('spring',adjusted(arc[202:297,259:346],1.31,8))
 # The projecting corbels are in shadow even on the sunny elevation.
 put('boss',adjusted(pre[258:290,312:362],[1.119,1.041,1.16],9))
 put('clamp',adjusted(arc[213:292,165:297],1.16,15))
 put('dial',a[45:191,134:280])
 put('oval',a[192:254,169:245])

# The five exposed facets of the oriel each need their own homography.
# A single frontal projection folds the arms over a corner into the next.
BAY=[[-1.211,9.23],[-1.22,10.651],[-.125,11.702],[1.397,11.691],[2.491,10.654],[2.503,9.25]]
def bay():
 for i,(a,b) in enumerate(zip(BAY,BAY[1:])):
  def plane(t,y,d):
   u,z=np.array(a)[:,None,None]*(1-t)+np.array(b)[:,None,None]*t
   return np.stack([u,y,z],-1)
  k=[65,116,116,116,62][i]
  panel=plate(k,0.,1.,14.61,24.61,0.,[65,126,196,167,74][i],1100,plane)
  if k==65:
   # Only the shaft at the acute-angle return is resolved in H65.
   # Project its shaded sandstone. Do not duplicate the adjacent arms.
   panel=adjusted(panel,[.607,.645,.687],4)
  if k==116:panel=adjusted(panel,[.969,1.009,.971],-7)
  if k==62:panel=adjusted(panel,[1.,1.149,1.22],11)
  put(f'bay{i}',panel)
 put('arms',image(116)[2648:2846,756:960])
 put('cherub',image(116)[2538:2645,756:957])
 put('support',adjusted(image(67)[1717:1851,438:472],1.366,12))
 put('leftCap',adjusted(image(116)[2634:2793,735:788],.897,-5))
 put('rightCap',adjusted(image(116)[2644:2803,962:1006],.972,-4))
 put('rightWing',adjusted(image(116)[2626:2716,1007:1073],.934,-4))
 put('block',adjusted(image(116)[2611:2741,580:701],.795,4))

def chapel():
 # A centre strip hidden by the oriel lies entirely behind the bay.
 # The ground floor is recovered from the alternate 2019 full exposure
 # and cropped above the line of pedestrians and globes.
 base=plate(67,-5.35,4.65,7.35,25.55,9.27,540,983)
 upper=plate(116,-5.35,4.65,7.35,25.55,9.27,540,983)
 temp=adjusted(upper,[.96,.975,.92],-4)
 temp[588:]=adjusted(base[588:],[1.44,1.41,1.376],19)
 # Preserve both actual outer windows and the two sets of wall arms.
 # The portion between returns is behind the opaque masonry core.
 temp[:602,221:406]=np.repeat(temp[:602,424:461],5,axis=1)
 temp[653:875,240:335]=temp[653:875,62:157]
 temp[692:872,456:523]=temp[692:872,101:168]
 temp[572:692,325:]=temp[572:692,32:247][:,::-1]
 temp[572:683,208:326]=np.tile(temp[572:683,116:175],(1,2,1))
 # Extend the last visible courses below the foreground crowd.
 temp[866:]=np.tile(temp[795:862],(2,1,1))[:117]
 temp[857:,411:464]=np.tile(temp[795:862,79:132],(2,1,1))[:126]
 temp[650:,500:]=temp[650:,65:105]
 temp[646:,:46]=temp[646:,46:92]
 temp[:598,:38]=temp[:598,38:76]
 put('chapel',temp[34:980,21:524])
 red=plate(62,4.,12.68,7.2,30.4,9.468,434,1160)
 red[1057:1149,300:396]=red[962:1054,300:396]
 red[1063:1149,30:98]=red[959:1045,59:127]
 red[:317,39:73]=red[:317,72:106]
 put('red',adjusted(red[49:1140,58:396],[1.039,1.042,1.073],1))

def side():
 def face(u,y,d):return np.stack([12.09+.35*u,y,9.4-9.56*u],-1)
 a=plate(62,-.08,1.13,7.312,29.991,0.,580,1134,face)
 # Remove the lamp and sign crossing the white stucco. Tie the last
 # 2.7 m down to IPR 2023, beyond the crowd and temporary planters.
 a[796:972,428:575]=np.tile(a[796:972,278:327],(1,3,1))
 a[950:1118,90:546]=np.tile(a[491:659,189:265],(1,6,1))
 ipr=cv2.imread(str(ROOT/'return.jpg'))
 assert ipr.shape[:2]==(1083,625)
 field=cv2.resize(ipr[169:1018,91:491],(482,1009),interpolation=cv2.INTER_CUBIC)
 q=a[109:1118,45:527]
 q=adjusted(q,[.978,.979,.979],-4)
 q[856:]=match(field[856:],q[569:722])
 q[820:995,:110]=q[631:806,:110]
 # The red range reaches 1.45 m above the lower adjoining eaves.
 put('return',cv2.resize(q,(342,745),interpolation=cv2.INTER_AREA))
 put('cheek',a[28:293,44:99])
 put('stone',adjusted(image(116)[2022:2249,1274:1373],[.79,.756,.791],6))

def slate():
 def roof(u,y,d):
  z=1.58+(59.24-y)*.28
  return np.stack([u,y,z],-1)
 photo=plate(67,-1.99,1.91,52.54,62.56,0,312,810,roof)
 a=photo[305:604,28:243].copy().astype('f4')
 # Reconcile the two pairs of edges of a small continuous slate field.
 for ch in [0,1]:
  if ch:a=a.swapaxes(0,1)
  win=11
  for i in range(win):
   delta=(a[i]-a[-i-1])*(1-i/win)**2*.5
   a[i]-=delta;a[-i-1]+=delta
  if ch:a=a.swapaxes(0,1)
 a=adjusted(a,.88,7)
 cv2.imwrite(str(OUT/'slate.webp'),a,[cv2.IMWRITE_WEBP_QUALITY,96])

def floodlit():
 C[97]=north_camera(P,True)
 n=plate(97,-4.516,4.731,39.,48.65,4.864,370,386,northFace)
 n[:,:9]=n[:,9:18]
 n[:,345:]=n[:,320:345][:,::-1]
 put('nNorth',n)
 put('nDial',plate(97,-1.736,1.88,43.838,47.455,5.01,152,152,northFace))
 g=plate(97,-5.58,5.66,46.2,52.25,5.114,492,260,northFace)
 put('nArch',g[33:119,180:226])
 put('nBlind',g[116:151,92:397])
 put('nCorbel',g[152:194,93:398])
 put('nBalcony',g[32:51,94:405])
 put('nRosette',g[116:151,424:458])
 put('nBoss',g[151:211,431:455])
 put('nRim',g[172:196,96:399])
 # Fourteen carved bosses under the parapet, legible in this exposure.
 put('carving',adjusted(g[169:189,95:400],[1.11,.857,.656],-7))
 put('coping',adjusted(g[151:169,98:397],[1.09,.823,.643],-9))

def save():
 W=2048
 A=np.zeros((W,W,3),np.uint8)
 rects={}
 y=np.zeros(W,int)
 margin=9
 for k,im in sorted(arts.items(),key=lambda item:-item[1].shape[0]):
  h,w=im.shape[:2]
  x=0
  for i in range(1,W-w-2*margin):
   if y[i:i+w+2*margin].max()<y[x:x+w+2*margin].max():x=i
  top=int(y[x:x+w+2*margin].max())
  assert top+h+2*margin<=W,(k,h,w,x,top)
  A[top:top+h+margin*2,x:x+w+margin*2]=cv2.copyMakeBorder(im,margin,margin,margin,margin,cv2.BORDER_REPLICATE)
  rects[k]=[x+margin,top+margin,w,h]
  y[x:x+w+2*margin]=top+h+2*margin
 H=int(y.max()+1)//2*2
 cv2.imwrite(str(OUT/'plates.webp'),A[:H],[cv2.IMWRITE_WEBP_QUALITY,95])
 data=['// Generated by scripts/europe/prague/oldHall_art.py, in source pixels.',
       'export const atlas=['+str(W)+','+str(H)+']','export const rects={']
 data.extend('  '+k+':'+json.dumps(v)+',' for k,v in rects.items())
 (OUT/'rects.js').write_text('\n'.join(data+['}','']))
 print('atlas',W,H,'panels',len(rects))

if __name__=='__main__':
 OUT.mkdir(exist_ok=True)
 tower();bay();chapel();side();slate();floodlit();save()
