/* Hóp uses one stable shelf, with no new flight height. Verify that
 * its connected core stays inside the five-date survey's raster support
 * and the summer edge inside its independent three-date minimum.
 * Exercise the mirrored camera in all three water datums. */
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const {inflateSync}=require('node:zlib')
const fs=require('node:fs')
const root=resolve(__dirname,'..')
const js=buildSync({stdin:{resolveDir:resolve(root,'web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {fjord,registerPools} from './fjord.js'
  export {coastalPlan} from './coastal-houses.js'
  export {default as meta} from './hop.json'
  export {default as atlas} from './map.json'
  export {Scene,PerspectiveCamera,Vector3} from 'three'
`},bundle:true,platform:'node',format:'cjs',target:'node20',write:false})
const mod={exports:{}}
new Function('module','exports','require',js.outputFiles[0].text)(mod,mod.exports,require)
const {coastalPlan,createGround,fjord,registerPools,meta,atlas,Scene,PerspectiveCamera,Vector3}=mod.exports
const {east,north,width:w,height:h}=meta
const terrain=createGround(),scene=new Scene(),stream={visible:true}
const sky={screenHeight:{value:900},lightMix:{value:new Vector3(1,0,0)}}
const falls=registerPools(scene,stream)
const sea=fjord(scene,sky,terrain)
const gulf=scene.getObjectByName('Grundarfjörður · 海湾')
const hop=scene.getObjectByName('Hóp · 湖与湿岸')
const {chart,mirror,mirrorView,amount}=hop.material.uniforms
const agreement=resolve(root,'scripts/iceland/reconstruction/hop33/agreement.json')
const points=JSON.parse(fs.readFileSync(agreement,'utf8'))
const masks=JSON.parse(fs.readFileSync(resolve(agreement,'../days.json'),'utf8'))
const joint=inflateSync(Buffer.from(points.persistent,'base64'))
assert.equal(joint.length,w*h)
const image=chart.value.image
assert.equal(image.data.length,w*h*4)
const observed=inflateSync(Buffer.from(points.observed,'base64'))
const dates=points.days
assert.equal(observed.length,w*h)
assert.equal(dates.length,new Set(dates).size)
assert.deepEqual(dates,Object.keys(masks))
const votes=new Uint8Array(w*h)
for(const day of dates){
  const bytes=inflateSync(Buffer.from(masks[day],'base64'))
  assert.equal(bytes.length*8,w*h)
  for(let k=0;k<w*h;k++)votes[k]+=bytes[k>>3]>>(7-(k&7))&1
}
const low=new Set(),high=new Set()
const houses=atlas.houses.filter(([id])=>coastalPlan.has(id))
const road=atlas.roads.find(([id])=>id===250746448)[2]
let gap=Infinity,wall=Infinity,shift=0,margin=0,minimum=Infinity
assert.equal(houses.length,9)
for(let idx=0;idx<w*h;idx++){
  const x=idx%w,y=Math.floor(idx/w)
  const e=east+x,n=north-y
  const d=image.data[idx*4]-128
  const delta=image.data[idx*4+3]
  assert(d+delta<=127)
  if(d>0){
    low.add(idx)
    assert.equal(joint[idx],1,'Core crosses the five-date limit')
  }else if(image.data[idx*4+1]>=64)margin++
  if(d+delta<=0)continue
  high.add(idx)
  minimum=Math.min(minimum,observed[idx])
  assert.equal(votes[idx],observed[idx])
  assert(observed[idx]>=3&&observed[idx]<=dates.length,'Summer water without 3 observations')
  assert(x>1&&x<w-2&&y>1&&y<h-2)
  for(const dx of [-.5,.5])for(const dz of [-.5,.5])
    shift=Math.max(shift,Math.abs(terrain.elevation(e+dx,n+dz)-1.4))
  for(let i=1;i<road.length;i++){
    const [a,b]=road[i-1],[x,z]=road[i],u=x-a,v=z-b
    const t=Math.max(0,Math.min(1,((e-a)*u+(n-b)*v)/(u*u+v*v)))
    gap=Math.min(gap,Math.hypot(e-a-t*u,n-b-t*v))
  }
  for(const [id,cx,cz,,,yaw] of houses){
    const c=Math.cos(yaw),s=Math.sin(yaw),de=e-cx,dn=n-cz
    const x=-c*de-s*dn,z=-s*de+c*dn
    for(const [l,r,a,b] of coastalPlan.get(id))
      wall=Math.min(wall,Math.hypot(Math.max(l-x,x-r,0),Math.max(a-z,z-b,0)))
  }
}
const surface=low.size,summer=high.size
assert.equal(surface,5116)
assert(summer>7900&&summer<12000&&margin>2000&&gap>7&&wall>12&&shift<.0001)

// Check every distinct transition. Integer distance d and July increment a
// activate a cell at season > -d/a. Grow all equal crossings together.
const parent=new Int32Array(w*h).fill(-1)
let components=0
function rootOf(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
  return i
}
function add(i){
  parent[i]=i
  components++
  for(const k of [i-1,i+1,i-w,i+w]){
    if(parent[k]===-1)continue
    const a=rootOf(i),b=rootOf(k)
    if(a!==b){parent[a]=b;components--}
  }
}
const events=new Map()
for(const k of high){
  if(low.has(k)){add(k);continue}
  const stage=(128-image.data[4*k])/image.data[4*k+3]
  assert(stage>=0&&stage<1)
  if(!events.has(stage))events.set(stage,[])
  events.get(stage).push(k)
}
assert.equal(components,1,'Disconnected persistent surface')
for(const stage of [...events.keys()].sort((a,b)=>a-b)){
  for(const k of events.get(stage))add(k)
  assert.equal(components,1,'Disconnected water at transition '+stage)
}
const saved={},frames=[]
let active=saved,freed=0
chart.value.addEventListener('dispose',()=>freed++)
const renderer={
  getRenderTarget:()=>active,setRenderTarget:t=>{active=t},
  getDrawingBufferSize:sz=>sz.set(1600,900),extensions:{has:()=>true},
  render(scene,camera){
    assert(!hop.visible&&!stream.visible&&!gulf.visible&&active!==saved)
    assert(Number.isFinite(camera.projectionMatrix.elements[2]))
    frames.push({y:camera.position.y,target:active})
  }
}
let local
for(const [x,y,z,dx,dy] of [[709,10,2467,0,0],[748,37,2444,-.091,.03],[685,11,2574,.031,0],[12,79,451,0,0]]){
  frames.length=0
  const eye=new PerspectiveCamera(43,16/9,.4,32000),target=new Vector3(711,1.4,2504)
  eye.position.set(x,y,z)
  eye.lookAt(target)
  eye.projectionMatrix.elements[8]+=dx;eye.projectionMatrix.elements[9]+=dy
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  eye.updateMatrixWorld()
  const start=eye.projectionMatrix.clone()
  sea.reflect(renderer,eye)
  assert(eye.projectionMatrix.equals(start))
  assert(hop.visible&&stream.visible&&gulf.visible&&active===saved)
  assert.equal(sky.screenHeight.value,900)
  assert.equal(falls.lowerAmount.value,0)
  assert.equal(falls.upperAmount.value,0)
  if(z<1000){
    assert.equal(frames.length,1)
    assert.equal(amount.value,0)
    continue
  }
  assert.equal(frames.length,2)
  assert(Math.abs(frames[1].y-(2.8-y))<1e-7)
  const point=target.clone().applyMatrix4(mirrorView.value)
  assert(Math.abs(point.x+.82*target.clone().project(eye).x)<1e-6)
  assert(Math.abs(point.y-.72*target.clone().project(eye).y)<1e-6)
  assert(amount.value>.94)
  if(!local){
    local=frames[1].target
    local.addEventListener('dispose',()=>freed++)
  }
  assert(local===frames[1].target&&local.texture===mirror.value)
}
// From the balcony, the bay and both falls are in the same frustum.
// The three background images can stagger while the camera is still.
// The main water shaders continue on the full simulation clock.
for(const key of ['seconds','autumn','harvest','july','flying'])sky[key]={value:0}
const windowEye=new PerspectiveCamera(67,16/9,.8,32000)
windowEye.position.set(-16.558,26.5048,-38.895)
windowEye.lookAt(-28,15,7)
let flow=1,mode=0
function sample(dt=1/30){
  sky.seconds.value+=dt
  windowEye.updateMatrixWorld()
  frames.length=0
  sea.reflect(renderer,windowEye,flow,mode)
  assert(hop.visible&&stream.visible&&gulf.visible&&active===saved)
  assert.equal(sky.screenHeight.value,900)
  assert(falls.lowerAmount.value>0&&falls.upperAmount.value>0)
  return frames.length
}
assert.equal(sample(),3)
const updates=new Map(frames.map(v=>[v.target,0]))
assert.equal(updates.size,3)
let draws=0
for(let i=1;i<=60;i++){
  draws+=sample()
  for(const v of frames)updates.set(v.target,i)
  for(const last of updates.values())assert(i-last<=5,'Stale reflection in a pool')
}
assert(draws<75,'Repeated the whole valley from a still window')
windowEye.position.x-=.004
assert.equal(sample(),3)
windowEye.rotateY(.001)
assert.equal(sample(),3)
windowEye.zoom=1.11;windowEye.updateProjectionMatrix()
assert.equal(sample(),3)
assert.equal(sample(),0)
mode=2;assert.equal(sample(),3)
flow=0;assert.equal(sample(),3)
sky.july.value=1;assert.equal(sample(),3)
assert.equal(sample(-2),3)
assert.equal(sample(.4),3)
sky.flying.value=1
assert.equal(sample(),3)
assert.equal(sample(),3)
const eye=new PerspectiveCamera(60,16/9,.8,32000)
eye.position.set(730,28,2435);eye.lookAt(705,1.4,2499);eye.updateMatrixWorld()
renderer.render=()=>{if(active===local)throw Error('interrupted')}
assert.throws(()=>sea.reflect(renderer,eye),/interrupted/)
assert(hop.visible&&stream.visible&&gulf.visible&&active===saved&&sky.screenHeight.value===900)
sea.dispose()
assert.equal(freed,2)
console.log({surface,summer,margin,dates:dates.length,minimum,blends:events.size,roadClearance:gap,wall,shift,freed})
