// Piazzetta Reale. U follows the DBT 60277–60287 elevation, with the
// zero at its middle. V increases towards the Duomo. Registration and
// sources: scripts/europe/galleria/palace-survey.py, CREDITS.txt.
import {FLOOR,TAU,tone} from './stone.js'

export const court=[[70.08,92.31],[4.1,131.77],[-12.82,107.6],[-12,91],[23,69],[60.7,67.32]]

// Clip the paving at the oblique edges of both wings. All faces use the
// same six half planes. Interpolate UVs as well as plan coordinates.
function trim(poly,edges){
  for(const [x,z,a,b] of edges){
    const cut=[]
    let u=poly.at(-1),m=a*(u[0]-x)+b*(u[1]-z)
    for(const v of poly){
      const n=a*(v[0]-x)+b*(v[1]-z)
      if(m*n<0){
        const t=m/(m-n)
        cut.push(u.map((k,i)=>k+(v[i]-k)*t))
      }
      if(n>=0)cut.push(v)
      m=n;u=v
    }
    if(cut.length<3)return []
    poly=cut
  }
  return poly
}

export function tileCourt(b){
  const f=b.frame(court[0],court[1]),mid=f.w*.5
  const plan=court.map(([x,z])=>[(x-f.x)*f.ax+(z-f.z)*f.az-mid,(z-f.z)*f.ax-(x-f.x)*f.az])
  const sides=plan.map(([x,z],i)=>{
    const [u,v]=plan[(i+1)%plan.length]
    return [x,z,z-v,u-x]
  })
  function write(poly,y,patch,rgb){
    const a=trim(poly,sides)
    if(a.length)f.q(a.map(([x,z])=>[mid+x,y,z]),patch,rgb,FLOOR,a.map(p=>p.slice(2)))
  }
  // The original field is an oblique ground-level photograph. Retain
  // the middle band with nearly constant pebble size. Stagger the rows
  // and alternate crops to avoid repeating the original perspective.
  const dx=2.08,dz=.834
  for(let j=0;j*dz<44.18;j++){
    const z=j*dz,seed=484.313*Math.sin(j*53.61)
    for(let i=-22;i<20;i++){
      const x=(i+seed-Math.floor(seed))*dx
      const n=Math.sin(seed*27.89+i*12.26)
      const r=.063+.044*n,d=.254+.069*Math.cos(seed+13*i)
      const [s,S]=n<0?[r,1-r]:[1-r,r]
      const [t,T]=Math.abs(n)>.707?[d,d+.438]:[d+.438,d]
      write([[x,z,s,t],[x,z+dz,s,T],[x+dx,z+dz,S,T],[x+dx,z,S,t]],.108,'pebbles',0xe5ebf2)
    }
  }
  // Lay individual granite slabs along a measured centre line. Widths
  // are multiples of the narrow line either side of the main axis.
  function run(x,z,u,v,level=0,span=.61){
    const length=Math.hypot(u-x,v-z),a=(u-x)/length,h=(v-z)/length
    const n=Math.round(length/1.18),r=span*.5
    for(let i=0;i<n;i++){
      const p=(i+.005)*length/n,q=(i+.995)*length/n
      const at=(l,d,s,t)=>[x+a*l-h*d,z+h*l+a*d,s,t]
      const light=.948+.089*Math.sin(x*7+z*3+i*11)
      write([at(p,-r,.04,.03),at(p,r,.96,.03),at(q,r,.96,.97),at(q,-r,.04,.97)],
        .114+.004*level,'border',tone(0xfff4ec,light))
    }
  }
  // Transverse lines and X-shaped returns visible on either side of the
  // pebble panels. Neither side is a rectangular grid. The inboard
  // cross-lines stop at the narrow outer rails of the central walk.
  run(-44,9.6,42,9.6,2)
  run(-44,36.45,42,36.45,2)
  for(const v of [18.68,27.75])run(-9.29,v,9.29,v,2)
  for(const side of [-1,1]){
    for(const u of [.65,9.22])run(u*side,0,u*side,45,3)
    for(const offset of [-.612,0,.612])run((5.85+offset)*side,0,(5.85+offset)*side,45,3,.602)
    const center=side*(side===-1?25.6:23.91),near=side*9.22
    // Extend to the actual splayed wing, clipping the whole strip
    // there instead of leaving a square end short of the wall.
    const across=(v,c,level)=>{
      const end=side*46
      run(near,v,end,v+(c-v)*(end-near)/(center-near),level)
    }
    across(.74,9.6,0)
    across(18.68,9.6,1)
    across(27.75,34.95,0)
    across(42.15,34.95,1)
    // A separate inner lozenge and round inset, visible in both wings.
    const v=22.96
    for(const sign of [-1,1]){
      run(center,v-5.49,center+sign*11.36,v,0)
      run(center,v+5.49,center+sign*11.36,v,1)
    }
    const plate=(r,y,c)=>{
      const p=[]
      for(let k=0;k<24;k++){
        const a=-TAU*k/24,s=Math.sin(a),t=Math.cos(a)
        p.push([center+r*t,v+r*s,.5+.479*t,.5+.479*s])
      }
      write(p,y,'border',c)
    }
    plate(.89,.114,0xdac9b8)
    plate(.534,.118,0x504a44)
    plate(.488,.122,0xacaeae)
    for(let i=0;i<6;i++){
      const a=TAU*i/6,s=Math.sin(a),c=Math.cos(a)
      const p=(x,z)=>[center+x*c-z*s,v+x*s+z*c,.5,.5]
      write([p(.084,-.039),p(.084,.039),p(.346,.039),p(.346,-.039)],.126,null,0x454340)
    }
  }
}
