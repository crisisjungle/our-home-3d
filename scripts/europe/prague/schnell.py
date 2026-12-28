"""U Schnellů. Joint registration of the west facade in four photographs
and the independent south elevation. Units are metres in the Prague frame.
The hipped roof remains the city survey. Historic views have different
shop furniture; the standing building uses the 2023 awning in summer.
"""
from pathlib import Path
from letenska import world,project,camera,patch,frame,balance,rect,photo,HERE,WEB,load,MEDIA
from scipy.optimize import least_squares
import numpy as np
import cv2,json

W=world([-472.519,-247.662],[-473.036,-233.679])
S=world([-472.726,-233.046],[-460.631,-233.329])
# Pixel readings at 960 wide. The band above the pub and the relief
# between storeys have different cornice depths.
init={
   0:[-481.22,10.47,-244.51,3.53,.286,.01,916,700],
   2:[-480.59,10.49,-231.59,2.35,.276,.016,1028,615],
   3:[-480.33,10.47,-236.73,3.00,.239,0,896,360],
   4:[-481.37,10.42,-231.13,2.331,.229,-.02,938,360],
   1:[-466.575,10.46,-218.4,1.57,.12,0,897,304]}
dims={0:(960,1440),1:(960,608),2:(960,1280),3:(960,720),4:(960,720)}
readings={
 0:{
   'c':[(120,47),(868,399)],'b':[(88,522),(881,692)],'f':[(104,940),(922,941)],
   'a':[(83,1310),(948,1165)],
   'l':[(232,856),(399,864),(545,872),(667,879),(778,884),(860,889)],
   'h':[(231,620),(394,651),(535,677),(648,700),(759,719),(847,736)],
   'r':[(235,340),(383,397),(513,443),(627,483),(731,516),(815,547)],
   't':[(237,309),(381,358),(511,402),(619,441),(725,477),(800,504)],
   'u':[(235,199),(375,260),(506,314),(611,360),(713,400),(792,438)],
   'g':[(230,999),(394,994),(553,981),(774,1014)],
   'd':[(554,1224),(555,1040),(776,1147)],
   'e':[(880,914)],'w':[(390,86),(663,226)]},
 2:{
   'c':[None,(682,25)],'b':[None,(705,456)],'f':[None,(735,857)],'a':[None,(773,1237)],
   'l':[None,(54,827),(155,823),(273,808),(427,793),(585,778)],
   'h':[None,(81,680),(176,652),(283,624),(432,591),(578,562)],
   'r':[(32,486),(109,468),(207,437),(309,397),(441,354),(568,303)],
   't':[(41,453),(117,422),(206,393),(315,350),(447,303),(570,256)],
   'u':[(54,389),(132,356),(215,320),(321,275),(452,222),None],
   'g':[None,(37,941),(139,924),(408,972)],'d':[(133,1147),(131,978),(398,1113)],
   'e':[(624,815)],'w':[(169,186),(442,54)]},
 4:{
   'l':[(226,318),(289,307),(368,285),(475,262),(615,235),(772,198)],
   'h':[(226,180),(287,156),(370,124),(468,89),(608,35),None],
   'g':[None,None,None,(604,403)],'d':[(361,572),None,(612,538)],
   'e':[(803,234)],'f':[None,(929,267)],'a':[(183,544),(945,624)]},
 3:{
   'l':[None,None,(13,223),(235,215),(481,206),(709,195)],
   'g':[None,None,None,(445,426)],'e':[(749,243)],'f':[None,(869,300)],
   'a':[None,(873,659)]},
 1:{
   'l':[(207,205),(389,202),(552,199),(745,199)],
   'h':[(207,32),(389,21),(551,18),(739,19)],
   'g':[(241,338),(392,352),(554,352),(712,337)],'f':[(86,270),(886,266)],
   'a':[(88,494),(897,523)],'e':[(156,233)]}
}
prior={
 'w0':(1.734,.284),'w1':(4.012,.224),'w2':(6.261,.211),'w3':(8.506,.182),
 'w4':(10.762,.209),'w5':(12.91,.171),
 's0':(1.924,.212),'s1':(4.698,.231),'s2':(7.229,.211),'s3':(10.09,.254),
 'c':(22.62,.001),'u':(21.156,.393),'t':(19.57,.398),'r':(19.,.378),'b':(16.497,.312),
 'h':(15.916,.354),'l':(13.499,.319),'f':(12.47,.286),
 'entry':(6.491,.204),'arch':(10.5,.232),'glass':(11.662,.21),'pub':(11.491,.276),
 'sign':(13.07,.329),'e':(12.993,.246),'d1':(4.06,.377),'d2':(10.761,.375),
 'top':(24.551,.348),'cut':(.718,.228)}
def labels(t,idx):
    south=idx==1
    fac=S if south else W
    row=np.array([t[('s'if south else 'w')+str(j)]for j in range(4 if south else 6)])
    l,r=(-.238,12.086)if south else(.07,14.35)
    q={}
    for name,d in [('u',.032),('r',.204),('t',.134),('l',.128),('h',.208)]:
        q[name]=[fac(u,t[name],d)for u in row]
    for name,d in [('c',.434),('b',.099),('f',.137)]:
        q[name]=[fac(u,t[name],d)for u in (l,r)]
    q['a']=[fac(l,8.795 if south else 9.016),fac(r,8.481 if south else 8.862)]
    if south:
        q['g']=[fac(u,h,.011)for u,h in [(2.361,t['pub']),(row[1],t['pub']-.241),(row[2],t['pub']-.241),(9.486,t['pub'])]]
        q['e']=[fac(.86,t['e'],.094)]
    else:
        q['g']=[fac(u,h,.031)for u,h in [(row[0],t['glass']),(row[1],t['glass']),(t['entry'],t['glass']+.139),(t['arch'],t['pub'])]]
        q['e']=[fac(t['sign'],t['e'],.094)]
        q['d']=[fac(t['entry'],8.94),fac(t['entry'],t['glass']-.745),fac(t['arch'],9.462)]
        q['w']=[fac(t[u],t['top'],-t['cut']) for u in ('d1','d2')]
    return [(q[k][j],v,k+str(j)) for k,group in readings[idx].items()for j,v in enumerate(group)if v]
def solve(verbose=False):
    ids=[0,2,4,3,1]
    n=len(prior)
    p0=np.r_[[a for a,b in prior.values()],np.concatenate([init[i]for i in ids])]
    sigma=np.r_[[b for a,b in prior.values()],np.concatenate([[2.1,.261,2.3,.281,.231,.027,p0[n+8*k+6]*.21,dims[i][1]*.147]for k,i in enumerate(ids)])]
    def state(v):
        return dict(zip(prior,v[:n])),dict(zip(ids,v[n:].reshape((-1,8))))
    def res(v,show=False):
        t,cams=state(v)
        e=list((v-p0)/sigma*6.2)
        for s,num in [('w',6),('s',4)]:
            spacing=np.diff([t[s+str(i)] for i in range(num)])
            e.extend((spacing-spacing.mean())*35)
        fits={}
        for i,q in cams.items():
            # Keep every street camera in front of the opposite pier line.
            x,y,z=q[:3]
            edge=-482.857-.091*(z+228.60)
            e.append(95*max(0.,edge-x) if i in (2,3,4) else .0)
            e.append(35*max(0.,10.427-y))
            pts,obs,types=zip(*labels(t,i))
            v=project(q,dims[i],pts)-obs
            e.extend(v.ravel())
            if show:
                d=np.linalg.norm(v,axis=1)
                print(i,q.round(3),'rms',np.sqrt(np.mean(d*d)).round(2),'peak',d.max().round(1),'eye',round(float(q[1]-patch().sample(q[[0,2]])),3))
                print('outliers',[(typ,dv.round(1).tolist())for typ,dv in zip(types,v)if np.linalg.norm(dv)>9][:15])
            fits[i]=(q,dims[i],np.linalg.norm(v,axis=1))
        return fits if show else np.array(e)
    fit=least_squares(res,p0,x_scale='jac',loss='soft_l1',f_scale=7.,ftol=.00000024,max_nfev=78)
    t,cams=state(fit.x)
    if verbose:
        print({k:round(float(v),3) for k,v in t.items()})
        return t,res(fit.x,True)
    return t,{i:(q,dims[i],np.linalg.norm(project(q,dims[i],[p for p,o,k in labels(t,i)])-np.array([o for p,o,k in labels(t,i)]),axis=1))for i,q in cams.items()}

def atlas(poses):
    texture=np.zeros((2048,2048,3),'u1')
    def add(x,y,img,border=4):
        a,b=img.shape[:2]
        texture[y-border:y+a+border,x-border:x+b+border]=cv2.copyMakeBorder(img,border,border,border,border,cv2.BORDER_REPLICATE)
    # The shuttered winter facade has no soffit over the entrance. Treat
    # foliage and people at street level as occluders, never as texture.
    im0=rect('schnell0',poses[0],W,-.4,15.,8.4,23.2,80.)
    im1=rect('schnell1',poses[1],S,-.36,12.54,8.38,16.38,80.)
    def grade(img,mul,power):
        return np.uint8(np.clip(np.float32(mul)*(img.astype('f')/255.)**power*255.,0,255))
    add(8,8,grade(im0,[1.,1.04,1.052],.906))
    add(8,1204,grade(im1,[1.07,1.057,1.066],.956))
    # Separate exposures for the street name, bistro lamp, window,
    # and three awning planes. The face image of the 2008 passer-by is
    # not part of a used sample. Do not project the pole across the name.
    def sample(i,x,y,w,h,points):
        src=load('schnell'+str(i))
        a=frame(src,np.float32(points)*src.shape[1]/960,w,h)
        add(x,y,a)
    sample(3,1062,1204,317,154,[(704,230),(786,221),(789,261),(705,269)])
    sample(3,1391,1204,320,286,[(349,443),(544,438),(545,562),(349,568)])
    sample(3,1723,1204,288,296,[(595,442),(667,440),(667,516),(594,518)])
    sample(4,1262,14,760,205,[(208,347),(645,275),(531,371),(103,408)])
    sample(4,1262,231,760,58,[(104,408),(530,372),(529,392),(103,422)])
    sample(3,1262,305,290,74,[(382,386),(468,383),(468,405),(382,409)])
    sample(0,1262,402,308,532,[(503,989),(608,988),(607,1207),(517,1216)])
    sample(0,1582,403,278,489,[(356,1007),(421,1002),(427,1153),(359,1158)])
    sample(2,1258,950,536,171,[(306,906),(479,892),(490,970),(313,987)])
    sample(0,1580,305,280,75,[(512,949),(592,947),(589,979),(518,982)])
    sample(2,1875,685,146,240,[(398,104),(465,83),(465,118),(395,144)])
    sample(1,1062,1509,326,168,[(649,325),(778,328),(778,394),(649,392)])
    sample(1,1401,1511,608,147,[(596,277),(833,278),(808,329),(626,327)])
    sample(1,1062,1691,247,264,[(354,352),(433,352),(433,456),(354,460)])
    sample(1,1323,1691,197,264,[(437,354),(512,354),(512,443),(437,446)])
    sample(1,1532,1691,313,258,[(508,216),(602,217),(602,247),(508,247)])
    sample(1,1857,1691,150,266,[(109,354),(145,354),(145,436),(109,436)])
    sample(0,8,1857,566,157,[(139,546),(272,574),(272,598),(139,567)])
    sample(0,592,1857,415,157,[(335,865),(437,871),(437,893),(335,889)])
    # Suppress unused atlas regions containing a person or a vehicle.
    for x,y,c,d in [(8,934,118,1192),(484,1707,656,1844),(8,1487,72,1844),
                     (957,1551,1040,1844),(45,1106,889,1192)]:
        texture[y:d,x:c]=[92,105,101]
    cv2.imwrite(str(WEB/'prague/mala/schnell.webp'),texture,[cv2.IMWRITE_WEBP_QUALITY,95])

def write():
    t,poses=solve(True)
    atlas(poses)
    views=[]
    for i,title,read in [
      (2,'托马什街的浅绿转角','从凸窗下看旅馆两层之间的浮雕腰线，再往上看斜屋面上两座小山花。2013 年的实拍里遮阳篷收起。'),
      (1,'沿莱滕斯卡街看餐厅','比较两道带弧形字样的拱窗和中央两面菜单牌。照片摄于 2008 年，实景门窗后来换过配色。'),
      (4,'撑开遮阳篷的街角','2023 年沿街一层的遮阳篷、窗下小桌和绿椅。桌椅和行人位置以照片为参考，随视角可以走到篷下。')]:
        views.append(photo('schnell'+str(i),poses[i],title,read))
    (HERE/'schnell_views.json').write_text(json.dumps(views,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__':write()
