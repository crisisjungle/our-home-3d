"""Candoglia marble. Field samples to either side of V35 by D. Kamaras.

Read the sloping joints as photographed, then straighten individual strips.
V35 gets the in-situ wall faces below the cornice. For unobserved walls the
course heights and stone samples are reused. Do not mirror the veins.
"""
from photoplates import photo,out,warp,finish
import numpy as np
import cv2 as cv
from PIL import Image
import random
random.seed(35)
p=photo('im52L').astype(np.float32)
rows=[]
for x,w,edges in [
 (618,209,[(33,47,42),(30,69,69),(30,85,83),(29,105,100),(29,137,128),(28,163,156),(29,177,168),(26,209,201),(25,236,227),(23,255,244),(22,271,263),(20,296,282),(19,312,303),(19,338,326),(17,363,350),(17,388,382),(16,409,405),(16,429,418),(14,454,446),(14,482,471),(13,504,499),(12,531,523),(10,563,551),(9,592,588),(9,630,625),(8,666,655)]),
 (1242,205,[(4,27,24),(4,47,47),(6,76,70),(4,111,106),(7,148,143),(8,181,175),(10,211,204),(11,234,228),(11,268,259),(13,296,292),(14,318,316),(15,356,351),(16,402,396),(17,429,422),(17,466,459),(17,498,490),(19,520,516),(21,550,546),(23,583,575),(24,606,596),(26,636,629),(28,659,654)])
]:
    for (l,t,b),(ll,u,c) in zip(edges,edges[1:]):
        dy=(u+c-t-b)/2
        strip=warp('im52L',[(x+l+5,t+1),(x+w-27,b+1),(x+w-27,c-1),(x+ll+5,u-1)],148,round(dy),1920).astype(np.float32)
        # Remove the photographic vertical light fall-off only. Important to
        # keep the warm pink, yellow and grey variations in the marble.
        mean=strip.mean(axis=(0,1))
        strip=(strip-mean)*np.clip(152/mean,1.04,1.62)+np.array([182,175,165])+.51*(mean-mean.mean()-[6,3,-8])
        rows.append(strip)
# Scale measured on the 9.6 m grid. Preserve the physical change of
# course heights above the dado. Stagger the meeting lines at lap joints.
width=2048
heights=[43,40,54,42,38,37,40,33,34,51,48,39,32,32,39,42,31,39,31,36,38,35,32,36,34,30,43,36,42,35,30,23,28,33,31,26,36,28,28,29,34,36,29,27,34,26,36,34,27,33,28,31,23,29,31,32,39,34]
height=sum(heights)
strips=[]
wheel=rows.copy();random.shuffle(wheel)
for j,h in enumerate(heights):
    line=-6
    blocks=[]
    while line<width+50:
        w=random.randrange(67,167)
        if not wheel:
            wheel=rows.copy()
            random.shuffle(wheel)
        sample=wheel.pop()
        x0=random.randint(0,max(0,139-w))
        block=cv.resize(sample[:,x0:x0+w],(w,h),interpolation=cv.INTER_CUBIC)
        tint=np.mean(block,(0,1))-182
        block=block+random.uniform(-8,8)
        block[:,0]*=.79
        block[:,1]*=1.05
        block[:,-1]*=.946
        block[-1,:]*=.768
        block[-2,:]*=.905
        block[0,:]*=1.054
        block[0,:]*=1+.014*random.random()
        blocks.append(block)
        line+=w
    course=np.concatenate(blocks,axis=1)[:,:width]
    course[:,0]*=.826
    strips.insert(0,np.roll(course,random.randint(0,width-1),axis=1))
ashlar=np.vstack(strips)
Image.fromarray(np.uint8(np.clip(ashlar,0,255))).resize((2048,2048),Image.Resampling.LANCZOS).save(out/'ashlar.webp',quality=88,method=6)
# Stone strips below the V35 string course including two recessed
# panels. Avoid the visitor, the central niche and the projecting piers.
panels=[]
for n,quad in [('west',[(222,251),(299,251),(298,449),(228,449)]),('east',[(445,249),(528,248),(537,448),(451,448)])]:
    im=warp('im52L',quad,237,569,694).astype(np.float32)
    panels.append((n,im,[.947,.949,.954]))
finish(panels,'bay35',512)
