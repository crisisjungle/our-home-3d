"""Transfer the stereo face to an orthographic material and geometry chart.
Filter against the broad support envelope and avoid baking in the water.
The mesh and rock material remain usable from any side of the fall.
"""
import cv2,base64,zlib,json
import numpy as np
from geo import ROOT
from pathlib import Path
from brink import DEST,take,project,load

WEB=ROOT/'web/iceland'
outline=json.loads(Path(__file__).with_name('brink-profile.json').read_text())
def blur(m,r):return cv2.GaussianBlur(m,(0,0),r)
def ramp(a,b,x):
 t=np.clip((x-a)/(b-a),0.,1.)
 return t*t*(3.-2.*t)
def pack():
 cv2.setNumThreads(4)
 data=np.load(DEST/'dense.npz')
 n,h,weight,x=[data[k] for k in ('n','h','weight','depth')]
 anchor=np.zeros_like(x)
 prior=np.zeros_like(x)
 for points in outline['walls']:
    v,e,z,w=np.asarray(points).T[:4]
    area=ramp(v[0],v[0]+.11,n)*ramp(v[-1],v[-1]-.11,n)
    top=np.interp(n,v,z)
    prior+=area*ramp(.48,.01,h-top)
    anchor+=np.interp(n,v,e)*(area>0)
 delta=x-anchor
 weight*=prior*ramp(1.39,.57,np.abs(delta))
 # Repeat a robust, normalized convolution, shrinking across fractures.
 bias=delta.copy()
 trust=weight
 for scale in [6.,3.15,1.1]:
    strength=blur(trust,scale)
    center=blur(bias*trust,scale)/np.maximum(strength,.012)
    err=np.abs(bias-center)
    trust=weight*ramp(.73,.13,err)
 med=blur(delta*trust,1.49)/np.maximum(blur(trust,1.49),.012)
 coarse=blur(delta*trust,4.7)/np.maximum(blur(trust,4.7),.012)
 credit=ramp(.022,.354,blur(trust,3.))
 off=(.78*med+.22*coarse)*credit
 full=json.loads((DEST/'dense.json').read_text())['native']
 # Two photos on a 40 by 6 metre vertical receiver in the same ENU frame.
 a,b=np.meshgrid(np.arange(512)*.078125-21.,21.-np.arange(79)*.078125)
 def sample(u,v,m):return take(m,np.stack(((u+21.)/.026,(21.-v)/.026),-1))
 d=sample(a,b,blur(off,1.1))
 good=sample(a,b,credit)
 z=np.rint(np.clip(d*100,-127,127)).astype('i1')
 q=np.rint(np.clip(good*255.,0,255)).astype('u1')
 artifact=lambda field:base64.b64encode(zlib.compress(field.tobytes(),9)).decode()
 obj=dict(width=z.shape[1],height=z.shape[0],step=.078125,north0=-21,top=21,scale=.01,
          offsets=artifact(z),confidence=artifact(q))
 nk,hk=np.meshgrid((np.arange(2360)+.5)/59.-21.,21.-(np.arange(354)+.5)/59.)
 east=sample(nk,hk,anchor)+cv2.remap(z.astype('f')*.01,((nk+21.)/.078125).astype('f'),
        ((21.-hk)/.078125).astype('f'),cv2.INTER_CUBIC)
 G=np.stack((east,nk,hk),axis=2).astype('f')
 rgb=np.zeros_like(G)
 count=np.zeros(nk.shape,dtype='f')
 for i in range(2):
    raw,gray,mask,P=load(i,full)
    uv=project(P,G)
    photo=take(raw,uv).astype('f')/255.
    ok=take(cv2.erode(mask,np.ones((7,7),'u1')),uv)>222
    # The second shot has some spray at the right. Keep that contrast
    # in the first view. In the middle, prefer the longer focal length.
    m=ok*(.66 if i==0 else 1.)
    if i==1:
        m*=1.-.76*ramp(7.,9.,nk)
    else:m*=.84+.68*ramp(5.,11.,nk)
    m*=ramp(.716,.51,photo[:,:,0])*ramp(.718,.59,photo.mean(2))
    count+=m
    rgb+=photo*m[:,:,None]
 rgb/=np.maximum(count,.01)[:,:,None]
 strength=sample(nk,hk,blur(trust,1.6))
 alpha=ramp(.037,.37,strength)*ramp(.0,.54,count)
 # Rectify the slow fall-off below the grass. Preserve the orientation
 # and colour differences of the vertical joints, especially the wet moss.
 low=blur(alpha,16.)
 col=blur(alpha[:,:,None]*rgb,16.)/np.maximum(.018,low[:,:,None])
 dc=col.mean(2)
 rgb*=np.clip((.38/np.maximum(.034,dc))**.72,.71,2.09)[:,:,None]
 rgb+=.25*(rgb-blur(rgb,1.26))
 alpha*=ramp(-.12,.16,sample(nk,hk,prior)-.11)
 # Bleed the nearest valid values across the edge of each colour island
 # so that the material is safe to minify without a coloured halo.
 valid=alpha>.071
 bleed=blur(rgb*valid[:,:,None],3.)/np.maximum(.001,blur(valid.astype('f'),3.)[:,:,None])
 rgb=np.where(valid[:,:,None],rgb,bleed)
 tex=np.uint8(np.rint(np.clip(np.dstack([rgb,alpha]),0.,1.)*255.))
 dst=WEB/'brink.webp';temp=dst.with_suffix('.part.webp')
 # The shelf uses a separate, padded set of dry patches. Share the
 # existing sampler with the cliff, keeping the same texel resolution.
 from chute_profile import shelf_texture
 from cap_rim import insert
 from moss_rim import paint, cushions
 from forebay import tile
 from damp_panel import paint_damp
 atlas=tile(cushions(np.vstack([tex,paint_damp(paint(insert(shelf_texture())))])))
 assert cv2.imwrite(str(temp),atlas,[cv2.IMWRITE_WEBP_QUALITY,95])
 temp.replace(dst)
 (WEB/'brink-plate.json').write_text(json.dumps(obj,separators=(',',':'))+'\n')
 stats=dict(pixels=int((alpha>.5).sum()),confidenceCells=int((q>85).sum()),
        afterSupport=int((trust>.0).sum()),medianNCC=float(np.median(data['score'][trust>.0])),
        size=dst.stat().st_size)
 print(stats)
 (DEST/'material.json').write_text(json.dumps(stats,indent=1)+'\n')
if __name__=='__main__':pack()
