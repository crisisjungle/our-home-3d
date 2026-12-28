"""Register ArcticDEM samples for the built-up western shore, independently of the valley."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json
import sys
import numpy as np
import rasterio as rio
from scipy import ndimage as ndi

BASE = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(BASE/'south36'), str(BASE.parent)]
import strips
from register import samples, project, STRIPS


def fit(work):
    E,N=np.meshgrid(np.arange(1790,2481,2.),np.arange(140,-490,-2.))
    def raw(e,n):
        with rio.open(work.parent.parent/'south/arctic2.tif') as src:
            return ndi.map_coordinates(src.read(1),project(src,e,n),order=1,cval=np.nan)-64.6221466
    source=raw(E,N).astype(float)
    smooth=ndi.gaussian_filter(source,1)
    gy,gx=np.gradient(smooth,2)
    # registration uses flanks of buildings, rough coastline. No shift on the target.
    results={}
    fields=[]
    for name in STRIPS:
        read=samples(work,name,E,N)
        p=np.zeros(3)
        for j in range(9):
            dz=read(p,1)-source
            ok=np.isfinite(dz)&(source>2)&(source<65)&(np.hypot(gx,gy)<.94)
            if ok.sum()<4000: break
            good=ok&(np.abs(dz-np.median(dz[ok]))<6)
            J=np.array([gx[good],-gy[good],np.ones(good.sum())]).T
            error=dz[good]
            factor=1./np.sqrt(1+(error/1.1)**2)
            p+=np.clip(np.linalg.lstsq(J*factor[:,None],error*factor,rcond=None)[0],[-1.5,-1.5,-120],[1.5,1.5,120])
        if ok.sum()<4000: print(name,'skip',ok.sum());continue
        est=read(p,1)
        observed=(E>=1950)&(E<2260)&(N>=-245)&(N<52)&np.isfinite(est)
        m=np.median(abs(est-source)[observed])
        print(name,np.round(p,3),observed.sum(),round(float(m),3))
        if m>.98 or abs(p[0])>12 or abs(p[1])>12:continue
        results[name]=[p.tolist(),int(observed.sum()),float(m)]
        fields.append(est)
    np.savez(work/'registered.npz',stack=np.stack(fields),pgc=source)
    (work/'stats.json').write_text(json.dumps(results,indent=2)+'\n')


if __name__ == '__main__':
    work = Path(sys.argv[1]).resolve()/'stereo'
    work.mkdir(parents=True, exist_ok=True)
    strips.WINDOW = (1560, -630, 2760, 260)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(strips.download, [(work, key, c) for key in STRIPS
                                       for c in ('dem', 'bitmask', 'matchtag')]))
    fit(work)
