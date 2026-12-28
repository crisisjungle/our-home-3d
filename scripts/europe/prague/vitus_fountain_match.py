"""Photo bundle for St George's fountain in III. nádvoří.

Control stations on the plan come from V60, rectified with the camera in
vitus_exterior_match.py. The surrounding obelisk (IPR 71723), the rails,
basin and stone courses provide independent scale checks in Y31 and Y4.
Dimensions are estimated, not construction measurements.
"""
import numpy as np
from scipy.optimize import least_squares
from vitus_exterior_match import solve,project,rotation,pavement,world,MEDIA,AXIS,HERE,json

# x and v axes are parallel to the dark seams in the courtyard. Y is
# relative to the top of the paving at the centre, from prague.walk.
CITY_Y=72.109575
C0=world(pavement([-14,0],CITY_Y))
R=np.array([[AXIS[0,0],0,AXIS[0,1]],[0,1,0],[AXIS[1,0],0,AXIS[1,1]]])
TOWER=solve('v60')[0]
# x,z,rail R,rail H, square opening, x offset of diorite,
# plinth length / width, cap height, cap length / breadth and footing
# height. The prior scales only encode rough uncertainties for fitting.
PRIOR=np.array([[.01,.043],[.074,.067],[2.49,.057],[.945,.106],[3.,.066],[-.87,.115],
                [1.74,.136],[.82,.1],[3.05,.24],[1.935,.146],[1.035,.119],[.42,.111]])

def points(v):
    u,z,r,h,w,g,l,d,top,cl,cd,foot=v
    p={'tip':[-10.35,90.95-CITY_Y,21.25],'shoulder':[-10.35,88.94-CITY_Y,21.25],
       'base':[-10.35,73.44-CITY_Y,21.25],'wall':[-10.9,0,2.0]}
    for i,(a,b)in enumerate([(1,0),(0,-1),(-1,0),(0,1)]):
        p['p'+str(i)]=[u+a*r,0,z+b*r]
        p['r'+str(i)]=[u+a*r,h-.062,z+b*r]
    corners=[(1,1),(1,-1),(-1,-1),(-1,1)]
    for key,x,y,dx,dz in [
            ('basin',u,.053,w,w),('foot',u+g,.135,l+.397,d+.434),('step',u+g,.255,l+.167,d+.167),
            ('wall',u+g,foot,l,d),('seam',u+g,foot+(top-.198-foot)/3,l,d),
            ('seamB',u+g,foot+2*(top-.198-foot)/3,l,d),('lip',u+g,top-.198,l,d),
            ('cap',u+g,top,cl,cd)]:
        for i,(a,b)in enumerate(corners):
            p[key+str(i)]=[x+a*dx/2,y,z+b*dz/2]
    return p
CONTROL={
 'y31':((960,713),[4.2,1.66,-4.4,-.93,.169,.005,795.,356.5],[1.54,.142,1.54,.28,.14,.039,235,58],{
   'tip':[365,3,5],'shoulder':[363,37,5],'base':[352,461,9],
   'basin0':[283,631,4],'basin1':[518,716,7],'basin2':[787,638,5],
   'cap0':[498,311],'cap1':[568,297],'cap2':[714,324],
   'lip0':[514,330],'lip1':[568,322],'lip2':[697,339],
   'seam1':[568,503],'seamB1':[568,415],'step0':[495,602,6],'step1':[568,619,8],
   'foot0':[467,630,6],'foot1':[568,646,5],'foot2':[726,613,6],
   'r0':[247,559,6],'r1':[809,572,6],'r2':[717,525,6],'r3':[376,519,5],
   'p0':[243,702,6],'p1':[813,723,12],'p2':[717,604,5],'p3':[372,598,5]}),
 'y4':((487,740),[5.,1.58,-12.,-1.16,.064,0,1535,370],[4.,.17,7.,.31,.136,.033,793,69],{
    'cap0':[154,350,4],'cap1':[192,339,4],'cap2':[416,344,4],
    'lip0':[171,368,4],'lip1':[196,364,4],'lip2':[400,365,4],
    'seam1':[196,552,5],'seamB1':[196,460,5],'step1':[196,658,6],
    'r1':[293,585,6],'r2':[456,582,6],'p1':[294,705,6],'p2':[456,672,6]}),
}
# Measured at 100 pixels/metre on the rectified 680x680 view. The apparent
# height-dependent displacement is included for the cap and upper ring.
PLAN={'basin2':[193,211,5],'basin1':[497,206,5],'basin0':[497,505,4],
      'foot2':[142,298,9],'foot1':[354,294,9],'foot3':[144,405,8],
      'cap1':[429,429,9],'cap2':[215,431,9],'cap3':[215,543,11],'cap0':[426,545,11]}
# The extents are min x, min y, max x, max y.
RIM=[100,130,619,640]

def v60_plane(ps):
    ps=np.array(ps)
    q=np.stack([ps[...,0]-14,ps[...,2]],axis=-1)
    return project(TOWER,(960,637.5),pavement(q,72.62+ps[...,1]))
def from_plan(pixels):
    return project(TOWER,(960,637.5),pavement((np.array(pixels)-340)/100+[-14,0]))
def fit():
    v0=PRIOR[:,0]
    cameras=np.array([q for _,q,_,_ in CONTROL.values()])
    def unpack(v):return dict(zip(CONTROL,v[len(v0):].reshape(-1,8)))
    def err(v,report=False):
        plan=v[:len(v0)];p=points(plan)
        e=list((plan-v0)/PRIOR[:,1])
        phi=np.linspace(0,np.pi*2,121)
        u,z,r,h=plan[:4]
        rr=r+.102
        circle=np.stack([u+rr*np.cos(phi),phi*0+h,z+rr*np.sin(phi)],axis=-1)
        projected=v60_plane([p[k]for k in PLAN])
        sample=np.array(list(PLAN.values()))
        diff=projected-from_plan(sample[:,:2])
        e.extend((diff/(sample[:,2:]*.233)).ravel())
        ring=from_plan(np.array([[x,y]for x,y in [
            (RIM[0],385),(RIM[2],385),(356,RIM[1]),(356,RIM[3])]]))
        actual=v60_plane(circle[::30][:4])
        e.extend(((actual-ring[[1,3,0,2]])/2.97).ravel())
        if report:print('plan',np.round(diff,1).tolist(),'rim',np.round(actual-ring[[1,3,0,2]],1).tolist())
        for key,q in unpack(v).items():
            size,prior,std,obs=CONTROL[key]
            diff=project(q,size,[p[k]for k in obs])-np.array([xy[:2]for xy in obs.values()])
            e.extend((q-prior)/std)
            e.extend((diff/np.array([xy[2]if len(xy)>2 else 3. for xy in obs.values()])[:,None]).ravel())
            if key=='y31':
                ring=project(q,size,circle)
                e.extend((np.r_[ring.min(axis=0),ring.max(axis=0)]-[203,510,874,577])/4)
            if report:
                print(key,'RMS',np.mean(np.sum(diff**2,axis=1))**.5)

        return e
    result=least_squares(err,np.r_[v0,cameras.ravel()],loss='soft_l1',f_scale=1.45)
    err(result.x,True)
    print('dimensions',np.round(result.x[:len(v0)],4))
    for key,cam in unpack(result.x).items():print(key,np.round(cam,5))
    return result.x[:len(v0)],unpack(result.x)

# Homologous points on the casting. Y31 / Y4 provide a coarse stereo
# solution for the rider, spear, horse, rocky base and water outlet.
# The profile from the far side in Y26 constrains the depth. Only a few
# targets survive the nearly axial view in Y9. Do not use it as a plate.
PAIR={
 'tip':[(616,32),(277,14)],
 'flag':[(588,49),(249,42)],
 'hand':[(621,95),(290,102)],
 'elbow':[(614,116),(285,119)],
 'head':[(636,134),(309,132)],
 'chin':[(628,145),(303,144)],
 'waist':[(625,179),(306,180)],
 'grip':[(648,190),(330,188)],
 'wrist':[(647,179),(333,171)],
 'knee':[(635,194),(310,207)],
 'ear':[(615,142),(269,157)],
 'nose':[(594,175),(253,202)],
 'chest':[(597,212),(272,234)],
 'hoof1':[(558,233),(213,264)],
 'hoof2':[(573,239),(235,281)],
 'knee1':[(565,219),(226,240)],
 'knee2':[(583,224),(243,250)],
 'rump':[(661,224),(354,231)],
 'back':[(649,204),(348,204)],
 'poke':[(650,241),(325,262)],
 'hock':[(667,254),(378,281)],
 'hind':[(653,285),(356,302)],
 'tail':[(675,243),(397,256)],
 'spout':[(520,206),(153,236)]
}

MARKS={
 'tip':[-.852,5.637,-.083], 'flag':[-.64,5.43,.069], 'hand':[-.903,4.927,-.138],
 'elbow':[-.915,4.784,-.02], 'head':[-1.105,4.648,-.114], 'chin':[-1.083,4.557,-.031],
 'waist':[-1.149,4.262,.072], 'grip':[-1.317,4.168,-.068], 'wrist':[-1.378,4.319,-.001],
 'knee':[-1.098,4.027,-.109], 'ear':[-.687,4.414,-.229], 'nose':[-.581,4.079,-.08],
 'chest':[-.838,3.833,.133], 'hoof1':[-.25,3.591,.04], 'hoof2':[-.459,3.45,.065],
 'knee1':[-.474,3.77,.234], 'knee2':[-.522,3.70,-.103], 'rump':[-1.521,3.83,-.069],
 'back':[-1.541,4.08,.097], 'poke':[-1.113,3.439,-.366], 'hock':[-1.758,3.484,.026],
 'hind':[-1.605,3.245,.109], 'tail':[-1.985,3.688,.109], 'spout':[.226,3.73,.073],
 'heel':[-1.056,3.66,-.203],'riderArm':[-1.339,4.276,-.046],'drake':[-.841,3.222,-.165],
 'dragonTail':[-.195,3.48,.132]}
AUX={
 'y6':([1008,672],[2.8,1.44,-4.3,3.98,1560],{
     'hand':[466,160],'head':[525,226],'elbow':[466,228],'chin':[520,250],
     'grip':[586,325],'riderArm':[595,308],'waist':[542,343],'knee':[561,367],
     'heel':[610,405],'ear':[407,221],'nose':[417,330],'chest':[455,414],
     'knee1':[336,493],'knee2':[359,460],'hoof2':[347,532],'back':[672,374],
     'rump':[714,456],'tail':[821,506],'hock':[749,534],'hind':[710,595],
     'poke':[591,420],'spout':[96,452],'drake':[522,533],'dragonTail':[238,496]}),
 'y19':([1040,693],[-3.9,1.63,-8.1,4.1,1950],{
     'tip':[506,41],'flag':[442,78],'hand':[524,189],'head':[573,238],'elbow':[541,235],
     'chin':[581,263],'grip':[615,343],'riderArm':[634,311],'waist':[596,325],
     'knee':[578,381],'heel':[568,447],'ear':[466,295],'nose':[478,377],
     'chest':[506,424],'knee2':[452,465],'hoof2':[442,523],'back':[675,374],
     'rump':[692,431],'tail':[784,466],'hock':[696,519],'hind':[642,572],
     'poke':[546,496],'spout':[312,456],'drake':[513,548],'dragonTail':[404,490]}),
 'y7':([526,701],[2.6,1.51,-4.3,3.9,2020],{
     'hand':[231,69],'head':[272,151],'elbow':[212,132],'chin':[266,176],
     'grip':[310,283],'riderArm':[321,258],'waist':[272,278],'knee':[284,323],'heel':[335,418],
     'ear':[185,189],'nose':[163,281],'chest':[181,381],'knee1':[60,393],
     'knee2':[112,411],'hoof1':[36,449],'hoof2':[101,489],'back':[359,336],'rump':[376,399],
     'tail':[463,470],'hock':[408,522],'hind':[365,584],'poke':[313,458],'drake':[252,528]}),
 'y26':([900,675],[3.4,1.64,5.,4.04,1460],{
     'tip':[534,8],'flag':[606,29],'hand':[521,155],'head':[472,206],'elbow':[487,187],
     'ear':[570,267],'nose':[564,353],'chest':[521,387],'knee1':[541,406],'hoof1':[569,445],
     'back':[356,347],'rump':[337,408],'tail':[268,451],'hock':[331,491],
     'hind':[376,539],'spout':[692,404],'dragonTail':[611,448]}),
 'y9':([610,911],[3.3,1.49,1.45,2.54,660],{
     'hand':[272,196],'elbow':[242,207],'ear':[294,242],'nose':[274,289],
     'tail':[141,352],'spout':[236,261],'hoof1':[206,292],
     'cap0':[143,414],'cap1':[309,423]}),
}
def estimate():
    plan,cams=fit()
    index={k:i for i,k in enumerate(MARKS)}
    init=np.array(list(MARKS.values()))
    table={}
    for i,key in enumerate(['y31','y4']):
        pixels=np.array([pair[i]for pair in PAIR.values()])
        table[key]=(np.array([index[k]for k in PAIR]),pixels,CONTROL[key][0])
    q0=[]
    for key,(size,(x,y,z,target,f),obs) in AUX.items():
        a=np.arctan2(z-.1,x+.94)
        e=np.arctan2(target-y,np.hypot(z-.1,x+.94))
        q0.append([x,y,z,a,e,0,f,size[1]/2])
        ids=np.array([index[k]for k in obs if k in MARKS])
        table[key]=(ids,np.array([v for k,v in obs.items() if k in MARKS]),size)
    p=points(plan)

    def error(v,verbose=False):
        x=v[:init.size].reshape(init.shape)
        more=dict(zip(AUX,v[init.size:].reshape(-1,8)))
        combined={**cams,**more}
        e=[((x-init)/[.115,.062,.13]).ravel()]
        for key,q in combined.items():
            idx,target,size=table[key]
            a=project(q,size,x[idx])-target
            if verbose:
                lengths=np.linalg.norm(a,axis=1)
                print(key,'median',round(np.median(lengths),2),'max',round(np.max(lengths),2))
                print('outliers',[(list(MARKS)[i],np.round(r).astype(int).tolist())
                                  for i,r in zip(idx,a)if np.linalg.norm(r)>14])
            if key in more:
                e.append((q-q0[list(AUX).index(key)])/[2.3,.22,2.3,.46,.31,.055,702,45])
                for k,pix in AUX[key][2].items():
                    if k not in MARKS:e.append((project(q,size,[p[k]])[0]-pix)/5.)
            e.append((a/(4 if key in cams else 8)).ravel())
        # The lance is straight from the pennon to the dragon.
        e.append(((x[index['hand']]*1.5-x[index['poke']]*.5)-x[index['tip']])/.025)
        return np.concatenate(e)

    v=np.r_[init.ravel(),np.array(q0).ravel()]
    result=least_squares(error,v,loss='soft_l1',f_scale=1.6,max_nfev=85)
    if not result.success:raise RuntimeError(result.message)
    error(result.x,True)
    fitted=dict(zip(AUX,result.x[init.size:].reshape(-1,8)))
    d={'points':{k:np.round(x,6).tolist()for k,x in zip(MARKS,result.x[:init.size].reshape(init.shape))},
       'cams':{k:np.round(q,8).tolist()for k,q in {**cams,**fitted}.items()}}
    with open('vri/bronze.json','w')as f:json.dump(d,f)
    return plan,d


def pose(q,size):
    w,h=size
    mat=rotation(q)
    return {'eye':np.round(C0+q[:3]@R,7).tolist(),
            'target':np.round(C0+(q[:3]+mat[2]*5)@R,7).tolist(),
            'up':np.round(-mat[1]@R,8).tolist(),
            'shift':round(1-2*q[7]/h,8),'fov':round(np.degrees(2*np.arctan(.5*h/q[6])),7)}

def photos(plan,bundle):
    records={}
    for key in ('y31','y4'):
        size,_,_,obs=CONTROL[key]
        q=np.array(bundle['cams'][key])
        p=points(plan)
        err=project(q,size,[p[k]for k in obs])-np.array([xy[:2]for xy in obs.values()])
        rms=np.mean(np.sum(err*err,axis=1))**.5
        d=MEDIA[key]
        records[key]={'w':size[0],'h':size[1],'n':len(obs),'rms':round(rms,2),**pose(q,size),
                      'photo':{k:d[k]for k in ('file','source','author','license')}}
    (HERE/'vitusFountain.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')

def patina(bundle):
    # Homogeneous coordinates for the two physical obverse and reverse
    # plates, normalised to the native extents of each full photograph.
    matrices={}
    stations={}
    for key in ('y6','y26','y19','y7'):
        q=np.array(bundle['cams'][key])
        w,h=AUX[key][0]
        stations[key]={**pose(q,(w,h)),'w':w,'h':h}
        if key in ('y6','y26'):
            intrinsic=np.array([[q[6]/w,0,.5],[0,q[6]/h,q[7]/h],[0,0,1]])
            m=intrinsic@rotation(q)
            matrices[key]=np.round(np.column_stack((m,-m@q[:3])),9).tolist()
    from vitus_west_art import VITUS
    (VITUS/'exterior/bronze.json').write_text(json.dumps(matrices,separators=(',',':'))+'\n')
    with open('vri/bronzeChecks.json','w')as f:json.dump(stations,f)


# Dvořák, Kašna se sochou sv. Jiří, 22 s. Hand-read pixel observations in
# the 16:9 player viewport, with its 7 px left inset removed. Only control
# data and the original watch link are included, no movie frames.
FILM={
 11:('圣乔治喷泉与方尖碑',[3.24,1.46,-2.68,-.64,.47,0,482.,184.5],{
   'obelisk':[124,117],'pyramid':[132,98],'tip':[333,50],'flag':[310,59],
   'hand':[344,104],'head':[348,132],'elbow':[331,118],
   'spout':[249,170],'cap0':[220,273],'cap1':[294,256],'cap2':[414,293]}),
 18:('骑马像与喷泉龙首',[.25,1.49,-3.5,-1.22,.56,0,552.,184.5],{
   'tip':[323,10],'flag':[294,31],'hand':[336,64],'head':[353,98],
   'elbow':[331,91],'grip':[374,151],'spout':[183,174],'ear':[310,100],
   'nose':[303,150],'tail':[445,234],'rump':[396,204],'hock':[422,240],
   'hind':[406,265],'cap1':[184,270],'cap2':[479,302]})}

def films(plan,bundle):
    out=[]
    size=[656,369]
    p=points(plan)
    p.update({'obelisk':p['shoulder'],'pyramid':p['tip']})
    p.update(bundle['points'])
    for t,(title,prior,markers)in FILM.items():
        xyz=np.array([p[k]for k in markers])
        target=np.array(list(markers.values()))-[7.,0.]
        def error(q):return project(q,size,xyz)-target
        def obj(q):return np.r_[error(q).ravel()/4,(q-prior)/[1.31,.245,1.31,.29,.23,.062,159,1.]]
        q=least_squares(obj,prior,loss='soft_l1',f_scale=1.72).x
        rms=np.mean(np.sum(error(q)**2,axis=1))**.5
        print('film',t,'s',np.round(q,4),'RMS',round(rms,2))
        print(dict(zip(markers,np.round(error(q),1).tolist())))
        out.append({**pose(q,size),'key':f'sj{t}','label':title,'marks':len(xyz),'rms':round(rms,3),
            'source':'https://www.youtube.com/watch?v=vaXyIuUi2E8',
            'title':'Pavel Dvořák · Kašna se sochou sv. Jiří',
            'seconds':t,'duration':22,'size':size,
            'checks':['方尖碑塔冠','执矛的右手与旗帜','偏心台座上沿'] if t==11 else
                     ['骑士和战马侧影','举起的两只前蹄','龙首喷口与石座上沿']})
    (HERE/'vitusFountainFilm.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__':
    plan,bundle=estimate()
    photos(plan,bundle)
    patina(bundle)
    films(plan,bundle)
