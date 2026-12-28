"""Register the actual staggered rhombi along the south wall of
St Nicholas against the 25 mm IPR orthographic projection used by road.py.
Neither a wall shadow nor a parked vehicle is a paving colour.
"""
from pathlib import Path
import cv2,json
import numpy as np
from scipy.ndimage import gaussian_filter
origin=np.array([-634,-193])+np.array([193,1720])*.025
def point(x,y):
 return origin+.025*(np.array([x,y]).T+.5)

# Use the crop from the registered 25 mm overhead image, not
# a resized screenshot. First row seeds locate the dark centres.
index=np.arange(60)/2
hold=(np.arange(60)+2)%5==0
odd=(index%1)*2
pred=np.c_[79.7+50.9*index-odd*.672,125.4+1.35*index+25.44*odd]
size=15
def matches(pred,gn):
 cut=[]
 n=2*size+1
 for x,z in pred:
  cut.append(cv2.getRectSubPix(gn,(n,n),(float(x),float(z))))
 stencil=np.median(np.array(cut)[~hold],axis=0)
 yy,xx=np.mgrid[-size:size+1,-size:size+1]
 centre=np.exp(-((xx/7)**2+(yy/7)**2))
 # Define the origin from the dark centre, not the shaded curb edge.
 dr=np.maximum(-stencil,0)**2*centre
 corr=np.array([np.sum(dr*xx),np.sum(dr*yy)])/dr.sum()
 # Maximum cross-correlation, refined by 2nd-order interpolation.
 pts=[]
 for x,z in pred:
  p=int(round(x))-size-9;q=int(round(z))-size-9
  im=gn[q:q+n+18,p:p+n+18]
  cc=cv2.matchTemplate(im,stencil,cv2.TM_CCOEFF_NORMED)
  hi,wi=np.unravel_index(np.argmax(cc),cc.shape)
  score=cc[hi,wi]
  h0,w0=np.clip([hi,wi],1,17)
  def shift(x,y,z):return np.clip(.5*(x-z)/(x+z-2*y-1e-10),-.65,.65)
  pt=np.array([p+size+wi+shift(*cc[h0,w0-1:w0+2]),q+size+hi+shift(*cc[h0-1:h0+2,w0])])
  pts.append([*(pt+corr),score])
 return np.array(pts),stencil
def plate(coeff,gn):
 # Use one measured diamond per repetition and per staggered row.
 # Brightness changes with the tower shadow, normalize on the raw
 # sample first, then combine the readable overlaps only.
 a,b,c=coeff
 n=160
 xx,yy=np.meshgrid((np.arange(n,dtype='f')+.5)/n-.5,(np.arange(n,dtype='f')+.5)/n-.5)
 stack=[[],[]];weights=[]
 for i in range(1,30):
  for j,s in enumerate([0.,.5]):
   # Identical rows are offset by half a period in both directions.
   U=xx+i+s
   V=(yy+s+.241)%1-.241
   st=((a-origin-.0125)+b*U[...,None]+c*V[...,None])/.025
   sample=cv2.remap(gn,st.astype('f'),None,cv2.INTER_CUBIC)
   stack[j].append(sample)
   if i==1:
    fade=np.clip(np.minimum(V+.196,.702-V)/.283,0,1)
    weights.append(fade*fade*(3.-2.*fade))
 med=np.average([np.median(q,axis=0) for q in stack],axis=0,weights=weights)
 med=(med+np.roll(med,(n//2,n//2),axis=(0,1)))/2.
 # Crop the sides at their photogrammetric centre. The dark core is
 # repeated at the two lattice points. No new variation in the pattern.
 med=gaussian_filter(med,.918,mode='wrap')
 return np.uint8(np.clip(127.+96.*med,0,255))
def register(rgb,out):
 src=rgb[1720:2030,193:2488]
 grey=cv2.cvtColor(src,cv2.COLOR_BGR2GRAY).astype('f')
 d=grey-gaussian_filter(grey,8)
 gn=d/np.maximum(np.sqrt(gaussian_filter(d*d,12)),8)
 found,_=matches(pred,gn)
 valid=found[:,2]>.651
 fit=valid&~hold
 trial=valid&hold
 obs=point(*found[:,:2].T)
 B=np.column_stack([np.ones(len(index)),index,odd*.5])
 coeff=np.linalg.lstsq(B[fit],obs[fit],rcond=None)[0]
 offset=np.linalg.norm((B@coeff-obs),axis=1)
 for mask,minimum in [(fit,30),(trial,5)]:
  print('centres',mask.sum(),'RMS',np.sqrt(np.mean(offset[mask]**2)),'max',offset[mask].max())
  assert mask.sum()>=minimum and np.sqrt(np.mean(offset[mask]**2))<.034 and offset[mask].max()<.052
 lines=[]
 for x0 in [1615,1813,2002]:
  # Peak centre in three non-overlapping sections of the light band.
  p=[]
  for band in np.split(np.arange(155,200),3):
   grad=grey[band,x0-14:x0+15]
   use=np.maximum(0,grad-np.median(np.c_[grad[:,:4],grad[:,-4:]],axis=1)[:,None]-7)
   shift=(use@np.arange(-14,15))/use.sum(axis=1).clip(1)
   p.append(point(x0+np.median(shift),band.mean()))
  a,b=np.polyfit(np.array(p)[:,1]+145.5625,np.array(p)[:,0],1)
  assert abs(a)<.061
  lines.append([b,a])
 # The fourth divider is partly concealed beyond x=-575; leave it
 # unresolved. Do not extrapolate the lattice into the plain section.
 M=np.linalg.inv(coeff[1:])
 data={'origin':coeff[0].round(7).tolist(),'inverse':M.round(8).tolist(),
      'lines':np.round(lines,6).tolist()}
 print(data)
 assert cv2.imwrite(str(out/'walk.webp'),plate(coeff,gn),[cv2.IMWRITE_WEBP_QUALITY,98])
 (out/'walk.json').write_text(json.dumps(data,indent=1)+'\n')

if __name__=='__main__':
 from road import aerial,DATA
 register(aerial(),DATA)
