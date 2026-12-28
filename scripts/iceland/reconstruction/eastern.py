"""East face of Kirkjufell, metric guide to exposed beds and incisions.

The first six centre lines follow breaks identified in the long view
from Grundarfjörður and checked against the rectified #97 and #168.
Samples record Z, N in local metres after ray/ground intersection.
Disjoint outcrops are bounded in northing. No source pixels are stored.
Widths, notch depths, interpolation and isolated rock fragments are
modelling choices. Keep the surveyed profile and crest at the boundary.
"""
import numpy as np
from albedo import ramp

CHUTES=[
    (11.,5.3,[(110,1400),(172,1389),(237,1392),(291,1397),(333,1392),(406,1396),(450,1397)]),
    (6.,4.5,[(98,1563),(154,1564),(220,1539),(276,1520),(323,1506),(386,1506),(456,1470)]),
    (7.,5.4,[(114,1632),(162,1615),(214,1593),(266,1591),(322,1580),(395,1567),(448,1535)]),
    (7.,4.6,[(92,1669),(169,1642),(233,1656),(273,1644),(317,1647),(365,1660),(418,1635)]),
    (10.,6.,[(86,1793),(120,1763),(154,1749),(216,1716),(266,1726),(338,1715),(407,1731)]),
    (9.,6.,[(83,1856),(129,1832),(167,1808),(222,1782),(283,1772),(357,1767),(404,1756)])]
# Midpoint, thickness, relief, and bounds along the face.
BEDS=[
    (426.,3.6,.38,1368.,1788.), (411.4,3.2,.64,1305.,1885.),
    (401.5,8.7,1.,1288.,1907.),(393.7,2.7,.49,1380.,1824.),
    (383.4,4.8,.86,1264.,1669.),(372.2,4.9,.9,1250.,1866.),
    (355.,3.3,.47,1212.,1732.),(347.,3.,.45,1182.,1681.),
    (324.4,11.5,1.,1150.,1920.),(305.9,6.9,.95,1176.,1909.),
    (291.8,3.2,.59,1153.,1768.),(269.,3.1,.53,1142.,1697.),
    (256.,5.8,.87,1230.,1885.),(244.,3.7,.57,1284.,1789.),
    (234.9,5.3,.93,1136.,1878.),(228.,2.2,.51,1122.,1754.),
    (218.3,6.9,.85,1214.,1914.),(198.,5.3,.65,1591.,1884.),
    (190.4,3.4,.66,1379.,1452.),(180.5,3.,.49,1369.,1447.),
    (176.,6.1,.67,1454.,1544.),(177.,3.6,.51,1550.,1626.),
    (163.2,3.2,.64,1724.,1794.),(119.,5.1,.64,1711.,1760.),
    (123.2,5.,.59,1852.,1908.)]

def ramped(n,l,r,w=12.):
    return ramp(l-w,l+w,n)*ramp(r+w,r-w,n)

def eastern(G,step,regular):
    from terraces import grain,blur
    E,N,Z=G.transpose(2,0,1)
    dn,de=np.gradient(blur(Z,6./step),step)
    area=(ramp(233.,318.,E)*ramp(1109.,1295.,N)*ramp(1957.,1899.,N)
          *ramp(448.,422.,Z)*ramp(82.,116.,Z)*ramp(604.,574.,E)
          *ramp(.04,.49,-de))
    # Preserve broad shape, reducing the aliasing of oblique scan rows.
    z=Z+.55*(blur(Z,1.83/step)-Z)
    wave=grain(Z.shape,3.1/step,295)
    cracks=grain(Z.shape,.75/step,263)
    fold=grain(Z.shape,12./step,432)
    cut=np.zeros_like(Z)
    for i,(width,depth,nodes) in enumerate(CHUTES):
        a,b=np.array(nodes).T
        # Use a smoother vertical reference to avoid a feedback loop
        # between scarps and the curved trace of a watercourse.
        centre=np.interp(z,a,b).astype('f')
        offset=N-centre-.34*wave-.49*fold
        d=offset/(width*(.82+.18*np.sin(.113*E+.049*N+i))+.15*wave)
        groove=np.exp(-.51*d*d)*ramped(z,a[0],a[-1],19.)
        cut=np.maximum(cut,groove*(.94-.18*np.tanh(d))*depth)
    t=blur(z,.83/step)
    # Where water leaves the ledges the gully becomes shallow. In the
    # broad throat the bed is discontinuous, not a dark vertical stripe.
    erode=.86+.34*np.tanh(.62*fold+.35*wave+.75*np.cos(.061*Z-.025*N))
    notch=np.clip(cut*erode*(.29+.57*ramp(121.,242.,Z)+.15*np.clip(-de,0,1.4))-.35,.0,6.6)
    ref=t-notch
    split=.45*wave+.18*cracks+.34*fold
    fault=.0056*(E-340.)-.0031*(N-1550.)+split
    def groups():
        for k,(mid,width,gain,l,r) in enumerate(BEDS):
            undulation=.56*np.sin(.092*N+.71*k)+.33*np.cos(.141*N-.53*k)
            variation=.68*fold+.43*wave+.51*np.cos(.071*N+3.*k)
            exposure=1.-.79*ramp(.31,1.4,variation)
            if width<5.:exposure*=.87-.38*ramp(-.6,1.5,variation-.6*wave)
            yield (mid+fault+undulation,width,gain*exposure*ramped(N,l,r))
        # The low lip has two isolated steps. Its upper edge rises
        # northwards by about 15 m. The slope resumes between the two.
        yield (141.+np.clip(.054*(N-1670.),0.,7.2)+split,18.9,ramped(N,1665.,1804.,10.))
        yield (150.5+np.clip(.19*(N-1833.),-4.,3.1)+split,22.3,ramped(N,1827.,1881.,9.))
        yield (149.+split,9.2,.9*ramped(N,1911.,1945.,8.))
    delta=np.zeros_like(Z)
    for mid,width,gain in groups():
        d=ref-mid
        q=d/(width+.3)
        # Compress into a cliff. Its long shoulders are part of the
        # adjacent sloping bench. Keeping both avoids horizontal steps.
        peak=.483*width*gain*np.exp(-.81*q*q)
        delta+=peak*d/np.sqrt(d*d+(.062*width+.085)**2)
    sharp=.086*cracks+.052*wave+.033*grain(Z.shape,.41/step,2042)
    dz=np.clip(ref+delta+.23*(Z-t)+sharp-Z,-10.66,10.64)
    dz=regular+(dz-regular)*area
    # Cover is measured at the displaced positions. Interpolating in
    # Z rather than by slope alone leaves moss between the thin seams.
    real=Z+dz
    contact=np.zeros_like(Z)
    for mid,width,gain in groups():
        edge=abs(real-mid)-.5*width
        contact=np.maximum(contact,gain*ramp(1.14,-.59,edge))
    contact*=.87+.083*wave+.09*fold+.061*cracks
    # Keep red for discontinuous basalt and green for the shaded cuts.
    W=area*ramp(250.,306.,E)
    field=np.stack([ramp(.04,.93,contact)*W,ramp(.1,5.6,notch)*W],2)
    return dz,np.uint8(np.rint(255.*field))

