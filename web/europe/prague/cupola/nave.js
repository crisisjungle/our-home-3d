// Coordinates in municipal metres. The three long roof planes were fitted
// separately to the 2023 IPR mesh. The pitch changes at the hip, on the two
// short wings and at the steeper lower apron beneath the drum.
import {lerp,seq,stone,trim,shade,deep,profile,white,centre,tau,bay} from './moulding.js'
const {min,max,abs,hypot,round,cos,sin,PI}=Math
const P=(a,b,c)=>[a,b,c]
const N=P(-.02299,.90824,54.5847)
const S=P(.01354,-.9197,52.9978)
const E=P(-.8895,.0059,59.0544)
const pitch=(p,x,z)=>p[0]*(x+600)+p[1]*(z+162)+p[2]
const crown=(p,x,z)=>[x,pitch(p,x,z),z]
const west=-624.328,mid=-587.54
const north=x=>-178.797+.02482*(x+608)
const base=x=>-147.9+1.444*(x+626.95)/57.171
const south=x=>base(x)-2.28
const lowerN=P(-.0749,.8674,54.7563)
const northHip=P(.4523,.5379,44.16)
const nose=P(.0169,.6151,51.0766)
const steeper=P(-.0203,1.4048,61.9509)
const turn=P(.0036,.9842,56.2316)
const transept=P(.5177,.0103,29.9914)
const chapelWest=P(.7486,.0594,24.1396)
const chapelEast=P(-.7263,-.0248,68.2351)
const slant=P(-.5605,.4768,67.5755)
const apse=P(-.9027,-.0055,76.2265)
const apseNorth=P(-1.0487,.2594,82.1232)
const apseSouth=P(-1.2685,-.0229,88.7376)
const southSteep=P(.0113,-1.4421,59.9673)
const sw=P(.0723,-1.4148,58.1147)
const collar=P(0,0,46.825)
const cheek=P(-.206,-.316,55.407)
const annexLeft=P(.6452,-.021,57.1508)
const annexRidge=P(.8428,.0004,61.5185)
const annexRight=P(-.7877,-.0313,31.721)
const ridge=(a,b,x)=>-162+((b[0]-a[0])*(x+600)+b[2]-a[2])/(a[1]-b[1])
const meet=(a,b,z)=>-600+((b[1]-a[1])*(z+162)+b[2]-a[2])/(a[0]-b[0])

// Non-overlapping convex charts. An upper or lower envelope is clipped
// exactly at the intersection of measured planes, including the oblique
// valleys. Keep the right-hand charts below the lantern or belfry.
const hi=(...a)=>({up:1,a}),lo=(...a)=>({up:-1,a})
const box=(l,r,n,s)=>[[l,n],[r,n],[r,s],[l,s]]
const northSlope=hi(lo(northHip,hi(nose,turn,steeper)),lowerN)
const cross=hi(lo(hi(annexLeft,annexRidge),annexRight),N)
const elbow=hi(transept,chapelWest)
const areas=[
 {key:'north',poly:[[west,north(west)],[mid,north(mid)],[mid,-165],[west,-165]],shape:lo(cross,E)},
 {key:'ridge',poly:[[west,-165],[mid,-165],[mid,south(mid)],[west,south(west)]],shape:lo(N,S,E)},
 {key:'aisle',poly:box(mid,-581.37,-176.16,-168.4),shape:lo(collar,northSlope)},
 {key:'hip',poly:box(mid,-581.37,-168.4,-153.8),shape:lo(N,S,E,P(0,0,48.39))},
 {key:'low',poly:[[mid,-153.8],[-569.779,-153.8],[-569.779,south(-569.779)],[mid,south(mid)]],
   shape:lo(collar,cheek,sw,southSteep)},
 {key:'northeast',poly:[[-581.37,-178.54],[-579.99,-180.34],[-575.46,-180.3],[-575.46,-177.26],
     [-581.37,-175.08]],shape:hi(nose,transept)},
 {key:'northeast2',poly:[[-581.37,-175.08],[-575.46,-177.26],[-575.46,-171.638],[-581.37,-171.638]],shape:lo(collar,hi(nose,turn,steeper,elbow))},
 {key:'chapel',poly:box(-575.46,-569.22,-180.3,-171.638),shape:lo(collar,hi(nose,turn,steeper,elbow))},
 {key:'cheek',poly:box(-581.37,-569.22,-171.638,-153.8),shape:lo(collar,cheek)},
 // The east eave reaches x=-559.59 at z=-180.3. It retreats a
 // further 25 mm by the apse. Keep the half-metre overhang above
 // the masonry visible from the northern party wall.
 {key:'east',poly:[[-569.22,-180.3],[-559.579,-180.3],
   [-559.604,-171.132],[-569.22,-171.132]],shape:chapelEast},
 {key:'flank',poly:[[-569.22,-171.132],[-561.066,-171.132],[-562.618,-167.63],
   [-569.22,-167.63]],shape:lo(collar,hi(chapelEast,lo(slant,apseNorth),P(0,0,42.219)))},
 {key:'apse',poly:box(-569.22,-562.618,-167.63,-154.83),shape:lo(collar,hi(P(0,0,42.213),lo(apse,apseNorth,apseSouth)))},
 {key:'tower',poly:box(-569.22,-562.618,-154.83,-150.59),shape:lo(collar,cheek,sw,hi(P(0,0,42.225),lo(apseSouth,apse)))},
 {key:'tie',poly:box(-569.779,-569.22,-153.8,-150.59),shape:lo(collar,cheek,southSteep)},
 {key:'turn',poly:box(-569.779,-567.65,-150.59,-147.74),shape:lo(collar,southSteep)}
]
// The west front has its own measured profile and material.

const volume=areas.map(({poly,key})=>{
  const cuts=[([,y])=>y-39.58]
  if(['east','chapel','northeast'].includes(key))cuts.push(([,y])=>46.94-y)
  if(key==='ridge'||key==='north')cuts.push(([,y])=>54.005-y)
  for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length]
    cuts.push(([a,,b])=>(b-z)*(u-x)-(a-x)*(v-z))
  }
  return {cuts,l:min(...poly.map(p=>p[0])),r:max(...poly.map(p=>p[0])),
    n:min(...poly.map(p=>p[1])),s:max(...poly.map(p=>p[1]))}
})
for(const [x0,x1,z0,z1] of [
  [-571.54,-566.025,-180.361,-174.943],
  [-587.571,-581.37,-178.028,-175.38],[-582.556,-576.186,-181.903,-176.83],
]){
  volume.push({l:x0,r:x1,n:z0,s:z1,cuts:[([,y])=>y-41.52,
    ([x])=>x-x0,([x])=>x1-x,([,,z])=>z-z0,([,,z])=>z1-z]})
}
// Shared return to the choir. Keep the lower church wall and the
// northernmost corner of the 556 bell tower in their own surveys.
volume.push({l:-562.701,r:-556.96,n:-181.41,s:-154.572,cuts:[
  ([,y])=>y-20.526,([x])=>x+562.701,([x])=>-556.96-x,
  ([,,z])=>z+181.41,([,,z])=>-154.572-z]})
// The 2023 church mesh also contains part of the two adjoining roofs
// (including the tall stack next to the north lantern). End it at the
// measured flashing on the party walls. quad.js supplies the other side.
for(const [l,r,n,s,baseY] of [
  [-626.79,-609.004,-186.05,-181.32,39.45],
  [-578.21,-559.454,-184.02,-180.84,39.51],
  [-572.18,-570.376,-181.52,-179.29,44.41]
])volume.push({l,r,n,s,cuts:[([,y])=>y-baseY,([x])=>x-l,([x])=>r-x,
    ([,,z])=>z-n,([,,z])=>s-z]})
function clip(poly,fn,keep=1){
  const out=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],s=keep*fn(a),t=keep*fn(b)
    if(s>=0)out.push(a)
    if(s*t<0)out.push(a.map((v,j)=>v+(b[j]-v)*s/(s-t)))
  }
  return out
}
// Clip only faces which intersect the replacement volume. UVs of the
// surviving edge fragments are interpolated at the actual intersections.
export function belowRoof(triangle){
  let parts=[triangle]
  const xs=triangle.map(v=>v[0]),zs=triangle.map(v=>v[2])
  const x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs)
  let changed=false
  for(const b of volume){
    if(x1< -623.24&&z0> -171.85&&z1< -155.18)continue
    if(x0>b.r||x1<b.l||z0>b.s||z1<b.n)continue
    const rest=[]
    for(const patch of parts){
      let p=patch
      const debris=[]
      for(const fn of b.cuts){
        const u=clip(p,fn)
        if(u.length<3){p=[];break}
        const v=clip(p,fn,-1)
        if(v.length>=3&&v.some(e=>fn(e)<0))debris.push(v)
        p=u
      }
      if(p.length>=3){changed=true;rest.push(...debris)}
      else rest.push(patch)
    }
    parts=rest
    if(!parts.length)break
  }
  return changed?parts:null
}

function cuts(poly,p){
  if(poly.length<3)return []
  if(Array.isArray(p))return [{poly,p}]
  let result=cuts(poly,p.a[0])
  for(const other of p.a.slice(1)){
    const next=[]
    for(const {poly,p:a} of result)for(const {poly:v,p:b} of cuts(poly,other)){
      const fn=([x,z])=>p.up*(pitch(a,x,z)-pitch(b,x,z))
      const u=clip(v,fn),w=clip(v,fn,-1)
      if(u.length>=3)next.push({poly:u,p:a})
      if(w.length>=3)next.push({poly:w,p:b})
    }
    result=next
  }
  return result
}
const coverage=(poly)=>abs(poly.reduce((s,[x,z],i)=>{
  const [a,b]=poly[(i+1)%poly.length];return s+(x-a)*(z+b)
},0))*.5
export const courses=areas.flatMap(({key,poly,shape})=>{
  const r=cuts(poly,shape).filter(v=>coverage(v.poly)>1.e-6)
  if(abs(coverage(poly)-r.reduce((a,b)=>a+coverage(b.poly),0))>.0001)
    throw Error('Incomplete roof at '+key)
  return r.map(a=>({...a,key}))
})

// The two broad valley gutters on either side of the north crease are
// visible in the original, including the folded lip and transverse joints.
const lead=0x657472,edge=0x827e74
function flashing(m,fn,n,withRims=true){
  m.copper.grid(n,4,(u,v)=>fn(u,2*v-1),lead)
  if(withRims)for(const d of [-1,1])m.copper.pipe(seq(n,t=>fn(t,d)),.018,edge,5)
  const cap=round(n*.5)
  for(let i=1;i<cap;i++)m.copper.pipe(seq(4,v=>fn(i/cap,v*2-1)),.012,0x717975,4)
}
function crease(m){
  const metal=m.copper
  const ridgeCap=(a,b,n=0)=>{
    const pos=t=>a.map((q,i)=>lerp(q,b[i],t))
    n=n||max(1,round(hypot(...a.map((q,i)=>b[i]-q))/.368))
    for(let i=0;i<n;i++){
      const p=pos(i/n),q=pos((i+1.077)/n)
      m.stone.pinch(p,q,.101,.122,[0xa45138,0xb65d40,0xa9593a,0xab5131,0xb16b4e][i%5],7)
    }
  }
  const hip=crown(N,-594.06128,-162.74945)
  ridgeCap(crown(N,-624.228,ridge(N,S,-624.228)),hip)
  for(const p of [N,S])ridgeCap(hip,crown(p,mid,ridge(p,E,mid)))
  ridgeCap(crown(steeper,-587.02,ridge(steeper,northHip,-587.02)),
    crown(steeper,-581.611,ridge(steeper,northHip,-581.611)))
  const top=z=>crown(annexRight,meet(annexRidge,annexRight,z),z)
  const end=-171.61267
  ridgeCap(top(-179.03),top(end))
  const cap=z=>crown(chapelWest,meet(chapelWest,chapelEast,z),z)
  ridgeCap(cap(-180.44),cap(-179.228))
  ridgeCap(cap(-176.102),cap(-171.09))
  flashing(m,(t,u)=>{
    const z=lerp(-174.194,-169.409,t)
    const x=meet(lowerN,northHip,z)+u*.42
    const h=max(pitch(lowerN,x,z),pitch(northHip,x,z))+.056
    return [x,h+abs(u)*.021,z]
  },12)
  flashing(m,(t,u)=>{
    const z=lerp(-174.883,-168.382,t)
    const x=mid+u*.133
    const h=pitch(u<0?N:lowerN,x,z)
    return [x,h+.103,z]
  },16)
  flashing(m,(t,u)=>{
    const x=lerp(-579.497,-569.231,t)
    const z=lerp(-179.533,-171.586,t)+u*.252
    return [x,max(...[transept,chapelWest,nose,turn,steeper].map(p=>pitch(p,x,z)))+.037,z]
  },23)
  flashing(m,(t,u)=>{
    const x=lerp(mid,-581.488,t),z=lerp(-150.818,-153.382,t)+u*.153
    return [x,min(pitch(southSteep,x,z),pitch(sw,x,z),46.825)+.026,z]
  },11)
  // The wing valleys run into the two pitches of the cloister.
  for(const p of [annexLeft,annexRight]){
    const hi=p===annexLeft
    const leg=hi?-624.255:-609.267
    flashing(m,(t,u)=>{
      const x=lerp(leg,-618.057,t),lower=p===annexLeft&&x> -620.78424?annexRidge:p
      const z=ridge(N,lower,x)+u*.231
      return [x,max(pitch(N,x,z),pitch(lower,x,z))+.059,z]
    },13)
  }
  flashing(m,(t,u)=>{
    const x=lerp(-623.823,mid,t),z=south(x)+u*.097
    return [x,pitch(S,x,z)+.034,z]
  },45,false)
  const gutter=x=>crown(N,x,north(x)+.071)
  metal.pipe(seq(24,t=>gutter(lerp(-609.54,mid,t))),.096,0x566465,8)
  // Hipped strip at the east foot of the tambour, behind the belfry.
  flashing(m,(t,u)=>{
    const x=lerp(-569.266,-562.501,t)
    const z=-171.668+max(0,x+569.22)*(-.031)+u*.131
    return [x,pitch(chapelEast,x,z)+.043,z]
  },16)
}

// The belfry stands inside a staggered re-entrant corner. The street
// attic closes the south return up to x=-569.779. Continue that course
// into the splayed piers, with a separate shallower strip by the apse.
function junction(m){
  const slab=(x0,x1,z0,z1,h,H,c)=>{
    const f=(x,y,z)=>[x,y,z]
    const a=f(x0,h,z0),b=f(x1,h,z0),d=f(x0,h,z1),e=f(x1,h,z1)
    const t=([x,,z])=>[x,H,z]
    const g=m.stone
    g.quad(t(a),t(d),t(e),t(b),c)
    for(const [p,q] of [[a,b],[b,e],[e,d],[d,a]])g.quad(p,q,t(q),t(p),c)
  }
  slab(-562.64,-560.95,-156.92,-153.328,38.656,42.211,0xb5a48d)
  slab(-561.21,-560.901,-154.857,-153.395,39.418,43.149,stone)
  slab(-561.289,-560.875,-154.869,-153.36,43.142,43.328,0xb8ad9a)
  slab(-560.87,-558.363,-155.602,-153.612,38.245,39.581,0xc7bca9)
  slab(-560.79,-558.281,-155.743,-153.5,39.479,39.674,0x89928a)
  const [a,b]=[-569.779,-567.17]
  slab(a,b,-149.074,-146.37,38.91,39.51,0xafa18f)
  slab(a,b,-148.777,-147.112,39.214,41.829,0xb8ab99)
  slab(a,b,-148.179,-147.009,41.806,42.344,0xc1b5a3)
  slab(a,b,-147.993,-147.087,42.339,42.454,shade)
  slab(-568.867,b,-148.03,-147.111,42.445,43.183,stone)
  slab(a,b,-147.975,-147.076,43.126,43.341,stone)
  for(const x of [-569.534,-569.141]){
    m.stone.lathe((x,y,z)=>[x,y,z],x,-147.463,[[42.427,.134],[42.551,.136],[42.647,.082],
      [42.731,.133],[42.804,.153],[42.981,.073],[43.106,.165],[43.162,.165]],0xbcad96,9)
  }
  // Folded copper shelf that follows the recessed front of the tower.
  m.copper.grid(7,2,(u,v)=>[lerp(a,b,u),39.57-v*.341,lerp(-147.18,-146.002,v)],0x688273)
}

// V192 shows the north return from the abbot's court. The coping
// follows a curve, two rectilinear turns and the short side by the valley.
// Four balusters fill each open bay and the newels are solid masonry.
function rail(m){
  const top=43.382
  const line=(a,b)=>t=>a.map((f,i)=>lerp(f,b[i],t))
  const q0=[-576.184,-181.313],q1=[-578.921,-181.313],q2=[-581.883,-179.075],
    q3=[-581.918,-177.392],q4=[-587.198,-177.398],q5=[-587.196,-174.746]
  const turn=t=>{
    const a=t*PI*.405
    return [q1[0]-(q1[0]-q2[0])*sin(a)/sin(PI*.405),
      q1[1]+(q2[1]-q1[1])*(1-cos(a))/(1-cos(PI*.405))]
  }
  const rail=(fn,count,open=true,segments=1)=>{
    const pt=(t,y,z)=>{
      const [x0,z0]=fn(t),[x,z1]=fn(t+.0001)
      const r=hypot(x-x0,z1-z0)
      return [x0+(z1-z0)*z/r,y,z0-(x-x0)*z/r]
    }
    const first=fn(0),last=fn(1),length=hypot(first[0]-last[0],first[1]-last[1])
    function tier(a,b,profile,c,n=segments){
      const sample=(u,v,i,j)=>pt(lerp(a,b,u),...profile[j])
      m.stone.grid(n,profile.length-1,sample,c)
      for(const t of [a,b]){
        const h=profile[0][0],y=max(...profile.map(a=>a[0]))
        if(y>h)m.stone.quad(pt(t,h,profile[0][1]),pt(t,h,profile[1][1]),
          pt(t,y,profile[1][1]),pt(t,y,profile[0][1]),c)
      }
    }
    const t0=-.076/length,t1=1+.076/length
    tier(t0,t1,[[39.43,.344],[39.43,-.274],[41.877,-.274],[41.877,.344]],0xcabbab)
    tier(t0,t1,[[41.825,.309],[41.825,-.302],[42.024,-.302],[42.071,-.286],
      [42.091,-.264],[42.091,.309],[41.825,.309]],0x8f8070)
    tier(t0,t1,[[43.113,.245],[43.113,-.238],[43.145,-.271],[43.294,-.274],
      [43.311,-.306],[top,-.306],[top,.305],[43.113,.305]],stone)
    const cube=(a,b)=>tier(a,b,[[42.079,.245],[42.079,-.242],[43.123,-.242],[43.123,.245]],0xb3a58e,1)
    if(!open){cube(t0,t1);return}
    const B=.294/length
    for(let j=0;j<=count;j++)cube(j/count-B,j/count+B)
    for(let i=0;i<count;i++){
      const start=i/count+B,end=(i+1)/count-B
      for(let j=0;j<4;j++){
        const t=lerp(start,end,(j+.5)/4)
        const p=(x,y,z)=>pt(t+x/length,y,z)
        // The neck, rounded swell and separate cap remain visible through the rail.
        m.stone.lathe(p,0,0,[[42.075,.172],[42.16,.172],[42.176,.157],
          [42.209,.111],[42.357,.098],[42.479,.155],[42.521,.173],
          [42.63,.171],[42.745,.098],[42.93,.081],[42.97,.135],
          [43.013,.111],[43.027,.182],[43.132,.182]],0xbbaa95,8)
      }
    }
  }
  rail(line(q0,q1),1)
  rail(turn,2,true,22)
  rail(line(q2,q3),1,false)
  rail(line(q3,q4),2)
  rail(line(q4,q5),1)
  const sill=(x,z)=>[x,41.812,z]
  function floor(poly){
    for(let i=2;i<poly.length;i++)m.stone.tri(sill(...poly[0]),sill(...poly[i-1]),sill(...poly[i]),0x716354)
  }
  floor(box(-587.34,-581.29,-177.45,-174.656))
  floor([q0,...seq(21,turn),q3,[-581.871,-175.057],[-575.7,-175.054]])
  // The short line from the old western dormitory roof continues
  // under the balcony. A drip course follows the real eave.
  const f=(u,v)=>[lerp(-587.56,-582.063,u),lerp(40.099,39.608,v),lerp(-177.596,-178.464,v)]
  m.tiles.grid(12,3,f,white,'panRoof',(u,v)=>[1.8*u,.31*v])
  m.copper.quad(f(0,1),f(1,1),[-582.063,39.47,-178.464],[-587.56,39.47,-178.464],0x647575)
}

// Positions of the leading edges extracted from the IPR height residuals.
// The northern strip in V192 resolves five pans over each shutter.
const northWindows=[
  [-607.51,-176.62],[-599.01,-176.55],[-591.609,-176.309],
  [-617.54,-171.307],[-611.53,-171.134],[-603.738,-170.96],[-596.267,-170.917],[-588.74,-170.592],
  [-620.49,-165.76],[-614.456,-165.643],[-607.608,-165.421],[-599.23,-165.432]
]
const southWindows=[
  [-616.66,-158.27],[-608.882,-158.28],[-602.975,-158.099],[-594.51,-158.122],
  [-616.679,-150.836],[-603.185,-150.523],[-594.748,-150.258]
]
function vent(m,p,x,z,dx,dz,y=null,width=1.184,height=.74){
  const advance=-(dx*p[0]+dz*p[1])
  const turn=dz*p[0]-dx*p[1]
  const base=y??pitch(p,x,z)
  const f=(s,h,r)=>[x+dx*r+dz*s,base+h+s*turn,z+dz*r-dx*s]
  const w=width*.5
  const pitchH=advance*.561
  const end=-height/(advance-pitchH)
  const g=m.stone
  const plaster=0xc6a089,frame=0x634c43
  const upright=(s,d,h0,h1,r,c)=>g.panel(f,s,h0,h1,r,d,c)
  upright(0,width-.057,-.075,height,.002,0x302729)
  upright(0,width-.054,-.076,.105,.026,plaster)
  for(const s of [-1,1]){
    upright(s*(w-.095),.132,.089,height-.076,.036,plaster)
    const a=f(s*(w-.029),-.084,.036),b=f(s*(w-.029),height-.061,.036)
    g.tri(a,b,f(s*(w-.029),height-pitchH*end-.063,end),plaster)
    upright(s*(w-.185),.044,.107,height-.087,.062,frame)
    g.quad(f(s*(w-.162),.089,-.031),f(s*(w-.162),.089,.065),
      f(s*(w-.162),height-.094,.065),f(s*(w-.162),height-.094,-.031),0x54423a)
  }
  for(let i=0;i<4;i++){
    const h=.166+(height-.31)*i/4
    g.quad(f(-w+.152,h,.052),f(w-.152,h,.052),f(w-.152,h+.035,.014),f(-w+.152,h+.035,.014),0x615c56)
  }
  const sill=[[.132,-.055],[.124,.091],[.061,.127],[.042,.123]]
  g.cornice(f,w-.011,0,0,sill,0xb8997c)
  g.cornice(f,w+.011,height,0,[[-.046,-.02],[-.047,.071],[-.116,.071],[-.113,-.022]],frame)
  const top=(s,t)=>f(s,height-pitchH*t+.015,t)
  const count=round(width/pan)
  const len=hypot(1,pitchH)
  m.tiles.grid(count,4,(u,v)=>top((2*u-1)*w,lerp(end,.133,v)),white,'panRoof',
    (u,v)=>[(.85+count*u)/13,v*(.133-end)*len/(10*lap)])
  for(let i=0;i<count;i++){
    const s=((i+.5)/count*2-1)*w
    g.pinch(top(s,-.131),top(s,.143),.054,.06,0xb06c55,6)
  }
  // Close the underside of the short overhang even along the steepest
  // roof pitch. The tiles and the cheek walls have different widths.
  const under=(s,t)=>f(s,height-pitchH*t-.067,t)
  for(const d of [-1,1])g.quad(top(w*d,.133),top(w*d,end),under(w*d,end),
    under(w*d,.133),plaster)
  g.quad(top(-w,.133),top(w,.133),under(w,.133),under(-w,.133),0x835d4c)
  g.quad(under(-w,.133),under(-w,end),under(w,end),under(w,.133),0x653e34)
}
// Both short choir dormers have a nearly level short ridge and two
// raking sides. Fit the unequal eaves separately at these two stations.
// Parameters and an independent section run are in residuals.py.
function gable(m,x,z,run,fit){
  const [peak,offset,fall,slope,skew,difference]=fit
  const f=(u,h,d)=>[x+d,h,z+u]
  const g=m.stone
  const w=.812,bottom=42.094,edge=.724
  function roof(s,u,v){
    const d=.128-v*run,dx=x+564+d
    return f(lerp(offset+skew*dx,w*s,u),peak+slope*dx-u*(fall-s*difference),d)
  }
  // Use the two real pitched planes to locate the wall joints. In
  // particular, the ridge is offset so the left and right returns have
  // different heights even where the fascia runs level.
  function under(s,u,v){
    const p=roof(s,u,v)
    p[1]-=.07
    return p
  }
  function meet(s,v){
    const centre=roof(s,0,v)[2]-z
    return under(s,(s*edge-centre)/(s*w-centre),v)
  }
  const face=.128/run
  const fascia=peak-fall-abs(difference)-.061
  g.panel(f,0,bottom,fascia,0,2*edge,0xc6967d)
  for(const s of [-1,1]){
    const start=under(s,0,face)
    const side=(u,v)=>{
      const a=meet(s,lerp(face,1,v))
      a[1]=lerp(bottom,a[1],u)
      return a
    }
    g.grid(2,4,side,0xb58c72)
    g.quad(f(start[2]-z,fascia,0),f(s*edge,fascia,0),
      meet(s,face),start,0xc6967d)
    m.tiles.grid(4,7,(u,v)=>roof(s,u,v),0xffefdb,'panRoof',
      (u,v)=>[v*run/(13*pan),u*hypot(fall-s*difference,w-s*offset)/(10*lap)])
    g.pinch(roof(s,0,0),roof(s,1,0),.064,.067,0x97624d,6)
    g.grid(1,7,(u,v)=>u?roof(s,1,v):under(s,1,v),0x755142)
    g.grid(4,7,(u,v)=>under(s,u,v),0x694637)
    g.grid(4,1,(u,v)=>v?roof(s,u,0):under(s,u,0),0x895438)
    const rear=under(s,0,1)
    g.quad(f(rear[2]-z,bottom,.128-run),f(s*edge,bottom,.128-run),
      meet(s,1),rear,0xbb886e)
  }
  g.pinch(roof(1,0,0),roof(1,0,1),.06,.064,0xa77159,7)
  g.panel(f,0,42.426,43.524,.012,1.032,0x734d3c)
  g.panel(f,0,42.487,43.456,.033,.879,0x362c28)
  for(let i=0;i<7;i++){
    const h=42.521+.134*i
    g.quad(f(-.443,h,.072),f(.443,h,.072),f(.443,h+.079,.027),f(-.443,h+.079,.027),0x635247)
  }
  g.cornice(f,.562,42.418,0,[[.057,-.02],[.032,.146],[-.054,.156],[-.063,-.02]],0x937460)
}
function vents(m){
  for(const [x,z] of northWindows)vent(m,N,x,z,0,-1)
  for(const [x,z] of southWindows)vent(m,S,x,z,0,1,null,1.37,.82)
  for(const [x,z] of [[-562.239,-178.92],[-562.42,-173.17]])vent(m,chapelEast,x,z,1,0,null,1.344,.819)
  vent(m,apse,-564.21,-164.533,1,0,null,1.217,.69)
  gable(m,-563.183,-169.191,2.71,[44.579,.1168,.6231,.0006,-.0129,-.11])
  gable(m,-563.149,-155.667,2.647,[44.5516,.0641,.5936,-.0096,-.0501,.0713])
  vent(m,southSteep,-577.322,-150.61,0,1,null,1.35,.796)
  vent(m,sw,-570.159,-149.947,0,1,43.599,1.22,.92)
  // The larger southern opening has a distinct gable, not a lean-to.
  const cx=-608.654,front=-150.265,a=44.827
  const f=(x,y,z)=>[cx+x,y,front+z]
  m.stone.panel(f,0,41.822,44.043,0,1.921,0x8c7d68)
  m.stone.panel(f,0,42.166,43.915,.017,1.579,0x312f2c)
  for(let i=0;i<10;i++)m.stone.panel(f,0,42.2+.164*i,42.264+.164*i,.036,1.587,0x615a50)
  m.stone.tri(f(-.946,44.013,0),f(0,a,0),f(.946,44.013,0),0xbcab93)
  for(const d of [-1,1]){
    const y=a-.83
    m.stone.tri(f(d*.925,41.894,0),f(d*.925,y,0),f(d*.925,y,-2.63),0xb9ab99)
    m.tiles.grid(6,7,(u,v)=>f(d*v*.985,a-v*.866,.121-3.158*u),white,'panRoof',
      (u,v)=>[u*1.024,v*.398])
    m.copper.pinch(f(d*.984,a-.866,.12),f(0,a,.12),.066,.07,0x817e6e,6)
  }
  m.copper.pinch(f(0,a,.16),f(0,a,-3.12),.071,.074,0x807565,6)
}

// A strip of 13 x 10 photographed pans fills one wrapping texture.
// Follow the surface distance down slope, not the plan distance.
const pan=.235788,lap=.33027
function tex(p,x,z){
  const d=hypot(p[0],p[1])||1,a=p[0]/d,b=p[1]/d
  const dx=x+588.552,dz=z+171.275
  return [(-b*dx+a*dz)/(13*pan),-(a*dx+b*dz)*hypot(1,d)/(10*lap)]
}
function bisect(poly,axis,draw){
  if(poly.length<3||coverage(poly)<1e-7)return
  const v=poly.map(p=>p[axis]),a=min(...v),b=max(...v)
  if(b-a>.682){
    const fn=q=>q[axis]-(a+b)*.5
    bisect(clip(poly,fn),axis,draw)
    bisect(clip(poly,fn,-1),axis,draw)
  }else if(!axis)bisect(poly,1,draw)
  else draw(poly)
}
function plate(m,poly,p,key){
  const colour=key==='east'||key==='flank'||key==='apse'?0xffedce:0xfff4ee
  bisect(poly,0,v=>{
    for(let j=1;j<v.length-1;j++){
      const tri=[v[0],v[j+1],v[j]]
      if(coverage(tri)<.000015)continue
      m.tiles.clay(tri.map(([x,z])=>crown(p,x,z)),tri.map(([x,z])=>tex(p,x,z)),colour)
    }
  })
  // Face the open end of the eaves and close each change of pitch down
  // to the wall. Interior divisions already meet along a shared line.
  const outline=areas.find(a=>a.key===key).poly
  for(let i=0;i<poly.length;i++){
    const v=poly[i],w=poly[(i+1)%poly.length]
    const [x,z]=v,[u,t]=w
    if(hypot(x-u,z-t)<.001)continue
    const e=outline.some(([x0,z0],k)=>{
      const [x1,z1]=outline[(k+1)%outline.length]
      const off=(x,z)=>(x-x0)*(z1-z0)-(z-z0)*(x1-x0)
      return abs(off(x,z))+abs(off(u,t))<.00001
    })
    if(!e)continue
    const a=crown(p,x,z),b=crown(p,u,t)
    m.stone.quad(a,b,[u,b[1]-.114,t],[x,a[1]-.114,z],0x685045)
    m.stone.quad([x,a[1]-.114,z],[u,b[1]-.114,t],[u,min(39.36,b[1]-.14),t],[x,min(39.36,a[1]-.14),z],0x948679)
  }
}
export function nave(m){
  for(const {p,poly,key} of courses)plate(m,poly,p,key)
  rail(m)
  vents(m)
  crease(m)
  junction(m)
}
