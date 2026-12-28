// Route 54 follows a crowned embankment. Interpolating just the edges
// cuts into its centre, particularly on the bend east of the bridge.
// Intersect each asphalt panel with the east, north and diagonal lines
// of the actual terrain triangles. Keep the road coordinates across
// splits, so the white shoulder lines are painted only once.
import {batch} from '../outside-art.js'
import {bridgeLip} from './footbridge.js'
import {axis,length,ux,uz,ce,cn,position,median,roadWidth,level,crest,wallR,span,flare,
  approachMedian,installBridge} from './causeway.js'
import {approachPosts,delineator,pastureFence,riverSign,signPaint} from './roadside.js'
import {station,roadside,curvedSection,ditchEdge,turf,linkEnd} from './road-profile.js'
import {roadGrass} from './road-grass.js'
import {wireSpans} from './wire.js'
import walks from './walks.json'
import links from './map.json'
import {stableLine} from './saebol-track.js'
export {axis}
// Reserve [0,1] in the second texture coordinate for unmarked roads.
const eps=1e-6,stationBias=2048

// Taper the mapped shoulders into the registered 6 m carriageway. Adjacent
// ways at both ends have distinct tangents. They need one common section.
function taper([x,y,z]){
  let [t,r]=axis(-x,z)
  if(t< -8||t>length+8||Math.abs(r)>5)return [x,y,z]
  if(Math.abs(t)<.23)t=0
  if(Math.abs(t-length)<.23)t=length
  const s=t-length*.5
  if(Math.abs(s)>=20)return [x,y,z]
  const [e,n]=position(s,median(s)+Math.sign(r)*roadWidth(s))
  return [-e,y,n]
}
function approach(e,n){
  if(Math.abs(e-ce)>15||Math.abs(n-cn)>15)return 0
  const [t,r]=axis(e,n),u=t-length*.5
  return Math.abs(r)<4.61&&Math.abs(u)<8.36?crest(u,Math.abs(r-median(u))):0
}
// A single cold-formed W beam. The short returns, five posts and the
// gap below the beam are visible in both May 2018 and June 2019 images.
// Ribs wrap round the end posts rather than ending at a flat metal plate.
function barrier(b,side){
  const rail=u=>side*(3.292+.049*(u/7.3)**2)+.013*u
  const top=u=>level(u)+.701+side*.074
  const face=[
    [.018,-.309],[0,-.301],[-.068,-.255],[-.078,-.239],[-.076,-.216],
    [-.011,-.164],[-.011,-.142],[-.074,-.095],[-.079,-.065],[-.064,-.049],
    [-.003,-.006],[.017,0],[.026,-.017]
  ]
  function strip(A,B,color){
    const [u,a,theta,radius]=A,[U,c,phi,R]=B
    function pt(t,x,angle,r,[w,d]){
      return [x+side*(r+(w-r)*Math.cos(angle)),top(t)+d,t+(r-w)*Math.sin(angle)]
    }
    for(let j=1;j<face.length;j++){
      const p=face[j-1],q=face[j]
      b.quad(pt(u,a,theta,radius,p),pt(U,c,phi,R,p),pt(U,c,phi,R,q),pt(u,a,theta,radius,q),
        color,j===6?.77:.97,1,1,2)
    }
  }
  function bolt(u,w,h){
    const P=(a,r,d)=>[rail(u)+side*(w-d),top(u)+h+r*Math.sin(a),u+r*Math.cos(a)]
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,c=a+Math.PI/3
      b.quad(P(a,.018,0),P(c,.018,0),P(c,.013,.011),P(a,.013,.011),0x535456,.94,1,1,2)
    }
    b.facet(Array.from({length:6},(_,j)=>[...P(j*Math.PI/3,.013,.011),0,0]),0x666765,.91,2)
  }
  const flat=(u,d=0)=>[u,rail(u)-side*d,0,0]
  strip(flat(-7.12),flat(0),0x858681)
  strip(flat(0),flat(7.12),0x7b7d7b)
  for(const s of [-1,1]){
    const u=s*7.12
    for(let i=0;i<8;i++){
      const bend=j=>[u,rail(u),s*2.79*j/8,.114]
      strip(bend(i),bend(i+1),0x81827e)
    }
    // Overlapping panel and the two rows of rivets at the splice.
    const m=s*2.45
    strip(flat(m-.118,.005),flat(m+.118,.005),0x8b8b83)
    for(const dx of [-.061,.061])for(const [w,h] of [[-.055,-.036],[-.088,-.085],[-.087,-.222],[-.052,-.274]]){
      bolt(m+dx,w,h)
    }
  }
  for(let j=-2;j<=2;j++){
    const u=3.29*j,r=rail(u)+side*.081
    const h=level(u)+(Math.abs(j)===2?-.37:.101)
    const rise=top(u)-h-.034
    // Open U-section, spacer and bolted mounting plate.
    b.slab(r-side*.046,h,u,.013,rise,.122,0x5a5951,2)
    for(const s of [-1,1])b.slab(r,h,u+s*.055,.1,rise,.012,0x696761,2)
    b.slab(r-side*.054,top(u)-.2,u,.061,.083,.093,0x44443e,2)
    bolt(u,-.015,-.152)
    if(Math.abs(j)<2){
      b.slab(r,h,u,.186,.027,.228,0x4c4c46,2)
      for(const s of [-1,1])b.tube(r+s*.049,h+.024,u+s*.084,.017,.015,.026,0x726f66,6)
    }
  }
}

// The lagoon side has a low, narrow concrete return below the stone spit,
// then a higher end wall. Position from the 1993 NÁTT flight and the
// changing parallax in KartaView 2855610 frames 402 to 405. Heights and
// the concealed back of the wall are approximate.
function lagoonWall(b,obstacle){
  function course(u,r,w,d,y){
    b.slab(r,-.57,u,w,y+.57,d,0x736f63,1)
    b.slab(r,y-.096,u,w+.04,.056,d+.05,0x494941,1)
    b.slab(r,y-.04,u,w+.054,.096,d+.067,0x8f8878,1)
    obstacle(...position(u,r),w+.06,d+.08,y+.06,-uz,ux)
  }
  // Foot of the rubble inside the return. The armour in causeway.js
  // covers this course, with the seaward face entirely inside the wall.
  b.slab(-17.16,-.67,12.67,16.09,.952,8.25,0x3a362f,1)
  obstacle(...position(12.67,-17.16),16.1,8.26,.29,-uz,ux)
  course(8.39,-15.97,13.84,.42,.52)
  course(8.39,-25.81,6.18,1.54,1.93)
  course(13.81,-25.68,1.08,9.81,1.08)
}

// The sea-facing stakes emerge from the high side of the gravel verge.
// Their feet are buried in small heaps, clear of both the steel and tyres.
function footing(b,r,y,u,high){
  const pt=(i,radius,level)=>{
    const a=i*Math.PI/5,v=.76+.26*Math.cos(7*a)
    return [r+radius*(.115+.276*v*Math.cos(a)),y+level,u+radius*.46*v*Math.sin(a),0,0]
  }
  for(let i=0;i<10;i++){
    const a=pt(i,.58,high*.72),c=pt(i+1,.58,high*.72)
    b.facet([pt(i,1.33,-.17),pt(i+1,1.33,-.17),c,a],0x75674c,1,4)
    b.facet([a,c,[r,y+high,u,0,0]],0x655f3b,1,4)
  }
}
export function tidalBridge(land,obstacle,ground,scene,uniforms){
  obstacle(ce,cn,8.34,15.86,4.229,-uz,ux)
  const b=batch()
  b.frame([-ce,cn],uz,ux,()=>{
    // Vary slab thickness independently of the carriageway crown. The
    // drip grooves and narrow bearings remain visible from a boat.
    function section(left,right,l,r,base,top,tint,kind=1){
      const pt=(a,t,h)=>[a,level(t)+h,t]
      const end=(t,h)=>[pt(l,t,h),pt(r,t,h)]
      const [A,B]=end(left,base),[C,D]=end(right,base)
      const [a,c]=end(left,top),[d,f]=end(right,top)
      b.quad(A,B,c,a,tint,.88,1,1,kind)
      b.quad(C,D,f,d,tint,.88,1,1,kind)
      b.quad(A,C,d,a,tint,.95,1,1,kind)
      b.quad(B,D,f,c,tint,.95,1,1,kind)
      b.quad(A,B,D,C,tint,.56,1,1,kind)
      b.quad(a,c,f,d,tint,1.04,1,1,kind)
    }
    section(-4.38,4.38,-3.48,3.48,-.475,.012,0x888478)
    section(-4.26,4.26,-3.03,3.03,-.526,-.469,0x6b6761)
    for(const side of [-1,1]){
      const a=side*span
      const slab=(u,v,h,d,tint)=>b.slab(0,h,a+side*u,v,d,.88,tint,1)
      // Reinforced-concrete abutments and stepped plinths. The wing wall
      // splays follow exactly the cut made in the half-metre ground grid.
      slab(.41,7.12,-.76,level(a)+.238,0x918a7d)
      slab(.32,7.22,-.43,.91,0x726c62)
      section(a-.53,a+.53,-3.55,3.55,-.705,-.544,0x7c766c)
      section(a-.32,a+.32,-2.96,2.96,-.565,-.45,0x3d3832)
      for(const k of [-1,1]){
        const flared=(i,thick)=>{
          const d=wallR+i*5.62,r=k*d,t=a+side*((d-wallR)*flare-.035+thick)
          return [r,level(a)+.105-i*2.76,t]
        }
        function panel(first,last,low,high,tint){
          const p=(f,h,c)=>{const [r,y,t]=flared(f,c);return [r,h===null?-.68:y+h,t]}
          const A=p(first,low,0),B=p(last,low,0),C=p(last,high,0),D=p(first,high,0)
          const a=p(first,low,.78),b0=p(last,low,.78),c=p(last,high,.78),d=p(first,high,.78)
          b.quad(A,B,C,D,tint,.96,1,1,1);b.quad(a,b0,c,d,tint,.86,1,1,1)
          b.quad(D,C,c,d,tint,1.08,1,1,1)
          for(const [p,q,r,s] of [[A,D,d,a],[B,C,c,b0]])b.quad(p,q,r,s,tint,.81,1,1,1)
        }
        panel(0,1,null,-.023,0x969182)
        panel(0,1,-.023,.046,0x9e9b90)
      }
      // Low, dark curbs leave the posts exposed below the crash rail.
      const x=side*3.26
      section(-4.61,4.61,x-.253,x+.253,-.143,.092,0x777263)
      section(-4.51,4.51,x-.263,x+.264,.088,.112,0x7c735e)
      section(-4.24,4.24,side*3.462,side*3.49,-.421,-.377,0x5e5d58)
      for(const s of [-1,1]){
        section(s*4.44,s*5.17,x-.235,x+.215,-.128,.074,0x766d5e)
        const u=s*7.68,r=side*3.474+.017*u
        const y=ground.elevation(...position(u,r))
        if(side>0)footing(b,r,y,u,.184)
        delineator(b,side,r,y,u,level(u)+.916+.151*side-y)
      }
      barrier(b,side)
    }
    const u=-5.882,r=4.505,y=level(u)+1.731
    const base=ground.elevation(...position(u,r))
    footing(b,r,base,u,.198)
    riverSign(b,r,base,y,u)
    obstacle(...position(u,r+.508),1.19,.22,y+.134,-uz,ux)
    lagoonWall(b,obstacle)
  })
  approachPosts(b,obstacle,ground)
  const wires=wireSpans(scene,uniforms,'54 号公路 · 牧场围网')
  pastureFence(land,ground,obstacle,wires)
  wires.finish()
  uniforms.signPaint={value:signPaint()}
  installBridge(b,ground,scene,uniforms,obstacle)
  gravelDitch(land,ground)
  roadGrass(scene,uniforms,ground)
}

function cut(poly,axis,step,out){
  const pos=axis===0?p=>p[0]:axis===1?p=>p[1]:p=>p[0]+p[1]
  let lo=Infinity,hi=-Infinity
  for(const p of poly){
    const v=pos(p)
    lo=Math.min(lo,v);hi=Math.max(hi,v)
  }
  for(let v=(Math.floor((lo+eps)/step)+1)*step;v<hi-eps;v+=step){
    const lower=[],upper=[]
    let a=poly[poly.length-1],x=pos(a)-v
    for(const b of poly){
      const y=pos(b)-v
      if((x>eps&&y< -eps)||(x< -eps&&y>eps)){
        const t=x/(x-y),p=a.map((n,i)=>n+t*(b[i]-n))
        lower.push(p);upper.push(p)
      }
      if(y<=eps)lower.push(b)
      if(y>=-eps)upper.push(b)
      a=b;x=y
    }
    if(lower.length>=3)out.push(lower)
    if(upper.length<3)return
    poly=upper
  }
  out.push(poly)
}
function split(faces,step){
  for(let i=0;i<3;i++){
    const next=[]
    for(const f of faces)cut(f,i,step,next)
    faces=next
  }
  return faces
}

// The NÁTT traces meet centre to centre at T junctions. Rendering both
// full widths puts two different gravel surfaces at exactly DEM + 42 mm.
// Follow the through path's actual shoulder across the mitre and the two
// adjacent panels (the same 64 cm maximum panel length as roads()).
function junction(through,spur,end=0){
  const [,,roadWidth,road]=walks.splices[through]
  const [,,width,branch]=walks.splices[spur]
  return shoulders(roadWidth,road,width,branch,end,.64)
}
function shoulders(roadWidth,road,width,branch,end,step){
  const [e,n]=branch.at(end),[x,z]=branch.at(end?-2:1)
  const i=road.findIndex(([u,v])=>u===e&&v===n)
  const direction=(dx,dz)=>{
    const l=Math.hypot(dx,dz)
    return [dx/l,dz/l,l/Math.ceil(l/step)]
  }
  const [u,v,du]=direction(e-road[i-1][0],n-road[i-1][1])
  const [a,b,da]=direction(road[i+1][0]-e,road[i+1][1]-n)
  const [outE,outN]=direction(x-e,z-n)
  const side=Math.sign(v*outE-u*outN),r=side*roadWidth*.5
  const k=r/Math.max(.66,1+u*a+v*b)
  const left=d=>[e-u*d+r*v,n-v*d-r*u]
  const right=d=>[e+a*d+r*b,n+b*d-r*a]
  const edge=[left(8),left(du),[e+(v+b)*k,n-(u+a)*k],right(da),right(8)]
  // Each piece is bounded by the bisector stations of its endpoints.
  // Interior coordinates are Three's -east, north, and the original UV.
  const parts=edge.slice(1).map(([E,N],j)=>{
    const [X,Z]=edge[j]
    return {
      station:p=>(p[0]+E)*(u+a)-(p[1]-N)*(v+b),
      outside:p=>side*((-p[0]-X)*(N-Z)-(p[1]-Z)*(E-X))
    }
  })
  return {e,n,width,roadWidth,parts,outE,outN}
}
const forks=[
  junction(1281230520,473963275,-1),junction(1281230520,585323709),
  junction(473963275,518422992),junction(473963275,518422992,-1),
  junction(473963275,585323711)
]
// Keep each piece of gravel on exactly one strip of terrain, even at
// the shallow fork where the old hill path joins the lane by the track.
const ridingForks=[
  [556951464,64526785,0],[556951464,169376942,0],
  [64526785,242779224,-1],[556951464,1240845602,0],
  [556951464,1240845603,-1],[556951464,1240845603,0]
].map(([main,side,end])=>{
  const [,w,a]=links.roads.find(r=>r[0]===main)
  const [,size,b]=links.roads.find(r=>r[0]===side)
  return {...shoulders(w,stableLine(main,a),size,stableLine(side,b),end,3.35),main,side}
})
function clip(poly,dist,sign=1){
  if(!poly.length)return poly
  const kept=[]
  let a=poly.at(-1),u=dist(a)*sign
  for(const b of poly){
    const v=dist(b)*sign
    if(u>eps&&v< -eps||u< -eps&&v>eps){
      const t=u/(u-v)
      kept.push(a.map((q,j)=>q+t*(b[j]-q)))
    }
    if(v>=-eps)kept.push(b)
    a=b;u=v
  }
  return kept.length>=3?kept:[]
}
function terminate(faces,parts){
  const outside=[]
  for(let poly of faces)for(let j=0;j<parts.length&&poly.length;j++){
    const p=parts[j],last=j===parts.length-1
    const piece=clip(last?poly:clip(poly,p.station),p.outside)
    if(piece.length)outside.push(piece)
    if(!last)poly=clip(poly,p.station,-1)
  }
  return outside
}

// The right verge of the uphill approach has an open, stony cut. The
// grass line follows its eroded edges and a sparse row of wire posts.
function gravelDitch(land,ground){
  let last
  for(let i=0;i<=275;i++){
    const t=-1154+.655*i
    const w=Math.min(1,.0525*i,.06*(275-i))
    const sides=[-1,1].map(k=>{
      const d=6.896+1.959*w*k+ditchEdge(t,k)
      const [e,n]=roadside(t,-d)
      return [-e,n,.5+.5*k]
    })
    const [a,b]=sides
    if(last){
      const [c,d]=last
      const step=ground.spacing(-c[0]-6,a[1]-6,-a[0]+6,c[1]+6)
      for(const f of split([[c,d,b],[c,b,a]],step)){
        // Average crossfall across 1.2 m of gravel along the rightward
        // direction (-.52 east, -.85 north) of the Mýrar bend.
        const v=f.map(([x,n,r])=>{
          const rise=ground.elevation(-x-.312,n-.51)-ground.elevation(-x+.312,n+.51)
          return [x,ground.elevation(-x,n)+.026,n,r,rise/1.2]
        })
        land.facet(v,0xffffff,turf(t-.3275),1.205)
      }
    }
    last=sides
  }
}

export function pave(batch,ground,points,color,style,trail=null,ridingWay=0){
  const route=!trail&&style>1.21
  const stationAt=(a,b)=>station(-(a[0]+b[0])*.5,(a[2]+b[2])*.5)
  const from=route?stationAt(points[0],points[1]):null
  const to=route?stationAt(points[2],points[3]):null
  const marked=from!==null&&to!==null&&to>from&&from> -1310&&to<=linkEnd+.001
  const tidal=!trail&&style>1.21&&Math.abs(points[0][0]+ce)<113&&Math.abs(points[0][2]-cn)<104
  // Only the bridge and its taper use the older road vertices. The
  // coarse tidal bounding box also covers 100 m of surveyed roadway.
  if(tidal&&(!marked||to<40))points=points.map(taper)
  else if(marked)points=points.map((p,i)=>{
    const cross=curvedSection(i>1?to:from,i===1||i===2?-3.6:3.6)
    return cross?[-cross[0],p[1],cross[1]]:p
  })
  const e=points.map(p=>-p[0]),n=points.map(p=>p[2])
  const step=ground.spacing(Math.min(...e),Math.min(...n),Math.max(...e),Math.max(...n))
  const [a,b,c,d]=points.map(([x,,z],i)=>[x,z,+(i===1||i===2),marked?(i>1?to:from):+(i>1)])
  let faces=[[a,b,c],[a,c,d]],openings
  if(ridingWay)for(const join of ridingForks){
    if(Math.abs(join.e-e[0])>17||Math.abs(join.n-n[0])>17)continue
    if(ridingWay===join.side)faces=terminate(faces,join.parts)
    else if(ridingWay===join.main)(openings??=[]).push(join)
  }
  if(trail&&n[0]>3&&n[0]<72&&e[0]> -34&&e[0]<102){
    const join=forks.find(t=>Math.abs(e[0]-t.e)<6&&Math.abs(n[0]-t.n)<6)
    if(join){
      // At least one of each pair of sections here is a straight cut.
      const span=Math.min(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))
      if(Math.abs(span-join.width)<eps)faces=terminate(faces,join.parts)
      else if(Math.abs(span-join.roadWidth)<eps)openings=[join]
    }
  }
  for(const f of split(faces,step)){
    const verts=f.map(([x,z,u,v])=>{
      const h=trail?Math.max(.53,trail(ground,-x,z))+.042:Math.max(.53,ground.elevation(-x,z),approach(-x,z))+.092
      if(trail){
        // Do not erode the shoulder between the two posts. The concrete
        // coping closes the tread here, right up to the end of the deck.
        const rim=.276*bridgeLip(-x,z)
        if(rim>0)u=Math.min(1-rim,Math.max(rim,u))
      }
      if(openings)for(const opening of openings){
        // The shader erodes an exposed shoulder. Suppress that erosion
        // only where the two gravel finishes butt up against one another.
        const dx=-x-opening.e,dz=z-opening.n
        const offset=Math.abs(dx*opening.outN-dz*opening.outE)-opening.width*.5
        if(offset<.34&&dx*opening.outE+dz*opening.outN>0){
          const rim=.24*Math.min(1,(.34-offset)/.24)
          u=Math.min(1-rim,Math.max(rim,u))
        }
      }
      return [x,h,z,u,marked?stationBias+v:v]
    })
    batch.facet(verts,color,.97,style)
    // Across the opening the raised concrete kerb already closes the
    // edge. An earth skirt there would hang below the concrete soffit.
    if(!marked||Math.max(Math.abs(from),Math.abs(to))<=4.83)continue
    // Extend the mitres down into the loose shoulder. Each new strip
    // starts at a clipped asphalt edge, even on a change of grid pitch.
    const outer=([x,y,z,,v])=>{
      const t=v-stationBias
      if(Math.abs(t)<=4.83)return [x,y-.11,z,1,t]
      const f=(t-from)/(to-from)
      const dx=x+.5*((e[0]+e[1])*(1-f)+(e[2]+e[3])*f)
      const dz=z-.5*((n[0]+n[1])*(1-f)+(n[2]+n[3])*f)
      const span=.693+.122*Math.sin(t*1.337)+.065*Math.cos(t*4.72)
      const width=Math.max(0,Math.min(1,(Math.abs(t)-4.83)/2.1))*span
      const k=width/Math.hypot(dx,dz),X=x+k*dx,Z=z+k*dz
      const bottom=Math.max(y-.7,Math.min(y-.067,ground.elevation(-X,Z)-.038))
      return [X,bottom,Z,1,t]
    }
    const inner=([x,y,z,,v])=>[x,y,z,0,v-stationBias]
    for(let i=0;i<verts.length;i++){
      const a=verts[i],b=verts[(i+1)%verts.length]
      if((a[3]<eps&&b[3]<eps)||(a[3]>1-eps&&b[3]>1-eps)){
        const t=(a[4]+b[4])*.5-stationBias
        if(a[3]<eps?(t>1026.6&&t<1043.8||t>1068.8&&t<1085.4):
          (t>884&&t<900.8||t>1032.9&&t<1037))continue
        batch.facet([inner(a),inner(b),outer(b),outer(a)],0x544c42,1,1.201)
      }
    }
  }
}

// Route 54 shares one station coordinate through each bend and junction.
// The 2021 NÁTT ortho distinguishes the long dashes from the short edge
// markings. The older views show paired centre lines on the downhill.
export const tidalPaint=`
  if(abs(style.z-1.205)<.001){
    float gravel=noise(p.xz*12.7),chips=noise(p.xz*39.1);
    float curb=min(style.x,1.-style.x)+.119*(w-.51)+.21*(gravel-.43);
    if(curb<.09)discard;
    float pits=farmSample(p.xz*.636,.0);
    float bank=smoothstep(.183,.632,style.x+.44*(worn-.52));
    vec3 till=mix(vec3(.194,.151,.094),vec3(.108,.083,.052),bank);
    till*=.45+.58*gravel+.68*pits+.235*(chip-.73)+.44*(chips-.6);
    float scab=smoothstep(.27,.54,.43*gravel+.29*chip+.295*chips);
    c=till*(.51+.53*scab)+vec3(.126,.105,.069)*smoothstep(.4,.69,gravel*chips);
    float cut=smoothstep(.51,.81,style.x+.32*(w-.5));
    float roots=col.r*smoothstep(.11,.68,style.x+.17*(pits-.47)+.27*(w-.49));
    c=mix(c,vec3(.085,.094,.027)*(.42+.94*chip+.34*scab),.73*roots);
    n=normalize(vec3(-.52*style.y,1.,.85*style.y)+.08*n);
    c*=1.-cut*(.21+.53*smoothstep(.04,.46,style.y));
    n=normalize(n+vec3(.68*(gravel-.5),.0,.64*(chip-.51)));
  }else if(abs(style.z-1.201)<.001){
    float grit=noise(p.xz*26.4);
    float rubble=farmSample(p.xz*1.46,.0);
    float edge=smoothstep(.18,.89,style.x+.26*(w-.47));
    c=mix(vec3(.064,.06,.052),vec3(.118,.098,.068),edge);
    c*=.21+.6*chip+.35*w+.79*rubble+.27*grit;
    c+=vec3(.059,.051,.039)*smoothstep(.65,.83,.46*chip+.52*grit+.52*rubble);
    c*=.77+.39*noise(p.xz*.6);
    // Continue the road surface over the 9 cm bevel where an unpainted
    // junction merges into it. Elsewhere the gravel bank stays visible.
    float gate=style.y+552.129;
    float south=dot(vec2(-p.x+41.1,p.z-286.7),vec2(-.33336,-.9428));
    float apron=smoothstep(-19.33,-17.73,gate)*(1.-smoothstep(5.29,7.67,gate));
    c=mix(c,vec3(.049,.05,.054)*(.52+.22*worn+.22*chip+.74*rubble),apron*step(0.,south));
  }else if(style.z>1.21&&style.y>2.){
    vec2 along=vec2(${ux.toFixed(9)},${uz.toFixed(9)});
    vec2 across=vec2(-along.y,along.x);
    float t=style.y-${stationBias.toFixed(1)};
    float halfRoad=3.+.6*smoothstep(5.,18.,abs(t));
    // Interpolation across a taper skews the centre stripe towards one
    // edge of every triangle. Resolve it in bridge coordinates instead.
    vec2 en=vec2(-p.x-${ce.toFixed(4)},p.z-(${cn.toFixed(4)}));
    float bridgeU=dot(en,along);
    float r=dot(en,across)-${approachMedian('bridgeU')};
    float x=mix(r,2.*halfRoad*(.5-style.x),smoothstep(19.,23.,abs(t))),d=abs(x);
    float du=min(.67,fwidth(x)*.61);
    float dv=min(1.39,fwidth(t)*.59);
    float clear=smoothstep(-1300.,-1210.,t);
    vec2 marks=vec2(t,x);
    float broken=noise(marks*vec2(.31,5.7));
    float stain=noise(marks*vec2(.15,2.51));
    float tyre=abs(abs(d-1.57)-.864);
    float wheel=(1.-smoothstep(.063,.538,tyre+.11*(stain-.5)))*smoothstep(.0,.51,d);
    float edgeGravel=smoothstep(halfRoad-.52,halfRoad-.06,d+.187*(worn-.59));
    float flecks=farmSample(p.xz*1.71,.0);
    vec3 slate=col*vec3(.508,.515,.518)*(.55+.103*w+.16*chip+.17*worn+.31*flecks+.14*broken);
    float fine=noise(p.xz*42.65);
    float close=1.-smoothstep(15.,64.,dist);
    float ravel=noise(vec2(.41*t,x*17.4));
    float scar=abs(mod(t+.178*noise(vec2(x*.86,t*.11))+.064*chip,17.81)-4.22);
    float chipSeal=smoothstep(.1,.32,scar)*smoothstep(.25,.54,broken+.37*chip);
    slate*=1.+.465*wheel+.274*(stain-.56)-.291*(1.-chipSeal);
    slate*=1.+close*(.24*(fine-.48)+.19*(ravel-.5)+.32*(flecks-.24));
    slate+=vec3(.012,.012,.013)*close*smoothstep(.68,.88,fine+.11*chip);
    slate=mix(slate,vec3(.082,.075,.062)*(.42+flecks+.42*broken+.13*chip),edgeGravel);
    float phase=9.16-7.61*smoothstep(220.,1080.,-t);
    float centre=smoothstep(1.38-dv,1.54+dv,abs(mod(t+phase,12.)-6.));
    float edge=1.-smoothstep(1.33-dv,1.56+dv,abs(mod(t+2.1,6.)-3.));
    if(t>60.){
      // Aerial paint: long central dashes give way to three-metre
      // dashes on the approach to Fellsendi. Short, fainter edge paint.
      float phase1=7.35-.004*t-1.89*smoothstep(406.,436.,t);
      float phase2=8.64-.0076*(t-632.);
      float longPaint=1.-smoothstep(4.42-dv,4.57+dv,abs(mod(t-phase1+1.58,12.)-6.));
      float shortPaint=1.-smoothstep(1.41-dv,1.57+dv,abs(mod(t-phase2+4.52,12.)-6.));
      centre=mix(longPaint,shortPaint,smoothstep(625.,631.,t));
      float edgePhase=x<0.?3.25:5.15;
      edge=1.-smoothstep(1.41-dv,1.56+dv,abs(mod(t-edgePhase+.005*t+1.49,6.)-3.));
      if(x<0.)edge*=1.-.74*smoothstep(427.,452.,t)*(1.-smoothstep(619.,651.,t));
      if(x<0.&&(t>884.&&t<900.8||t>1032.9&&t<1037.)||
         x>0.&&(t>1026.6&&t<1043.8||t>1068.8&&t<1085.4))edge=0.;
    }
    float descent=smoothstep(-459.,-456.,t)*(1.-smoothstep(-267.,-264.,t));
    edge=mix(1.,edge,smoothstep(49.2,52.3,abs(t))*(1.-descent));
    // On the ascent the solid stripe is on the driver's side. It
    // changes to the opposite side near the turn-off at the crest.
    float paired=smoothstep(-834.,-829.,t)*(1.-smoothstep(-246.,-243.,t));
    float over=smoothstep(-511.,-508.,t);
    float jitter=.006*(chip-.5)+.004*(w-.5);
    float l=abs(x+jitter-.092*paired),rEdge=abs(x+jitter+.092*paired);
    float mid=(1.-smoothstep(.039-du,.057+du,l))*mix(centre,1.,paired*over);
    mid=max(mid,(1.-smoothstep(.037-du,.056+du,rEdge))*mix(centre,1.,1.-over)*paired);
    float inset=mix(.129,.443,smoothstep(3.,19.,abs(t)))+.184*smoothstep(58.,144.,t);
    float outside=(1.-smoothstep(.029-du,.049+du,abs(d-halfRoad+inset+jitter)))*edge;
    // The parking exit breaks both the centre paint and the southern
    // edge. Do not carry the parallel lines through the splayed opening.
    float exitT=t+552.129;
    float gap=smoothstep(-21.82,-21.61,exitT)*(1.-smoothstep(5.43,5.67,exitT));
    mid*=1.-gap;
    if(x<0.)outside*=1.-gap;
    float mouth=gap*smoothstep(.32,3.03,-x);
    slate=mix(slate,vec3(.05,.051,.055)*(.37+.21*worn+.92*flecks+.42*chip),mouth*.86);
    float flakes=smoothstep(.34,.59,.47*broken+.41*chip+.14*w+.14*flecks);
    float pigment=(.52+.42*flakes)*(.79+.23*fine+.11*stain)*max(mid,outside*(.26+.51*flakes))/(1.+6.4*du);
    slate=mix(slate,vec3(.503,.492,.432)*(.68+.33*w+.27*flecks),pigment);
    float expansion=abs(abs(t)-4.54);
    slate*=1.-.39*(1.-smoothstep(.012,.046+dv,expansion))/(1.+9.*dv);
    // The low W-beam and its five posts share the actual sun and reuse
    // the measured lengths from the mesh above. There is no upper rail.
    if(abs(t)<19.&&sunDir.y>.05){
      vec2 proj=vec2(-sunDir.x,sunDir.z)/max(.11,sunDir.y);
      vec2 sun=vec2(dot(proj,along),dot(proj,across));
      vec2 tr=vec2(t,x);
      vec2 low=tr+sun*(.484+.046*sign(sun.y));
      float span=1.-smoothstep(7.12,7.43,abs(low.x));
      float thick=.04+.15*abs(sun.y);
      float rail=span*(1.-smoothstep(thick-.014,thick+.026+du,abs(abs(low.y-.012*low.x)-3.27)));
      float h=(sign(sun.y)*3.394-x)/(sun.y+.00001);
      float tPost=t+sun.x*h;
      float post=abs(mod(tPost+1.645,3.29)-1.645);
      float leg=(1.-smoothstep(.032,.081+du,post))*smoothstep(.0,.05,h)*(1.-smoothstep(.56,.66,h));
      float shade=max(rail,leg*(1.-smoothstep(6.68,6.74,abs(tPost))))*(1.-smoothstep(44.,110.,dist));
      slate*=1.-.34*shade*(lightMix.x+lightMix.y);
    }
    n=normalize(mix(n,vec3(.032*(fine-.5),1.,.029*(chip-.5)),.72*clear));
    c=mix(c,slate,clear);
  }`
