"""Digital resection for the restored south sacristy of Milan Cathedral.
The 2007 survey defines scale. Marks here use the 2026 photographs.
Centres and depths in m, focal lengths in pixels on the cited frame.
"""
import json
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
from vestryMatch import base,here,photo,sources
import cv2 as cv
old=json.loads((here/'vestry.json').read_text())[1]
names=[7,1,2,3,4,6]
width={7:664,1:750,2:1000,3:1000,4:750,6:1000}
height={7:1180,1:1000,2:750,3:750,4:1000,6:750}
def pix(i):return np.array([width[i],height[i]],dtype='d')
def matrix(a):return Rotation.from_euler('YXZ',a[3:6]).as_matrix()
def project(a,P):
    T=(P-a[:3])@matrix(a)
    t=T[...,:2]*[1,-1]/-T[...,2,None]
    return a[6]*(1+a[9]*np.sum(t*t,axis=-1,keepdims=True))*t+a[7:9]
def look(a,uv):
    q=(uv-a[7:9])/a[6]
    u=q.copy()
    for _ in range(3):
        u=q/(1+a[9]*np.sum(u*u,axis=-1,keepdims=True))
    return np.concatenate([u*[1.,-1.],-(0*u[...,:1]+1)],axis=-1)@matrix(a).T
def back(a,uv,d):
    t=look(a,uv)
    return a[:3]+t*((d-a[2])/t[...,2])[...,None]
def camera(k,a,r,n):
    coord=lambda x:np.round(x,8).tolist()
    R=matrix(a)
    w,h=pix(k)
    q=a[7:9]-[w*.5,h*.5]
    dirs=np.array([-1,1,-1])
    eye=np.array([123.812,0.,19.2])+a[:3]*dirs
    return dict(width=width[k],height=height[k],centre=coord(a[:3]),basis=coord(R.T.ravel()),eye=coord(eye),
        target=coord(eye-4*dirs*R[:,2]),up=coord(dirs*R[:,1]),f=round(float(a[6]),7),
        lens=coord(np.r_[q,a[9]]),fov=round(float(np.degrees(2*np.arctan(h/2/a[6]))),7),
        hShift=round(float(-2*q[0]/w),7),shift=round(float(-2*q[1]/h),7),n=n,rms=round(float(r),3))
seven={
'opening':[201,1141,454,1140],'jamb':[74,1141,583,1140],
'quads':[240,1100,415,1100],'outerQuad':[104,1102,546,1102],
'architrave':[201,1059,456,1059],'notch':[209,1013,453,1013],
'maidens':[209,983,451,983],'crown':[212,929,449,929],
'lowerW':[209,898,452,898],'lowerU':[209,760,451,760],
'censer':[330,727],'throne':[209,710,451,710],'throneTop':[331,597],
'risen':[331,489],'inner':[332,439],'outer':[329,340],
'baluster':[330,245],'finial':[330,99],
'pillar':[94,904,566,904],'wing':[161,892,499,892],
'bead':[171,722,489,722],'posts':[130,366,547,363],
'columns':[144,84,524,81]}
def controls(src,marks):
    vs=[];ds=[];qs=[]
    for k,v in marks.items():
        for s,t in zip([-1,1] if len(v)==4 else [0],np.reshape(v,(-1,2))):
            vs.append(np.asarray(src[k])*[s,1,1])
            qs.append(t)
            ds.append(str(s)+' '+k)
    return np.asarray(vs),np.asarray(qs),ds
def master(show=False):
    v,t,desc=controls(old['marks'],seven)
    a=np.array([.095,1.61,6.91,.013,.413,0.,1651.,333,590,0.])
    sig=np.array([.35,.155,2.65,.07,.103,.021,215.,62.,91.,.05])
    cost=lambda c:np.r_[(c-a)/sig,((project(c,v)-t)/6.).ravel()]
    sol=least_squares(cost,a,loss='soft_l1',x_scale='jac',ftol=1e-13)
    b=sol.x
    if show:
        print('solution',np.round(b,5),sol.cost)
        for m,p,q,obs in zip(desc,v,t,project(b,v)):
            print(m,np.round(obs-q,1),'@',np.round(back(b,q,p[2]),3))
    return b
# Pixel pairs in corresponding areas. Centres are the same named
# sculptural features, with deliberately weak priors on normal relief.
# Image 5 is a re-crop of 4, excluded from geometry.
items=[]
def mark(x,y,d,t=None,c1=None,c2=None,c3=None,c4=None,c6=None):
    pairs={7:[x*.5,y*.5+(329.5 if t=='hi' else 660.)]}
    for i,pt in zip((1,2,3,4,6),(c1,c2,c3,c4,c6)):
        if pt is not None:
            pairs[i]=np.array(pt,dtype='d')*(1.6 if i in [3,6] else 1)
    items.append((pairs,d))
def high(x,y,d,u,v,w=None):mark(x,y,d,'hi',[u,v],c4=w)
high(657,87,.321,370,66)
high(661,314,.213,468,321)
high(592,346,.217,405,390)
high(760,413,.187,581,380)
high(799,476,.148,624,432)
high(518,487,.144,326,572)
high(352,519,.382,133,644)
high(453,294,.333,190,373)
high(470,255,.267,215,343)
high(500,338,.35,248,407)
high(505,271,.279,278,350)
high(255,313,.398,35,477)
high(320,588,.29,75,735,[315,104])
high(384,606,.335,160,751,[390,112])
high(369,642,.354,113,786,[341,126])
high(658,589,.241,469,627)
high(691,623,.237,516,658)
high(548,607,.18,353,705,[551,28])
high(768,615,.17,585,610)
high(460,783,.187,221,935,[461,215])
high(735,779,.161,529,826)
high(843,779,.205,647,772)
high(655,795,.19,451,876,[677,103])
def low(x,y,d,u,v,w=None,z=None):mark(x,y,d,c2=[u,v],c4=w,c3=z)
low(461,124,.186,211,13,[461,215])
low(656,140,.178,487,36,[677,103])
low(412,186,.184,137,98,[440,317])
low(901,188,.184,847,91,None,[167,15])
low(495,230,.156,250,138,[530,312])
low(560,269,.19,345,171,[600,312])
low(641,268,.203,461,160,[689,251])
low(740,266,.19,609,164)
low(488,317,.241,223,185,[513,394])
low(805,320,.239,722,192,None,[62,71])
low(537,350,.27,300,203,[564,411])
low(629,352,.274,447,216)
low(590,456,.198,358,334)
low(420,475,.227,74,357,[470,606])
low(901,476,.227,909,350,None,[110,206])
low(374,310,.291,16,175,[395,453])
low(932,289,.32,937,106,None,[207,51])
mark(322,338,.369,c4=[279,456])
mark(319,256,.375,c4=[316,408])
mark(379,309,.326,c4=[393,449])
mark(346,159,.414,c4=[339,298])
mark(345,200,.394,c4=[334,341])
mark(176,552,.436,c4=[86,730])
mark(242,550,.541,c4=[163,714])
mark(350,559,.505,c4=[293,691])
mark(461,566,.336,c4=[422,691])
mark(535,555,.315,c2=[261,407],c4=[564,642],c6=[178,54])
mark(611,553,.311,c2=[404,400],c4=[652,604],c6=[254,57])
mark(708,552,.33,c2=[590,405],c6=[353,56])
mark(777,554,.343,c2=[729,405],c6=[429,55])
mark(864,557,.332,c2=[906,404],c3=[69,237],c6=[517,56])
mark(903,563,.414,c3=[115,181],c6=[571,24])
mark(944,551,.502,c3=[189,120])
mark(1053,556,.529,c3=[335,129])
mark(1061,607,.538,c3=[334,220])
mark(1164,551,.47,c3=[474,133])
mark(1175,627,.45,c3=[447,307])
mark(486,882,.233,c6=[97,395])
mark(650,882,.235,c6=[296,396])
mark(827,882,.233,c6=[510,394])
mark(912,714,.241,c6=[589,218])
mark(914,650,.227,c3=[113,373],c6=[590,161])
mark(399,719,.218,c6=[32,220])
mark(395,653,.21,c6=[28,161])

def init(i):
    a=master()
    if i==7:return a
    aa={
        1:[.72,1.61,1.83,.6,1.017,-.03],
        2:[.014,1.62,1.515,.008,.81,.0],
        3:[-.145,1.612,1.504,-.68,.744,.0],
        4:[.174,1.62,1.591,.716,.782,.0],
        6:[.06,1.585,1.741,.064,.459,.0]}
    return np.r_[aa[i],(90. if i==1 else 46.)*1250/43.266,pix(i)/2.,0.]
def sigma(i):
    return np.r_[.471,.144,.394,.334,.277,.144,105. if i==1 else 50.,17.,17.,.032]
def samples(i):
    p=np.array([k[7] for k,z in items if i in k])
    q=np.array([k[i] for k,z in items if i in k])
    d=np.array([z for k,z in items if i in k])
    return p,q,d
def bundle(verb=False):
    a=master()
    r=np.array([init(i) for i in names[1:]])
    s=np.array([sigma(i) for i in names[1:]])
    ids=[np.array([j for j,(uv,d) in enumerate(items) if i in uv],dtype=int) for i in names[1:]]
    p=np.array([uv[7] for uv,d in items])
    d=np.array([d for uv,d in items])
    def cost(state,check=False):
        cameras=state[:r.size].reshape(r.shape)
        depth=state[r.size:]
        res=[((cameras-r)/s).ravel(),(depth-d)/.067]
        P=back(a,p,depth)
        for i,J,b in zip(names[1:],ids,cameras):
            t=np.array([items[j][0][i] for j in J])
            proj=project(b,P[J])
            e=proj-t
            if check:
                print(i,np.round(b,4))
                u=np.linalg.norm(e,axis=1)
                print('q',np.round(np.percentile(u,[25,50,75,95,100]),3))
                if verb:print('off',[(int(j),np.round(v).astype('i').tolist()) for j,v,w in zip(J,e,u) if w>27.])
            res.append(e.ravel()/6.8)
        return np.concatenate(res)
    sol=least_squares(cost,np.r_[r.ravel(),d],loss='soft_l1',x_scale='jac',max_nfev=95,ftol=1e-10)
    if verb:cost(sol.x,True)
    C={7:a}
    C.update(dict(zip(names[1:],sol.x[:r.size].reshape(r.shape))))
    return C,sol.x[r.size:]

def common():
    pairs=np.load(base/'portal-matches.npz')
    return {(i,j):np.split(pairs[key]/np.array([photo(i).shape[1]/width[i]]*2+[photo(j).shape[1]/width[j]]*2),2,axis=1)
        for key in pairs for i,j in [map(int,key.split('-'))] if i in names and j in names}
def survey(a,b,u,v):
    """Two-ray intersection in the portal frame; separation measured in px."""
    x=look(a,u);y=look(b,v)
    gap=b[:3]-a[:3]
    z=np.cross(x,y)
    def dot(x,y):return (x*y).sum(-1)
    scale=np.maximum(1e-10,dot(z,z))
    t=dot(np.cross(gap,y),z)/scale
    P=a[:3]+t[:,None]*x
    gap=(gap*z).sum(-1)/np.sqrt(scale)
    return P,gap/np.maximum(.35,t/a[6]*1000)*1000
def check(C):
    for (i,j),(u,v) in common().items():
        P,e=survey(C[i],C[j],u,v)
        k=(P[:,2]>.05)&(P[:,2]<.64)
        print(i,j,len(u),np.round(np.percentile(abs(e),[5,25,50,75,95]),2),k.sum(),np.round(np.median(P,axis=0),2))

def refine(C,D,ties,step=0,verbose=False):
    r=np.array([C[i] for i in names[1:]])
    ref=np.array([init(i) for i in names[1:]])
    prior=np.array([sigma(i) for i in names[1:]])
    prior[:,:3]*=[4,.9,3]
    a=C[7]
    N=len(items)
    p=np.array([uv[7] for uv,d in items])
    h=np.array([d for uv,d in items])
    G=[(i, np.array([j for j,(uv,d) in enumerate(items) if i in uv]),
            np.array([uv[i] for uv,d in items if i in uv])) for i in names[1:]]
    points=[]
    for (i,j),(u,v) in ties.items():
        P,e=survey(C[i],C[j],u,v)
        valid=(P[:,2]>-.11)&(P[:,2]<.8)&(abs(e)<[90.,9.,4.,3.][step])
        pick=np.where(valid)[0]
        if len(pick)>220:pick=pick[np.int32(np.linspace(0,len(pick)-1,220))]
        if len(pick)>6:points.append((i,j,u[pick],v[pick]))
    def vec(x):
        mats=x[:r.size].reshape(r.shape)
        A={7:a}
        A.update(dict(zip(names[1:],mats)))
        dep=x[r.size:]
        orig=back(a,p,dep)
        err=[((mats-ref)/prior).ravel(),(dep-h)/.055]
        for i,J,q in G:
            e=project(A[i],orig[J])-q
            err.append(e.ravel()/[6.1,7.7,8.2,8.8][step])
        for i,j,u,v in points:
            P,epi=survey(A[i],A[j],u,v)
            err.extend([epi/[5.8,2.4,1.5,1.25][step],np.maximum(0.,.084-P[:,2])/.12,np.maximum(0.,P[:,2]-.64)/.12])
        return np.concatenate(err)
    sol=least_squares(vec,np.r_[r.ravel(),D],loss='soft_l1',x_scale='jac',max_nfev=40,ftol=4e-7)
    C={7:a,**dict(zip(names[1:],sol.x[:r.size].reshape(r.shape)))}
    if verbose:
        print(step,sol.cost,sol.nfev)
        for i,c in C.items():
            print(i,np.round(c[[0,1,2,6,9]],3))
    return C,sol.x[r.size:]
def pilot():
    C,D=bundle()
    t=common()
    for i in range(3):
        C,D=refine(C,D,t,i,True)
        np.savez(base/'v-pilot.npz',cams=np.array([C[i] for i in names]),depth=D)
    check(C)
def read(res='v-pilot'):
    q=np.load(base/(res+'.npz'))
    return dict(zip(names,q['cams'])),q['depth']

def record(C,D):
    v,t,desc=controls(old['marks'],seven)
    p=np.array([uv[7] for uv,d in items])
    xyz=back(C[7],p,D)
    frames={}
    for i,c in C.items():
        if i==7:e=project(c,v)-t
        else:
            e=np.array([project(c,xyz[j])-uv[i] for j,(uv,d) in enumerate(items) if i in uv])
        rms=np.sqrt(np.mean(np.sum(e*e,axis=1)))
        a=camera(i,c,rms,len(e))
        a['median']=round(float(np.median(np.linalg.norm(e,axis=1))),3)
        a['p90']=round(float(np.percentile(np.linalg.norm(e,axis=1),90)),3)
        frames[str(i)]=a
        print(i,'marks, median, rms, 90th',len(e),a['median'],a['rms'],a['p90'])
    ties=[]
    for (i,j),(u,v) in common().items():
        P,e=survey(C[i],C[j],u,v)
        ties.append([int(i),int(j),len(e),*[round(float(f),4) for f in np.percentile(abs(e),[50,90])]])
    data={'frames':frames,'epipolar':ties}
    (here/'restored.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def calibrated():
    data=json.loads((here/'restored.json').read_text())
    def unpack(q):
        R=np.array(q['basis']).reshape(3,3)
        return np.r_[q['centre'],Rotation.from_matrix(R.T).as_euler('YXZ'),q['f'],
                     np.r_[q['width'],q['height']]*.5+q['lens'][:2],q['lens'][2]]
    return {int(i):unpack(c) for i,c in data['frames'].items()}
if __name__=='__main__':
    pilot()
    record(*read())
