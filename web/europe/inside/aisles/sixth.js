// Sant'Agata (V06) and the Crocifisso di San Carlo (V34).
// Darafsh 165 and 105, 27 June 2016. Coordinates U,Y,D follow altars.js.
// Each gate uses its own observed bays, crest, rail and stand arrangement.
import {candles,footprint} from './access.js'

const brass=0xc2a55f,black=0x262220,dark=0x171717
const both=[-1,1],pi=Math.PI
const mix=(x,y,f)=>x+(y-x)*f
const line=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

function spindle(a,key,u,d,profile,tint=black,sides=7){
  const [x,,z]=a.point(u,0,d)
  a.k.lathe(key,x,z,profile,sides,tint)
}

function gate(a,front,centre,span,count){
  const {n,width,bead}=a,carlo=n===34
  const u=i=>centre+span*(i/count-.5)
  const low=carlo?.339:.145,rail=carlo?.487:.242,cap=carlo?1.032:.761
  const iron=(points,r=.008)=>bead(points,r,black,'iron',4)
  // Outer picket tips and tall gate posts have distinct profiles. The
  // frame behind the gilded central crest has five lighter verticals.
  const upright=(x,d,major,gilt=false)=>{
    const tip=carlo?1.265:.968, peak=carlo?1.402:1.121
    const rod=(h,H,r)=>bead([[x,h,d],[x,H,d]],r,gilt?brass:black,gilt?'gold':'iron',4)
    if(major)spindle(a,'iron',x,d,[
      [.012,.045],[low-.025,.045],[low,.029],[rail+.023,.024],
      [rail+.05,.016],[cap-.046,.016],[cap-.024,.029],[cap+.027,.026],
      [cap+.046,.016],[peak-.116,.014],[peak-.089,.024],
      [peak-.075,.012],[peak,.002]])
    else {
      rod(.032,tip,.009)
      for(const y of [rail,cap,tip-.03])rod(y-.012,y+.012,.016)
    }
  }
  for(const y of [low,rail,cap]){
    width(u(0),u(count),y-.012,y+.012,front-.019,front+.02,black,'iron')
    for(const side of both){
      const x=u(side<0?0:count)
      width(x-.012,x+.012,y-.011,y+.011,1.36,front,black,'iron')
    }
  }
  for(let i=0;i<=count;i++){
    const x=u(i),middle=Math.abs(i-count*.5)===4
    upright(x,front,middle||i===count||i===0,carlo&&Math.abs(i-count*.5)<=2)
    if(middle||i===count||i===0){
      const h=carlo?1.356:1.063
      width(x-.045,x+.045,h-.008,h+.008,front-.01,front+.01,black,'iron')
      if(!carlo)width(x-.046,x+.046,.017,.163,front-.039,5.326,black,'iron')
    }
    if(i===count)break
    const p=(f,y)=>[u(i+f),y,front]
    // Curved pairs meeting in a point, open spaces between the bars.
    iron([p(0,cap+.124),p(.18,cap+.059),p(.5,cap+.016),
          p(.82,cap+.059),p(1,cap+.124)],.009)
    if(carlo){
      iron([p(0,rail+.127),p(.22,rail+.06),p(.5,rail+.021),
            p(.78,rail+.06),p(1,rail+.127)])
      iron([p(0,low),p(.18,low+.052),p(.5,low+.091),
            p(.82,low+.052),p(1,low)])
      iron([p(0,rail),p(.5,rail-.052),p(1,rail)])
    }else{
      for(const side of both)iron([p(0,side<0?low:rail),p(.5,.182),p(1,side<0?low:rail)],.007)
    }
  }
  // The returns turn back to the plinth, not across the marble course.
  for(const side of both){
    const x=u(side<0?0:count),m=carlo?16:22
    for(let j=0;j<m;j++)upright(x,mix(1.36,front,j/m),j===0)
  }
}

function crest(a,u,d,bright){
  const {bead,width}=a
  const c=bright?0xf3d38a:black,key=bright?'gold':'iron'
  const iron=(p,r=.011)=>bead(p,r,black,'iron',5)
  // Three finials with an open, pointed central leaf. Only the middle
  // leaf has the gilded cross. The two side crests remain dark.
  for(const side of both){
    const x=u+.442*side
    iron([[x,1.041,d],[x,1.264,d],[u+side*.32,1.358,d],[u,1.457,d]],.015)
    iron([[x,1.23,d],[x,1.411,d]])
    iron([[x-.042,1.369,d],[x+.042,1.369,d]])
    iron([[u,1.457,d],[u+side*.261,1.402,d],[u+side*.361,1.324,d],[x,1.129,d]],.009)
    for(const y of [1.092,1.183]){
      iron(line(10,t=>[u+side*(.216+.113*Math.sin(t*2*pi)),y+.162*t,d]))
    }
    bead(line(12,t=>[u+side*.099*Math.sin(pi*t),1.078+.359*t,d+.032]),.013,c,key,6)
    for(let j=0;j<4;j++){
      const f=(j+.6)/4,x=u+side*f*.314,y=1.473-f*.083
      iron([[x,y-.023,d],[x,y+.018,d]],.016)
      iron([[x-.019,y+.007,d],[x+.019,y+.007,d]],.008)
    }
  }
  iron([[u,1.422,d],[u,1.601,d]],.014)
  iron([[u-.051,1.551,d],[u+.051,1.551,d]],.014)
  if(bright){
    width(u-.016,u+.016,1.149,1.362,d+.027,d+.061,c,'gold')
    width(u-.075,u+.075,1.269,1.298,d+.024,d+.065,c,'gold')
    for(let i=0;i<16;i++){
      const t=i*pi/8,x=u+.073*Math.cos(t),y=1.263+.107*Math.sin(t)
      bead([[x,y-.014,d+.047],[x,y+.014,d+.047]],.018,c,'gold',5)
    }
  }
}

function barrier(a){
  const {bead}=a
  // Stanchion tops and eight rope positions measured in 105. Sag is a
  // catenary, checked at seven additional positions in pavement/aisles.py.
  const depth=footprint[34][1],left=-1.804,right=2.269
  const height=u=>.460283+6.142679*(Math.cosh((u-.300102)/6.142679)-1)
  const point=u=>[u,height(u),depth]
  bead(line(36,t=>point(mix(left,right,t))),.014,0xa51325,'dusk',8)
  for(const side of both){
    const u=side<0?left:right,y=height(u)
    spindle(a,'gold',u,depth,[[0,.115],[.021,.115],[.046,.065],[.061,.022],
      [y-.035,.018],[y-.012,.025],[y+.023,.019],[y+.036,.038],[y+.047,.033]],brass,10)
    bead([point(u),point(u-.089*side)],.018,0xe9ce82,'gold',8)
  }
}

function cabinet(a){
  const {width,k,point}=a
  const l=-.268,r=.218,b=.951,t=1.304,d=3.30
  const sample=(p,s,v,gain=1.68)=>[...p,(8+s*273)/832,1-(215-v*207)/486,gain]
  const frame=(s,S,v,V,z)=>k.grid('agataCase',1,1,(x,y)=>{
    const m=mix(s,S,x),n=mix(v,V,y)
    return sample(point(mix(l,r,m),mix(b,t,n),z),m,n)
  })
  // The projecting lip, four separate frame strips, dark backing and
  // glazed opening share the case aperture of Darafsh's photograph.
  width(l,r,b,t,2.992,3.036,dark,'iron')
  for(const x of [l+.016,r-.016])width(x-.016,x+.016,b,t,3.026,d-.004,0xbb7434,'gold')
  for(const y of [b,t-.025])width(l,r,y,y+.025,3.026,d-.004,0xbb7434,'gold')
  frame(0,.092,0,1,d)
  frame(.908,1,0,1,d)
  frame(.092,.908,0,.104,d)
  frame(.092,.908,.912,1,d)
  k.quad('caseGlass',point(l+.032,b+.029,d-.008),point(r-.032,b+.029,d-.008),
    point(r-.032,t-.028,d-.008),point(l+.032,t-.028,d-.008))
  const centre=-.025,z=3.147
  const profile=[[.982,.129],[.995,.132],[1.009,.124],[1.17,.124],
    [1.201,.129],[1.216,.119],[1.232,.034],[1.243,.009]]
  // Texture only the part facing the lens. The unseen half is brass.
  for(const side of both)k.grid(side>0?'agataCase':'gold',20,profile.length-1,(s,v)=>{
    const [y,radius]=profile[Math.round(v*(profile.length-1))]
    const theta=pi*(s-.5)
    const x=centre+side*radius*Math.sin(theta)
    const p=point(x,y,z+side*radius*Math.cos(theta))
    return side>0?sample(p,(x-l)/(r-l),(y-b)/(t-b),2.36):[...p,s,v,.91]
  },side>0?0xffffff:brass)
  // A single unobstructed length between two iron finials.
  width(-.864,.811,.854,.952,3.147,3.47,0xd6cba9,'dusk')
  k.grid('agataCase',1,1,(u,v)=>[...point(mix(-.478,.418,u),mix(.859,.949,v),3.477),
    (8+510*u)/832,1-(281-50*v)/486,1.82])
  k.grid('agataCase',1,1,(u,v)=>[...point(mix(-.768,.642,u),mix(.232,.518,v),3.474),
    (8+819*u)/832,(8+181*v)/486,1.53])
}

function mensa(a){
  const {width,base,bead,n}=a,agata=n===6
  const d=agata?3.46:2.98,top=agata?.831:.888
  const ivory=0xf4e6c7
  // The visible edge of Carlo's pale step spans 429–980 px of the
  // 1420-wide study. Its thin front lip meets the feet of the flowers.
  if(agata)base(1.99,.005,.103,d+.21,0xae987d)
  else {
    base(1.99,.005,.084,d+.21,0xae987d)
    width(-1.232,1.232,.084,.103,1.125,d+.213,0xb1ab97,'dusk')
  }
  width(-.829,.805,.103,top,1.473,d,agata?0xd5b278:0xa9a48f,'dusk')
  for(const side of both){
    const x=side*.784-.014
    width(x-.045,x+.045,.104,top,d,d+.03,0xcdb58b,'gold')
  }
  width(-.817,.806,.166,.211,d,d+.031,0xdaae72,'gold')
  width(-.898,.851,top-.035,top+.025,1.423,d+.038,agata?ivory:0xcac6ab,'dusk')
  if(agata){
    cabinet(a)
  }else {
    // Recessed pale panel immediately behind the centre bars.
    width(-.736,.711,.207,.771,d+.012,d+.027,0xc5af84,'gold')
    width(-.711,.686,.233,.746,d+.026,d+.031,0x9b8e6c,'dusk')
    for(let i=0;i<32;i++){
      const x=-.88+.054*i
      bead([[x,top-.022,d+.047],[x+.027,top-.054,d+.047],[x+.054,top-.022,d+.047]],
        .009,ivory,'dusk',5)
    }
  }
}

function agataStand({k,point,width}){
  const front=.574,back=.737
  for(const [x,w,D] of candles[6]){
    const xx=x-w/2,X=x+w/2
    for(const t of both){
      const u=x+t*(w/2-.046)
      width(u-.022,u+.022,.017,front,D-.07,D-.028,brass,'gold')
      width(u-.021,u+.021,.019,back-.02,D-.65,D-.612,brass,'gold')
    }
    width(xx,X,.123,.141,D-.062,D-.039,brass,'gold')
    width(xx,X,front-.163,front-.01,D-.666,D,brass,'gold')
    const sloped=(u,f)=>point(u,mix(front,back,f),D-.627*f)
    // Four rows in Darafsh 165, one unmistakable burning votive.
    k.quad('gold',sloped(xx,0),sloped(X,0),sloped(X,1),sloped(xx,1),0xaa8647)
    for(let j=0;j<4;j++)for(let i=0;i<18;i++){
      const [tx,y,tz]=sloped(mix(xx,X,(i+.5)/18),(j+.5)/4)
      k.lathe('gold',tx,tz,[[y-.019,.022],[y+.019,.022],[y+.022,.002]],5,0x74402a)
      if(i===14&&j===2)k.lathe('lit',tx,tz,[[y+.021,.012],[y+.059,.001]],6,0xffd083)
    }
    for(const u of [xx,X])k.rib('gold',[sloped(u,0),sloped(u,1)],.026,brass,5)
    width(xx,X,front-.013,back+.001,D-.651,D-.606,brass,'gold')
  }
}

function carloStands(a){
  // In 105 the backs of the two votive stands face one another.
  for(const [u,w,d] of candles[34]){
    const s=Math.sign(u),near=u-s*w/2,far=u+s*w/2
    const {width}=a
    const foot=d-1.28
    for(const x of [near,far])for(const z of [foot+.038,d-.038])
      width(x-.017,x+.017,.012,.55,z-.019,z+.019,brass,'gold')
    width(u-w/2,u+w/2,.463,.539,foot,d,brass,'gold')
    width(near-.018,near+.018,.486,.765,foot,d,0xb99a4d,'gold')
    for(let j=0;j<5;j++){
      const f=(j+.5)/5,x=mix(near,far,f),h=.754-.208*f
      width(x-w*.101,x+w*.101,.534,h,foot,d,0xa38141,'gold')
    }
  }
  // The hot points are visible on the left only. The opposite tray is
  // seen from the back. Keep it unlit, with no reflected second row.
  for(const [f,z] of [[.035,4.69],[.035,4.81],[.035,4.94],[.122,4.94],
      [.365,4.706],[.574,4.479],[.861,4.247],[.603,5.272],[.659,5.272]]){
    const x=-1.866-.654*f,h=.754-.208*f
    spindle(a,'gold',x,z,[[h-.024,.024],[h+.009,.024],[h+.012,.002]],0x8e4421,6)
    spindle(a,'lit',x,z,[[h+.011,.009],[h+.041,.002]],0xffce70,5)
  }
}

function flowers(a){
  // In 105 two small sprays project above the lower tracery. Preserve
  // that asymmetric silhouette. The vessels below it are partly hidden.
  for(const [u,scale] of [[-.207,1],[.241,.88]]){
    const d=3.122
    spindle(a,'gold',u,d,[[.103,.051],[.12,.054],[.233,.071],[.241,.081]],0xb69558,8)
    for(const [shift,t] of [[-.105,.377],[.021,.452],[.094,.403]]){
      const y=t*scale
      a.bead([[u,.206,d],[u+shift*.51,y-.069,d+.036],[u+shift,y,d]],.006,0x36532a,'dusk',4)
      a.bead([[u,y-.113,d],[u+shift*.76,y-.075,d+.018],[u+shift*1.31,y-.052,d]],
        [.005,.026,.003],0x285129,'dusk',5)
      spindle(a,'dusk',u+shift,d,[[y-.029,.009],[y+.002,.027],[y+.031,.006]],0xeedcad,6)
    }
  }
}

export function sixthScreen(a){
  const {width,n}=a
  const agata=n===6
  if(agata){
    // The bottom black rosette disappears below the dark step.
    width(-1.982,1.682,0,.082,1.188,footprint[6][1],0x362a25,'dusk')
    width(-1.756,1.607,.082,.139,1.19,5.114,0xa38e72)
    width(-1.765,1.615,.112,.143,5.106,5.124,0x78654d,'dusk')
    gate(a,4.93,-.027,3.236,32)
    agataStand(a)
    // Narrow collection box at the right of the opening.
    width(.466,.61,.016,.68,5.226,5.454,0xae8749,'gold')
    width(.447,.629,0,.052,5.205,5.473,brass,'gold')
    width(.441,.634,.627,.703,5.199,5.477,brass,'gold')
    width(.492,.572,.703,.706,5.297,5.321,dark,'iron')
  }else{
    const d=3.678
    gate(a,d,.076,5.174,48)
    // Dark inset panels behind the pair of outer crests in 105.
    for(const side of both){
      const x=side*2.279
      width(x-.702,x+.702,.843,1.492,1.171,1.209,0x27252a,'dusk')
    }
    width(-.896,.851,.896,1.435,1.18,1.202,0x292728,'dusk')
    for(const j of [-1,0,1])crest(a,.076+j*1.503,d,j===0)
    carloStands(a)
    flowers(a)
    barrier(a)
  }
  mensa(a)
}
