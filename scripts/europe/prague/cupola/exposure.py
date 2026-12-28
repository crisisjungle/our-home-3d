"""Light and sky of Malá Strana, from the same sources as hands.py.

The displacement study uses the roof of each burner, not its finial.
Fit only the pair west of the belfry door, then report the eastern pair.
Coordinates in the 1920-pixel V72 original are divided by two. Lettering
on the no-entry sign and rightmost shadow are partially obscured.
Run in the same directory as shadow_fit.py. No network reads.
"""
from hands import np,json,root,cam,cv2,photo,dirs,shots

# Fins of the gaslights numbered 180329 and 180328 in lamp records.
# Camera corners from crown72. Project 4 glazed housings to the
# south wall of 556/29, then compare their projected displacements to
# the plate. Burners are 3.731 m high, glass canopy 0.715 m higher.
from scipy.optimize import least_squares
records=json.loads((root/'web/europe/lamps/gas.json').read_text())
def burners(bases):
 h=[]
 for item in (180329,180328):
  _,x,z,_,a=next(row for row in records if row[0]==item)
  for s in (-.627,.627):
   h.append([x+np.cos(a)*s,bases[item]+3.731+.715,z+np.sin(a)*s])
 return np.array(h)
# Real V72, coordinates in the 1920-px frame. Use southernmost edge
# of each cap where it straddles the two nearest bedding joints.
observed=np.array([[480,2142,492,2350],[535,2136,544,2354],[976,2106,960,2387],[1063,2098,1045,2388]])*.5
def offsets(s,bases):
 h=burners(bases)
 N=np.array([-np.tan(np.deg2rad(1.85808332)),0,1])
 sep=(h-[-563.059411,12,-142.785409])@N
 return cam(72,h-sep[:,None]*s/(N@s))-cam(72,h)
def gap(s,b):return offsets(s,b)-(observed[:,2:]-observed[:,:2])
def calibrate(b):
 sunA=np.array([.714,.579,.394])
 sunB=np.array([.467,.701,.539])
 s=least_squares(lambda t:gap(np.r_[t,1],b)[:2].flatten(),[.9,1.3]).x
 s=np.r_[s,1];s/=np.linalg.norm(s)
 for v in [sunA,sunB,s]:
  err=np.linalg.norm(gap(v,b),axis=1)
  print('vector',v.round(6),'shift',offsets(v,b).round(2).flatten(),'error',err.round(2))

# Manually selected unobstructed arcs in the calibrated photos.
samples={
 72:[(41,27),(220,38),(778,35),(888,94),(176,235),(304,400),(263,552),(88,126),(683,270),(770,410),(910,553),(809,628)],
 185:[(61,54),(342,30),(615,72),(924,32),(176,210),(70,420),(144,637),(28,901),(29,1117),(943,257),(735,403),(656,577)],
 25:[(40,50),(354,51),(674,27),(918,30),(153,199),(624,215),(781,224),(27,367),(525,351),(89,503),(108,820),(109,958)],
 149:[(29,42),(261,47),(433,50),(715,32),(749,143),(426,208),(508,157),(251,114),(501,324),(632,253),(122,70)],
 10:[(64,37),(286,66),(544,23),(707,64),(892,55),(351,173),(851,241),(89,193),(107,320),(68,412),(242,364),(330,420)],
 157:[(34,36),(200,51),(368,51),(645,50),(904,42),(31,124),(237,113),(79,180),(862,131),(483,73),(673,356),(698,497),(644,609),(657,737)]}
def readRGB(k):
 im=cv2.resize(photo(k),shots[k]['frame'],interpolation=cv2.INTER_AREA)[:,:,::-1].astype(float)
 p=np.array(samples[k])
 colors=np.array([np.median(im[y-9:y+10,x-9:x+10],axis=(0,1)) for x,y in p])
 rim=((p*2/np.array(shots[k]['frame'])-1)**2).sum(1)
 srgb=colors/255.
 v=np.where(srgb<.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)/(1.02-.059*rim[:,None])
 orig=np.where(v<.69,v,.69-.42*np.log(np.clip(1.-(v-.69)/.31,.025,1)))
 C=(orig+.109*(orig@np.array([.2126,.7152,.0722]))[:,None])/1.109
 C=C/1.035+.002
 return dirs(k,*p.T),colors.astype(int),C

if __name__=='__main__':
 # Ground levels from prague.walk over the two surveyed gas pole bases.
 calibrate({180328:12.085655,180329:12.452128})
 print('linear sky RGB vs 1, (1-elevation sine)^2 and east direction')
 for k in (72,185,149):
  v,raw,linear=readRGB(k)
  A=np.stack([np.ones(len(v)),(1-v[:,1])**2,v[:,0]],1)
  w=np.linalg.lstsq(A,linear,rcond=None)[0]
  print('V%d'%k,w.round(4).tolist(),'spread',np.std(A@w-linear,0).round(4))
 # V185 is clipped in red. The runtime applies the remaining channels
 # with a floor in directions outside the original field of view.
