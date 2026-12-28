"""Independent, dated witnesses for the Garden on the Ramparts.

The front and rear of Ludwig's wing are not coplanar. Do not straighten
the two views by scaling one facade plane. The 2007 ivy, visitors and
portable items are not permanent building features.
"""
from hill_ipr import axes
from hill_match import *
wall={k:axis(*v)for k,v in lines.items()}

def corner():
    # Base coordinates from the survey roofline. Three ascending axes on
    # the curved western face of the New Palace lead to a narrow canopy.
    m={}
    for key,x,y in [('S4',523,379),('ST',560,518),('S5',809,543),('S6',1033,531)]:
        m[key]=wall[key](axes(key)[2],90.08),[x,y]
    for key,u,v in [('S4',9.26,[(202,752),(245,617),(294,504),(331,422)]),
                    ('S4',12.33,[(316,750),(365,622),(394,518),(428,426)]),
                    ('S5',1.46,[(534,873),(556,753),(577,655),(595,570)]),
                    ('S5',5.16,[(645,876),(660,754),(674,662),(689,581)]),
                    ('S5',8.22,[(723,876),(736,759),(743,666),(756,584)]),
                    ('S6',2.20,[(852,876),(857,760),(859,664),(862,585)]),
                    ('S6',7.32,[(990,860),(985,752),(981,659),(974,577)])]:
        for i,(vtx,h)in enumerate(zip(v,[74.458,79.186,83.677,87.824])):
            m[key+'/'+str(u)+'/'+str(i)]=wall[key](u,h,.023),vtx
    f=wall['L0']
    m['LL']=f(0,88.15),[1237,170]
    m['LR']=f(axes('L0')[2],88.15),[1702,9]
    for i,(h,uv)in enumerate([(85.61,[1503,181]),(82.15,[1531,254]),(78.14,[1585,369]),
                             (74.8,[1625,465]),(70.69,[1723,607]),(67.93,[1753,722])]):
        m['front'+str(i)]=f(6.31,h,-.836+.098*max(0,74.64-h)),uv
    return m

def estimate(key,init,sigma,marks,tol,show=False):
    size=MEDIA[key]['size']
    xyz,uv=map(np.array,zip(*marks.values()))
    err=lambda q:project(q,size,xyz)-uv
    p=least_squares(lambda v:np.r_[(v-init)/sigma,err(v).ravel()/tol],init,
            loss='soft_l1',f_scale=1.64).x
    if show:
        print(key,p.round(4))
        for k,e in zip(marks,err(p)):
            print(k,e.round(1))
    return p,0.,err(p),None

def new(show=False):
    return estimate('hG64',[-707.36,59.81,-393.7,.877,.582,-.05,982.,638.5],
            [5.,.081,6.,.24,.135,.062,63.,26.],corner(),6.2,show)
def side():
    f=wall['L0']
    m={'LL':(f(0,88.15),[446,47]),'LR':(f(axes('L0')[2],88.15),[829,199]),
       'LC':(wall['LW'](.41,88.15),[138,365])}
    for i,(h,uv)in enumerate([(85.61,[628,227]),(82.15,[632,353]),(78.14,[628,495]),
                             (74.8,[632,621]),(70.69,[645,788]),(67.93,[648,897])]):
        m['front'+str(i)]=f(6.31,h,-.836+.098*max(0,74.64-h)),uv
    for i,(u,y,x,v)in enumerate([(9.165,85.55,276,321),(9.165,82.,276,435),
                                  (13.99,85.55,364,248),(13.99,82.,363,357),
                                  (9.17,78.15,268,566),(9.17,74.789,268,679),
                                  (13.99,78.15,349,496),(13.99,74.789,349,635)]):
        m['west'+str(i)]=wall['LW'](u,y,-.723),[x,v]
    return m

def ivy(show=False):
    return estimate('hG65',[-725.,60.26,-383.,2.175,.358,0.,1816.,720.],
            [7.6,.136,8.,.26,.151,.069,37.,25.],side(),6.5,show)

def gallery():
    marks={}
    # The 2007 Nikon wide angle looks towards the same casements as
    # A24, from the other end of the narrow lookout. Unlike A24, the
    # photograph has uncorrected vertical convergence.
    for i,(u,xy)in enumerate([
        (5.824,[(374,529),(369,629),(357,724),(349,821)]),
        (10.579,[(515,544),(506,638),(498,730),(490,828)]),
        (15.347,[(643,553),(636,645),(628,738),(621,832)])]):
        for j,(h,uv)in enumerate(zip([85.635,82.126,78.211,74.694],xy)):
            marks['window'+str(4*i+j)]=L(u,h,-.78),uv
    for i,(u,x,y)in enumerate([(10.266,524,442),(16.38,676,459),(22.495,814,479)]):
        marks[f'dormer{i}']=L(u,90.74,-2.31),[x,y]
    marks['south']=L(.36,88.15),[223,442]
    for i,(u,x,v)in enumerate([(26.91,1193,554),(29.875,1279,522),(32.855,1401,477),
                               (14.578,966,659),(17.567,998,645),(20.515,1047,625)]):
        marks[f'cap{i}']=H(u,80.037,.89),[x,v]
    return marks

def second(show=False):
    q=near()[0]
    q[3:]=[-.204,.103,-.03,1030.,638.5]
    return estimate('hA27',q,[2.75,.537,1.765,.112,.135,.069,88.,30.],gallery(),6.5,show)

def preset(key,fit,lift):
    q=record(key,fit)
    for field in ('eye','target'):
        q['fly'][field][1]=round(q['fly'][field][1]+lift,8)
    return q

if __name__=='__main__':
    # Restore normal walking eye height on the current path. A27 was
    # taken from above the raised terrace, modelled solid to the coping.
    views=[preset('hG64',new(),.196),preset('hG65',ivy(),.549),preset('hA27',second(),.798)]
    (HERE/'hill_checks.json').write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')
