"""服饰、浴巾和带五金件的组合衣柜，长度单位为米。"""
from house import *

def jacket(x,y,z,length,color,angle=0,quilt=False,robe=False,short=False,lace=False,plain=False,packed=False):
    f=transform((x,y,z),(0,0,angle))
    piping='#494543:fabric' if quilt else '#aa9782:fabric' if not robe else '#9baaba:fabric'
    fine=quilt and color.startswith('#e4c397')
    step=.088 if fine else .146
    def body(t,a):
        width=.178+.025*t+.015*cos(t*6)
        if t<.12:width=.056+(width-.056)*t/.12
        puff=(.01 if fine else .019)*abs(sin((t-.12)*pi/step))**.7 if quilt else .003*sin(16*t+2*a)
        depth=(.055 if quilt else .041)+puff+.007*sin(9*a+3*t)
        if packed and quilt:depth*=.8
        return f(((width+puff)*cos(a),depth*sin(a),
                  -length*t+.011*sin(a*5)*t+(.012*cos(24*a)*t**9 if lace else 0)))
    rings=[[body(i/50,j*pi/20) for j in range(40)] for i in range(51)]
    loft(rings[::-1],color)
    for row in [rings[0],rings[-1]]:tube(row+[row[0]],.004,color)
    if quilt:
        for k in range(1,math.ceil(.88/step)):
            tube([body(.12+k*step,j*pi/20) for j in range(41)],.0017,color)
    # 袖口收窄，肩缝接到袖山。
    for s in [-1,1]:
        sleeve=[]
        for i in range(33):
            t=i/32
            # Raise the sleeve cap at the shoulder and let the forearm bend towards the front.
            r=(.06+(.009 if fine else .016)*abs(sin(t*(9 if fine else 6)*pi)) if quilt else .067-.014*t if short else .054-.015*t)
            r=(r+.003*sin(20*t)-.01*t**10)*min(1,.2+t*6)
            if packed:
                # 柜内袖管沿身侧收拢，袖口向前折，给内轨与背板留出空隙。
                sx=s*(.146+.041*sin(t*2.3)+.004*t)
                sy=.003+.011*t**2+.003*s*sin(6*t)
                r*=.69 if quilt else .77 if short else .85
            else:
                sx=s*(.152+.079*sin(t*2.43)+(.014 if short else 0)*t)
                sy=.013+.052*t**2+.008*s*sin(6*t)
            z=-.057-(.211 if short else min(.615,length*.82))*t
            sleeve.append([f((sx+r*cos(a),sy+r*(.97 if quilt else .75)*sin(a),
                              z-.012*s*cos(a)-.003*sin(3*a))) for a in (j*pi/10 for j in range(20))])
        loft(sleeve[::-1],color)
        mesh(sleeve[0],[(0,k,k+1) for k in range(1,19)],color)
        for row in (sleeve[-1],sleeve[-3]):
            tube(row+[row[0]],.004,color)
        if quilt:
            for row in sleeve[6::(4 if fine else 5)]:tube(row+[row[0]],.0022,color)
        if quilt and not fine and s>0:
            badge,offset=(.22,.005) if packed else (.274,.016)
            cyl(f((badge,offset,-.237)),.027,.006,'#33333a',(0,pi/2,angle))
            ring(f((badge+.004,offset,-.237)),.019,.002,'#b1a99b',(0,pi/2,angle))
        if plain or short or lace:continue
        # 翻领及嵌线口袋。
        points=[f((s*u,v,-h)) for u,v,h in [(.049,.004,-.016),(.107,.046,.071),(.072,.056,.089),(.092,.058,.109),(0,.057,.242)]]
        mesh(points,[(0,1,2),(0,2,4),(2,3,4)],color,False)
        tube(points,.0026,piping)
        tube([f((s*.076,.05,-length*.71)),f((s*.138,.036,-length*.62))],.004,piping)
    if lace:
        for j in range(36):
            tube([body(.986+.022*sin(k*pi/6),(j+k/6)*pi/18) for k in range(7)],.0025,'#fffcef:fabric',5)
    if plain or short or lace:
        tube([body(.027,k*pi/20) for k in range(41)],.006,color)
        hit(f((0,0,-length/2)),(.47,.09,length),(0,0,angle))
        return
    tube([body(j/38,pi/2) for j in range(8,39)],.003,piping)
    for j in range(4):ball(f((.012,.052,-length*(.36+j*.145))),.013,piping,n=10)
    if robe:
        tube([body(.422,j*pi/20) for j in range(41)],.012,piping)
        for s in [-1,1]:tube([f((.03,.058,-.42*length)),f((s*.036,.08,-.47*length)),f((s*.061,.063,-.71*length))],.013,piping)
    hit(f((0,0,-length/2)),(.48,.1,length),(0,0,angle))

def folded(x,y,z,c,angle=0,scale=1):
    # 领口、袖片和折回的底边均有厚度。
    f=transform((x,y,z),(0,0,angle))
    def at(u,v,h):return f((u*scale,v*scale,h*scale))
    rot=(0,0,angle)
    for i in range(2):
        box(at(0,0,.019+.034*i),(.32*scale,.276*scale,.038*scale),c,.017,rot)
    for s in [-1,1]:
        box(at(.124*s,.008,.074),(.056*scale,.203*scale,.019*scale),c,.009,(0,0,angle+s*.13))
    ball(at(0,.092,.073),(.109*scale,.068*scale,.007),'#615a54:fabric',rot)
    tube([at(.056*cos(i*pi/16),.092+.035*sin(i*pi/16),.076) for i in range(33)],.006,c)
    for i in range(2):ball(at(0,.027-i*.03,.075),.009,'#e6dfd1')
    tube([at(-.122,-.127,.066),at(.122,-.127,.066)],.0022,'#cfbaa1')
    hit(at(0,0,.041),(.32*scale,.276*scale,.082*scale),rot)

def towel(x,y,z,w,length,c,angle=0):
    # 横杆从两层之间穿过。织边分两条，不用封闭的圆筒。
    f=transform((x,y,z),(0,0,angle))
    rows=[]
    for i in range(41):
        a=pi*max(0,min(1,(i-16)/8))
        row=[]
        for j in range(23):
            u=j/22
            h=min(0,i-16)*length*.04+min(0,24-i)*length/16
            row.append(f(((u-.5)*w,.019*cos(a)+min(1,-h*5)*(.009*sin(32*u+h)+.006*cos(17*u)),
                          h+.019*sin(a)+.006*sin(19*u)*min(1,-h*4))))
        rows.append(row)
    mesh(sum(rows,[]),[(j,j+1,j+24,j+23) for j in range(920) if j%23<22],c)
    for i in [0,38,39,40]:tube(rows[i],.003,'#cab99d:fabric' if i!=40 else c)
    hit(f((0,0,-length*.5)),(w,.045,length),(0,0,angle))

def wardrobe():
    room('休闲阳台')
    cream='#f5f2eb:wood';oak='#cfac86:wood';steel='#b7b3a8:metal'
    item('阳台衣柜')
    box((2.002,-4.14,1.33),(.032,1.16,2.626),oak,.005)
    for y in [-3.572,-4.708]:
        box((2.263,y,1.335),(.536,.024,2.64),cream,.004)
    for z in [.079,1.09,2.17,2.64]:
        box((2.257,-4.14,z),(.524,1.132,.03),cream,.005)
    box((2.235,-4.14,.043),(.461,1.068,.086),oak)
    rail_x=2.273  # 背板内沿 2.018，内侧推拉门背面 2.5275
    for z in [1.032,2.087]:rod((rail_x,-3.581,z),(rail_x,-4.7,z),.012,steel)
    for z in [.091,2.158]:
        for i in range(2):box((2.54+i*.038,-4.14,z),(.034,1.136,.016),steel,.003)
    def front(x,y,z,w,h):
        box((x,y,z),(.025,w,h),cream,.005)
        for i in range(int((h-.078)/.026)):
            box((x+.012,y,z-h*.5+.052+.026*i),(.003,w-.064,.0028),'#cfc7b9')
        for edge in [-1,1]:
            box((x+.014,y+edge*(w*.5-.022),z),(.005,.039,h-.011),cream,.002)
    for i in range(2):
        y=-3.858-i*.564
        x=2.54+.038*i
        panel('阳台衣柜门 '+str(i+1),'阳台衣柜',slide=(0,-.558*(-1)**i,0),interlock='阳台衣柜门 '+str(2-i))
        front(x,y,1.125,.562,2.049)
    for i in range(4):
        y=-3.717-.282*i
        sign=(-1)**i
        panel('衣柜顶门 '+str(i+1),'阳台衣柜',(2.586,y+.14*sign,0),sign*1.48)
        front(2.57,y,2.404,.279,.437)
        cy=y-.094*sign
        for z in [2.287,2.384]:rod((2.58,cy,z),(2.615,cy,z),.005,steel)
        rod((2.615,cy,2.287),(2.615,cy,2.384),.006,steel)
    colors=['#c5a28b','#7b9893','#eee6db','#565561','#b1795f','#7388a0','#f1d6ab','#353749']
    for row,z in enumerate([1.032,2.087]):
        for i,color in enumerate(colors):
            yy=-3.664-.136*i+.002*sin(i*3.2+row*2.1)
            tone=(['#d8ada1','#e7cda9','#e1d1bb','#52444a','#75564a','#513f39','#d2b780','#292736'],
                  ['#494248','#f5e4d7','#e4c4b4','#37333e','#e9dfd5','#bca59a','#454651','#343844'])[row][i]
            label=(['藕粉','浅杏','米白','深咖','棕色','胡桃色','奶黄','藏青'],
                   ['灰紫','云白','粉杏','墨黑','米白','燕麦','深灰','藏青'])[row][i]
            item('衣柜 · '+label+['外套','上衣'][row],.56 if not row else .32)
            tube([(rail_x+.024*cos(j*pi/10),yy,z-.009+.024*sin(j*pi/10)) for j in range(16)]+[(rail_x,yy,z-.096)],.003,steel)
            tube([(rail_x-.168,yy,z-.199),(rail_x,yy,z-.095),(rail_x+.168,yy,z-.199)],.007,oak)
            length=([.68,.766,.704,.795,.754,.813,.76,.78],[.59,.616,.617,.632,.603,.618,.622,.613])[row][i]
            jacket(rail_x,yy,z-.088,length,tone+':fabric',quilt=not row and i in [0,2,6],short=bool(row and i in (1,4)),plain=bool(row and i%3),packed=True)
    for i in range(6):
        item('衣柜 · 折叠上衣 '+str(i+1),.29)
        folded(2.363,-3.78-.36*(i//2),2.186+.086*(i%2),colors[i]+':fabric',-pi/2)
    for i in range(2):
        item('亚麻收纳箱 '+str(i+1),1.26)
        x,y=2.276,-3.778-i*.36
        c=['#7a828c:fabric','#ba9774:fabric'][i]
        box((x,y,1.116),(.313,.282,.022),c,.006)
        for a in (-1,1):
            box((x+a*.151,y,1.199),(.012,.282,.186),c,.004)
            box((x,y+a*.135,1.199),(.301,.012,.186),c,.004)
        for j in range(3):
            ball((x+.02*sin(j*4),y+.014*j,1.164+.054*j),(.265,.209,.088),['#827471:fabric','#584941:fabric','#eee3d0:fabric'][j],(.12,-.04,.08*j))
        hit((x,y,1.199),(.313,.282,.186))
        box((x+.158,y,1.209),(.006,.103,.055),steel,.003)
        box((x+.162,y,1.209),(.003,.087,.038),'#fff8e5')
        for k in range(2):box((x+.164,y,1.202+.012*k),(.002,.055-.016*k,.003),'#796256')


def gathered(x,y,z,width,depth,height,col,phase=0,base=.88):
    # A compressible woven or paper bag. Vary the rim height and pull the sides inward.
    def edge(i,j):
        t=j/12
        a=i*pi/24
        u,v=cos(a),sin(a)
        k=(abs(u)**6+abs(v)**6)**(-1/6)
        w=base+(1-base)*t+.026*sin(7*a+t*4+phase)+.012*cos(15*a+phase)
        return (x+width*.5*k*u*w,y+depth*.5*k*v*w,z+t*height+.014*t*t*sin(5*a+phase))
    loft([[edge(i,j) for i in range(48)] for j in range(13)],col)
    box((x,y,z+.006),(width*base*.94,depth*base*.94,.012),col,.005)
    tube([edge(i,12) for i in range(49)],.004,col,6)
    hit((x,y,z+.009),(width*base,depth*base,.018))
    for q in (-1,1):
        hit((x+q*width*.47,y,z+height*.5),(.012,depth*.94,height))
        hit((x,y+q*depth*.47,z+height*.5),(width*.94,.012,height))

def bundle(x,y,z,w,d,h,c,phase=0):
    from bedroom import rumpled,sewn
    fn=rumpled((x,y,z+.52*h),(w,d,h),phase+.9,.4,.159*sin(phase))
    mesh(*sewn(22,23,fn),c)
    for t in [-.97,.97]:tube([fn(k/9-1,t,1) for k in range(19)],.003,c,6)
    hit((x,y,z+h*.48),(.91*w,.87*d,h*.9))
