"""Derived shape of the south portal after cleaning.
Coordinates s,t are on a plane 235 mm in front of the ashlar. The
mapping to the real relief follows rays of photograph 7, so occlusions
remain local and cannot duplicate a face onto the return below it.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
import cv2 as cv
from vestryRestored import calibrated,matrix,photo,width,base
from vestrySweep import plane
from plates import here
C=calibrated()
P=C[7]
D0=.235
l,b,r,t=-1.302,2.014,1.302,7.886
top=5.986
def fade(a,b,t):
    f=np.clip((t-a)/(b-a),0.,1.)
    return f*f*(3-2*f)
def bell(t,w):return np.exp(-np.clip((t/w)**2,0,75))
def curve(y,knots):
    a,b=zip(*knots)
    return np.interp(y,a,b)
def prior(s,y):
    a=abs(s)
    d0=.16+.158*fade(.518,.71,a)+.022*bell(y-2.414,.04)
    row=bell(y-2.199,.102)
    # Seven heads below the two courses of vine leaves.
    for u in [0,.37,.694,.944]:
        d0+=.051*bell(a-u,.059)*row+.017*bell(np.hypot(a-u,y-2.19)-.117,.013)
    d0+=.022*bell(y-2.382,.018)+.036*bell(y-2.518,.037)+.031*bell(y-2.611,.018)
    d0+=fade(2.55,2.696,y)*(.038+.013*bell(a-.51,.101))
    # Two end clusters turn forward on projecting corbels.
    maid=curve(a,[(0,.215),(.471,.215),(.542,.39),(.718,.474),(.948,.55),(1.07,.504),(1.203,.327),(1.25,.291)])
    d0+=fade(2.627,2.73,y)*(maid-.209-.139*fade(.54,.72,a))
    for j,x in enumerate([-.428,-.27,-.102,.093,.259,.45]):
        d0+=bell(s-x,.064)*(.084*bell(y-2.872,.057)+.062*bell(y-2.793,.073)+.088*bell(y-2.735,.052))
    d0+=.072*bell(y-2.984,.042)+.052*bell(y-3.041,.012)
    d0+=.123*bell(a-.963,.248)*bell(a-np.round((a-.03)/.215)*.215-.03,.058)*bell(y-2.839,.091)
    # Three central scenes. Arches drawn on the registered frontal view.
    radius=np.hypot(s,y-3.932)
    inner=5.338-1.21*a-2.19*a*a
    outer=5.844-1.103*a-1.133*a*a
    d=.121+.068*bell(y-3.422,.277)
    d+=.062*bell(a-.401,.054)*bell(y-3.444,.108)
    d+=.071*bell(s,.293)*bell(y-3.373,.056)
    d+=.05*bell(a-.171*np.round(a/.171),.068)*bell(y-3.573,.073)
    d+=.039*bell(y-3.719,.021)+.054*bell(y-3.94,.019)
    d+=.069*bell(a-.369,.113)*bell(y-3.832,.096)+.037*bell(y-3.807,.092)
    d+=.055*bell(radius-.559,.022)*fade(3.871,3.971,y)
    d+=.083*bell(s,.142)*bell(y-4.217,.257)+.078*bell(a-.281,.093)*bell(y-4.204,.168)
    d+=.061*bell(s,.093)*bell(y-4.884,.306)+.054*bell(a-.276,.131)*bell(y-4.751,.165)
    d+=.057*bell(s,.06)*bell(y-5.064,.064)
    d+=fade(3.89,4.06,y)*(.197*fade(inner-.067,inner+.093,y)+.057*bell(y-inner,.045))
    d+=.089*bell(y-outer,.064)*fade(4.02,4.22,y)
    d+=.071*bell(s,.133)*bell(y-5.555,.117)
    # Flanking niches have two nested canopies in front of the backing.
    frame=.243+.074*bell(a-.646,.077)+.075*bell(a-.755,.05)
    frame+=.133*bell(a-.963,.118)+.045*bell(a-.91,.035)
    frame+=.05*bell(y-3.863,.097)+.101*bell(y-3.64,.045)
    frame+=.066*bell(a-.751,.055)*(bell(y-3.421,.07)+bell(y-4.408,.099))
    d=np.where((a>.55)&(y>outer-.72),frame,d)
    d=np.where(y<3.064,d0,d)
    c=curve(y,[(2.014,1.11),(2.42,1.115),(2.728,1.22),(2.937,1.234),(3.047,1.146),
         (3.216,1.118),(4.308,1.113),(4.526,1.097),(4.611,.896),(4.817,.749),
         (5.163,.575),(5.477,.367),(5.77,.137),(5.912,.073)])
    mask=a<c
    # Measured edges of the acanthus leaves curling off both gable slopes.
    for k,(x,h) in enumerate([(.844,4.478),(.776,4.759),(.716,4.996),(.578,5.236),(.437,5.449),(.264,5.655),(.166,5.898)]):
        dis=np.hypot(a-x,(y-h)*.94)
        mask|=dis<.106+.018*bell(dis-.082,.035)
        d+=.053*bell(dis,.078)
    return np.clip(d,.074,.63),mask
def surface(s,y):
    z,mask=prior(s,y)
    H,W=s.shape
    # Keep correspondences from several independent camera pairs. Each
    # sample can move a surface only in its local neighbourhood. Downweight
    # mismatches on low-contrast or multiply occluded regions.
    field=np.load(base/'relief26.npz')
    sets=[]
    for k,rows in field.items():
        p=rows[:,:3]
        q=P[:2]+(p[:,:2]-P[:2])*((D0-P[2])/(p[:,2:3]-P[2]))
        w=fade(.62,.904,rows[:,3])*fade(.061,.316,rows[:,4])
        if k in ['3','4']:w*=.66
        sets.append((q,p[:,2],w))
    # Older oblique views constrain the sloping sides which are only
    # partly seen on the close telephoto photographs.
    old=np.loadtxt(here/'reliefS.csv',delimiter=',')
    q=P[:2]+(old[:,:2]-P[:2])*((D0-P[2])/(old[:,2:3]-P[2]))
    sets.append((q,old[:,2],1.45*np.exp(-old[:,3]**2/7.)))
    for sigma,tol,weight in [(3.,.129,.042),(1.45,.078,.108),(.73,.045,.174)]:
        count=np.zeros_like(s)
        val=np.zeros_like(s)
        for q,d,w in sets:
            ix=np.int32(np.round((W-1)*(q[:,0]-l)/(r-l)))
            iy=np.int32(np.round((H-1)*(q[:,1]-b)/(top-b)))
            ok=(ix>=0)&(iy>=0)&(ix<W)&(iy<H)&(d>.06)&(d<.657)&(w>0)
            ix=ix[ok];iy=iy[ok]
            off=d[ok]-z[iy,ix]
            scale=np.exp(-np.minimum(32.,(off/tol)**2))*w[ok]*mask[iy,ix]
            np.add.at(count,(iy,ix),scale)
            np.add.at(val,(iy,ix),scale*off)
        z+=np.clip(gaussian_filter(val,sigma)/(weight+gaussian_filter(count,sigma)),-.044,.044)
    return regularise(s,y,z),mask
def regularise(s,y,z):
    # Planar background and mechanically continuous frame members.
    # The archivolt curves belong to the three arches only. In particular
    # the two apices must never wrap down into the straight tympanum.
    u=np.abs(s)
    foot=curve(y,[(2.014,.209),(2.042,.198),(2.057,.167),(2.333,.167),(2.357,.197),(2.39,.18),
        (2.443,.201),(2.464,.221),(2.495,.176),(2.507,.183),(2.521,.202),(2.642,.209),(2.671,.222)])
    foot+=.142*fade(.521,.697,u)+.028*bell(u-.982,.037)
    for a in [0.,.366,.703,.944]:
        foot+=.039*bell(u-a,.053)*bell(y-2.2,.076)
    row=.222+.026*bell(y-2.75,.041)
    for x,h in [(-.435,.082),(-.273,.078),(-.104,.078),(.112,.077),(.258,.076),(.446,.084)]:
        row+=bell(s-x,.06)*(h*bell(y-2.889,.05)+.045*bell(y-2.778,.054))
    row+=.093*fade(.477,.592,u)
    z=z*.381+gaussian_filter(z,1.25)*.619
    z+=(row-z)*fade(2.985,2.929,y)*fade(.573,.417,u)*.79
    z+=(foot-z)*fade(2.716,2.621,y)
    sill=curve(y,[(2.935,.223),(2.958,.239),(2.979,.259),(3.003,.245),(3.045,.213),
        (3.059,.211),(3.081,.178),(3.137,.148)])
    sill+=.134*fade(.497,.677,u)
    z+=(sill-z)*fade(2.913,2.955,y)*fade(3.142,3.077,y)
    # Stiff courses across the two bays of miniature figures.
    z+=(.192-z)*fade(.045,.013,abs(y-3.725))*fade(.585,.521,u)
    c=.215+.03*bell(u-.372,.071)+.026*bell(u-.235,.053)
    z+=(c-z)*fade(3.732,3.812,y)*fade(3.995,3.92,y)*fade(.568,.497,u)
    z+=(.195-z)*fade(.061,.013,abs(y-3.96))*fade(.579,.545,u)
    # Left and right micro-canopies, posts and straight rails.
    shafts=.224+.116*bell(u-.724,.095)+.114*fade(.836,.96,u)
    z+=(shafts-z)*fade(.523,.74,u)*fade(4.311,3.964,y)*fade(3.012,3.125,y)*.784
    column=.281+.123*bell(u-.982,.094)
    z+=(column-z)*fade(.802,.952,u)*fade(3.02,3.187,y)
    z+=(.232-z)*bell(u-.552,.018)*fade(3.02,3.127,y)*fade(4.,3.931,y)
    # Slope limiting preserves the separation of the arch and people
    # from the door returns. A high correlation on a glossy edge is
    # not sufficient reason to stretch an individual nose or a rail.
    def guide(d,sig,lim):
        smooth=gaussian_filter(d,sig)
        return smooth+np.clip((d-smooth)*.817,-lim,lim)
    z=guide(guide(z,1.43,.012),.866,.0065)
    for _ in range(7):
        step=.012+.008*fade(2.64,2.84,y)+.006*fade(.478,.633,u)
        step=np.where((y>2.984)&(y<3.991)&(u<.521),.0078,step)
        pad=np.pad(z,1,'edge')
        dz=np.stack([pad[2:,1:-1],pad[:-2,1:-1],pad[1:-1,2:],pad[1:-1,:-2]])-z
        z+=.227*(dz-np.clip(dz,-step,step)).sum(0)
    return z

def reprojection(raw,grid,s,y):
    z=cv.remap(np.asarray(grid[::-1],dtype='f'),
        np.float32((s-l)*(grid.shape[1]-1)/(r-l)),
        np.float32((top-y)*(grid.shape[0]-1)/(top-b)),cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
    dz=np.float32((z-P[2])/(D0-P[2]))
    pos=np.float32(np.stack([P[0]+(s-P[0])*dz,P[1]+(y-P[1])*dz,z],axis=-1))
    def blend(i,w,gain):
        nonlocal raw
        yy,xx=np.where(w>.001)
        k=np.s_[yy.min():yy.max()+1,xx.min():xx.max()+1]
        uv=plane(C[i],pos[k])/np.float32([width[i],photo(i).shape[0]/photo(i).shape[1]*width[i]])
        good=fade(.006,.056,np.minimum(uv,1-uv).min(2))
        src=photo(i)
        v=cv.remap(src,uv*np.float32([src.shape[1],src.shape[0]]),None,cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
        a=v.astype('f')
        a=a*gain+7.
        raw[k]+=(a-raw[k])*(good*w[k])[...,None]
    u=abs(s)
    blend(1,fade(3.718,3.98,y)*fade(5.814,5.639,y)*fade(.423,.168,s)*fade(1.011,.897,u),.963)
    blend(4,fade(-.363,-.591,s)*fade(2.555,2.736,y)*fade(4.633,4.097,y)*fade(1.127,.979,u),1.102)
    blend(3,fade(.36,.54,s)*fade(2.574,2.746,y)*fade(3.525,3.298,y)*fade(1.239,1.092,u),1.097)
    blend(2,fade(.645,.511,u)*fade(2.463,2.699,y)*fade(3.942,3.761,y),1.024)
    blend(6,fade(.649,.523,u)*fade(2.94,2.76,y)*fade(1.996,2.075,y),1.067)
    return np.uint8(np.clip(raw,0.,255.))

def plate(w,h,grid):
    s,y=np.meshgrid(np.linspace(l,r,w,dtype='f'),np.linspace(t,b,h,dtype='f'))
    raw=photo(7)
    a=plane(P,np.stack((s,y,s*0+D0),axis=-1))
    c=cv.remap(raw,a*(raw.shape[1]/width[7]),None,cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    # Keep the separate flecks of colour, without baking the white hot
    # centre of the new floodlight into the evening scene.
    c=c.astype('f')
    tone=.867+.11*fade(4.1,2.52,y)+.112*fade(.56,1.06,abs(s))+.032*fade(5.8,7.4,y)
    shade=np.clip((201.-c.mean(2))/196,0.,1.)
    return reprojection(c*tone[...,None]+(shade*12.)[...,None],grid,s,y)
def bake(w,h,W,H):
    s,y=np.meshgrid(np.linspace(l,r,W),np.linspace(b,top,H))
    z,mask=surface(s,y)
    raw=plate(w,h,z)
    face=raw[round((t-top)/(t-b)*(h-1)):]
    high=cv.resize(cv.cvtColor(face,cv.COLOR_RGB2GRAY),(W,H),interpolation=cv.INTER_AREA)[::-1].astype('f')
    marks=np.clip((high-gaussian_filter(high,1.51))*.000051,-.004,.004)
    depth=np.where(mask,np.maximum(.061,z+marks),0.)
    return raw,np.uint8(np.clip(np.rint(depth*400.),0,255))
