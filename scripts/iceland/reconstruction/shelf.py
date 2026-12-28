"""Build the downstream cliff as an independent two-view patch.

h and s are height and along-wall station in metres. Offset is measured
towards the southeast. Stereo coverage ends on the right, so that part
continues the observed shelf by hand, with colour from the first lens.
"""
import numpy as np,cv2,json,base64,zlib,sys
from scipy.ndimage import gaussian_filter,distance_transform_edt,median_filter
from cataract import DIR,read,T,B,U,X0
from geo import ROOT,Ground
from depth import depth,visibility
from fit import cloud,fit

def smooth(x):
    x=np.clip(x,0.,1.)
    return x*x*(3.-2.*x)

def geometry():
    v=np.load(DIR/'sweep.npz')
    s,h,r,w,base=[v[k] for k in ['s','h','depth','weight','base']]
    # Survey-section prior across short gaps, and a return under the low
    # overhanging ledge in the singly observed outer third.
    u=np.array([-5.8,-5,-4.28,-3.55,-2.27,-1.82,-.96,.13,1.39,1.95,2.96,3.51,4.27,4.4,5.64,6,6.8,7.4])
    guess=np.array([-1.44,-.36,.27,.79,.64,.56,.12,-.12,-.14,.75,.88,1.05,1.,.55,.79,.67,.088,-.84])
    prior=np.interp(s,u,guess)
    prior-=.62*smooth((5.92-h)/.34)*smooth((s-1.5)/1.02)
    prior+=.14*smooth((4.25-h)/.53)*smooth((s+.72)/.85)
    prior-=.5*smooth((s-3.62)/1.08)*smooth((5.56-h)/.47)
    w*=smooth((1.29-abs(r-prior))/.64)*smooth((w-.119)/.39)
    def blur(a,t):return cv2.GaussianBlur(a,(0,0),t)
    def regularize(val,weights,k,fallback,d):
        amount=blur(weights,k)
        nearest=blur(val*weights,k)/np.maximum(1e-6,amount)
        return fallback+(nearest-fallback)*smooth(amount/d)
    weights=w.copy()
    for _ in range(2):
        ref=regularize(r,weights,5.1,prior,.108)
        weights*=smooth((.384-abs(r-ref))/.26)
    valid=weights>.25
    w0=regularize(r,weights,18,prior,.19)
    w1=regularize(r,weights,6.4,w0,.19)
    w2=regularize(r,weights,1.85,w1,.26)
    w3=regularize(r,weights,.82,w2,.36)
    w3=np.clip(w3,w1-.37,w1+.37)
    # Smooth only the uncertainty, keep high-gradient contacts on good rock.
    det=smooth((blur(weights,1.9)-.072)/.38)
    w3=det*w3+(1.-det)*(.53*w1+.47*w2)
    rng=np.random.default_rng(3462)
    noise=rng.standard_normal(h.shape)
    w3+=np.clip(.99*blur(noise,6.)+.076*blur(noise,1.15),-.092,.092)*(1.-det*.92)
    G=base+w3[:,:,None]*B
    upper=np.interp(s[0],[-5.8,-4.28,-3.24,-2.35,-1.74,-1.46,-.61,.38,1.5,1.65,2.98,3.4,4.75,5.8,6.6,7.4],
                       [8.71,8.83,8.65,9.06,9.12,8.58,8.13,8.26,8.17,8.4,8.28,8.48,8.11,7.95,7.69,6.49])
    upper+=.063*np.sin(s[0]*5.46)+.027*np.sin(s[0]*28.6)+.037*np.sin(s[0]*14.13)
    region=(h<upper[None])&(h>1.92)
    G=G.astype('f')
    der=np.gradient(gaussian_filter(w3,1.7))
    normal=B+U*der[0][:,:,None]*50.-T*der[1][:,:,None]*50.
    normal/=np.maximum(1e-5,np.linalg.norm(normal,axis=2)[:,:,None])
    print('points',valid.sum(),'two views retained',int((region&valid).sum()))
    return G,normal.astype('f'),valid,region,upper

def view(G,normal,region,d,index):
    rgb,_,valid=read(index)
    x,y,w,h=[(583,258,359,204),(676,315,284,244)][index]
    M=np.array([[4.,0.,-4*x],[0.,4.,-4*y],[0.,0.,1.]])@d['M' if index==0 else 'N']
    M=M.astype('f')
    ref=np.empty((h*4,w*4,4),'f')
    sl=np.s_[y*4:(y+h)*4,x*4:(x+w)*4]
    ref[:,:,:3]=rgb[sl]/255.
    Z=depth(G,M,4*w,4*h)
    weight,u,v=visibility(G,normal,M,Z,epsilon=.174,edge=11)
    uv=np.stack([u,v],-1)
    mask=cv2.erode(valid[sl],np.ones((13,13),np.uint8))
    ref[:,:,3]=(mask>230)&(Z<150)
    weight*=cv2.remap(mask,uv,None,cv2.INTER_LINEAR)/255.
    field=cv2.remap(ref[:,:,:3],uv,None,cv2.INTER_LINEAR)
    wt=weight*region
    # The score excludes water, grass and silhouettes. No values from
    # moving water enter the wall pigment or its opacity mask.
    face=cv2.erode(ref[:,:,3],np.ones((19,19),np.uint8))
    ref[:,:,3]=face
    return dict(key=83+index,M=M,ref=ref,weight=wt,rgb=field)

def fill(col,w):
    keep=w>.072
    iy,ix=distance_transform_edt(~keep,return_distances=False,return_indices=True)
    return np.where(keep[:,:,None],col,col[iy,ix])

def init(train):
    G,normal,observed,region,top=geometry()
    d=np.load(DIR/'wall.npz')
    a,b=[view(G,normal,region,d,i) for i in (0,1)]
    wt=a['weight']+b['weight']
    color=(a['rgb']*a['weight'][:,:,None]+b['rgb']*b['weight'][:,:,None])/np.maximum(.001,wt[:,:,None])
    if train:
        # Learn from photo 83. The second image contributes to stereo and
        # to the game material, but its RGB never supplies the fitting loss.
        pigment=fill(a['rgb'],a['weight'])
        use=region&((a['weight']>.02)|(gaussian_filter(a['weight'],2.)>.11))
        setup=cloud(G,normal,use,pigment[use],.02,[a,b])
        p,rot,scale,pitch,views,grid,use=setup
        scale[...,:2]=.0152
        scale[:,2]=.0038
        fit('cliff',train,setup)
    np.savez(DIR/'surface.npz',G=G,measured=observed,normal=normal,region=region,top=top,
      rgb=fill(color,wt),wt=wt,rgb0=a['rgb'],rgb1=b['rgb'],w0=a['weight'],w1=b['weight'])
if __name__=='__main__':
    cv2.setNumThreads(5)
    init(int(sys.argv[1]) if len(sys.argv)>1 else 0)
