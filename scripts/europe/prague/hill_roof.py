"""Select the outward castle slopes and classify the measured roof axes.

Slope numbers are local to the original IPR owner, and never used by the
viewer. The runtime takes the actual vertices from the city by signature.
Same-owner repeats or overlaps with the existing Third Courtyard stop
the conversion. The older LoD2 tags pavements and basements as roofs.
"""
from collections import defaultdict
from hill_ipr import *

def classify(owner,i,t):
    a,b,c=t
    nx,ny,nz=np.cross(b-a,c-a)*np.sign(np.cross(b-a,c-a)[1])
    ang=np.degrees(np.arctan2(nz,nx))
    slope=np.hypot(nx,nz)/max(1e-5,ny)
    if owner=='71094':
        if i>=86:return None # two raised metal caps remain in the survey
        if i<4:return [72.,1.361]
        if 4<=i<=5:return [-17.9,.87]
        if 12<=i<=14:return [-108.4,1.337]
        if 15<=i<=16:return [-16.4,.842]
        if i in [28,29]:return [-110.,.60]
        if i in [30,31]:return [159.6,1.047]
        if i in [32,33]:return [-109.2,1.442]
        if i in [36,37]:return [70.18,.62]if slope<.9 else[70.12,1.505]
    else:
        if i in [117,118]:return [58.61,.927]
        if i in [120,123]:return [64.25,.988]
        if i in [122,124,143]:return [93.06,.88]
        if i==125 or 126<=i<=128 or 140<=i<=142:return [87.914,.884]
        if 129<=i<=139:return [93.71,.876]
        if 144<=i<=149:return [49.692,.859]
        if i in [150,151]:return [40.26,.772]
        if i in [152,153]:return [-47.66,.736]
        if 162<=i<=164:return [58.655,1.005]
        if 165<=i<=167:return [46.142,.923]
        if 175<=i<=179:return [-27.466,1.016]
        if 182<=i<=185:return [152.51,1.016]
        if i in [186,187]:return [-130.45,.918]
        if i in [188,189]:return [-120.18,.855]
        if i in [493,526,528]:return [-21.472,.948]
        if i in [496,497,498,521]:return [69.763,.982]
        if i in [499,500,501,502,503,504,518,519]:return [-110.206,1.015]
        if i in [505,506,507,508,529,532]:return [-21.443,.988]
        if i in [509,512,533]:return [-110.16,1.005]
        if i in [513]:return [-111.788,1.032]
        if 514<=i<=517:return [158.397,.939]
        if 522<=i<=525:return [159.937,.958]
        if i in [530,531]:return [158.842,.983]
        if 631<=i<=642 and ang>0:return [68.51,.635]
    return [round(float(ang),3),round(float(slope),3)]

def select():
    groups=[]
    roof=geometry()
    covered=used()
    assert len(covered)==80
    run=[*range(117,154),*range(162,191),*range(493,534),*range(631,643)]
    for owner,nums in [('70087',run),('71094',range(45))]:
        q=geometry('roofs',owner)
        a=keys(q);planes={}
        for i in nums:
            t=q[i]
            if np.ptp(t[:,1])<.012 or np.min(t[:,1])<77.:continue
            k=classify(owner,i,t)
            if k is None:continue
            if not 0<k[1]<2.65:continue
            assert a.count(a[i])==1 and tuple(a[i])not in covered
            # Slate to the southern corner. The short annex and the lifted
            # coping of the gallery change the tile spacing at their own eaves.
            kind='slate'if owner=='70087'and i<154 else 'return'if owner=='70087'and i<191 else 'lid'if owner=='70087'and i>=631 else 'old'
            planes[tuple(a[i])]=(kind,*k)
        table=defaultdict(list)
        for marker,(kind,angle,slope)in planes.items():table[(kind,angle,slope)].append(marker)
        per=[[kind,a,b,rows]for (kind,a,b),rows in table.items()]
        groups.append(dict(owner=owner,planes=per))
        print(owner,'registered slopes',len(planes),'directions',len(per))
    # L1 palace wall, H0 return, H0 south wall, H0 west corner.
    # The two 69.64 m and 74.12 m roof levels do not change ownership.
    wall={'wall0':[*range(16,25),*range(54,60),61,77,78,79,80,86,87,88],
          'wall3':[82,99,100,*range(7,19)],
          'wall4':[114,115]}
    markers={}
    for key,ids in wall.items():
        a=keys(geometry(key))
        assert all(a.count(a[i])==1 for i in ids)
        markers[key]=[a[i]for i in ids]
    roof_sel=[604,605,606]
    markers['roofs']=[keys(roof)[i]for i in roof_sel]
    # Two temporary enclosures. The terrace stairs and row of garden
    # tubs are clear in the 2023 mesh and again in the 2026 photograph.
    retired={owner:{k:keys(geometry(k,owner))for k in ['wall3','wall7','roofs']}
             for owner in ['71806','335293']}
    return dict(planes=groups,wall=markers,retired=retired,axes=lines)

if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    q=select()
    (OUT/'survey.json').write_text(json.dumps(q,separators=(',',':'))+'\n')
