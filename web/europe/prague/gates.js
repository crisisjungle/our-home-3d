import * as T from 'three'
import {frame,mix,lerp} from './vitus/mesh.js'

// Profile stations from the municipal multi-patch and 2023 oblique survey.
// The Old Town gateway spans 8 m between the outer archivolts. Its
// dressed inner jambs stand forward of the splayed faces.
const east={
  a:frame([146.35,30.25],[143.75,39.85]),
  b:frame([157.65,33.35],[155.00,42.95]),
  half:4,throat:3.31,spring:13.53,rise:5.91,top:22.042,
  low:5.43,depth:11.697,cove:1.23,stone:'oldBridgeStone',
}
const west={
  a:frame([-329.51,-77.46],[-329.51,-84.59]),
  b:frame([-336.04,-77.02],[-336.04,-84.65]),
  half:3.27,throat:2.926,spring:10.39,rise:4.24,top:17.182,
  low:6.69,depth:6.536,cove:.548,stone:'lesserStone',
}

function along(g,x,z){
  const f=g.a
  return (x-f.a[0])*f.dz-(z-f.a[1])*f.dx
}

function across(g,x,z,t){
  const f=g.a
  const u=(x-f.a[0])*f.dx+(z-f.a[1])*f.dz-f.w/2
  const shift=(g.b.a[0]-f.a[0])*f.dx+(g.b.a[1]-f.a[1])*f.dz+(g.b.w-f.w)/2
  return u-shift*t
}
function station(g,x,z,front,half) {
  const d=along(g,x,z)
  if(d< -front||d>g.depth+front)return false
  return Math.abs(across(g,x,z,d/g.depth))<=half
}

export function bridgePassage(x,z){
  if(x>142&&x<159&&z>28&&z<45)return station(east,x,z,.56,3.02)
  if(x> -337&&x< -328&&z> -85&&z< -76)return station(west,x,z,.52,2.68)
  return false
}

// Ramp edges at the Old Town quay, from 2023 road sections. The entrance
// into Křižovnické náměstí remained open in the 2021 photographs and in
// the summer aerial mosaic. South of the ramp the quay meets IPR 81479.
const ledges=[
  [[157.57,10.95,33.37],[159.,10.783,33.57],[161.,10.62,33.9],[163.22,10.485,34.344],
    [165.,10.32,34.72],[166.863,10.18,35.097]],
  [[155.01,11.03,42.97],[157.,10.95,43.31],[159.,10.6,43.97],[161.,10.5,44.40],
    [163.,10.5,44.76],[165.,10.3,45.1],[167.,10.1,45.47],[169.,10.,45.89],
    [170.32,9.98,46.12]],
  [[170.276,9.983,35.703],[171.,9.94,35.801],[173.,9.865,35.941],[175.,9.724,35.878],
    [176.3,9.621,35.686],[177.46,9.55,35.251],[178.73,9.465,34.59]]
]
export function quaySeat(id,x){
  const row=ledges[({180430:0,180429:1,180424:2})[id]]
  if(!row)return null
  for(let i=1;i<row.length;i++){
    const [a,h,b]=row[i-1],[c,y,d]=row[i]
    if(x<a||x>c)continue
    const t=(x-a)/(c-a)
    return [x,mix(h,y,t)+.075,mix(b,d,t)]
  }
  throw Error('Quay station outside its course '+id)
}
export function quayBarrier(x,z){
  if(x<154.6||x>179.24||z<32.71||z>46.75)return false
  for(const row of ledges)for(let i=1;i<row.length;i++){
    const [a,,b]=row[i-1],[c,,d]=row[i]
    const t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)))
    if((x-mix(a,c,t))**2+(z-mix(b,d,t))**2<.52**2)return true
  }
  return false
}
export function gateCrown(x,z){
  if(x>155&&x<178.76&&z>32.8&&z<46.41)for(const row of ledges){
    for(let i=1;i<row.length;i++){
      const [a,h,b]=row[i-1],[c,y,d]=row[i]
      if(x<a||x>c)continue
      const t=(x-a)/(c-a)
      if(Math.abs(z-mix(b,d,t))<.269)return mix(h,y,t)
    }
  }
  // In a vertical query at the drip edge the scanned upper wall may
  // sit slightly behind the archived outline of the gate below it.
  if(x>142&&x<159&&z>28&&z<45&&station(east,x,z,.018,4.99))return east.top

  if(x< -336.06||x> -329.47||z< -84.63||z> -77.02)return null
  const t=along(west,x,z)/west.depth
  const u=across(west,x,z,t)
  const w=mix(west.a.w,west.b.w,t)
  // The two parallel screens have no vault across the intervening court.
  if(Math.abs(u)>w/2||(t>.184&&t<.816))return null
  const shield=Math.min(Math.abs(u/w),Math.abs(Math.abs(u/w)-.29))<.084
  return (t<.108||t>.892)&&shield?18.257:17.182
}

// The municipal envelope is closed across both ends of the portal.
// Remove only the six vertical triangles on its two closing planes.
// Roof ownership, the crown of the tower and the bridge deck are intact.
export function openOldTownGate(meshes,header) {
  const owner=header.features.findIndex(f=>f[0]==='81184')
  let removed=0
  for(const [key,mesh] of Object.entries(meshes)){
    if(!key.startsWith('wall'))continue
    const {owners,indices,position:p,geometry}=mesh
    const cut=[]
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const plane=[],width=[]
      for(let j=3*i;j<3*i+3;j++){
        const v=indices[j]*3
        const d=along(east,p[v],p[v+2])
        plane.push(d)
        width.push(Math.abs(across(east,p[v],p[v+2],d/east.depth)))
      }
      if(Math.max(...width)<5.03&&[0,east.depth].some(d=>plane.every(a=>Math.abs(a-d)<.073)))cut.push(i)
    }
    if(!cut.length)continue
    const keep=new Uint8Array(owners.length).fill(1)
    for(const i of cut)keep[i]=0
    mesh.indices=indices.filter((v,i)=>keep[Math.floor(i/3)])
    mesh.owners=owners.filter((v,i)=>keep[i])
    geometry.setIndex(new T.BufferAttribute(mesh.indices,1))
    removed+=cut.length
  }
  if(removed!==6)throw Error('Recheck the IPR 81184 wall stations before rebuilding the gateway')
}

function place(g,u,y,t) {
  return lerp(g.a(g.a.w/2+u,y),g.b(g.b.w/2+u,y),t)
}

// Two tangent circular arcs meet at the pointed apex. Using angular
// samples keeps the arch upright at its spring rather than faceting it.
function profile(g,x,step=0){
  const w=g.half-step*(g.half-g.throat)
  const h=g.rise-.82*step*(g.half-g.throat)
  const r=(h*h+w*w)/(2*w)
  const theta=Math.acos(1-w/r)*(1-Math.abs(x))
  return [Math.sign(x)*(w-r*(1-Math.cos(theta))),g.spring+r*Math.sin(theta)]
}
function body(b,g,end){
  const f=end?g.b:g.a
  const edge=f.w/2+.018
  const sign=end?-1:1
  const stone=g.stone
  const lower=g===east?12.45:g.spring
  const surface=g===east?(end?'oldTownGate':'oldBridgeGate'):(end?'lesserGate':'lesserEntrance')
  const tone=g===east?(end?1.17:1.143):(end?1.194:1.14)
  const uv=(u,h)=>{
    const x=.5+sign*u/f.w
    if(g===east){
      if(end)return [x,(h-12.46)/9.76]
      return [x,(h-12.205)/9.845]
    }
    if(end)return [Math.max(.078,Math.min(.96,x)),(h-10.69)/6.49]
    return [x,(h-10.71)/6.47]
  }
  for(const side of [-1,1]){
    const left=side<0?-edge:g.half,right=side<0?-g.half:edge
    b.panel(stone,f,f.w/2+left,f.w/2+right,g.low,lower,sign*.004,.909,[2.27,2.17])
    if(g===east)b.grid(surface,3,7,(a,t)=>f(f.w/2+mix(left,right,a),mix(lower,g.spring,t),sign*.003),
      (a,t)=>uv(mix(left,right,a),mix(lower,g.spring,t)),tone)
    b.grid(g===west?stone:surface,3,12,(a,t)=>f(f.w/2+mix(left,right,a),mix(g.spring,g.top,t),sign*.003),
      (a,t)=>g===west?[a,t*3.1]:uv(mix(left,right,a),mix(g.spring,g.top,t)),tone)
  }
  const screen=(a,t,tex)=>{
    const [u,h]=profile(g,2*a-1)
    const height=mix(h,g.top,t)
    return tex?uv(u,height):f(f.w/2+u,height,sign*.003)
  }
  b.grid(surface,72,14,(a,t)=>screen(a,t,false),(a,t)=>screen(a,t,true),tone)
  // Recesses behind each archivolt share the measured strip of stone.
  const bands=g===east?[[0,.036],[.059,.152],[.141,.016],[.32,-.075],[.39,-.032],
    [.442,-.167],[.625,-.295],[.756,-.336],[.885,-.545],[1,-1.23]]:
    [[0,.083],[.213,.025],[.36,-.047],[.6,-.078],[.745,-.212],[1,-.548]]
  const lip=g.half-g.throat
  for(let i=1;i<bands.length;i++){
    const [start,d]=bands[i-1],[finish,e]=bands[i]
    const tint=(g===west?.891:1.04)*(i%2?.917:1.089)
    b.grid(stone,72,2,(a,t)=>{
      const [u,h]=profile(g,2*a-1,mix(start,finish,t))
      return f(f.w/2+u,h,sign*mix(d,e,t))
    },(a,t)=>[a*6,mix(start,finish,t)*.965],tint)
    for(let side of [-1,1]){
      b.grid(stone,1,5,(a,t)=>f(f.w/2+side*(g.half-lip*mix(start,finish,a)),mix(g.low,g.spring,t),sign*mix(d,e,a)),
        (a,t)=>[mix(start,finish,a)*.965,t*3.22],tint)
    }
  }
}

// Reverse of one Lesser Town screen, visible in the open air between
// the two towers. Prague City Tourism c127 shows the inner arch stones.
function reverse(b,station){
  const g=west,edge=mix(g.a.w,g.b.w,station)/2+.018
  const sign=station<.5?-1:1
  const back=(a,t,texture)=>{
    const [x,h]=profile(g,a*2-1,1)
    const y=mix(h,g.top,t)
    if(texture)return [.468+sign*x/(edge*2.12),(y-11.21)/5.97]
    return place(g,x,y,station)
  }
  b.grid('lesserInner',72,13,(a,t)=>back(a,t,false),(a,t)=>back(a,t,true),.991)
  for(const side of [-1,1]){
    b.grid(g.stone,3,7,(a,v)=>place(g,side*mix(g.throat,edge,a),mix(g.low,g.top,v),station),
      (a,v)=>[.43*a,4.1*v],.793)
    b.grid(g.stone,3,8,(a,v)=>{
      const t=mix(station<.5?0:1,station,a)
      return place(g,side*(mix(g.a.w,g.b.w,t)/2+.017),mix(g.low,g.top,v),t)
    },(a,v)=>[.62*a,4.1*v],.777)
  }
}
// G16 and G99 show the bar and the slender drop from the apex. Its
// crossing with the central drop in ČT at 166.707 s constrains depth.
// The assembly is well above the bridge deck and its walking envelope.
function tieRod(b,g){
  const t=.297,y=16.951
  const w=g.throat,h=g.rise-.82*(g.half-w)
  const radius=(w*w+h*h)/(2*w)
  const end=w-radius+Math.sqrt(radius*radius-(y-g.spring)**2)
  const p=(u,height=y)=>place(g,u,height,t)
  b.line('clockDark',p(-end-.027),p(end+.027),.019,8,.615)
  b.line('clockDark',p(0,y-.027),p(0,g.spring+h+.013),.012,7,.651)
  for(const s of [-1,1]){
    b.line('clockDark',p(s*(end-.056)),p(s*(end+.01)),.037,7,.597)
  }
}

function chamber(b,g,first,last){
  const stone=g.stone
  const color=g===east?.491:.669
  // Falloff from the two open ends, visible in the reverse (G99)
  // as well as the bridge-side film. Preserve the west screens.
  const exposure=(p,t)=>g!==east?color:color+.438*Math.pow(Math.abs(2*t-1),2.34)
    +.094*Math.min(1,Math.max(0,(13.55-p[1])*.46))
  const ceiling=(u,t)=>{
    const [x,y]=profile(g,u*2-1,1)
    return place(g,x,y,mix(first,last,t))
  }
  b.grid(stone,72,18,ceiling,(u,t)=>[u*5,t*4],(u,t,p)=>exposure(p,t))
  const span=g===east?2:1
  if(g===east)for(let i=0;i<span;i++){
    for(const sign of [1,-1]){
      const curve=Array.from({length:65},(_,j)=>{
        const t=j/64
        const p=ceiling(sign>0?t:1-t,(i+t)/span)
        p[1]-=.071
        return p
      })
      b.rail(stone,curve,.125,7,color*1.46)
    }
  }
  for(let s of [-1,1]){
    const x=s*g.throat
    b.grid(stone,22,14,(u,t)=>place(g,x,mix(g.low,g.spring,t),mix(first,last,u)),
      (u,t)=>[u*4.71,t*3.54],(u,t,p)=>exposure(p,u)*.941)
    for(let [r,k] of [[.087,-.19],[.14,-.062]]){
      b.line(stone,place(g,x,g.spring+k,first),place(g,x,g.spring+k,last),r,7,color*.953)
    }
  }
  if(g===east){
    const span=Array.from({length:65},(_,i)=>ceiling(i/64,.5))
    b.rail(stone,span,.119,7,color*1.28)
  }
}

function parapet(b){
  // Three heraldic merlons above each face of the Lesser Town gate.
  const g=west
  for(const [f,s] of [[g.a,1],[g.b,-1]]){
    const fac=s===1?'lesserCrests':'lesserShields'
    const base=s===1?.491:.507
    b.grid(fac,10,3,(u,v)=>f(u*f.w,mix(16.36,17.182,v),s*.118),
      (u,v)=>[s>0?u:1-u,v*base],1.105)
    b.line(g.stone,f(0,16.437,s*.157),f(f.w,16.437,s*.157),.119,7,.811)
    for(let i=0;i<3;i++){
      const x=f.w*(.21+.29*i)
      const r=.596
      b.prism(g.stone,f,x-r,x+r,17.175,18.212,s>0?-.57:-.13,s>0?.114:.57,.799)
      const u0=(s>0?.21:.228)+i*(s>0?.293:.274)
      b.grid(fac,8,7,(u,v)=>f(x+s*r*(u*2-1),mix(17.166,18.208,v),s*.128),
        (u,v)=>[u0+(u-.5)*.14,base+v*(.988-base)],1.098)
      b.prism(g.stone,f,x-r-.054,x+r+.054,18.15,18.257,s>0?-.64:-.19,s>0?.19:.64,.863)
    }
    b.grid(g.stone,6,2,(u,v)=>{
      const t=s>0?.184*v:1-.184*v
      return place(g,(u-.5)*mix(g.a.w,g.b.w,t),17.18,t)
    },(u,v)=>[u*3.52,v*.61],.945)
  }
}

function quay(b){
  const k='rampStone'
  for(const [side,points] of ledges.entries()){
    const base=side===1?-.35:7.54
    const at=(p,h,d=0)=>[p[0],h,p[2]+d]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],c=points[i]
      const top=t=>mix(a[1],c[1],t)
      const edge=(u,h,s)=>at(lerp(a,c,u),h,s)
      const wall=(s,low,hi,shade)=>b.grid(k,2,7,(u,v)=>edge(u,mix(low(u),hi(u),v),s),
        (u,v,p)=>[(p[0]-155)/2.33,(top(u)-p[1])/1.1],shade)
      const band=(s,t,h,gain)=>b.grid(k,2,1,(u,v)=>edge(u,top(u)-h,mix(s,t,v)),
        (u,v,p)=>[(p[0]-155)/2.33,.05+v*.51],gain)
      for(const sign of [-1,1]){
        wall(sign*.233,()=>base,u=>top(u)-.117,sign===(side===1?1:-1)?.829:1.03)
        wall(sign*.269,u=>top(u)-.118,top,.965)
        band(sign*.233,sign*.269,.118,.852)
      }
      band(-.269,.269,0,1.145)
    }
    for(const p of [points[0],points[points.length-1]]){
      b.grid(k,1,5,(u,v)=>at(p,mix(base,p[1],v),mix(-.269,.269,u)),
        (u,v)=>[.51*u,(1.-v)*(p[1]-base)/1.1],.991)
    }
  }
  // The square has short dressed posts either side of the opening.
  for(const [j,x] of [[0,163.22],[1,160.53],[2,178.73],[0,166.863],[2,170.276]]){
    const [,y,z]=quaySeat([180430,180429,180424][j],x)
    const angle=j===2&&x>177?-.47:.199
    const f=frame([x-.5*Math.cos(angle),z-.5*Math.sin(angle)],[x+.5*Math.cos(angle),z+.5*Math.sin(angle)])
    b.prism(k,f,.217,.783,y-.99,y-.117,-.297,.297,.869)
    b.prism(k,f,.154,.846,y-.174,y-.081,-.334,.334,.887)
    b.prism(k,f,.196,.804,y-.091,y,-.312,.312,.915)
  }
}
function mostecka(b,walk){
  // Kerb stations at the customs house, the two tower faces, the
  // gateway and the end of the river deck. Preserve actual TIN level.
  const edges=[[-337,-84.39,-76.96],[-335,-84.46,-77.12],
    [-331,-84.48,-77.41],[-328,-84.17,-76.43],[-326,-84.64,-75.67],
    [-321.47,-84.55,-73.99],[-318,-81.2,-72.69],[-315,-80.13,-71.56],
    [-313.07,-79.45,-70.86],[-308.8,-77.83,-69.31]]
  const level=(x,z)=>walk(x,z)+.034
  for(let i=1;i<edges.length;i++){
    const [x,a,d]=edges[i-1],[X,A,D]=edges[i]
    b.grid('mostecka',Math.ceil((X-x)*4),32,(u,v)=>{
      const q=mix(x,X,u),t=mix(mix(a,A,u),mix(d,D,u),v)
      return [q,level(q,t),t]
    },(u,v,[q,y,t])=>{
      const r=q+328,s=t+76.43
      return [(r*.937+s*.349)/9.61,(s*.937-r*.349)/1.93]
    },(u,v,p)=>.945+.187*Math.min(1.,v*7.,(1.-v)*7.))
  }
  const house=frame([-313.06,-70.86],[-327.98,-76.42])
  const at=(t,s,d)=>{
    const [x,z]=house.plan(house.w*t,s)
    return [x,level(x,z)+d,z]
  }
  b.grid('mosteckaCurb',78,2,(u,v)=>at(u,v*.55,.116),(u,v)=>[u*2,v],1.11)
  b.grid('mosteckaCurb',78,2,(u,v)=>at(u,.55,v*.118),(u,v)=>[u*2,v],.84)
  // Peaks and clearances are taken from the two independent IPR scans.
  for(const [x,z,top] of [[-323.96,-90.69,10.87],[-323.27,-86.47,10.64]]){
    b.line('clockDark',[x,walk(x,z)-.09,z],[x,top-.08,z],.041,8,.87)
  }
}

export function gates(b,walk){
  for(const g of [east,west]){
    body(b,g,0)
    body(b,g,1)
  }
  chamber(b,east,east.cove/east.depth,1-east.cove/east.depth)
  tieRod(b,east)
  chamber(b,west,west.cove/west.depth,.184)
  chamber(b,west,.816,1-west.cove/west.depth)
  reverse(b,.184)
  reverse(b,.816)
  parapet(b)
  quay(b)
  mostecka(b,walk)
}
