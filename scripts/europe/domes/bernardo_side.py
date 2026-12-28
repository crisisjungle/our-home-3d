"""Check the older side and axial photographs of Santissimo Nome di Maria.

Use only hand-picked numeric features from Annas Rom Guide. No photograph,
crop, colour sample or texture from these copyrighted references is shipped.
The oblique view constrains the central disk but not its hidden edge. The
two short-focal-length pictures have no known EXIF, scale or correction
history. Include vertical image shift and bound the camera to the church.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.optimize import least_squares
from bernardo import pair, pinhole, camera_axes

HERE=Path(__file__).resolve().parent
BASE='https://www.annasromguide.dk/fotosalfabet/fotoss/ssnomedimaria/'
PAGE='https://www.annasromguide.dk/sevaerdigheder/forumdalbygninger/forumdalfotos/ssnomedimariafotos.html'
# Same local axes as Bernardo. The wide outer arches retain appreciable
# residuals and cannot be used to claim a measured scale for the building.
side=([[3.34,6.95,0,164,168],[3.25,6.644,0,163,173],[3.31,6.399,0,163,177],[2.235,1.924,0,163,276]]+
 pair(3.068,6.139,2.033,118,205,184)+
 pair(3.068,1.052,2.033,118,207,296)+
 pair(3.25,5.614,1.041,140,186,193)+
 pair(3.31,5.375,.983,142,185,198)+
 pair(3.31,2.509,.983,142,184,260)+
 pair(2.42,1.447,1.387,132,194,287)+
 pair(2.026,1.124,1.328,133,194,295)+
 pair(.896,.776,1.324,131,199,305)+
 [[-.268,11.385,0,165,53],[-.37,12.51,0,164,29]]+
 pair(-.26,9.12,2.265,100,230,109)+
 pair(-.39,11.909,2.815,81,245,41)+
 pair(1.677,2.49,2.195,111,220,259))

# High altar in world coordinates.
axis=([[19.73,11.675,0,154,70],[19.73,13.04,0,154,30]]+
       pair(19.74,9.12,2.555,93,218,126)+
       pair(19.572,.838,2.925,64,244,315)+
       [[23.59,8.31,0,154,159],[23.59,7.708,0,154,171],[23.59,5.488,0,155,222]]+
       pair(23.349,4.702,.4265,146,164,236)+
       pair(23.349,3.431,.4265,146,164,257)+
       pair(23.55,6.055,1.458,124,188,209)+
       pair(23.55,2.219,1.458,122,189,284)+
       pair(20.467,1.239,.706,137,182,318)+
       pair(20.467,.348,.706,137,182,339))
# Foreground edge of the bronze-coloured floor disk. Two points on the
# upper flank, the rest on the lower arc on the foreground side.
edge=np.array([[119,387],[135,392],[152,395],[174,396],[225,393],[242,390],[260,385],[270,379],[270,372],[258,363]])

def pixels(q,marks):
    uv=pinhole(q[:7],marks,333,500)
    uv[:,1]+=q[7]
    return uv


def at(q,marks,value,coordinate=1):
    pts=np.asarray(marks,float)
    normal,up=camera_axes(q[:7])
    rays=(normal+((pts[:,:1]-166.5)*np.cross(normal,up)
                   -(pts[:,1:]-250-q[7])*up)/q[5])
    return q[:3]+rays*((value-q[coordinate])/rays[:,coordinate:coordinate+1])


def rms(xy):
    return round(float(np.sqrt(np.mean(np.sum(xy**2,axis=1)))),4)


def left():
    start=np.array([-15.,1.625,.154,.001,.07,355.,0,31,1.876])
    sigma=[1.067,.096,.43,.052,.121,64,.017,77,.35]
    p=np.asarray(side)
    weights=np.array([2.2]*20+[8.]*8)
    def residual(q):
        ground=at(q,edge,0)
        ground[:,0]+=7.81
        dist=np.linalg.norm(ground[:,[0,2]],axis=1)-q[-1]
        return np.r_[((pixels(q,p)-p[:,3:])/weights[:,None]).ravel(),
                     (q-start)/sigma,dist/.128]
    q=least_squares(residual,start,bounds=(
        [-15.12,1.36,-.89,-.14,-.09,200,-.033,-142,1.27],
        [-12.54,1.8,.89,.14,.33,530,.033,168,1.96])).x
    return q,pixels(q,p)-p[:,3:]


def high_altar():
    start=np.array([4.82,1.661,.21,0,.257,404,.0,-44,1.54])
    sigma=[1.13,.092,.33,.045,.153,55,.013,57,.277]
    p=np.asarray(axis)
    def residual(q):
        r=q[-1]
        centre=np.array([[12.41,0,-r,94,379],[12.41,0,r,234,379],
                         [12.41-r,0,0,164,397],[12.41+r,0,0,166,365]])
        return np.r_[((pixels(q,p)-p[:,3:])/3.9).ravel(),(q-start)/sigma,
                     ((pixels(q,centre)-centre[:,3:])/4.435).ravel()]
    q=least_squares(residual,start).x
    return q,pixels(q,p)-p[:,3:]


def panel_displacement(r):
    """Movement relative to the former model in the original 1704 × 2272
    photograph. These are model vertices, not an independent photo residual.
    """
    ancient=json.loads((HERE/'roman_floor.json').read_text())
    station=next(row for row in json.loads((HERE/'roman_stations.json').read_text()) if row['key']=='nomein_0')
    x,y,z,X,Y,Z,F=station['camera']
    a=np.arctan2(Z-z,X-x)
    p=np.arctan2(Y-y,np.hypot(X-x,Z-z))
    q=np.array([x,y,z,a,p,1136/np.tan(np.deg2rad(F/2)),0.])
    end=ancient['edge'][0][0]
    delta=12.41+r+.034-end
    rows=[]
    for row in ancient['edge']+ancient['centre']+ancient['scroll']:
        rows.extend([[row[0],0,w] for w in row[1:]])
    orig=np.asarray(rows,float)
    change=orig.copy()
    local=np.maximum(0,np.sqrt(np.maximum(0,(r+.034)**2-orig[:,2]**2))+12.41-end)
    change[:,0]+=local*np.maximum(0,1-(orig[:,0]-end)/1.14)**2
    err=np.linalg.norm(pinhole(q,orig,1704,2272)-pinhole(q,change,1704,2272),axis=1)
    return dict(station=station['key'],samples=len(err),frame=ancient['frame'],
                maxRaise=round(delta,3),pixelMovementRms=round(float(np.sqrt(np.mean(err**2))),4),
                maxPixelMovement=round(float(np.max(err)),4))


def measure():
    q,err=left()
    t,check=high_altar()
    # The upper front edge of the opposite pavement is behind the pew.
    # Align the two visible sides; close the almost hidden foreground
    # corners about the middle. Their continuation is an estimate.
    floor=at(q,[[161,409],[263,407],[303,478],[125,478]],0)
    floor[:,0]+=7.81
    limits=(-np.mean(floor[:2,0]),-np.mean(floor[2:,0]))
    bases=at(q,[[68,318],[102,318],[88,263],[229,319],[271,319],[251,252]],-1.11,0)
    heights=at(q,[[164,y] for y in [112,129,142,152,159]],3.36,0)
    radius=round((q[-1]+t[-1])/2,2)
    return dict(page=PAGE,credit='Leif og Anne-Birgitte Larsson, Annas Rom Guide',
        use='numeric reference only',size=[333,500],
        side=dict(source=BASE+'ssnmmidtvside073148.jpg',marks=len(err),
            rmsPx=rms(err),altarRmsPx=rms(err[:20]),outerRmsPx=rms(err[20:]),
            cameraParameters=q[:-1].round(5).tolist(),diskRadius=round(q[-1],4)),
        axial=dict(source=BASE+'ssnmhoejalterc073149.jpg',marks=len(check),
            rmsPx=rms(check),cameraParameters=t[:-1].round(5).tolist(),diskRadius=round(t[-1],4)),
        confessionalTops=bases[[2,5],1].round(2).tolist(),
        upperReference=heights[:,1].round(2).tolist(),
        pavementLimits=np.round(limits,2).tolist(),diskRadius=radius,
        thresholdCheck=panel_displacement(radius))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true')
    args=parser.parse_args()
    data=measure()
    dest=HERE/'bernardo_side.json'
    if args.write:
        dest.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    elif data!=json.loads(dest.read_text()):
        raise ValueError('Review the control marks and ground scale.')
    for k in ['side','axial']:
        print(k,data[k]['marks'],data[k]['rmsPx'],'px',data[k]['diskRadius'],'m')
    print(data['thresholdCheck'])
    print(data['confessionalTops'],data['upperReference'],data['pavementLimits'],data['diskRadius'])
