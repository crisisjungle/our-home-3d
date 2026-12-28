"""Re-register Prague Old Town Hall 80697 to five dated exposures.

The three 2019 views are for the public comparison album. H65 from 2015
and G62 from 2014 constrain masonry, geometry and visibility only.
Retain the 2018 replacement faces on all four ordinary clock dials.

The local triad is [U, height, D] where U heads north along the
east front, D east along the north front. The origin and azimuth are
the least-squares centre of the 2023 IPR tower, not the church axis.
All camera shifts follow THREE.PerspectiveCamera.setViewOffset.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
ROOT=Path('hall')
MEDIA=json.loads((HERE/'oldHall_media.json').read_text())
q=np.array([656.211797,-59.924606,-.450905844,4.655288,4.838956])
axis=np.array([np.cos(q[2]),np.sin(q[2])])
north=axis[::-1]*[1,-1]
SIZES={int(k):v['size'] for k,v in MEDIA.items()}

# g,r are measured ridge balls and ridge ends. t,b are the two outer
# pairs of turret finials. s and x are their eave corners. ec,nc and
# eD denote east and north clock centres and the east oval. The lower
# set covers the cornice, the Gothic projecting chapel and the injured
# red eastern range. The upper polygon overhangs its numbered footprint.
POINTS={
    'gL':[-1.47, 66.81, -0.12],
    'gR':[1.214, 66.82, -0.24],
    'rL':[-1.46, 65.06, -0.12],
    'rR':[1.214, 65.08, -0.24],
    'tL':[-4.71, 59.28, 4.25],
    'tR':[4.49, 59.28, 4.31],
    'bL':[-4.66, 59.32, -4.44],
    'bR':[4.43, 59.35, -4.44],
    'sL':[-4.76, 51.81, 4.56],
    'sR':[4.51, 51.81, 4.54],
    'xR':[4.59, 51.81, -4.5],
    'ec':[-0.087, 45.71, 4.742],
    'eD':[-0.074, 43.249, 4.673],
    'nc':[4.855, 45.6, -0.074],
    'eL':[-4.82, 41.72, 4.68],
    'eR':[4.739, 41.72, 4.68],
    'nR':[4.765, 41.72, -4.713],
    'roofL':[-4.96, 25.03, 9.2],
    'roofR':[4.35, 25.0, 9.26],
    'redL':[4.34, 29.37, 9.25],
    'redR':[12.1, 29.32, 9.47],
    'redBase':[12.09, 7.536, 9.4],
    'tip':[0.684, 34.94, 9.89],
    'topA':[-1.31, 24.844, 10.91],
    'topB':[-0.13, 24.844, 11.97],
    'topC':[1.426, 24.844, 11.968],
    'topD':[2.57, 24.844, 10.91],
}
OBS={
    65:{
        'gL':[996, 266],'gR':[1103, 274],'rL':[995, 332],'rR':[1107, 344],
        'tL':[886, 443],'tR':[1275, 480],'bL':[835, 628],'bR':[1203, 652],
        'sL':[883, 753],'sR':[1277, 780],'ec':[1085, 1013],'eD':[1084, 1120],
        'eL':[876, 1173],'eR':[1287, 1197],'tip':[1162, 1396],'roofL':[898, 1854],
        'roofR':[1340, 1860],'redL':[1325, 1651],'redR':[1665, 1660],'topA':[1081, 1851],
        'topB':[1147, 1844],'topC':[1220, 1848],'topD':[1265, 1859],
    },
    67:{
        'gL':[516, 150],'gR':[591, 136],'rL':[514, 200],'rR':[591, 185],
        'tL':[371, 293],'tR':[651, 251],'bR':[723, 412],'sL':[365, 519],
        'sR':[651, 478],'ec':[506, 687],'eD':[506, 768],'nc':[694, 740],
        'eL':[355, 831],'eR':[658, 800],'nR':[726, 897],'tip':[470, 967],
        'roofL':[286, 1330],'roofR':[600, 1314],'redL':[597, 1148],'redR':[872, 1125],
        'topA':[397, 1313],'topB':[421, 1302],'topC':[473, 1302],'topD':[525, 1316],
    },
    62:{
        'gL':[824, 347],'gR':[883, 299],'rL':[820, 389],'rR':[884, 344],
        'tL':[626, 534],'tR':[843, 373],'bR':[1086, 513],'sL':[611, 748],
        'sR':[843, 593],'xR':[1092, 722],'ec':[717, 876],'nc':[986, 875],
        'eD':[721, 969],'eL':[594, 1071],'eR':[845, 954],'nR':[1116, 1067],
        'tip':[549, 1207],'roofL':[398, 1691],'redL':[654, 1394],'redR':[914, 1276],
        'redBase':[934, 2488],'topB':[439, 1634],'topC':[480, 1625],'topD':[570, 1623],
    },
    116:{
        'gL':[966, 288],'gR':[1082, 272],'rL':[965, 329],'rR':[1088, 312],
        'tL':[747, 302],'tR':[1220, 244],'sL':[712, 505],'sR':[1253, 437],
        'ec':[969, 722],'eD':[965, 823],'eL':[649, 907],'eR':[1297, 848],
        'tip':[938, 921],'roofL':[401, 1684],'roofR':[1318, 1618],'redL':[1271, 1252],
        'topA':[710, 1593],'topB':[797, 1522],'topC':[971, 1514],'topD':[1100, 1568],
    },
}
SEED={
65:[-16,8.92,76,-10,2.,3035,0,0,.762],
67:[24,8.90,61,20,2.,1972,0,0,.718],
62:[54.,8.948,57.,43,21.,2721,0,0,.0],
116:[2.,8.91,31,3.,42.,2717,5.,0,.0],
}


def world(p):
 p=np.array(p)
 xz=q[:2]+p[...,0:1]*north+p[...,2:3]*axis
 return np.stack([xz[...,0],p[...,1],xz[...,1]],axis=-1)


def basis(par):
 yaw,pitch,roll=np.deg2rad(np.array(par)[[3,4,6]])
 c,s=np.cos(yaw),np.sin(yaw)
 a,b=np.cos(pitch),np.sin(pitch)
 left=np.array([c,0,-s]);up=np.array([s*b,a,c*b]);look=np.array([-s*a,b,-c*a])
 return np.array([left*np.cos(roll)+up*np.sin(roll),left*np.sin(roll)-up*np.cos(roll),look])


def project(k,par,p):
 R=basis(par)
 h=(np.array(p)-par[:3])@R.T
 ctr=np.array(SIZES[k])*.5*(1+np.array(par[7:9]))
 return h[...,:2]/np.maximum(h[...,2:],.2)*par[5]+ctr


def photo(k):
    src=MEDIA[str(k)]
    image=cv2.imread(src['file'])
    if image is None or list(image.shape[1::-1])!=src['size']:
        raise ValueError(f"Expected original H{k}, {src['size']} pixels")
    return image


def fit(k):
    seed=np.array(SEED[k],dtype=float)
    p=np.array([POINTS[j] for j in OBS[k]])
    t=np.array(list(OBS[k].values()))
    def residual(x):
        w=np.array([70.,.37,60.,45.,30.,1260.,7.,.1,.7]) if k in (65,67) else np.array([70.,.29,60.,50.,40.,63.,5.,.003,.003])
        return np.r_[(project(k,x,p)-t).ravel(),(x-seed)*6./w]
    return least_squares(residual,seed,loss='soft_l1',f_scale=7.).x


# Per-axis IPR uncertainty in metres. Corners and the roofs of the
# octagonal bay are less well constrained than the dial centres.
SIGMA={
 'gL':[.063,.049,.109],'gR':[.063,.049,.109],
 'rL':[.061,.078,.136],'rR':[.061,.078,.136],
 'tL':[.164,.22,.186],'tR':[.164,.22,.186],'bL':[.164,.22,.186],'bR':[.164,.22,.186],
 'sL':[.142,.118,.343],'sR':[.142,.118,.343],'xR':[.142,.118,.343],
 'ec':[.058,.042,.115],'eD':[.078,.059,.107],'nc':[.052,.069,.113],
 'eL':[.102,.061,.085],'eR':[.102,.061,.085],'nR':[.102,.061,.085],
 'roofL':[.196,.168,.18],'roofR':[.262,.193,.18],
 'redL':[.166,.281,.174],'redR':[.181,.232,.215],'redBase':[.183,.065,.117],
 'tip':[.127,.163,.13],
}
for n in ['topA','topB','topC','topD']:SIGMA[n]=[.135,.122,.151]
def bundle(debug=False):
 labels=list(SIGMA)
 keys=list(OBS)
 xyz0=np.array([POINTS[s]for s in labels])
 weight=np.array(list(SIGMA.values()))
 priors=np.array([SEED[k]for k in keys],float)
 priors[:,1]=[8.836,8.67,8.718,8.84]
 sigma=np.array([[15,.19,15,12,6,1620,3,.03,.61],[13,.18,14,12,6,1376,3,.03,.61],
                 [16,.17,13,12,11,47,3,.009,.009],[9,.22,12,12,11,62,4,.012,.012]])
 current=np.array([fit(k)for k in keys])
 target=[np.array(list(OBS[k].values()))for k in keys]
 index=[np.array([labels.index(a)for a in OBS[k]])for k in keys]
 def unpack(v):return v[:len(keys)*9].reshape(-1,9),v[len(keys)*9:].reshape(-1,3)
 def loss(v):
  poses,xyz=unpack(v)
  rules=[((poses-priors)/sigma).ravel(),((xyz-xyz0)/weight).ravel()]
  for a,b,f in [('gL','gR',.055),('rL','rR',.07),('sL','sR',.046),('tL','tR',.062),('tR','bR',.114),('tL','bL',.114),('sR','xR',.06),
                ('redL','redR',.065),('roofL','roofR',.076),('topA','topB',.038),('topB','topC',.038),('topC','topD',.038),('ec','nc',.092),
                ('eL','eR',.047),('eR','nR',.047)]:
   rules.append([(xyz[labels.index(a),1]-xyz[labels.index(b),1])/f])
  for j,k in enumerate(keys):
   rules.append((project(k,poses[j],xyz[index[j]])-target[j]).ravel()/(4.29 if k==116 else 3.29))
  return np.concatenate(rules)
 v=least_squares(loss,np.r_[current.ravel(),xyz0.ravel()],loss='soft_l1',f_scale=1.5,ftol=1.e-9).x
 cams,pts=unpack(v)
 marks=dict(zip(labels,pts))
 for i,k in enumerate(keys):
  e=project(k,cams[i],pts[index[i]])-target[i]
  rms=np.mean(np.sum(e**2,1))**.5
  if debug:
   print(k,'N',len(e),'rms',round(rms,2),np.linalg.norm(e,axis=1).max().round(1),cams[i].round(3))
   print(' outliers',[(s,m.round(1).tolist())for s,m in zip(OBS[k],e) if np.linalg.norm(m)>7])
 if debug:
  for k,v in marks.items():print(k,v.round(3))
 return dict(zip(keys,cams)),marks


def camera(k,par,marks,observed=None):
    w,h=SIZES[k]
    R=basis(par)
    right,down,forward=R
    origin=world(par[:3])
    up=world(-down)-world([0.,0.,0.])
    centre=forward-(right*par[7]*w+down*par[8]*h)/(2.*par[5])
    observed=observed or OBS[k]
    error=project(k,par,[marks[s] for s in observed])-list(observed.values())
    fitted=np.sqrt(np.mean(np.sum(error**2,axis=1)))
    view=dict(eye=origin.round(6).tolist(),target=world(par[:3]+32.*forward).round(6).tolist(),
              up=up.round(8).tolist(),fov=round(2*np.rad2deg(np.arctan(h/(2.*par[5]))),6),
              hShift=round(-par[7],8),shift=round(-par[8],8),
              anchors=len(error),rms=round(fitted,2),photo=MEDIA[str(k)],frame=[900,round(h*900/w)])
    view['walk']=dict(eye=view['eye'],target=world(par[:3]+32.*centre).round(5).tolist(),
                      fov=61 if k==67 else 72)
    return view



# H97 is square and already perspective corrected, photographed from the
# north on 16 May 2019. Its EXIF GPS and 82 mm Nikon D610 lens initialise
# the pose. Allow a shifted principal point since an unshifted fit moves
# the base of the tower more than 20 m beyond the reported camera.
def geographic():
 phi=50.0865*np.pi/180
 lat=50+5/60+15.71/3600
 lon=14+25/60+12.66/3600
 e=.0066943799901413165
 k=1-e*np.sin(phi)**2
 n=6378137/np.sqrt(k)
 xz=np.array([n*np.cos(phi)*(lon-14.4115),-n*(1-e)/k*(lat-50.0865)])*np.pi/180
 return np.array([(xz-q[:2])@north,9.,(xz-q[:2])@axis,90.,31,4373.,0.,0.,0.])
target={
 'gR':[641.3,206.9],'gL':[652.4,274.2],'rR':[641.,275.],'tR':[437.7,432.8],
 'bR':[844.1,417.],'tL':[467.1,639.],'nc':[637.6,997.],
 'eR':[430.,1154.],'nR':[848.,1154.],
 'ndtop':[639.9,389.],'ndL':[607.,483.],'ndR':[672.,483.],
 'nbtop':[640.,636.],'nbL':[622.,688.],'nbR':[657.,688.],
 'ncb':[636.6,1064.],'nct':[637.5,926.],'ncl':[565.,996.],'ncr':[711.8,996.],
 'narcL':[477.,750.],'narcR':[801.,750.],
 'nsillL':[478.,827.],'nsillR':[800.,827.],
 'ntL':[430.,735.],'ntR':[849.,735.],
 'ncL':[430.,853.],'ncR':[850.,852.]
}

def north_camera(marks,parameters=False):
 P=marks.copy()
 # The north-facing photograph better resolves the corner turrets,
 # rails, lancets and dormers than foreshortened views from the east.
 P.update(ncb=[4.936,43.984,-.072],nct=[4.936,47.31,-.072],ncl=[4.936,45.647,1.591],ncr=[4.936,45.647,-1.735],
 ntL=[5.12,51.7,4.463],ntR=[5.31,51.7,-4.757],ncL=[5.31,48.849,4.463],ncR=[5.5,48.849,-4.757],
 tR=[4.45,59.332,4.405],bR=[4.65,59.338,-4.801],narcL=[5.099,51.269,3.45],
 narcR=[5.099,51.269,-3.62],nsillL=[5.16,49.44,3.45],nsillR=[5.16,49.44,-3.62],
 nbtop=[4.005,54.611,-.134],nbL=[4.062,53.34,.243],nbR=[4.062,53.34,-.511],
 ndtop=[2.783,61.216,-.103],ndL=[2.783,58.873,.642],ndR=[2.783,58.873,-.852],
 eR=[5.041,41.918,4.666],nR=[5.047,41.918,-4.729])

 T=np.array([P[k]for k in target])
 t=np.array(list(target.values()))
 seed=geographic()
 def fit(v):
  err=project(97,v,T)-t
  sigma=[6.26,.14,3.7,21.,34.,465,2,.084,2.52]
  return np.r_[err.ravel(),(v-seed)*5/sigma]
 c=least_squares(fit,seed,loss='soft_l1',f_scale=5).x
 if parameters:return c
 item=camera(97,c,P,target)
 item['walk']['fov']=42
 item['night']=1
 print('north',item['anchors'],item['rms'],item['eye'],'delta GPS/m',np.linalg.norm((c-seed)[::2][:2]))
 return dict(key='hall97',label='老市政厅 · 夜色中的北钟面',**item)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--write',action='store_true')
    args=parser.parse_args()
    cameras,marks=bundle(True)
    titles={67:'穿过老城广场看市政厅东钟面',116:'小礼拜堂的石窗、纹章与高塔'}
    rows=[]
    for k,label in titles.items():
        row=dict(key=f'hall{k}',label=label,**camera(k,cameras[k],marks))
        rows.append(row)
    rows.append(north_camera(marks))
    ROOT.mkdir(exist_ok=True)
    controls=[dict(key=f'hall{k}',**camera(k,cameras[k],marks))for k in (65,62)]
    (ROOT/'controls.json').write_text(json.dumps(controls,indent=2)+'\n')
    if args.write:
        (HERE/'oldHallViews.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
