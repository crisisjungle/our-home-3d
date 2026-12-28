import {random} from '../outside-art.js'
import walks from './walks.json'
import edge from './turning-loop.json'

// Bright transverse strips in the 2021-08-17 orthomosaic. The OSM
// split in May 2024 records nine downhill steps with no handrail.
// The pale edge lines beyond them are guide ropes. Heights follow
// the graded ground; timber, fasteners and gravel are inferred.
const risers=[.015,.4,.78,1.13,1.49,1.885,2.185,2.48,2.84]
function at(s,t,y){
  return [-83.51-.8735*s-.4868*t,y,-.348+.4868*s-.8735*t]
}
const west=-.653,east=.61,upper=4.925,rise=.11

// Blend the previous gravel course into the top landing. No changes
// to the terrain, trail mask, or footpath alignment.
export function approachHeight(ground,e,n){
  const bed=ground.elevation(e,n)
  if(e<81||e>84.3||n< -3.6||n>.91)return bed
  const s=.8735*(e-83.51)+.4868*(n+.348)
  const d=Math.max(0,-s-.39)
  return Math.max(bed,upper-.042-.054*d*d)
}

// Includes the two outside guide ropes and the buried ends of the
// posts. Their top edge slopes down toward the gravel spit.
export function stairCeiling(e,n){
  if(e<80.9||e>96.75||n< -3.7||n>9.19)return 0
  if(e>87.9||n>2.8)return cordHeight(e,n)
  const rim=e>82.54&&e<83.45&&n>.41&&n<1.29?4.86:
    e>83.95&&e<85.42&&n< -1.61&&n> -2.5?5.07:0
  const x=e-83.51,z=n+.348,s=.8735*x+.4868*z,t=.4868*x-.8735*z
  if(s< -2.22||s>3.85||Math.abs(t)>1.67)return rim||cordHeight(e,n)
  if(s< -.73||Math.abs(t)>1.03)return Math.max(rim,5.36-.19*Math.max(0,s+1))
  return Math.max(rim,5.59-.271*Math.max(0,s+.41))
}

// Orthomosaic breaks, 17 August 2021. The cord wraps the compact
// gravel fan beneath the steps. The northeast corner behind visitors
// is estimated from the two exposed runs on either side.
function cordHeight(e,n){
  if(e<84.8||n< -.5||e>96.75||n>9.19)return 0
  let top=0
  for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1],[a,b]=edge[i]
    const dx=a-x,dz=b-z
    const t=Math.min(1,Math.max(0,((e-x)*dx+(n-z)*dz)/(dx*dx+dz*dz)))
    const r=e-x-t*dx,s=n-z-t*dz
    if(r*r+s*s<1){
      const cap=Math.min(4.58,4.68-.054*(z+t*dz))
      const gap=Math.max(0,Math.sqrt(r*r+s*s)-.12)
      top=Math.max(top,cap-.62*gap*gap)
    }
  }
  return top
}

// Four pale faces visible in the 2021 nadir view, two per
// shoulder. The observed polygons constrain their plan only.
const shoulders=[
  [.134,[[82.62,.54],[82.72,.87],[82.94,.94],[83.08,.64],[82.89,.54],[82.74,.50]]],
  [.11,[[83.08,1.22],[83.26,1.21],[83.36,1.07],[83.28,.957],[83.16,.98]]],
  [.227,[[84.017,-1.74],[84.18,-1.69],[84.57,-1.72],[84.716,-1.68],
         [84.68,-1.88],[84.51,-2.07],[84.256,-2.155],[84.096,-1.98]]],
  [.1,[[84.85,-2.18],[84.97,-2.09],[85.26,-2.18],[85.35,-2.36],
        [85.25,-2.447],[85.05,-2.37]]]
]

function seatStones(b,ground,shades){
  const sample=random(68329)
  for(const [height,outline]of shoulders){
    const avg=k=>outline.reduce((v,p)=>v+p[k],0)/outline.length
    const e=avg(0),n=avg(1),soil=ground.elevation(e,n)
    shades?.ambient?.(e,n,height*1.92,height*1.4,.45,.61,.186)
    const center=[-e-.019,soil+height,n+.016,0,0]
    const rim=[]
    for(let j=0;j<outline.length;j++){
      const [x,z]=outline[j],[a,d]=outline[(j+1)%outline.length]
      const m=Math.ceil(Math.hypot(a-x,d-z)/.132)
      for(let i=0;i<m;i++){
        const t=i/m,u=x+(a-x)*t+.027*(sample()-.5),v=z+(d-z)*t+.025*(sample()-.5)
        const y=ground.elevation(u,v),theta=Math.atan2(v-n,e-u)
        const point=(s,y,r)=>[-e+(e-u)*s,y,n+(v-n)*s,r*Math.cos(theta),r*Math.sin(theta)]
        const delta=Math.min(.381*height,Math.max(-.51*height,y-soil))
        const skirt=point(.93,y-.142,1.32)
        const lip=point(1.023,soil+delta*.72+height*(.081+.191*sample()),.89)
        const shoulder=point(.631+.319*sample(),soil+delta*.49+height*(.48+.264*sample()),.716)
        const cap=point(.35+.218*sample(),soil+height*(.816+.202*sample()),.42)
        rim.push([skirt,lip,shoulder,cap])
      }
    }
    for(let j=0;j<rim.length;j++){
      const [a,k,p,f]=rim[j],[d,g,q,m]=rim[(j+1)%rim.length]
      const band=.83+.34*sample()
      b.facet([a,d,g,k],0x82745d,band,3.12)
      b.facet([k,g,q],0x998a75,band,3.12)
      b.facet([k,q,p],0x968571,band,3.12)
      b.facet([p,q,m,f],0x9d9282,band,3.12)
      b.facet([f,m,center],0xa89e8b,.88+.29*sample(),3.12)
      // Short rooted tufts break the silhouette at the two grassier stones.
      if(n>0&&sample()<.5)continue
      for(let i=0;i<11;i++){
        const x=-k[0]+.097*(sample()-.5),z=k[2]+.111*(sample()-.5)
        const y=ground.elevation(x,z),r=.0021+.003*sample()
        const a=sample()*6.28,dx=Math.cos(a)*r,dz=Math.sin(a)*r
        b.facet([[-x+dx,y-.017,z+dz,0,0],[-x-dx,y-.017,z-dz,1,0],
          [-x+.077*(sample()-.5),y+.035+.151*sample()**2,z+.069*sample(),.5,1]],
          sample()>.51?0x83733a:0x6c7426,.69+.45*sample(),4)
      }
    }
  }
}

// Wrap the guide as a solid curved section at the closest lookout.
// Its sag and diameter are estimates. The 2021 image resolves only
// the projected line, with breaks at two occupied places.
function guide(b,A,B,sag){
  const [x,y,z]=A,dx=B[0]-x,dz=B[2]-z
  const len=Math.hypot(dx,dz),parts=Math.max(6,Math.ceil(len*4.8)),sides=6
  let last
  for(let i=0;i<=parts;i++){
    const t=i/parts,h=y+(B[1]-y)*t-4*t*(1-t)*sag
    const row=[]
    for(let j=0;j<sides;j++){
      const angle=j*2*Math.PI/sides,u=.011*Math.cos(angle),v=.011*Math.sin(angle)
      row.push([x+dx*t+u*dz/len,h+v,z+dz*t-u*dx/len])
    }
    if(last)for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      b.quad(last[j],last[k],row[k],row[j],0xe5d7be,.89+.108*Math.sin(2*Math.PI*(j+.5)/sides))
    }
    last=row
  }
}

function marker(b,x,y,z,h,seed){
  const n=8,r0=.026+.003*seed(),r=r0-.003
  const rot=Math.PI*seed(),tint=seed()<.46?0x765f46:0x8a6d54
  const side=(a,r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]
  for(let j=0;j<n;j++){
    const a=rot+(j+1)*2*Math.PI/n,t=rot+j*2*Math.PI/n
    const bottom=side(a,r0,-.144),back=side(t,r0,-.144)
    const p=side(a,r,h+.055),q=side(t,r,h+.055)
    b.quad(bottom,p,q,back,tint,.77+.33*seed(),h+.15,.036,.226)
    b.tri(p,q,[x,y+h+.056,z],0xc0a682,.87+.13*seed())
  }
  b.tube(x,y-.071,z,r0*1.08,r0,.12,0x5c4a38,8,rot)
  for(const t of [-.011,.008])b.tube(x,y+h+t,z,r+.005,r+.005,.012,0xb9ac90,9,rot)
}

export function eastSteps(b,ground,shades){
  seatStones(b,ground,shades)
  const seed=random(134753)
  const [, ,w,route]=walks.splices[496973188]
  const [e,n]=route.at(-1),[u,v]=route.at(-2),r=.5*w/Math.hypot(e-u,n-v)
  const path=side=>{
    const x=e+side*r*(n-v),z=n-side*r*(e-u)
    return [-x,approachHeight(ground,x,z)+.042,z]
  }
  const level=(a,y)=>[a[0],y,a[2]]
  const bury=a=>level(a,Math.min(ground.elevation(-a[0],a[2])-.15,a[1]-.2))
  const board=(a,d,y,h,depth,tint)=>{
    const p=level(a,y),q=level(d,y)
    const length=Math.hypot(a[0]-d[0],a[2]-d[2])
    const x=(d[2]-a[2])*depth/length,z=(a[0]-d[0])*depth/length
    const left=[a[0]+x,y,a[2]+z],right=[d[0]+x,y,d[2]+z]
    const base=p=>level(p,y-h)
    b.quad(p,q,right,left,tint,.99,length,depth,.226)
    b.quad(base(p),base(q),q,p,tint,.67,length,h,.226)
    b.quad(base(left),base(right),right,left,tint,.81,length,h,.226)
    b.quad(left,p,base(p),base(left),tint,.68,depth,h,.23)
    b.quad(q,right,base(right),base(q),tint,.8,depth,h,.23)
  }
  // Gravel and short grass fill the last metre of each shoulder.
  // Start under the worn edges of the existing trail, then bury the
  // outer row in the surveyed slope. The guide posts cross the fill.
  const a=(e-u)/Math.hypot(e-u,n-v),c=(n-v)/Math.hypot(e-u,n-v)
  for(const side of [-1,1]){
    let prev
    for(let j=0;j<=46;j++){
      const tread=path(side),d=Math.max(0,(15-j)*.1)
      const s=-.21+Math.max(0,j-16)*.112
      const p=j<16?[tread[0]+d*a,0,tread[2]-d*c]:at(s,side<0?west:east,0)
      const bed=ground.elevation(-p[0],p[2])
      const start=j<=15?approachHeight(ground,-p[0],p[2])+.021:Math.max(bed,upper-.043-.302*(s+.21))
      const row=[],spread=.39+.136*seed()
      for(let k=0;k<=6;k++){
        const tuck=j<16?.31:.028
        const off=[-tuck,-.5*tuck,0,.21*spread,.44*spread,.69*spread,spread][k]
        const x=p[0]-c*off*side,z=p[2]-a*off*side
        const base=ground.elevation(-x,z)
        const h=j<16?approachHeight(ground,-x,z)+.019:start-.03
        const mix=Math.max(0,off/spread)
        const lip=(.009+.034*seed())*Math.sin(4.3*mix)
        const y=h+((base-.069)-h)*mix+lip
        row.push([x,y,z])
        if(!k||!prev)continue
        const patch=[prev[k-1],prev[k],row[k],row[k-1]]
        const mask=t=>Math.max(0,(t-1.7)/4)
        const uv=patch.map(([x,h,z],i)=>[x,h,z,mask(k-Number(i===0||i===3)),0])
        b.facet(uv,0x72673f,.93,.284)
        if(k<3||k>5||y<base-.046)continue
        // Roots lie on the same two triangles as the shoulder fill.
        for(let l=0;l<12;l++){
          const [A,B,C]=seed()<.5?patch:[patch[0],patch[2],patch[3]]
          const u=seed(),v=(1-u)*seed()
          const [x,h,z]=A.map((f,i)=>f*(1-u-v)+B[i]*u+C[i]*v)
          const w=.0018+.0029*seed(),a=6.28*seed(),dx=w*Math.cos(a),dz=w*Math.sin(a)
          const tip=[x+.049*(seed()-.49),h+.024+seed()**2*.104,z+.047*seed()]
          b.facet([[x+dx,h-.019,z+dz,0,0],[x-dx,h-.019,z-dz,1,0],[...tip,.5,1]],
            seed()>.58?0x867737:0x7d7b36,.78+.36*seed(),4)
        }
      }
      prev=row
    }
  }
  let left=at(-.21,west,upper),right=at(-.21,east,upper)
  const attach=(a,d)=>b.quad(a,d,bury(d),bury(a),0x615a4c,.83,1,1,.29)
  b.quad(path(-1),path(1),right,left,0x837865,.93,1,1,.29)
  attach(path(-1),left)
  attach(path(1),right)
  for(let j=0;j<risers.length;j++){
    const s=risers[j]+.022
    const y=upper-rise*j
    const A=at(s,west,y),B=at(s,east,y)
    const tone=seed()>.46?0x877f70:0x847d71
    b.quad(left,right,B,A,tone,.96,1,1,.31)
    attach(left,A)
    attach(right,B)
    if(j===risers.length-1)attach(level(A,y-rise),level(B,y-rise))
    b.quad(A,B,level(B,y-rise),level(A,y-rise),0x968573,.81,1,1,.31)
    // Narrow nosing, weathered side boards, and the outside joints.
    board(at(s-.001,west,y),at(s-.001,east,y),y+.008,.036,-.043,0xb19e81)
    const a=j?risers[j-1]+.022:-.21
    board(at(a,west-.003,y),at(s,west-.003,y),y+.017,.221,.039,0x918268)
    board(at(a,east+.003,y),at(s,east+.003,y),y+.011,.217,-.035,0x998873)
    if(j){
      const rail=at(s,-.338,y),back=at(risers[j-1]+.022,-.338,y)
      board(back,rail,y+.006,.13,.022,0x8f8169)
    }
    for(const offset of [-.587,.551]){
      const [x,,z]=at(s-.022,offset,y)
      b.tube(x,y+.005,z,.007,.006,.005,0x514e45,6)
    }
    // Shallow irregular chips at the side of the treads.
    if(j)for(let k=0;k<14;k++){
      const a=risers[j-1]+.055+seed()*(s-risers[j-1]-.111)
      const t=seed()>.52?-.47-.12*seed():.36+.2*seed()
      const [x,,z]=at(a,t,y),rad=.003+seed()*.012
      b.tube(x,y-.008,z,rad,.76*rad,.01+.003*seed(),seed()>.42?0x635b50:0xa09580,5)
    }
    left=level(A,y-rise)
    right=level(B,y-rise)
  }
  // The graded shingle at the bottom overlaps the foot of the last
  // board. Trace it in narrow bands to avoid a serrated corner.
  let prior
  for(let i=0;i<=9;i++){
    const row=[]
    for(let j=0;j<=12;j++){
      const t=j/12,s=i/9
      const p=at(2.859+.86*s,west-.072*s+t*(east-west+.134*s),0)
      const bed=ground.elevation(-p[0],p[2])
      const landing=bed+.018-.081*(s**4)-.042*(2*t-1)**8+.023*(seed()-.5)
      const y=landing+Math.max(0,upper-9*rise-.016-landing)*(1-s)**3
      row.push(level(p,y))
      if(i&&j)b.facet([[...prior[j-1],t-1/12,s-1/9],[...prior[j],t,s-1/9],
        [...row[j],t,s],[...row[j-1],t-1/12,s]],0x857664,.96,.29)
    }
    prior=row
  }
  // Poles have a short buried end. Most of the cord lies well above
  // the earth, crossing the two older tracks outside the turning area.
  let last
  for(let i=0;i<edge.length;i++){
    const [e,z]=edge[i],x=-e,y=ground.elevation(e,z)
    const h=.582+.065*seed()
    const p=[x,y+h,z]
    marker(b,x,y,z,h,seed)
    shades?.ambient?.(e,z,.086,.088,.19,.58,.246)
    if(last){
      const d=Math.hypot(last[0]-x,last[2]-z)
      guide(b,last,p,(.025+.016*seed())*d)
    }
    if(!i||i===edge.length-1){
      const top=path(i?1:-1)
      guide(b,level(top,top[1]+.58),p,.104)
    }
    last=p
  }
}
