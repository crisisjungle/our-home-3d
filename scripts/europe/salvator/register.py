"""Register the Klementinum façade in the Prague local metre system.

Height is absolute scene Y. Local U points right looking from the bridge,
depth D points toward the square. March 2019 tower views share a camera
area, but differ in lens, crop and camera direction. Each retains its own
intrinsics. Coordinates come from the listed image widths in pixels.
"""
import argparse
import json
from math import pi,atan2
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
RAD=pi/180

# Mean and tolerance. Heights and horizontal limits use 2023 IPR points.
# Spring widths are estimates from photographs, with looser priors.
STATIONS={
 'x':(220.81,.061),'z':(38.34,.085),'angle':(.52,.25),
 'rear':(.59,.112),'front':(3.88,.088),'foot':(6.992,.023),
 'span':(10.91,.178),'outer':(9.36,.221),'inner':(5.85,.194),'centre':(3.03,.16),
 'spring':(13.13,.25),'crown':(16.15,.238),'wing':(14.94,.242),
 'base':(8.59,.134),'frieze':(16.69,.163),'cornice':(18.153,.093),
 'railing':(19.81,.086),'top':(22.211,.081),'urn':(21.302,.15),
 'flank':(9.861,.159),'outerSaint':(4.962,.16),'innerSaint':(3.653,.16),
 'apex':(13.267,.171),'lintel':(11.044,.15),
 'gate':(1.256,.093),'door':(9.891,.183),'sideGate':(.845,.093),'doorAxis':(7.785,.168),
 'pediment':(28.52,.132),'roof':(31.922,.183),'height':(35.506,.082),
 'gable':(5.881,.149),'evangel':(5.146,.156),'second':(3.956,.135),
 'outerTop':(32.52,.1),'innerTop':(33.297,.117),'jesuit':(26.981,.131),
 'jesuitX':(10.188,.166),'slope':(24.661,.165),'ledge':(23.136,.169),
 'mary':(25.207,.21),'baldachin':(27.411,.114),
}
LAND={
 'towerN':(280.82,50.092,32.411),'towerS':(280.288,50.103,48.673),
 'onionN':(280.632,35.75,32.596),'onionS':(280.201,35.75,48.664),
 'cupTip':(259.336,43.075,40.112),'cupGold':(259.336,40.778,40.112),
 'cupN':(257.271,34.432,33.826),'cupS':(256.673,34.432,46.142),
}


def world(g,u,y,d):
    a=RAD*g['angle'];c=np.cos(a);s=np.sin(a)
    return [g['x']-s*u-c*d,y,g['z']+c*u-s*d]


def stations(g):
    out=dict(LAND)
    col,wall=g['front'],g['rear']
    def point(key,u,y,d):out[key]=world(g,u,y,d)
    def pair(key,x,y,d):
        point(key+'L',-x,y,d);point(key+'R',x,y,d)
    pair('foot',g['span']+.148,g['foot'],col+.291)
    pair('base',g['span']+.148,g['base'],col+.291)
    pair('clear',g['centre']-.09,g['foot'],col-.25)
    pair('side',g['inner']+.081,g['foot'],col-.25)
    pair('extent',g['outer']-.083,g['foot'],col-.25)
    pair('spring',g['centre'],g['spring'],col-.256)
    pair('inner',g['inner'],g['spring'],col-.255)
    pair('outer',g['outer'],g['spring'],col-.245)
    pair('arch',(g['inner']+g['outer'])*.5,g['wing'],col-.306)
    point('centre',0,g['crown'],col-.247)
    pair('frieze',g['span']+.15,g['frieze'],col+.015)
    pair('cornice',g['span']+.552,g['cornice'],col+.495)
    point('dentil',0,g['cornice'],col+.495)
    pair('railing',g['span']+.043,g['railing'],col+.152)
    point('handrail',0,g['railing'],col+.152)
    for k,dim in [('father','flank'),('doctor','outerSaint'),('bishop','innerSaint')]:
        pair(k,g[dim],g['top'],col)
    # The figure wearing a low circular halo falls below the mitres.
    point('doctorR',g['outerSaint'],g['top']-.26,col)
    point('urn',0,g['urn'],col)
    pair('gate',g['gate'],g['foot']+.122,.77)
    point('door',0,g['door']+g['gate'],.77)
    pair('sideDoor',g['doorAxis'],g['lintel'],.758)
    point('pediment',0,g['apex'],1.072)
    point('ledge',0,g['ledge'],1.358)
    point('mary',0,g['mary'],1.217)
    point('niche',0,g['baldachin'],1.172)
    pair('jesuit',g['jesuitX'],g['jesuit'],wall-.17)
    pair('slope',g['jesuitX'],g['slope'],wall+.117)
    pair('eave',g['gable'],g['pediment'],wall+.518)
    pair('evangel',g['evangel'],g['outerTop'],wall-.044)
    pair('second',g['second'],g['innerTop'],wall-.03)
    point('ridge',0,g['roof'],wall+.496)
    point('top',0,g['height'],wall)
    return out


# Eye X,Y,Z, azimuth and elevation in degrees around the eastward
# direction, optical tilt, focal pixels. L/R follow the west elevation.
VIEWS={
 'ks85L':([960,1194],[158.0,25.3,36.42,.49,-11.,.25,1587],
    [1.3,1.15,1.75,3,5,.9,162],{
    'towerN':(337,230),'towerS':(551,233),'cupTip':(450,267),
    'top':(455,282),'ridge':(455,381),
    'evangelL':(316,368),'secondL':(361,349),'secondR':(556,352),'evangelR':(585,372),
    'eaveL':(292,466),'eaveR':(615,468),
    'jesuitL':(195,515),'jesuitR':(709,517),'slopeL':(194,581),'slopeR':(708,578),
    'ledge':(453,621),'mary':(453,558),'niche':(454,495),
    'fatherL':(180,632),'doctorL':(319,635),'bishopL':(359,631),
    'bishopR':(552,632),'doctorR':(594,644),'fatherR':(725,633),
    'urn':(453,670),'railingL':(148,703),'railingR':(746,704),'handrail':(453,704),
    'corniceL':(137,751),'corniceR':(766,752),'dentil':(451,754),
    'friezeL':(151,797),'friezeR':(750,798),
    'outerL':(200,881),'innerL':(293,880),'springL':(372,880),
    'springR':(540,879),'innerR':(618,881),'outerR':(715,883),
    'archL':(248,837),'centre':(453,800),'archR':(662,839),
    'pediment':(452,873),'door':(451,927),'sideDoorL':(249,935),'sideDoorR':(656,935),
    'gateL':(419,1040),'gateR':(484,1041),
    'baseL':(153,1022),'baseR':(747,1024),'footL':(150,1073),'footR':(749,1071),
    'extentL':(197,1072),'sideL':(291,1071),'clearL':(370,1071),'clearR':(541,1071),'sideR':(619,1072),
 }),
 'ks83L':([1200,800],[158.06,38.45,36.66,-.3,-9.,.25,961],
    [1.13,1.15,1.82,3,4,.75,86],{
    'towerN':(541,164),'towerS':(670,165),'cupTip':(609,213),'cupGold':(609,235),
    'onionN':(539,288),'onionS':(671,288),'cupN':(552,304),'cupS':(663,304),
    'top':(613,315),'ridge':(610,369),
    'evangelL':(533,364),'secondL':(555,354),'secondR':(668,354),'evangelR':(686,365),
    'eaveL':(515,423),'eaveR':(700,425),
    'jesuitL':(460,447),'jesuitR':(759,449),'slopeL':(457,488),'slopeR':(763,488),
    'ledge':(608,507),'niche':(609,438),
    'fatherL':(455,528),'doctorL':(532,528),'bishopL':(554,528),'bishopR':(669,526),'doctorR':(688,532),'fatherR':(758,527),
    'urn':(610,543),'railingL':(438,564),'railingR':(775,564),'handrail':(610,564),
    'corniceL':(431,589),'corniceR':(788,588),'dentil':(608,589),
    'springL':(562,659),'springR':(651,658),
    'archL':(493,632),'centre':(608,615),'archR':(720,631),
    'pediment':(606,645),'door':(607,670),'sideDoorL':(497,676),'sideDoorR':(716,675),
    'gateL':(590,731),'gateR':(625,731),'footL':(446,758),'footR':(766,756),
    'extentL':(468,754),'sideL':(519,755),'clearL':(562,755),'clearR':(652,755),'sideR':(695,754),
 }),
}

# Street views are hold-outs. Their photographed perspective and corrections
# have no effect on our station fit.
CHECKS={
 'sv35L':([900,1014],[151.4,12.22,37.59,-.4,7.82,0,1290],
    [3.4,.4,1.02,4,4,.78,150],{
    'towerN':(393,300),'towerS':(566,307),'cupTip':(478,317),
    'top':(463,294),'ridge':(461,361),
    'evangelL':(360,350),'secondL':(391,332),'secondR':(530,342),'evangelR':(552,357),
    'eaveL':(345,419),'eaveR':(571,426),
    'jesuitL':(274,453),'jesuitR':(640,463),'slopeL':(271,500),'slopeR':(645,511),
    'ledge':(458,530),'mary':(456,485),'niche':(458,445),
    'fatherL':(264,531),'doctorL':(360,533),'bishopL':(388,533),
    'bishopR':(530,534),'doctorR':(554,544),'fatherR':(644,535),
    'urn':(458,556),'railingL':(242,578),'railingR':(658,584),'handrail':(457,582),
    'corniceL':(231,611),'corniceR':(669,619),'dentil':(457,614),
    'friezeL':(241,642),'friezeR':(666,647),
    'outerL':(279,704),'innerL':(344,704),'springL':(399,704),
    'springR':(516,704),'innerR':(571,705),'outerR':(635,706),
    'archL':(312,671),'centre':(456,645),'archR':(602,671),
    'pediment':(457,704),'door':(457,746),'sideDoorL':(314,750),'sideDoorR':(593,751),
    'gateL':(436,824),'gateR':(478,824),
    'baseL':(246,812),'baseR':(661,811),'footL':(247,840),'footR':(660,840),
    'sideL':(342,839),'clearL':(398,840),'clearR':(517,840),'sideR':(571,840)
 }),
 'sv143L':([784,1176],[185.4,9.06,47.7,-16,14,0,990],
    [9,.66,4.9,9,9,2.8,200],{
    'top':(373,136),'ridge':(375,220),
    'evangelL':(234,195),'secondL':(277,184),'secondR':(464,215),'evangelR':(495,238),
    'eaveL':(207,285),'eaveR':(527,318),
    'jesuitL':(102,330),'jesuitR':(609,385),'slopeL':(100,392),'slopeR':(613,445),
    'ledge':(373,459),'mary':(370,395),'niche':(372,335),
    'fatherL':(104,423),'doctorL':(255,435),'bishopL':(295,440),
    'bishopR':(499,457),'doctorR':(533,471),'fatherR':(650,472),
    'urn':(396,480),'railingL':(73,497),'railingR':(668,540),'handrail':(394,515),
    'corniceR':(692,592),'dentil':(394,565),
    'friezeL':(70,600),'friezeR':(677,633),
    'outerL':(117,702),'innerL':(222,705),'springL':(305,705),
    'springR':(485,714),'innerR':(550,717),'outerR':(645,718),
    'archL':(171,649),'centre':(399,617),'archR':(600,665),
    'pediment':(371,724),'door':(369,776),'sideDoorL':(156,789),'sideDoorR':(565,790),
    'gateL':(337,906),'gateR':(403,905),
    
    'sideL':(215,923),'clearL':(308,924),'clearR':(482,924),'sideR':(562,919),
 })

}

def axes(camera):
    x,y,z,pan,tilt,roll,f=camera
    p,t,r=RAD*np.array([pan,tilt,roll])
    forward=np.array([np.cos(p)*np.cos(t),np.sin(t),np.sin(p)*np.cos(t)])
    right=np.array([-np.sin(p),0,np.cos(p)])
    vertical=np.cross(right,forward)
    eye=np.asarray([x,y,z])
    return eye,forward,right*np.cos(r)-vertical*np.sin(r),vertical*np.cos(r)+right*np.sin(r)

def project(points,camera,size):
    eye,fwd,right,up=axes(camera)
    rel=np.array(points)-eye
    return np.array(size)*.5+camera[-1]*np.c_[rel@right,-rel@up]/(rel@fwd)[:,None]

def fit():
    v0,sig=np.array(list(STATIONS.values())).T
    starts=np.array([v[1]for v in VIEWS.values()])
    widths=np.array([v[2]for v in VIEWS.values()])
    n=len(v0)
    def unpack(params):
        return dict(zip(STATIONS,params[:n])),params[n:].reshape(-1,7)
    def eval_fit(params,report=False):
        g,cameras=unpack(params)
        p=stations(g)
        err=[(params[:n]-v0)/sig,((cameras-starts)/widths).ravel()]
        for cam,(key,(size,_,__,marks)) in zip(cameras,VIEWS.items()):
            pt=np.array([p[k]for k in marks])
            w=np.array([4 if k in LAND else (2.3 if k in ('top','ridge','centre','dentil','ledge','handrail')else 3.6)for k in marks])
            delta=project(pt,cam,size)-np.array(list(marks.values()))
            err.append((delta/w[:,None]).ravel())
            if report:
                rms=np.sqrt(np.mean(np.sum(delta**2,axis=1)))
                print(key,len(marks),round(rms,3),cam.round(4))
                print(' '.join(f'{k}:{x:.1f},{y:.1f}'for k,(x,y)in zip(marks,delta)if np.hypot(x,y)>5.9))
        return np.concatenate(err)
    # Keep the registered virtual cameras clear of the tower's solid
    # east wall. The additional views are resected separately below.
    lower=np.full_like(starts,-np.inf);upper=-lower
    lower[:,0]=157.94
    lower[0,1]=23.7
    upper[1,1]=40.6
    low=np.full_like(v0,-np.inf);high=-low
    low[list(STATIONS).index('foot')]=6.923
    params=least_squares(eval_fit,np.r_[v0,starts.ravel()],bounds=(np.r_[low,lower.ravel()],np.r_[high,upper.ravel()]),max_nfev=100,x_scale='jac',loss='soft_l1',f_scale=1.55).x
    eval_fit(params,True)
    model,cams=unpack(params)
    print(' '.join(f'{k}:{v:.4f}'for k,v in model.items()))
    cams=list(cams)
    for key,(size,cam,_,marks) in CHECKS.items():
        pts=np.array([stations(model)[k]for k in marks])
        obs=np.array(list(marks.values()))
        def residual(camera):
            return (project(pts,camera,size)-obs).ravel()
        if key=='sv35L':
            # Image from the bridge, through both gateway planes. Fitting
            # the church alone fails to frame the foreground archivolt.
            # Use the measured 81184 throat and six image coordinates on
            # the aperture to constrain this camera independently.
            def portal(u,h,front=False):
                v=1.23/11.697 if front else 1-1.23/11.697
                return [145.05+11.275*v-.2652*u,h,35.05+3.1*v+.9641*u]
            gate=[portal(0,18.8742),portal(-3.31,13.53),portal(-3.31,11),
                  portal(3.31,13.53,True),portal(3.31,11,True)]
            def framed(camera):
                q=project(gate,camera,size)
                return np.r_[residual(camera),q[0]-[492,152],q[1:,0]-[161,160,802,802]]
            limits=([136.,12.57,33,-6,-7,-5,930],[148.9,13.4,39.63,7,16,5,1740])
            c=least_squares(framed,[141,12.818,37.4,.15,9.125,-.45,1489],x_scale='jac',
                            bounds=limits,loss='soft_l1',f_scale=4).x
            print('Aperture coordinates',framed(c)[-6:].round(2))
        else:
            limits=([174.5,8.76,22,-30,-3,-5,820],[193,10.91,54,36,19,5,1790])
            c=least_squares(residual,cam,x_scale='jac',bounds=limits,loss='soft_l1',f_scale=4).x
        cams.append(c)
        rms=np.linalg.norm(residual(c))/np.sqrt(len(marks))
        print('Hold-out',key,len(marks),round(rms,3),c.round(3))
        print(' '.join(f'{k}:{x:.1f},{y:.1f}'for k,(x,y)in zip(marks,residual(c).reshape(-1,2))if np.hypot(x,y)>8.))
    return model,cams

def generate():
    model,cams=fit()
    p=stations(model)
    views=[]
    for cam,(key,(size,_,__,marks))in zip(cams,{**VIEWS,**CHECKS}.items()):
        eye,front,_,up=axes(cam)
        delta=project([p[k]for k in marks],cam,size)-np.array(list(marks.values()))
        rms=np.linalg.norm(delta)/np.sqrt(len(delta))
        views.append(dict(key=key,size=size,eye=eye.round(7).tolist(),target=(eye+front*42).round(7).tolist(),
            up=up.round(8).tolist(),fov=round(2*atan2(size[1]/2,cam[-1])/RAD,7),fitted=key in VIEWS,marks=len(marks),rmsPx=round(rms,3)))
    return {k:round(v,6)for k,v in model.items()},views

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--write',action='store_true')
    opts=cli.parse_args()
    model,views=generate()
    if opts.write:
        for name,data in [('model',model),('views',views)]:
            base=HERE if name=='views' else HERE.parents[2]/'web/europe/salvator'
            (base/(name+'.json')).write_text(json.dumps(data,indent=2)+'\n')
