/* Compare the breaker field with the actual terrain, then check the
 * reflection camera on both centred and cropped lenses. No screenshots
 * or GPU are needed. Run from the project root with node tests/iceland-fjord.cjs. */
const {buildSync}=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const bundle=buildSync({stdin:{resolveDir:path.resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {fjord} from './fjord.js'
  export {Scene,PerspectiveCamera,Vector3,MathUtils,LinearFilter,RepeatWrapping} from 'three'
`},bundle:true,format:'cjs',target:'node20',platform:'node',write:false})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,fjord,Scene,PerspectiveCamera,Vector3,MathUtils,LinearFilter,RepeatWrapping}=js.exports
const terrain=createGround(),scene=new Scene(),{lerp}=MathUtils
const sky={screenHeight:{value:900},lightMix:{value:new Vector3(1,0,0)}}
const detail={visible:true},seen=[]
const sea=fjord(scene,sky,terrain,detail)
const water=scene.children[0],{shoreField,waves,reflected}=water.material.uniforms
const {data,width,height}=shoreField.value.image
assert.equal(shoreField.value.magFilter,LinearFilter)
assert.equal(shoreField.value.minFilter,LinearFilter)
assert.equal(data.length,width*height)
assert.equal(waves.value.wrapS,RepeatWrapping)
assert.equal(waves.value.wrapT,RepeatWrapping)
assert(waves.value.generateMipmaps,'Unfiltered ripples')

// Decode normalized red as metres using the same texel-centre convention
// as the fragment shader. Every point below is inside the unfaded patch.
function field(e,n){
  const x=(e+1760)/3-.5,y=(n-1440)/3-.5,i=Math.floor(x),j=Math.floor(y)
  const k=i+j*width
  const a=lerp(data[k],data[k+1],x-i),b=lerp(data[k+width],data[k+width+1],x-i)
  const code=lerp(a,b,y-j)
  return (code-16+Math.max(0,code-96))*.3
}
function crossing(n,land,sea){
  assert(terrain.elevation(land,n)>=0&&terrain.elevation(sea,n)<0,'Missing bank at N'+n)
  for(let i=0;i<25;i++){
    const middle=(land+sea)/2
    if(terrain.elevation(middle,n)>=0)land=middle
    else sea=middle
  }
  return (land+sea)/2
}
function stats(values){
  values.sort((a,b)=>a-b)
  const at=p=>+lerp(values[Math.floor(p)],values[Math.ceil(p)],p%1).toFixed(3)
  return {n:values.length,median:at((values.length-1)/2),p95:at((values.length-1)*.95),max:at(values.length-1)}
}
// Trace the western beach independently of the OSM offsets. Sample the
// same 76 stations as the calibrated summit comparison, with a one-metre
// distance reference, to catch a return to the old dry-cell atlas.
const beach=[]
for(let n=3010;n<=3840;n++)beach.push([crossing(n,-1090,-460),n])
const strip=beach.filter(([,n])=>n%10===0&&n>=3050&&n<=3800)
assert.equal(strip.length,76)
const distances={}
for(const d of [0,5,10,20,40]){
  const samples=strip.map(([e,n])=>field(e+d,n))
  const reference=strip.map(([e,n])=>Math.min(...beach.map(([x,y])=>Math.hypot(x-e-d,y-n))))
  const error=stats(samples.map((v,i)=>Math.abs(v-reference[i])))
  assert(error.max<(d<=20?.46:1.4),'Shift at '+d+' m east of the beach')
  distances[d]={reference:stats(reference).median,field:stats(samples).median,error}
}
// On the opposite side of the bay, follow the seaward contact around
// each headland. A transect can intersect the land more than once.
const cape=[]
for(let n=1770;n<2340;n++){
  let right=1190
  while(right>450&&terrain.elevation(right-1,n)<0)right--
  if(right>450)cape.push(Math.abs(field(crossing(n,right-1,right),n)))
}
const capeError=stats(cape)
assert(capeError.n===570&&capeError.p95<.55&&capeError.max<1.1,'Missing or shifted headland')

// Sample the two arms and central spur of the lake, then check the
// vertices carrying the track above the eastern bank. The dark-water
// footprint in the July 2023 Sentinel crop is approximately 18 ha.
let wet=0
for(let n=3650;n<=4280;n+=5)for(let e=-1740;e<=-1070;e+=5){
  if(terrain.elevation(e,n)<0)wet++
}
const lakeHa=wet*25/10000
assert(Math.abs(lakeHa-18)<.4,'Missing lake shore')
assert(terrain.elevation(-1705,4215)<0&&terrain.elevation(-1174,4148)<0)
assert(terrain.elevation(-1360,3990)>5&&terrain.elevation(-1590,4200)>4)
for(const [e,n,y] of [[-1080,4050,5.625],[-1120,3810,6.25],[-1170,3710,4.375]]){
  assert.equal(terrain.elevation(e,n),y,'Track displaced by a lake bank')
}

// Exercise the real reflection setup. Point the lens towards a point on
// the water, then raise its reflected ray into the sky. The long-lens
// guard must retain the sky, even close to the bottom of the cropped image.
const previous={},mirrors=[]
let active=previous,released=0
const renderer={
  getRenderTarget:()=>active,setRenderTarget:target=>{active=target},
  getDrawingBufferSize:size=>size.set(1760,990),extensions:{has:()=>true},
  render(scene,camera){
    assert(!water.visible&&active!==previous)
    assert.equal(sky.screenHeight.value,active.height)
    assert(camera.position.y<0)
    if(!mirrors.length)active.addEventListener('dispose',()=>released++)
    mirrors.push(active);seen.push(detail.visible)
  }
}
for(const [angle,shift,cx] of [[58,0,0],[17.66,-.539,-.034],[8.66,-.399,-.019],[6.72,-.447,.324]]){
  const eye=new PerspectiveCamera(angle,16/9,.7,32000)
  eye.position.set(0,32,0)
  eye.rotation.set(shift?-.035+Math.atan(-2*shift/eye.projectionMatrix.elements[5]):-.12,0,0)
  eye.rotateZ(.009)
  eye.projectionMatrix.elements[8]-=2*cx
  eye.projectionMatrix.elements[9]+=2*shift
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  eye.updateMatrixWorld()
  const original=eye.projectionMatrix.clone()
  sea.reflect(renderer,eye)
  assert(water.visible&&active===previous&&sky.screenHeight.value===900)
  assert(eye.projectionMatrix.equals(original),'Reflection changed the pilot camera')
  for(const y of [0,128]){
    const point=new Vector3(0,y,-780)
    const target=point.clone().applyMatrix4(reflected.value)
    assert(Math.abs(target.x)<1&&Math.abs(target.y)<1,'Reflection clipped on '+angle+' degree lens')
    if(y===0)assert(Math.abs(target.x+.9*point.project(eye).x)<1e-6,'Off-axis reflection shifted sideways')
  }
}
assert.equal(mirrors.length,4)
assert(mirrors.every(target=>target===mirrors[0]),'Per-frame allocation of the sea mirror')
Object.assign(sky,{seconds:{value:1},july:{value:1},harvest:{value:0},autumn:{value:0},flying:{value:1}})
const walker=new PerspectiveCamera(67,16/9,.08,32000)
walker.position.set(0,32,0);walker.rotation.x=-.12
function walk(x,dt=1/60,stage=0){
  walker.position.x=x
  walker.updateMatrixWorld()
  sky.seconds.value+=dt
  const start=mirrors.length
  sea.reflect(renderer,walker,stage,2,true)
  return mirrors.length-start
}
assert.equal(walk(0),1)
assert.equal(walk(.04),0,'Close step should retain the cached reflection')
assert.equal(walk(.34),0)
assert.equal(walk(.42),1,'Accumulated movement left the guard band')
walker.rotation.y=.44
assert.equal(walk(.43),1,'Looking back requires a new mirror')
walker.fov=47;walker.updateProjectionMatrix()
assert.equal(walk(.43),1,'Zoom requires a new mirror')
assert.equal(walk(.44,.021,2),1,'A different water level requires a new mirror')
assert.equal(walk(.44,.16,2),1,'Do not use an expired mirror')
sky.spring={value:.25}
assert.equal(walk(.44,.016,2),1,'Crossfade from dry grass to spring fog needs a new mirror')
assert.equal(walk(.44,.016,2),0,'A static spring sky can reuse its mirror')
// While turning at the falls only the mirror should use the simpler
// mountain. A pause, a close lens or photo, and the next flight require
// the complete field again, even if the last texture is still young.
walker.fov=67;walker.updateProjectionMatrix()
walker.position.set(-25,19,-27)
function pan(expect,{turn=.11,walk=true,photo=false,dt=.02}={}){
  sky.seconds.value+=dt
  walker.rotation.y+=turn
  walker.updateMatrixWorld()
  const start=seen.length,before=detail.visible
  sea.reflect(renderer,walker,2,2,walk,photo)
  assert.equal(seen.length,start+1,'Expected a new reflection')
  assert.equal(seen.at(-1),expect,'Unexpected reflected mountain detail')
  assert.equal(detail.visible,before,'Changed the main mountain')
}
pan(true,{turn:0})
pan(false)
pan(true,{turn:0})
pan(false)
pan(true,{photo:true})
pan(true,{dt:.4})
pan(false)
pan(true,{walk:false})
pan(true)
walker.position.z=108
pan(true)
walker.position.z=-27
walker.fov=32;walker.updateProjectionMatrix()
pan(true)
walker.fov=67;walker.updateProjectionMatrix()
detail.visible=false
pan(false)
detail.visible=true
renderer.render=()=>{assert(!detail.visible);throw Error('interrupted pan')}
assert.throws(()=>pan(false),/interrupted pan/)
assert(detail.visible&&water.visible&&active===previous&&sky.screenHeight.value===900)
renderer.render=()=>{throw Error('interrupted mirror')}
assert.throws(()=>sea.reflect(renderer,new PerspectiveCamera()),/interrupted mirror/)
assert(water.visible&&active===previous&&sky.screenHeight.value===900,'Broken mirror left the main view hidden')
for(const tex of [shoreField,waves])tex.value.addEventListener('dispose',()=>released++)
sea.dispose()
assert.equal(released,3,'Leaked water field or render target')
console.log(JSON.stringify({distances,capeError,lakeHa,mirrors:mirrors.length,released},null,2))
