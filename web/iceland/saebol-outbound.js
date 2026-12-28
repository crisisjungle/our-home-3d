// Grundarfjörður, western approach to Route 54. Stations increase into
// town, starting at OSM node 693645073. Positive offsets face the bay.
// Footprints and road paint from Grundarfjörður's 2025 orthophoto,
// heights and sections estimated from Kjarrval's KartaView sequences
// 2855610/469–497 and 2855622/41,401,407 and the westbound July 2025
// view of the cattle grid (ExploreNorth, europe23-5956).
import survey from './map.json'
import {pave} from './paving.js'

const line=id=>survey.roads.find(([k])=>id===k)[2]
const route=[...line(543484977),...line(543484979).slice(1,5)]
const spans=[]
let length=0
for(let i=1;i<route.length;i++){
  const [e,n]=route[i-1],[x,z]=route[i],l=Math.hypot(x-e,z-n)
  spans.push({e,n,c:(x-e)/l,s:(z-n)/l,start:length,end:length+l})
  length+=l
}
// Keep the centre and the two verges continuous at the bends. Both
// adjoining faces use the same mitre, including the long western straight.
function axis(t){
  const i=spans.findIndex(v=>v.end>=t)
  const {e,n,c,s,start,end}=spans[i]
  const edge=t-start<end-t?i-1:i+1,near=spans[edge]
  const f=Math.max(0,1-Math.min(t-start,end-t)/3)
  const slide=near?f*(s*near.c-c*near.s)/(1+c*near.c+s*near.s):0
  return {e:e+c*(t-start),n:n+s*(t-start),c,s,dx:c*slide-s,dz:s*slide+c}
}
const islands=[
  // station, half length, half width, pedestrian cut
  [368.35,7.09,1.31,0],[500.05,6.31,1.06,0],[593.6,6.39,1.09,1.42]
]
const asphalt=1.19,grit=1.201,bitumen=0x515153,paint=0xdcdad0
function spread(t){
  for(const [m,l,w] of islands){
    const q=Math.max(0,(Math.abs(t-m)-l*.47)/18)
    if(q<1)return w*(1-q*q*(3-2*q))
  }
  return 0
}
const grid=219.37,halfGrid=1.45,west=grid-halfGrid-.06,east=grid+halfGrid+.06
const cuts=[0,108,138,150,162,206,west,east,265,288,298,335,374,397,401,430,455,469,530,544,575,584,606,621,639]
for(const {end} of spans)if(end<639)cuts.push(end)
// The measured paint follows a bend, not a corner at each OSM vertex.
// Round the lines only, within the original paved surface. At the
// sharpest turn the displacement is 29 cm, within the 46 cm margin.
const bends=[]
for(let i=1;i<spans.length;i++){
  const a=spans[i-1],b=spans[i],m=b.start
  if(m<190||m>310)continue
  bends.push([m,(a.c*b.s-a.s*b.c)/(1+a.c*b.c+a.s*b.s)])
  for(const d of [-6.2,-3.1,-1.4,1.4,3.1,6.2])cuts.push(m+d)
}
function paintShift(k){
  for(const [m,tan] of bends){
    const x=Math.abs(k-m)/6.2
    if(x<1)return 3.1*tan*(1-x)**2
  }
  return 0
}
for(const [m] of islands)for(let i=-22;i<=22;i+=2)cuts.push(m+i)
cuts.sort((a,z)=>a-z)
const sections=cuts.flatMap((a,j)=>{
  if(j===cuts.length-1)return [a]
  const z=cuts[j+1],count=Math.ceil((z-a)/8)
  return Array.from({length:count},(_,i)=>a+(z-a)*i/count)
})
// Distance eastward along the main road from the E1824.1 junction.
export const outletCuts=sections.filter(t=>t>=spans.at(-1).start).map(t=>t-spans.at(-1).start)
export function outletRadius(t){
  return 3.6+spread(spans.at(-1).start+t)
}

export function outbound(b,ground,shades,obstacle){
  // Reuse the road's actual triangle cutter. The original road is 92 mm
  // over the ground. Linear offsets on the clipped vertices let each
  // shoulder meet that datum at one edge and the grass at the other.
  function patch(a,d,c,f,tint,kind=asphalt,light=1){
    const corners=[a,d,c,f].map(([t,r])=>{
      const q=axis(t)
      return [-q.e-q.dx*r,0,q.n+q.dz*r]
    })
    const sink={facet(points){
      const face=points.map(([x,h,z,u,v])=>{
        const lift=u>v?a[2]*(1-u)+d[2]*(u-v)+c[2]*v:a[2]*(1-v)+f[2]*(v-u)+c[2]*u
        return [x,h+lift,z,u,v]
      })
      b.facet(face,tint,light,kind)
    }}
    pave(sink,ground,corners,tint,asphalt)
  }
  function strip(t,u,r,s,y,tint,kind=asphalt,light=1){
    patch([t,r,y],[t,s,y],[u,s,y],[u,r,y],tint,kind,light)
  }
  function cover(t,u,mid,width=.104,color=paint){
    const center=p=>(typeof mid==='function'?mid(p):mid)+paintShift(p)
    function part(x,z){
      const r=center(x),s=center(z),w=width/2
      patch([x,r-w,.009],[x,r+w,.009],[z,s+w,.009],[z,s-w,.009],color)
    }
    if(mid===0&&t<315&&u>189)for(const k of sections){
      if(k<=t||k>=u)continue
      part(t,k)
      t=k
    }
    part(t,u)
  }
  function frame(t,r,draw){
    const {e,n,c,s}=axis(t)
    const x=e-s*r,z=n+c*r,y=ground.elevation(x,z)
    const bound=(w,d,h)=>obstacle(x,z,w,d,y+h,-s,c)
    b.frame([-x,z],s,c,()=>draw(y,bound))
  }
  // The wider part of the paved road is confined to the three refuges.
  // Preserve the gravel footway (way 1591303594) and each side turning.
  for(let j=1;j<sections.length;j++){
    const t=sections[j-1],u=sections[j],center=(t+u)*.5
    for(const dir of [-1,1]){
      const edge=k=>dir*(3.6+spread(k))
      const start=k=>[k,dir*3.57,-.007]
      const rim=k=>[k,edge(k),0]
      if(spread(t)+spread(u)>0)patch(start(t),rim(t),rim(u),start(u),bitumen,asphalt,.97)
      const turn=dir>0?[[150,162],[455,469],[530,544],[606,621]]:[[108,138],[288,298],[397,430],[575,584]]
      if(turn.some(([l,h])=>center>l&&center<h))continue
      const shoulder=k=>{
        const width=k<355?(dir<0?1.06:.43)+.13*Math.sin(k*1.23)+.05*Math.sin(k*.31):.31
        return [k,edge(k)+dir*width,-.10]
      }
      if(dir<0&&t>=138&&t<397){
        const foot=k=>[k,edge(k)-.36,-.022]
        const outer=k=>[k,edge(k)-1.09,-.058]
        patch(rim(t),foot(t),foot(u),rim(u),0x766756,grit)
        patch(foot(t),outer(t),outer(u),foot(u),0x766756,grit)
      }else patch(rim(t),shoulder(t),shoulder(u),rim(u),0x766756,grit)
      const endOfLine=dir<0?377:397
      if(t<endOfLine&&(u<=west||t>=east))cover(t,Math.min(endOfLine,u),k=>dir*(3.14+spread(k)),.103,0xc5c2b3)
    }
  }
  // Inbound dashes grow shorter on the last bend. The solid approach
  // stripes peel away from each other at the two rounded noses.
  function dashes(a,z,step,ink){
    for(let t=a;t<z-.2;t+=step)cover(t,Math.min(z,t+ink),0)
  }
  dashes(.26,58,12,3.1)
  dashes(59.6,217.5,4.02,2.93)
  dashes(221.24,320,4.02,2.93)
  dashes(397.3,475,4.02,2.93)
  dashes(518.2,576,4.02,2.93)
  dashes(612.6,639,4.02,2.93)
  for(const [m,l,w,gap] of islands){
    const half=gap||.01
    for(const face of [-1,1]){
      const limit=m<400?(face<0?320:397.1):m<550?(face<0?475:518):(face<0?576:612.5)
      const k=m+face*(l-1.48)
      for(let i=0;i<7;i++){
        const t=k+(limit-k)*i/7,u=k+(limit-k)*(i+1)/7
        cover(t,u,v=>face*w*1.045*((v-limit)/(k-limit))**1.36,.122)
      }
      // Low cut kerbs with a continuous, unobstructed opening at the
      // crossing. A rounded yellow rim surrounds the stone pavers.
      const rows=[half,l*.48,l-1.4,l-.87,l-.43,l-.18,l-.055,l]
      const rad=[1,1,.94,.86,.69,.46,.27,.023]
      function section(i,r,h){return [m+face*rows[i],r*rad[i]*w,h]}
      for(let i=0;i<rows.length-1;i++){
        const top=(j,r)=>section(j,r,.103)
        const fill=i>4?0xb69d51:i%2===0?0x9c8f80:0xa19688
        patch(top(i,-1),top(i,1),top(i+1,1),top(i+1,-1),fill,.31)
        for(const side of [-1,1]){
          const outer=j=>section(j,side*1.07,.002)
          const lip=j=>section(j,side*.89,.107)
          const curb=i>1?0xe6c252:0xa49b8b
          patch(outer(i),top(i,side),top(i+1,side),outer(i+1),curb)
          patch(top(i,side),lip(i),lip(i+1),top(i+1,side),curb)
        }
      }
      if(gap){
        const u=m+face*gap
        patch([u,-w,.103],[u,w,.103],[u-face*.13,w,.006],[u-face*.13,-w,.006],0xa89885)
      }
      // Keep the registered walking centre clear of both steel posts.
      // Their slight offset within the island is intentional.
      frame(m+face*(l-1.58),-face*.78,(h,limit)=>{
        b.tube(0,h+.16,0,.035,.025,.78,0x858683)
        blueArrow(b,face,h+.93)
        limit(.52,.15,1.19)
      })
    }
    if(gap)for(const r of [-3.87,-2.64,2.64,3.87])strip(m-1.22,m+1.22,r-.205,r+.205,.008,paint)
  }
  cattleGrid(b,frame,strip)
  for(const t of [108.6,153.1,196.6,239.2,281.2,324.1,366.4,407,451.2,493.3,533.4,572.2,612.1]){
    // Here the gravel trail comes within 4.9 m of the centre line.
    const warning=t===239.2
    frame(t,(warning?-4.22:-4.74)-spread(t),(y,limit)=>{
      lamp(b,y,limit,t>=366)
      if(warning)bumpWarning(b,y)
    })
  }
  townSigns(b,frame)
}

// The face is visible from +z if face = 1, from -z otherwise.
// The same arrow is used on the crossing immediately outside Sæból.
export function blueArrow(b,face,h){
  b.slab(0,h-.07,0,.082,.105,.084,0x858683)
  const p=(x,y,z)=>[x*face,h+y,face*z]
  function ring(r,z){
    const points=[]
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9
      points.push([...p(r*Math.cos(a),r*Math.sin(a),z),0,0])
    }
    return points
  }
  const back=ring(.242,.036),front=ring(.242,.056)
  b.facet(back,0xb6b9b7,.84,0)
  b.facet(front,0xf8f6ed,1,0)
  for(let i=0;i<18;i++){
    const j=(i+1)%18
    b.quad(front[i].slice(0,3),front[j].slice(0,3),back[j].slice(0,3),back[i].slice(0,3),0x818384)
  }
  b.facet(ring(.219,.06),0x155499,1,0)
  const q=(x,y)=>p(x,y,.066)
  b.quad(q(-.136,.102),q(-.096,.143),q(.101,-.064),q(.064,-.105),0xf5f2e9)
  b.tri(q(.006,-.124),q(.124,-.124),q(.124,-.006),0xf5f2e9)
}

// At the western village entrance, the head projects only about
// 1.1 m beyond the shaft (KartaView 401,407,492). Preserve the longer
// arm by the cattle grid and by the crossing in the east (479,41).
export function lamp(b,y,limit,short=false){
  b.tube(0,y-.24,0,.127,.11,.365,0x757574,8)
  const sections=short?[
    [0,.103,.079],[0,.82,.073],[0,5.88,.048],[.025,6.17,.044],
    [.094,6.43,.041],[.234,6.66,.04],[.432,6.84,.038],
    [.634,6.942,.035],[.893,7.008,.033]
  ]:[
    [0,.103,.079],[0,.82,.073],[0,5.37,.048],[.037,5.91,.044],
    [.13,6.21,.041],[.294,6.44,.04],[.527,6.62,.038],
    [.792,6.731,.035],[1.993,7.008,.033]
  ]
  let prev
  for(let i=0;i<sections.length;i++){
    const [x,h,r]=sections[i],a=sections[Math.max(0,i-1)],d=sections[Math.min(i+1,sections.length-1)]
    const t=Math.atan2(d[0]-a[0],d[1]-a[1]),ring=[]
    for(let j=0;j<7;j++){
      const angle=j*Math.PI*2/7,u=r*Math.cos(angle)
      ring.push([x+u*Math.cos(t),y+h-u*Math.sin(t),r*Math.sin(angle)])
    }
    if(prev)for(let j=0;j<7;j++){
      const k=(j+1)%7
      b.quad(prev[j],prev[k],ring[k],ring[j],0x949693,j===1?.76:1,1,1,.155)
    }
    prev=ring
  }
  b.slab(0,y+.32,-.073,.068,.297,.012,0x666860)
  const offset=short?1.10:0
  const body=(l,r,w,z)=>[[l-offset,y+w,-z],[r-offset,y+w,-z],[r-offset,y+w,z],[l-offset,y+w,z]]
  const cap=body(1.99,2.457,7.145,.09)
  const lip=body(1.906,2.52,7.054,.137)
  const lens=body(1.956,2.489,6.977,.11)
  for(let i=0;i<4;i++){
    const k=(i+1)%4
    b.quad(cap[i],cap[k],lip[k],lip[i],0x989996)
    b.quad(lip[i],lip[k],lens[k],lens[i],0xb3b4ac)
  }
  b.quad(...cap,0xb4b4ae)
  b.quad(...lens,0xf6f3e6,1,1,1,1.148)
  limit?.(5.07-2*offset,.29,7.15)
}

// Sequence 2855610, frames 479–480. The supplementary text is too
// small to read. The two bumps and the backing plate can be resolved.
function bumpWarning(b,y){
  const point=(x,h,z)=>[x,y+h,-z]
  function plate(w,h,z,color){
    b.tri(point(-w,h,z),point(w,h,z),point(0,h+w*1.73,z),color)
  }
  b.slab(0,y+2.08,-.083,.712,.198,.026,0x858483)
  b.quad(point(-.35,2.08,.098),point(.35,2.08,.098),point(.35,2.27,.098),point(-.35,2.27,.098),0xf6c53b)
  plate(.355,2.313,.078,0x898986)
  plate(.354,2.313,.091,0xb43121)
  plate(.262,2.367,.098,0xf8c331)
  for(const x of [-.087,.087]){
    const p=(d,h)=>point(x+d,2.398+h,.105)
    b.quad(p(-.089,0),p(-.037,.092),p(.037,.092),p(.089,0),0x302e25)
  }
}

function cattleGrid(b,frame,strip){
  // The 2025 iron rectangle is 3.3 m east of OSM node 5253852814.
  // The 2019 view shows yellow rail ends. The 2025 westbound photo
  // also resolves the two diagonal reflector strips. Keep both lanes open.
  const t=grid,r=4.064,l=halfGrid
  strip(t-l,t+l,-r,r,.005,0x29211f)
  for(let i=-2;i<=2;i++)strip(t-l,t+l,i*1.31-.061,i*1.31+.061,.009,0x493329)
  for(let i=0;i<19;i++){
    const k=t-1.368+i*.152
    const color=[0x8f664e,0x89604b,0x78513d,0x8b654f][i%4]
    // A recessed dark slot, the weathered top and one narrow bright
    // burnished edge. Total rise stays below a normal paving joint.
    strip(k-.052,k+.052,-r,r,.019,color)
    strip(k-.05,k-.031,-r,r,.023,0xac866e)
    if(i<16)strip(k-.05,k+.05,-.062,.062,.024,0xcdbbab)
  }
  for(const face of [-1,1]){
    const p=t+face*l
    strip(p-.041,p+.041,-r,r,.014,0x585452)
  }
  for(const side of [-1,1]){
    const iron=side>0?0x6f4e37:0xb67d31
    frame(t,side*(r+.024),(h,bounds)=>{
      for(const x of [-1.326,1.326]){
        b.tube(0,h-.31,x,.046,.035,1.39,0x645c4f,7)
        b.tube(0,h+1.077,x,.037,.037,.103,0xedb71f,7)
      }
      for(const y of side>0?[.29,.662]:[.214])b.slab(0,h+y,0,.067,.086,2.87,iron)
      b.slab(0,h+.05,0,.091,.122,2.91,0x653d28)
      // Low yellow blade seen by drivers leaving town. Weathered
      // metal back faces the incoming lane.
      b.slab(0,h+.219,1.368,.21,.797,.021,0x66533d)
      const face=(x,y,z)=>[x,h+y,z]
      b.quad(face(-.105,.219,1.38),face(.105,.219,1.38),face(.105,1.016,1.38),face(-.105,1.016,1.38),0xf5b018)
      for(const y of [.424,.715]){
        const v=(x,j)=>[x,h+y+j-side*x*.48,1.385]
        b.quad(v(-.105,0),v(.105,0),v(.105,.097),v(-.105,.097),0xc4b796)
      }
      bounds(.24,2.94,1.19)
    })
  }
  // Fold the yellow side gate back alongside the steel rail. Its exact
  // opening angle is unknown. Leave the mapped gravel path clear.
  frame(t,-4.44,(h,bounds)=>{
    b.tube(0,h-.23,.83,.047,.036,1.45,0x787571,7)
    for(const y of [.17,1.038])b.slab(0,h+y,0,.038,.051,1.66,0xd0a044)
    for(let j=-4;j<=4;j++)b.slab(0,h+.188,j*.195,.025,.87,.026,j===3?0x84503a:0xe3b650)
    for(const y of [.18,1.038])b.slab(0,h+y,.778,.07,.045,.16,0x75402c)
    bounds(.11,1.78,1.22)
  })
}

function townSigns(b,frame){
  // The paired blue plates are at the narrowing, well inside the legal
  // city-limit node. Draw only legible pictograms. The 50 disk faces
  // inbound drivers, never drivers leaving town toward Kirkjufell.
  for(const side of [-1,1])frame(90.12,side*5.78,(y,bounds)=>{
    const blue=0x165aa4,white=0xedece1
    for(const x of [-.759,.759]){
      const h=2.873-.374*x*side
      b.slab(x,y-.258,0,.084,h+.258,.065,0x818d8b)
    }
    const point=(x,h,z)=>[x,y+h,z]
    function plate(offset,z,color){
      const w=.76-offset,top=x=>point(x,2.876-.374*x*side-offset,z)
      b.quad(point(-w,.36+offset,z),point(w,.36+offset,z),top(w),top(-w),color)
    }
    for(const face of [-1,1]){
      plate(0,face*.041,0x89918f)
      plate(.058,face*.047,white)
      plate(.085,face*.055,blue)
      const pos=(x,h,d=.063)=>point(x*face,h,face*d)
      function circle(radius,z,c){
        const pts=Array.from({length:22},(_,i)=>{
          const a=i*Math.PI/11
          return [...pos(radius*Math.cos(a),1.993+radius*Math.sin(a),z),0,0]
        })
        b.facet(pts,c,1,0)
      }
      function bar(x,h,w,t,c=white,d=.069){
        b.quad(pos(x-w,h,d),pos(x+w,h,d),pos(x+w,h+t,d),pos(x-w,h+t,d),c)
      }
      for(const x of [-.479,-.171,.159,.457]){
        const h=1.242+(x===-.171?.086:0)
        bar(x,h-.124,.097,.127)
        b.tri(pos(x-.097,h),pos(x+.097,h),pos(x,h+.103),white)
        bar(x,h-.124,.025,.079,blue,.076)
      }
      bar(0,1.05,.642,.019)
      bar(0,.584,.642,.018)
      bar(-.243,.774,.218,.083)
      bar(-.257,.849,.133,.079)
      for(const x of [-.391,-.11])bar(x,.731,.033,.039)
      for(const x of [.207,.331])bar(x,.692,.026,.234)
      if(face>0){
        // Keep the reverse plate distinct from a posted speed.
        circle(.39,.071,white)
        circle(.35,.076,blue)
        b.quad(pos(-.29,1.76,.082),pos(-.23,1.702,.082),pos(.29,2.23,.082),pos(.23,2.29,.082),0xbd3028)
      }else{
        circle(.428,.071,white)
        circle(.406,.077,0xbd3026)
        circle(.342,.083,0xf5c234)
        const ink=(x,h,w,t)=>bar(x,1.993+h,w,t,0x1e1c16,.09)
        for(const h of [-.161,.111]){
          ink(-.116,h,.096,.05)
          ink(.116,h,.088,.05)
        }
        ink(-.116,-.024,.096,.047)
        ink(-.187,-.011,.025,.142)
        ink(-.046,-.139,.025,.142)
        for(const x of [.048,.184])ink(x,-.134,.025,.261)
      }
    }
    bounds(1.64,.19,3.17)
  })
}
