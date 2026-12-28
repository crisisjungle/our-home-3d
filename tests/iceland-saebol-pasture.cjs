// Walkable 2 m field between the half-metre beach and the 20 m bay mesh.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const src=require('esbuild').buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {footing} from './footing.js'
  export {roads} from './settlement.js'
  export {stableLanes,stableLine,stableTrack} from './saebol-track.js'
  export {roadsideEN} from './saebol-walk.js'
`},platform:'node',format:'cjs',bundle:true,write:false,loader:{'.webp':'empty'}})
const api={exports:{}}
new Function('module','exports','require',src.outputFiles[0].text)(api,api.exports,require)
const {batch,createGround,footing,roads,stableLanes,stableLine,stableTrack,roadsideEN}=api.exports
const ground=createGround()
const west='格伦达菲厄泽 · 马场西坡',east='格伦达菲厄泽 · 马场与西入口'
const beach='格伦达菲厄泽 · 双砾滩',bay='峡湾',approach='格伦达菲厄泽 · 西侧坡道'
const heights=new Map(),edges=new Map(),normals=new Map()
const key=(e,n)=>e+','+n
function line(a,b,e,n,x,z,step=2){
  const count=Math.hypot(x-e,z-n)/step,dx=(x-e)/count,dz=(z-n)/count
  for(let i=0;i<count;i++,e+=dx,n+=dz){
    const h=ground.elevation(e,n),y=ground.elevation(e+dx,n+dz)
    if(Math.min(h,y)<=0)continue
    const k=key(e,n),j=key(e+dx,n+dz)
    heights.set(k,h)
    heights.set(j,y)
    edges.set(k+'>'+j,{pair:[a,b].sort(),got:[]})
  }
}
line(west,beach,1220,-500,1360,-500,.5)
line(east,beach,1360,-500,1360,-360,.5)
line(west,east,1360,-620,1360,-500)
line(west,bay,1220,-620,1360,-620)
line(west,bay,1220,-620,1220,-500)
line(east,bay,1360,-700,1680,-700)
line(east,bay,1360,-700,1360,-620)
line(east,bay,1360,-360,1680,-360)
line(east,bay,1680,-700,1680,-420)
line(east,approach,1680,-420,1680,-360)
let facets=0
ground.build(null).traverse(({name,geometry})=>{
  if(![west,east,bay,beach,approach].includes(name))return
  const {position:p,normal:t}=geometry.attributes,ix=geometry.index.array
  const ids=new Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=-p.getX(i),z=p.getZ(i)
    if(x<1220||x>1680||z< -700||z> -360)continue
    const k=key(x,z)
    if(!heights.has(k))continue
    ids[i]=k
    assert(Math.abs(p.getY(i)-heights.get(k))<.00001,'Height seam at '+k)
    const normal=[t.getX(i),t.getY(i),t.getZ(i)]
    if(normals.has(k))assert.deepEqual(normal,normals.get(k),'Normal seam at '+k)
    normals.set(k,normal)
  }
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    if(name===west||name===east){
      const avg=f=>(p[f](a)+p[f](b)+p[f](c))/3
      const x=-avg('getX'),z=avg('getZ')
      assert(Math.abs(avg('getY')-ground.elevation(x,z))<.00001,'Terrain mismatch at '+key(x,z))
      facets++
    }
    if(!ids[a]&&!ids[b]&&!ids[c])continue
    for(let j=0;j<3;j++){
      const u=ids[ix[i+j]],v=ids[ix[i+(j+1)%3]]
      if(!u||!v)continue
      const edge=edges.get(u+'>'+v)??edges.get(v+'>'+u)
      if(edge)edge.got.push(name)
    }
  }
})
assert(edges.size>1000&&facets>60000)
assert.equal(normals.size,heights.size)
for(const [k,{pair,got}] of edges)assert.deepEqual(got.sort(),pair,'Open edge at '+k)

// Eaves and porch from the municipal aerial, independent of the house meshes.
const {roofs,check}=require('../scripts/iceland/reconstruction/saebol36/pasture-control.json')
for(const [id,[x,z,w,d,a]] of Object.entries(roofs)){
  const h=ground.elevation(x,z),c=Math.cos(a),s=Math.sin(a)
  const W=w+3.2+(id==='224'?2.2:0),D=d+3.2
  for(let i=0;i<=Math.ceil(W);i++)for(let j=0;j<=Math.ceil(D);j++){
    const u=W*i/Math.ceil(W)-w/2-1.6,v=D*(j/Math.ceil(D)-.5)
    assert(Math.abs(ground.elevation(x+c*u-s*v,z+s*u+c*v)-h)<.05,'Raised roof return '+id)
  }
}
for(const id of ['315','315b'])assert(Math.abs(ground.elevation(...roofs[id])-21.45)<.02)
// The 10 and 15 metre curves only cover the north-eastern corner.
const err=Object.entries(check.traces).flatMap(([h,rows])=>rows.map(p=>Math.abs(ground.elevation(...p)-h))).sort((a,b)=>a-b)
assert(err.length===73&&err[36]<.33&&err[68]<.7)
for(const [x,z,h] of [[1320,-510,9.57],[1330,-510,10.3],[1340,-570,16.3]]){
  assert(Math.abs(ground.elevation(x,z)-h)<.08,'Missing grass ridge at '+key(x,z))
}

const b=batch()
roads(b,ground,{drive(){}})
const geometry=b.geometry(),ix=geometry.index.array,{position:p,pattern:q}=geometry.attributes
let gravel=0,asphalt=0
for(let i=0;i<ix.length;i+=3){
  const a=ix[i],style=Math.round(q.getZ(a)*1000)
  if(style<1000||style>1250)continue
  const avg=f=>(p[f](a)+p[f](ix[i+1])+p[f](ix[i+2]))/3
  const x=-avg('getX'),z=avg('getZ')
  if(x<1220||x>1680||z< -700||z> -360||x<1360&&(z> -500||z< -620))continue
  const gap=avg('getY')-ground.elevation(x,z)
  assert(gap>0&&gap<.1,'Road height at '+key(x,z))
  if(style===1070||style===1077){
    assert(Math.abs(gap-.042)<.0001,'Gravel at '+key(x,z))
    gravel++
  }else if(style===1250){
    assert(Math.abs(gap-.092)<.0001,'Asphalt at '+key(x,z))
    asphalt++
  }
}
assert(gravel>8000&&asphalt>6000)
const paths=footing(ground,{traverse:cb=>cb({isMesh:true,userData:{footing:'path'},geometry})})
let steps=0,maxRise=0
function walk(route,stride){
  let hit=paths.sample(...route[0])
  for(let i=1;i<route.length;i++){
    const [a,b]=route[i-1],[x,z]=route[i]
    const n=Math.ceil(Math.hypot(x-a,z-b)/stride),dx=(x-a)/n,dz=(z-b)/n
    for(let j=1;j<=n;j++){
      const e=a+j*dx,y=b+j*dz,last=hit
      hit=paths.walk(e,y,last,dx,dz)
      assert(hit&&!hit.wall,'Blocked path at '+key(e,y))
      // The very end of a gravel spur can round just past the last
      // Float32 edge. The walker must also be able to take this step.
      if(i!==route.length-1||j!==n)assert(hit.kind==='path'||hit.kind==='road','Turf gap at '+key(e,y))
      maxRise=Math.max(maxRise,Math.abs(hit.h-last.h))
      steps++
    }
  }
}
const routes=require('../web/iceland/map.json').roads.filter(([id])=>stableLanes.has(id))
  .map(([id,,line])=>{
    const points=stableLine(id,line),end=points.findIndex(([e])=>e>1680)
    if(end<0)return points
    const [a,b]=points[end-1],[x,z]=points[end]
    return [...points.slice(0,end),[1680,b+(1680-a)*(z-b)/(x-a)]]
  })
assert.equal(routes.length,5)
routes.push(stableTrack.coords)
for(const r of [-3.3,0,3.3])routes.push(Array.from({length:286},(_,i)=>roadsideEN(i,r)))
for(const line of routes){
  walk(line,.21)
  walk(line.toReversed(),.047)
}
assert(maxRise<.065)
console.log('Pasture',{facets,seams:edges.size,roofs:Object.keys(roofs).length,gravel,asphalt,steps,maxRise})
