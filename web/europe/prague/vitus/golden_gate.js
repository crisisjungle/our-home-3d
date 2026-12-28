// Ceremonial portal: three bays behind a closed bronze grille. The
// granite approach has five risers visible in U20. The smaller stair at
// the south tower is independent and turns back to the recessed wall.
import {frame,mix} from './mesh.js'
const passage={l:46.422,r:58.697,outer:34.177,run:.363,n:5,h:.174,y:72.551,slope:-.019,
  front:32.01,back:26.922}
const bell={l:35.44,r:43.17,outer:33.51,run:.559,n:4,h:.139,y:72.902,slope:-.0185,
  front:28.563,back:27.906}
const stairs=[passage,bell]
const level=(s,x,j)=>s.y+s.h*j+(x-(s.l+s.r)*.5)*s.slope
const length=Math.hypot(20.4,7.68),ux=20.4/length,uz=-7.68/length
function local(x,z){
  const u=x+832.24,v=z+467.56
  return [u*ux+v*uz,v*ux-u*uz]
}
export function gateLevel(x,z){
  if(x< -793||x> -757||z< -465||z> -446)return null
  const [u,d]=local(x,z)
  for(const s of stairs){
    if(u<s.l||u>s.r||d<s.front||d>s.outer)continue
    if(s===passage&&d<32.71&&[46.44,50.35,54.52,58.64].some(c=>Math.abs(u-c)<.799))return null
    return level(s,u,Math.min(s.n-1,Math.floor((s.outer-d)/s.run)))
  }
  return null
}
export function gateBarrier(x,z){
  if(x< -793||x> -757||z< -465||z> -446)return false
  const [u,d]=local(x,z)
  if(d<26||d>34.61||u<34.89||u>59.65)return false
  if(u>46.15&&u<59.34){
    if(d<32.023)return true
    return d<32.705&&[46.44,50.35,54.52,58.64].some(c=>Math.abs(u-c)<.792)
  }
  if(u>=35.13&&u<=43.47)return d<28.564
  return d<32.873
}

function flight(b,s){
  const y=(x,j)=>level(s,x,j)
  const f=frame([s.l,0],[s.r,0])
  const top=s.n-1
  for(let i=0;i<s.n;i++){
    const row=(i+(s===bell?6:1))*64
    const front=s.outer-i*s.run
    const back=i===top?s.back:front-s.run-.024
    // The municipal terrain already rises into the landing. Keeping all
    // nosings above it avoids intersecting the old photographic ground.
    const profile=[[front-.014,-s.h-.186],[front-.014,-.042],[front,-.031],
      [front,-.008],[front-.007,0]]
    b.grid('courtTread',18,4,(u,v,j,k)=>{
      const [d,add]=profile[k]
      return f(f.w*u,y(mix(s.l,s.r,u),i)+add,d)
    },(u,v,p,j,k)=>[u,(row+[29,15,8,4,4][k])/768],.535)
    const n=Math.max(1,Math.round((front-back)/.517))
    for(let k=0;k<n;k++){
      const a=mix(front-.007,back,k/n),c=mix(front-.007,back,(k+1)/n)
      b.grid('courtTread',18,1,(u,v)=>f(f.w*u,y(mix(s.l,s.r,u),i),mix(a,c,v)),
        (u,v)=>[k%2?1-u:u,(row+36+24*v)/768],.561)
    }
    for(const x of [s.l,s.r]){
      const hi=y(x,i)
      b.face('courtTread',[x,72.03,front],[x,72.03,back],[x,hi,back],[x,hi,front],.67,
        [[.21,(row+28)/768],[.47,(row+28)/768],[.47,(row+4)/768],[.21,(row+4)/768]])
    }
  }
}

const pts=[46.44,50.35,54.52,58.64]
const skin='goldenAshlar'
function shaft(b,x,end){
  const radius=end?.525:.457
  const y=level(passage,x,4),y0=y-.028,z=31.916
  // U6 shows daylight between the inner piers. The two central supports
  // are free-standing, with a stepped octagonal foot and a bevelled shaft.
  const r=[[-.19,.131],[.12,.131],[.172,.079],[.207,.079],[.242,.096],
    [.321,.014],[.893,.014],[.938,.047],[1.01,.018],[1.116,-.031],
    [1.161,-.017],[1.208,-.061],[3.906,-.061],[4.113,-.071],[4.699,-.134]]
  const corners=[[-.69,1],[.69,1],[1,.69],[1,-.69],[.69,-1],[-.69,-1],[-1,-.69],[-1,.69],[-.69,1]]
  for(let q=0;q<8;q++){
    const [a,c]=corners[q],[d,g]=corners[q+1]
    b.grid(skin,3,r.length-1,(u,v,i,j)=>{
      const [h,t]=r[j]
      return [x+mix(a,d,u)*(radius+t),y0+h,z+mix(c,g,u)*(radius+t)]
    },(u,v,p)=>[(174+17*u+Math.max(0,3.88-p[1]+y0)*2)/560,.959-.61*(p[1]-y0)/4.7],q===0?.46:q===1||q===7?.416:.221)
  }
  for(const sign of [-1,1]){
    const a=x+sign*(radius-.17)
    b.lathe('southTrim',a,y0,z+.37,
      [[1.012,.068],[1.118,.117],[1.212,.065],[3.8,.067],[4.01,.081],[4.153,.045]],7,.68)
  }
}

function vestibule(b){
  for(const [x,sign] of [[46.698,1],[58.318,-1]]){
    b.grid(skin,7,8,(u,v)=>[x,mix(72.811,80.113,v),mix(26.912,32.046,u)],
      (u,v)=>[(396+u*82)/560,(241-v*136)/280],.866)
    for(let i=0;i<5;i++)b.lathe('southTrim',x+sign*.032,73.168,27.223+i*.889,
      [[0,.118],[.23,.118],[.32,.084],[3.55,.084],[3.65,.142],[4.011,.142]],6,.189)
  }
  const rear=frame([46.18,26.936],[59.385,26.936])
  b.prism('southTrim',rear,0,rear.w,79.378,79.541,0,.535,.077)
  for(const x of [50.385,54.524])b.lathe('southTrim',x,73.014,27.119,
    [[0,.326],[.37,.326],[.51,.244],[4.48,.244],[4.72,.339],[5.67,.339]],8,.182)
}

function lattice(b,x,z,w,i){
  const f=frame([x-w/2,z],[x+w/2,z]),h=2.21
  const y=level(passage,x,4)+.055
  const k='bronzeGrille'
  for(let j=0;j<=9;j++){
    const u=w*j/9,r=j===0||j===9?.031:.016
    b.prism(k,f,u-r,u+r,y,y+h,-.038,.015,j%3?.81:1.14)
  }
  for(let j=0;j<=8;j++){
    const v=y+h*j/8,r=j===0||j===8?.032:.017
    b.prism(k,f,0,w,v-r,v+r,-.036,.019,j%4?.95:1.26)
  }
  // Only the positive reliefs legible in U20 are projected here. The
  // small zodiac cells under people and the temporary fence remain plain.
  const panels=[[[.31,42,155,56,185],[.69,73,155,85,185]],
      [[.732,188,154,202,184]],[[.274,272,155,286,183]]]
  for(const [u,a,c,d,e] of panels[i]){
    const mid=w*u
    b.grid('gateBronze',4,6,(q,v)=>f(mid+.433*(q-.5),y+1.337+v*.686,
      .031+.05*Math.sin(q*Math.PI)*Math.sin(v*Math.PI)),
    (q,v)=>[mix(a,d,q)/330,mix(e,c,v)/193],1.27)
  }
}
function portal(b){
  vestibule(b)
  const fills=[[21,5,68,152],[141,3,210,149],[253,6,314,139]]
  for(let i=0;i<3;i++){
    const a=pts[i],d=pts[i+1],c=(a+d)/2
    const [x,y,u,v]=fills[i]
    b.grid('gateBronze',5,6,(s,t)=>[mix(a-.05,d+.05,s),mix(72.754,79.873,t),27.059],
      (s,t)=>[mix(x,u,s)/330,mix(v,y,t)/193],[[.384,.516,.585],[.309,.43,.51],[.341,.433,.54]][i])
    lattice(b,c,31.63,d-a-.673,i)
  }
  for(const x of pts)shaft(b,x,x===pts[0]||x===pts[3])
  // Existing return behind the outer pier. The stub at the right is
  // deeper than the facade, as seen in the 200908 footprint.
  const f=frame([58.59,32.393],[59.54,32.393])
  b.grid(skin,5,8,(u,v)=>f(f.w*u,mix(72.19,77.418,v),.097),
    (u,v)=>[(518+23*u)/560,.916-v*.77])
  b.prism('southTrim',f,-.008,f.w+.06,72.106,73.02,-1.233,1.776,.52)
  for(const d of [.01,1.77])b.grid('southAshlar',3,2,(u,v)=>f(f.w*u,mix(72.24,73.04,v),d+.02),
    (u,v)=>[(820+82*u)/960,(605-40*v)/770],.84)
}

export function goldenGate(b){
  for(const s of stairs)flight(b,s)
  portal(b)
}
