"""Transfer the fitted cliff to a continuous, relightable game surface.
Only local detail from the orthographic splat render enters the atlas.
Top, sides and the unobserved back of the shelf remain modelled returns.
"""
import base64,zlib,json
import numpy as np,cv2
from scipy.ndimage import gaussian_filter,map_coordinates
from shelf import smooth
from cataract import DIR,U,T,B,X0
from geo import ROOT
from splat import render

def bake(*, raw_chart=False):
    """Return the uncompressed chart for return22.py or emit the legacy pair."""
    web=ROOT/'web/iceland'
    data=np.load(DIR/'surface.npz')
    G,rgb,wt,region,top=[data[k] for k in ('G','rgb','wt','region','top')]
    # Project oriented ellipses into the vertical (station,height) chart.
    pts=np.load('models/cliff-pair/layer.npz')['splats']
    rows=np.array([np.r_[T*100,(5.8-X0@T)*100+.5],np.r_[-U*100,980.5],[0.,0.,0.,1.]])
    image=render(pts,rows,1320,800,lowpass=.16)
    def wide(v):return cv2.resize(v,(1320,800),interpolation=cv2.INTER_CUBIC)
    # Illumination differences between the cameras are not baked into
    # the final mesh twice. Use DC colour from the visible rock samples.
    raw=wide(rgb)
    vis=wide(np.clip(gaussian_filter(wt,1.65),0.,1.))
    value=image[:,:,:3]/np.maximum(.13,image[:,:,3:])
    ref=raw+(value-raw)*smooth((image[:,:,3:]-.45)/.38)
    dc=cv2.GaussianBlur(ref,(0,0),4.1)
    measured=wide(gaussian_filter(data['measured'].astype('f'),3.3))[:,:,None]
    # A second year, with a more diffuse sky, confirms the improvement
    # in high frequencies only. Keep the measured DC and the black level.
    raw+=np.clip(ref-dc,-.183,.183)*(.16+.369*measured)
    # Remove the wide neutral exposure slope, preserve the dark fissures,
    # warm strata and mottled moss. Protect shadows from colour clipping.
    avg=cv2.GaussianBlur(raw,(0,0),28.)
    lum=np.mean(avg,axis=2,keepdims=True)
    raw=np.clip(raw*(.337/np.maximum(.102,lum))**.41,.043,.677)
    tex=np.dstack([raw, smooth((vis-.033)/.52)])
    tex[:,:,3]=cv2.GaussianBlur(tex[:,:,3],(0,0),3.3)
    out=np.uint8(np.clip(tex[:,:,[2,1,0,3]]*255+.5,0,255))
    # The side and cap are generated against the final river and bank
    # elevation at load time, to avoid duplicating the terrain heights.
    u=np.arange(0,660,2);v=np.linspace(0.,1.,171)
    crest=top[u]
    H=crest[None]*(1.-v[:,None])+1.72*v[:,None]
    field=(G-X0)@B
    radius=map_coordinates(gaussian_filter(field,.91),[(9.8-H)/.02,np.broadcast_to(u,H.shape)],order=1,mode='nearest')
    def pack(a):
        return base64.b64encode(zlib.compress(a.tobytes(),9)).decode()
    config=dict(rows=len(v),columns=len(u),start=-5.8,height=1.72,along=T.tolist(),
        thickness=.014,center=X0.tolist(),pitch=.04,top=pack(np.rint(crest*1000.).astype('<i2')),
        depth=pack(np.rint(radius/.014).clip(-127,127).astype('i1')))
    if raw_chart:return config,out[:,:,[2,1,0,3]]
    assert cv2.imwrite(str(web/'sill.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,95])
    (web/'sill.json').write_text(json.dumps(config,separators=(',',':'))+'\n')
    print('Cliff chart',out.shape,'observed',int((out[:,:,3]>127).sum()),'bytes',
          (web/'sill.webp').stat().st_size,(web/'sill.json').stat().st_size,'relief',np.percentile(radius,[0,50,100]))
if __name__=='__main__':bake()
