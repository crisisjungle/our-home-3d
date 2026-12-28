"""Registration of Malostranské náměstí 518/20. Metres east along
the facade, metres up from the Vltava, depth positive to the square.
Use the cited public plates at the registered sizes in a scratch folder.
Camera residuals measure agreement on the fitted controls only.
"""
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from vitus_west_match import rotation,project
from mala_terrain import patch
import json
import cv2

HERE=Path(__file__).resolve().parent
A=np.array([-498.15,-229.75])
E=np.array([-483.30,-228.6])-A
W=float(np.linalg.norm(E))
E/=W
R=np.array([E,[-E[1],E[0]]])
def xyz(u,h,d=0):
    x,z=A+np.array([u,d])@R
    return [x,h,z]

# Two independently photographed elevations, supplemented by the
# more distant Monto street view, looking past the tram stop.
FRAMES={'v3':(960,1290),'v6':(960,1440),'t35':(1920,2673)}
POSE={
 'v3':([-507,11.55,-195,1.99,.226,.037,1810,645],[13,.45,9,.38,.11,.046,179,63]),
 'v6':([-511,11.50,-206,2.23,.239,.018,1480,720],[12,.45,8,.32,.12,.05,156,65]),
 't35':([-515.5024,12.5272,-162.7366,2.212,.0747,-.025,2130,1335],[.36,.16,.45,.012,.016,.011,24,15])
}
# First and second pier centres follow ZPS 1000262664872 in the IPR frame.
# Cap and ground controls are on the rectangular face in front of the vault.
# Local positions are priors. West eave and corner are tied to the roof
# model. On v3 use only unoccluded base, sill and entablature edges.
PRIOR={
 'ax':(6.72,.46),'top':(29.69,.54),'ball':(30.4,.7),'oc':(28.23,.5),
 'oL':(2.01,.32),'oR':(11.50,.38),'cornice':(27.23,.5),'tile':(23.79,.34),
 'end':(12.9,.53),'oriel':(14.02,.21),'apex':(26.,.61),'rim':(23.85,.5),
 'foot':(9.67,.13),'base':(9.34,.18),'post1':(4.24,.052),'post2':(8.95,.052),
 'cap':(15.29,.43),'spring':(12.58,.35),'arch':(14.45,.38),
 'l':(1.98,.095),'m':(6.60,.095),'r':(11.365,.095),
 'j1':(15.97,.46),'j2':(20.16,.45),'h1':(18.58,.53),'h2':(22.83,.51),
 'dial':(4.60,.42),'sun':(20.96,.4),'face':(-.19,.065),'dialbase':(18.58,.4),
 'e1':(3.67,.5),'e2':(9.8,.5),'sill':(24.51,.42),'turret':(1.16,.12),
 'sf':(14.78,.33),'ft':(24.76,.5)
}
def marks(t):
    k=dict(zip(PRIOR,t));f=k['face'];p={}
    def put(label,u,h,d=0):
        p[label]=xyz(k[u] if type(u)==str else u,k[h] if type(h)==str else h,f+d)
    for i,h,d in [('top','top',.148),('ac','ball',.03),('oc','oc',.035)]:put(i,'ax',h,d)
    put('gl','oL','cornice',.14);put('gr','oR','cornice',.14)
    put('cl',-.48,'tile',.23);put('cr','end','tile',.23)
    put('bl',-.48,'foot');put('br','oriel','base',k['turret']*.67)
    for i,h in [('v','apex'),('vr','rim'),('vf','ft'),('vb','sf')]:
        put(i,'oriel',h,k['turret']*(1 if i in ['vr','vb'] else .1))
    for i,j in enumerate(['post1','post2']):
        put('cap'+str(i),j,'cap',.425)
        put('foot'+str(i),j,'foot' if not i else 'base',.367)
    for i,j in enumerate('lmr'):
        for y in ['j1','j2','h1','h2']:put(y+j,j,y,.075 if y[0]=='j' else .18)
        put('ar'+j,[1.98,6.598,11.366][i],'arch',-.084)
    for i,u in enumerate(['e1','ax','e2']):put('sl'+str(i),u,'sill')
    put('sun','dial','sun');put('low','dial','dialbase')
    return p
READ={
'v3':{'ac':[435,64],'top':[438,105],'oc':[436,186],'gl':[180,189],'gr':[666,275],
   'cl':[92,385],'cr':[743,457],'bl':[103,1229],'br':[822,1224],
   'v':[772,281],'vr':[800,449],'vf':[785,404],'vb':[819,913],
   'cap0':[355,875],'cap1':[595,877],'foot0':[369,1229],'foot1':[607,1227],
   'j1l':[233,830],'j1m':[483,838],'j1r':[700,844],
   'h1l':[229,689],'h1m':[483,705],'h1r':[695,720],
   'j2l':[225,574],'j2m':[475,595],'j2r':[688,614],
   'h2l':[228,449],'h2m':[475,478],'h2r':[687,504],
   'arl':[225,939],'arm':[480,940],'arr':[705,940],
   'sl0':[315,383],'sl1':[443,402],'sl2':[565,420],
   'sun':[339,557],'low':[339,696]},
'v6':{'ac':[433,44],'top':[436,86],'oc':[431,175],'gl':[164,141],'gr':[650,299],
   'cl':[61,348],'cr':[719,502],'bl':[57,1301],'br':[779,1304],
   'v':[748,326],'vr':[772,504],'vf':[748,446],'vb':[778,976],
   'cap0':[331,911],'cap1':[569,928],
   'j1l':[202,856],'j1m':[457,883],'j1r':[667,900],
   'h1l':[204,702],'h1m':[463,741],'h1r':[669,773],
   'j2l':[207,568],'j2m':[460,619],'j2r':[667,661],
   'h2l':[210,432],'h2m':[460,488],'h2r':[667,541],
   'arl':[194,978],'arm':[460,991],'arr':[670,1002],
   'sl0':[306,374],'sl1':[427,409],'sl2':[546,443],
   'sun':[316,552],'low':[313,714]},
't35':{k:[x,y+875]for k,(x,y)in {
   'ac':[304,90],'top':[304,116],'oc':[303,162],'gl':[147,181],'gr':[445,201],
   'cl':[93,294],'cr':[493,310],'bl':[95,731],'br':[539,726],
   'v':[528,205],'vr':[529,307],'vf':[529,270],'vb':[533,565],
   'cap0':[240,547],'cap1':[388,548],'foot0':[242,731],'foot1':[393,730],
   'j1l':[170,528],'j1m':[320,527],'j1r':[455,528],
   'h1l':[170,457],'h1m':[320,457],'h1r':[455,457],
   'j2l':[170,393],'j2m':[320,396],'j2r':[455,401],
   'h2l':[170,327],'h2m':[320,334],'h2r':[455,339],
   'arl':[168,584],'arm':[313,582],'arr':[456,581],
   'sl0':[225,283],'sl1':[304,286],'sl2':[380,290],
   'sun':[238,380],'low':[236,453]}.items()}}
def solve(verbose=False):
    u,s=np.array(list(PRIOR.values())).T
    initial,spread=map(np.concatenate,zip(*POSE.values()))
    def unpack(v):
        return v[:len(u)],dict(zip(POSE,v[len(u):].reshape(-1,8)))
    def objective(v,report=False):
        p,cams=unpack(v)
        pts=marks(p)
        errors=list((p-u)/s)+list((v[len(u):]-initial)/spread)
        for key,cam in cams.items():
            a=READ[key];xp=project(cam,FRAMES[key],[pts[j] for j in a]);e=xp-list(a.values())
            errors.extend(e.ravel()/(3 if key=='t35' else 4))
            if report:print(key,cam.round(3),np.sqrt(np.mean(np.sum(e**2,axis=1))).round(2),
                  {j:a.round(1).tolist() for j,a in zip(a,e) if np.linalg.norm(a)>7})
        return errors
    q=least_squares(objective,np.r_[u,initial],loss='soft_l1',f_scale=2,max_nfev=90)
    p,cams=unpack(q.x)
    if verbose:
        objective(q.x,True)
        print(dict(zip(PRIOR,p.round(4).tolist())))
    return dict(zip(PRIOR,p)),cams
WEB=HERE.parents[2]/'web/europe'
def frame(src,points,w,h):
    H=cv2.getPerspectiveTransform(np.float32(points),np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv2.warpPerspective(src,H,(w,h),flags=cv2.INTER_CUBIC)
def image(key):
    a=cv2.imread(key+'.jpg')
    assert a is not None and a.shape[:2][::-1]==SIZE[key]
    return a
SIZE={**FRAMES,'v1':(960,614),'v5':(960,909)}
def flat(k,cam):
    q=project(cam,FRAMES[k],[xyz(u,h,-.145) for u,h in [(-.35,31),(15.65,31),(15.65,9),(-.35,9)]])
    return frame(image(k),q,800,1100)
def balance(a,neutral,target):
    return np.clip(255.*np.power(a.astype('f4')/neutral,.89)*(np.float32(target)/255),0,255).astype('u1')
def atlas(cams):
    # Linear coordinates at 50 px/m. Projecting architectural members are
    # unwrapped independently. Cable shadows must not be baked onto windows.
    a=balance(flat('v3',cams['v3']),[116,132,146],[183,198,212])
    b=balance(flat('v6',cams['v6']),[190,186,191],[183,198,212])
    out=np.zeros((1536,1600,3),'u1')
    out[:1100,:800]=a
    # Use the cable-free second exposure locally. Each trace follows actual
    # occluder boundaries in v3, not a global blur or a new building motif.
    sel=np.zeros(a.shape[:2],'u1')
    for x,y,u,v,w in [(0,307,644,300,6),(169,305,361,308,19),(332,312,363,315,18),
        (358,335,570,122,13),(365,309,357,614,8),(0,615,646,594,7),
        (239,615,358,615,14),(352,611,480,703,6),(469,697,645,758,6),
        (0,677,375,707,5),(371,705,626,677,6),(308,706,470,700,10),
        (0,755,661,763,6),(505,785,652,786,7),(436,764,478,762,6)]:
        cv2.line(sel,(x,y),(u,v),255,w,cv2.LINE_AA)
    sel[:,:97]=0
    sel[:225]=0
    # Re-register diagonal trolley wires after the ZPS pier correction.
    for x,y,u,v,w in [(0,296,660,290,7),(166,294,377,300,28),(376,306,596,82,8),
                      (420,260,450,226,12),(354,604,614,806,9),(10,670,468,698,5)]:
        cv2.line(sel,(x,y),(u,v),255,w,cv2.LINE_AA)
    sel[80:357,134:562]=255
    sel[247:351,95:134]=0
    k=(cv2.GaussianBlur(sel,(5,5),1.1)/255.)[:,:,None]
    out[:1100,:800]=(a*(1-k)+b*k).astype('u1')
    top=frame(image('v1'),[[302,87],[744,137],[730,297],[313,267]],477,167)
    # Replace the interrupted right edge of the gable with the clear view.
    # Avoid projecting a shadow of a wire in the bright left return.
    out[65:351,121:564]=b[65:351,121:564]
    out[205:360,119:244]=a[205:360,119:244]
    out[289:315,165:244]=b[289:315,165:244]
    out[290:310,119:165]=a[272:292,119:165]
    out[290:310,92:119]=a[272:292,92:119]
    # The right tile and drip edge are occluded on v3, clear on v6.
    out[755:775,156:413]=a[756:776,156:413]
    # Keep the street name plate on its dedicated polygon.

    # Rectified photographs of actual benches, address mark, reliefs and
    # incised window ornament. Left and right returns have separate UVs.
    close=cv2.resize(image('v5'),(768,727),interpolation=cv2.INTER_AREA)
    out[:727,810:1578]=balance(close,[162,200,226],[167,193,216])
    v=image('v1')
    for x,pts,w in [
      (810,[[823,324],[885,314],[895,532],[835,537]],272),
      (1094,[[890,318],[926,325],[945,524],[901,531]],156),
      (1260,[[648,371],[739,362],[742,617],[646,617]],306)]:
        src=v if x<1260 else flat('v6',cams['v6'])
        out[740:1500,x:x+w]=frame(src,pts,w,760)
    # Lower oriel (the shadowed reveals are not represented by flat UV).
    for x,pts,w in [(8,[[648,640],[723,632],[730,795],[648,799]],202),
       (222,[[734,637],[777,640],[787,789],[739,795]],120)]:
        out[1110:1520,x:x+w]=frame(a,pts,w,410)
    out[1110:1207,353:567]=cv2.resize(image('v3')[993:1027,340:392],(214,97))
    out[1216:1383,355:799]=cv2.resize(top,(444,167))
    out[1390:1526,356:784]=cv2.resize(a[778:911,268:428],(428,136))
    out[1206:1390,1260:1566]=cv2.resize(v[446:521,834:889],(306,184))
    dest=WEB/'prague/mala/velikovsky.webp'
    cv2.imwrite(str(dest),out,[cv2.IMWRITE_WEBP_QUALITY,95])
    cv2.imwrite('preview.jpg',out,[1,96])
def export():
    t,cams=solve(True)
    pts=marks(list(t.values()))
    records=[]
    for key,cam in cams.items():
        if key=='t35':continue
        w,h=FRAMES[key];r=rotation(cam)
        target=cam[:3]+r[2]*32.
        fov=float(np.rad2deg(np.arctan(.5*h/cam[6]))*2)
        a=READ[key]
        err=np.linalg.norm(project(cam,(w,h),[pts[j]for j in a])-list(a.values()),axis=1)
        lift=np.array([0,1.63+float(patch().sample(cam[[0,2]]))-cam[1],0])
        def vec(x):return x.round(7).tolist()
        obj=MEDIA[key]
        records.append(dict(key='vel'+key[1:],frame=[w,h],n=len(err),rms=round(float(np.sqrt(np.mean(err**2))),3),
          peak=round(float(max(err)),3),eye=vec(cam[:3]),target=vec(target),up=vec(-r[1]),shift=round(1-2*cam[7]/h,8),
          fov=round(fov,7),photo=obj,fly=dict(eye=vec(cam[:3]+lift),target=vec(target+lift+32*r[1]*(.5*h-cam[7])/cam[6]),
          up=vec(-r[1]),fov=round(fov,7))))
        cv2.imwrite(str(WEB/'photographs/nicholas'/('vel'+key[1:]+'.webp')),image(key),[cv2.IMWRITE_WEBP_QUALITY,93])
    (HERE/'velikovsky.json').write_text(json.dumps(records,indent=2,ensure_ascii=False)+'\n')
    atlas(cams)

MEDIA=json.loads((HERE/'velikovsky_media.json').read_text())
if __name__=='__main__':export()
