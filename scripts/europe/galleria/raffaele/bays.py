"""Re-fit the five longitudinal views including 2008 pew positions.
Image coordinates in marks are in the original cameras at study scale.
For the wood edges we measured rectified images, independently of how
the gleam of the flash falls on the back of a bench.
"""
from projection import *
from scipy.optimize import least_squares
def film(p,v):
    X=p@rotation(v).T;q=X[...,:2]/X[...,2:]
    r=np.minimum(np.sum(q*q,-1,keepdims=True),1.5);z=r.copy()
    for _ in range(6):
        d=1+r*(v[6]+v[7]*r)
        r=np.minimum(4.,z*d*d)
    return q*d*v[3]+v[4:6]
# All dimensions above the floor at the entrance, positive depth into church.
# Shared observed points or axes. Right-left positions are approximated at
# the centre of a shaft (not the nearer front of its capital).
marks={
 '2L':[(28,188),0,0,0,0],
 '2R':[(862,186),0,0,0,0],
 '3L':[(192,317),0,(63,264),0,0],
 '3R':[(709,317),0,0,0,0],
 '4L':[(262,376),(103,416),(184,324),0,0],
 '4R':[(641,376),0,0,0,0],
 '5L':[(303,404),(178,438),(259,355),(23,345),0],
 '5R':[(601,404),0,0,0,0],
 '3C':[(199,297),(0,0),(65,249),0,0],
 '4C':[(265,359),(106,402),(186,311),0,0],
 '5C':[(304,395),(179,431),(260,349),0,0],
 '2arc':[(143,121),0,0,0,0],
 '3arc':[(245,248),(42,299),(136,198),0,0],
 '4arc':[(294,321),(155,365),(231,269),0,0],
 'Lrear':[(384,331),(292,359),(383,288),(323,249),(140,271)],
 'Rrear':[(525,329),(438,349),(0,0),(515,206),(307,271)],
 'vault':[(454,266),(363,281),(470,210),(470,99),(225,206)],
 'Ledge':[(358,351),(238,381),(320,300),(149,252),(75,169)],
 'Redge':[(547,351),(440,368),(534,291),(507,101),(366,164)],
 'mouldL':[(374,285),(237,307),(337,219),(192,143),(103,78)],
 'mouldR':[(530,285),(420,294),(531,198),(478,31),(334,79)],
 'cross':[(456,385),(370,415),(457,349),(446,312),(225,324)],
 'corn':[(456,429),(370,455),(456,397),(451,405),(225,371)],
 'rail':[(456,501),(372,530),(452,463),(458,509),(225,474)],
 'angelL':[(408,479),(325,489),(401,425),(376,453),(154,418)],
 'angelR':[(501,479),(422,489),(507,425),(540,436),(289,417)],
 'altarLeft':[(392,505),(310,536),(386,468),(348,518),(132,477)],
 'altarRight':[(518,505),(437,531),(520,472),(0,0),(316,477)],
 'step':[(453,563),0,0,0,0],
 'Rbase':[0,(567,827),(596,691),0,0],
 'LpaintingTL':[0,(239,416),(322,344),(164,312),(46,281)],
 'LpaintingBR':[0,(265,524),(340,455),(275,514),(79,451)],
 'LpaintingTR':[0,(264,430),(345,358),(273,361),(96,328)],
}
# A corner column interrupts the right portion of the 2008 close-up.
# Do not use that apparent edge as the extents of a rear canvas.
for key in ['5L','Rrear','Ledge','Redge','mouldL','mouldR','vault']:
 marks[key][3]=0
marks['Redge'][2]=0
marks['mouldR'][2]=0
marks['angelL'][0]=(408,465)
marks['angelR'][0]=(501,465)
for k,m in marks.items():
 marks[k]=[q if q!=(0,0) else 0 for q in m]
names=['X','bay','last','base','cap','spring','arch','rearX','rearD','rearY','rearR','edgeX','edgeY','mouldX','mouldY','altarD','cross','corn','rail','angelX','angelY','altarX','step','pX','pD','pL','pTop','pBot','frontX','rearOff','capD']
init=[3.03,3.85,20.31,.95,4.31,4.66,1.63,2.48,26.9,7.25,2.18,2.18,6.34,1.73,7.48,24.91,6.36,5.0,2.48,1.41,3.35,1.76,.815,2.47,21.42,3.95,6.023,2.82,.22,.19,.27]
dev=[ .147,.158,.35,.54,.61,.63,.21,.148,.22,.64,.31,.16,.65,.16,.47,.51,.62,.61,.28,.14,.44,.189,.048,.13,.51,.62,.63,.5,.095,.14,.151]
def landmarks(d):
 a=dict(zip(names,d))
 X,w,L,g,cap,spr,arch,rx,rd,ry,rr,ex,ey,mx,my,ad,cy,ny,rail,qx,qy,aw,step,px,pd,pl,py,pb,fx,dz,cd=d
 p={}
 for j in [2,3,4,5]:
  D=L-(5-j)*w
  for suf,s in [('L',-1),('R',1)]:
   p[str(j)+suf]=[s*X,cap,-D]
  p[str(j)+'C']=[-X,spr,-D]
  p[str(j)+'arc']=[-X+fx,spr+arch,-D-w*.5]
 for S,s in [('L',-1),('R',1)]:
  p[S+'rear']=[s*rx,ry,-rd]
  p[S+'edge']=[s*ex,ey,-L+dz]
  p['mould'+S]=[s*mx,my,-L+cd]
  p['angel'+S]=[s*qx,qy,-ad]
 for k,y in [('cross',cy),('corn',ny),('rail',rail)]:p[k]=[0,y,-ad]
 p.update(vault=[0,ry+rr,-rd],altarLeft=[-aw,rail,-ad+.31],altarRight=[aw,rail,-ad+.31],step=[0,step,-L+.63],Rbase=[X,0,-L+3*w])
 p.update(LpaintingTL=[-px,py,-pd],LpaintingBR=[-px,pb,-pd-pl],LpaintingTR=[-px,py,-pd-pl])
 return np.array([p[k]for k in marks])
# 128: axial photograph. Three Dall'Orto poses followed by the close-up.
P0=np.array([[0,1.55,-3.15,.03,13.,.3,822,450,336.5,.00,.0],
 [2.76,1.62,-4.39,.51,10.,-15.6,703,289,435,-.067,.014],
 [2.83,1.152,-4.45,-4.8,6.69,-22.1,703,289,435,-.067,.014],
 [2.61,1.58,-13.88,1.98,10.98,-20.69,703,289,435,-.067,.014],
 [.05,1.22,-15.8,0.,13.,0.,356.,224,300,.00,.00]])
# infer actual heights and depth ratios from multiple views
# The assumed scale of the longitudinal study is maintained across
# the five images. Only the cameras and the pew dimensions are varied.
def fixed_bays():
    data=json.loads((here/'hall.json').read_text())
    D=np.array([data['dim'][name]for name in names])
    P=np.array(P0)
    P[[0,4],:]=data['axial']
    for i,k in enumerate(['0','2','6'],1):
        src=data['source'][k]
        P[i]=src.get('initial',src['pose'])
        P[i,1]-=.438
        P[i,6:9]*=[578/1360,578/1360,870/2048]
    return D,P

# The u=596 mark was an estimate outside the 578-wide picture. Replace
# it with the visible left edge of the granite pier and use the clearance
# past the first pier as a separate (one-sided) visibility condition.
marks['Rbase'][2]=0
def fit():
    D,P=fixed_bays()
    obs=np.array([[(w or (0,0))for w in a]for a in marks.values()]).transpose(1,0,2)
    pts=landmarks(D)
    # Rounded edges in rectified 6450 and 6451 at width 987.
    wood=[
     np.array([[741,1295],[765,1202],[773,1152],[783,1115],[792,1093],[800,1073],[803,1060],[809,1047],[814,1035],[816,1025]])*578/987,
     np.array([[688,1175],[798,1045],[844,991],[872,960],[889,945],[907,932],[920,922],[927,913]])*578/987]
    Pw=P[1:4].copy()
    x0=np.r_[Pw[:,:6].ravel(),[7.62,.98,.84,2.87,1.704]]
    sd=np.r_[np.tile([.21,.23,.56,1.1,2.3,1.5],3),[.49,.095,.064,.145,.222]]
    def residual(x,display=False):
        Q=Pw.copy()
        Q[:,:6]=x[:18].reshape(3,6)
        A,w,h,r,l=x[18:]
        f=[(x-x0)/sd]
        for i,v in enumerate(Q):
            def pin(world):
                p=(world-v[:3])@rotation(v[3:]).T
                return p[...,:2]/p[...,2:]*v[6]+v[7:9]
            m=obs[i+1];e=(film(pts-v[:3],v[3:])-m)[m[:,0]>0]
            f.append(e.ravel()/[4.2,4.37,6.7][i])
            if i<2:
                indices=np.arange(len(wood[i]))-i
                q=np.column_stack((np.full_like(indices,r,dtype=float),np.full_like(indices,h,dtype=float),-A-w*indices))
                p=pin(q)
                d=p-wood[i]
                f.append(d.ravel()/5.1)
                # Additional observations along the inner ends of the
                # same outer banks distinguish a small yaw from a shift.
                n=pin([[l,h,-A],[l,h,-A-w],[l,h,-A-2*w]])
                z=n-np.array(([[261,1263],[410,1191],[506,1149]],[[323,984],[489,967],[587,937]])[i])*578/987
                f.append(z.ravel()/9)
                if i==1:
                    near=pin([[3.46-.237,1.04,-5.721],[3.46-.237,.516,-5.721]])
                    f.append(np.minimum(near[:,0]-589,0)/5.8)
                if display:print('pew',i,'err',d.round(2).tolist(),'left',z.round(1).tolist())
            else:
                p=pin([[l,h,-A-w*9]])
                f.append((p.ravel()-[320,751])/12)
            if display:print('anchors',len(e),'median',round(np.median(np.linalg.norm(e,axis=1)),2),'rms',round(np.mean(np.sum(e**2,axis=1))**.5,2))
        return np.concatenate(f)
    data=least_squares(residual,x0,x_scale=sd,loss='soft_l1',f_scale=2,max_nfev=64)
    residual(data.x,True)
    P[1:4,:6]=data.x[:18].reshape(3,6)
    return D,P,data.x[18:]
if __name__=='__main__':
    D,P,chairs=fit()
    print('first indexed back, pitch, height, outer and inner ends',chairs.round(4))
    for i in (1,2,3):print('pose',i,P[i,:6].round(4))
    if '--apply' in __import__('sys').argv:
        data=json.loads((here/'hall.json').read_text())
        for i,k in enumerate(['0','2','6'],1):
            src=data['source'][k]
            src.setdefault('initial',src['pose'])
            P[i,1]+=.438
            P[i,6:9]*=[1360/578,1360/578,2048/870]
            src['pose']=P[i].round(8).tolist()
        data['banks']=chairs.round(5).tolist()
        (here/'hall.json').write_text(json.dumps(data,indent=1,ensure_ascii=False)+'\n')
