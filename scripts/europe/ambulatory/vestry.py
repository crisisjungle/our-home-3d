#!/usr/bin/env python3
"""Joint resection of the two vestry portals from Dall'Orto photographs.

Measured in metres relative to the church grid. A paired landmark has an
unknown half-width, height and relief depth. The door opening and inside
jamb height transfer the scale from the Vallardi plate and floor.py.
A focal prior uses 2048 px x 22.7 mm and the lens setting where EXIF
survives; the offsets absorb the noncentral crop. Small-radius projection
terms are fitted for the original lens. This is a constrained bundle fit.
"""
from pathlib import Path
import os, sys, json
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares


def estimate(cams,marks,tol=1.75):
    lookup={}
    names=list(marks)
    cal=np.array([[*first,ref*2048/(22.7*width)*f,0,0,-.042 if f<=24 else 0] for ref,width,f,first in cams.values()])
    facts=[]
    for k,(ref,w,mm,first) in cams.items():
        facts.append([.83,.098,1.15,.165,.192,.052,ref*2048/(22.7*w)*mm*.039,
            ref*(.006 if w==2048 else .073),ref*(.009 if w==2048 else .116),.059 if mm>24 else .071])
        lookup[k]=[]
    for j,(name,(a,b,*m)) in enumerate(marks.items()):
        for k,item in zip(cams,m):
            if item is None:continue
            if len(item)==3:  # signed x for unpaired controls such as an arm
                lookup[k].append((j,*item))
            elif len(item)==2:
                lookup[k].append((j,0.,*item))
            else:
                if item[0]!=None:lookup[k].append((j,-1.,*item[:2]))
                if item[2]!=None:lookup[k].append((j,1.,*item[2:]))
    lookup={k:np.array(q,dtype=float).T for k,q in lookup.items()}
    geo=np.array([m[0] for m in marks.values()],dtype=float)
    bound=np.array([m[1] for m in marks.values()],dtype=float)
    ref=np.r_[cal.ravel(),geo.ravel()]
    sig=np.r_[np.ravel(facts),bound.ravel()]
    def diff(x,check=None):
        poses=x[:cal.size].reshape(cal.shape)
        xyz=x[cal.size:].reshape(-1,3)
        rotations=Rotation.from_euler('YXZ',poses[:,3:6]).as_matrix()
        res=[(x-ref)/sig]
        for (k,(index,side,u,v)),R,pose in zip(lookup.items(),rotations,poses):
            f,du,dv,r=pose[6:]
            p=xyz[index.astype(int)]
            p[:,0]*=side
            q=(p-pose[:3])@R
            u1=q[:,0]/(-q[:,2]);v1=q[:,1]/q[:,2]
            factor=f*(1+r*(u1**2+v1**2))
            xu=u1*factor+du-u
            yv=v1*factor+dv-v
            if check is not None:
                check[k]=[pose,R,np.c_[index,side,xu,yv]]
            res.append(np.r_[xu,yv]/tol)
        return np.concatenate(res)
    for k,(index,side,u,v) in lookup.items():
        u-=cams[k][0]/2
        v-=cams[k][0]*heights[k]/(2*cams[k][1])
    sol=least_squares(diff,ref,x_scale='jac',loss='soft_l1',f_scale=2.12,max_nfev=120)
    states={}
    diff(sol.x,states)
    return dict(zip(names,sol.x[cal.size:].reshape(-1,3))),states
heights={195:1912,196:1672,197:1752,198:1360,127:1984,128:1360,129:1360,130:1360,131:1329}
southC={
    195:(629,1200,28,[3.62,1.54,6.51,.51,.412,.01]),
    196:(600,1124,18,[-.16,1.563,4.69,-.038,.428,-.01]),
    197:(588,1288,22,[.0,1.539,4.972,0.,.447,.006]),
    198:(780,2048,18,[-.079,1.451,3.636,-.004,.62,.004])
}


southM={
    # half-width, height, depth, a priori uncertainties, then xy in each view
    'opening':([.578,2.012,.165],[.027,.037,.036],[267,941,402,933],[202,776,403,776],[204,764,403,763]),
    'jamb':([1.189,2.02,.293],[.08,.046,.05],[160,948,476,930],[93,776,524,777],[95,763,511,760]),
    'quads':([.43,2.246,.198],[.067,.068,.048],[275,915,378,909],[237,741,375,742],[238,731,368,731]),
    'outerQuad':([.948,2.246,.296],[.054,.062,.049],[183,914,454,904],[125,740,491,741],[130,727,481,726]),
    'architrave':([.572,2.49,.188],[.07,.067,.055],[244,878,398,870],[201,699,405,700],[205,697,400,697]),
    'notch':([.567,2.631,.269],[.062,.071,.052],[245,851,402,841],[202,673,405,673],[205,672,401,671],[250,467,455,465]),
    'maidens':([.574,2.696,.248],[.058,.077,.059],[245,830,391,818],[205,649,402,650],[205,642,405,643],[251,440,458,435]),
    'crown':([.572,2.971,.239],[.071,.103,.062],[248,786,385,774],[208,600,399,601],[216,596,393,596],[259,394,451,390]),
    'lowerW':([.597,3.051,.182],[.065,.11,.048],[251,770,393,755],[209,580,400,580],[216,578,398,578],[261,377,452,373]),
    'lowerU':([.599,3.686,.183],[.066,.121,.057],[257,666,398,649],[211,476,391,476],[218,473,395,472],[264,278,446,275]),
    'censer':([.01,3.808,.307],[.032,.117,.071],[330,639],[299,452],[306,453],[352,260]),
    'throne':([.586,3.885,.221],[.077,.153,.069],[257,633,396,612],[213,440,390,440],[220,440,391,440],[264,250,445,246]),
    'throneTop':([0,4.424,.222],[.031,.151,.064],[330,542],[302,359],[305,364],[353,183]),
    'risen':([0,4.887,.247],[.018,.19,.064],[332,467],[303,294],[306,301],[354,131]),
    'inner':([0,5.197,.203],[.037,.25,.061],[327,428],[304,258],[307,263],[352,103]),
    'outer':([0,5.714,.235],[.03,.33,.072],[311,358],[302,189],[304,202],[349,50]),
    'baluster':([0,6.21,.18],[.03,.45,.048],[320,294],[299,141],[307,155]),
    'finial':([0,6.771,.176],[.04,.568,.055],[319,202],[300,65],[306,69]),
    'pillar':([1.041,2.94,.518],[.122,.109,.08],[158,779,456,754],[112,584,492,580],[123,577,488,572],[157,366,540,358]),
    'wing':([.762,3.051,.297],[.094,.14,.062],[221,762,427,745],[173,572,424,568],[188,571,427,566],[223,361,487,358]),
    'bead':([.769,3.80,.289],[.09,.149,.06],[222,646,427,616],[178,451,421,448],[190,450,422,446],[233,258,473,252]),
    'posts':([1.041,5.5,.234],[.085,.338,.09],[194,415,454,351],[152,216,441,212],[172,222,454,212],[225,67,479,60]),
    'columns':([1.015,6.687,.194],[.087,.52,.071],[211,214,445,149],[174,56,415,57],[188,74,427,68]),
}

northC={
    127:(546,1076,24,[.1,1.559,6.38,.016,.433,.0]),
    128:(838,2048,18,[-.23,1.58,3.16,-.074,.8,0]),
    129:(778,2048,27,[.164,1.6,2.448,.08,.496,-.006]),
    130:(655,2048,40,[.03,1.65,2.264,.054,.342,0])
}
northM={
 'opening':([.564,2.021,.155],[.026,.036,.044],[140,992,345,992],None,None,[94,351,None,None]),
 'quads':([.38,2.199,.185],[.057,.044,.053],[176,966,310,965],None,[277,482,578,478],[197,277,579,276]),
 'centre':([0,2.199,.185],[.02,.045,.037],[242,966],None,[426,479],[392,278]),
 'wing':([.752,2.199,.29],[.069,.05,.065],[103,964,382,965],None,[130,476,717,470],[12,264,None,None]),
 'doorhead':([.559,2.391,.174],[.036,.044,.063],[141,924,343,924],None,[203,416,640,413],[101,200,None,None]),
 'spring':([.532,2.487,.226],[.075,.094,.051],[145,896,342,895],None,[208,355,634,351],[111,123,650,121]),
 'face':([0,2.913,.218],[.019,.095,.054],[241,824],None,[417,220]),
 'arch':([0,2.997,.232],[.017,.104,.069],[240,803],None,[416,194]),
 'five':([.632,2.728,.229],[.07,.114,.066],[125,866,354,867],None,[178,277,661,271]),
 'five2':([.36,3.047,.234],[.081,.14,.073],[174,802,308,801],None,[275,173,551,165]),
 'topProphet':([0,3.171,.221],[.05,.125,.081],[239,778],[420,546],[411,131]),
 'eleven':([.137,3.441,.202],[.046,.127,.069],[212,740,266,739],[388,511,450,507],[365,64,461,64]),
 'headcornice':([1.104,3.57,.271],[.075,.153,.064],[55,704,423,700],[193,471,636,458],[59,23,756,19]),
 'spirit':([0,3.758,.226],[.03,.174,.062],[240,671],[416,434]),
 'band':([.56,3.963,.183],[.046,.197,.062],[149,648,331,646],[310,405,516,399]),
 'tabernacle':([.547,4.292,.231],[.058,.208,.053],[149,594,326,591],[325,355,500,352]),
 'glory':([0,4.992,.171],[.03,.312,.077],[236,467],[410,277]),
 'trad':([0,5.74,.189],[.032,.343,.061],[237,376],[410,209]),
 'medallion':([0,6.034,.17],[.022,.343,.083],[236,339],[407,188]),
 'canopy':([0,6.694,.25],[.02,.412,.082],[237,245],[405,148]),
 'cross':([0,8.399,.21],[.022,.52,.102],[241,30],[406,56]),
 'wings':([.924,3.791,.335],[.063,.156,.073],[83,675,399,667],[217,426,616,416]),
 'angels':([.674,3.791,.316],[.068,.157,.071],[126,671,354,667],[280,424,547,417]),
 'post':([.811,5.134,.374],[.078,.306,.066],[114,435,357,429],[286,245,538,235]),
 'spire':([.964,7.44,.214],[.08,.375,.052],[115,151,373,141],[308,100,509,93]),
 'innerPost':([.599,8.02,.256],[.059,.455,.044],[164,92,321,84],[348,74,467,71])
}


def output(cams,marks,centre,side):
    geometry,fits=estimate(cams,marks)
    def coords(v):
        return [round(float(t),8) for t in v]
    res={'x':centre,'s':side,'marks':{k:coords(v) for k,v in geometry.items()},'frames':{}}
    for k,(pose,R,e) in fits.items():
        width,pixels,mm,beg=cams[k]
        height=width*heights[k]/pixels
        f=pose[6]
        anchor=np.array([centre,0,side*19.2])
        signs=np.array([-side,1.,-side])
        eye=anchor+signs*pose[:3]
        a={
          'width':width,'height':round(height,7),'f':round(float(f),8),
          'lens':coords(pose[7:]),'centre':coords(pose[:3]),'basis':coords(R.T.ravel()),
          'eye':coords(eye),'target':coords(eye-signs*R[:,2]*4),'up':coords(signs*R[:,1]),
          'fov':round(float(2*np.degrees(np.arctan(.5*height/f))),6),
          'hShift':round(float(-2*pose[7]/width),7),'shift':round(float(-2*pose[8]/height),7),
          'n':len(e),'rms':round(float(np.mean((e[:,2:]**2).sum(1))**.5),3)}
        res['frames'][k]=a
        print(k,width,'px on',len(e),'landmarks',a['rms'],a['eye'])
    return res

if __name__=='__main__':
    # Vallardi pl. V in vall58: the central openings are near x=1199 and
    # x=1195, to the west of engaged piers at x=1155 and x=1151.
    r=[output(northC,northM,123.76,-1),output(southC,southM,123.812,1)]
    path=Path(__file__).resolve().parent/'vestry.json'
    path.write_text(json.dumps(r,indent=2)+'\n')
