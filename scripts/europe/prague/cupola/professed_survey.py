"""Survey of 75652. Derive the four wall sections from the original
IPR triangles. Use Q1, Q2, Q24 and Q30 for unobscured details.
"""
from professed import *
from survey import surface
from sources import MeshData
from tiles import readMesh
from photos import decompress
d=Path('quad')
def image(k):
 return cv2.imread(str(d/(k+'.png'))),np.load(d/(k+'.npy'))
def ortho():
 c=MeshData()
 try:
  nodes=json.loads((d/'nodes.json').read_text())['16']
  t=np.concatenate([xyz[idx] for n,xyz,uv,idx,tex in decompress(c.read,nodes)])
 finally:c.close()
 for k,(a,b) in facades.items():
  l=along(k);ux,uz=np.subtract(b,a)/l
  x,y,z=t.transpose((2,0,1))
  a0=(x-a[0])*ux+(z-a[1])*uz
  dep=-(x-a[0])*uz+(z-a[1])*ux
  sel=(dep.min(1)<2.26)&(dep.max(1)>-2.8)
  f=np.stack([a0,dep,42-y],axis=2)[sel]
  Y=surface([f],(0,0,l,30),1/35)
  np.save(d/(k+'-D.npy'),Y)
def pane(sc,key,a,b,depth=3.,lo=12.,hi=42.,p=35):
 w=np.linalg.norm(np.subtract(b,a))
 dx,dz=np.subtract(b,a)/w
 t=[-dz,0,dx]
 at=np.array([a[0],hi,a[1]])+np.array(t)*.18
 rows=int((hi-lo)*p);cols=int(w*p)
 patch=(at,[dx,0,dz],[0,-1,0],t,1/p,1/p,depth,0,0,cols,rows)
 rgb,Z=sc.sample(cols,rows,[patch],False)
 print(key,w, np.median(Z),np.mean(Z<50))
 cv2.imwrite('quad/'+key+'.png',rgb)
 np.save('quad/'+key+'.npy',Z)
 cv2.imwrite('quad/'+key+'-overview.jpg',cv2.resize(rgb,(int(w*20),int((hi-lo)*20)),interpolation=cv2.INTER_AREA),[1,95])
def windows(k,show=True):
 a,z=image(k)
 y=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
 # Ignore non-masonry areas and wires.
 g=[11,52] if k in ('north','north2') else [0,161] if k=='east' else [5,51]
 mask=(y>g[0])&(y<g[1])&(z<2.24)
 m=cv2.morphologyEx(mask.astype('u1'),cv2.MORPH_CLOSE,np.ones((6,7),'u1'))
 fine=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((12,8),'u1'))
 n,M,boxes,c=cv2.connectedComponentsWithStats(fine)
 rows=[]
 for i,(u,v,w,h,q) in enumerate(boxes[1:],1):
  if q<590 or w<20 or h<32 or w>133 or h>189:continue
  rows.append((u/35+w/70,42-v/35-h/70,w/35,h/35))
 rows=np.array(rows)
 if show:
  y0=50
  for j,row in enumerate(rows):
   if j==0 or row[1]<y0-3:y0=row[1];print()
   print('%.2f/%.2f %.1fx%.1f'%tuple(row),end=' ')
  print()
 return rows

def survey():
 ortho()
 sc=readMesh(16,d/'nodes.json')
 for k,(a,b) in facades.items():pane(sc,k,a,b)
 sc.close()
 for k in facades:
  z=np.load(d/(k+'-D.npy'));z[(z<-3)|(z>2.26)]=np.nan
  print(k,'median face offsets, 3 m strips',
        np.round([np.nanmedian(z[175:665,i:i+105])for i in range(0,z.shape[1],105)],2))
  windows(k)
if __name__=='__main__':survey()
