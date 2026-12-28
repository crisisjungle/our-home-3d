"""A low-tide sand spit and channel at the mouth of the Kirkjufellsá.

Edges digitised from the 2021 NATT survey in local ENU metres. The sloping
intertidal surface is an interpretation. It is not a bathymetric survey.
A second contiguous half-metre patch covers the eastern half of the spit.
"""
import base64,zlib,json
import numpy as np
from geo import Ground,ROOT
from banks import EDGES,smooth

# The photographed north shoal, wet channel and opposite grass edge.
NORTH=np.array(EDGES['north'][:-3]+[
 [100.4,43.1],[104.2,45.3],[112.3,47.8],[115.2,47.1],[118.6,44.3],[126,41.5],
 [134.6,39.9],[142,38.3],[148,38.6],[155.3,39.9],[160.8,41.7],[172.8,43.1],
 [182.5,45.9],[187,47.7],[192,50.6],[198.3,51.2],[207,51.6],[213,53.2],
 [218.9,54.6],[221.1,59.6],[221.8,65.9],[225.5,73.2],[236.5,84.5],
 [243,88.7],[252.7,89.9],[260.4,93.3],[267.1,93.1],[280,94.2],[296,86.]])
SOUTH=np.array(EDGES['south'][:-2]+[
 [111,30.6],[117.8,33.2],[120.1,33.7],[124.2,29.4],[138,30.2],[149,32.4],
 [157.3,34.5],[171.6,35.8],[180.7,36.4],[189,38.4],[198.7,41.1],
 [211.6,44.8],[219.3,45.3],[225.7,45.9],[230.1,45.2],[243.8,45.5],
 [249.1,42.9],[255,37.1],[261.7,31.1],[264.9,20.8],[266,14.2]])
GRASS=np.array([[76,34.3],[87,52.3],[94,53.6],[109,61.8],[131,72.4],
 [149,84.5],[160.9,88.9],[172.4,93.7],[183,96.8],[199.6,104.4],[213,107.9],[234,102.]])
# The grass on the southern bank ends BEFORE the gravel. The broad low
# shelf continues around the headland, and is exposed on the 2021 flight.
# Trace the outside, with a separate small, submerged gravel ridge beyond.
APRON=np.array([[189,38.4],[198.7,41.1],[207,43.7],[214,48.3],[221,52.3],
 [226.5,50.9],[230.6,51.8],[234.2,52.5],[236.6,56.6],[239.9,57.1],
 [242.7,56.9],[247.1,55.1],[250.3,52.8],[254.6,46.4],[257.4,40.5],
 [262.,35.7],[265.5,30.35],[267.7,25.1],[267.85,18.3],[266.1,12.9]])
def apron(e,n):
    # Use both branches at the rounded tip to avoid a straight cut at max e.
    lip=np.interp(e,*APRON[:-1].T)-n
    outer=np.interp(n,*APRON[10:][::-1,::-1].T)-e
    return np.minimum(lip,outer+.6*np.maximum(n-50.,0.))
def margins(E,N):
    return [np.interp(E,*section.T) for section in (NORTH,SOUTH,GRASS)]

def flats(ground):
    G=ground.points(64,320.1,0,120.1,.5)[::-1].copy()
    E,N,H=G.transpose(2,0,1)
    north,south,grass=margins(E,N)
    # A gentle cross-slope, drainage cuts, rough gravel in the west,
    # and progressively darker, smoother saturated silt towards the bay.
    r=.49*np.cos(E*.28+N*.668)+.27*np.sin(-.736*E+N*.288)+.24*np.cos(2.9*E+N*2.1)
    rip=.72*np.cos(.63*E-N+1.1*np.sin(E*.44))+.28*np.cos(1.4*N-.65*E)
    rough=.048*r+.019*rip
    NW=N-north+rough*3.
    SE=south-N+rough*3.3
    beach=smooth(202.,136.,E)
    rise=.135+beach*.291
    sand=rise*np.tanh(np.maximum(0.,NW)*.163)+rough+.023*smooth(148.,126.,E)
    sand+=.225*smooth(195.,123.,E)*smooth(grass-15.,grass+3.,N)
    sand-=.129*np.exp(-((N-grass+2.48+.67*r)**2)/7.2)
    # A channel just below the tide line. The river ribbon meets a common
    # sea plane around E94, with no extra shelf underneath the water.
    bed=-.28-.32*smooth(0.,6.,np.minimum(-NW,-SE))+.041*r
    shore=bed+(sand-bed)*smooth(-.54,.04,NW)
    bank=np.maximum(.02+.091*SE+.051*r,H)
    shore+=smooth(-.67,.074,SE)*(bank-shore)
    fade=smooth(85.,106.,E)*smooth(283.,233.,E)*smooth(grass+4.5,grass-2.,N)
    fade*=smooth(-5.8,-1.43,SE*-1.)*smooth(117.,108.,N)*smooth(14.,21.,N)
    # Do not erase the graded pedestrian trail along the north rim.
    fade*=1.-smooth(98.,112.,E)*smooth(grass-1.4,grass+.33,N)
    Y=H+(shore-H)*fade
    # The north fan trails off underwater. The previous surface stopped
    # abruptly where the parent DEM descends to the coarse seabed.
    f=smooth(212.,222.,E)*smooth(283.,254.,E)*smooth(116.,109.,N)
    fan=.126*np.tanh(.49*NW)+rough-.077*np.sin(.327*N-.220*E+1.73*r)
    fan-=.5*smooth(1.15,-1.7,NW)+.26*smooth(241.,266.,E)
    sandEdge=smooth(-6.,-1.,NW)*smooth(2.36,.78,H)
    Y+=f*sandEdge*(fan-Y)
    # Slope from grass down to shingle, and relate the visible and optical
    # water edges to the same signed distance. No detached elliptical mesh.
    d=apron(E,N)+rough*4.6
    se=np.minimum(south-N,258.-E+.44*(32.-N))
    crown=smooth(-1.27,2.88,se+.28*r)
    shoulder=.15*np.tanh(d*.86)+rough*1.53+.044*np.sin(.81*N-.31*E+r)
    shelf=shoulder-.37*smooth(.12,-2.7,d)-.43*smooth(-.72,-7.1,d)
    shelf+=crown*np.maximum(.0,H-shelf)
    w=smooth(202.,223.,E)*smooth(16.,26.,N)*smooth(-10.,-3.4,d)*smooth(7.,1.5,se)
    Y+=w*(shelf-Y)
    # Scattered shoals, just below the tidal surface. Keep a clear
    # channel down the centre like the photographed low-tide reach.
    arc=N-67.-.39*(E-248.)
    ridge=.93*((E-248.)/15.)**2+((arc+.64*r)/7.6)**2
    Y+=smooth(1.84,.49,ridge)*np.maximum(0.,.073+rough*1.38-.14*ridge-Y)
    # The surveyed path and the high edge of the gravel bar meet. A
    # second watercourse here would be an artefact of the old shoreline.
    blend=smooth(78.,85.,E)*smooth(251.,226.,E)*smooth(115.,110.,N)
    link=blend*smooth(7.,2.5,abs(N-grass))*smooth(2.,5.,NW)
    target=.25+rough+smooth(grass-3.,grass+4.,N)*.68
    Y+=link*np.maximum(0.,target-Y)
    unit=.037
    change=np.rint((Y-H)/unit)
    assert np.max(abs(change))<=127
    assert not any(a.any() for a in [change[:,0],change[:,-1],change[0],change[-1]])
    old=H>0
    new=H+change*unit>0
    print('Intertidal',np.count_nonzero(change),'nonzero, newly emerged',round(np.count_nonzero(new&~old)*.25,1),'m²')
    # The first column in the east patch and the last column in the west
    # must contain the very same offsets on top of the shared datum.
    result=[]
    split=int((204-64)*2)
    for kind,data,e,parent in [('spit',change[:,:split+1],64,3),('inlet',change[:,split:],204,2)]:
        result.append(dict(kind=kind,e=e,n=120,nx=data.shape[1],ny=data.shape[0],pitch=.5,parent=parent,
           unit=unit,offsets=base64.b64encode(zlib.compress(data.astype('i1').tobytes(),9)).decode()))
    return result

def apply(records):
    names=('escarpment','crown','foothills','myrarhyrna')
    tail=[d for d in records if d['kind'] in names]
    records=[d for d in records if d['kind'] not in ('spit','inlet',*names)]
    g=Ground()
    g.details(records)
    return records+flats(g)+tail
if __name__=='__main__':
    path=ROOT/'web/iceland/detail.json'
    path.write_text(json.dumps(apply(json.loads(path.read_text())),separators=(',',':'))+'\n')
