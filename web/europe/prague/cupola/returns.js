// Lower orders of the municipal belfry. The four returns are not
// interchangeable. The south side has the door, the north face meets
// the church attic and has two small oculi under the blind arch.
import {bell,seq,tau,lerp,medallion,wheel,white,deep,shade,stone,trim,dark} from './moulding.js'
import {portal} from './door.js'
import {arched} from './drum.js'
const {sin,cos,sqrt,PI,abs,max,min}=Math
const flank=[[0,4.635],[1.621,4.679],[1.906,4.763],[2.144,4.972],[2.544,5.041],
  [2.56,5.187],[3.05,5.189],[3.159,5.271],[3.479,5.275],[4.377,4.377]]
const street=[[0,4.89],[1.263,4.894],[1.963,5.062],[2.089,5.355],[2.697,5.352],
  [2.748,5.498],[3.289,5.502],[3.422,5.384],[4.521,4.521]]

export function course(g,f,poly,table,col){
  const curve=[...poly.slice(1).reverse().map(([x,z])=>[-x,z]),...poly]
  g.grid(curve.length-1,table.length-1,(u,v,i,j)=>{
    const [x,z]=curve[i], [y,dr]=table[j]
    return f(x*(1+dr/4.22),y,z+dr*(abs(x)===z?z/4.22:1))
  },col)
}
const run=(m,f,p,rows)=>course(m.stone,f,p,rows,(u,v,i,j)=>[shade,stone,trim,stone,stone,trim,stone,shade][j%8])
function step(m,f,x,y,z,w,dy,d,c=stone){
  const q=(a,b,t)=>f(x+a,y+b,z+t)
  m.stone.cornice(q,w,0,0,[[-dy,-d],[-dy,d],[dy,d],[dy,-d]],c)
  for(const a of [-w,w])m.stone.quad(q(a,-dy,-d),q(a,-dy,d),q(a,dy,d),q(a,dy,-d),c)
}
// Pairs of pilasters around the deep chamfers. Trace the sides of the
// outer order in a diagonal coordinate system. Width is half the
// distance from one tangency to the next.
function order(m,f,w,z,bottom,top,texture,capital){
  const shape=[[bottom-.08,.244],[bottom+.11,.247],[bottom+.202,.183],
    [bottom+.287,.156],[bottom+.341,.09],[bottom+.477,.068],[top-.54,.034],
    [top-.424,.161],[top-.278,.143],[top-.133,.231],[top,.23]]
  m.photo.grid(8,shape.length-1,(u,v,i,j)=>{
    const [y,d]=shape[j],x=(u-.5)*w*2
    return f(x,y,z+d+.049*(abs(x)>.31*w))
  },white,texture,(u,v,i,j)=>[.042+.913*u,(top-shape[j][0])/(top-bottom+.08)])
  for(const d of [-1,1]){
    const p=(x,y,r)=>f(x*d,y,r)
    m.stone.grid(1,shape.length-1,(u,v,i,j)=>p(w,shape[j][0],z+lerp(-.296,shape[j][1]+.052,u)),shade)
    for(const t of [.12,.899])m.stone.pipe(shape.map(([y,r])=>p(w*t,y,z+r+(t>.5?.057:.01))),.027,trim,4)
    if(!capital)continue
    m.photo.panel(p,w*.55,top-.69,top-.013,z+.274,w*.799,white,capital)
    for(const side of [-1,1]){
      const x=w*(.55+.281*side)
      const a=seq(12,t=>{
        const r=.111*(1-.88*t)
        return p(x+r*side*cos(tau*t*1.14),top-.254+r*sin(tau*t*1.14),z+.314)
      })
      m.stone.pipe(a,.035,stone,5)
    }
  }
  step(m,f,0,top-.033,z+.122,w+.021,.06,.211,trim)
}
function support(m,f,x,y,z,w){
  const d=(p,q,r)=>f(x+p,y+q,z+r)
  m.stone.cornice(d,w,0,0,[[0,-.067],[.058,.061],[.173,.116],[.221,.083],
    [.413,.242],[.509,.27],[.533,.321],[.609,.302],[.631,-.096]],stone)
  for(const l of [-1,1]){
    const r=.088
    m.stone.pipe(seq(10,t=>d(l*w,.393+r*sin(t*tau),.164+r*cos(t*tau))),.032,shade)
    m.stone.grid(1,3,(u,v,i,j)=>d(l*w,.54*v,.201*u*(.13+.87*v)),stone)
  }
}
function pediment(m,f){
  // Segmental crown above the middle order. The photographed hood is
  // concave in plan. The scrolls run up to the two pilasters at each end.
  const z=x=>4.555+.0491*x*x
  const arc=x=>38.937+2.979*(sqrt(max(0,1-(x/3.626)**2))-.136)/(1-.136)
  const pt=(x,y,r=0)=>f(x,y,z(x)+r)
  const sweep=u=>(u*2-1)*3.527
  m.photo.grid(28,9,(u,v)=>pt(sweep(u),42.129-3.722*v),white,'pediment',
    (u,v)=>[.049+u*.89,.024+.929*v])
  for(const y of [39.05,41.804]){
    m.stone.grid(28,1,(u,v)=>pt(sweep(u),y,-.441*v),shade)
  }
  const shape=[[-.17,.019],[-.157,.177],[-.051,.278],[.017,.452],[.094,.485],
    [.124,.577],[.236,.629],[.27,.472],[.329,.383],[.408,.407],[.462,.29],[.49,.05],[.49,-.161]]
  m.stone.grid(40,shape.length-1,(u,v,i,j)=>{
    const x=sweep(u),[dy,r]=shape[j]
    return pt(x,arc(x)+dy,r)
  },(u,v,i,j)=>[shade,stone,stone,shade,trim,stone,trim,stone,stone,trim,stone,shade,shade][j])
  for(const x of [-2.857,-2.07,-1.063,0,1.063,2.07,2.857]){
    support(m,f,x,arc(x)-.743,z(x)+.065,.111)
  }
  for(let i=-5;i<=5;i++){
    const x=.594*i
    support(m,f,x,38.062,z(x)+.137,.117)
  }
  m.photo.grid(11,3,(u,v)=>pt((u-.5)*2.67,43.294-1.268*v,.12),white,'canopy')
  for(let i=-2;i<=2;i++){
    const x=.436*i
    support(m,f,x,42.493,z(x)+.176,.128)
  }
}
function portholes(m,f){
  // The two north oculi are inset within a continuous blind arch.
  const y=43.309,z=4.12
  m.photo.panel(f,0,y,49.88,z,4.061,white,'return')
  for(const h of [44.717,47.516]){
    medallion(m.stone,f,0,h,z,.62,.458,[[1.27,-.032],[1.29,.055],[1.135,.094],[1.07,.082],[1.029,.147],[.918,.125],[.877,.009]],(u,v,i,j)=>j>4?shade:j===3?trim:stone,28)
    medallion(m.stone,f,0,h,z+.038,.58,.406,[[1,-.012],[.013,0]],0x232126,28)
    for(let i=-1;i<2;i++){
      const x=i*.225
      m.stone.pinch(f(x,h-.375,4.21),f(x,h+.375,4.21),.022,.02,deep)
    }
  }
  for(const d of [-1,1]){
    m.stone.pipe([f(0,44.201,4.612),f(d*1.289,43.6,4.652)],.134,trim,5)
    m.stone.pipe([f(0,44.008,4.528),f(d*1.187,43.446,4.567)],.091,shade,5)
  }
  step(m,f,0,43.438,4.389,1.448,.11,.25)
}
export function chamfer(m,i){
  const p=bell(i+.5),f=bell(i)
  order(m,p,1.172,5.992,43.256,50.535,'angle','scroll')
  m.photo.panel(p,0,51.649,53.39,6.159,1.995,white,'angel')
  for(const x of [-.922,-.537,.537,.922]){
    step(m,p,x,52.521,6.17,.074,.744,.062)
  }
  order(m,p,.581,4.705,56.822,63.15,'angle','scroll')
  // The central field sits behind the working gallery.
  for(const d of [-1,1]){
    m.photo.grid(5,4,(u,v)=>f(d*2.174*u,56.518-v*1.789,3.279+.211*max(0,(u-.78)/.22)),
      white,'face',(u,v)=>[.5+d*u*.413,.088+.519*v])
    m.photo.panel(p,d*.413,53.356,56.433,4.731,.802,0xe4dfce,'stone')
  }
  if(i===3)portholes(m,f)
}
function middle(m,i,f){
  course(m.stone,f,flank,[[28.821,-.761],[42.391,-.747]],shade)
  run(m,f,flank,[[28.982,-.586],[29.073,.249],[29.201,.127],[29.959,-.001],[30.045,.109],
    [30.119,.215],[30.311,.087],[30.373,.128],[30.422,.041]])
  const z=4.699
  arched(m,f,{photo:'nave',width:2.489,bottom:30.32,top:37.697,
    radius:1.143,sill:30.444,spring:34.903,rise:1.144,wall:z,back:4.1,tint:0xb5ac9f,
    relief:(x,y)=>abs(x)<1.362?.095:abs(x)<1.557?.192:abs(x)<2.061?.044:.28,
    sides:[1.143,1.24,1.37,1.495,1.567,1.64,1.832,2.01,2.213,2.49],
    rows:[37.697,37.42,36.95,36.755,36.53,35.611,35.03,34.897,34.58,34.426,33.721,31.163,30.45,30.32]})
  // In the east face a smaller light occupies part of the louvres.
  m.stone.pipe(seq(22,t=>f(1.266*cos(PI*t),34.886+1.243*sin(PI*t),4.834)),.057,trim,6)
  m.stone.pinch(f(0,30.404,4.157),f(0,35.999,4.157),.042,.048,dark)
  const levels=i===1?[31.575,33.972]:[31.899,34.358]
  for(const y of levels){
    m.stone.pinch(f(-1.141,y,4.165),f(1.143,y,4.165),.025,.031,dark)
  }
  for(const d of [-1,1]){
    const p=(x,y,r)=>f(d*x,y,r)
    m.photo.panel(p,2.945,30.36,37.792,5.203,1.076,white,'stone')
    m.stone.quad(p(3.44,30.06,5.208),p(3.44,37.8,5.208),p(4.423,37.8,4.423),p(4.423,30.06,4.423),stone)
    m.stone.cornice((x,y,r)=>p(x+1.342,y,r),.242,34.824,z,[[-.141,.076],[-.06,.215],[.096,.23],[.124,.04]],stone)
    for(const x of [2.628,3.28]){
      m.photo.lathe(p,x,5.124,[[30.151,.29],[30.409,.267],[30.497,.225],[37.187,.209],[37.267,.266],[37.604,.333]],white,9,'stone',(u,v)=>[u,1-v])
    }
    for(let a=0;a<5;a++){
      support(m,p,2.177+.316*a,37.438,5.109,.107)
    }
  }
  order(m,bell(i+.5),1.209,6.263,30.294,37.673,'angle','scroll')
  run(m,f,flank,[[37.495,-.214],[37.658,.112],[37.735,.151],[37.829,.232],
    [38.296,.171],[38.345,.364],[38.52,.45],[38.598,.69],[38.872,.716],
    [38.956,.789],[39.064,.867],[39.142,.855],[39.172,-.51]])
  run(m,f,flank,[[39.155,-.125],[41.58,-.076],[41.841,.017],[43.422,-.08]])
  order(m,bell(i+.5),1.237,6.279,39.098,41.966,'angel',null)
  pediment(m,f)
}

function streetOrder(m,f,i){
  // The tower projects through the adjacent street elevations. The
  // two small openings below the order occur on the exposed faces.
  run(m,f,street,[[17.956,-.207],[18.13,-.165],[18.237,.132],[18.516,.065],
    [18.578,.103],[18.697,.121],[18.757,.264],[18.821,.018]])
  course(m.stone,f,street,[[18.38,-.931],[28.746,-.929]],shade)
  m.photo.panel(f,0,18.689,21.543,4.877,3.813,white,'oculus')
  medallion(m.stone,f,0,19.66,4.897,.691,.693,[[1.13,-.026],[1.079,.071],[1.029,.064],[.97,.06],[.938,-.039]],
    (u,v,i,j)=>j===1?trim:j===2?stone:shade,30)
  m.stone.cornice(f,1.961,21.291,4.89,[[-.127,-.126],[-.073,.07],[.033,.246],[.097,.215],[.134,-.044]],shade)
  arched(m,f,{photo:'atticS',width:2.238,bottom:21.288,top:26.199,
    radius:1.061,sill:21.39,spring:24.608,rise:1.096,wall:4.913,back:4.368,tint:0xbbaa9e,
    relief:(x,y)=>abs(x)<1.289?.117:abs(x)<1.541?.099:abs(x)<1.954?.049:.236,
    sides:[1.061,1.132,1.192,1.262,1.324,1.442,1.517,1.808,1.951,2.037,2.122,2.238],
    rows:[26.199,26.01,25.865,25.277,24.631,24.537,24.47,24.332,21.89,21.47,21.33,21.288]})
  m.stone.pipe(seq(22,t=>f(1.192*cos(PI*t),24.608+1.176*sin(PI*t),5.018)),.047,stone,5)
  m.stone.pinch(f(0,21.384,4.438),f(0,25.68,4.438),.053,.043,0x422c24)
  for(let j=0;j<29;j++){
    const y=21.54+.143*j,w=1.061*sqrt(max(0,1-(max(0,y-24.615)/1.084)**2))
    if(w<.091)continue
    m.stone.quad(f(-w,y,4.426),f(w,y,4.426),f(w,y-.034,4.478),f(-w,y-.034,4.478),0x51423c)
  }
  for(const d of [-1,1]){
    const p=(x,y,r)=>f(d*x,y,r)
    m.photo.grid(3,5,(u,v)=>p(2.088+1.452*u,27.259-8.56*v,5.411+.123*u),white,'plainS')
    m.stone.quad(p(1.899,18.659,4.857),p(2.153,18.659,5.459),p(2.153,27.425,5.459),p(1.899,27.425,4.857),stone)
    m.stone.quad(p(3.458,18.577,5.49),p(4.495,18.577,4.495),p(4.495,27.493,4.495),p(3.458,27.493,5.49),stone)
    const a=(x,y,r)=>p(x+2.799,y,r)
    order(m,a,.664,5.45,18.779,27.118,'plainS','lowerCap')
    m.stone.cornice((x,y,r)=>p(x+1.216,y,r),.276,24.593,5.017,[[-.131,-.116],[-.087,.082],[.057,.113],[.094,-.071]],stone)
    for(const [dy,r,c] of [[.394,5.258,shade],[.23,5.393,trim],[.121,5.301,stone]]){
      m.stone.pipe(seq(7,t=>p(t*2.321,27.216-.792*t-dy,r)),.063,c,5)
    }
  }
  order(m,bell(i+.5),1.201,6.417,18.641,27.248,'pilasterS','lowerCap')
  course(m.stone,f,street,[[25.992,-.133],[27.221,-.132]],stone)
  run(m,f,street,[[27.053,-.227],[27.127,.151],[27.201,.203],[27.337,.113],
    [27.847,.067],[28.087,.117],[28.134,.246],[28.378,.323],[28.453,.471],
    [28.512,.476],[28.81,.658],[28.981,.679],[29.041,.445],[29.054,-.91]])
}
export function returns(m){
  for(let i=0;i<4;i++){
    const f=bell(i)
    middle(m,i,f)
    streetOrder(m,f,i)
  }
  portal(m)
}
