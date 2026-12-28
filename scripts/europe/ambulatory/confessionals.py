"""Four confessionals in the 2026 walk.
Fit only objects visible at each instant. The 2007 plates have neither
the confessionals nor the lamp. Do not draw their fronts over the stone.
"""
from dedication import *
# Each x can move separately. The plain cabinet on the north side of the
# inscription has a level cornice. The three other gables share proportions.
def boxes(P):
    x1,x2,x3,x4,d1,d2,d3,d4,w,W,h,H,crest,post,back,deck=P
    return [[x,d,W if j==1 else w,H if j==1 else h,post if j==1 else crest,back,deck]
        for j,(x,d) in enumerate(zip([x1,x2,x3,x4],[d1,d2,d3,d4]))]
def cabinet(P):
    ward={}
    for j,(x,d,w,h,b,k,a) in enumerate(boxes(P)):
        # tip, soffit, second corner, platform and sides
        ward[str(j)+'t']=[x,b,d-.111]
        for s,n in [(-1,'l'),(1,'r')]:
            ward[str(j)+n]=[x+s*w,h,d]
            ward[str(j)+n+'b']=[x+s*(w-.065),a,d-.039]
            ward[str(j)+n+'h']=[x+s*(w-.155),h-.051,k]
            ward[str(j)+n+'e']=[x+s*(w-.158),a,k]
    return ward
wood0=[-4.713,-2.47,2.519,4.821,1.407,1.385,1.24,1.297,.811,.861,2.579,2.713,3.104,3.081,.21,.057]
woodD=[.294,.25,.254,.348,.237,.214,.216,.233,.121,.137,.115,.159,.199,.132,.095,.063]
groups=[
 (2237,'0t 0l 0r 0rh 0lb 0rb 0re 1t 1l 1r 1rh 1lb 1rb 1re',
 [191,124,139,181,249,177,306,190,148,395,247,400,303,390,384,102,304,147,454,129,498,147,315,411,457,424,494,404]),
 (2239,'1t 1l 1r 1rh 1lb 1rb 1re 2t 2l 2r 2lb',
 [212,110,113,152,301,148,333,175,123,461,301,466,332,439,778,91,673,158,869,154,719,457]),
 (2242,'1t 1l 1r 1rh 2t 2l 2r',[175,229,67,270,268,266,298,285,737,218,644,288,823,290]),
 (2271,'2t 2l 2r 2lh 2lb 2rb 2le 3t 3l 3r 3lh 3lb 3rb 3le',
 [373,47,277,120,444,118,261,110,298,381,426,380,264,370,587,84,522,145,640,142,468,145,535,371,623,362,476,350])]
# Hold-out: a separate oblique walk from the north. Estimate its camera
# with visible sill and cabinet corners only. Compare the corner cross
# tips, armchairs and feet that were not used to establish that camera.
def combined(P,poses,test=False):
    template3d=template(P)
    init=np.r_[wood0,np.concatenate([poses[t] for t,_,_ in groups])]
    sd=np.r_[woodD,np.tile([.222,.054,.231,.069,.048,.018,22],len(groups))]
    def cost(x,log=False):
        def rms(a):return np.sqrt((a*a).sum(axis=-1).mean()).round(3)
        out=[(x-init)/sd]
        cub=cabinet(x[:16])
        cams=x[16:].reshape(-1,7)
        for j,((t,fields,img),cam) in enumerate(zip(groups,cams)):
            *_,old,xy,hold=frames[t]
            oldmarks=np.array([not b and not n.startswith('lip') for n,b in zip(old,hold)])
            fit=proj(cam,[template3d[n] for n in old])-xy
            out.append(fit[oldmarks].ravel()/3.96)
            params=fields.split()
            obs=proj(cam,[cub[n] for n in params])-np.array(img).reshape(-1,2)
            score=np.array([n in ['0rh','1rh','2lh','3lh','0re','1re','2le','3le'] for n in params])
            out.append(obs[~score].ravel()/5.11)
            if log:
                print('case',t,'legacy',rms(fit[oldmarks]),'block',rms(obs[~score]),'side',rms(obs[score]))
                print(' '.join(n+str(row.round(0).astype(int).tolist()) for n,row in zip(params,obs) if np.linalg.norm(row)>7))
        out.append(np.diff(x[4:8])/.164)
        return np.concatenate(out)
    f=least_squares(cost,init,loss='soft_l1',f_scale=1.84,x_scale='jac',max_nfev=70)
    print(f.x[:16].round(5))
    cost(f.x,True)
    return f.x[:16],dict(zip([t for t,k,q in groups],f.x[16:].reshape(-1,7)))

# Additional passes at 37:14 and 39:33–39. The oblique nameplate is
# screened by the fourth enclosure, and so never reused to fix its depth.
sideViews=[
 (2234,[2.312,1.53,7.85,.542,.102,.004,706],
    '0t 0l 0r 0rh 0lb 0rb 0re 1t 1l 1r 1rh 1lb 1rb 1re flutel kneel fluter kneer slab0 slab1 slab2 slab3 footl footr lamp lampFoot',
    [231,132,187,188,292,183,350,190,205,399,286,407,341,392,414,109,340,155,486,135,534,153,351,414,489,430,536,414,595,66,602,312,808,69,809,311,642,326,765,326,768,377,643,371,608,418,818,438,684,231,686,451],
    '1t 0t 0re 1re lampFoot'),
 (2373,[-7.241,1.562,8.101,-.708,.021,0.,717],
    '0t 0l 0r 0lh 0lb 0rb 0le 1l 1r 1lh 1lb 1rb 1le crest cornicel cornicer lampFoot 2t',
    [368,178,334,204,396,208,294,207,340,345,386,343,301,343,435,204,490,215,400,206,440,338,486,334,405,330,495,110,424,170,537,193,525,327,581,207],
    '0t 2t 0le 1le lampFoot'),
 (2374,[-7.376,1.57,7.715,-.721,.102,.003,738],
    '0t 0l 0r 0lh 0lb 0rb 0le 1l 1r 1lh 1lb 1rb 1le crest cornicel cornicer lampFoot 2t 2lb 3rb',
    [302,130,261,176,343,180,208,174,265,352,333,346,216,343,395,171,464,178,345,176,398,336,456,330,352,326,455,58,381,127,520,159,501,320,568,179,546,312,621,298],
    '0t 2t 0le 1le lampFoot'),
 (2379,[-6.45,1.56,6.148,-1.07,.123,.009,711],
    '0t 0r 0rb 1l 1r 1lh 1lb 1rb 1le crest cornicel cornicer lampFoot 2t 2lb 3rb',
    [26,146,87,215,56,449,157,207,244,222,82,211,153,434,229,415,91,411,236,84,123,146,315,190,286,403,361,229,341,389,411,370],
    '0t 2t 1le lampFoot')]
def compare(P,wood):
    points={**template(P),**cabinet(wood)}
    for t,start,keys,px,excluded in sideViews:
        names=keys.split()
        pos=np.array([points[k] for k in names])
        ref=np.array(px).reshape(-1,2)
        m=np.array([k not in excluded.split() for k in names])
        sd=np.r_[.876,.13,1.04,.238,.058,.024,73]
        def loss(x):
            return np.r_[(x-start)/sd,(proj(x,pos[m])-ref[m]).ravel()/4.7,max(0,x[2]-8.367)/.02]
        cam=least_squares(loss,start,loss='soft_l1',f_scale=1.67).x
        print(t,cam.round(3))
        diff=proj(cam,pos)-ref
        print(' '.join(n+str(f.round().astype(int).tolist()) for n,f in zip(names,diff) if np.linalg.norm(f)>6))
        yield t,cam,diff[m],diff[~m]

def marble(P,printout=False):
    # 37:56, white shell and black rosettes. The pair of rosettes
    # in the bottom corners is not used to solve the camera.
    obs=np.float64([[0,0,558,259],[-1,-1,259,129],[0,-1,553,140],[-1,0,135,225],[-.5,.5,282,356],[.5,-.5,744,210],
        [-.5,-.5,374,171],[-1.5,-.5,70,153],[-.5,-1.5,408,109],[-1.5,-1.5,174,92]])
    A=np.r_[-.186,1.47,7.67,.08,-.435,.015,720,4.895,1.758,1.754]
    S=np.r_[.44,.13,.41,.139,.136,.048,62,.283,.021,.021]
    L=template(P)
    base=np.array([L[n] for n in ('lampFoot','footl','footr')])
    def data(q):
        x,y=obs[:,:2].T
        a=np.c_[x*q[8]+P[0],np.zeros(len(x)),y*q[9]+q[7]]
        return proj(q[:7],a)-obs[:,2:],proj(q[:7],base)-[[549,92],[444,62],[642,70]]
    def residual(q):
        b,d=data(q)
        return np.r_[(q-A)/S,b[:7].ravel()/5.4,d.ravel()/5.03,(q[8]-q[9])/.026]
    q=least_squares(residual,A,loss='soft_l1',f_scale=1.98).x
    b,d=data(q)
    if printout:print('floor',q.round(5),b.round(1),d.round(1))
    return q,camera(2276,q[:7],np.vstack((b[:7],d)),b[7:])
def record_solution():
    allFrames()
    P,cams=solution()
    wood,pose=combined(P,cams)
    paper={}
    walk={}
    booths=cabinet(wood)
    for i,p in cams.items():
        a=pose.get(i,p)
        tr,ext=stat(i,a,P)
        if i in pose:
            t,f,im=next(g for g in groups if g[0]==i)
            nm=f.split()
            delta=proj(a,[booths[n] for n in nm])-np.array(im).reshape(-1,2)
            h=np.array([n.endswith(('h','e')) for n in nm])
            tr=np.vstack((tr,delta[~h]))
            ext=np.vstack((ext,delta[h]))
        rec=camera(i,a,tr,ext)
        if i>200:walk[i]=rec
        else:paper[i]=rec
    for i,a,r,h in compare(P,wood):walk[i]=camera(i,a,r,h)
    ground,walk[2276]=marble(P,True)
    tojson=lambda x:json.dumps(x,ensure_ascii=False,indent=2)+'\n'
    body=dict(tablet=P.round(6).tolist(),wood=wood.round(6).tolist(),floor=ground[7:].round(6).tolist())
    (out/'dedication.json').write_text(tojson(body))
    (here/'dedication.json').write_text(tojson(dict(photos=paper,walk=dict(sorted(walk.items())))))
    for key,rec in sorted(walk.items()):print(key,rec['n'],rec['rms'],rec['check'],rec['checkRms'])
if __name__=='__main__':record_solution()
