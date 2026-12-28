// V20, the Visconti east window. Local X points north, height starts
// at the sill, and D increases eastward from the plane of the glass.
// Profiles follow the projection in viscontiExterior.py. Depth away
// from the recovered strips is estimated. The folded sun, lancets and
// foils share their paths with the inward-facing glasswork.
import {APSE,EAST_STONE,METAL,marble} from './stone.js'
import {tracery,half,pitch,bottom,centre} from './tracery.js'
import {apsePlinth} from './apsePlinth.js'
import opening from '../inside/ambulatory/opening.json' with {type:'json'}
import lens from './eastLens.json' with {type:'json'}
import relief from './eastRelief.json' with {type:'json'}
const wall=opening.z
const local=([x,y,d])=>[x,y+bottom,d-wall]
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const mix=(x,y,t)=>x+t*(y-x)
const clamp=t=>Math.min(1,Math.max(0,t))
function plate([x,y,d],high){
  const {eye:[u,v,z],width,d:D,low,high:h}=high?lens.upper:lens.lower
  const k=(z-D)/(z-d)
  const s=clamp(.5+(u+(x-u)*k)/width)
  const t=clamp((v+(y-v)*k-low)/(h-low))
  return [high?.25+.5*s:.75+.25*s,t]
}
function surface(b,rows,material,colour=0xffffff){
  let a=b.uv.length
  b.skin(rows.map(row=>row.map(local)),colour,material,false)
  // At the hub successive spokes share one point. A zero normal
  // there would be normalised to NaN by the vertex shader.
  for(let i=a;i<b.n.length;i+=3)if(!(b.n[i]||b.n[i+1]||b.n[i+2])){
    const j=i+(i===a||i<a+3*rows[0].length?1:-1)*3*rows[0].length
    const n=b.n[j]||b.n[j+1]||b.n[j+2]
    b.n[i]=n?b.n[j]:0
    b.n[i+1]=n?b.n[j+1]:0
    b.n[i+2]=n?b.n[j+2]:127
  }
  const high=.5*(rows[0][0][1]+rows[rows.length-1][0][1])>=12.278
  for(const row of rows)for(const p of row){
    const [u,v]=material===APSE+1?[.5-.5*p[0]/half,p[1]/23.7]:plate(p,high)
    b.uv[a]=u;b.uv[a+1]=v;a+=3
  }
}
// True circular arch each side of the crown. An angular parameter
// gives an evenly sampled spring where the slope would be infinite.
const spring=16.447
function arc(w,y,t){
  const h=y-spring,R=(w*w+h*h)/(2*w),a=Math.asin(h/R)*t
  return [w-R*(1-Math.cos(a)),spring+R*Math.sin(a)]
}
function eastOpening(b,width,top){
  const n=[9,23,51][b.level],H=top-bottom
  const finish=rows=>surface(b,rows,EAST_STONE)
  const glazing=rows=>surface(b,rows,APSE+1)
  const rock=rows=>b.skin(rows.map(row=>row.map(local)),marble,undefined,false)
  // D, throat half width, apex above sill. Deep central cove between
  // the thin roll at the glazing and the protruding hood mould.
  const profile=[
    [-.025,half-.031,22.975],[.085,half-.047,22.985],
    [.137,half-.089,22.962],[.163,half-.061,22.997],[.171,half+.014,23.034],
    [.123,half+.056,23.076],[.196,half+.083,23.129],
    [.227,half+.141,23.176],[.28,half+.178,23.235],
    [.384,half+.187,23.296],[.472,half+.226,23.346],
    [.55,half+.301,23.426],[.636,half+.399,23.524],
    [.672,half+.458,23.568],[.714,half+.464,23.592],
    [.745,half+.421,23.614],[.797,half+.429,23.667],
    [.849,half+.481,23.725],[.85,half+.559,23.791],
    [.826,half+.606,23.83],[.758,half+.662,23.873],
    [.787,half+.683,23.903],[.86,half+.722,23.955],
    [.864,half+.757,23.982],[.818,half+.804,24.033],
    [.799,half+.813,24.055],[.835,half+.841,24.093],
    [.837,half+.873,24.141],[wall,5.71,24.17]]
  const rim=b.level?profile:profile.filter((p,i)=>[0,2,4,6,10,14,17,20,24,28].includes(i))
  const R=half-.018,T=23.056
  // A single pane behind the actual openings. The orientation agrees
  // with that of the interior negative and daylight photographs.
  glazing([[[R,0,0],[-R,0,0]],[[R,spring,0],[-R,spring,0]]])
  for(const s of [-1,1]){
    glazing(steps(n,t=>{
      const [x,y]=arc(R,T,t)
      return [[x*s,y,0],[0,y,0]]
    }))
    for(const [a,h] of [[0,12.236],[12.236,spring]]){
      finish([[...rim.map(([d,u])=>[u*s,a,d])],[...rim.map(([d,u])=>[u*s,h,d])]])
      finish([a,h].map(y=>[5.71,6.4].map(x=>[s*x,y,wall])))
      rock([a,h].map(y=>[6.4,width*.5].map(x=>[s*x,y,wall])))
    }
    finish(steps(n,t=>rim.map(([d,w,y])=>{
      const [x,h]=arc(w,y,t)
      return [s*x,h,d]
    })))
    finish(steps(n,t=>{
      const [x,y]=arc(5.71,24.17,t)
      return [[s*x,y,wall],[s*x,H,wall]]
    }))
    finish([spring,H].map(y=>[5.71,6.4].map(x=>[s*x,y,wall])))
    rock([spring,H].map(y=>[6.4,width*.5].map(x=>[s*x,y,wall])))
    // Raised responses of the ten blind bays between the arch and
    // parapet. Keep the clear arch below them.
    for(let j=0;j<=4;j++){
      const X=j*1.427
      if(j===0&&s===-1)continue
      const run=5.71-X
      const r=(5.71*5.71+(24.17-spring)**2)/11.42
      const y0=spring+Math.sqrt(Math.max(0,run*(2*r-run)))
      const profile=[[-.061,0],[-.047,.052],[0,.067],[.047,.052],[.061,0]]
      finish([y0,H].map(y=>profile.map(([x,d])=>[X*s+x,y,wall+d])))
    }
  }
  // Plinth below the recess and the continuous sloping marble sill.
  apsePlinth(b,1,width)
}
// Volume meshes compacted in millimetres. The main template owns
// its vertices, so use its local coordinates before instancing.
function sculptures(b){
  const {data,n,split}=relief[b.level]
  const bytes=Uint8Array.from(atob(data),s=>s.charCodeAt(0))
  const P=new Int16Array(bytes.buffer,0,3*n)
  const F=new Uint16Array(bytes.buffer,6*n)
  const N=new Float32Array(P.length),base=b.p.length/3
  for(let t=0;t<F.length;t+=3){
    const ai=F[t],bi=F[t+1],ci=F[t+2]
    const a=3*ai,u=3*bi,v=3*ci
    const x=P[u]-P[a],y=P[u+1]-P[a+1],z=P[u+2]-P[a+2]
    const r=P[v]-P[a],s=P[v+1]-P[a+1],q=P[v+2]-P[a+2]
    for(const j of [a,u,v]){
      N[j]+=y*q-z*s
      N[j+1]+=z*r-x*q
      N[j+2]+=x*s-y*r
    }
    b.i.push(base+ai,base+bi,base+ci)
  }
  for(let i=0;i<n;i++){
    const j=i*3
    const p=[P[j]*.001,P[j+1]*.001,P[j+2]*.001]
    const x=N[j],y=N[j+1],z=N[j+2]
    const k=127/Math.max(.001,Math.hypot(x,y,z))
    if(x||y||z)b.n.push(Math.round(x*k),Math.round(y*k),Math.round(z*k))
    else b.n.push(0,0,127)
    b.p.push(...local(p))
    b.uv.push(...plate(p,i<split),EAST_STONE)
    b.c.push(255,255,255)
  }
}
export function visconti(b,width,top){
  eastOpening(b,width,top)
  sculptures(b)
  const u=lens.upper.eye
  const fromImage=(x,y,d)=>{
    const g=(u[2]-d)/(u[2]-lens.upper.d)
    return [u[0]+(x-u[0])*g,u[1]+(y-u[1])*g,d]
  }
  // Interior and exterior photographs see opposite ridges of each
  // flame. At the very centre all twenty flanks meet a single boss.
  surface(b,steps(11,(t,j)=>steps(80,f=>{
    const a=f*Math.PI*2,r=.47*t
    const d=.249+.028*t-.012*t*Math.sin(10*a+3*t)
    return fromImage(.014+r*Math.cos(a),18.322+r*Math.sin(a),d)
  })),EAST_STONE)
  tracery(b.level,(points,type)=>{
    const star=type==='star'
    const rows=points.map(row=>row.map(([x,y,d])=>{
      const f=clamp((y-12.)/3.45)
      if(star){
        const y0=y-centre,r=Math.hypot(x,y0)
        const t=clamp((r-.22)/1.13)
        const k=1.06+.022*t
        const w=(.014-.014*t)+(x-.0247*y0)*k
        const h=18.322-.098*t+(y0+.0247*x)*(k+.032*t)
        const height=mix(.251,d*1.37,clamp(r/.33))
        return fromImage(w,h,height)
      }
      return [x-.052*f,y+.064*f,d*.927]
    }))
    // Avoid a discontinuity at the overlap of the two photographic
    // plates. The narrow vertical piers can span both exposures.
    if(rows.length===2&&rows[0][0][1]<12.21&&rows[1][0][1]>12.21){
      const mid=rows[0].map(([x,,d])=>[x,12.21,d])
      surface(b,[rows[0],mid],EAST_STONE)
      surface(b,[mid,rows[1]],EAST_STONE)
    }else surface(b,rows,EAST_STONE)
  })
  if(b.level){
    for(let j=1;j<=10;j++){
      const h=j*1.2
      const r=j===5?.054:.031
      b.box(0,bottom+h,.032-wall,2*half,r,.041,0x51433a,METAL)
    }
  }
}
