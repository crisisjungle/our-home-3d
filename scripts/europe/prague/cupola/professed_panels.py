"""Rectified materials for the former professed house and its east door.
Use after professed_survey.py in the external IPR cache, never the repo.
Q numbers are local plate IDs, independent of the V crown plates.
"""
from professed import *
from scipy.spatial import Delaunay
from scipy.ndimage import distance_transform_edt
from functools import lru_cache
import argparse,struct

@lru_cache
def src(k):return cv2.imread(str(folder/f'v{k}.jpg'))
def clip(k,x,y,w,h):
 a=src(k);scale=a.shape[1]/960
 l,r,t,b=[round(p*scale)for p in (x,x+w,y,y+h)]
 return a[t:b,l:r].copy()
def rect(k,a,w,h):
 srcpts=np.float32(a)*(src(k).shape[1]/960)
 M=cv2.getPerspectiveTransform(srcpts,np.float32([[0,0],[w,0],[w,h],[0,h]]))
 return cv2.warpPerspective(src(k),M,(w,h),flags=cv2.INTER_LANCZOS4)
def stretch(a,b=1):
 return np.clip(np.rint(a.astype(float)*b),0,255).astype('u1')
def wash(a,high=203,weight=1.):
 # Retain the photographed trowel marks, pores and discoloration.
 return stretch(high+(a.astype('f4')-np.mean(a,(0,1)))*weight)
def rectified(k,f,L,B,R,T,off,p):
 H,W=round((T-B)*p),round((R-L)*p)
 xyz=np.asarray([f(u,y,off)for u,y in [(L,T),(R,T),(R,B),(L,B)]])
 return rect(k,project(camera(k)[0],xyz,center(k)),W,H)

parts={}
def plaster():
 parts.update(
   chalk=wash(clip(24,76,10,252,193),206,1.55),
   lime=wash(rect(1,[[375,217],[400,224],[396,355],[370,345]],42,184),212,1.65),
   heel=wash(clip(24,23,840,105,58),173,1.34),
   stone=wash(clip(24,320,550,44,27),191,1.91),
   plinth=wash(clip(24,886,902,70,57),174,1.59),
   eave=wash(rect(1,[[556,117],[650,156],[645,207],[553,169]],127,71),185,.79),
   wire=clip(1,511,483,10,118),
   q1frame=rect(1,[[559,295],[619,313],[618,412],[560,400]],90,162),
   q1arched=rect(1,[[559,577],[630,594],[628,762],[557,751]],122,287),
   q1casing=rect(1,[[834,482],[876,492],[882,578],[842,572]],75,129),
   q1first=rect(1,[[855,695],[890,701],[895,794],[858,791]],71,131),
   q1lower=rect(1,[[874,952],[913,953],[924,1086],[882,1089]],72,202),
   q1cap=rect(1,[[339,451],[416,472],[413,518],[337,498]],108,61),
   q1lion=rect(1,[[421,471],[497,489],[493,537],[418,518]],108,61),
   q1north=rect(1,[[260,652],[283,642],[277,751],[252,759]],59,165),
   q1shade=rect(1,[[204,420],[224,393],[220,461],[198,493]],48,137),
   q1sill=rect(1,[[153,942],[185,938],[176,1087],[138,1079]],44,146),
   q1arch=rect(1,[[550,565],[646,586],[647,770],[543,758]],146,275),
   q24light=clip(24,431,99,135,70),
   q24door=clip(24,658,774,42,96),
   q24gate=clip(24,68,152,856,888),
   q24tile=clip(24,440,926,113,62),
   q24step=clip(24,390,990,173,23),
   q24lantern=clip(24,353,761,11,27),
   q24right=clip(24,601,731,17,127),
   q24left=clip(24,365,729,19,129),
   q24leaf=clip(24,688,889,41,85),
   q24bush=clip(24,276,884,39,86),
   q24pot=clip(24,659,984,88,40),
   q24iron=clip(24,247,955,12,69),
   q2ebase=clip(2,603,547,25,37),
   q2ehigh=clip(2,522,204,19,24),
   q2emain=clip(2,599,271,24,37),
   q2emid=clip(2,212,274,13,31),
   q2elong=clip(2,516,454,23,49),
   q2etwin=clip(2,686,548,32,40),
   q2plaque=clip(2,558,562,26,18),
 )
 # V38 is the same wall after the temporary 2015 scaffolding was
 # removed. Read the frames separately. The second is crossed by
 # an aerial and the last is behind the gable: use their unobscured
 # companion from the fourth bay (the same pale blind).
 a=cv2.imread('l38.jpg')
 assert a.shape[:2]==(4016,6016)
 cuts=[[339,3780,434,3776,433,3905,339,3909],
       [1069,3747,1162,3743,1159,3873,1070,3876],
       [1432,3731,1523,3727,1522,3852,1433,3857],
       [1787,3712,1877,3708,1874,3836,1788,3841],
       [2139,3697,2229,3692,2227,3817,2141,3821]]
 for i,coords in enumerate(cuts):
  M=cv2.getPerspectiveTransform(np.float32(coords).reshape(4,2),np.float32([[0,0],[96,0],[96,134],[0,134]]))
  parts['attic%d'%i]=cv2.warpPerspective(a,M,(96,134),flags=cv2.INTER_LANCZOS4)
 parts['westStucco']=wash(a[3748:3825,842:1028],210,1.63)
 b=cv2.imread('quad/north.png')
 for j,u in enumerate([4.56,6.06,10.57,12.07,16.32,17.96,22.14,23.76,27.92,28.77]):
  x=round(35*u);parts[f'pair{j}']=b[198:285,x-17:x+17].copy()
 # Two original stone profile details in the crowning cornice.
 parts['triglyph']=rect(1,[[348,421],[494,458],[488,499],[339,465]],198,57)
 parts['flute']=rect(1,[[353,501],[416,516],[403,909],[326,908]],89,391)
 parts['firstcap']=rect(1,[[816,441],[890,465],[888,483],[818,465]],105,34)
 # Original Q2 secondary entrance and its two stone tablets.
 im=cv2.imread('quad/east.png')
 parts['eastdoor']=im[871:1005,1104:1168].copy()
 parts['tablet']=im[891:925,843:889].copy()
def seal(out):
 # Q24 at 1920 x 2560. Contour of lion, sword, escutcheon, crown
 # and eagle over the entablature. Exclude visible air through the
 # neck of the eagle. Thickness a relief estimate, not a back scan.
 rim=[[45,452],[46,425],[69,388],[82,386],[84,332],[64,327],[55,316],[54,306],
  [62,291],[80,285],[95,270],[109,266],[140,262],[150,249],[162,250],
  [167,224],[181,217],[182,206],[205,191],[204,178],[191,163],[192,151],
  [199,141],[215,137],[218,120],[216,109],[228,101],[228,130],[252,137],
  [259,147],[259,161],[276,149],[289,147],[294,90],[302,86],[301,109],
  [306,97],[326,79],[334,86],[334,75],[345,74],[342,64],[347,58],[344,41],
  [360,41],[361,56],[357,58],[361,74],[370,74],[369,91],[379,80],[396,91],
  [402,104],[401,122],[390,136],[389,145],[405,138],[423,135],[438,139],
  [467,153],[477,167],[480,158],[488,155],[492,164],[490,181],[503,191],
  [497,212],[512,215],[529,224],[536,200],[532,183],[544,166],[555,162],
  [563,165],[569,181],[565,191],[573,210],[562,218],[555,233],[565,268],
  [568,272],[582,262],[595,243],[596,224],[601,218],[610,219],[625,230],
  [633,240],[637,221],[642,222],[643,260],[648,275],[648,305],[645,328],
  [632,351],[632,384],[642,387],[640,400],[637,415],[628,422],[641,450]]
 gap=[[487,237],[502,239],[513,248],[515,261],[504,275],[495,270],[486,252]]
 mask=np.zeros((478,685),'u1')
 cv2.fillPoly(mask,[np.int32(rim)],1)
 cv2.fillPoly(mask,[np.int32(gap)],0)
 # Vertex samples are 17-26 mm apart. Preserve the traced edges.
 v,u=np.mgrid[44:453:5,49:648:5]
 xy=np.concatenate([np.c_[u[mask[v,u]>0],v[mask[v,u]>0]],rim,gap],axis=0)
 tr=Delaunay(xy)
 faces=tr.simplices
 pts=xy[faces].astype(float)
 mids=np.concatenate([pts.mean(1,keepdims=True),.5*(pts+np.roll(pts,1,axis=1))],axis=1)
 i,j=np.rint(mids).astype('i4').transpose(2,0,1)
 faces=faces[mask[j,i].min(1)>0]
 edges=np.concatenate([faces[:,[i,(i+1)%3]] for i in range(3)])
 _,unique,counts=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True,return_index=True)
 border=edges[unique[counts==1]]
 a=src(24)[302:780,645:1330]
 y=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype('f4')
 u,v=xy.T
 field=(y-cv2.GaussianBlur(y,(0,0),6.7))[v,u]
 def bulge(x,y,w,h):
  return np.sqrt(np.maximum(0.,1.-((u-x)/w)**2-((v-y)/h)**2))
 edge=np.clip(distance_transform_edt(mask)[v,u]/17,0,1)**.64
 t=.417+.115*edge+field*.00078
 t+=np.maximum.reduce([bulge(349,296,84,100)*.139,bulge(351,104,53,63)*.132,
  bulge(218,231,57,70)*.14,bulge(172,307,124,64)*.124,bulge(265,291,64,25)*.158,
  bulge(517,315,72,81)*.156,bulge(559,232,24,82)*.087,bulge(614,288,40,84)*.128,
  bulge(349,416,271,44)*.08,bulge(407,192,61,48)*.091])
 # Displace along the camera ray so the surveyed silhouette stays put.
 q=camera(24)[0]
 uv=(xy+[645,302])*.5
 local=onwall(24,q,uv,portal,.0)
 A,U,N=va('east')
 origin=np.array([(q[::2][:2]-A)@U-7.462,q[1]])
 eye=(q[::2][:2]-A)@N+1.141
 xy=local+(origin-local)*(t/eye)[:,None]
 xyz=np.c_[xy[:,0],xy[:,1]-18.,t]
 xyz=np.rint(xyz*10000).astype('<i2')
 assert len(xyz)<32768
 with (out/'seal.bin').open('wb') as f:
  f.write(struct.pack('<III',len(xyz),len(faces),len(border)))
  f.write(xyz.tobytes())
  f.write(faces.astype('<u2').tobytes())
  f.write(border.astype('<u2').tobytes())
 print('Q24 seal',len(faces),'triangles,',len(border),'side strips')
def court():
 # The grille is mesh geometry. Sample through the gaps at Q24
 # to recover the distant, partially obscured wall at low resolution.
 im=src(24)[1360:1812,812:1158].copy()
 Y,X=np.mgrid[:im.shape[0],:im.shape[1]]
 # Median colour of unobstructed portions of each cell; a low-frequency
 # repair for the narrow ironwork occlusions, never an invented mural.
 desk=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
 black=cv2.morphologyEx(desk,cv2.MORPH_CLOSE,np.ones((7,7),'u1')).astype(int)-desk
 damage=((black>26)|(desk<19)).astype('u1')
 damage=cv2.dilate(damage,np.ones((2,2),'u1'))
 im=cv2.inpaint(im,damage,4.,cv2.INPAINT_TELEA)
 parts['court']=cv2.resize(im,(221,276),interpolation=cv2.INTER_AREA)
 # Paving sections under the sightline. Stone in fan courses and
 # contrasting rectangular setts on each side. The regular unit is
 # between the two pale edging stripes.
 parts['portalStone']=rect(24,[[345,1025],[640,1024],[827,1268],[158,1267]],563,701)
 parts['lite']=rect(24,[[719,1036],[740,1036],[932,1165],[902,1165]],58,416)
 parts['brick']=rect(24,[[359,1030],[405,1030],[276,1266],[164,1266]],113,525)
 parts['vault']=wash(clip(24,453,611,93,35),165,2.1)
 parts['urn']=clip(24,768,226,73,120)
 parts['volute']=clip(24,144,466,88,44)
 parts['bead']=wash(clip(24,173,514,29,322),144,1.1)
 parts['lower']=wash(clip(24,129,933,47,46),145,1.19)
 parts['baseCourse']=wash(clip(24,141,894,52,29),129,1.23)
 parts['rearSign']=clip(24,465,824,15,13)
 parts['pinnacle']=clip(24,469,500,57,47)
 parts['reveal']=clip(24,298,526,28,119)
 parts['tablet']=clip(24,665,776,25,101)
def pack(out):
 W=3072;pad=9
 u=v=0;line=0
 chart={}
 atlas=np.zeros((4096,W,3),'u1')
 for name,a in sorted(parts.items(),key=lambda t:-t[1].shape[0]):
  h,w=a.shape[:2]
  assert w>8 and h>8,(name,a.shape)
  if u+w+2*pad>W:v+=line;line=u=0
  line=max(line,h+2*pad)
  border=cv2.copyMakeBorder(a,pad,pad,pad,pad,cv2.BORDER_REPLICATE)
  atlas[v:v+2*pad+h,u:u+w+2*pad]=border
  chart[name]=[u+pad+.5,v+pad+.5,w-1,h-1]
  u+=w+2*pad
 atlas=atlas[:line+v]
 h,w=atlas.shape[:2]
 assert cv2.imwrite(str(out/'professed.webp'),atlas,[cv2.IMWRITE_WEBP_QUALITY,96])
 with (out/'professed.json').open('w')as file:
  json.dump({'size':[w,h],'sections':chart},file,separators=(',',':'))
 print('Atlas',w,h,len(chart),'patches')
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__)
 ap.add_argument('--out',type=Path,required=True)
 opt=ap.parse_args()
 plaster()
 court()
 seal(opt.out)
 pack(opt.out)
