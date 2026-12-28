"""主卧与休闲阳台，按实拍卧室与阳台段建模。单位米，+X 床头，-Y 采光窗。"""
from house import *
from textiles import folded,jacket,wardrobe,bundle
from math import sin, cos, pi, sqrt, exp, tanh

def sp(v, p=.55):
    return abs(v)**p * (1 if v >= 0 else -1)

def spline(values, t):
    t = min(1., max(0., t)) * (len(values)-1)
    k = min(int(t), len(values)-2)
    t -= k
    a, b, c, d = values[max(0,k-1)], values[k], values[k+1], values[min(k+2,len(values)-1)]
    return .5*(2*b + t*(c-a + t*(2*a-5*b+4*c-d + t*(3*b-a-3*c+d))))

def turn(p, origin, ang):
    x,y,z = p
    return (origin[0]+x*cos(ang)-y*sin(ang), origin[1]+y*cos(ang)+x*sin(ang), origin[2]+z)

def grid(n, m, fn, loop=False):
    # u along the rings, v along the spine or across the cloth.
    N = n if loop else n+1
    verts = [fn(i/n, j/m) for j in range(m+1) for i in range(N)]
    faces = []
    for j in range(m):
        for i in range(n):
            a = j*N+i
            b = j*N+(i+1)%N
            faces.append((a,b,b+N,a+N))
    if loop:
        for i in range(1,n-1):
            faces.extend([(0,i+1,i), (N*m,N*m+i,N*m+i+1)])
    return verts, faces

def sewn(n,m,func):
    """Padded fabric surface with a closed perimeter and narrow rolled seam."""
    V,F = grid(n,m,lambda u,v:func(2*u-1,2*v-1,1))
    W,G = grid(n,m,lambda u,v:func(2*u-1,2*v-1,-1))
    nv=len(V)
    V.extend(W)
    F.extend(tuple(nv+i for i in reversed(q)) for q in G)
    border = (list(range(n)) + [j*(n+1)+n for j in range(m)]
              + list(range(nv-1,nv-n-1,-1)) + [j*(n+1) for j in range(m,0,-1)])
    for i,j in zip(border,border[1:]+border[:1]):
        F.append((i,i+nv,j+nv,j))
    return V,F

def softness(u,v):
    return max(0.,(1-u**4)*(1-v**4))**.44

def fold(u,v,k):
    a=u+.06*sin(8*v+k)+.02*sin(18*v-3*u)
    b=v+.16*sin(4*u+.7*k)
    return (.52*sin(8*a+5*b+k) + .41*sin(10*b-2*a+k/2)
           +.27*sin(15*a-6*b+k) + .16*sin(18*b-11*a) +.1*sin(24*a+17*b+5*k))

def rumpled(center, size, seed, strength, angle=0, tufts=0):
    L,D,H = size
    def fn(u,v,side):
        phase=seed
        a,b=fold(u,v,phase), fold(v,u,phase+2)
        t=softness(u,v)
        x=L*.5*(u*(1-.042*v**8)+.072*strength*b)
        y=D*.5*(v*(1-.042*u**8)+.056*strength*a)
        h=H*.5*(.13+.87*t)
        if tufts:
            h -= H*.28*sum(exp(-80*u*u-4*(v*tufts - 2*i + tufts-1)**2) for i in range(tufts))
        z=h*side+H*strength*(.24*a+.12*b)+H*.016*fold(1.75*u,1.4*v,5*phase)
        return turn((x,y,z),center,angle)
    return fn

wall='#e1d4c9'
ivory='#faf6ef'
white='#f7f4ed:gloss'
metal='#b8b8b2:metal'
oak='#89512f:wood'
cream='#f1e1bf'
silk='#fff5de:fabric'
black='#242223'
def strip(start,end,color,rad=.006,n=8):
    rod(start,end,rad,color,n=n)

def outlet(x,y,z,direction=1):
    box((x,y,z),(.014,.087,.087),white,.005)
    box((x+.008*direction,y,z),(.004,.076,.076),ivory,.002)
    for offset in (-1,1):
        for dz,dy in ((.017,.011),(-.012,.013)):
            box((x+.011*direction,y+dy*offset,z+dz),(.002,.004,.011),'#837864',.0008,rot=(.56*offset if dz<0 else 0,0,0))

def shell():
    room('卧室')
    floor('卧室 · 浅橡木地板',1.96,5.42,-3.5,0)
    item('卧室 · 周边墙与门楣',kind='wall')
    for x in [1.90,5.48]: box((x,-1.75,1.38),(.12,3.26,2.76),wall)
    for lo,hi in [(1.84,2.07),(2.99,5.54)]:
        box(((lo+hi)*.5,-.06,1.38),(hi-lo,.12,2.76),wall)
    box((2.53,-.06,2.48),(.92,.12,.56),wall)
    for lo,hi in [(1.84,2.52),(4.78,5.54)]:
        box(((lo+hi)*.5,-3.44,1.38),(hi-lo,.12,2.76),wall)
    box((3.65,-3.44,2.5),(2.26,.12,.52),wall)
    item('卧室 · 门套与阳台垭口',kind='wall')
    for low,high,y,h in [(2.07,2.99,-.06,2.2),(2.52,4.78,-3.44,2.24)]:
        box(((low+high)/2,y,h+.017),(high-low+.111,.161,.068),white,.005)
        for sign,x in [(-1,low),(1,high)]:
            box((x+.018*sign,y,h/2),(.066,.157,h),white,.004)
            box((x+.048*sign,y,h/2),(.011,.165,h),ivory,.003)
    item('卧室 · 胡桃色踢脚与石膏线',kind='wall')
    for s,x in [(1,1.96),(-1,5.42)]:
        box((x+s*.008,-1.75,.041),(.016,3.26,.082),oak,.004)
        for a,z in [(.018,2.68),(.032,2.701),(.060,2.729),(.09,2.754)]:
            box((x+s*a/2,-1.75,z),(a,3.26,.034),ivory,.006)
    for y,s,ends in [(-3.38,1,[2.45,4.85]),(-.12,-1,[2.01,3.06])]:
        for a,b in [(1.96,ends[0]),(ends[1],5.42)]:
            box(((a+b)/2,y+s*.008,.041),(b-a,.016,.082),oak,.004)
        for a,z in [(.018,2.68),(.032,2.701),(.060,2.729),(.09,2.754)]:
            box((3.69,y+s*a/2,z),(3.46,a,.034),ivory,.006)
    item('卧室 · 顶面',kind='ceiling')
    box((3.69,-1.75,2.8),(3.46,3.5,.08),ivory)
    item('卧室吸顶灯',kind='ceiling')
    cyl((3.72,-1.78,2.733),.294,.054,'#b99969:metal',n=48)
    cyl((3.72,-1.78,2.695),.28,.042,'#fff0cc:glow',n=48)
    item('卧室 · 床头灯开关')
    box((3.25,-.129,1.27),(.088,.02,.089),white,.006)
    box((3.25,-.143,1.27),(.073,.009,.065),ivory,.002,rot=(.12,0,0))
    item('卧室 · 三处插座',kind='decor')
    for y in (-1.19,-1.34): outlet(1.968,y,.32)
    outlet(5.412,-3.13,.92,-1)
    # 门背挂钩与门一起转动，衣物有独立网格和碰撞体。
    panel('卧室房门','卧室 · 门套与阳台垭口',(2.092,-.091,0),-1.505)
    box((2.53,-.09,1.095),(.875,.042,2.142),ivory,.009)
    hit((2.53,-.09,1.095),(.875,.042,2.142))
    for side in [-1,1]:
        y=-.09+side*.023
        for xx in [2.209,2.851]:
            for z,h in [(.634,1.01),(1.709,.682)]:
                box((xx,y,z),(.021,.011,h),white,.005)
        for z in [.13,1.134,1.361,2.044]:
            tube([(2.209+.642*j/36,y,z+(.022*sin(j*pi/9) if 1<z<2 else 0)) for j in range(37)],.01,white)
        cyl((2.89,y,1.046),.041,.023,metal,(pi/2,0,0))
        tube([(2.89,y,1.046),(2.89,y+side*.066,1.046),(2.766,y+side*.063,1.04)],.012,metal)
    box((2.488,-.129,1.941),(.561,.023,.042),ivory,.005)
    for i in range(5):
        xx=2.253+.118*i
        tube([(xx,-.14,1.941),(xx,-.176,1.926),(xx,-.192,1.949)],.006,metal)
    for i,xx in enumerate([2.371,2.607]):
        item(['门背 · 黑色外套','门背 · 棕色风衣'][i],.71)
        c=['#29242a:fabric','#775946:fabric'][i]
        length=[.887,1.147][i]
        def backcoat(u,v):
            w=.031+.208*(1-math.exp(-9*v))
            return xx+w*(u-.5)+.024*sin(5*v+i),-.172-.034*sin(18*u+v+i)-.012*cos(41*u+3*v),1.944-v*length+.047*v*sin(7*u)
        mesh(*grid(28,32,backcoat),c)
        for k in [-1,1]:
            tube([backcoat((1+k)*.5,j/31) for j in range(32)],.009,c)
            ball((xx+.083*k,-.195,1.473),(.086,.071,.704),c,(.02,-.061*k,0))
        hit((xx,-.184,1.944-length*.5),(.212,.093,length))
    item('门上杏黄格短帘',.364)
    strip((2.07,-.021,2.175),(2.99,-.021,2.175),metal,.011)
    def val(u,v):
        f=sin(50*u+.6*v)
        return (2.076+.908*u,-.021+.017*f,1.739+.447*v+.012*sin(19*u)-.008*f*(1-v))
    mesh(*grid(72,3,lambda u,v:val(u,.255*v)),silk)
    mesh(*grid(72,5,lambda u,v:val(u,.255+.745*v)),'#e9bf46:fabric')
    for j in range(3):
        x,y,z=val(.184+.306*j,.58)
        for k in range(5):
            a=k*2*pi/5
            ball((x+.018*cos(a),y+.018,z+.018*sin(a)),(.028,.02,.028),[ivory,'#f7b84e:fabric'][j%2])
        ball((x,y+.027,z),.021,'#e9a832')
        ball((x+.012,y+.016,z-.046),(.034,.014,.019),'#769158:fabric',(0,-.32,0))
    for i in range(15):
        tube([val(j/72,.265+.048*i) for j in range(73)],.0026,'#eed06d:fabric',n=4)
    for i in range(42):
        tube([val((i+.5)/42,.27+.09*j) for j in range(9)],.0022,'#f7d171:fabric',n=4)
    item('壁挂空调 · 导风板与线管')
    box((5.302,-.801,2.307),(.224,.92,.304),white,.052)
    box((5.226,-.801,2.175),(.072,.819,.03),'#574f48',.009)
    box((5.22,-.801,2.15),(.081,.812,.018),'#e7e2d7',.006,rot=(0,-.43,0))
    box((5.191,-.54,2.25),(.002,.048,.013),'#b6af9f')
    for j in range(4):
        box((5.32+.018*j,-.8,2.46),(.007,.76,.005),'#a9a298')
    outlet(5.411,-.6,2.02,-1)
    tube([(5.34-.006*sin(t*pi),-.32-.278*t,2.227-.21*t-.229*sin(t*pi)) for t in [j/18 for j in range(19)]],.006,ivory)
    rod((5.38,-.42,2.15),(5.42,-.365,2.12),.032,ivory)
    box((5.377,-.6,2.011),(.063,.035,.036),white,.006)


def bed():
    y=-1.75
    item('双人床 · 奶油白床架与车木立柱',45)
    for x,top in [(5.342,1.18),(3.235,.638)]:
        for dy in (-.908,.908):
            heights=[0,.044,.095,.15,.196,.22,top-.19,top-.158,top-.14,top-.132,top-.10,top-.057,top-.043,top-.024,top]
            radii=[.024,.025,.032,.033,.03,.034,.034,.036,.031,.022,.018,.027,.028,.02,.018]
            def post(u,v):
                k=round(v*(len(radii)-1))
                return x+cos(2*pi*u)*radii[k],y+dy+sin(2*pi*u)*radii[k],heights[k]
            mesh(*grid(16,14,post,True),oak)
            for z,r in ((top-.14,.035),(top-.046,.03)):
                ring((x,y+dy,z),r,.004,'#67381f:wood',n=16)
            ball((x,y+dy,top+.016),.051,oak)
            hit((x,y+dy,top*.5),(.065,.065,top))
        h=.845 if x>5 else .385
        panelTop=h+.13
        box((x,y,.13+.5*h),(.05,1.808,h),cream,.008)
        hit((x,y,.13+.5*h),(.05,1.808,h))
        box((x,y,panelTop),(.062,1.826,.042),'#fff0cb',.007)
        if x>5:
            for z in (.883,.934,.948):
                box((x-.027,y,z),(.015,1.753,.014),'#e1cb9c',.006)
            for s in (-1,1): box((x-.028,y+s*.812,.676),(.015,.018,.453),'#dcc89d',.005)
    for s in (-1,1):
        box((4.29,y+s*.857,.217),(2.068,.056,.176),cream,.006)
        hit((4.29,y+s*.857,.217),(2.068,.056,.176))
    for k in range(14): box((3.336+.146*k,y,.29),(.117,1.7,.024),'#b8906b:wood',.003)
    hit((4.29,y,.29),(2.035,1.678,.024))
    item('拿铁色床垫与包边床笠',15)
    box((4.288,y,.408),(2.04,1.782,.212),'#bda292:fabric',.061)
    for z in (.341,.472):
        tube([(4.288+1.02*sp(cos(i*pi/32),.083),y+.891*sp(sin(i*pi/32),.083),z) for i in range(65)],.004,'#ae9080:fabric')
    hit((4.288,y,.408),(2.04,1.782,.212))
    item('长条绗缝靠枕',1.1)
    pad=rumpled((0,0,0),(.407,1.70,.194),.4,.16,tufts=6)
    def pillow(u,v,s):
        a,b,c=pad(u,v,s)
        return 5.137+.18*a-c,y+b,.732+a+.18*c+.025*v**4
    mesh(*sewn(14,50,pillow),silk)
    for i in range(6): ball((5.089,y+(i-2.5)*.283,.744),(.009,.018,.018),'#ebdbbe:fabric')
    for k in [-1,1]:
        tube([pillow(k,j/23-1,1) for j in range(47)],.004,'#f0e0c4:fabric')
    hit((5.137,y,.727),(.192,1.695,.409),rot=(0,.18,0))
    for i,yy in enumerate((-1.353,-2.105)):
        item(('浅咖睡枕','杏仁色睡枕')[i],.7)
        pillow=rumpled((4.79,yy,.587),(.436,.669,.142),i+2,.38,.14-.26*i)
        mesh(*sewn(18,22,pillow),('#c9aa94:fabric','#c1a083:fabric')[i])
        hit((4.79,yy,.59),(.408,.628,.14),rot=(0,0,.14-.26*i))
    # Large loose covers and pieces on the foot of the bed, each a separate padded mesh.
    for i,(name,x,yy,z,l,d,h,k,ang,col,mass) in enumerate((
        ('团起的奶茶色棉被',4.242,-1.478,.627,.89,1.252,.183,.66,-.16,'#d5b59d',2.2),
        ('深咖绒毯',3.959,-1.866,.586,.552,1.113,.124,.48,.056,'#37292c',1.5),
        ('薄灰家居衣',3.641,-1.262,.594,.501,.426,.13,.97,.31,'#c4c8c0',.4),
        ('浅蓝棉衫',3.648,-1.224,.687,.377,.424,.082,1.24,-.10,'#dbe1e7',.25),
        ('炭灰外套',3.570,-1.969,.643,.46,.552,.17,.97,-.21,'#434342',.61),
        ('米白绒里被',4.078,-2.311,.698,.873,.695,.162,.52,-.30,'#f4eadd',1.9),
        ('淡粉色折毯',4.083,-2.28,.802,.705,.561,.115,.46,-.29,'#f3ceb9',1.2)
    )):
        item(name,mass)
        if i in (2,3,4):
            c=col+':fabric'
            x,yy,z=[(3.644,-1.136,.517),(3.714,-1.168,.631),(3.584,-2.017,.518)][i-2]
            bundle(x,yy,z,.427,.389,.137,c,i)
            for sign in (-1,1):
                # Bent sleeve with a visible cuff over the folded body.
                def sleeve(t):
                    return (x+sign*(.164-.124*t*t)+.029*sin(t*4+i), yy+.124-.254*t+.028*sin(4*t+i*2),
                            z+.087+.059*t+.021*sin(t*5+i+sign))
                path=[sleeve(k/19) for k in range(20)]
                tube(path,.053,c,14)
                ball(path[0],.106,c)
                tube(path[-3:],.056,c,14)
                ball(path[-1],(.09,.083,.078),c)
            tube([(x+.056*cos(j*pi/12),yy+.091+.04*sin(j*pi/12),z+.135+.012*cos(j*pi/6)) for j in range(25)],.011,c)
            continue
        if i in (0,5,6):k*=1.37
        fn=rumpled((x,yy,z),(l,d,h),i+1.2,k,ang)
        mesh(*sewn(31,40,fn),col+':fabric')
        if i in [0,1,5,6]:
            for s in (-.96,.96):
                tube([fn(j/16-1,s,1) for j in range(33)],.005,('#f7e6d1' if i>=5 else '#ad8c74' if i==0 else '#5a4544')+':fabric',n=6)
        hit((x,yy,z),(l*.86,d*.84,h*.72),rot=(0,0,ang))
    item('床尾 · 小黄鸭毛绒玩具',.26)
    down='#ffcc38:fabric'
    ball((3.425,-1.6,.609),(.217,.27,.182),down,n=22)
    ball((3.427,-1.454,.662),.174,'#ffdc52:fabric',n=20)
    ball((3.423,-1.374,.639),(.109,.067,.044),'#f77925:fabric')
    for s in (-1,1):
        ball((3.426+.054*s,-1.394,.679),.016,'#35251e:gloss')
        ball((3.421+.101*s,-1.571,.618),(.077,.145,.098),'#ffda46:fabric',rot=(.31,0,0))
        ball((3.426+.046*s,-1.701,.573),(.069,.101,.034),'#ff9625:fabric')
    for i in range(2): ball((3.424,-1.459-.019*i,.746),(.023,.029,.047-.008*i),down,rot=(.32,0,0))
    hit((3.425,-1.556,.617),(.197,.354,.19))

def bedside():
    x,y=5.135,-3.041
    item('床头 · 两斗边柜',11.3)
    box((x+.213,y,.323),(.024,.494,.458),cream,.004)
    hit((x+.213,y,.323),(.024,.494,.458))
    for z in [.103,.325,.541]:
        box((x,y,z),(.443,.494,.016),cream,.003)
        hit((x,y,z),(.443,.494,.016))
    box((x,y,.564),(.491,.527,.032),'#f5e6bf',.008)
    hit((x,y,.564),(.491,.527,.032))
    for s in (-1,1):
        box((x,y+.238*s,.323),(.443,.018,.458),cream,.004)
        hit((x,y+.238*s,.323),(.443,.018,.458))
        for t in (-1,1):
            cyl((x+.19*s,y+.21*t,.062),.018,.124,cream,rt=.026)
            hit((x+.19*s,y+.21*t,.062),(.041,.041,.124))
    for s in (-1,1):
        z=.325+s*.105
        item('床头柜 · '+('上' if s>0 else '下')+'抽屉')
        box((x-.026,y,z-.071),(.387,.431,.014),'#e8c794',.003)
        hit((x-.026,y,z-.071),(.387,.431,.014))
        box((x+.165,y,z),(.012,.438,.150),'#e8c794',.003)
        for t in (-1,1):
            box((x-.026,y+.212*t,z),(.387,.012,.15),'#e8c794',.002)
            hit((x-.026,y+.212*t,z),(.387,.012,.15))
        hit((x-.234,y,z),(.028,.463,.202))
        box((x-.234,y,z),(.028,.463,.202),'#f4e7cf',.007)
        for t in (-1,1):
            box((x-.248,y+.202*t,z),(.009,.009,.154),'#ebdbc0',.003)
            box((x-.248,y,z+.075*t),(.009,.41,.009),'#ebdbc0',.003)
        rod((x-.248,y,z),(x-.27,y,z),.008,metal)
        ball((x-.275,y,z),.03,'#a89062:metal')
    item('床头柜 · 粉色纸巾包',.135)
    box((5.2,-3.104,.618),(.112,.187,.073),'#e8afa5',.024)
    box((5.2,-3.104,.65),(.042,.092,.009),'#fbddd6',.004)
    for i in range(3):
        box((5.198-.009*i,-3.092+.023*i,.657),(.008,.038,.031),ivory,.003,rot=(0,-.43+.39*i,-.34*i))
    item('床头柜 · 乳霜罐',.146)
    cyl((5.142,-2.884,.605),.039,.048,'#e7efdc:gloss')
    cyl((5.142,-2.884,.632),.041,.011,white)
    item('床头柜 · 玻璃水杯',.18)
    cyl((5.242,-2.883,.585),.032,.008,'#cfdfe4:glass',n=32)
    loft([[(5.242+r*cos(i*pi/16),-2.883+r*sin(i*pi/16),z) for i in range(32)]
          for r,z in [(.032,.582),(.037,.697),(.035,.697),(.03,.589)]],'#d3e5ed:glass')
    ring((5.242,-2.883,.697),.037,.002,'#cbdee5:glass')
    item('圆顶落地灯',3.35)
    grip('pole',low=(5.15,-.421,.038),high=(5.15,-.421,1.353))
    cyl((5.15,-.421,.018),.151,.036,white)
    cyl((5.15,-.421,.722),.012,1.416,metal)
    hit((5.15,-.421,.026),(.292,.292,.052))
    hit((5.15,-.421,.739),(.029,.029,1.4))
    def dome(u,v):
        a=.5*pi*.992*v
        return 5.15+.196*cos(a)*cos(2*pi*u),-.421+.196*cos(a)*sin(2*pi*u),1.36+.19*sin(a)
    mesh(*grid(32,12,dome),white)
    ring((5.15,-.421,1.36),.196,.004,white)
    cyl((5.15,-.421,1.362),.194,.006,'#ffeed6:glow')
    hit((5.15,-.421,1.439),(.355,.355,.168))
    item('雾蓝升降小边桌',4.5)
    sky='#acc6cc:gloss'
    box((4.596,-.468,.729),(.716,.361,.035),sky,.017)
    hit((4.596,-.468,.729),(.716,.361,.035))
    box((4.75,-.477,.39),(.049,.059,.678),sky,.012)
    box((4.75,-.477,.569),(.035,.041,.321),metal,.01)
    box((4.591,-.468,.042),(.509,.049,.045),sky,.011)
    for xx in (4.351,4.826):
        box((xx,-.468,.036),(.046,.436,.042),sky,.01)
        for yy in (-.28,-.654):
            cyl((xx,yy,.012),.021,.024,'#6f8184')
    hit((4.75,-.477,.369),(.049,.059,.676))
    hit((4.591,-.471,.035),(.51,.422,.07))
    box((4.311,-.46,.687),(.15,.042,.04),ivory,.011)
    item('空调遥控器',.11)
    box((4.421,-.588,.759),(.174,.046,.025),white,.009)
    box((4.471,-.588,.772),(.056,.033,.002),'#99b3ad',.001)
    for i in range(5):
        for j in [-1,1]:
            cyl((4.424-i*.018,-.588+j*.01,.774),.006,.003,'#78bcca' if i else '#e9a891',n=10)
    item('粉色喷雾瓶',.09)
    cyl((4.78,-.464,.795),.021,.095,'#ecc3cf:gloss',rt=.018)
    cyl((4.78,-.464,.857),.015,.031,white)
    item('床边 · 眼罩',.036)
    for j in (-1,1): ball((4.684,-.405+.034*j,.767),(.076,.084,.038),'#f7d6d1:fabric')
    tube([(4.684+.052*sin(i*pi/12),-.405+.076*cos(i*pi/12),.765) for i in range(13)],.004,silk)
    item('床边 · 护手霜',.063)
    box((4.595,-.545,.761),(.112,.048,.026),ivory,.01,rot=(0,0,-.5))
    rod((4.549,-.519,.761),(4.533,-.51,.761),.013,metal,n=14)


def bay():
    room('休闲阳台')
    floor('窗景 · 木地板',1.96,5.42,-5.02,-3.5)
    item('阳台 · 墙垛和窗台',kind='wall')
    box((1.9,-4.26,1.38),(.12,1.52,2.76),wall)
    # 唱片机后侧为第二面外窗，保留下沿及过梁。
    for z,h in [(.23,.46),(2.58,.36)]:
        box((5.48,-4.26,z),(.12,1.52,h),wall)
    for yy in [-3.546,-4.194,-4.982]:
        box((5.456,yy,1.43),(.084,.062,1.94),white,.004)
    for z in [.494,1.238,2.37]:
        box((5.451,-4.26,z),(.098,1.52,.067),white,.005)
    box((5.472,-4.26,1.427),(.012,1.46,1.882),'#acc7d8:glass')
    box((5.324,-4.26,.454),(.302,1.52,.04),ivory,.009)
    for x in [2.09,5.29]: box((x,-5.08,1.38),(.5,.12,2.76),wall)
    for x in [1.97,5.41]: box((x,-4.26,.036),(.019,1.52,.072),oak,.003)
    box((3.69,-5.08,.068),(2.7,.12,.136),wall)
    box((3.69,-5.08,2.581),(2.7,.12,.358),wall)
    box((3.69,-5.001,.139),(2.81,.151,.026),ivory,.004)
    item('阳台 · 顶面',kind='ceiling')
    box((3.69,-4.32,2.8),(3.46,1.64,.08),ivory)
    item('阳台 · 落地窗与插销',kind='wall')
    frame='#767578:metal'
    for x in (2.361,3.69,5.019):
        box((x,-5.024,1.276),(.053,.076,2.248),frame,.003)
        box((x,-4.985,1.276),(.039,.008,2.248),'#9e9f9c:metal',.003)
    for z,h in [(.17,.05),(1.229,.083),(2.38,.057)]:
        box((3.69,-5.023,z),(2.71,.083,h),frame,.004)
        box((3.69,-4.98,z),(2.7,.008,h-.021),'#9e9f9c:metal',.002)
    box((3.69,-4.956,1.577),(.026,.031,.087),frame,.009)
    box((3.69,-4.931,1.534),(.021,.021,.108),frame,.008)
    box((3.69,-5.036,1.266),(2.65,.009,2.213),'#e7f6ff:glass')
    hit((3.69,-5.019,1.266),(2.7,.064,2.25))
    item('暖灰双层帘轨',kind='ceiling')
    for y in [-4.816,-4.863]:
        box((3.69,y,2.725),(3.406,.034,.04),white,.004)
    box((4.941,-4.198,2.725),(.04,1.317,.04),white,.004)
    # Two pleated panels. The left panel turns the corner behind the bench.
    for i,(x,y,dx,dy,folds,name) in enumerate([
        (2.032,-4.834,.831,0,7,'右侧重帘'),
        (4.295,-4.834,.635,0,5,'左侧重帘'),
        (4.932,-4.805,0,1.283,9,'靠边柜侧帘')]):
        item('阳台 · '+name,1.58 if dx else 2.28)
        def curtain(u,v):
            phase=2*pi*folds*u+.42*sin(8*u+v*3)+.16*sin(13*u+6*v)
            warp=(.053+.019*(1-v))*sin(phase)+.008*sin(phase*2+1)+.013*sin(12*u+3*v)
            xx,yy=x+u*dx,y+u*dy
            if dx:
                xx += (.026-.026*v)*(u-.5)
                yy += warp+.036*sin(v*pi)
            else:
                xx += warp-.085*(1-v)
            z=.024+.008*sin(phase+.5)+2.68*v
            return xx,yy,z
        mesh(*grid(folds*9,14,curtain),'#816f68:fabric')
        for level in (.013,.973):
            tube([curtain(j/(folds*9),level) for j in range(folds*9+1)],.0025,'#9a8880:fabric',n=5)
        for j in range(folds):
            xx,yy,zz=curtain((j+.5)/folds,1)
            box((xx,yy,2.7),(.024,.019,.036),white,.003)
        hit((x+.5*dx,y+.5*dy,1.36),(dx or .115,dy or .115,2.68))
    item('窗边 · 球形纸灯笼',kind='ceiling')
    x,y=3.431,-4.15
    cyl((x,y,2.739),.061,.041,white)
    rod((x,y,2.723),(x,y,2.071),.004,ivory)
    cyl((x,y,2.072),.042,.047,'#cdd0b0')
    R=.278
    def shade(u,v):
        t=(v-.5)*2.79
        r=R*cos(t)
        return x+r*cos(2*pi*u),y+r*sin(2*pi*u),1.812+R*sin(t)
    mesh(*grid(34,36,shade),'#f5f9c9:glow')
    for i in range(34):
        v=.5+.981*(i/33-.5)
        xx,yy,zz=shade(0,v)
        ring((x,y,zz),xx-x,.0015 if i not in (0,33) else .0032,'#d7dbac:fabric',n=30)
    hit((x,y,1.812),(.469,.469,.469))
    item('米白短绒地毯',3.6)
    box((3.583,-4.191,.008),(1.723,1.361,.015),'#d6cbba:fabric',.007)
    for side in [-1,1]:
        x=3.583+side*.85
        rod((x,-4.866,.015),(x,-3.516,.015),.002,'#bdaf99:fabric')
        y=-4.191+side*.666
        rod((2.729,y,.015),(4.436,y,.015),.002,'#c6b89f:fabric')
    hit((3.583,-4.191,.008),(1.723,1.361,.016))

def rocker():
    item('阅读摇椅 · 弯木弧脚和钢架',7.5)
    x,y=3.461,-4.481
    for sign in (-1,1):
        yy=y+.249*sign
        def rail(u,v):
            t=2*pi*u
            return x+.531*(2*v-1),yy+.019*sp(cos(t),.38),.036+.107*(2*v-1)**2+.021*sp(sin(t),.38)
        mesh(*grid(12,27,rail,True),'#b77246:wood')
        for side in (-1,1):
            delta=side*.34
            p=(x+delta,yy,.098)
            rod((x+delta,yy,.08),p,.017,'#76472e:metal')
            strip(p,(x+side*.301,y+.20*sign,.322 if side>0 else .401),metal,.008)
            strip(p,(x-side*.212,y+.17*sign,.291 if side>0 else .272),'#434344:metal',.006)
        for k in range(3):
            t=(k-1)*.354
            hit((x+t,yy,.037+.107*(t/.531)**2),(.35,.04,.043),rot=(0,-.254*(k-1),0))
    for t in (-.207,.192):
        rod((x+t,y-.203,.285),(x+t,y+.203,.285),.009,metal)
    # Wooden bent shell and a sculpted, tufted detachable top pad.
    xs=[-.626,-.54,-.434,-.323,-.141,.049,.217,.371,.551,.624]
    zs=[.817,.721,.535,.377,.312,.342,.39,.407,.376,.344]
    def form(u,v,s,blanket=False):
        t=(u+1)*.5
        xx,zz=spline(xs,t),spline(zs,t)
        width=.332*(1-.15*u**8)
        yy=v*width
        zz+=.027*v*v+(.115*v**4*(1-.64*abs(u)) if blanket else 0)
        if not blanket:
            return x+xx,y+yy,zz-.018+s*.023
        tangent=(spline(zs,t+.002)-spline(zs,t-.002))/(spline(xs,t+.002)-spline(xs,t-.002))
        tilt=1/sqrt(1+tangent*tangent)
        depression=sum(exp(-104*(u-a)**2-30*(v-b)**2) for a in (-.71,-.34,.03,.4,.77) for b in (-.45,.45))
        h=.079+s*(.02+softness(u,v)*(.072-.024*depression))
        return x+xx-h*tangent*tilt,y+yy*1.115,zz+h*tilt
    mesh(*sewn(38,10,form),'#594332:wood')
    for a,b in [(-.77,-.35),(-.35,.4),(.4,.96)]:
        x0,_,z0=form(a,0,0); x1,_,z1=form(b,0,0)
        hit(((x0+x1)/2,y,(z0+z1)/2),(math.hypot(x1-x0,z1-z0),.607,.047),rot=(0,-math.atan2(z1-z0,x1-x0),0))
    item('阅读摇椅 · 奶油绗缝坐垫',2.4)
    mesh(*sewn(50,24,lambda u,v,s:form(u,v,s,True)),'#fff9e7:fabric')
    for a in (-.71,-.34,.03,.4,.77):
        for b in (-.45,.45):
            ball(form(a,b,1,True),.017,'#ddcfb6:fabric')
    for sign in (-1,1):
        tube([form(j/24-1,sign,.23,True) for j in range(49)],.004,'#dacdbd:fabric')
    for a,b in [(-1,-.4),(-.4,.18),(.18,1)]:
        x0,_,z0=form(a,0,0,True); x1,_,z1=form(b,0,0,True)
        hit(((x0+x1)/2,y,(z0+z1)/2),(math.hypot(x1-x0,z1-z0),.61,.108),rot=(0,-math.atan2(z1-z0,x1-x0),0))
    item('摇椅 · 浅花色小毯',.46)
    def lap(u,v,s):
        xx,yy,zz=form(.431*u+.081,.898*v,1,True)
        return xx+.012*sin(7*v+u),yy+.018*cos(10*u+v),zz+.048+.036*fold(u,v,6)+.024*s
    mesh(*sewn(22,22,lap),'#f9efdd:fabric')
    for j in range(5):
        for k in range(5):
            a,b=j*.367-.721,k*.371-.74
            c=['#d6b7b1:fabric','#d4c2a8:fabric','#bdc1ae:fabric'][(j*2+k)%3]
            mesh(*grid(7,3,lambda u,v:lap(a+.099*cos(u*2*pi)*(.1+.88*v), b-.084*sin(u*2*pi)*(.1+.88*v),1.22)),c)
    hit((3.51,-4.48,.496),(.548,.542,.037),rot=(0,-.147,0))


def window_bench():
    item('窗边 · 象牙白收纳矮柜',16.)
    x,y=4.491,-4.144
    for z in [.06,.494]:
        box((x,y,z),(.466,1.216,.027),cream,.007)
        hit((x,y,z),(.466,1.216,.027))
    for s in (-1,1):
        for t in (-1,1): cyl((x+.17*s,y+.541*t,.029),.025,.058,'#bda987')
        box((x,y+s*.594,.278),(.437,.019,.424),cream,.004)
        hit((x,y+s*.594,.278),(.437,.019,.424))
    box((4.7,y,.269),(.02,1.19,.432),'#e9d9bc:wood')
    hit((4.7,y,.269),(.02,1.19,.432))
    for i in range(2):
        xx=4.252-.036*i
        panel('窗边矮柜门 '+str(i+1),'窗边 · 象牙白收纳矮柜',slide=(0,-.58*(-1)**i,0),interlock='窗边矮柜门 '+str(2-i))
        box((xx,y+.295*(-1)**i,.277),(.022,.584,.397),cream,.007)
        box((xx-.012,y+.51*(-1)**i,.298),(.005,.021,.118),'#b99b68:metal',.002)
    for k in range(9):
        book('窗边矮柜 · 藏书 '+str(k+1),4.401,-4.612+.038*k,.074,.033,.24+.017*(k%3),.204,['#bb8663','#626e86','#a6b3a3'][k%3])
    item('矮柜 · 垂边小桌巾',.576)
    def cloth(u,v):
        yy=y+.538*(v*2-1)
        xx=spline([.313,.311,.304,.266,.181,.106,.025,-.061,-.137,-.221],u)
        zz=spline([.14,.286,.42,.507,.516,.516,.514,.513,.515,.511],u)
        ripple=.021*(sin(42*v+3*u)+.43*sin(72*v-.43*u))*(1-u)**2
        return x-.013-xx+ripple,yy,zz+.23*ripple
    mesh(*grid(17,60,cloth),'#efe1c9:fabric')
    for j in range(33):
        a,b,c=cloth(0,j/32)
        tube([(a,b,c),(a-.007,b+.005,c-.023),(a-.002,b-.003,c-.055)],.003,'#e7d8b9:fabric',n=5)
    for j in (.016,.036):
        tube([cloth(j,i/70) for i in range(71)],.003,'#d9c39e:fabric',n=6)
    hit((x-.036,y,.515),(.426,1.076,.011))
    hit((4.173,y,.326),(.025,1.076,.364))
    item('窗边 · 合起的银色电脑',1.39)
    box((4.479,-3.808,.083),(.234,.328,.018),metal,.008,rot=(0,0,-.078))
    box((4.479,-3.808,.094),(.232,.327,.007),'#ced4d7:metal',.003,rot=(0,0,-.078))
    cyl((4.479,-3.808,.098),.017,.001,'#acb4bc:metal',n=18)
    item('窗边 · 奶油色音箱',1.16)
    bx,by=4.484,-4.111
    box((bx,by,.614),(.133,.223,.176),'#ecdab3:gloss',.014)
    box((bx-.067,by,.61),(.009,.201,.139),'#b8ae94:fabric',.004)
    for i in range(24):
        rod((bx-.072,by-.096+i*.0083,.548),(bx-.072,by-.096+i*.0083,.67),.0012,'#d3c4a2',6)
    box((bx,by,.703),(.053,.16,.004),'#ab8450:metal',.002)
    for i in range(4):cyl((bx,by-.055+i*.036,.711),.011,.014,ivory)
    for i in range(6):box((bx-.074,by-.033+.012*i,.616),(.004,.008,.014+.007*cos(i)),'#584634',.001,(.22,0,0))
    for k in range(4):
        h=.024
        item('窗边 · 藏书 '+str(k+1),.31)
        z=.521+k*h+h/2
        color=['#6e93a6','#354e70','#94c4cf','#c4ab9e'][k]
        rot=(0,0,.034*(-1 if k in [0,3] else 1))
        hit((4.47,-4.643,z),(.21,.16,h),rot)
        box((4.47,-4.643,z),(.206,.153,.022),ivory,.002,rot=rot)
        for s in (-1,1):
            box((4.47,-4.643,z+s*.011),(.21,.16,.002),color,rot=rot)
        box((4.365,-4.643,z),(.006,.159,.024),color,.002,rot=rot)
        box((4.361,-4.641,z),(.001,.071,.005),ivory)
    item('窗边 · 直立唱片封面',.35)
    box((4.523,-4.389,.536),(.168,.277,.03),'#533930:wood',.008)
    box((4.513,-4.389,.679),(.024,.269,.274),'#472f36',.006,(0,.21,0))
    box((4.498,-4.389,.679),(.009,.248,.253),'#be7e79',.003,(0,.21,0))
    for i in range(8):
        a=i*.59
        ball((4.489+.014*sin(a),-4.39+.042*cos(a),.677+.064*sin(a)),(.008,.082,.123),['#efd0ad','#995554','#422e44'][i%3],(a,.21,0))
    item('阅读区 · 低矮白脚踏',2.)
    box((3.962,-3.846,.197),(.345,.403,.03),white,.01)
    for sign in (-1,1):
        box((3.962,-3.846+.17*sign,.101),(.325,.027,.18),white,.009)
    box((4.1,-3.846,.101),(.028,.327,.163),ivory,.007)
    hit((3.962,-3.846,.114),(.337,.383,.197))
    room('卧室')
    item('卧室 · 浅灰窄纸篓',.72)
    cx,cy=4.67,-3.236
    box((cx,cy,.014),(.187,.207,.027),white,.01)
    for s in (-1,1):
        box((cx+.092*s,cy,.16),(.011,.212,.312),white,.004)
        box((cx,cy+.104*s,.16),(.187,.011,.312),white,.004)
        hit((cx+.092*s,cy,.16),(.011,.212,.312))
        hit((cx,cy+.104*s,.16),(.187,.011,.312))
    hit((cx,cy,.014),(.187,.207,.027))
    violet='#827481'
    for s in (-1,1):
        box((cx+.096*s,cy,.298),(.033,.239,.068),violet,.011)
        box((cx,cy+.107*s,.298),(.203,.032,.068),violet,.011)
        box((cx+.092*s,cy,.334),(.022,.215,.009),white,.004)
        box((cx,cy+.102*s,.334),(.194,.021,.009),white,.004)
    box((cx,cy-.102,.426),(.189,.007,.193),'#c5ced4:glass',.003,rot=(.091,0,0))
    for s in (-1,1):
        box((cx+.091*s,cy-.103,.427),(.009,.011,.197),metal,.004,rot=(.091,0,0))
    box((cx,cy-.112,.524),(.187,.011,.009),metal,.004)
    item('白色卵形加湿器',1.52)
    hx,hy=4.373,-3.235
    ball((hx,hy,.151),(.242,.221,.286),white,n=24)
    cyl((hx,hy,.019),.087,.034,'#e2e0d8',rt=.091)
    ring((hx,hy,.277),.053,.005,'#ebeee9')
    cyl((hx,hy,.292),.024,.006,'#b8b3a7')
    cyl((hx,hy,.294),.013,.006,'#6b6361')
    ball((hx-.119,hy,.117),.009,'#9cd6e6:glow')
    hit((hx,hy,.147),(.221,.206,.285))
    item('加湿器 · 地面电线',kind='decor')
    pts=[(4.435,-3.29,.051),(4.411,-3.28,.012),(4.402,-3.37,.006),(4.376,-3.248,.006),(4.38,-3.138,.007),(4.423,-3.092,.007),(4.486,-3.077,.007),(4.544,-3.129,.007),(4.551,-3.193,.007),(4.534,-3.291,.007)]
    tube([(spline([p[0] for p in pts],t/34),spline([p[1] for p in pts],t/34),spline([p[2] for p in pts],t/34)) for t in range(35)],.004,black)
    box((4.534,-3.301,.017),(.025,.047,.019),black,.006)


def wing():
    room('卧室')
    item('落地挂衣架 · 胡桃木层板与横杆',7.7)
    x=2.263
    box((x,-2.263,.089),(.412,1.206,.042),'#996c54:wood',.011)
    hit((x,-2.263,.061),(.412,1.206,.119))
    for y in [-1.704,-2.822]:
        for s in (-1,1):
            cyl((x+.158*s,y,.033),.033,.028,black,rot=(0,pi/2,0),n=12)
            box((x+.158*s,y,.064),(.042,.03,.029),metal,.005)
            cyl((x+.151*s,y,.114),.02,.01,metal)
            rod((x+.15*s,y,.12),(x,y,.566),.011,metal)
        cyl((x,y,1.148),.013,1.224,metal)
        cyl((x,y,1.605),.023,.032,metal)
        cyl((x,y,1.768),.017,.033,black)
        ball((x,y,1.795),.041,metal)
        hit((x,y,.904),(.04,.04,1.78))
    rod((x,-2.863,1.616),(x,-1.659,1.616),.015,metal)
    hit((x,-2.263,1.616),(.03,1.201,.03))
    for i in range(6):
        yy=[-1.872,-2.078,-2.227,-2.34,-2.49,-2.656][i]
        item('衣架 · 弯钩 '+str(i+1),.085)
        col=black if i%2==0 else metal
        # 弯钩落在杆面，衣架沿领口内侧下斜，肩端应收在布料里。
        tube([(x-.031*cos(j*pi/8),yy,1.604+.031*sin(j*pi/8)) for j in range(13)]+[(x,yy,1.525)],.0034,metal)
        tube([(x,yy,1.525),(x+.133,yy,1.438),(x+.169,yy,1.402),(x+.161,yy,1.381),(x-.161,yy,1.381),(x-.169,yy,1.402),(x-.133,yy,1.438),(x,yy,1.525)],.007,col)
        hit((x,yy,1.453),(.348,.015,.159))
    for i,(yy,length,col,label) in enumerate([
        (-1.872,.807,'#424044:fabric','石墨色绗线羽绒服'),
        (-2.078,.818,'#c8cb9a:fabric','浅绿外套'),
        (-2.227,.86,'#e4c397:fabric','浅杏绗缝外套'),
        (-2.49,.721,'#383644:fabric','藏青外套'),
        (-2.34,1.016,'#c5a889:fabric','卡其风衣'),
        (-2.656,.718,'#eee2c7:fabric','奶油色薄外套')]):
        item(label,.95 if i==0 else .65)
        jacket(x,yy,1.535,length,col,quilt=i in (0,2),plain=i in (1,3,5))
    item('衣架 · 侧晾夹',.12)
    tube([(2.263,-2.793,1.618),(2.264,-2.857,1.541),(2.264,-3.225,1.541)],.009,ivory)
    for i in range(7):
        yy=-2.922-.047*i
        rod((2.263,yy,1.534),(2.263,yy,1.48),.003,metal)
        box((2.263,yy,1.464),(.023,.019,.051),white,.005)
    for i,yy in enumerate([-2.974,-3.117]):
        item('夹晒的小方巾 '+str(i+1),.042)
        from textiles import towel
        towel(2.263,yy,1.45,.115,.258+.035*i,ivory,pi/2)
        for j in range(4):ball((2.291,yy+.02*cos(j*2),1.401-.056*j),(.007,.018,.019),['#da9183','#79adab'][j%2])
    item('奶白色拉杆箱',5.2)
    x,y=2.221,-3.097
    box((x,y,.44),(.425,.328,.742),'#ede4ce:gloss',.046)
    for s in (-1,1):
        for t in (-1,1):
            cyl((x+.169*s,y+.119*t,.033),.031,.037,'#514f4c',rot=(0,pi/2,0),n=16)
            box((x+.169*s,y+.119*t,.069),(.037,.045,.049),metal,.008)
        for k in range(5):
            box((x+.212*s,y+(k-2)*.059,.45),(.011,.019,.614),ivory,.005)
        box((x+.081*s,y,.817),(.029,.037,.029),metal,.005)
    box((x,y,.836),(.18,.033,.012),black,.005)
    box((x,y,.444),(.008,.331,.729),metal,.003)
    hit((x,y,.411),(.425,.328,.821))
    for a in [-1,1]:
        for k in [-1,1]:box((x+.176*a,y+.131*k,.782),(.077,.076,.062),metal,.024)
    item('箱顶棉衫',.14)
    bundle(x+.031,y,.838,.26,.212,.082,'#f3e9d4:fabric',.8)

def basket_lining(x,y,w,d,base,rim,pink):
    # 同一圈点沿外侧上行，翻过包边，沿内侧下行，再收到底面。
    n=96
    cloth='#d6aeb3:fabric' if pink else '#f1eee6:fabric'
    edge='#bc888f:fabric' if pink else '#d9d4c7:fabric'
    lining='#e7c6c4:fabric' if pink else '#f7f3ea:fabric'
    def wall(a,t,inset=0):
        u,v=cos(a),sin(a)
        power=3.5 if pink else 6
        radius=(abs(u)**power+abs(v)**power)**(-1/power)
        pleats=.012*sin(13*a+t)+.008*cos(19*a-2*t)+.012*sin(6*a+3*t)
        width=(.92+.077*t+pleats if pink else .91+.081*t+.61*pleats)
        sag=.008*sin(5*a+.4)+.004*cos(8*a) if pink else -.019*u*u+.002*sin(9*a)
        return (x+(w*width-inset)*radius*u,y+(d*width-inset)*radius*v,
                base+(rim-base)*t+sag*t*t)
    angles=[2*pi*j/n for j in range(n)]
    levels=[(j/16,0) for j in range(17)]+[(j/16,.004) for j in range(16,0,-1)]+[(.009/(rim-base),.004)]
    rows=[[wall(a,t,inset) for a in angles] for t,inset in levels]
    loft(rows,cloth)
    verts,faces,_,_=items[-1]['parts'][-1]
    # 将底板的内外两面与侧墙焊接，避免四个角出现缝隙。
    for row,h,reverse in [(0,base,True),(len(rows)-1,base+.009,False)]:
        center=len(verts)
        verts.append((x,y,h))
        for j in range(n):
            tri=(center,row*n+j,row*n+(j+1)%n)
            faces.append(tri[::-1] if reverse else tri)
    for t,r,col in [(1,.004,lining),(.952,.0012,edge),(.028,.0016,edge)]:
        tube([wall(a,t) for a in angles+[0]],r,col)
    for side in [-1,1]:
        for a in [side*pi/4,pi+side*pi/4]:
            tube([wall(a,j/16) for j in range(17)],.0013,edge)
    if pink:
        # 宽织带沿筐外缘缝住，两端均落在袋壁上。
        for s in [-1,1]:
            def strap(a,u):
                return (x+s*(w+.004-.024*sin(a)),y+(.093+u)*cos(a),rim+.109*sin(a)+u*sin(a))
            for side in [-1,1]:
                a=side*.56 if s>0 else pi-side*.56
                def patch(u,v):
                    offset=(u-.5)*.022
                    if v==1:return strap(0 if side>0 else pi,offset)
                    xx,yy,zz=wall(a,.81+.19*v*7/6,-.003)
                    return xx,yy+side*offset,zz
                mesh(*grid(4,7,patch),lining)
                for u in [0,1]:tube([patch(u,j/7) for j in range(8)],.003,edge)
            rows=[]
            for j in range(33):
                a=j*pi/32
                rows.append([(xx+s*dx,yy,zz) for u,dx in [(-.011,-.002),(.011,-.002),(.011,.002),(-.011,.002)] for xx,yy,zz in [strap(a,u)]])
            loft(rows,'#e9babe:fabric')
            for u in [-.011,.011]:tube([strap(j*pi/32,u) for j in range(33)],.0026,edge)
    else:
        # 交叉的两根杆分处布袋外侧的不同平面，中心用横轴穿接。
        for s in [-1,1]:
            rod((x-.211,y+.234*s,rim),(x+.211,y+.234*s,rim),.009,ivory)
            for t in [-1,1]:
                xx=x+(.194+.009*s)*t
                rod((xx,y-.228*s,.01),(xx,y+.234*s,rim),.008,ivory)
                ball((xx,y-.228*s,.011),(.024,.031,.022),'#b0aaa1')
                ball((xx,y+.234*s,rim),.022,ivory)
                xx=x+.106*t
                rod((xx-.027,y+.234*s,rim),(xx+.027,y+.234*s,rim),.012,cloth)
                box((xx,y+.222*s,rim-.021),(.053,.022,.047),cloth,.005)
            rod((x+s*.176,y+.003,(rim+.01)/2),(x+s*.214,y+.003,(rim+.01)/2),.008,metal)
            cyl((x+s*.214,y+.003,(rim+.01)/2),.016,.006,metal,(0,pi/2,0))
    # 与布底和侧壁齐平，搬动时筐里的衣服跟随筐体。
    hit((x,y,(base+.009)/2),(1.82*w,1.82*d,base+.009))
    for s in [-1,1]:
        hit((x+.94*w*s,y,rim/2),(.014,1.88*d,rim))
        hit((x,y+.94*d*s,rim/2),(1.88*w,.014,rim))

def basket_clothes(x,y,w,d,bottom,step,pink):
    # 任意一件都可能落到最下层。按筐底净空收圆衣角，所有格位共用层高。
    colors=['#675256','#978584','#625b5a'] if pink else ['#b1a4a0','#f4efe2','#e9d3c9']
    for j,name in enumerate(['长裤','家居衣','条纹上衣']):
        garment=item(('粉筐' if pink else '白筐')+' · '+name,.37)
        color=colors[j]+':fabric'
        base=bottom+j*step
        phase=2*j+pink+.7
        def shape(u,v,side):
            # 方形参数网格映射到与内衬相似的圆角截面，凹凸起伏限于层内。
            power=2.9 if pink else 4.6
            scale=max(abs(u),abs(v))/max(1e-9,(abs(u)**power+abs(v)**power)**(1/power))
            edge=max(abs(u),abs(v))
            a,b=fold(u,v,phase),fold(v,u,phase+2)
            r=(.82+.011*b)*scale
            rise=.5+.5*tanh(1.1*a+.65*b)
            if side==1:
                height=(.76+.24*rise)-(.32+.06*b)*edge**6
            else:
                height=(.25+.04*a)*edge**6
            return x+w*u*r,y+d*v*r,base+step*height
        mesh(*sewn(32,36,shape),color)
        seam='#51494d:fabric' if pink else '#ba8880:fabric'
        for sign in [-1,1]:
            tube([shape(i/16-1,.94*sign,1) for i in range(33)],.0019,color)
        if j==2:
            # 条纹贴着衣料的同一张网格走，褶皱处也没有独立的悬空线头。
            for k in range(-13,14,2):
                strip=[]
                for m in range(37):
                    v=m/18-1
                    a=shape(k/16,v,1)
                    b=shape((k+1)/16,v,1)
                    for t in (0,.21):
                        strip.append(tuple(c+(e-c)*t+(.00065 if i==2 else 0) for i,(c,e) in enumerate(zip(a,b))))
                mesh(strip,[(i,i+1,i+3,i+2) for i in range(0,72,2)],seam)
        # 连同包边一起校准层高，让抽取、折叠和放回共用同一叠放基准。
        peak=max(z for verts,*_ in garment['parts'] for _,_,z in verts)
        factor=step/(peak-base)
        for verts,*_ in garment['parts']:
            verts[:]=[(xx,yy,base+(zz-base)*factor) for xx,yy,zz in verts]
        hit((x,y,base+step*.5),(1.49*w,1.48*d,step*.98))

def baskets():
    for pink,(x,y,w,d,base,rim) in enumerate([
        (2.217,-1.29,.169,.223,.045,.509),
        (2.644,-1.302,.156,.17,.001,.401)]):
        item('粉色提手脏衣筐' if pink else '白色折叠洗衣篮',1.06)
        basket_lining(x,y,w,d,base,rim,pink)
        bottom=base+.01
        basket_clothes(x,y,w,d,bottom,(rim-.026-bottom)/3,pink)

def build():
    shell()
    bed()
    bedside()
    wing()
    baskets()
    bay()
    rocker()
    window_bench()
    wardrobe()
