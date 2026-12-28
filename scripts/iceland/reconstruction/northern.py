"""Independent height searches on the northern spur of Kirkjufell.

Original frames (Náttúrufræðistofnun, CC BY 4.0). These camera fits are
relative to the same topography. Viewpoints from 1957, 1959 and 1978 are
separate image measurements, not independent vertical datum references.
"""
import hashlib,json,sys
from pathlib import Path
import numpy as np
import cv2
from itertools import combinations
from scipy.ndimage import median_filter
from geo import Ground
from depth import depth,visibility,frontal
from albedo import ramp
from stereo import read_view

NORTH=Path('work/north')
SRC=Path('refs/air10')
PAIRS={57:[5631,5632],59:[3638,3639],78:[2990,2991,2992,2983]}
PLATES={d['plate']:d for d in json.loads(Path(__file__).with_name('northern-cameras.json').read_text())}
AREA=(-160,660,1330,2330)

def restore():
    import urllib.request
    SRC.mkdir(parents=True,exist_ok=True)
    for v in PLATES.values():
        name=SRC/v['full_local']
        if not name.exists():
            tmp=name.with_suffix('.download')
            urllib.request.urlretrieve(v['source'],tmp)
            assert hashlib.sha256(tmp.read_bytes()).hexdigest()==v['sha256']
            tmp.replace(name)
        assert hashlib.sha256(name.read_bytes()).hexdigest()==v['sha256']

def read(k,G):
    if k not in PLATES:return read_view(k,True)
    v=PLATES[k]
    M=np.array(v['M'])
    q=G[::8,::8]@M[:,:3].T+M[:,3]
    u,vv=(q[:,:,:2]/q[:,:,2:]).transpose(2,0,1)
    left,top=max(0,int(u.min())-168),max(0,int(vv.min())-168)
    right,bottom=int(u.max())+168,int(vv.max())+168
    img=cv2.imread(str(SRC/v['full_local']),cv2.IMREAD_GRAYSCALE)
    assert img is not None and img.shape==(12061,12792)
    M[:2]-=np.array([left,top])[:,None]*M[2]
    return M,img[top:bottom,left:right].copy()

def blur(x,sd):
    return cv2.GaussianBlur(x,(0,0),sd)

def box(x,s):
    return cv2.boxFilter(x,-1,(s,s),normalize=True)

def photo(im,Q,M,dz):
    z=Q[:,:,2]+M[2,2]*dz
    u=(Q[:,:,0]+M[0,2]*dz)/z
    v=(Q[:,:,1]+M[1,2]*dz)/z
    return cv2.remap(im,u-.5,v-.5,cv2.INTER_LINEAR).astype('f')

def camera(k,G,N):
    M,im=read(k,G)
    M=M.astype('f')
    h,w=im.shape
    Z=depth(G,M,w,h)
    wt,x,y=visibility(G,N,M,Z,epsilon=2.)
    Q=(G@M[:,:3].T+M[:,3]).astype('f')
    # Attenuate grain and halation at the film sampling scale.
    im=blur(im.astype('f'),1.22 if k in (5631,5632) else .74)
    val=photo(im,Q,M,0.)
    wt*=ramp(11.,39.,val)*ramp(249.,233.,val)*ramp(60.,120.,np.minimum.reduce([x,y,w-x,h-y]))
    print(k,'valid',int((wt>.2).sum()),flush=True)
    return im,Q,M,wt

def solve(year,pitch=.75):
    cv2.setNumThreads(5)
    NORTH.mkdir(exist_ok=True,parents=True)
    G=Ground().points(*AREA,pitch)[::-1].copy().astype('f')
    N=frontal(G)
    cams=[camera(k,G,N) for k in PAIRS[year]]
    pairs=[]
    shape=G.shape[:2]
    total=np.zeros(shape,'f')
    win=2*round(5.5/pitch)+1
    for i,j in combinations(range(len(cams)),2):
        wt=cams[i][-1]*cams[j][-1]
        wt*=ramp(.024,.49,box(wt,win))
        total+=wt
        pairs.append((i,j,wt))
    step=.5 if pitch>.52 else .4
    offsets=np.arange(-17.,18.01,step,dtype='f')
    costs=np.empty((len(offsets),)+shape,'f')
    for l,dz in enumerate(offsets):
        norm=[]
        for im,Q,M,wt in cams:
            val=photo(im,Q,M,dz)
            mu=box(val,win)
            den=np.sqrt(np.maximum(0.,box(val*val,win)-mu*mu)+3.)
            norm.append((val,mu,den))
        score=0.
        for i,j,w in pairs:
            a,b,c=norm[i]
            d,e,f=norm[j]
            score=score+w*(box(a*d,win)-b*e)/(c*f)
        costs[l]=score/np.maximum(.022,total)
    idx=np.argmax(costs,0)
    cen=idx.clip(1,len(offsets)-2)
    gather=lambda i:np.take_along_axis(costs,i[None],axis=0)[0]
    a,b,c=(gather(cen+l) for l in [-1,0,1])
    dz=offsets[cen]+step*np.clip(.5*(c-a)/np.maximum(2.*b-a-c,.0001),-.5,.5)
    for shift in range(-round(2./step),round(2./step)+1):
        np.put_along_axis(costs,(idx+shift).clip(0,len(offsets)-1)[None],-1.,axis=0)
    distinct=b-costs.max(axis=0)
    med=median_filter(dz,size=5)
    weight=ramp(.43,.87,b)*ramp(.027,.24,distinct)*ramp(.035,.38,total)
    weight*=(idx==cen)*np.exp(-((med-dz)/1.8)**2)
    weight*=ramp(32.,80.,G[:,:,2])
    print(year,'points',int((weight>.2).sum()),'of',weight.size,flush=True)
    np.savez_compressed(NORTH/f'pair{year}.npz',pitch=pitch,dz=dz,weight=weight,score=b,margin=distinct)

def local(d,w,sigma):
    # Smooth numerator and denominator together. Dense hypotheses within
    # one correlation window share pixels and are not independent points.
    n=max(1,round(.25*sigma))
    raw=np.stack((d*w,w),-1)
    if n>1:
        raw=cv2.resize(raw,None,fx=1./n,fy=1./n,interpolation=cv2.INTER_AREA)
    q=blur(raw,sigma/n)
    if n>1:q=cv2.resize(q,d.shape[::-1],interpolation=cv2.INTER_LINEAR)
    return q[:,:,0]/np.maximum(q[:,:,1],1e-5),q[:,:,1]

def solution():
    packs=[np.load(NORTH/f'pair{k}.npz') for k in PAIRS]
    pitch=float(packs[0]['pitch'])
    assert all(float(p['pitch'])==pitch for p in packs)
    G=Ground().points(*AREA,pitch)[::-1].copy().astype('f')
    E,N,Z=G.transpose(2,0,1)
    D=np.array([p['dz'] for p in packs])
    W=np.array([p['weight'] for p in packs])
    # Near the 463m summit, camera and height-datum biases can add 8-13m
    # even where an absolutely higher point is impossible. Remove broad
    # shifts, evaluating each flight on its own visibility footprint.
    H=np.stack([d-local(d,w,22./pitch)[0] for d,w in zip(D,W)])
    a,b,c=H
    ok=(W.min(0)>.25)&(abs(H).max(0)<3.)&(abs(a-b)<.9)
    truth=c[ok]
    proposal=.54*.5*(a[ok]+b[ok])
    top=(Z>450)
    result=dict(width=G.shape[1],height=G.shape[0],pitch=pitch,
      dense_per_strip=[int((w>.25).sum()) for w in W],
      crest_bias_median=[round(float(np.median(d[top&(w>.25)])),3) for d,w in zip(D,W)],
      third_year_samples=int(ok.sum()),correlation=float(np.corrcoef(truth,proposal)[0,1]),
      relative_mae_m=[float(abs(truth).mean()),float(abs(truth-proposal).mean())])
    # Only pass the shared high frequencies of 1957 and 1959. The 1978
    # pair is the comparison here. Other parts of the scene already use
    # the 1978 negatives directly. This is a diagnostic of consistency.
    v=np.sqrt(W[0]*W[1])*ramp(1.26,.17,abs(a-b))*ramp(3.,1.52,np.maximum(abs(a),abs(b)))
    estimate=np.clip(.5*(a+b),-1.57,1.57)
    fine,wt=local(estimate,v,1.52/pitch)
    d=.54*fine*ramp(.021,.27,wt)
    result['supported_samples']=int((v>.12).sum())
    print('northern relief',result)
    np.savez_compressed(NORTH/'correction.npz',pitch=pitch,x=E[0,0],n=N[0,0],change=d)
    (NORTH/'result.json').write_text(json.dumps(result,indent=2)+'\n')

def extend(ground,peak):
    """Carry the one metre surface over the high ledge of the north gully."""
    import zlib,base64
    w,h,e,n,s=(peak[k] for k in ('nx','ny','e','n','pitch'))
    assert s==1 and n==1936 and peak['parent']==4
    add=204
    P=ground.points(e,e+w,n-h+1,n+add+1,1)[::-1].copy().astype('f')
    E,N,Z=P.transpose(2,0,1)
    y,x=np.indices(Z.shape,'f')
    margin=np.minimum.reduce([x,y,Z.shape[1]-1-x,Z.shape[0]-1-y])
    raw=np.frombuffer(zlib.decompress(base64.b64decode(peak['offsets'])),np.int8).reshape(h,w)
    dz=np.zeros_like(Z)
    dz[add:]=raw*peak['unit']
    m=np.load(NORTH/'correction.npz')
    extent=cv2.remap(m['change'],(E-m['x'])/np.float32(m['pitch']),(m['n']-N)/np.float32(m['pitch']),cv2.INTER_LINEAR)
    support=ramp(1350.,1510.,N)*ramp(445.,398.,Z)*ramp(1.,18.,margin)
    dz+=np.clip(extent*support,-.86,.86)
    assert not any(a.any() for a in [dz[0],dz[-1],dz[:,0],dz[:,-1]])
    pack=np.rint(dz/peak['unit'])
    assert abs(pack).max()<=127
    enc=base64.b64encode(zlib.compress(pack.astype('i1').tobytes(),9)).decode()
    print('northern extension',pack.shape,'nonzero',np.count_nonzero(pack[:add]))
    return dict(peak,n=n+add,ny=h+add,offsets=enc)

def texture(points,detail,rock,grass):
    """Use the sharp parts of the historic scans, preserving modern colour."""
    from cliffnorth import view,sample,normal
    index=np.s_[:2076,362:2388]
    G=points[index].copy()
    E,N,Z=G.transpose(2,0,1)
    A=frontal(G)
    assert E.min()<-162 and E.max()>668 and N.min()<1350.
    edge=ramp(-259.,-113.,E)*ramp(683.,568.,E)*ramp(1370.,1598.,N)*ramp(2328.,2210.,N)
    edge*=ramp(47.,165.,Z)
    sumwt,total=np.zeros((2,*E.shape),'f')
    for k in PLATES:
        im,Q,M,wt=camera(k,G,A)
        Y=photo(im,Q,M,0.)
        # Suppress vignetting, cast shadows, and the bright scan edge.
        low=blur(Y,6.8)
        strength=np.sqrt(blur((Y-low)**2,6.8)+4.)
        weight=blur(wt,2.85)*wt
        weight*=ramp(3.,12.,strength)*ramp(3.3,.86,abs(Y-low)/strength)
        if k in (5631,5632):weight*=1.62
        weight=weight**2
        relief=(.74*(Y-low)+.44*(Y-blur(Y,1.94)))/(strength+6.)
        total+=np.clip(relief,-1.65,1.65)*weight
        sumwt+=weight
    m=ramp(.018,.87,sumwt)*edge
    raised=(total/np.maximum(.01,sumwt))*m
    detail[index]+=raised*.23
    print('northern film coverage',np.count_nonzero(m>.32),flush=True)
    # Mask of vegetation from contemporary views. Use a diffuse green in
    # the local colour gamut, without the veiling sky and sea in the photos.
    herb,tone,weights=np.zeros((3,*E.shape),'f')
    scene=Ground().points(-420,950,870,2450,.8).astype('f')
    for k in (94,78):
        M,im=view(k)
        M=M.astype('f')
        D=depth(scene,M,*im.shape[1::-1])
        v,u,y=visibility(G,A,M,D,epsilon=6.,edge=37.)
        sol=(G@M[:,:3].T+M[:,3]).astype('f')
        sky=cv2.distanceTransform((D<7600).astype('u1'),cv2.DIST_L2,3)
        v*=ramp(4.,28.,sample(sky,sol,0))
        # Casts are different between the hazy north image and the
        # clearer oblique. Use green excess relative to neutral talus.
        rgb=sample(blur(im,1.13),sol,0)[:,:,::-1]
        red,green,blue=rgb.transpose(2,0,1)
        base=.31*red+.46*green+.23*blue
        chroma=(green-.34*red-.66*blue)/(base+8.)
        plants=ramp(-.038,.147,chroma) if k==94 else ramp(-.013,.173,chroma)
        shade=sample(normal(im),sol,0)
        v=blur(v,2.36)*ramp(.07,.67,v)
        v*=1.22 if k==94 else .84
        herb+=v*plants
        tone+=v*np.clip(shade,-2.,2.)
        weights+=v
    green=herb/np.maximum(.01,weights)
    gain=ramp(.028,.84,weights)*edge*ramp(1640.,1830.,N)
    detail[index]+=.099*gain*tone/np.maximum(.01,weights)
    rock[index]+=gain*.82*(1.-green-rock[index])
    grass[index]+=gain*.92*(.37+.58*green-grass[index])
    print('sea-facing colour coverage',np.count_nonzero(gain>.32),flush=True)

if __name__=='__main__':
    for k in sys.argv[1:]:
        if k=='restore':restore()
        elif k=='solve':solution()
        else:solve(int(k))

