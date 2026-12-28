"""Place the rendered piers on exactly the same calibrated rays as the photos."""
import cv2 as cv
import numpy as np
from survey import DIR,basis,cams,load,make,at

def chart(j,i,lo,hi,w,r):
 eye=cams[i]
 p,s,n=basis(i,j)
 X,Y=np.meshgrid((np.arange(round(w*r))+.5)/r-w/2,hi-(np.arange(round((hi-lo)*r))+.5)/r)
 xyz=make(p+X[...,None]*s,Y)
 original=load(i)
 rendered=cv.imread(str(DIR/f'model{i}.jpg'))
 assert rendered is not None
 def textured(cam,img):
  xy=at(cam,xyz,img.shape[1])
  return cv.remap(img,np.float32(xy),None,cv.INTER_CUBIC)
 ref=textured(eye,original)
 neutral=eye.copy()
 neutral[-1]=0
 model=textured(neutral,rendered)
 gamma=.59 if i in [46,47,48,49] and lo<18 else .91
 ref=np.uint8(np.clip((ref.astype('f')+.8)**gamma*255**(1-gamma),0,255))
 return ref,model

def strip(js,low,high,r=68,w=5.36):
 photos=[]
 for j,i in js:
  left,right=chart(j,i,low,high,w,r)
  photos.extend([left,right])
 return np.hstack(photos)
if __name__=='__main__':
 for a,b,i,label in [(5.71,10.,87,'base'),(11.3,16.4,78,'mid'),(26.3,35.6,68,'tip'),(3.81,35.2,36,'all')]:
  q=[]
  for v in [[(8,49),(8,47)],[(13,49),(17,45)]]:
   q.append(strip(v,a,b,i))
  cv.imwrite(str(DIR/f'compare-{label}.jpg'),np.vstack(q) if label!='all' else np.hstack(q),[1,93])
