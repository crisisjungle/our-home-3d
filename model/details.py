"""按第二段实拍补充的陈设，使用独立网格和各自的碰撞体。"""
from house import *
W='#f8f6ef';brass='#a9875d:metal';steel='#c7c7c2:metal';K='#23222b'
def drawer(name,case,x,y,z,w,d,h,c=W):
    panel(name,case,slide=(0,d*.78,0))
    box((x,y,z),(w,.021,h),c,.004)
    box((x,y-d*.5,z-h*.435),(w-.026,d-.018,.014),'#dfccb1:wood',.003)
    for s in [-1,1]:box((x+s*(w*.5-.024),y-d*.5,z),(.015,d-.018,h*.81),W,.002)
    box((x,y-d+.016,z),(w-.04,.014,h*.8),W,.003)

def star_outline(radius):
    return [(r*sin(i*pi/6),r*cos(i*pi/6)) for i in range(12)
            for r in [radius if i%2==0 else radius*.386]]

def remote(x,y,z):
    item('电视遥控器',.147)
    box((x,y,z+.012),(.054,.152,.024),K,.01)
    box((x,y,z+.023),(.047,.141,.004),'#373640',.002)
    # The amber key carries the same six-pointed silhouette as the shade.
    cyl((x+.009,y-.05,z+.026),.012,.004,'#f2ac3c')
    points=[(x+.009+dx,y-.05+dy,z+.0282) for dx,dy in star_outline(.0098)]
    mesh([(x+.009,y-.05,z+.0282)]+points,[(0,(i+1)%12+1,i+1) for i in range(12)],'#fffae6:glow',False)
    cyl((x-.013,y-.05,z+.026),.006,.004,'#db655a')
    ring((x,y-.013,z+.026),.014,.0035,'#807e81')
    cyl((x,y-.013,z+.026),.009,.004,steel)
    for i in range(3):
        for j in [-1,0,1]:
            box((x+.014*j,y+.018+.014*i,z+.026),(.01,.006,.003),'#b6b5b1',.0014)
    hit((x,y,z+.013),(.052,.15,.026))

def hanging_star(x,y,z):
    item('飘窗 · 星星吊饰',.105)
    top=z+.179
    cyl((x,y,2.599),.021,.014,brass)
    rod((x,y,2.596),(x,y,top),.0018,W)
    cyl((x,y,top),.006,.017,brass,rt=.004)
    # Folded paper on both sides has an alternating light and honey-coloured face.
    edge=[(x,y+dy,z+dz) for dy,dz in star_outline(.179)]
    for s in [-1,1]:
        center=(x+s*.062,y,z)
        for i,a in enumerate(edge):
            b=edge[(i+1)%12]
            mesh([center,a,b],[(0,1,2) if s<0 else (0,2,1)],
                 ['#ffebc9:glow','#ffcd8c:glow'][i%2],False)
            if i%2==0:rod(center,a,.0012,'#e3af66')
    tube(edge+edge[:1],.0014,brass)
    hit((x,y,z),(.118,.294,.33))

def media_wall():
    item('电视旁四斗柜',16)
    x=4.689
    for z in [.053,.932]:
        box((x,.246,z),(.641,.44,.027),W,.004);hit((x,.246,z),(.641,.44,.027))
    for s in [-1,1]:
        box((x+.31*s,.232,.497),(.02,.41,.863),W,.003)
        hit((x+.31*s,.232,.497),(.02,.41,.863))
    box((x,.042,.496),(.609,.016,.864),W)
    hit((x,.042,.496),(.609,.016,.864))
    for i in range(4):
        drawer('电视边柜抽屉 '+str(i+1),'电视旁四斗柜',x,.45,.811-i*.211,.615,.389,.203)
    item('白色泡泡纸巾盒',.27)
    for i in range(4):
        for j in range(3):
            for k in range(2):
                ball((4.823+i*.039,.316+j*.038,.976+k*.039),.057,W,n=12)
    box((4.884,.354,1.045),(.074,.011,.044),'#ece9dc',.005,(.164,0,0))
    item('天蓝色湿巾包',.31)
    box((4.49,.351,.983),(.17,.099,.072),'#78c6e5',.025)
    box((4.49,.351,1.02),(.083,.067,.014),'#4898d2',.006)
    item('电视旁 · 红玫瑰',.4)
    cyl((4.684,.153,1.037),.044,.181,'#82a498:glass',rt=.028)
    for j in range(7):
        a=j*2.4
        dx,dy=.048*cos(a),.048*sin(a)
        z=1.213+.02*cos(a*4)
        rod((4.684,.153,.95),(4.684+dx,.153+dy,z),.003,'#52693e')
        for i in range(6):
            t=i*pi/3
            ball((4.684+dx+.018*cos(t),.153+dy+.018*sin(t),z+.008*sin(t)),(.041,.027,.052),'#9f1839',(.18,-.46,t),10)
    item('电视旁 · 灰色遥控器',.085)
    box((4.65,.356,.956),(.061,.139,.021),'#706e72',.006,(0,0,-.16))
    for j in range(4):box((4.644+j*.005,.322+j*.023,.968),(.036,.012,.003),W,.001,(0,0,-.16))
    item('电视旁 · 桃粉小盒',.123)
    box((4.853,.133,.986),(.111,.106,.081),'#f2baca',.014)
    ring((4.853,.133,1.028),.028,.004,W)
    item('电视旁 · 木梨摆件',.18)
    cyl((4.495,.136,.955),.063,.019,'#5d382a:wood')
    for i in range(6):
        a=i*pi/3
        ball((4.495+.025*cos(a),.136+.025*sin(a),1.014),(.066,.039,.107),'#dba45c:wood',(0,-.338,a))
    rod((4.495,.136,1.04),(4.501,.151,1.096),.005,K)
    from textiles import gathered
    item('柜边 · 蓝色手提袋',.12)
    gathered(5.149,.231,0,.214,.288,.328,'#779ebc:fabric',2)
    for s in [-1,1]:
        tube([(5.149+s*.098,.231+.082*cos(j*pi/18),.324+.113*sin(j*pi/18)) for j in range(19)],.007,'#416a85')
    item('柜边 · 彩色纸盒',.31)
    box((5.131,.481,.107),(.17,.142,.214),'#f9e3be',.005)
    for j,c in enumerate(['#d4877d','#91bbc6','#f4b14d']):box((5.131,.553,.069+.048*j),(.155,.003,.022),c)
    item('电视柜 · 充电线收纳盘',.18)
    box((4.772,.24,.734),(.237,.178,.027),'#b4bdab',.009)
    for i in range(3):ring((4.772,.24,.752+i*.008),.067,.004,K)
    item('客厅电视',9.87)
    x=3.954
    box((x,.258,1.192),(.778,.036,.453),K,.011)
    box((x,.28,1.192),(.762,.011,.433),'#171c28:screen',.004)
    cyl((x,.224,.603),.026,1.145,W)
    cyl((x,.244,.036),.212,.052,W,rt=.195,n=48)
    for j in range(3):
        a=j*2*pi/3;ball((x+.17*cos(a),.244+.17*sin(a),.016),(.035,.035,.031),K)
    hit((x,.263,1.192),(.778,.055,.453))
    hit((x,.224,.556),(.053,.053,1.053))
    hit((x,.244,.036),(.402,.402,.07))
    remote(4.247,1.364,.321)
    # 镜片、圆润的浅蓝框和网页反射面共用一条波浪轮廓。
    mirror=item('波浪边穿衣镜',7.5)
    outline=[]
    for j in range(144):
        a=j*pi/72
        x=math.copysign(abs(cos(a))**.49,cos(a))
        z=math.copysign(abs(sin(a))**.44,sin(a))
        outline.append((.217*x*(1+.068*sin(z*5+.5)),.799*z-.024*cos(x*5.6)*z))
    mirror['outline']=outline
    edge=[(3.292+x,.226,.865+z) for x,z in outline]
    mesh([(3.292,.226,.865)]+edge,[(0,j+1,(j+1)%len(edge)+1) for j in range(len(edge))],'#b2c7cc:mirror',False)
    tube(edge+edge[:2],.04,'#abc9d0:gloss',16)
    for s in [-1,1]:
        rod((3.292+.162*s,.195,1.257),(3.292+.146*s,.077,.018),.012,steel)
        ball((3.292+.146*s,.077,.017),.033,'#adc2c7')
    hit((3.292,.226,.861),(.498,.066,1.687))

def yarn(x,y,z,i):
    c=['#f2dcc2','#f6eab7','#bfcdaf','#c2d9de','#e7afbc','#dcb689','#f5f2e7','#c7b6d5'][i%8]
    item('飘窗 · 毛线球 '+str(i+1),.089)
    a=i*1.17
    ball((x,y,z),(.112,.104,.105),c+':fabric',n=18)
    for j in range(10):
        ring((x,y,z),.053,.002,c+':fabric',(a+.12*j,.56+a,.05*j),n=22)
    tube([(x+.044*cos(a),y+.043*sin(a),z),(x+.049,y+.024,z-.039),(x+.058,y-.018,z-.05),(x+.085,y-.005,z-.05)],.002,c+':fabric')
    hit((x,y,z),(.106,.106,.104))

def lounge():
    item('客厅 · 米色短绒地毯',3.8)
    box((4.03,1.761,.007),(1.835,1.951,.012),'#d9c7b2:fabric',.005)
    item('编织蒲团',1.3)
    cyl((4.38,2.114,.069),.193,.107,'#bc945c:fabric',rt=.198,n=40)
    for i in range(19):
        ring((4.38,2.114,.133-.018*(i/19)**4),.006+.0103*i,.006,['#c7a16c','#d4b37c'][i%2],n=40)
    for j in range(7):ring((4.38,2.114,.028+.014*j),.199,.008,'#b88e53',n=44)
    hanging_star(5.155,1.772,2.286)
    item('奶黄兔耳抱枕',.42)
    fur='#fff0cf:fabric'
    ball((3.138,3.307,.884),(.273,.221,.264),fur,n=24)
    for s in [-1,1]:
        ball((3.138+.07*s,3.308,1.055),(.094,.086,.23),fur,(.08,s*.253,0),n=20)
        ball((3.138+.047*s,3.204,.886),(.012,.011,.018),K)
        ball((3.138+.07*s,3.211,.856),(.029,.012,.016),'#e7b098')
    tube([(3.119,3.197,.864),(3.138,3.197,.854),(3.157,3.197,.864)],.0025,K)
    ball((3.138,3.194,.871),(.016,.009,.011),'#b77f6c')
    hit((3.138,3.307,.884),(.255,.219,.263))
