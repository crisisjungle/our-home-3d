"""Charles Bridge. Reconcile the municipal mesh with later paving photographs.

Only the walking surface is replaced. Keep the surveyed central levels and
plan, use the 2023 oblique profiles for the crossfall, and the 2026 summer
survey and the licensed 4032 x 3024 photograph for bands and stone detail.
"""
from pathlib import Path
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.signal import find_peaks

from sources import request
from survey import surface

IMAGE = 'https://images.unsplash.com/photo-1658077255690-cee3844203e9?fm=jpg&q=97&w=4032'
PHOTO = Path('refs/pavement/bridge4032.jpg')

# At original row 2100 the inside and outside joints of the two sets of
# six longitudinal courses appear at (656,877) and (3039,3263). At the
# same row, inside faces of the railing are at x=224 and x=3730.
BAND_IN = 2.72
BAND_OUT = 3.294
WIDTH, HEIGHT = 2048, 960
PITCH = .0045


def photograph():
    if not PHOTO.exists():
        PHOTO.parent.mkdir(exist_ok=True,parents=True)
        raw = request(IMAGE)
        if raw[-2:] != b'\xff\xd9':
            raise IOError('Incomplete photograph of Charles Bridge')
        PHOTO.write_bytes(raw)
    image = cv2.imread(str(PHOTO))
    if image is None or image.shape[:2] != (3024,4032):
        raise ValueError('Re-register Charles Bridge paving before using a different source')
    return image


def rectify(image, lateral, station):
    """Local perspective from the bridge rails, gutter joints and horizon.

    The right strip is just outside the sharp near centre of the photograph.
    Fit the observed joint slopes there independently of the central fan.
    """
    at = [-4.423,-BAND_OUT,-BAND_IN,BAND_IN,BAND_OUT,4.423]
    pixels = [224.,656.,877.,3039.,3263.,3730.]
    slopes = [-4.005,-2.983,-2.575,1.29,1.82,2.52]
    y = 1551.5 + 548.5 * 24.12 / station[:,None]
    x = np.interp(lateral,at,pixels) + (y - 2100.)*np.interp(lateral,at,slopes)
    assert x.min()>0 and x.max()<4031 and y.min()>1800 and y.max()<3023
    return cv2.remap(image,x.astype('f4'),np.broadcast_to(y,x.shape).astype('f4'),
                     cv2.INTER_CUBIC).astype('f4')


def repeat(image, overlap):
    """Find a low-contrast path across two observed ends. Never mirror a fan."""
    a, b = image[:overlap], image[-overlap:]
    error = np.mean(np.square(a-b),axis=2)
    # Prefer a joint to cutting through the middle of a stone.
    error += .028 * np.square(a[:,:,1]+b[:,:,1])
    path = [error[:,0]]
    for col in error.T[1:]:
        before = np.pad(path[-1],1,constant_values=np.inf)
        path.append(col+np.minimum(np.minimum(before[:-2],before[2:]),before[1:-1]))
    row = int(np.argmin(path[-1]))
    cut = [row]
    for prior in reversed(path[:-1]):
        edge=max(row-1,0)
        row=edge+int(np.argmin(prior[edge:row+2]))
        cut.append(row)
    t = np.arange(overlap)[:,None] - np.asarray(cut[::-1])
    blend = np.clip(.5+.26*t,0.,1.)[:,:,None]
    joint = a*blend + b*(1.-blend)
    return np.concatenate((joint,image[overlap:-overlap]),axis=0)


def neutral(image, strength=1.):
    # Remove the strong horizontal sunrise and shadow gradient. The photo
    # contains both rose-tinged and grey granite, so keep local chroma.
    mean=cv2.blur(image,(111,133))
    delta=(image+31.)/(mean+31.) - 1.
    return (delta*strength+1.) * np.array([147.,144.,145.5])


def recover(rows,grain):
    """Restore contrast at observed joints, which are very oblique in the photo.

    Each north-south return must be a local brightness minimum in that
    particular course. If no joint is visible, do not insert one.
    """
    gray=cv2.cvtColor(rows,cv2.COLOR_BGR2GRAY)
    dark=gaussian_filter(gray,(1.3,.81))
    m,n=gray.shape
    x=np.arange(n)
    # Fit the seven longitudinal joints separately to the darker observed ridge.
    bounds=[]
    profile=gaussian_filter1d(dark,5.,axis=0)
    for seed in np.linspace(3,n-4,7):
        score=profile+1.03*(x-seed)**2
        peak=np.argmin(score,axis=1)
        bounds.append(gaussian_filter1d(peak.astype('f4'),2.1))
    out=np.zeros_like(gray)
    longitudinal=np.maximum(0.,gaussian_filter1d(dark,5.1,axis=1)-dark)
    for q in bounds:
        out=np.maximum(out,np.exp(-((x[None,:]-q[:,None])/1.36)**2)*np.clip(longitudinal/50.,0.,1.)*.43)
    across=gaussian_filter1d(dark,7.2,axis=0)-dark
    for a,z in zip(bounds,bounds[1:]):
        within=(x[None,:]>=a[:,None]+3)&(x[None,:]<=z[:,None]-3)
        obs=(across*within).sum(1)/within.sum(1).clip(min=1)
        peaks=find_peaks(obs,distance=16,prominence=11.)[0]
        hits=peaks[obs[peaks]>6.7]
        for k in hits:
            if k<7 or k>=m-7:continue
            sel=np.arange(k-6,k+7)
            offset=(np.arange(13)-6)[:,None]
            confidence=across[sel]-.68*offset**2
            best=gaussian_filter1d(np.argmax(confidence,axis=0).astype('f4'),1.48)
            support=np.clip((np.max(confidence,axis=0)*.64+obs[k]*.72-2.)/18.,0.,1.)
            sx=np.clip(np.minimum(x-a[k]+.92,z[k]+.92-x)/1.65,0.,1.)
            peak=np.exp(-((offset-(best-6.))/1.67)**2)
            out[sel]=np.maximum(out[sel],peak*sx*support)
    hi=np.clip(grain,-29.,29.)
    base=rows+.33*(rows-cv2.GaussianBlur(rows,(0,0),1.2,sigmaY=8.))+.91*hi
    return base*(1.-.63*out[:,:,None])


def stones():
    image=photograph()
    # A central 3.25 m by 4.86 m field in front of the nearest pigeon.
    # Perspective at the sides costs most of the longitudinal detail.
    # Reuse the sharp, observed fan for the side paving as well.
    across=np.arange(724)*PITCH-1.17
    depth=np.arange(HEIGHT+118)[::-1]*PITCH+9.32
    fan=neutral(rectify(image,across,depth),.954)
    fan=repeat(fan,118)
    fan=repeat(fan.transpose(1,0,2),94).transpose(1,0,2)
    # Six real straight courses, sampled below the drain cover. The same
    # sample is used for both sides, with the direction left unchanged.
    n=round((BAND_OUT-BAND_IN)/PITCH)
    u=np.linspace(BAND_IN-.011,BAND_OUT+.011,n+6)
    d=np.arange(HEIGHT+56)[::-1]*PITCH+15.42
    rows=rectify(image,u,d)
    rows=neutral(rows,1.12).astype('f4')
    # Reuse only the fine granite grain from the nearby, sharply focused
    # part of this same photograph. Keep the longer measured joints.
    grain=fan[:,:n+6].astype('f4')
    grain=grain-cv2.GaussianBlur(grain,(0,0),2.4)
    rows=recover(rows,np.pad(grain,((0,56),(0,0),(0,0)),mode='wrap'))
    rows=repeat(rows,56)
    x=np.arange(WIDTH)
    tile=fan[:,(x-WIDTH//2+round(1.17/PITCH))%fan.shape[1]].copy()
    for side in (-1,1):
        center=round(WIDTH*.5+side*(BAND_IN+BAND_OUT)/2/PITCH)
        ix=np.arange(rows.shape[1])+center-rows.shape[1]//2
        # A tiny feather prevents halos along the outside joint.
        k=np.minimum(np.arange(len(ix)),np.arange(len(ix))[::-1])
        w=np.clip(k/4.,0.,1.)[None,:,None]
        tile[:,ix]=tile[:,ix]*(1.-w)+np.roll(rows,0 if side>0 else 393,axis=0)*w
    return np.rint(np.clip(tile,0.,255.)).astype('u1')


def extent(road, x):
    """Intersections with measured polygon edges, including the pier terraces."""
    p=road.reshape(-1,3)
    q=road[:,[1,2,0]].reshape(-1,3)
    def section(v):
        r=(v-p[:,0])/(q[:,0]-p[:,0])
        use=(r>=0)&(r<=1)
        z=p[use,2]+(q[use,2]-p[use,2])*r[use]
        return z.min(),z.max()
    with np.errstate(divide='ignore',invalid='ignore'):
        return np.array([section(v) for v in x]).T


def repair(road, parapet, ramp, east):
    """Expose a continuous upper surface with the old measured bridge levels.

    The old multipatch has raised pedestrian kerbs on both sides. Neither
    the street photograph nor the 2023 measurements have these kerbs.
    Do not lower the structure as a whole to the later survey's datum.
    """
    # Keep the plan of the projecting platforms, with additional samples
    # wherever the parapets turn. Exporters quantize ground position to 5 cm.
    x=np.unique(np.r_[np.arange(-6120,2821,10),np.arange(1120,1401,2)])/20.
    north,south=extent(road,x)
    axis=(north+south)*.5
    bay=(x>56)&(x<70)
    axis[bay]=np.interp(x[bay],x[~bay],axis[~bay])
    # Centre-line heights come from the existing triangular base. A blend
    # confined to the last 3 m meets the separate 2023 approaches.
    h=surface([road],(-311,-79,147,39),.1)
    base=h[np.rint((axis+79)*10).astype(int),np.rint((x+311)*10).astype(int)].astype(float)
    assert base.min()>8.5 and base.max()<13.1
    join=np.clip(np.minimum((x+306.)/3.,(141.-x)/3.),0.,1.)
    base+=np.where(x<0,8.67-base[0],east[0][1]-base[-1])*(1.-join)
    # The 2023 median change at +/-3 m is about -26/-33 mm.
    # At the outermost measured row it is -30/-42 mm. Use the two
    # profiles separately. Do not stamp in pedestrians or railing shadows.
    e=np.linspace(0.,1.,4)
    z=np.concatenate((axis[:,None]+(north-axis-.05)[:,None]*e[::-1],
                      axis[:,None]+(south-axis+.05)[:,None]*e[1:]),axis=1)
    d=z-axis[:,None]
    y=base[:,None]-join[:,None]*np.interp(d,[-4.3,-3.,-1.5,0.,1.5,3.,4.3],
                                          [.030,.026,.010,0.,.012,.033,.042])
    profile=np.stack((np.broadcast_to(x[:,None],z.shape),y,z),axis=-1)
    a=profile[:-1,:-1]; b=profile[:-1,1:]; c=profile[1:,:-1]; f=profile[1:,1:]
    deck=np.stack((a,b,c,b,f,c),axis=2).reshape(-1,3,3)
    deck=np.concatenate((deck,ramp))
    # Remove only the old kerb risers. Retain the inner faces above the
    # roadway and carry their bottom vertices below the new walking surface.
    low=parapet[:,:,1]<np.interp(parapet[:,:,0],x,base)+.48
    keep=~low.all(axis=1)
    edge=parapet[keep].copy()
    lower=low[keep]
    edge[:,:,1][lower]=np.interp(edge[:,:,0][lower],x,base)-.24
    # Single physical U coordinate for deck and abutments, with transverse
    # courses normal to the local centre line instead of geographic north.
    start=np.arange(-318.,-306.,.5)
    end=np.asarray(east)
    along=np.r_[start,x,end[1:,0]]
    centre=np.r_[-72+(start+305)*.38,axis,end[1:,2:4].mean(axis=1)]
    px=np.arange(-318.,190.01,.10)
    pz=gaussian_filter1d(np.interp(px,along,centre),14.,mode='nearest')
    a=np.arctan(np.gradient(pz,px))
    arc=4.+np.r_[0.,np.cumsum(np.hypot(np.diff(px),np.diff(pz)))]
    # Use the exact rounded XZ to avoid visible offsets in the highest
    # resolution ground photograph when separate triangles share a vertex.
    xx,zz=[np.rint(deck[:,:,i]*20.)/20. for i in (0,2)]
    dz=zz-np.interp(xx,px,pz)
    pitch=np.interp(xx,px,a)
    uv=np.stack(((np.interp(xx,px,arc)+dz*np.sin(pitch))/560.,
                 .5+dz*np.cos(pitch)/16.),axis=-1)
    assert uv.min()>0 and uv.max()<1
    return deck,edge,uv,keep
