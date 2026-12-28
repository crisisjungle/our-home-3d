"""Solve the altar, four piers and nave cameras in the IPR 80666 frame.

Dimensions are in metres above the exterior threshold. Plan ties use
the black outline in Neumann (fig. 1 in Sýkora 2014), not the red overlay
of the medieval church. UVs are from 600 px wide reference prints.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares

OUT=Path('fri/hall')
# Five rectilinear interior views. Two are architectural photographs
# with perspective correction, so the vertical principal point is free.
views={
    4:  (821,6.73,596,218),
    6:  (807,12.75,601,210),
    16: (763,4.10,603,186),
    15: (1193,16.34,503,277),
    29: (900,20.38,397,179),
}
# Symmetry pairs go left to right, viewed from the front door.
obs={
  4:{
    'cross':[288,209],'sun':[289,298],'putti':[215,371,363,371],
    'top':[290,394],'sides':[254,425,329,425],'low':[253,511,329,511],
    'left':[231,451],'right':[353,444],'saints':[228,515,355,516],
    'tops':[217,405,362,405],'feet':[214,515,366,516],
    'globe':[291,497],'altar':[258,560,326,560],
    'choirPillar':[176,364,403,364],'choirBase':[176,545,403,545],
    'pierFeet':[49,493,526,493],'pierArch':[52,373,521,372],
    'pierPaint':[63,236,512,235],'pierBottom':[59,340,517,340],
    'pulpit':[117,481],'basket':[119,528],'halo':[130,325],
    'rail':[299,589],'railFoot':[298,612],
    'pews':[241,591,340,592],'near':[222,604,359,605],'end':[218,648,359,648],
    'vault':[291,196],
  },
  6:{
    'cross':[292,119],'sun':[295,237],'putti':[199,325,392,325],
    'top':[296,359],'sides':[247,398,346,398],'low':[246,514,347,514],
    'left':[216,439],'right':[378,425],'saints':[209,521,387,521],
    'tops':[196,380,394,380],'feet':[192,520,405,520],
    'globe':[296,494],'altar':[251,588,347,588],
    'choirPillar':[144,309,450,309],'choirBase':[134,560,460,560],
    'rail':[297,636],'railFoot':[297,691],
    'pews':[202,642,393,642],'near':[156,683,442,684],'end':[154,790,447,791],
    'vault':[293,87],
  },
  16:{
    'cross':[296,91],'sun':[298,193],'putti':[221,275,374,275],
    'top':[299,300],'sides':[260,334,338,334],'low':[259,424,339,424],
    'left':[235,362],'right':[366,355],'saints':[232,428,366,428],
    'tops':[220,316,378,316],'feet':[218,428,379,428],
    'globe':[299,406],'altar':[263,473,336,473],
    'choirPillar':[179,268,414,268],'choirBase':[179,459,414,459],
    'pierFeet':[74,406,516,406],'pierArch':[74,297,514,294],
    'pierPaint':[76,159,511,157],'pierBottom':[76,266,511,265],
    'pulpit':[131,398],'basket':[131,444],'halo':[139,250],
    'rail':[298,492],'railFoot':[298,522],
    'pews':[251,494,347,494],'nearWide':[208,511,385,511],'endWide':[205,546,387,546],
    'vault':[298,70],
  },
  15:{
    'cross':[293,515],'sun':[295,652],'putti':[184,746,408,746],
    'top':[296,777],'sides':[241,821,351,821],'low':[241,924,351,924],
    'left':[210,848],'right':[390,843],'saints':[205,928,389,928],
    'tops':[187,798,409,798],'feet':[185,926,410,926],
    'globe':[297,906],'altar':[248,986,349,986],
    'choirPillar':[127,726,478,726],'choirBase':[127,965,478,965],
    'rail':[309,1029],'railFoot':[310,1081],
    'pews':[193,1032,431,1032],'near':[153,1075,475,1075],'end':[152,1152,475,1152],
    'vault':[289,467],
  },
  29:{
    'cross':[291,264],'sun':[292,377],'putti':[182,448,401,448],
    'top':[294,488],'sides':[235,530,353,530],'low':[235,668,358,668],
    'left':[197,564],'right':[397,552],'saints':[191,672,405,672],
    'tops':[180,507,406,507],'feet':[177,672,410,672],
    'globe':[292,639],'altar':[186,779,376,779],
    'choirPillar':[110,411,477,411],'choirBase':[79,718,508,718],
    'vault':[291,218],
  },
}
# Parameter priors keep occluded depths and the overall scale tied to
# the same section when the focal length / distance covariance is large.
priors={
 'altarX':(29.87,.42),'paintingX':(30.68,.35),'gloryX':(29.65,.55),
 'cross':(14.65,1.35),'sun':(11.45,1.16),'putti':(8.83,.91),'puttiZ':(2.66,.28),
 'top':(8.11,1.),'sides':(6.98,.86),'low':(3.23,.6),'width':(1.51,.28),
 'saintsX':(29.42,.55),'saints':(3.18,.58),'saintsZ':(2.30,.29),
 'left':(5.44,.67),'right':(5.97,.67),'tops':(7.57,.72),'columnsZ':(2.96,.33),
 'globe':(3.92,.62),'globeX':(29.,.54),
 'tableX':(24.06,.57),'tableH':(1.42,.21),'tableZ':(1.11,.21),
 'choirX':(28.86,.33),'choirZ':(3.61,.15),'capital':(9.28,.83),'base':(1.74,.27),
 'nicheX':(18.91,.17),'nicheZ':(5.09,.16),'shoe':(2.63,.38),'arch':(5.19,.43),
 'paintingBase':(5.85,.54),'paintingTop':(8.2,.75),
 'pulpitX':(18.37,.51),'pulpitZ':(3.62,.43),'basket':(2.28,.25),'pulpit':(3.24,.27),'halo':(6.94,.71),
 'railX':(21.74,.22),'rail':(.91,.13),'pewsX':(21.33,.33),'nearX':(17.75,.51),
 'pewsZ':(1.14,.18),'pewsH':(.9,.12),'vaultX':(26.14,.39),'vault':(15.34,1.09),
}
# Adjacent centres of the black diamonds in the marble floor. Row
# offsets counted against the inscription slab and central air grille.
tiles={
  16:(0,[(642,1092,2302),(729,1059,2087),(759,1047,2017),(784,1038,1961),
         (804,1035,1916),(816,1026,1878),(833,1024,1848),(839,1021,1827),
         (846,1018,1806),(853,1014,1786),(862,1012,1768),(864,1008,1753)]),
  4:(5,[(739,1105,2566),(767,1082,2444),(787,1064,2354),(807,1050,2286),
        (822,1039,2227),(834,1031,2184),(844,1024,2147),(854,1014,2110)]),
}
for key,(first,rows) in tiles.items():
 for i,(a,b,y) in enumerate(rows):
  index=first+i+(key==16 and i>0)
  obs[key]['joint'+str(index)]=np.array([a,y,b,y])/3.2
priors.update(gridX=(8.78,.71),tile=(.77,.093),wideZ=(1.68,.31))
def anchors(p):
 def a(x,y,z=None):
  def get(k):return p[k] if isinstance(k,str) else k
  return [[get(x),get(y),get(z)*s if z else 0.]for s in ([-1,1] if z else [0])]
 return {
   'cross':a('gloryX','cross'),'sun':a('gloryX','sun'),'putti':a('gloryX','putti','puttiZ'),
   'top':a('paintingX','top'),'sides':a('paintingX','sides','width'),'low':a('paintingX','low','width'),
   'left':a('saintsX','left','saintsZ')[:1],
   'right':a('saintsX','right','saintsZ')[-1:],'saints':a('saintsX','saints','saintsZ'),
   'tops':a('altarX','tops','columnsZ'),'feet':a('altarX','saints','columnsZ'),
   'globe':a('globeX','globe'),'altar':a('tableX','tableH','tableZ'),
   'choirPillar':a('choirX','capital','choirZ'),'choirBase':a('choirX','base','choirZ'),
   'pierFeet':a('nicheX','shoe','nicheZ'),'pierArch':a('nicheX','arch','nicheZ'),
   'pierPaint':a('nicheX','paintingTop','nicheZ'),'pierBottom':a('nicheX','paintingBase','nicheZ'),
   'pulpit':a('pulpitX','pulpit','pulpitZ')[:1],'basket':a('pulpitX','basket','pulpitZ')[:1],
   'halo':a('pulpitX','halo','pulpitZ')[:1],'rail':a('railX','rail'),'railFoot':a('railX',0),
   'pews':a('pewsX','pewsH','pewsZ'),'near':a('nearX','pewsH','pewsZ'),'end':a('nearX',0,'pewsZ'),
   'vault':a('vaultX','vault'),
   'nearWide':a('nearX','pewsH','wideZ'),'endWide':a('nearX',0,'wideZ'),
   **{'joint'+str(j):a(p['gridX']+j*p['tile'],0,p['tile']*.5) for j in range(14)},
 }
def rotation(yaw,pitch,roll):
 c,s=np.cos([yaw,pitch,roll]),np.sin([yaw,pitch,roll])
 r=np.array([-s[0],0,c[0]])
 f=np.array([c[0]*c[1],s[1],s[0]*c[1]])
 u=np.cross(r,f)
 return np.stack([r*c[2]+u*s[2],r*s[2]-u*c[2],f])
def project(q,v):
 x,y,z,a,b,c,f,v0=q
 p=(np.asarray(v)-[x,y,z])@rotation(a,b,c).T
 return p[...,:2]*(f/p[...,2:])+[300,v0]
def solve():
 n=len(priors)
 p0,sd=np.asarray(list(priors.values())).T
 for k,(h,x,f,d)in views.items():
  p0=np.r_[p0,[x,1.61,.08,0,.11,0,f,h*.5+d*.38]]
  sd=np.r_[sd,[1.74,.15,.35,.035,.23,.014,f*.19,d*.68]]
 def decode(z):
  params=p0+z*sd
  return dict(zip(priors,params[:n])),dict(zip(views,params[n:].reshape(-1,8)))
 def delta(z,details=False):
  p,Q=decode(z);A=anchors(p)
  chunks=[z*4.2]
  for k,q in Q.items():
   err=project(q,np.vstack([A[t]for t in obs[k]]))-np.concatenate(list(obs[k].values())).reshape(-1,2)
   chunks.append(err.reshape(-1))
   if details:
    print(k,np.round(q,3),'RMS',round(np.sqrt(np.mean(np.sum(err**2,axis=1))),3))
    vals=np.repeat(list(obs[k]),[len(A[t])for t in obs[k]])
    print('  ',[(v,r.round(1).tolist()) for v,r in zip(vals,err) if np.linalg.norm(r)>11])
  return np.concatenate(chunks)
 res=least_squares(delta,np.zeros(len(p0)),loss='soft_l1',f_scale=5.,ftol=2.e-8)
 delta(res.x,True)
 p,Q=decode(res.x)
 print(' '.join(k+'='+str(round(v,3))for k,v in p.items()))
 return p,Q
def zenith(row):
    # Twelve I14 landmarks on the principal axes of the oval, at the
    # opening, fresco spring and lower lip. Authority for vertical is
    # the common optical axis, not the edges of the cropped print.
    x,y,z=13.495,1.57,-.034
    points=[];uv=[]
    for (h,scale,d),sample in [
      ((34.568,.214,0),[(1919,2103),(1722,2348),(1913,2595),(2112,2353)]),
      ((26.259,1.,0),[(1921,791),(646,2357),(1911,3879),(3185,2348)]),
      ((19.365,1.,-.63),[(1920,401),(355,2350),(1913,4290),(3479,2358)]),
    ]:
        for i,(u,v) in enumerate(sample):
            a=i*np.pi/2
            points.append([x+np.cos(a)*(7.315*scale+d),h,z+np.sin(a)*(6.073*scale+d)])
            uv.append([u,v])
    points=np.asarray(points)
    def residual(q):
        eye=[q[0],y,q[1]]
        others=points-eye
        return (np.array(row['size'])/2-others[:,[2,0]]*(q[2]/others[:,1:2])-uv).ravel()
    q=least_squares(residual,[x,z,5178.]).x
    eye=np.array([q[0],y,q[1]])
    fit=np.sqrt(np.mean(np.sum(residual(q).reshape(-1,2)**2,axis=1)))
    return {'key':'i14','eye':eye.round(6).tolist(),'target':(eye+[0,30.,0]).round(6).tolist(),
            'up':[1,0,0],'fov':round(np.degrees(2*np.arctan(row['size'][1]/(2*q[2]))),6),
            'offsetY':0,'source':row['source'],'file':row['file'],'size':row['size'],
            'marks':len(points),'fitWidth':row['size'][0],'rms':round(float(fit),3)}

def cameras(p,Q):
    result=[]
    book=json.loads(Path(__file__).with_name('francis_inside_media.json').read_text())
    A=anchors(p)
    for k,q in Q.items():
        img=np.concatenate(list(obs[k].values())).reshape(-1,2)
        err=project(q,np.vstack([A[t]for t in obs[k]]))-img
        rms=np.sqrt(np.mean(np.sum(err**2,axis=1)))
        src=book[str(k)]
        h,x,f,d=views[k]
        r,minus_up,heading=rotation(*q[3:6])
        h=600*src['size'][1]/src['size'][0]
        fov=np.degrees(2*np.arctan(.5*h/q[6]))
        result.append({
            'key':'i'+str(k),'eye':q[:3].round(6).tolist(),
            'target':(q[:3]+heading*18).round(6).tolist(),'up':(-minus_up).round(8).tolist(),
            'fov':round(fov,6),'offsetY':round(2*q[-1]/h-1,8),
            'source':src['source'],'file':src['file'],'size':src['size'],
            'marks':len(img),'fitWidth':600,'rms':round(float(rms),3),
        })
    result.append(zenith(book['14']))
    return result

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    p,Q=solve()
    (OUT/'register.json').write_text(json.dumps({'model':p,'camera':{k:v.tolist()for k,v in Q.items()}},indent=2))
    Path(__file__).with_name('francisInterior.json').write_text(json.dumps(cameras(p,Q),ensure_ascii=False,indent=2)+'\n')
