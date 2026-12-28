"""Re-estimate cameras from opposing views, the gallery and film landmarks.

Inputs use the preview coordinates in each camera record,
before any texture extraction. The video was inspected in the player, with
only screen coordinates (never its pixels) used as a third comparison.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
SPANS=[12.76,21.26,29.76,38.26]
CROSSING=48.5
GALLERY='https://commons.wikimedia.org/wiki/File:Prag-6490-Kleinseitner_Niklaskirche-Baenke_von_oben-2008-gje.jpg'
OBLIQUE='https://commons.wikimedia.org/wiki/File:Lascar_St._Nicolas_Cathedral_(4504593312).jpg'
EAST='https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Innenraum_1.jpg'
WEST='https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Innenraum_2.jpg'
FILM='https://www.youtube.com/watch?v=RAsr1oSROjA'


def project(x,y,z,c,w,h,r=1):
    ex,ey,ez,f,tilt,yaw,roll=c
    co,si=np.cos,np.sin
    x=r*(np.asarray(x)-ex)
    y=np.asarray(y)-ey
    z=r*(np.asarray(z)-ez)
    a=co(yaw)*x+si(yaw)*z
    u=-si(yaw)*x+co(yaw)*z
    d=si(tilt)*y+co(tilt)*a
    v=-si(tilt)*a+co(tilt)*y
    return np.stack((w/2+f*(u*co(roll)+v*si(roll))/d,
                     h/2-f*(v*co(roll)-u*si(roll))/d),-1)


def cameras():
    # Matched corners at the junctions between stipes, gilded capitals and
    # the rose-coloured dado. Only the face oriented towards this camera is
    # marked. End columns are rectangular and nearer the centre line.
    result=[]
    def supports(i,r,pairs):
        z=7.19 if i in (1,2) else 6.68
        x=SPANS[i]-r*.72
        for y,points in pairs:
            for sign,uv in zip((-1,1),points):
                yield [x,y,sign*z,*uv]
    front=[
        *supports(1,1,[(12.38,[(219,134),(1041,136)]),(2.6,[(156,660),(1100,664)]),
                        (2.14,[(146,702),(1119,703)])]),
        *supports(2,1,[(12.38,[(354,333),(916,333)]),(2.6,[(330,688),(940,688)]),
                        (2.14,[(328,716),(941,717)])]),
        *supports(3,1,[(12.38,[(449,427),(827,431)]),(2.6,[(438,707),(839,709)])]),
        [38.68,24,0,644,174],[57,26.82,0,645,319],[57,31.35,0,645,255],
        [62.12,18.64,0,644,473],[61,14.02,0,641,532],[61,2,0,641,734],
    ]
    reverse=[
        *supports(2,-1,[(12.38,[(891,423),(65,416)]),(2.6,[(955,985),(8,991)])]),
        *supports(1,-1,[(12.38,[(779,592),(178,586)]),(2.6,[(809,993),(125,989)]),
                         (2.14,[(811,1022),(123,1025)])]),
        *supports(0,-1,[(12.38,[(679,698),(245,689)]),(2.6,[(696,1003),(235,998)])]),
        [12.2,24,0,472,375],[3,0,0,464,1092],[3,19,0,472,555],
    ]
    video=[
        *supports(1,1,[(2.14,[(90,390),(1014,390)])]),
        *supports(2,1,[(2.14,[(250,399),(842,399)])]),
        [37.5,6.1,-6.14,358,316],[37.8,8.8,6.42,731,230],
        [61,9.45,0,551,304],[61,2,0,552,426],
    ]
    # The very wide Lascar photograph is an independent consistency
    # check on the western opening, candle tray and paired bench fronts.
    # Camera fitting uses only the nave, leaving the opening unused.
    oblique=[
        [11.8,2.6,-6.36,357,501],[11.8,2.14,-6.36,360,560],[11.8,.02,-6.36,368,700],
        [20.5,12.38,-7.19,595,265],[20.5,12.38,7.19,1031,212],
        [20.5,2.6,-7.19,555,535],[20.5,2.6,7.19,1117,512],
        [20.5,.02,-7.19,551,606],[20.5,.02,7.19,1124,621],
        [29.1,12.38,-7.19,674,326],[29.1,12.38,7.19,963,320],
        [29.1,2.6,-7.19,668,550],[29.1,2.6,7.19,968,543],
        [29.1,.02,-7.19,664,593],[29.1,.02,7.19,981,598],
        [38.33,24,0,786,200],[61.9,18.4,0,825,410],
        [12.74,.12,-3.73,469,715],[12.74,.12,-1.23,637,720],
        [12.74,.92,-3.73,471,625],[12.74,.92,-1.23,639,631],
        [12.74,.92,1.23,849,639],[12.74,.92,3.73,1134,642],
        [12.74,.12,1.23,863,766],[12.74,.12,3.73,1151,760]
    ]
    # The south row of windows is measured in Eichmann's elevated view.
    # The pew blocks have since been repositioned, so their corners are
    # intentionally omitted as permanent control points.
    gallery=[
        [25.51,4.055,13.58,459,163],[25.51,7.769,13.58,456,38],[25.51,8.899,13.58,456,2],
        [34.01,4.055,13.58,180,172],[17.01,4.055,13.58,733,165],
        [34.01,7.769,13.58,158,52],[17.01,7.769,13.58,752,46],
        [21.26,.04,6.58,633,408],[29.76,.04,6.58,281,409],
        [21.26,2.6,6.58,635,315],[29.76,2.6,6.58,272,322],
        [21.26,5.67,6.21,650,207],[29.76,5.79,6.21,260,207],
        [21.26,2.16,6.48,638,334],[29.76,2.16,6.48,277,338],
        [12.76,.14,6.0,918,406],
    ]
    # Eichmann's gallery fixes the two visible banks' free ends. Solve
    # the Lascar camera and one common offset with the gallery fixed,
    # using the first bank in the doorway photograph and the other two
    # in the gallery photograph. No individual pew is allowed to drift.
    upper=np.array(gallery,dtype=float)
    def gallery_residual(c):
        err=project(*upper[:,:3].T,c,960,640)-upper[:,3:]
        return np.r_[err.reshape(-1),(c[1]-12.11)*26,(c[2]+7.865)*112,c[6]*130]
    start=[25.04,12.08,-7.94,740,-.54,1.558,0.]
    gc=least_squares(gallery_residual,start,loss='soft_l1',f_scale=3).x
    benches=np.array([
        [34.98,.12,1.23,110,578],[29.05,.12,1.23,400,585],
        [26.45,.12,1.23,521,585],[18.42,.12,1.23,918,581],
        [34.98,.92,4.62,156,431],[29.05,.92,4.62,401,433],
        [26.45,.92,4.62,515,432],[18.42,.92,4.62,851,431],
    ])
    def bench_error(offset):
        x,y,z=benches[:,:3].T
        return project(x+offset,y,z,gc,960,640)-benches[:,3:]
    def adjust(c):
        seats=np.array(oblique,dtype=float)
        seats[17:,0]+=c[-1]
        raw=project(*seats[:,:3].T,c[:-1],1280,850)-seats[:,3:]
        return np.r_[raw.reshape(-1),(c[1]-1.53)*25,c[6]*187,bench_error(c[-1]).reshape(-1)*.85]
    solve=least_squares(adjust,[6.75,1.68,.15,566,.264,-.31,.014,0.],loss='soft_l1',f_scale=9)
    off=round(solve.x[-1],3)
    for point in oblique[17:]:
        point[0]=round(point[0]+off,3)
    def bench_rms(dx):
        return round(float(np.sqrt(np.mean(np.sum(bench_error(dx)**2,axis=1)))),3)
    furniture=dict(offsetMetres=off,priorCorners=benches.tolist(),beforeRmsPx=bench_rms(0.),
                   fittedRmsPx=bench_rms(off),note='Shared X shift at the six pew banks, north gallery camera fixed.')
    for tag,url,w,h,face,points,seed in (
        ('entrance',EAST,1280,960,1,front,[6.56,1.66,.32,895,.284,-.013,.004]),
        ('organ',WEST,960,1280,-1,reverse,[48.35,1.73,.4,1150,.32,.02,.003]),
        ('walk-00m52s',FILM+'&t=52s',1096,616,1,video,[5.91,1.5,0,957,.125,0,0]),
        ('from-south-bank',OBLIQUE,1280,850,1,oblique,solve.x[:-1]),
        ('north-gallery',GALLERY,960,640,1,gallery,start),
    ):
        q=np.array(points,dtype=float)
        def residual(c):
            return project(*q[:,:3].T,c,w,h,face)-q[:,3:]
        def objective(c):
            if tag=='north-gallery':
                return gallery_residual(c)
            if tag=='from-south-bank':
                return np.r_[residual(c).reshape(-1),(c[1]-1.53)*25,c[6]*187]
            return np.r_[residual(c).reshape(-1),(c[1]-1.63)*20,c[5]*115,c[6]*255,
                         (c[3]-seed[3])*.045,(c[0]-seed[0])*1.5]
        c=least_squares(objective,seed,loss='soft_l1',f_scale={'from-south-bank':9,'north-gallery':3}.get(tag,6)).x
        error=np.linalg.norm(residual(c),axis=1)
        dx=face*np.cos(c[5])
        dz=face*np.sin(c[5])
        eye=c[:3]
        target=eye+np.array([dx,np.tan(c[4]),dz])*24
        row=dict(id=tag,url=url,frame=[w,h],eye=eye.round(4).tolist(),
                 target=target.round(4).tolist(),fov=round(float(np.degrees(2*np.arctan(h/(2*c[3])))),5),
                 camera=c.round(7).tolist(),controls=points,
                 rmsPx=round(float(np.mean(error**2)**.5),3),
                 medianPx=round(float(np.median(error)),3),maxPx=round(float(error.max()),3))
        result.append(row)
    return result,furniture


if __name__=='__main__':
    data,furniture=cameras()
    for row in data:
        print(row['id'],row['eye'],row['target'],row['fov'],row['rmsPx'])
    controls=dict(
        frame='X east from centre west portal, Y from nave floor, Z south, metres',
        stations=SPANS,domeAxis=CROSSING,portalXZ=[-625.27,-163.36],externalDrumDiameter=20,
        internalDrumDiameter=17,insideLantern=57,arch=24,vaultSpan=17,vaultRise=10,
        artPlan='https://www.la-vie-au-grand-art.com/medias/files/st-nicolas-prague.pdf#page=6',
        plan='https://dspace.cuni.cz/bitstream/handle/20.500.11956/73564/130174103.pdf?sequence=1#page=49',
        section='https://www.research-collection.ethz.ch/server/api/core/bitstreams/28b021f4-7121-4f31-8e4d-5d729bdff5db/content#page=72',
        filmNotes={
            '00:52':'Pulpit on north pier, cross to south. Measurements below from player view, upper strip partly obscured.',
            '00:58':'Eastward tilt. Arches and drum seen over altar.',
            '01:18':'Kracker, western edge and simulated architectural mouldings.',
            '01:59':'Side chapel with paired gold figures.',
            '02:14':'Pale sculpture beneath a diagonal pilaster.',
            '06:42':'Conch and lunette above the side opening.',
            '11:13':'Gilded console above the west gallery.',
            '11:43-11:53':'South chapel windows, cross-aisles, two wooden benches per side chapel in this film.',
            '12:02-12:14':'East and central figures across the nave painting.'},
        method='Fitted, not held-out. Coordinates x,y,z,u,v. The film frame is approximate. No redistribution of film pixels.',
        movablePews=furniture,views=data)
    (HERE/'nicholas_registered.json').write_text(json.dumps(controls,ensure_ascii=False,indent=1)+'\n')
