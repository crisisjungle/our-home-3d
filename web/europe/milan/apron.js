// Western churchyard. X east, Z south, sill Y=0, lower city datum Y=-1.
// Footprint from Comune di Milano AATT_55349. The three independent
// PT_QUO levels are on the upper landing. See scripts/europe/galleria/apron.py.
import {inOpening} from './threshold.js'
import plan from './apron.json' with {type:'json'}
import {APRON,STAIR,trim,shade,CAND,METAL} from './stone.js'

const mix=(a,b,t)=>a+(b-a)*t
const bound=t=>Math.max(0,Math.min(t,1))
function ease(t){t=bound(t);return t*t*(3-2*t)}
const between=(a,b,t)=>a.map((c,i)=>mix(c,b[i],t))
const spots=Object.values(plan.spots).sort((a,b)=>a[1]-b[1])
function landing(x,z){
  // Shallow fall to the sides. The stone continues to the door sill.
  const [a,b,c]=spots
  const h=z<b[1]?mix(a[2],b[2],(z-a[1])/(b[1]-a[1])):mix(b[2],c[2],(z-b[1])/(c[1]-b[1]))
  return (h-1)*ease((-x-4.2)/7)
}

// Rise of the lower piazza at the foot of the five risers. The slope
// blends into the level surrounding block before the Metro stairwells.
export function piazzaRise(x,z){
  if(x<=-59||x>=0||Math.abs(z)>44)return 0
  const side=Math.abs(z)
  const k=bound((x+59)/30)
  const west=.365+.00103*z,edge=.156
  const grade=x<-29?k*west:mix(west,edge,bound((x+29)/21.14))
  return grade*ease(-x/7.2)*(1-ease((side-32)/12))*
    (1-ease((side-25)/6.3)*ease((-x-30)/6.15))
}

const tiles=[],walls=[],rails=[],out=plan.outer,inn=plan.inner
const stepIndex=new Map()
const cell=(i,j)=>256*j+i
function surface(A,B,C,D,material=APRON,uv){
  const a=[A,B,C,D]
  // Winding for a normal toward the sky. The walk index has the exact
  // same diagonal as the two rendered triangles, even at a splayed corner.
  if((B[0]-A[0])*(C[2]-A[2])>(B[2]-A[2])*(C[0]-A[0])){
    a[1]=D;a[3]=B
    if(uv)uv=[uv[0],uv[3],uv[2],uv[1]]
  }
  tiles.push([a,material,uv])
  for(const [p,q,r] of [[A,B,C],[A,C,D]]){
    const x=q[0]-p[0],z=q[2]-p[2],u=r[0]-p[0],v=r[2]-p[2],det=x*v-z*u
    if(Math.abs(det)<1e-8)continue
    const tri=[p,q[1]-p[1],r[1]-p[1],v/det,-u/det,-z/det,x/det]
    const minX=Math.floor(Math.min(p[0],q[0],r[0])),maxX=Math.floor(Math.max(p[0],q[0],r[0]))
    const minZ=Math.floor(Math.min(p[2],q[2],r[2])),maxZ=Math.floor(Math.max(p[2],q[2],r[2]))
    for(let j=minZ;j<=maxZ;j++)for(let i=minX;i<=maxX;i++){
      const k=cell(i,j)
      if(!stepIndex.has(k))stepIndex.set(k,[])
      stepIndex.get(k).push(tri)
    }
  }
}
export function apronAt(x,z){
  if(x<-29.1||x>1||Math.abs(z)>43)return null
  const list=stepIndex.get(cell(Math.floor(x),Math.floor(z)))
  let y=null
  if(list)for(const [p,h,k,a,b,c,d] of list){
    const dx=x-p[0],dz=z-p[2],s=a*dx+b*dz,t=c*dx+d*dz
    if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001){
      const h0=p[1]+s*h+t*k
      if(y===null||h0>y)y=h0
    }
  }
  return y
}

const platform=([x,z])=>[x,landing(x,z),z]
const rim=(p,q,r,s,mat=STAIR,uv)=>walls.push([[p,q,r,s],mat,uv])
const low=([x,,z])=>[x,-1.025,z]
const vertical=(p,q,d=.0)=>rim(low(p),low(q),[q[0],q[1]+d,q[2]],[p[0],p[1]+d,p[2]],CAND)
function treadPoint(side,t,level,high){
  const a=between(out[side],out[side+1],t)
  const b=between(inn[side],inn[side+1],t)
  const [x,z]=between(a,b,level/4)
  const y=mix(piazzaRise(a[0],a[1])-1,landing(b[0],b[1]),high/5)
  return [x,y,z]
}
// Four treads plus the top landing. Preserve both mitres, the unequal
// lengths of the side flights and the changing depth across the front.
for(let j=0;j<5;j++){
  const n=[8,2,24,2,8][j]
  const length=Math.hypot(out[j][0]-out[j+1][0],out[j][1]-out[j+1][1])
  for(let level=0;level<5;level++)for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n
    const a=treadPoint(j,t,level,level+1),b=treadPoint(j,u,level,level+1)
    const c=treadPoint(j,u,level,level),d=treadPoint(j,t,level,level)
    if(!level){d[1]-=.031;c[1]-=.031}
    const U=t*length+level*1.394,V=u*length+level*1.394
    rim(d,c,b,a,STAIR,[[U,0],[V,0],[V,1],[U,1]])
    if(level===4)continue
    const m=treadPoint(j,t,level+1,level+1),r=treadPoint(j,u,level+1,level+1)
    surface(a,b,r,m,STAIR,[[U,2],[V,2],[V,3],[U,3]])
  }
}

function band(a,b,c,d,nx,nz){
  const at=(i,j)=>platform(between(between(a,b,i/nx),between(d,c,i/nx),j/nz))
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)surface(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
}
const edge=-7.874
const north=[edge,inn[2][1]],south=[edge,inn[3][1]]
band(inn[1],inn[0],north,inn[2],8,2)
band(inn[2],north,south,inn[3],8,24)
band(inn[3],south,inn[5],inn[4],8,2)
const head=26.91,tail=41.425,inner=-3.326
const across=6
band([edge,-head],[inner,-head],[inner,head],[edge,head],across,24)
band([inner,-head],[.57,-head],[.57,head],[inner,head],4,24)
// End landings and ramps. Their runs are constrained by the tangent
// of the flank, the photographed stair returns and the access guide.
// Width, relative position of the ends and post spacing are estimates.
for(const s of [-1,1]){
  const side=s<0?0:5
  const slope=(x,d)=>[x,mix(landing(x,s*head),piazzaRise(x,s*tail)-1,bound((d-head)/(tail-head))),s*d]
  const end=platform(inn[side])
  const outer=d=>mix(edge,inn[side][0],bound((d-head)/(Math.abs(end[2])-head)))
  for(let i=0;i<20;i++){
    const a=mix(head,tail,i/20),b=mix(head,tail,(i+1)/20)
    const p=slope(outer(a),a),q=slope(outer(b),b),r=slope(inner,b),m=slope(inner,a)
    for(let k=0;k<across;k++){
      const point=(d,i)=>slope(mix(outer(d),inner,i/across),d)
      surface(point(a,k),point(b,k),point(b,k+1),point(a,k+1))
    }
    vertical(p,q);vertical(r,m)
  }
  // Hide the exposed cut edges between the side flight and ramp.
  const start=platform([edge,s*head])
  vertical(start,end)
  for(let i=0;i<4;i++){
    const p=treadPoint(s<0?0:4,s<0?0:1,i,i+1)
    const q=treadPoint(s<0?0:4,s<0?0:1,i+1,i+1)
    vertical(p,q)
  }
  vertical(platform([inner,s*head]),platform([.57,s*head]))
  const handrail=[]
  for(const x of [edge+.192,inner-.221]){
    const path=[]
    for(let j=-1;j<=11;j++){
      const d=j<0?head-.64:j>10?tail+.482:mix(head,tail,j/10)
      path.push(slope(x,d))
    }
    handrail.push(path)
  }
  rails.push(...handrail)
}

// The plinth projects farther than the corresponding shafts. Allow the
// five door bays to be approached while keeping pedestrians off the toes.
export function apronBlocked(x,z){
  if(x<-8.2||x>.99||Math.abs(z)>42.3)return false
  const v=Math.abs(z)
  if(v>head-.93&&v<tail+.77){
    for(const x0 of [edge+.192,inner-.221])if(Math.abs(x-x0)<.239)return true
    if(v<32.54&&Math.abs(x-edge)<.23)return true
  }
  if(x<-4.29||v>33.6||inOpening(x,z))return false
  if(v>=26.74||v>=16.706&&v<20.62)return x>-3.35
  if(v>=4.294&&v<11.37)return x>-4.283
  if(v>=2.39&&v<4.294)return x>-2.268
  return x>-(v<2.39?.738:1.214)
}

export function steps(b){
  for(const [pts,m,uv] of tiles)b.face(...pts,0xffffff,m,uv)
  for(const [pts,m,uv] of walls)b.face(...pts,m===CAND?shade:0xffffff,m,uv)
  for(const path of rails){
    const iron=0x625448
    const up=([x,y,z],h)=>[x,y+h,z]
    path.forEach((a,j)=>{
      const p=up(a,.947)
      if(j>0){
        b.rod(up(path[j-1],.947),p,.031,iron,8,.031,METAL)
        if(b.level)b.rod(up(path[j-1],.238),up(a,.238),.016,iron,6,.016,METAL)
      }
      b.rod(up(a,-.012),p,.027,iron,7,.027,METAL)
      if(b.level)b.pin(a[0],a[1],a[2],.054,.076,.065,trim,8)
    })
  }
}
