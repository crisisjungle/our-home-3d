"""Build georeferenced, relightable albedo for the peninsula and the cascades.

Input aerial photos are evaluated only at visible landscape coordinates.
Use the jointly observed, range-limited Gaussian fit for part of the local
contrast. The renderer never paints a sky, a moving river, a house or
a whole frame onto a flat plane. Output is a pair of north-up WebP maps.
"""
from pathlib import Path
import json, os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from PIL import Image
from geo import Ground,ROOT
from film import coords,chart,take
from depth import depth,frontal,visibility
from stereo import read_view,channel
from splat import render
from albedo import combine,splat_view,south_plates

WEB=ROOT/'web/iceland'
ZONES={'slope':(-480,1056,320,2368,.5),'bank':(-112,144,-112,112,.125)}
def unit(t):return np.clip(t,0.,1.)
def step(a,b,x):
    v=unit((x-a)/(b-a))
    return v*v*(3.-2.*v)
def lerp(a,b,w):return a+(b-a)*w
def blur(a,r):return gaussian_filter(a,r,mode='nearest',truncate=2.5)
def band(a,r,scale=14.):
    # A local contrast quotient is insensitive to the heavy vignetting
    # and very different midtone exposure in the analog negatives.
    contrast=a-blur(a,r)
    return np.tanh(contrast/(scale+1.1*blur(np.abs(contrast),r)))

def footprint(grid,im,west,north,step):
    e,n=grid[...,0],grid[...,1]
    return map_coordinates(im,[(north-n)/step-.5,(e-west)/step-.5],order=1,mode='nearest')

def aerial(E,normal,zone,hi):
    bank=zone=='bank'
    pitch=ZONES[zone][-1]
    atlas,x0,y0,d=chart(bank)
    ref=footprint(E,atlas,x0,y0,d)
    # This remains available outside a film footprint.
    total=.47*band(ref,3.1/pitch)
    weight=np.full(ref.shape,.47,np.float32)
    keys=[3375,3376] if bank else [3391,3390,950,2991,2983,2990,2992]
    # Make the depth image at the camera resolution, then sample in
    # bounded strips to avoid building a world-size floating point stack.
    for key in keys:
        P,im=read_view(key,hi)
        P=P.astype(np.float32)
        h,w=im.shape
        Z=depth(E[::2,::2],P,w,h)
        out=np.empty_like(ref)
        wt=np.empty_like(weight)
        for k in range(0,len(E),128):
            I=slice(k,k+128)
            v,x,y=visibility(E[I],normal[I],P,Z,epsilon=.75 if bank else 5.,edge=130.)
            photo=map_coordinates(im,[y-.5,x-.5],order=1,mode='nearest')
            out[I]=photo
            wt[I]=v*step(12,44,photo)*step(251,217,photo)
        wt=blur(wt,2.)
        wt*=step(.07,.46,wt)
        high=band(out,(1.42 if bank else 6.)/pitch,13.)
        fine=band(out,(.42 if bank else 1.9)/pitch,9.)
        gain=(1.06 if bank else .7)*(1.48 if im.shape[0]>5200 else 1.)
        total+=wt*(high*.67+fine*.68)*gain
        weight+=wt*gain
        print('film',zone,key,'mean weight',round(float(wt.mean()),3),flush=True)
        del im,Z
    return total/weight

def splat_band(E,site,hi):
    target=Path('models')/(site+('-hd-robust' if hi else ''))/'layer.npz'
    if not target.exists():raise FileNotFoundError(target)
    model=np.load(target)
    G=model['xyz']
    # Reproject from overhead to the metric atlas via the same Gaussian
    # renderer used at fit time. Do not project any of the held-out image.
    pitch=float(G[0,1,0]-G[0,0,0])*.68
    w,h=[int(x/.68) for x in G.shape[1::-1]]
    xc,yc=(G[0,0,:2]+G[-1,-1,:2])*.5
    camZ=180000.
    M=np.array([[camZ/pitch,0,-.5*w,camZ*(w*.5-xc/pitch)],
                [0,-camZ/pitch,-.5*h,camZ*(h*.5+yc/pitch)],
                [0,0,-1,camZ]],np.float32)
    I=render(model['splats'],M,w,h,lowpass=.1)
    raw=I[:,:,0]/np.maximum(I[:,:,3],.15)
    sig=band(raw,4.,.052)
    supported=I[:,:,3]>.87
    supported[[0,-1],:]=False
    supported[:,[0,-1]]=False
    weight=step(.84,.995,I[:,:,3])*step(0.,16.,distance_transform_edt(supported).astype(np.float32))
    x0,y0=xc-pitch*w*.5,yc+pitch*h*.5
    def remap(a):return footprint(E,a,x0,y0,pitch)
    return remap(sig),remap(weight)

def drone_signal(G):
    from drone import REGION,FOLDER
    w,e,s,n,d=REGION
    a=np.load(FOLDER/'detail.npy')
    # Both ENU grids have half-metre texels, but their origins differ.
    x,y,z=G.transpose(2,0,1)
    signal,stone,confidence=[footprint(G,b,w,n,d) for b in a.transpose(2,0,1)]
    border=np.minimum(np.minimum(n-y,y-s),np.minimum(e-x,x-w))
    mask=confidence*step(1.5,24.,border)*step(22.,38.,z)
    # Leave the courtyard and windbreak to their separate meshes.
    mask*=step(.83,1.21,((x+101.)/113.)**2+((y-668.)/92.)**2)
    return blur(mask,.92),signal,stone

def summit_path(shape,west,north,pitch,up):
    # Subpixel rasterisation of the thin OSM trail. The upper section
    # crosses cliffs that cannot support a raised roadway or a ribbon mesh.
    import cv2
    mask=np.zeros(shape,np.uint8)
    for key,span,line in json.loads((WEB/'map.json').read_text())['roads']:
        if key not in (702073943,1209201613) and not 368997330<=key<=368997337:continue
        pt=(np.array(line)-[west,north])*[1./pitch,-1./pitch]-.5
        cv2.polylines(mask,[np.rint(pt*256).astype(np.int32)],False,255,1,cv2.LINE_AA,shift=8)
    return blur(mask.astype(np.float32)/255.,.58)*step(.44,.84,up)

def materials(zone,g,hi=False):
    bank=zone=='bank'
    site='falls' if bank else 'peak'
    west,east,south,north,pitch=ZONES[zone]
    # The texture is stored north-up and addressed in ENU at texel centres.
    E=g.points(west+pitch/2,east,south+pitch/2,north,pitch)[::-1].copy().astype(np.float32)
    N=frontal(E)
    e,n,z=E.transpose(2,0,1)
    cache=Path('work')/('signal-'+zone+('-hd' if hi else '')+'.npy')
    scans=[Path(f'work/air/{k}/scan.npz') for k in ([3375,3376] if bank else [2990,2991,2992,2983])]
    last=cache.stat().st_mtime if cache.exists() else 0
    fresh=last>0 and (WEB/'detail.json').stat().st_mtime<=last and (not hi or all(not f.is_file() or f.stat().st_mtime<=last for f in scans))
    if fresh:signal=np.load(cache)
    else:
        signal=aerial(E,N,zone,hi)
        np.save(cache,signal)
    # The 1993 fit failed to transfer to an unused camera even after a
    # robust bundle update. Use only the registered film on this apron.
    # The 1978 bundle improves local contrast transfer, but not overall
    # PSNR. Blend its high frequencies only where the two methods agree.
    if hi and not bank:
        gauss,opacity=splat_band(E,site,True)
        trust=step(1.24,.31,np.abs(gauss-signal))
        signal=lerp(signal,gauss,opacity*.24*trust)
    elif not hi:
        gauss,opacity=splat_band(E,site,False)
        signal=lerp(signal,gauss,opacity*.43)
    # The 10 m initial mosaic and the 2.5 m regional pass cover the
    # same rectangle. Keep its spectral base independent of pixel pitch.
    with Image.open(WEB/'land.webp') as base:
        assert base.width*9==base.height*10
        tile_pitch=10000./base.width
        col=np.asarray(base.convert('RGB'))
    r,g,b=[footprint(E,a.astype(np.float32),-5000.,6000.,tile_pitch) for a in col.transpose(2,0,1)]
    # Late summer. Bare tephra, dry sedge, moss and wet meadow receive
    # different hues. Avoid turning the spectral noise into neon patches.
    lush=step(-.074,.39,(g-r)/(r+12.))*step(1.29,.72,b/(g+.1))
    lush=blur(lush,2.8/pitch)
    up=N[:,:,2]
    ridges=(z-blur(z,2.8/pitch))
    curvature=np.tanh((z-blur(z,8./pitch))*.29)
    ao=np.clip(1.+.077*curvature+.067*np.tanh(1.44*ridges),.85,1.12)
    # Measured weathering traces track departures from a smoothed slope.
    terrain=step(.968,.708,up-.024*signal)
    weather=step(68.,193.,z)
    alpine=step(304.,445.,z)
    rock=unit(.24*terrain+.46*step(.83,.51,up)+.26*weather+.19*alpine-.18*signal)
    if bank:
        mask=np.zeros(z.shape,np.float32)
        fill=mask
        rock=unit(.11+.76*step(.91,.5,up)-.33*signal)
        # The weir and former access route lie underneath the new bridge.
        centre=np.interp(n,[-112,-76,-56,-28,-8,8,30,67,112],[111,63,37,7,-4,-10,-17,-33,-52])
        old_road=step(3.4,7.6,np.abs(e-centre))
        water=step(.01,5.1,channel(E))
        signal*=old_road*water*step(1.,4.,z)
    else:
        def cached(label,deps,fn):
            p=Path('work')/(label+'.npy')
            if not p.exists() or max(d.stat().st_mtime for d in deps)>p.stat().st_mtime:np.save(p,fn())
            return np.load(p)
        cloud=cached('fitted-south',[WEB/'detail.json',Path('models/face-crags/layer.npz')],lambda:splat_view(E))
        obs=cached('colours-south',[WEB/'detail.json',Path('work/cross11/raw.json')],lambda:combine(E,N,south_plates()))
        # Correct only a bounded share of the image contrast. The original
        # observations retain fine grooves that a low-order fit smooths out.
        w=cloud[:,:,2]*.44
        fill=lerp(obs[:,:,0],cloud[:,:,0],w)
        herbs=lerp(obs[:,:,1],cloud[:,:,1],w)
        mask=np.maximum(obs[:,:,2],cloud[:,:,2]*.81)
        rock=lerp(rock,unit(1.-herbs*.92+.047*terrain-.095*fill),mask*.86)
        # Steering from the southern aerial shot adds detail to the lower
        # slopes where the ground-level photo has a very oblique footprint.
        support,extra,tone=drone_signal(E)
        gain=unit(1.21*support)*(1.-mask*.46)
        rock=lerp(rock,tone,gain*.54)
        fill=lerp(fill,extra,gain*.93)
        mask=np.maximum(mask,unit(support*1.12))
    grass=unit(.23+.56*lush+.08*signal-.07*weather+.04*curvature)
    if not bank:grass=lerp(grass,unit(.27+.41*herbs+.13*fill),mask*.62)
    if bank:
        detail=signal*.16
    else:
        # The lowest oblique detail frequencies are uncertain on the lawn.
        # Keep the compact ridgeline signal on steep cliffs, with a softer
        # variance on grazing ground and much less low-res film grain.
        detail=signal*(.07-.041*mask)+mask*fill*(.38+.19*terrain)
        detail+=.19*(signal-blur(signal,2.))*(1.-.6*mask)
        grass=unit(grass-.051*blur(fill*mask,6.))
        # Low-angle observations of the hill include a long drainage scar.
        # Suppress coarse film grain on the flats and restore the evidence
        # visible in the much closer oblique drone photographs.
        import meadow
        flat=step(.76,.94,up)*step(174.,84.,z)
        detail*=1.-.43*flat
        meadow.apply(E,rock,grass,detail)
        if hi:
            import northern
            northern.texture(E,detail,rock,grass)
        np.clip(rock,0.,1.,out=rock)
        np.clip(grass,0.,1.,out=grass)
    # Cavity darkening is not a cast shadow. Dynamic key lighting is applied
    # by the renderer, to both the visual pass and its reflection.
    cavity=ao*(1.+detail)*(.88+.18*step(20.,112.,g))
    cavity=np.clip(cavity,.52,1.55)
    albedo=[]
    dry=[150.,128.,68.]
    green=[78.,103.,46.]
    mineral=[74.,69.,65.]
    worn=0. if bank else summit_path(z.shape,west,north,pitch,up)
    for a,b,c,grit in zip(dry,green,mineral,[98.,85.,68.]):
        x=lerp(a,b,grass)
        y=c+(curvature*6.+(1.-weather)*4.)
        out=lerp(x,y,rock)*cavity
        out=lerp(out,grit*ao,worn*.81)
        albedo.append(np.uint8(np.clip(out,12,231)))
    rgb=np.stack(albedo,axis=-1)
    name=WEB/(zone+'.webp')
    img=Image.fromarray(rgb)
    if bank:
        from orthomosaic import build,BASE
        img.save(BASE,quality=94,method=5)
        build()
    else:
        img.save(name.with_suffix('.part.webp'),quality=90,method=5)
        name.with_suffix('.part.webp').replace(name)
    img.thumbnail((940,1100));img.save(f'work/{zone}.jpg',quality=96)
    print(zone,name.stat().st_size,flush=True)

if __name__=='__main__':
    dem=Ground()
    for name in sys.argv[1:]:materials(name.split('-')[0],dem,name.endswith('-hd'))

