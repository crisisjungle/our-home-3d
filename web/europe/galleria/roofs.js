// Roof finishes are based on the survey volumes, the oblique roof
// photographs, and a visual check of the 2024 city viewer. No orthophoto
// or raster derived from it is distributed with the scene.
import {PAVERS,LEAD,TILE,SKYLIGHT,VENT,RIDGE,IVORY,STONE,IRON,TAU,tone} from './stone.js'

export function finish(id,tag,initial,h){
  if(initial==='separate')return initial
  if(tag==='frontE'||tag==='loggia')return 'terrace'
  if(tag==='rinascente'||tag==='corso'){
    if(id===70979)return 'glass'
    if(id===98183||id===98225||id===58637||id===58645||id===67658)return 'terrace'
    return 'lead'
  }
  if(tag==='backE'&&h>29)return 'terrace'
  if(tag==='backC'&&h>20&&initial==='zinc')return id===58505?'terrace':'tile'
  if(tag==='backN'&&h>20&&initial==='zinc')return 'tile'
  if(tag==='fabbrica'){
    if(id===67426||id===58543||id===67369||id===58820||id===67370)return 'tile'
    if(h>25||id===67553||id===67595||id===67597||id===67550)return 'terrace'
    return 'lead'
  }
  return initial
}

const roofTint={tile:0xffffff,zinc:0xaba49a,lead:0x96928c,glass:0xeeeeef,terrace:0xd1c5b5}
const roofType={tile:TILE,zinc:LEAD,lead:LEAD,glass:SKYLIGHT,terrace:PAVERS}
const metric=pts=>pts.map(([x,y,z])=>[x,z])

// A ridge or hip is shared by two triangles whose downhill normals
// diverge. Never put a ridge tile down a valley or on a coplanar seam.
function cap(b,a,c,tile){
  const dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz)
  if(len<1.02)return
  const n=[-dz/len,dx/len]
  const color=tile?0xc07b58:0x9b968a
  const cross=tile?[[-.144,.019],[-.081,.112],[0,.143],[.081,.112],[.144,.019]]:
    [[-.079,.018],[0,.091],[.079,.018]]
  const p=([x,y,z],[u,h])=>[x+u*n[0],y+h,z+u*n[1]]
  for(let i=1;i<cross.length;i++){
    const q=cross[i-1],r=cross[i]
    b.face([p(a,q),p(c,q),p(c,r),p(a,r)],null,color,RIDGE,[[0,0],[len,0],[len,.8],[0,.8]])
  }
}

function axes(v){
  const ring=v.rings[0]
  let longest=0,axis=0
  for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[u,t]=ring[(j+1)%ring.length]
    const d=Math.hypot(u-x,t-z)
    if(d>longest){longest=d;axis=Math.atan2(t-z,u-x)}
  }
  return axis
}

export function cover(b,v){
  const baked=v.vs.map(([x,z,y])=>[x,v.top+y,z])
  const kind=roofType[v.roof],tile=kind===TILE,metal=v.roof==='zinc'
  const base=axes(v),edges=new Map()
  const col=tone(roofTint[v.roof],.913+.087*Math.cos(v.id*45))
  for(let i=0;i<v.faces.length;i+=3){
    const ids=v.faces.slice(i,i+3)
    const pts=ids.map(k=>baked[k])
    const [[a,u,m],[c,w,n],[d,h,p]]=pts
    const den=(c-a)*(p-m)-(d-a)*(n-m)
    if(Math.abs(den)<.00001)continue
    const x=((w-u)*(p-m)-(n-m)*(h-u))/den
    const z=((c-a)*(h-u)-(w-u)*(d-a))/den
    const rise=Math.hypot(x,z)
    const normal=Math.atan2(z,x)
    const snap=base+Math.round((normal-base)*2/Math.PI)*Math.PI/2
    const angle=rise<.027?base:Math.abs(snap-normal)<.215?snap:normal
    const sx=Math.sin(angle),cx=Math.cos(angle)
    const uv=kind===SKYLIGHT?pts.map(([s,_,t])=>[s*.51,t*.59]):
      kind===PAVERS?metric(pts):pts.map(([s,_,t])=>[s*sx-t*cx,(s*cx+t*sx)*Math.hypot(1,rise)])
    b.face(pts,null,col,kind,uv)
    if(!tile&&!metal)continue
    for(let j=0;j<3;j++){
      const r=ids[j],s=ids[(j+1)%3],key=Math.min(r,s)*65536+Math.max(r,s)
      const previous=edges.get(key)
      if(!previous){edges.set(key,[x,z,ids[(j+2)%3]]);continue}
      edges.delete(key)
      const [X,Z,other]=previous
      if(Math.hypot(x-X,z-Z)<.266)continue
      const start=baked[r],end=baked[s],adjacent=baked[other]
      if(Math.max(start[1],end[1])<v.top+.34)continue
      const above=start[1]+x*(adjacent[0]-start[0])+z*(adjacent[2]-start[2])
      if(above>adjacent[1]+.097)cap(b,start,end,tile)
    }
  }
  fittings(b,v)
}

// Sample the actual triangular roof before adding any dormer or vent.
// This also discards positions over courtyards and clipped street edges.
function on(v,x,z){
  for(let j=0;j<v.faces.length;j+=3){
    const [p,q,r]=v.faces.slice(j,j+3).map(i=>v.vs[i])
    const a=q[0]-p[0],b=q[1]-p[1],c=r[0]-p[0],d=r[1]-p[1]
    const det=a*d-b*c
    if(Math.abs(det)<.0001)continue
    const i=((x-p[0])*d-(z-p[1])*c)/det,k=((z-p[1])*a-(x-p[0])*b)/det
    if(i<-.002||k<-.002||i+k>1.002)continue
    return v.top+p[2]+i*(q[2]-p[2])+k*(r[2]-p[2])
  }
}

function lightwell(b,v,x,z,w,d){
  const p=[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]]
  const h=p.map(q=>on(v,...q))
  if(h.some(n=>n==null))return
  const top=p.map(([x,z],i)=>[x,h[i]+.241,z])
  b.face(top,null,0xaba9a0,SKYLIGHT,[[0,0],[0,3],[4,3],[4,0]])
  for(let j=0;j<4;j++){
    const a=top[j],c=top[(j+1)%4]
    b.face([a,c,[c[0],c[1]-.423,c[2]],[a[0],a[1]-.423,a[2]]],null,0x746456)
  }
}

function hipVent(b,v,x,z,angle,width=1.27){
  const y=on(v,x,z)
  if(y==null)return
  const half=width*.5,dx=half*Math.cos(angle),dz=half*Math.sin(angle)
  const f=b.frame([x-dx,z-dz],[x+dx,z+dz])
  f.block(0,width,y-.67,y+.873,-.887,.369,0xb4987d,true)
  f.panel(.144,y+.058,width-.144,y+.715,.391,null,0x534c42,VENT,[0,0,width-.288,.657])
  for(const s of [-1,1]){
    const u=half+s*(half+.127)
    f.q([[half,y+1.16,.516],[u,y+.824,.516],[u,y+.824,-1.046],[half,y+1.16,-1.046]],
      null,0xeed5ba,TILE,[[0,0],[0,half],[1.553,half],[1.553,0]])
    f.q([[half,y+1.154,.428],[u,y+.821,.428],[half,y+.821,.428]],null,0xb29684)
  }
  f.block(-.107,width+.107,y+.775,y+.857,-1.002,.461,STONE,true)
}

function fittings(b,v){
  const north=[-153.5,-145.1,-136.6,-128.4,-120.1,-111.7,-103.4,-95.1,-86.6]
  if(v.tag==='frontW')for(const x of north)hipVent(b,v,x,-70.07,0,.945)
  if(v.id===58493)for(let j=0;j<9;j++)hipVent(b,v,-100.65,-130+j*4.43,Math.PI*.5,1.526)
  if(v.id===57436)for(const x of [-152.4,-138.8,-124.9,-111.1,-97.2])lightwell(b,v,x,65.02,4.197,2.319)
  if(v.tag==='palace'){
    for(let k=0;k<7;k++){
      const x=26.7+5.23*k
      hipVent(b,v,x,137.73-.603*x,-.537,1.107)
    }
    for(let k=0;k<5;k++)hipVent(b,v,57.51+k*1.643,66.51+k*4.42,-1.928,.892)
  }
  if(v.tag==='carminati'){
    for(const z of [-27.3,-21,-15.2,-7.1,4.2,10.3])hipVent(b,v,-177.3,z,-Math.PI*.5,.82)
  }
  if(v.tag==='arcivescovado'){
    for(const x of [126,139.6,156.2,169.4])hipVent(b,v,x,65.72,Math.PI,.849)
    for(const z of [75.7,93.6,109.9])hipVent(b,v,127.44,z,Math.PI*.5,.854)
  }
}

// Paired Arengario pavilions have light hipped metal roofs with a short
// longitudinal ridge. Their south returns are visible from the terraces.
export function towerRoof(f,d){
  const w=f.w,k=w*.5,y=30.348,h=31.719
  const p=[[.402,y,-.418],[w-.402,y,-.418],[w-.402,y,-d+.418],[.402,y,-d+.418]]
  const a=[k,h,-k],b=[k,h,-d+k]
  for(const [i,arr] of [[0,[p[0],p[1],a]],[1,[p[1],p[2],b,a]],[2,[p[2],p[3],b]],[3,[p[3],p[0],a,b]]]){
    f.q(arr,null,0xa79f94,LEAD,arr.map(([x,y,z])=>i%2?[z,x]:[x,z]))
  }
  f.block(k-.121,k+.121,h-.141,h+.047,b[2]-.05,a[2]+.05,0xb3a694,true)
  for(const edge of [0,w])f.block(edge-.024,edge+.024,30.11,30.49,-d,.007,STONE,true)
  for(const edge of [0,-d])f.block(0,w,30.106,30.49,edge-.126,edge+.126,STONE,true)
}

function rail(f,x0,x1,y,z){
  f.block(x0,x1,y,y+.16,z-.107,z+.109,0xb1a798,true)
  f.block(x0,x1,y+.953,y+1.052,z-.067,z+.066,0x515353,true)
  const n=Math.ceil((x1-x0)/1.397)
  for(let i=0;i<=n;i++){
    const a=x0+(x1-x0)*i/n
    f.block(a-.028,a+.028,y+.141,y+.985,z-.026,z+.027,IRON,true)
  }
}

function umbrella(f,x,z,y,r){
  const n=8
  f.pillar(x,z,[[y-.476,.057],[y+2.71,.047]],0x76624d,6)
  for(let i=0;i<n;i++){
    const p=(i,h)=>[x+r*Math.cos(TAU*i/n),y+h,z+r*Math.sin(TAU*i/n)]
    f.q([[x,y+2.832,z],p(i,2.257),p(i+1,2.257)],null,i%2?0xdcd7c8:0xf6f1e3)
    f.q([p(i,2.257),p(i+1,2.257),p(i+1,2.087),p(i,2.087)],null,0xc3b9a7)
  }
}

function canopy(f,x0,x1,z0,z1,y,count){
  const h=y+3.061
  for(let j=0;j<count;j++){
    const x=x0+(x1-x0)*j/count,u=x+(x1-x0)/count
    const m=(x+u)/2
    for(const a of [x,u]){
      f.q([[a,h,z0],[a,h,z1],[m,h+.172,z1],[m,h+.172,z0]],null,0xede8df)
      f.q([[a,h,z1],[m,h+.172,z1],[m,h-.187,z1],[a,h-.187,z1]],null,0xd8d2c9)
    }
    for(const z of [z0,z1]){
      f.block(x,u,h-.259,h-.176,z-.071,z+.074,0x8b8171,true)
      for(const i of [x,u])f.block(i-.048,i+.048,y-.37,h,z-.043,z+.043,0xab9e8c,true)
    }
  }
}

export function porticoRoof(f,id,y){
  const w=f.w
  if(id==='linkL'){
    canopy(f,.33,w-.33,-5.8,-.378,y+.067,5)
  }else if(id==='linkR'){
    for(const z of [-4.61,-1.569])for(let j=0;j<3;j++){
      umbrella(f,w*(j+.5)/3,z,y+.061,1.698)
    }
  }else if(id==='east'){
    f.block(.49,w-.486,y-.193,y+.256,-4.631,-.611,0xcac2b6,true)
    for(let i=0;i<2;i++)rail(f,i?32.59:.62,i?w-8.227:30.94,y+.242,-.74)
    for(let j=0;j<11;j++){
      const x=3.61+2.45*j
      f.block(x-.895,x+.837,y+.13,y+.478,-4.19,-1.81,0xd7d5c2,true)
      f.block(x-.891,x+.827,y+.438,y+.946,-4.34,-3.86,0xe5e4d1,true)
    }
    for(let j=0;j<4;j++)umbrella(f,38.55+j*6.791,-4.09,y+.26,2.297)
  }
}

// The rooftop restaurant on Piazza del Duomo is visible at the height
// of the cathedral walk. Match the three front canopies and the covered
// dining room set back behind them, not the temporary advertising wrap.
export function storeRoof(f){
  rail(f,.51,f.w-.5,30.523,-.954)
  for(const [x,u,n] of [[2.82,17.607,3],[20.133,39.91,4],[42.392,56.704,3]]){
    canopy(f,x,u,-9.274,-2.33,30.638,n)
    for(let i=0;i<2;i++){
      const a=i?u+.408:x-.408
      f.block(a-.34,a+.34,30.52,31.077,-9.46,-1.53,0x817770,true)
      f.block(a-.264,a+.26,31.038,31.41,-9.37,-1.62,0x47523e,true)
    }
  }
  const x0=1.141,x1=52.114,z0=-17.364,z1=-9.357,y=35.192,k=34.761
  f.q([[x0,k,z1],[x1,k,z1],[x1,y,z0],[x0,y,z0]],null,0xe4e6e4,SKYLIGHT,[[0,0],[25,0],[25,5],[0,5]])
  for(const z of [z0,z1]){
    f.panel(x0,30.46,x1,z===z0?y:k,z,null,0xa6a2a3,SKYLIGHT,[0,0,32,2])
    f.block(x0,x1,k-.322,k,z-.156,z+.147,0x8a8274,true)
  }
  for(const a of [x0,x1]){
    const g=f.child(a,z0,a,z1)
    g.panel(0,30.46,g.w,k,.003,null,0xbabcb7,SKYLIGHT,[0,0,6,2])
    g.q([[0,k,0],[0,y,0],[g.w,k,0]],null,0xa7978c)
  }
}

export function archSkylight(f,y){
  const l=f.w*.5-2.364,r=l+4.728
  f.block(l,r,y,y+.365,-7.57,-3.92,0x948775,true)
  f.q([[l,y+.414,-3.83],[r,y+.414,-3.83],[r,y+.612,-7.67],[l,y+.612,-7.67]],
    null,0xcccccc,SKYLIGHT,[[0,0],[4,0],[4,5],[0,5]])
}
