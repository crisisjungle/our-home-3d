"""画旁展示架。挂件使用局部毫米坐标，正面朝向沙发（-Y）。"""
from math import sin, cos, pi, sqrt
from house import item, ball, box, tube, ring, cyl, loft, rod, mesh, hit

YELLOW='#ffda57:fabric'
MILK='#fff5df:fabric'
PEACH='#ff8d65'
COCOA='#73432d:fabric'
PINK='#ed8596:fabric'
RED='#b51e36:fabric'
INK='#311820'
WHITE='#fff9e9'
BRASS='#d8ab66:metal'


class Charm:
    def __init__(self, name, x, rear=False, scale=1):
        item('搁板玩偶 · '+name, .103*scale)
        self.x=3.738+x*.001
        self.y=3.608 if rear else 3.517
        self.z=1.6695 if rear else 1.5805
        self.s=.001*scale

    def p(self,x,y,z):
        return self.x+x*self.s,self.y+y*self.s,self.z+z*self.s

    def puff(self,x,y,z,w,d,h,c,tilt=0,n=10):
        ball(self.p(x,y,z),(w*self.s,d*self.s,h*self.s),c,(0,tilt,0),n=n)

    def stitch(self,points,r,c):
        tube([self.p(*p) for p in points],self.s*r,c,n=6)

    def plush(self,profile,c,fluff=0):
        # 各圈为高度、左右半径、前后半径、偏心。交错的短绒轮廓沿帽顶逐渐收拢。
        rows=[]
        for i,(z,w,d,x) in enumerate(profile):
            row=[]
            for j in range(24):
                a=2*pi*j/24
                t=1+fluff*(sin(i*17+j*2.2)+cos(j*8.4-i*9))*.04
                row.append(self.p(x+w*t*cos(a),d*t*sin(a),z+fluff*sin(8*a+i*2)))
            rows.append(row)
        loft(rows,c)

    def bow(self,x,y,z,w,c):
        for side in (-1,1):
            self.puff(x+side*.27*w,y,z,.53*w,.3*w,.5*w,c,side*.4)
        self.puff(x,y-.095*w,z,.29*w,.26*w,.32*w,c)

    def loop(self,x,z,c):
        # 吊扣从头套缝带垂到额边。
        self.stitch([(4,4,z-21),(x,-8,z-4),(x,-25,z-8),(x,-40,z-18)],2.4,c)
        ring(self.p(x,-40,z-29),self.s*12,self.s*1.7,c,(pi/2,0,0),18)

    def body(self,c,shoes=None):
        b=self.puff
        b(0,1,36,65,54,70,c,n=12)
        for k in (-1,1):
            b(k*32,-6,42,20,26,39,c,-k*.35)
            b(k*20,-10,13,29,38,26,shoes or c)

    def face(self,mood,skin):
        b=self.puff
        b(0,-26,91,65,28,59,skin,n=18)
        def line(xzs,r=1,c=INK):
            # 刺绣贴合脸部弧面，眨眼、抿嘴、眉毛随表情变化。
            self.stitch([(x,-26-14*sqrt(max(.05,1-(x/32.5)**2-((z-91)/29.5)**2)),z) for x,z in xzs],r,c)
        for k in (-1,1):
            b(19*k,-36.4,83,9,3,5,'#ec644d',n=8)
            line([(k*10,107),(k*13,108 if mood!='sulk' else 105),(k*16,107 if mood!='sulk' else 105)],.8,'#85412b')
            x=k*12
            if mood=='wink' and k==1:
                line([(x+4,98),(x-4,94),(x+4,91)],1.25)
            elif mood=='tiny':
                b(x,-39,92,3.8,3,5,INK,n=8)
            else:
                b(x,-38.5,94,12,4,11 if mood=='sulk' else 16,WHITE)
                dx={'read':-k*1.5,'sulk':2,'gaze':-2.2}.get(mood,0)
                b(x+dx,-40.5,92 if mood=='read' else 94,8.7,3,10,INK)
                b(x+dx-1.35,-42,96,2.6,1,2.6,WHITE,n=7)
        b(0,-40,88,5.4,2.6,3.4,'#642f20',n=8)
        if mood in ('read','wink','gaze'):
            b(0,-39.5,82,3.2,2,4,INK,n=8)
        else:
            dy=2 if mood=='sulk' else -2
            line([(-4,82),(0,82+dy),(4,82)])

    def star(self,c,mood,style,skin=PEACH):
        b=self.puff
        self.body(c,COCOA if style=='boots' else None)
        top={'pom':146,'long':168,'knot':151}.get(style,143)
        self.plush([(54,1,1,0),(57,26,22,0),(69,39,31,0),(92,41,33,0),
                    (112,35,30,1),(126,25,24,3),(top-6,12,12,6),(top,1,1,10)],c,1.5 if style=='long' else 1)
        self.face(mood,skin)
        if style=='book':
            self.loop(26,132,'#efa321')
            for k in (-1,1):
                box(self.p(15*k,-32,48),(31*self.s,13*self.s,33*self.s),'#487faa',.002,(0,0,k*.14))
                self.stitch([(2*k,-31,65),(26*k,-28,65)],1.6,WHITE)
                b(29*k,-33,40,15,16,21,c)
            ring(self.p(-15,-39,47),7*self.s,self.s,'#ecc968',(pi/2,0,0),12)
            for z in (45,50):self.stitch([(6,-40,z),(24,-37,z)],.8,'#ecc968')
        elif style=='skirt':
            self.bow(-6,-12,139,82,'#932331:fabric')
            self.plush([(8,1,1,0),(9,45,36,0),(16,46,37,0),(32,34,29,0),(52,30,28,0),(61,26,22,0)],'#fff4ce:fabric')
            for z,w,d in [(14,46,37),(29,37,32),(35,34,30),(48,32,29)]:
                self.stitch([(w*cos(i*pi/12),d*sin(i*pi/12),z) for i in range(25)],.85,'#56536d')
            for i in range(12):
                a=i*pi/6
                self.stitch([(w*cos(a),d*sin(a),z) for z,w,d in [(10,46,37),(17,47,38),(34,35,30),(58,29,25)]],.85,'#56536d')
            for x in (-28,-10,10,28):
                y=-36*sqrt(1-(x/45)**2)
                for k in (-1,1):b(x+k*2.8,y,21,7,6,11,RED,k*.56,n=8)
        elif style=='bib':
            for a in range(5):
                t=2*pi*a/5
                b(15*sin(t),-28,38-15*cos(t),19,14,35,'#fff1a2:fabric',-t)
            b(0,-33,38,37,10,35,'#fff1a2:fabric')
            for k in (-1,1):b(5*k,-38,39,3,2,4,'#c6862e',n=7)
        elif style=='boots':
            for x in (-20,20):
                b(x,-21,11,29,34,22,COCOA)
                b(x,-36,11,20,4,14,'#a37250')
                b(x,-19,40,6,8,36,RED,x*.012)
            self.stitch([(-11,-27,44),(0,-27,39),(10,-27,44)],1.5,INK)
        elif style=='collar':
            self.plush([(6,26,26,0),(11,30,27,0),(43,39,29,0),(46,39,30,0),(49,34,28,0)],'#e8cda8:fabric')
            for i in range(-5,6):
                a=i*.25
                self.stitch([(28*sin(a),-27*cos(a),10),(39*sin(a),-30*cos(a),44)],1,MILK)
            self.bow(0,-30,57,35,'#739ebd:fabric')
            for x in (-12,-6,6,12):b(x,-35,57,1.8,1.8,13,WHITE,n=6)
        elif style=='long':
            self.loop(-15,163,'#ffcb27')
            for k in (-1,1):
                for j in range(5):
                    b(k*(36-3*j),-8,71+j*17,14,22,36,c,k*(.5 if j>1 else -.5),n=8)
        elif style=='knot':
            self.loop(-23,145,BRASS)
            b(8,-8,146,33,27,21,c)
        elif style=='pom':
            b(9,-1,145,17,17,17,'#ffcc39')
            self.bow(0,-28,46,29,'#ffcf39')
        elif style=='daisy':
            self.loop(24,139,'#a085d4')
            for i in range(6):
                a=i*pi/3
                b(8*sin(a),-26,40+8*cos(a),9,6,12,WHITE,a,n=7)
            b(0,-30,40,9,5,9,'#ffb936')

    def cat(self,c):
        b=self.puff
        self.body(c,MILK)
        b(0,0,89,101,67,82,c,n=16)
        for k in (-1,1):
            b(k*34,-1,121,29,27,35,c,k*.38)
            b(k*34,-12,122,15,7,18,'#daa693',k*.38)
            for j in (-1,0,1):b(k*20+5*j,-26,18-abs(j),4,4,5,'#aa8062',n=7)
            b(k*20,-29,11,11,4,7,'#aa8062',n=8)
        b(0,-25,85,82,28,51,MILK,n=18)
        for k in (-1,1):
            b(k*17,-38,86,6,4,9,INK)
            for j in range(-1,2):
                self.stitch([(k*30,-34,85+6*j),(k*39,-30,85+9*j)],.9,INK)
        b(0,-39,81,8,4.5,6,'#f6b526')
        self.bow(20,-27,114,43,PINK)
        self.bow(0,-26,53,31,PINK)
        b(0,-32,53,6,6,6,BRASS)

    def grin(self,chef):
        b=self.puff
        self.body(MILK if chef else '#509a8a:fabric')
        b(0,2,91,87,64,91,'#38211c',n=16)
        b(0,-9,86,82,58,78,'#ffbe83',n=16)
        for k in (-1,1):
            b(k*40,-5,87,16,18,26,'#ffbe83')
            b(k*16,-36,91,5,4,8,INK)
            b(k*23,-32,82,11,5,7,'#ee8358')
        self.stitch([(-3,-38,88),(3,-38,86),(-2,-38,83)],1.1,INK)
        # 微笑的下唇呈圆弧，露齿部分随脸颊向两侧上扬。
        self.stitch([(i*3,-35+i*i*.06,71+i*i*.135) for i in range(-5,6)],5.6,'#8a4228' if chef else '#622d24')
        if chef:
            self.stitch([(i*3,-36+i*i*.06,71+i*i*.135) for i in range(-5,6)],4.6,WHITE)
            self.stitch([(i*3,-41+i*i*.06,71+i*i*.135) for i in range(-5,6)],.55,'#cf8b63')
        for j in range(-3,4):
            b(j*5,-39+j*j*.16,74+j*j*.35,5.5,2,4.5,WHITE,n=7)
        self.bow(0,-27,48,26,RED)
        if chef:
            for i in (-1,0,1):
                b(i*23,-24,112,23,16,26,'#32221e')
                b(i*22,1,140,50,63,34,MILK,i*.32,n=12)
            cyl(self.p(0,0,126),41*self.s,16*self.s,WHITE,n=18)
            for i in range(-5,6):
                a=.2*i
                b(41*sin(a),-41*cos(a),126,4,3,7,[RED,'#e1a321','#357689'][i%3],i*.05,n=7)
        else:
            b(12,-20,109,58,23,24,'#321d1c',.34)
            self.plush([(119,42,34,0),(126,40,32,-1),(156,6,7,-5)],'#f2b739')
            for z,r,c in [(121,42,'#53afa5'),(131,34,RED),(141,23,WHITE),(150,13,'#4b9b91')]:
                cyl(self.p(-.11*(z-119),0,z),r*self.s,6*self.s,c,rt=(r-5)*self.s,n=16)
            b(-5,0,158,20,19,20,'#f7d234')

    def pup(self):
        b=self.puff
        self.body(YELLOW)
        b(0,-4,89,86,61,77,YELLOW,n=14)
        b(-26,-21,82,50,40,37,'#ffed9c:fabric')
        b(-42,-36,90,12,7,9,INK)
        b(-11,-34,99,7,4,7,INK)
        b(26,-24,89,25,27,51,'#ffdebf:fabric',-.4)
        b(1,-13,45,119,43,42,'#f2bb68:fabric',.05,n=16)
        for i in range(-2,3):
            self.stitch([(j*9,-14-21*sqrt(max(.01,1-(j/6.5)**2-(i/3)**2)),45+i*5-j*.45) for j in range(-5,6)],.8,'#ffd793')
        for k in (-1,1):b(k*31,-24,63,19,23,24,YELLOW,k*.4)

    def satchel(self):
        b=self.puff
        # 背向房间的白绒挂件，短肩带和栗色绒包。
        self.body(MILK)
        b(0,0,94,75,62,72,MILK,n=14)
        for k in (-1,1):
            b(k*25,1,121,20,18,34,MILK,k*.4)
            b(k*14,28,95,6,6,8,INK)
            self.stitch([(k*14,11,69),(k*27,-13,68),(k*22,-29,40)],3,COCOA)
        b(0,-20,38,73,40,63,COCOA,n=14)
        b(0,-39,39,37,8,34,'#dfb089:fabric')
        b(0,-43,39,18,4,18,COCOA)
        for a in (0,2.09,4.18):b(14*sin(a),-43,39+14*cos(a),10,5,19,MILK,a)

    def fox(self):
        b=self.puff
        fur='#cb8a46:fabric'
        self.body(fur)
        b(0,0,92,95,66,88,fur,n=14)
        for k in (-1,1):
            b(k*30,0,126,29,31,35,fur,k*.41)
            b(k*30,-13,128,16,10,19,'#f8caaa',k*.41)
            b(k*14,-32,99,8,6,10,INK)
            b(k*13,-25,84,38,29,29,'#f4cf98:fabric')
        b(0,-39,89,10,6,7,'#57332c')
        b(15,-19,57,57,29,37,'#edbb74:fabric',-.37)


def roses():
    item('搁架 · 红玫瑰花束',.24)
    x,y,z=3.799,3.558,1.5805
    stem='#415936:fabric'
    kraft='#ca9665:fabric'
    cyl((x,y,z+.026),.026,.052,stem)
    # 束腰的牛皮纸，顶部沿斜口卷开。
    loft([[(x+r*cos(a*pi/12),y+r*sin(a*pi/12),z+h+k*sin(a*pi/12)) for a in range(24)]
          for h,r,k in [(.023,.031,.004),(.084,.022,0),(.152,.05,.012),(.192,.055,.018)]],kraft)
    ring((x,y,z+.083),.024,.004,'#e6b76e:fabric')
    for k in (-1,1):
        ball((x+k*.014,y-.026,z+.084),(.031,.012,.017),'#edc486:fabric',(0,k*.46,0))
        ball((x+k*.013,y-.031,z+.063),(.008,.009,.047),'#edc486:fabric',(0,-k*.5,0))
        ball((x+k*.014,y-.038,z+.121),.005,INK)
    tube([(x+.011*k,y-.037,z+.105+.006*k*k) for k in (-1,-.5,0,.5,1)],.0016,INK)
    for i,(dx,dy,h) in enumerate([(-.032,.025,.24),(.026,.027,.268),(.04,-.032,.219),(-.018,-.028,.211)]):
        xx,yy,zz=x+dx,y+dy,z+h
        rod((x,y,z+.08),(xx,yy,zz),.003,stem)
        ball((xx,yy,zz-.039),(.03,.02,.074),stem,(.14,.48*(-1)**i,0))
        ball((xx,yy,zz),(.068,.06,.062),'#8a1325:fabric')
        for j in range(8):
            a=j*2.4
            r=.005+j*.004
            ball((xx+r*cos(a),yy+.002*j-.019,zz+r*sin(a)),(.023,.038,.041),
                 ['#a91431:fabric','#d31938:fabric','#ba1130:fabric'][j%3],(.2,-a+.37,0),n=10)


def middle():
    # 此台阶是搁架的一部分，后排即便拿走前排也有实际支撑。
    box((4.297,3.608,1.625),(.795,.087,.089),'#f4ebdf',.003)
    hit((4.297,3.608,1.625),(.795,.087,.089))
    roses()
    Charm('可可星星人',196,True,1.08).star(COCOA,'sulk','knot')
    Charm('栗子星星人',284,True,.92).star('#9d643d:fabric','gaze','plain')
    Charm('青苔星星人',381,True,.91).star('#779637:fabric','sulk','pom')
    Charm('彩帽笑脸',467,True,.95).grin(False)
    Charm('小厨师',563,True,1.04).grin(True)
    Charm('鹅黄长绒星星人',669,True,1.05).star('#ffea78:fabric','tiny','long')
    Charm('焦糖小狐狸',772,True,.96).fox()
    Charm('灰绒猫咪',884,True,1.15).cat('#b3b1ac:fabric')

    Charm('雏菊星星人',128,scale=.83).star(MILK,'tiny','daisy')
    Charm('读书星星人',211,scale=1.04).star(YELLOW,'read','book')
    Charm('蝴蝶结白猫',310).cat('#926549:fabric')
    Charm('棕靴星星人',400,scale=.87).star(YELLOW,'smile','boots','#ffa274')
    Charm('眨眼星星人',477,scale=.89).star(YELLOW,'wink','bib')
    Charm('爱心格裙星星人',563,scale=.96).star(YELLOW,'smile','skirt')
    Charm('抱枕小狗',674,scale=1.05).pup()
    Charm('蓝领结绒娃娃',787,scale=.99).star(MILK,'gaze','collar','#ffb780')
    Charm('背包小白兔',896,scale=.99).satchel()


def upper():
    z=1.9265
    iron='#27252b:metal'
    glass='#fff4e0:glass'
    item('搁架 · 复古风灯',.41)
    x,y=3.859,3.595
    cyl((x,y,z+.01),.047,.02,iron,rt=.04)
    cyl((x,y,z+.06),.033,.084,glass,rt=.028)
    cyl((x,y,z+.093),.041,.01,iron,rt=.027)
    cyl((x,y,z+.11),.023,.027,iron)
    cyl((x,y,z+.125),.034,.006,iron)
    cyl((x,y,z+.035),.016,.036,'#ffe8be:glow')
    for k in (-1,1):
        tube([(x+k*u,y,z+v) for u,v in [(.03,.013),(.047,.03),(.045,.079),(.031,.103)]],.003,iron)
    tube([(x+.041*cos(i*pi/16),y-.02*sin(i*pi/16),z+.087-.045*sin(i*pi/16)) for i in range(17)],.0015,'#928578:metal')
    item('搁架 · 尖顶小提灯',.25)
    x=3.971
    box((x,y,z+.034),(.062,.062,.064),glass)
    cyl((x,y,z+.029),.014,.04,'#ffe0a1:glow',rt=.011)
    for side in (-1,1):
        for k in (-1,1):box((x+side*.031,y+k*.031,z+.035),(.005,.005,.07),iron)
    box((x,y,z+.004),(.07,.07,.008),iron,.002)
    cyl((x,y,z+.08),.053,.029,iron,(0,0,pi/4),rt=.005,n=4)
    ring((x,y,z+.099),.009,.0015,iron,(pi/2,0,0))
    for i,c in enumerate([COCOA,'#ffae4d:fabric',YELLOW]):
        item('小摆件 · 迷你挂件 '+str(i+1),.023)
        x=3.811+i*.046
        cyl((x,3.505,z+.005),.016,.01,c)
        ball((x,3.505,z+.022),.033,c,n=12)
        ball((x,3.496,z+.02),(.024,.018,.024),'#ffb781',n=12)
        for k in (-1,1):ball((x+k*.004,3.488,z+.021),.003,INK,n=7)
        ball((x+.004,3.505,z+.037),(.014,.013,.012),c,n=8)

    item('搁架 · 玻璃罩香薰蜡烛',.38)
    x,y=4.234,3.556
    cyl((x,y,z+.004),.051,.008,glass)
    cyl((x,y,z+.087),.05,.166,glass,n=32)
    ring((x,y,z+.17),.05,.0015,glass)
    cyl((x,y,z+.071),.038,.132,'#ffed99',n=32)
    rod((x,y,z+.137),(x+.001,y,z+.142),.0015,WHITE)

    item('搁架 · 叶片标本相框',.46)
    x,y=4.389,3.601
    box((x,y,z+.109),(.194,.006,.216),glass,.001)
    for k in (-1,1):
        box((x+.096*k,y,z+.11),(.004,.012,.22),BRASS)
        box((x,y,z+.11+.108*k),(.19,.012,.004),BRASS)
        rod((x+.082*k,y,z+.132),(x+.082*k,y+.046,z+.002),.002,BRASS)
    for xx,h,w,k in [(x-.043,.102,.02,-1),(x+.026,.159,.028,1)]:
        def leaf(t,u):
            return xx+k*.017*t+w*sin(pi*t)**.8*u,y-.005-.003*(1-abs(u)),z+.023+h*t
        for side in (-1,1):
            strip=[leaf(i/14,u) for i in range(15) for u in (0,side)]
            mesh(strip,[(i,i+1,i+3,i+2) for i in range(0,28,2)],'#a97947' if side<0 else '#c6a376')
            for i in range(2,9):
                tube([leaf(i/10,0),leaf(i/10+.08,.86*side)],.0005,'#dec193',n=5)
        tube([(xx,y-.008,z+.012),leaf(1,0)],.001,'#eac58a',n=6)

    item('搁架 · 白色小灯',.28)
    x,y=4.591,3.553
    cyl((x,y,z+.005),.049,.01,WHITE,rt=.041)
    cyl((x,y,z+.022),.03,.028,WHITE,rt=.01)
    cyl((x,y,z+.087),.009,.106,WHITE)
    ball((x,y,2.081),(.132,.132,.082),'#fff0c7:glow',n=20)
    loft([[(x+r*cos(i*pi/16),y+r*sin(i*pi/16),h) for i in range(32)] for r,h in [
        (.098,2.066),(.099,2.071),(.095,2.084),(.083,2.102),(.063,2.116),(.037,2.125),(.001,2.129)]], '#fffef5:gloss')
    ring((x,y,2.067),.098,.002,WHITE,n=32)
