"""Channel incisions and bank joins for the game. These are modelled
surfaces, not surveyed bathymetry. Keep the outlet water level intact.
"""
import base64,json,zlib
import numpy as np
from geo import Ground,ROOT

def smooth(x):
    x=np.clip(x,0.,1.)
    return x*x*(3.-2.*x)

def shape(g):
    # Half-metre grid, on exactly the vertices of layer 3. The stream
    # under the upper basalt lip is only 60–90 cm wide.
    G=g.points(-6,93.25,-31,35.25,.5)[::-1].copy()
    E,N,Z=G.transpose(2,0,1)
    Y=Z.copy()
    def cut(h,amount):
        Y[:]-=amount*np.maximum(Y-h,0.)
    s=np.clip((E-4.18)/3.63,0.,1.)
    mid=4.51-1.13*smooth((s-.53)/.47)
    width=np.abs(N-mid)
    weight=smooth((E-3.63)/.52)*smooth((8.14-E)/.49)*smooth((.74-width)/.36)
    cut(19.22-.44*s*s,weight)
    Y-=.27*smooth((E+2.8)/.5)*smooth((2.-E)/.5)*smooth((.75-abs(N+7.3))/.35)
    # The falls photographs show the leftmost stream reaching the plunge
    # pool all the way down its face. Model a concave south bank rather
    # than continuing an inclined plane through the water column.
    v=-N-9.7
    taper=E+.588*N+2.5
    limit=10.99+.289*v+.225*np.maximum(-taper,0.)+.145*np.sin(1.03*E+.73*N)
    cut(np.maximum(10.54,limit),smooth((E-1.8)/1.93)*smooth((v+2.4)/2.2)
        *smooth((v+21.7)/3.)*smooth((18.7-v)/6.1)*smooth((E+.62*N+5.21)/2.4)*smooth((20.-E)/5.6))
    # The lower cascade has a broad pool, identified in both 83 and 84.
    # Taper the berm well before the two ground camera positions.
    curves=np.array([[64,-3.2],[66,-3.5],[69,-3.7],[73,-3.8],[76,-2.1],
                     [79,.3],[82,2.2],[85,4.8],[87,9.9],[90,18.]])
    bank=np.interp(E,*curves.T)
    shore=N-bank+.176*np.sin(E*1.63+.64*N)+.105*np.sin(E*4.21)
    incise=smooth((E-64.35)/2.12)*smooth((90.-E)/5.8)*smooth((shore+5.25)/3.82)*smooth((13.-N)/4.)
    sill=1.48+.41*np.cos(E*1.2+N*1.35)+3.23*smooth((.63-shore)/2.04)
    cut(sill,incise)
    # Let the grass meet the right-hand return, behind the stereo face.
    # The overhang in the observed wall must remain open at the pool.
    t=.57*(E-61.)+.82164*(N-18.)
    r=.82164*(E-61.)-.57*(N-18.)
    lip=smooth((t-3.08)/2.73)*smooth((11.76-t)/4.5)*smooth((r+6.54)/2.94)*smooth((1.98-r)/2.83)
    patch=6.07-.29*(t-6.78)-.24*r+.093*np.cos(N*2.85+E*1.53)+.079*np.sin(E*3.1-N*.61)
    Y+=np.maximum(patch-Y,0.)*lip
    unit=.04
    q=np.rint((Y-Z)/unit).clip(-127,127).astype('i1')
    assert not any(a.any() for a in [q[:,0],q[:,-1],q[0],q[-1]])
    print('Bank adjustment',np.count_nonzero(q),'vertices',np.percentile(Y-Z,[0.,100.]).round(3),'m')
    return dict(kind='scour',e=-6,n=35,nx=Z.shape[1],ny=Z.shape[0],pitch=.5,parent=3,
                unit=unit,offsets=base64.b64encode(zlib.compress(q.tobytes(),9)).decode())
if __name__=='__main__':
    config=ROOT/'web/iceland/detail.json'
    records=[x for x in json.loads(config.read_text()) if x['kind']!='scour']
    records.append(shape(Ground()))
    config.write_text(json.dumps(records,separators=(',',':'))+'\n')
