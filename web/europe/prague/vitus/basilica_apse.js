// The cadastral east wall ends in a chord. Restore the round projection
// measured in the 2023 IPR mesh (vitus_apse.py) and the three-sided chapel.
// All y coordinates use the municipal datum, as do the parent roof faces.
import {frame,lerp,mix} from './mesh.js'
const X=-620.674,Z=-532.219
const axis=Math.atan2(3.3,8.55)
const arc=1.392
const shell=(t,y,r=4.403+.00457*Math.max(0,80-y))=>[
  X+Math.cos(t-axis)*r,y,Z+Math.sin(t-axis)*r]
const uv=(x,y)=>[x/712,y/856]
const key='apseBlocks'
const corners=[[-617.45,-529.30],[-614.55,-528.25],[-613.60,-525.80],[-614.70,-523.75]]
const screens=corners.slice(1).map((p,i)=>frame(corners[i],p))
const gable=[[-621.60,-537.35],[-618.30,-528.8]]
const joins=(v,w)=>Math.abs(v[0]-w[0])<.012&&Math.abs(v[2]-w[1])<.012
export function apseFace(material,t){
  if(material==='wall6')return t.every(p=>joins(p,[-614.45,-522.75])||corners.some(c=>joins(p,c)))
  if(material==='wall5')return t.every(p=>joins(p,[-614.45,-522.75])||joins(p,[-621.6,-520]))
  return material==='wall4'&&t.every(p=>gable.some(c=>joins(p,c))||joins(p,[-619.8,-532.7]))
}

// Measured outside edge of the high terrace on Jiřská. The coarse
// triangulation otherwise stretches this two-metre rise over the roadway.
const lip=frame([-614.68,-523.69],[-606.42,-530.39])
const terrace=[[.015,-.247],[11.197,-.247],[15.51,-12.29],[12.758,-12.35],
  [10.921,-12.914],[3.302,-14.88],[-.248,-9.308],[.441,-5.946],[1.84,-1.38]]
const stage=(x,z)=>70.639+.00487*(z+524)
const projection=(x,z,f=lip)=>[(x-f.a[0])*f.dx+(z-f.a[1])*f.dz,(z-f.a[1])*f.dx-(x-f.a[0])*f.dz]
function inCourt(u,d){
  let inner=false
  for(let j=0,i=terrace.length-1;j<terrace.length;i=j++){
    const [a,b]=terrace[i],[c,e]=terrace[j]
    if((b<d)!==(e<d)&&u<a+(c-a)*(d-b)/(e-b))inner=!inner
  }
  return inner
}
export function apseStep(x,z){
  if(x< -621.8||x> -605.4||z< -542.4||z> -523.4||apseBarrier(x,z))return null
  const [u,d]=projection(x,z)
  if(!inCourt(u,d))return null
  return stage(x,z)
}
function retainingWall(b){
  const wall=lip
  // A single fan with the exact same perimeter as the walk test.
  for(let i=0;i<terrace.length;i++){
    const pts=[[7.216,-6.856],terrace[i],terrace[(i+1)%terrace.length]].map(([u,d])=>{
      const [x,z]=wall.plan(u,d)
      return [x,stage(x,z),z]
    })
    b.face('apsePaving',...pts,null,.703,pts.map(([x,,z])=>[(x+622)/16.87,(z+542)/18.55]))
  }
  const length=11.24
  b.prism('joints',wall,0,length,68.02,70.661,-.422,.052,.74)
  for(let i=0;i<4;i++){
    const u0=i*length/4,u1=(i+1)*length/4
    b.grid(key,1,1,(u,v)=>wall(mix(u0,u1,u),70.662-.182*v,.065),
      (u,v)=>uv(292+386*u,723+23*v),.876)
    for(let j=0;j<6;j++){
      const y=70.483-j*.404
      b.grid(key,1,1,(u,v)=>wall(mix(u0,u1,u),y-.403*v,.054),
        (u,v)=>uv(289+395*(j%2?1-u:u),j===0?746+92*v:782+56*v),.923)
    }
  }
  // Flat rail on square posts, not the balustrade of the palace.
  b.prism('patina',wall,.021,length,70.782,70.881,-.337,-.226,.73)
  for(let j=0;j<=10;j++){
    const u=.18+j*1.082
    b.prism('patina',wall,u-.043,u+.043,70.647,70.801,-.317,-.241,.67)
  }
}

const stair=frame([-614.52,-528.093],[-613.416,-529.378])
function stairScreen(b){
  const f=stair
  const high=u=>75.654-1.342*u
  const corner=(u,v,d)=>f(u*f.w,mix(70.473,high(u),v),d)
  b.grid(key,4,4,(u,v)=>corner(u,v,0),(u,v)=>uv(273+121*u,677-255*v),1.04)
  b.grid(key,4,4,(u,v)=>corner(u,v,-.578),(u,v)=>uv(273+121*u,677-255*v),.94)
  b.grid('joints',1,1,(u,v)=>corner(u,1,-v*.578),null,.79)
  b.grid(key,1,1,(u,v)=>corner(1,v,-u*.578),(u,v)=>uv(367+31*u,677-241*v),.923)
  for(const d of [.012,-.592]){
    b.line('joints',corner(0,1,d),corner(1,1,d),.033,5,.421)
    b.line('joints',corner(1,.021,d),corner(1,1,d),.022,5,.441)
  }
  b.prism('patina',f,f.w-.218,f.w+.095,74.252,74.303,-.65,.091,.67)
  b.grid(key,1,1,(u,v)=>f(f.w+.116+(v-1)*.071,74.062+.201*v,-.643+.749*u),
    (u,v)=>uv(358+37*u,670-43*v),.691)
  b.prism('patina',f,f.w-.265,f.w+.102,70.651,70.916,-.653,.112,.61)
}

export function apseBarrier(x,z){
  if(x< -622.05||x> -605.3||z< -537.3||z> -523.3)return false
  const [u,d]=projection(x,z)
  if(u>-.262&&u<11.481&&d>-.594&&d<.263)return true
  const [s,t]=projection(x,z,stair)
  if(s>-.228&&s<stair.w+.213&&t>-.826&&t<.237)return true
  if((x-X)**2+(z-Z)**2<4.675**2)return true
  for(const f of screens){
    const a=(x-f.a[0])*f.dx+(z-f.a[1])*f.dz
    const d=(x-f.a[0])*f.dz-(z-f.a[1])*f.dx
    if(a>-.27&&a<f.w+.27&&d>-.45&&d<.27)return true
  }
  return false
}
export function apseHeight(x,z){
  const r=Math.hypot(x-X,z-Z)
  if(r>4.65||(x-X)*Math.cos(axis)-(z-Z)*Math.sin(axis)<.5)return null
  return 84.619-.83*r
}

function panels(b,a,c,y,h){
  const n=Math.max(1,Math.round((c-a)/.264))
  for(let i=0;i<n;i++){
    const stop=u=>mix(a,c,(i+u)/n)
    b.grid(key,8,10,(u,v)=>shell(stop(u),mix(y,h,v)),
      (u,v)=>uv(4+119*(i%2?u:1-u),706-Math.abs(702-(79.58-mix(y,h,v))*96)),i%2?1.14:1.09)
  }
}

function window(b,t){
  const arcR=.575,base=75.454,top=78.592-arcR,r=4.406
  const size=.132,angle=(u,w=1)=>t-size*w*Math.cos(Math.PI*u)
  const spring=(u,w=1)=>top+arcR*w*Math.sin(Math.PI*u)
  // Deep splayed voussoirs, jambs and a slightly pitched sill. The back
  // pane and the outer rim have different widths in E18.
  b.grid(key,16,1,(u,v)=>shell(angle(u),mix(spring(u),79.584,v)),
    (u,v)=>uv(4+119*(1-Math.cos(Math.PI*u))*.5,5+(79.584-mix(spring(u),79.584,v))*95),1.14)
  b.grid(key,16,1,(u,v)=>shell(angle(u,1-.41*v),spring(u,1-.41*v),r-.435*v),
    (u,v)=>uv(519+64*v,241+117*u),(u,v)=>.394-.175*v)
  for(let i=0;i<15;i++){
    const a=(i+.5)/15
    b.line('patina',shell(angle(a),spring(a),r+.011),
      shell(angle(a,1.377),spring(a,1.377),r+.011),.005,4,.97)
  }
  for(const side of [-1,1])b.grid(key,1,1,(u,v)=>shell(
    t+side*size*(1-.41*u),mix(base+.09*u,top,v),r-.435*u),
    (u,v)=>uv(44+47*u,373-258*v),(u,v)=>(side>0?.87:.61)-.253*u)
  b.grid('joints',16,1,(u,v)=>shell(angle(u,1-.41*v),base+.09*v,r+.03-.47*v),null,.38)
  b.grid(key,16,1,(u,v)=>shell(angle(u,.59),mix(base+.09,spring(u,.59),v),r-.435),
    (u,v)=>uv(181.5-21.4*Math.cos(Math.PI*u),184-v*(161+20*Math.sin(Math.PI*u))),.93)
}

function corbels(b){
  b.grid('joints',96,1,(u,v)=>shell(mix(-arc,arc,u),79.49+.456*v,4.394),null,.46)
  const n=30
  const point=(i,y,r)=>shell(arc*(2*i/n-1),y,r)
  for(let k=0;k<n;k++){
    const s=u=>k+.5-.5*Math.cos(u*Math.PI)
    const h=u=>79.533+.197*Math.sin(u*Math.PI)
    b.grid('joints',9,1,(u,v)=>point(s(u),h(u),mix(4.388,4.462,v)),null,.31)
    b.grid('joints',9,1,(u,v)=>point(s(u),mix(h(u),79.855,v),4.462),null,.594)
    b.face('joints',point(k-.104,79.49,4.472),point(k+.104,79.49,4.472),
      point(k+.104,79.627,4.472),point(k-.104,79.627,4.472),.77)
  }
  const profile=[[79.836,4.39],[79.862,4.487],[79.962,4.487],[79.962,4.436],
    [80.102,4.436],[80.102,4.523],[80.201,4.523],[80.228,4.485],[80.252,4.543],
    [80.317,4.543],[80.464,4.513],[80.51,4.573],[80.581,4.573],[80.704,4.598],
    [80.773,4.626],[80.807,4.626]]
  b.grid(key,90,profile.length-1,(u,v,i,j)=>point(n*u,...profile[j]),
    (u,v,p,i,j)=>uv(536+68*Math.abs(1-(i%18)/9),467-64*(profile[j][0]-79.835)),
    (u,v,p,i,j)=>[1.14,1.17,1.38,.86,.814,.938,1.28,.933,1.36,1.29,1.01,1.17,1.02,1.11,1,1.02][j])
  for(let k=0;k<n*3;k++){
    const x=k/3
    b.face('joints',point(x,79.946,4.497),point(x+.17,79.946,4.497),
      point(x+.17,80.108,4.497),point(x,80.108,4.497),.39)
    b.face('joints',point(x+.17,79.946,4.497),point(x+.26,79.946,4.429),
      point(x+.26,80.108,4.429),point(x+.17,80.108,4.497),.173)
  }
  b.grid('patina',80,1,(u,v)=>point(n*u,80.794+.077*v,4.613),null,.74)
  b.grid('basilicaRoof',80,7,(u,v)=>{
    const r=mix(4.619,.03,v)
    return shell(mix(-arc,arc,u),84.619-.818*r,r)
  },(u,v)=>{
    const r=mix(4.239,.07,v)
    const [x,,z]=shell(mix(-arc,arc,u),0,r)
    return [(x+668)/59,(z+545)/45]
  },.24)
}

function westPlane(b){
  const a=[-621.6,84.62,-537.35],c=[-618.3,84.62,-528.8],p=[-619.8,89.5,-532.7]
  // Keep the original IPR edges at the nave roof, including the small
  // lateral difference between the ridge and the midpoint of the chord.
  for(let i=0;i<4;i++){
    const point=(u,y)=>lerp(a,c,(u+i)/4).map((k,j)=>j===1?y:k)
    b.grid(key,1,7,(u,v)=>point(u,mix(68.86,84.62,v)),(u,v,x,k,j)=>
      uv(279+111*(i%2?1-u:u),6+116*(1-j%2)),.889)
    b.grid(key,1,2,(u,v)=>lerp(point(u,84.62),p,v),(u,v,x,k,j)=>
      uv(278+113*(i%2?1-u:u),5+116*(j%2)),.971)
  }
  for(const v of [a,c])b.line('patina',v,p,.075,6,.76)
}

function gothicWindow(b,f,centre){
  const half=.544,sill=76.453,spring=80.013
  const point=(u,y,d=0)=>f(centre+u,y,d)
  const peak=u=>spring+.778*Math.sqrt(Math.max(0,1-Math.abs(u)**1.43))
  const opening=(u,v)=>point(half*u,mix(sill,peak(u),v))
  const trim=(u,v)=>point(half*u*(1-.315*v),peak(u)-.151*v,.268*v)
  b.grid(key,16,1,(u,v)=>point((2*u-1)*half,mix(peak(2*u-1),83.42,v)),
    (u,v)=>uv(512+116*u,357-110*v),.956)
  b.grid('joints',16,1,(u,v)=>trim(2*u-1,v),null,.31)
  b.rail('joints',Array.from({length:17},(_,i)=>opening(i/8-1,1)),.047,6,.601)
  b.rail('joints',Array.from({length:17},(_,i)=>trim(i/8-1,.566)),.029,5,.58)
  for(const s of [-1,1]){
    b.face('joints',point(s*half,sill),point(s*half,spring),
      point(s*half*.685,spring-.151,.268),point(s*half*.685,sill+.084,.268),.52)
    b.line('joints',point(s*half,sill),point(s*half,spring),.047,6,.601)
    b.line('joints',point(s*half*.822,sill+.041,.152),point(s*half*.822,spring-.084,.152),.03,5,.57)
  }
  b.face('joints',point(-half,sill),point(half,sill),point(half*.685,sill+.084,.268),point(-half*.685,sill+.084,.268),.51)
  b.grid(key,16,1,(u,v)=>point((2*u-1)*half*.685,mix(sill+.084,peak(2*u-1)-.151,v),.268),
    (u,v)=>uv(217+21*v-58*u,528-21*u-v*(217+39*Math.sqrt(1-(2*u-1)**2))),1.03)
}

// The low doorway wraps around the eastern corner, as seen on two IPR
// planes. Its upper arch and the small plank fields are taken from E18.
function door(b,f){
  const centre=.629,r=.535
  const point=(u,y,d=0)=>f(centre+u,y,d)
  const h=u=>72.336+.568*Math.sin(u*Math.PI)
  const x=u=>-r*Math.cos(u*Math.PI)
  b.grid(key,14,1,(u,v)=>point(x(u),mix(h(u),76.454,v)),
    (u,v)=>uv(14+107*u,679-332*v),1.048)
  b.grid('joints',14,1,(u,v)=>point(x(u),h(u),v*.306),null,.39)
  b.rail('joints',Array.from({length:15},(_,i)=>point(x(i/14)*1.09,h(i/14))),.074,6,.57)
  for(const s of [-1,1])b.face('joints',point(s*r,70.103),point(s*r,72.336),
    point(s*r,72.336,.306),point(s*r,70.103,.306),.48)
  b.grid(key,14,1,(u,v)=>point(x(u),mix(70.103,h(u),v),.306),
    (u,v)=>uv(190+32*Math.cos(u*Math.PI)+14*v,786-v*(158+37*Math.sin(u*Math.PI))),1.04)
}

function chapel(b) {
  for(let i=0;i<3;i++){
    const f=screens[i],x=[1.425,1.453,1.10][i]
    const wall=(u,a,y,h,lower=false)=>{
      if(a<=u)return
      const rows=Math.ceil((h-y)/1.477),cols=lower?2:1
      b.grid(key,cols,rows,(r,s)=>f(mix(u,a,r),mix(y,h,s)),(r,s,p,k,j)=>
        lower?uv(4+119*(k%2),702-(p[1]-68.84)*81):
          uv(512+112*r*(a-u)/1.29,245+112*(j%2)),lower?1.049:.969)
    }
    if(i===1){
      wall(0,.094,68.86,76.454,true)
      wall(1.164,f.w,68.86,76.454,true)
      door(b,f)
    }else wall(0,f.w,68.86,76.454,true)
    wall(0,x-.544,76.453,83.42)
    wall(x+.544,f.w,76.453,83.42)
    gothicWindow(b,f,x)
    b.grid(key,2,1,(u,v)=>f(u*f.w,73.416+v*1.314,-.026),
      (u,v,p,k)=>uv(526+116*(1-k%2),694-116*v),1.01)
    for(const [y,h,d,col]of [[74.462,74.529,.096,.383],[74.529,74.577,.133,.477],
      [76.358,76.408,.073,.445],[76.408,76.454,.14,.571],[83.197,83.285,.092,.32],[83.285,83.418,.151,.21]]){
      b.prism('joints',f,-d*.53,f.w+d*.53,y,h,-d,.054,col)
    }
    const a=i===2?f:screens[i+1],nx=(f.dz+a.dz)*.5,nz=(-f.dx-a.dx)*.5
    const w=frame([f.b[0]+nz*.5,f.b[1]-nx*.5],[f.b[0]-nz*.5,f.b[1]+nx*.5])
    // Narrow angle buttresses stop below the eaves.
    const bands=[[68.96,74.846,.202,.292],[74.846,75.396,.241,.338],
      [75.396,80.883,.174,.224],[80.883,81.032,.206,.295],[81.032,82.262,.181,.274]]
    for(const [y,h,s,d]of bands){
      b.prism('joints',w,w.w*.5-s,w.w*.5+s,y,h,-d,.21,.49)
      b.grid(key,1,Math.ceil((h-y)/1.233),(u,v)=>w(w.w*.5+(u-.5)*s*2,mix(y,h,v),-d-.006),
        (u,v,x,k,j)=>uv(527+26*u,355-111*(j%2)),.881)
      for(const sign of [-1,1])b.grid(key,1,Math.ceil((h-y)/1.233),
        (u,v)=>w(w.w*.5+(s+.003)*sign,mix(y,h,v),mix(-d,.21,u)),
        (u,v,x,k,j)=>uv(526+54*u,351-101*(j%2)),.786)
    }
    const p=w(w.w*.5,82.52,-.312)
    b.face('joints',w(w.w*.5-.235,82.211,-.305),w(w.w*.5+.235,82.211,-.305),p,null,.72)
    for(const side of [-1,1])b.line('joints',w(w.w*.5+.223*side,82.219,-.332),p,.035,5,.88)
  }
}

export function eastApse(b){
  westPlane(b)
  const openings=[-.685,.069,.745]
  let start=-arc
  for(const t of openings){
    panels(b,start,t-.132,68.86,79.585)
    panels(b,t-.132,t+.132,68.86,75.454)
    window(b,t)
    start=t+.132
  }
  panels(b,start,arc,68.86,79.585)
  // The two low slots also show on the unwrapped IPR image. The one on
  // the chapel side is partly hidden by its stair enclosure.
  for(const t of [.034,.879]){
    b.grid('shade',4,1,(u,v)=>shell(t+.044*(2*u-1),71.211+v*(.264+.126*Math.sin(u*Math.PI)),4.454),null,.83)
  }
  corbels(b)
  chapel(b)
  stairScreen(b)
  retainingWall(b)
}
