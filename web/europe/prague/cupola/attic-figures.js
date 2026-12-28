// The east attic of St Nicholas. A section is registered to the
// physical ray at each change of contour. Jewellery and hand-held
// objects are modelled independently so gaps remain open in profile.
import figures from './choir.json'
import {tau,lerp,seq,gilt,white} from './moulding.js'
const {sin,cos,PI,abs,pow,min,max}=Math
const rock=0x776656,dark=0x52473f,edge=0x968475,verdigris=0x63857e
const at=(q,x,y,z)=>[-559.205+.011*q.u+q.cos*z-q.sin*x,y,-162.183-q.u-q.sin*z-q.cos*x]
const local=k=>(x,y,d)=>at(figures[k],x,y,d)
function body(m,name){
  const q=figures[name],p=local(name),r=q.rings
  const tall=r.length>20
  const L=r.length-1,n=tall?14:7
  // Dome the nearly flat section across the shoulders. Each section
  // wraps to the rear surface along the same two silhouette edges.
  function skin(t,j,side){
    const [y,a,b,d,v]=r[j]
    const theta=PI*t
    const round=sin(theta)
    const nose=tall&&v<.16
    const folds=1+(nose?.031:.124)*sin(3*v+theta*9.2-.81*cos(theta*2+v*7))
      +.031*sin(theta*17-v*5)
    const off=side*d*round*folds
    const pos=lerp(a,b,.5-.5*cos(theta))
    return p(pos,y-min(d,side===1?.19:.05)*round*.278,q.d+off)
  }
  m.photo.grid(n,L,(u,v,i,j)=>skin(u,j,1),0xf1efed,name,(u,v,i,j)=>[u,r[j][4]])
  m.photo.grid(n,L,(u,v,i,j)=>skin(u,j,-1),0xc7c2b4,'choirFold',
    (u,v,i,j)=>[u,r[j][4]])
  for(const j of [0,L]){
    const [y,a,b,d]=r[j]
    const h=p((a+b)*.5,y+(j?-.025:.011),q.d)
    for(let k=0;k<n;k++)for(const side of [-1,1]){
      m.stone.tri(h,skin(k/n,j,side),skin((k+1)/n,j,side),rock)
    }
  }
}
function round(g,f,x,y,z,r,h,d,col,n=7){
  g.lathe(f,x,z,[[y-h,.083*r,.08*d],[y-h*.73,.726*r,.726*d],
    [y,r,d],[y+h*.73,.717*r,.717*d],[y+h,.063*r,.069*d]],col,n)
}
function bearing(m){
  const p=local('bookHolder'),g=m.stone
  // The lifted cover is partly hidden by a stone hand, not a graphic on the robe.
  g.pipe([p(-.334,45.413,.241),p(-.218,45.44,.05),p(-.158,45.382,.025)],.082,rock,7)
  g.pipe([p(-.354,44.818,.272),p(-.332,44.856,.112),p(-.187,45.15,.045)],.113,rock)
  const f=(x,y,d)=>p((x-.5)*.538,45.045+.405*y-.013*x,
    d+.298-.088*abs(2*x-1)+x*.044)
  m.photo.grid(6,2,(u,v)=>f(u,1-v,.095),0xe3d9ce,'choirBook')
  g.grid(6,1,(u,v)=>f(u,v,.028),dark)
  for(const h of [0,1]){
    g.grid(6,1,(u,v)=>f(u,h,.028+v*.067),edge)
    g.grid(1,1,(u,v)=>f(h,u,.028+v*.067),rock)
    g.pipe(seq(2,u=>f(u,h,.093)),.012,dark)
  }
  g.pinch(f(.5,0,.095),f(.5,1,.095),.007,.007,dark,5)
  // The right hand curves over the book. The other grips the metal cross.
  g.pipe([p(.294,45.104,.183),p(.248,45.183,.368),p(.19,45.2,.416)],.071,rock,6)
  round(g,p,.193,45.208,.424,.097,.075,.043,rock)
  for(let j=0;j<4;j++){
    const t=.182+.032*j
    g.pipe([p(t,45.217,.431),p(t-.091,45.238+j*.032,.438),
      p(t-.147,45.267+j*.038,.409)],.013,edge,5)
  }
  round(g,p,-.393,45.445,.284,.071,.096,.073,rock)
  const tr=(x,y)=>p(-.388-.018*(y-45.24)+x,y+.441*x,.332-.412*x)
  g.pinch(tr(0,43.467),tr(0,47.04),.022,.019,verdigris,7)
  g.pinch(tr(-.308,46.626),tr(.299,46.626),.019,.019,verdigris,7)
  for(const [x,h] of [[0,47.04],[.299,46.626],[-.308,46.626]]){
    const pt=tr(x,h)
    round(g,(a,y,b)=>[pt[0]+a,pt[1]+y,pt[2]+b],0,0,0,.044,.043,.044,verdigris)
  }
  for(let j=0;j<4;j++){
    const y=45.405+j*.033
    g.pipe([p(-.434,y,.326),p(-.411,y+.027,.364),p(-.364,y+.032,.35)],.015,edge,5)
  }
}
function crown(m){
  const p=local('starCrowned'),g=m.gold
  // Perspective gives an oval in V185. The projecting star tips, ring
  // and stalk are separate surfaces when viewed from the arcades.
  const face=(x,y,d)=>p(-.094+.923*x,y+45.913,-.104+.386*x+d)
  const ring=t=>face(.331*cos(t),.372*sin(t),0)
  g.pipe(seq(48,t=>ring(t*tau)),.009,0xb78647,5)
  g.pinch(face(0,.37,0),face(0,.145,0),.008,.008,dark,5)
  for(let i=0;i<12;i++){
    const a=i*tau/12,ox=.331*cos(a),oy=.372*sin(a)
    const tip=k=>{
      const b=a+tau*k/10,r=k%2?.024:.065
      return face(ox+r*cos(b),oy+r*sin(b),.004)
    }
    for(let j=0;j<10;j++){
      g.tri(tip(j),tip(j+1),face(ox,oy,.028),j%2?0xffe99a:gilt)
      g.tri(tip(j),tip(j+1),face(ox,oy,-.021),j%2?gilt:0xffdb69)
    }
  }
  // White blooms seen beside the halo in V185, G16 and S20.
  m.stone.pipe([p(-.121,44.979,.34),p(-.392,45.216,.369),p(-.675,45.406,.418),
    p(-.914,45.612,.482)],.011,verdigris,5)
  m.stone.pipe([p(-.638,45.392,.416),p(-.62,45.549,.396),p(-.737,45.619,.402)],.008,verdigris,5)
  m.stone.pipe([p(-.648,45.403,.422),p(-.713,45.354,.455),p(-.753,45.276,.479)],.01,verdigris,5)
  for(const [x,y,d,dx,dy] of [[-.907,45.611,.483,-.076,.04],[-.737,45.591,.413,.006,.064],[-.76,45.273,.483,-.033,-.041]]){
    for(let i=0;i<6;i++){
      const co=cos(tau*i/6),si=sin(tau*i/6)
      m.stone.grid(2,3,(u,t)=>{
        const r=(.045+.057*t)*t,w=(u-.5)*sin(.091+2.64*t)*.097
        return p(x+t*dx+co*r+si*w,y+t*dy+si*r-co*w,d+.03*t+.038*sin(t*PI))
      },i%2?0xf8f2e3:0xdde3e6)
    }
    round(g,p,x+dx,y+dy,d+.053,.024,.027,.024,gilt,6)
  }
  round(m.stone,p,-.4,45.224,.331,.108,.075,.067,rock)
  m.stone.pipe([p(-.359,45.179,.063),p(-.454,45.206,.23),p(-.392,45.214,.365)],.074,rock,6)
  for(let j=0;j<4;j++){
    const y=45.166+.026*j
    m.stone.pipe([p(-.36,y,.376),p(-.392,y+.019,.397),p(-.439,y+.021,.379)],.012,edge,4)
  }
}
function palm(m){
  const p=local('beard'),g=m.stone
  g.pipe([p(-.31,45.112,.192),p(-.44,44.981,.141),p(-.372,44.815,.061)],.047,rock)
  round(g,p,-.237,45.283,.16,.067,.055,.066,rock)
  for(let j=0;j<4;j++){
    const y=45.253+.028*j
    g.pipe([p(-.274,y,.196),p(-.193,y+.024,.181),p(-.141,y+.03,.159)],.012,edge,5)
  }
  // A diagonal edge and hilt are apparent in the side views.
  const sword=t=>p(.027+.338*t,45.042-1.442*t,.289-.14*t)
  g.pinch(sword(-.188),sword(.006),.045,.047,rock,7)
  g.pinch(sword(0),sword(.977),.051,.021,edge,6)
  g.pinch(p(-.101,45.031,.301),p(.192,45.094,.27),.023,.026,rock,6)
  round(g,p,.011,44.984,.297,.103,.089,.078,rock)
  g.pipe([p(.17,45.299,.142),p(.146,45.132,.247),p(.012,44.983,.281)],.071,rock,7)
  for(let j=0;j<4;j++)g.pinch(p(.061-.024*j,44.988,.35),
     p(.001-.021*j,44.901+.015*j,.334),.014,.01,edge,5)
}
export function atticFigures(m){
  for(const name of Object.keys(figures))body(m,name)
  // Plinths and independent foot returns. The central base is taller.
  for(const [j,k] of ['bookHolder','starCrowned','beard'].entries()){
    const p=local(k),top=[43.544,43.694,43.641][j]
    m.photo.lathe(p,0,0,[[43.4,.39,.315],[43.478,.395,.297],
      [top,.308,.265],[top+.019,.063,.05]],0xc9bca9,10,'choirFold')
    for(const side of [-1,1]){
      round(m.stone,p,side*.142,top+.054,.092,.102,.077,.184,rock)
    }
  }
  bearing(m)
  crown(m)
  palm(m)
}
