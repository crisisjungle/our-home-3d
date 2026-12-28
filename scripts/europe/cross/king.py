"""Crowned founder, projecting the front and both returns of the cast.

The actual crown, cape, document, seal, sleeves and boots overlap in the
photographs. Their image-space contours are kept separate, in particular
the void between the hem and the feet and the hand holding the charter.
The back of the cloak is obscured in the available street photographs.
"""
from math import pi
import numpy as np
from materials import patina


# Measured rows on the front photograph, 720 px wide. The axial depths
# are constrained by the west profile (Ergane) and east profile (giggel).
HEIGHTS=[
    [56,9.48],[85,9.342],[138,9.075],[190,8.82],[228,8.585],
    [268,8.379],[319,8.081],[362,7.856],[399,7.603],[432,7.383],
    [459,7.277],[528,6.976],[604,6.61],[672,6.308],[725,6.086],[824,5.68],
]
def elevation(v):
    return np.interp(v,*np.array(HEIGHTS).T)


def centre(u,v):
    return (u-396)*(.00454+(824-v)*.00000087)-.064*(824-v)/768


def king(sheet,mesh):
    face=sheet.add('ke83L',(720,1078),(168,48,592,830),(1097,2014),(10,10),
                   finish=lambda im:patina(im,1.045))
    left=sheet.add('ke8L',(720,960),(252,54,409,355),(430,804),(3176,8),finish='patina')
    right=sheet.add('ke85L',(960,972),(642,63,842,378),(455,749),(3625,8),finish='patina')
    # (v, left, right, furthest projection, rear). The head inclines
    # toward the visitor and the hips move toward the planted left leg.
    def loft(profile,crest=0,n=24,folds=0,colour=1,face_only=False):
        rows=[]
        for a,b in zip(profile,profile[1:]):
            count=max(1,int((b[0]-a[0])/14))
            rows.extend(np.linspace(a,b,count,endpoint=False))
        rows.append(np.array(profile[-1]))
        front=[];rear=[]
        for v,l,r,zf,zb in rows:
            y=elevation(v)
            half=(r-l)*.5
            mid=(l+r)*.5
            a=np.linspace(-pi*.5,pi*.5,n+1)
            t=np.sin(a)
            u=mid+half*t
            x=centre(u,v)
            k=np.maximum(np.cos(a),0)
            w=(zf-zb)*.5
            z=w*k**.83+(zf+zb)*.5
            # Robe folds follow the light/dark streaks on the casting.
            val=face.light(u,np.full(len(t),v))
            z+=k*(-.015+.038*val+folds*.021*np.cos(t*14+v*.013))
            if crest:
                nose=np.exp(-((u-385)/10)**2-((v-168)/17)**2)
                z+=.064*nose
            point=np.c_[x,np.full(len(t),y),z]
            uv=face.uv(u,np.full(len(t),v))
            front.append(mesh.patch(point,uv,colour))
            # Continue the silhouette around the rear. Keep the hidden
            # side in plain bronze instead of copying facial features.
            point[:,2]-=(zf-zb)*k**.83
            rear.append(mesh.patch(point,mesh.back.uv((t+1)/2,np.full(len(t),(v-54)/770)),.77))
        mesh.strip(front)
        mesh.strip(np.array(rear)[:,::-1])
        for top in [0,-1]:
            mesh.strip([front[top],rear[top]])
    # Only the returns of the cloak are visible from the plaza. Carry
    # the patination of the shaded western return to the unseen back.
    mantle=sheet.add('ke8L',(720,960),(307,135,322,232),(172,662),(2680,1352),
                     finish=lambda im:patina(im,.774))
    # Hanging rear mantle. Trace the two outside silhouettes separately.
    # The depth of the hidden middle follows the neighbouring folds only.
    body=[[220,377,441,-.145],[234,343,470,-.256],[259,314,504,-.356],
          [295,290,531,-.387],[336,269,566,-.395],[369,263,571,-.414],
          [418,258,566,-.475],[466,263,558,-.517],[528,261,547,-.556],
          [600,254,556,-.582],[646,253,560,-.593],[722,252,563,-.616],
          [788,251,558,-.674],[819,251,552,-.688]]
    rows=[]
    for a,b in zip(body,body[1:]):rows.extend(np.linspace(a,b,5,endpoint=False))
    rows.append(body[-1])
    rear=[]
    for v,l,r,z in rows:
        t=np.linspace(-1,1,43)
        u=(l+r)*.5+t*(r-l)*.5
        y=elevation(v)
        x=centre(u,v)
        back=z+.19*t*t+.026*np.cos(t*21+v*.0007)+.03*np.cos(t*10+v*.003)
        p=np.c_[x,np.full(t.size,y),back]
        a=.5+.491*t
        rear.append(mesh.patch(p,mantle.uv(307+15*a,np.full(t.size,135+(v-220)*97/602)),.857))
    mesh.strip(np.array(rear)[:,::-1])
    for side in [-1,1]:
        drape=[];facade=[]
        for j,(v,l,r,z)in enumerate(rows):
            t=np.linspace(0,1,10)
            y=elevation(v)
            slope=np.interp(v,[220,350,456,528,639,815],[-.04,.148,.182,.083,.034,-.121])
            x0=centre(l if side<0 else r,v)
            z0=z+.19+.026*np.cos(21*side+v*.0007)+.03*np.cos(10*side+v*.003)
            x=x0+side*.025*np.sin(pi*t)
            a=z0+(slope-z0)*t+.013*np.sin(t*15)*np.sin(pi*t)
            p=np.c_[x,np.full(len(t),y),a]
            if side<0:
                sy=np.interp(v,[220,287,335,465,592,690,819],[102,121,149,191,262,305,347])
                start=np.interp(sy,[102,135,195,241,295,347],[323,303,284,287,284,269])
                uv=left.uv(start+(315-start+12)*t,np.full(len(t),sy))
            else:
                sy=np.interp(v,[220,308,389,457,542,662,819],[116,149,188,209,254,311,369])
                end=np.interp(sy,[116,146,188,236,300,369],[754,787,798,795,805,815])
                uv=right.uv(end-29*t,np.full(len(t),sy))
            drape.append(mesh.patch(p,uv,.995))
            # Turn the mantle inward without filling the gap below the hem.
            u=(l if side<0 else r)-side*t*np.interp(v,[220,325,615,819],[15,56,54,41])
            x=centre(u,v)
            p=np.c_[x,np.full(len(t),y),slope+.035*np.sin(t*5.8)]
            facade.append(mesh.patch(p,face.uv(u,np.full(len(t),v)),.95))
        mesh.strip(drape if side<0 else np.array(drape)[:,::-1])
        mesh.strip(facade if side<0 else np.array(facade)[:,::-1])
    # Neck, hair and beard.
    loft([(125,373,422,.473,.087),(146,367,434,.464,.019),
          (184,369,447,.409,-.059),(211,366,459,.35,-.079),
          (234,365,460,.258,-.115),(249,361,453,.217,-.148)],folds=.2)
    loft([(129,369,422,.531,.173),(144,367,425,.551,.172),(160,368,426,.568,.187),
          (172,370,426,.562,.187),(190,370,422,.554,.199),(204,375,416,.519,.263),
          (215,381,405,.476,.361),(217,384,397,.439,.399)],crest=1,n=34,colour=1.12)
    # Rim of the crown. Metal points and upper arches are cast separately.
    loft([(117,365,427,.516,.157),(124,366,427,.541,.152),(134,367,426,.554,.157),
          (141,369,425,.541,.167)],colour=1.097)
    loft([(82,385,401,.381,.3),(88,378,411,.447,.221),(98,371,421,.496,.183),
          (115,368,425,.524,.17),(120,366,427,.523,.163)],n=20)
    # Tunic, double belt and mantle over the shoulders.
    loft([(226,361,458,.228,-.027),(244,317,490,.33,-.182),
          (263,314,497,.377,-.26),(286,316,499,.39,-.259),
          (312,323,496,.395,-.266),(342,329,488,.389,-.276),
          (359,330,485,.395,-.223),(386,322,480,.433,-.237),
          (413,319,475,.457,-.229),(468,309,471,.438,-.24),
          (557,299,449,.434,-.25),(613,291,438,.442,-.167),
          (636,289,436,.444,-.162),(650,294,433,.441,-.164),
          (667,323,409,.419,-.154),(674,356,393,.406,-.14)],folds=1,n=44,colour=1.06)
    # Mantle over his left forearm and the hanging, fringed turnback.
    loft([(233,429,468,.19,-.124),(249,443,493,.279,-.186),
          (279,456,526,.317,-.286),(314,470,555,.299,-.267),
          (341,476,571,.28,-.252),(364,466,579,.314,-.191),
          (393,462,570,.323,-.092),(421,473,546,.25,-.128)],folds=.38)
    loft([(374,493,517,.347,.151),(392,496,542,.357,.127),
          (439,497,547,.396,.106),(492,494,552,.415,.095),
          (520,510,553,.351,.128),(543,541,553,.283,.209)],folds=.75)
    # The right shoulder, sleeve, gauntlet and the fingers over the charter.
    loft([(247,321,355,.13,-.085),(277,300,357,.266,-.194),
          (314,282,352,.268,-.203),(338,270,343,.286,-.218),
          (368,260,331,.238,-.123),(388,259,323,.227,-.091)])
    # Outstretched arm, swept perpendicular to the sloping elbow–wrist
    # axis. A second camera sees the side of the sleeve beneath its cuff.
    sections=np.array([
        [-.547,7.826,.022,.154,.142,346,161,9],
        [-.572,7.746,.113,.143,.133,351,163,9],
        [-.58,7.699,.185,.152,.138,354,164,9],
        [-.59,7.678,.221,.163,.151,356,165,9],
        [-.599,7.664,.243,.134,.124,358,166,9],
        [-.612,7.643,.266,.14,.13,360,167,9],
        [-.633,7.593,.367,.131,.121,365,169,8],
        [-.671,7.541,.455,.118,.114,370,171,8],
        [-.704,7.501,.531,.109,.103,374,174,7],
        [-.716,7.491,.55,.122,.114,376,175,7],
        [-.726,7.479,.571,.113,.103,378,176,7],
        [-.755,7.461,.594,.089,.094,379,176,7],
        [-.774,7.443,.682,.071,.083,382,178,6],
        [-.822,7.403,.724,.062,.061,385,179,5],
    ])
    ts=np.linspace(0,2*pi,25)
    arm=[]
    for i,(x,y,z,r,h,u,v,pix) in enumerate(sections):
        p=sections[min(i+1,len(sections)-1),:3]-sections[max(0,i-1),:3]
        p/=np.linalg.norm(p)
        a=np.cross([0.,1.,0.],p)
        a/=np.linalg.norm(a)
        b=np.cross(p,a)
        points=[x,y,z]+r*np.cos(ts[:,None])*a+h*np.sin(ts[:,None])*b
        uv=left.uv(u+np.sin(ts)*pix*.173,v-np.sin(ts)*pix)
        arm.append(mesh.patch(points,uv,.985))
    mesh.strip(arm)
    loft([(412,236,252,.637,.412),(418,228,262,.715,.416),
          (426,224,251,.77,.452),(438,220,242,.817,.553),
          (444,219,233,.783,.659)],n=18)
    # Left hand resting on the hilt.
    loft([(368,441,458,.406,.306),(375,427,468,.468,.293),
          (383,421,472,.483,.288),(396,456,475,.43,.268),(402,463,474,.397,.3)],n=17)
    # Unequal leg positions. The leading boot is visible under a shorter fold.
    loft([(487,441,470,.234,.016),(565,433,474,.297,-.024),
          (595,434,478,.311,.017),(627,438,483,.268,.052),
          (661,445,484,.24,.071),(712,453,484,.209,.104),
          (761,458,482,.203,.13),(791,458,487,.233,.093)])
    loft([(768,462,482,.228,.131),(786,458,490,.264,.11),
          (805,458,499,.341,.109),(817,463,503,.385,.128),
          (822,469,502,.389,.137)],n=19)
    loft([(636,357,408,.077,-.204),(699,364,404,.043,-.15),
          (743,368,402,.017,-.124),(788,370,400,.048,-.108)],colour=.755)
    loft([(784,367,397,.11,-.133),(798,353,400,.13,-.133),
          (808,341,397,.194,-.108),(819,339,393,.226,-.098),
          (823,340,392,.223,-.089)],colour=.945)
    # Rolled decree and its hanging wax impression. Use the measured
    # outline of the scroll and a separate circular relief for the seal.
    doc=[]
    for t in np.linspace(0,1,10):
        s=np.linspace(0,1,17)
        u=186+70*s-9*t
        v=424+15*s+20*t+3*np.sin(pi*s)
        x=centre(u,v)
        z=.774+.039*np.sin(s*pi)+.03*np.sin(2*pi*t)
        doc.append(mesh.patch(np.c_[x,elevation(v),z],face.uv(u,v),1.143))
    mesh.strip(doc)
    a=np.linspace(0,2*pi,29)
    disc=[]
    for r,z in [(1,.807),(.92,.828),(.77,.83),(.001,.842)]:
        u=214+13*r*np.cos(a);v=462-13*r*np.sin(a)
        disc.append(mesh.patch(np.c_[centre(u,v),elevation(v),np.full(len(u),z)],face.uv(u,v),1.14))
    mesh.strip(disc)
