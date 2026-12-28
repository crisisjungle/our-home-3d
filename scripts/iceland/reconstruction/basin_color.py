"""Transfer mineral and moss reflectance to the measured downstream piers.

The fixed surface gets a material estimate, leaving blue water, specular
glints, motion and all unsupported parts to the WebGL renderer. The RGBA
chart is in north/elevation coordinates and is independent of the pilot.
"""
import subprocess
import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from basin_samples import DIR, cameras, pixels, dims, radial, P
from basin_surface import DEST, N,Z,PITCH,TOP,NORTH,COLS,ROWS,at,crest
from depth import depth,visibility
from orthomosaic import resample,blur

def smooth(a,b,x):
    x=np.clip((x-a)/(b-a),0.,1.)
    return x*x*(3-2*x)
def normals(grid):
    v,u=np.gradient(grid,axis=(0,1))
    n=np.cross(v,u)
    return n/np.maximum(1e-8,np.linalg.norm(n,axis=-1,keepdims=True))

def raster(sub=4):
    field=np.load(DIR/'chart.npz')
    geo=np.dstack((field['e'],N,Z)).astype('f')
    width,height=(COLS-1)*sub,(ROWS-1)*sub
    z,n=np.mgrid[:height,:width].astype('f')
    n=NORTH+(n+.5)*PITCH/sub
    z=TOP-(z+.5)*PITCH/sub
    grid=np.dstack([at(field['e'].astype('f'),n,z),n,z])
    return geo,grid,at(field['weight'].astype('f'),n,z)
def coating(k,c):
    # Balance the exposure of shaded basalt before blending dates.
    gain,offset={
      83:([1.08,1.09,1.136],.039),84:([1.11,1.08,1.12],.041),
      106:([1.17,1.2,1.24],.033),23:([.94,.89,.99],.039),
      114:([1.4,1.42,1.4],.041),68:([1.06,1.05,1.09],.037)
    }[k]
    x=np.array(gain,'f')*(c.astype('f')/255)+offset
    return np.clip(x,.04,.76)
def paint(*, raw_chart=False):
    """Expose the full pre-WebP chart to the return22.py atlas builder."""
    cv2.setNumThreads(4)
    geo,g,weight=raster(5)
    top=crest(g[:,:,1])
    mask=smooth(.12,.38,gaussian_filter(weight,6)+.33*weight)*smooth(-.06,.07,top-g[:,:,2])
    nx=normals(g)
    # Do not let a point on the concealed side of an overhang project
    # through a closer piece of dry rock. The depth pass excludes air.
    geo[:,:,2]=np.minimum(geo[:,:,2],crest(geo[:,:,1]))
    out=np.zeros_like(g);mass=np.zeros(g.shape[:2],'f');best=mass.copy()
    for k,gain in [(83,.74),(84,1.35),(106,1.27),(23,.27),(114,.58)]:
        p=cameras()[k];w,h=dims(k)
        A=P(k,p).astype('f')
        z=depth(geo,A,w,h)
        occ,u,v=visibility(g,nx,A,z,epsilon=.105,edge=20)
        u,v=radial(k,p,np.dstack([u,v])).astype('f').transpose(2,0,1)
        rgb=cv2.remap(pixels(k),u-.5,v-.5,cv2.INTER_LINEAR)[:,:,::-1]
        r,gr,b=rgb.astype('f').transpose(2,0,1)
        luminance=.27*r+.55*gr+.18*b
        dry=smooth(-6,7,np.minimum(gr-b+2,r-b+3))
        grey=smooth(121.,54.,luminance)*smooth(-13.,-.2,r-b)
        dry=np.maximum(dry,.87*grey)
        dry*=smooth(198.,142.,luminance)*smooth(6.,24.,luminance)
        # Exclude optically long white streaks from the 1/3 and 1.3 s
        # exposures. The dark central finger is clearest in 23 and 106.
        if k in (83,84,106):
            dry*=smooth(162.,107.,b)
        if k==114:
            dry*=smooth(167,176,126.+(v-h*.5)*448./w)
        dry*=smooth(.02,.37,occ)
        dry=gaussian_filter(dry,1.02)
        v=mask*dry*dry
        s=gain*v
        out+=coating(k,rgb)*s[:,:,None]
        mass+=s
        best=np.maximum(best,v)
        print('piers',k,int((v>.5).sum()),flush=True)
    out/=np.maximum(1.e-8,mass[:,:,None])
    valid=smooth(.044,.47,mass+.5*best)
    # No persistent water on the chart. Wet contact areas between two
    # piers dry out at low discharge. Transparent films must leave the
    # fixed grooves visible when the live sheet separates from the face.
    n,z=g[:,:,1],g[:,:,2]
    slots=smooth(6.38,6.69,n)*smooth(7.89,7.46,n)*smooth(5.59,6.26,z)
    slots+=smooth(2.52,2.94,n)*smooth(3.69,3.39,n)*smooth(8.13,7.91,z)
    slots+=smooth(4.34,4.87,n)*smooth(6.11,5.68,n)
    grey=smooth(.013,-.071,np.minimum(out[:,:,1]-out[:,:,2],out[:,:,0]-out[:,:,2]))
    cut=np.maximum(grey,smooth(.06,.34,out[:,:,2]))*np.minimum(1.,slots)
    valid*=smooth(.36,.03,cut)
    # Short detail enhancement within observed areas only. The input
    # pixels already contain illumination, so preserve their local DC.
    small=blur(valid,2.9)
    baseline=blur(out*valid[:,:,None],2.9)/np.maximum(small[:,:,None],.03)
    out+=.56*np.clip(out-baseline,-.112,.112)*smooth(.16,.55,small)[:,:,None]
    rgba=np.vstack([chart(out,valid),deck(*valid.shape)])
    if raw_chart:return rgba
    save(rgba)

def chart(rgb,support):
    d,ids=distance_transform_edt(support<.17,return_indices=True)
    rgb[tuple(np.where(d>0))]=rgb[tuple(ids[:,d>0])]
    # A short gutter for sampling internal edges at lower mip levels.
    support=np.maximum(support,.67*smooth(19,1,d))
    return np.round(np.clip(np.dstack([rgb,support]),0,1)*255).astype('u1')

def deck(height,width):
    # The downstream views do not see the back of the crowns. Supply
    # overhead albedo from the orthorectified 17 Aug 2021 drone survey.
    # This additional projection is masked at the moving water boundary.
    pitch=20./width
    a=resample((height,width),['lower'],44.,12.,pitch)
    r,g,b,alpha=a.astype('f').transpose(2,0,1)
    value=.25*r+.55*g+.20*b
    brown=smooth(3,17,np.minimum(r-b,g-b+6))
    green=smooth(.061,.31,(g-b)/(g+1.))
    dry=brown*smooth(208.,168.,value)*smooth(28.,58.,value)
    dry*=smooth(.25,.89,green+brown)
    dry*=smooth(246,255,alpha)
    dry=smooth(.24,.81,blur(dry,2.31))
    local=blur(value,13.)
    base=.76*local+.94*(value-local)+.35*(value-blur(value,2.1))
    rgb=np.dstack([base+.61*(r-value)-14.*green,base+.86*(g-value),
                   base+.74*(b-value)+7.*(1.-green)])
    return chart(np.clip(rgb,16.,211.)/255.,dry)

def save(rgba):
    ok,buffer=cv2.imencode('.png',rgba[:,:,[2,1,0,3]],[cv2.IMWRITE_PNG_COMPRESSION,1])
    if not ok:raise ValueError('encoding reflectance atlas')
    tmp=DIR/'piers.png'
    tmp.write_bytes(buffer.tobytes())
    try:
        subprocess.run(['cwebp','-quiet','-q','94','-m','6','-alpha_q','93',str(tmp),
          '-o',str(DEST/'piers.webp')],check=True)
    finally:
        tmp.unlink(missing_ok=True)
if __name__=='__main__':paint()
