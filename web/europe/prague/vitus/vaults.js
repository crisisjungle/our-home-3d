// The rib trajectories follow the plan in Hilbert, fig. 12. The profile of
// the web between them is interpolated from the measured spring and crown.
import { frame, dist, mix, lerp, TAU } from './mesh.js'
import { choir, crown, half, innerApse, nave } from './plan.js'

const track = (n,at) => Array.from({length:n+1},(_,i)=>at(i/n))
const arch = t => Math.sqrt(Math.max(0,1-(t*2-1)**2))
function boss(b,p,r=.15,gold=false) {
  const [x,y,z]=p
  b.lathe(gold?'gilt':'trim',x,y-.08,z,[[-r*.7,0],[-r*.5,r*.7],[0,r],[r*.84,r*.78],[r,0]],9,.91)
  if(gold && r>.25)for(let i=0;i<8;i++){
    const t=i*TAU/8,u=x+Math.cos(t)*r*.68,v=z+Math.sin(t)*r*.68
    b.post('trim',u,v,r*.27,y-r*.97,y,6)
  }
}
function rib(b,pts,r=.106,key='rib') {
  b.rail(key,pts,r,7,.93)
  if(r>=.105)b.rail('trim',pts.map(([x,y,z])=>[x,y-r*.78,z]),r*.46,5,.96)
}

// In each bay two sets of diagonal ribs cross. In plan their inner ends
// stop about 2.95 m across the centreline. At each pier a transverse rib
// connects the springing to this node. No transverse arch cuts the ridge.
function netBay(b,a,e,first,last) {
  const inner=2.95/half,span=e-a
  const at=(u,v)=>{
    const q=Math.abs(v*2-1)
    const fall=.43*q+2.34*q*q+.79*q**4+(1-arch(u))*6.87*q**5
    return [mix(a,e,u),crown-fall,half*(2*v-1)]
  }
  b.grid('lime',18,32,at,(u,v,p)=>[p[0]/4,p[2]/3.24],(u,v)=>1.13-.11*Math.abs(v*2-1))
  const below=(u,v)=>{let p=at(u,v);p[1]-=.044;return p}
  for(const s of [-1,1]){
    const outside=(s+1)/2
    const end=(1-s*inner)/2
    for(const direction of [-1,1]){
      const path=track(28,t=>below(direction===1?t:1-t,mix(outside,end,t)))
      rib(b,path)
    }
    rib(b,track(18,t=>below(0,mix(outside,1-end,t))),.095)
    if(last)rib(b,track(18,t=>below(1,mix(outside,1-end,t))),.095)
    rib(b,track(24,t=>below(t,outside)),.139)
    boss(b,below(.5,(1+s*(1-inner)*.5)/2),.128)
    boss(b,below((1+s*(1-inner)/(1+inner))/2,.5),.113)
  }
  if(first)rib(b,track(38,t=>below(0,t)),.224)
  if(last)rib(b,track(38,t=>below(1,t)),.19)
  boss(b,below(1,.5),last?.36:.182,true)
  // Narrow iron ties, visible below the upper ribs of the choir.
  if(a>=62){
    const h=27.64
    b.line('iron',[a,h,-half],[a,h,half],.025,5)
  }
  if(span>9)for(const s of [-1,1]) {
    const end=below(1,(1+s*.38)/2)
    boss(b,end,.153)
  }
}

// The hall at the main crossing has an open octagonal boss and a distinct
// pattern, with paired cross-ribs offset from both diagonals.
function crossing(b) {
  const at=(u,v)=>{
    const a=Math.abs(2*u-1),c=Math.abs(2*v-1)
    return [mix(48.55,62.65,u),33.12-3.49*(a*a+c*c-a*a*c*c)-6.94*(a*c)**3,half*(2*v-1)]
  }
  b.grid('lime',26,26,at,(u,v)=>[u*4,v*4],1.12)
  for(const sign of [-1,1])for(const offset of [-.25,0,.25]){
    const path=track(28,t=>{
      const u=Math.max(0,-offset)+t*(1-Math.abs(offset)),v=u+offset
      return at(u,sign===1?v:1-v)
    })
    rib(b,path,offset===0?.138:.106)
  }
  const p=at(.5,.5)
  for(const radius of [.59,.76]){
    rib(b,track(24,t=>[p[0]+radius*Math.cos(t*TAU),p[1]-.19,p[2]+radius*Math.sin(t*TAU)]),.097)
  }
  boss(b,[p[0],p[1]-.07,0],.45,true)
  for(const u of [0,1]){
    rib(b,track(30,t=>at(u,t)),.183)
    rib(b,track(30,t=>at(t,u)),.18)
  }
}

// The apse is a fan of five webs, with an inner network over the high altar.
function easternFan(b) {
  const hub=[98,33,0]
  for(let i=0;i<5;i++){
    const f=frame(innerApse[i],innerApse[i+1])
    const apex=u=>29.5-7.11*(1-arch(u))
    function at(u,v){
      const [x,,z]=f(u*f.w,0)
      const dip=(33-apex(u))*v**5
      return [mix(hub[0],x,v),33-dip-1.95*v*(1-v),z*v]
    }
    b.grid('lime',16,18,at,(u,v,p)=>[p[0]/4,p[2]/3.24],1.12)
    rib(b,track(20,t=>at(t,1)),.143)
    if(!i)rib(b,track(26,t=>at(0,t)),.12)
    rib(b,track(26,t=>at(1,t)),.12)
    for(let s of [0,1]){
      rib(b,track(18,t=>at(mix(s,.5,t),mix(1,.43,t))),.099)
      rib(b,track(11,t=>at(mix(s,.5,t),mix(.62,.43,t))),.091)
    }
    boss(b,at(.5,.43),.155)
  }
}

// Four-sided compartments also cover skewed spans of the ambulatory.
// The perimeter remains on the true plan and uses the arch of each edge.
export function quadripartite(b,plan,spring=8.6,edge=12.54,high=13.21,options={}) {
  const [a,c,d,e]=plan
  const width=(dist(a,c)+dist(d,e))*.5,depth=(dist(a,e)+dist(c,d))*.5
  const {n=11,r=.072,gold=false,star=false,diamond=false,transverse=false}=options
  function at(u,v) {
    const pa=lerp(a,c,u),pb=lerp(e,d,u)
    const U=arch(u),V=arch(v)
    const roof=spring+(edge-spring)*Math.max(U,V)+(high-edge)*Math.min(U,V)**2
    return [mix(pa[0],pb[0],v),roof,mix(pa[1],pb[1],v)]
  }
  b.grid('lime',n,n,at,(u,v)=>[width*u/3.72,depth*v/3.45],(u,v)=>.88+.12*arch(u)*arch(v))
  for(const s of [0,1]){
    rib(b,track(2*n,t=>at(t,s?1-t:t)),r,gold?'gilt':'rib')
    rib(b,track(2*n,t=>at(t,s)),r*.97)
    if(transverse)rib(b,track(2*n,t=>at(s,t)),r*1.24)
    if(star||diamond){
      const mid=star?.245:.39
      for(const t of [0,1]){
        rib(b,track(16,k=>at(mix(t,.5,k),mix(s,.5+(t-.5)*mid,k))),r*.81,gold?'gilt':'rib')
      }
    }
  }
  if(star){
    for(const t of [.25,.75]){
      rib(b,track(20,v=>at(t,v)),r*.83,gold?'gilt':'rib')
      rib(b,track(20,u=>at(u,t)),r*.83,gold?'gilt':'rib')
    }
  }
  boss(b,at(.5,.5),r*1.94,gold)
  return at
}

export const rectPlan=(x,z,X,Z)=>[[x,z],[X,z],[X,Z],[x,Z]]

// N7 and N10 show two short bays with paired diagonal ribs above the
// north arm. The formerets are supported by the flanking clerestories.
function northArm(b){
  const limits=[-7.15,-14.32,-21.86]
  for(let j=0;j<2;j++){
    const at=(t,u)=>{
      const q=Math.abs(2*u-1)
      const y=33-.43*q-2.34*q*q-.79*q**4-6.87*(1-arch(t))*q**5
      return [mix(48.55,62.65,u),y,mix(limits[j],limits[j+1],t)]
    }
    b.grid('lime',18,32,at,(u,v,p)=>[p[0]/4,p[2]/3.24],1.04)
    const below=(t,u)=>{const p=at(t,u);p[1]-=.052;return p}
    for(const side of [0,1]){
      const inner=side?.29:.71
      for(const far of [0,1]){
        rib(b,track(28,t=>below(far?1-t:t,mix(side,inner,t))),.114)
      }
      rib(b,track(24,t=>below(t,side)),.154)
      rib(b,track(19,t=>below(0,mix(side,1-inner,t))),.087)
      boss(b,below(.5,side?.645:.355),.141)
    }
    const p=below(1,.5)
    boss(b,p,j?.204:.26,true)
    boss(b,below(.5,.5),.159)
    if(j===0)rib(b,track(34,t=>below(0,t)),.172)
    if(j===1)rib(b,track(34,t=>below(1,t)),.176)
  }
}

export function roof(b) {
  for(const p of [nave,choir])for(let i=1;i<p.length;i++)netBay(b,p[i-1],p[i],i===1,i===p.length-1)
  crossing(b)
  easternFan(b)
  for(const s of [-1,1]){
    const end=s<0?-21.86:25.89
    if(s<0)northArm(b)
    else quadripartite(b,rectPlan(48.55,s*half,62.65,end),22.57,29.65,33,
      {n:20,r:.138,diamond:true,transverse:true})
    // The ridge above the crossing sits higher than the four formerets.
    // Deploy the masonry webs, rather than leaving an open slot at the
    // junction of the two differently sprung vaults.
    const x=s<0?48.55:62.65
    b.grid('lime',38,3,(u,v)=>{
      const q=Math.abs(2*u-1)
      const h=29.58-6.93*q**3
      return [x,mix(h,33.28,v),half*(2*u-1)]
    },(u,v)=>[u*5,v],.71)
    b.grid('lime',38,3,(u,v)=>{
      const q=Math.abs(2*u-1)
      const h=29.58-6.93*q**3
      return [mix(48.55,62.65,u),mix(h,33.28,v),half*s]
    },(u,v)=>[u*5,v],.68)
  }
}
