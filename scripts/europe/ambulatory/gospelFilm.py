#!/usr/bin/env python3
"""Camera recovery from the walk at the Gospel window.

Video observations transcribed by hand from the player at 873 x 491.
Three camera positions, then the tilt upward. Position priors are not
survey data. The lamp and circle points are withheld from all fits.
"""
from rosario import *
film='https://www.youtube.com/watch?v=cOk9BnCo3ls&t='
raw=[{"t":2183,"case":[342,100,547,57,552,432,333,412],"carving":[257,202,338,194,334,334,267,334],"slab":[562,124,710,96,714,334,570,333,627,86,636,243,587,338,691,339,693,365,591,358],"marks":[106,144,105,163,97,352,154,430,548,473],"silk":[388,157,485,142,483,327,389,328],"ring":[585,240,697,240,638,182,636,297]},
{"t":2187,"case":[293,67,561,25,573,452,287,441],"carving":[175,183,290,174,277,346,187,345],"slab":[583,101,752,80,756,341,592,342,668,62,673,236,616,344,741,343,741,375,620,369],"silk":[359,137,486,125,487,337,359,335],"ring":[607,237,738,233,674,173,674,297]},
{"t":2192,"case":[222,171,501,150],"carving":[78,282,212,281,186,471,69,472],"slab":[520,225,679,218,691,469,535,469,600,197,615,365],"silk":[294,246,429,240,422,464,279,462],"ring":[550,362,675,365,610,297,619,426],"lights":[[1,48,114],[2,121,108],[3,198,101],[4,247,91],[5,322,84],[6,390,78],[7,459,72],[8,535,66],[9,609,60],[10,670,53],[11,744,46],[12,832,39]]},
{"t":2196,"lights":[[0,23,471],[1,69,466],[2,137,459],[3,204,450],[4,259,448],[5,335,436],[6,397,429],[7,467,420],[8,532,411],[9,605,405],[10,684,402],[11,755,389],[12,829,380]]}]

def proj(p,q):
    M=Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    xyz=(np.atleast_2d(q)-p[:3])@M
    uv=xyz[:,:2]/(-xyz[:,2:])
    return uv*[p[6],-p[6]]+[436.5,245.5]

def rectangle(l,r,base,h,d):
    return [[l,base+h,d],[r,base+h,d],[r,base,d],[l,base,d]]
C,W=-.09378,1.41946
model={
 'case':rectangle(C-W,C+W,.47973,3.80406,.20468),
 'carving':[[-2.934,3.25,.142],[-1.556,3.25,.142],[-1.62,1.45,.11],[-2.863,1.45,.11]],
 'slab':[[1.55,3.647,.143],[3.003,3.647,.143],[2.986,1.493,.129],[1.566,1.493,.129],
     [2.2755,3.881,.124],[2.2755,2.344,.062],[1.792,1.426,.021],[2.759,1.426,.021],
     [2.759,1.153,.021],[1.792,1.153,.021]],
 'silk':rectangle(-.758,.656,1.461,2.141,.192),
 'ring':[[1.69,2.344,.061],[2.856,2.344,.061],[2.2755,2.909,.061],[2.2755,1.78,.061]],
 'lamps':[[-6.474,4.497,.391],[-6.492,4.193,.391]]}
# In Arendt's independent 4:3 negative, five feet and the jamb can
# be seen above the case. The coping hides the rest. One centre is
# withheld for a cross-check. Only a single cut in the film sees both
# the case and sufficient window divisions, so constrain with this view.
arendt=np.float64([[0,329,102.5],[1,365,91],[2,410.5,81],[3,458.5,60],[4,507.5,42]])
G0=[9.47,5.607,-.59]
def registeredPane():
    shot=np.array(json.loads((here/'rosario.json').read_text())['pose'])
    framePx=rotate(shot)[0]
    glass=np.array(raw[2]['lights'])
    initial=np.r_[1.91,1.602,7.4479,.1611,.2508,.0008,803.,G0]
    sigma=np.r_[.87,.112,.88,.129,.056,.021,55.,.38,.138,.291]
    P,Q,*_=gather({k:j for k,j in raw[2].items() if k!='lights'})
    def points(q,marks):
        w,y,d=q[-3:]
        return np.array([[w*(j/12.-.5),y,d] for j in marks[:,0]])
    def data(p):
        return (proj(p[:7],P)-Q,proj(p[:7],points(p,glass))-glass[:,1:],
          framePx(points(p,arendt))-arendt[:,1:])
    def loss(p):
        e,f,g=data(p)
        return np.r_[(p-initial)/sigma,(e/3.25).ravel(),(f/5.35).ravel(),(g[[0,1,3,4]]/2.65).ravel()]
    fit=least_squares(loss,initial,x_scale='jac',loss='soft_l1')
    q=fit.x
    e,f,g=data(q)
    print('solid, panes, jamb, reserved foot 2',metric(e),metric(f),metric(g[[0,1,3,4]]),metric(g[[2]]))
    print('registered glazing',q[-3:].round(6))
    return q[-3:]
sash=np.linspace(-G0[0]*.5,G0[0]*.5,13)
def gather(row):
    P=[];Q=[];V=[];Z=[]
    for key in ['case','carving','slab','silk','ring','marks','lights']:
        if key not in row:continue
        if key=='lights':
            for j,x,y in row[key]:
                P.append([sash[j],G0[1],G0[2]])
                Q.append([x,y])
            continue
        if key=='marks':
            V.extend(model['lamps']);Z.extend(np.float64(row[key][:4]).reshape((-1,2)))
            continue
        obs=np.float64(row[key]).reshape((-1,2))
        if key=='ring':V.extend(model[key]);Z.extend(obs)
        else:P.extend(model[key][:len(obs)]);Q.extend(obs)
    return np.array(P),np.array(Q),np.array(V),np.array(Z)
def metric(q):return round(float(np.mean(np.sum(q*q,axis=-1))**.5),3) if len(q) else None
def solve(row,initial,diag=False):
    P,Q,V,Z=gather(row)
    sd=np.r_[2.57,.113,2.1,.32,.437,.063,95.]
    def loss(p):
        eye=centre+frame@p[:3]
        clearance=min([np.hypot(eye[0]-x,eye[2]-z) for x,z in [(134.4,9.6),(140.,4.1)]])
        return np.r_[(p-initial)/sd,((proj(p,P)-Q)/2.92).ravel(),max(0.,2.288-clearance)/.003,max(0.,8.881-eye[2])/.002]
    result=least_squares(loss,initial,x_scale='jac',loss='soft_l1',f_scale=1.875,max_nfev=400,bounds=([-3,1.481,4.,-1.,-.4,-.16,608.],[7.4,1.82,12.,1.,1.39,.156,918.]))
    p=result.x
    t=row['t']
    R=Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    E=centre+frame@p[:3]
    err=proj(p,P)-Q
    hErr=proj(p,V)-Z if len(V) else []
    print(t,len(P),metric(err),len(V),metric(hErr))
    if diag:print(np.rint(err).astype(int).tolist())
    q=lambda a:a.round(7).tolist()
    return dict(t=t,source=film+str(t)+'s',w=873,h=491,n=len(P),rms=metric(err),holdouts=len(V),holdRms=metric(hErr),
       eye=q(E),target=q(E-6*frame@R[:,2]),up=q(frame@R[:,1]),fov=round(float(np.degrees(2*np.arctan(245.5/p[6]))),6))
if __name__=='__main__':
    G0=registeredPane()
    sash=np.linspace(-G0[0]*.5,G0[0]*.5,13)
    (here.parents[2]/'web/europe/inside/ambulatory/opening.json').write_text(json.dumps(
        dict(width=round(float(G0[0]),6),sill=round(float(G0[1]),6),z=round(float(1.28+G0[2]),6)),indent=2)+'\n')
    seeds=[[5.51,1.61,6.7,.681,.1,.046,753.],[2.946,1.613,6.507,.457,.111,.034,742.],[2.1,1.61,6.9,.161,.293,.023,737.],[1.337,1.633,6.952,.136,.815,.063,714.]]
    out=[solve(row,start,False) for row,start in zip(raw,seeds)]
    (here/'gospelFilm.json').write_text(json.dumps(out,indent=2)+'\n')
