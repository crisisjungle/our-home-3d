// Validate the rendered surface and its collision envelope independently.
// Use real packed assets and the production camera sort, with no WebGL context.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const {outputFiles}=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {makeFalls,riverHeight} from './falls.js'
    export {poolGaussians} from './gaussian.js'
    export {sodFloor} from './sod.js'
    export {Scene,PerspectiveCamera} from 'three'`,
    resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,require)
const {createGround,riverHeight,makeFalls,sodFloor,Scene,PerspectiveCamera,poolGaussians}=mod.exports
const scene=new Scene(),ground=createGround()
assert.equal(sodFloor(0,0),0)
assert(sodFloor(49,-11)>8)
const falls=makeFalls(scene,{},ground)
const rocks=scene.children.filter(m=>m.name.includes('下瀑南岸')&&!m.name.includes('高斯'))
assert.equal(rocks.length,6)
const counts={}
let corners=0,nearest=Infinity,uncovered=0
for(const m of rocks){
  const g=m.geometry,p=g.attributes.position
  assert(g.index&&g.index.count%3===0)
  counts[m.name.split(' · ').at(-1)]=g.index.count/3
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
  assert(g.index.array.every(i=>i<p.count))
  for(let i=0;i<p.count;i++){
    const e=-p.getX(i),n=p.getZ(i),h=p.getY(i)
    const d=sodFloor(e,n)-h
    if(d<-.0001||riverHeight(e,n)<h-.0001)uncovered++
    nearest=Math.min(nearest,d)
    corners++
  }
}
console.log('south wall',counts,{corners,nearest,uncovered})
assert.equal(counts['下瀑南岸岩檐'],51200)
assert.equal(counts['下瀑南岸草丘'],46656)
assert.equal(counts['下瀑南岸弯道'],24496)
assert.equal(counts['下瀑南岸侧岩'],32964)
assert.equal(uncovered,0)
for(const stage of [0,2,1]){
  falls.setStage(stage)
  assert(rocks.every(m=>m.parent===scene))
}
const field=poolGaussians({},'sod'),camera=new PerspectiveCamera(59,16/9,.01,300)
const {mesh}=field
const n=mesh.geometry.instanceCount,order=mesh.geometry.attributes.primitive
const points=mesh.material.uniforms.lobes.value.image.data
assert(points.every(Number.isFinite)&&points.length>=16*n)
assert.equal(n,38503)
assert.equal(mesh.material.depthTest,true)
assert.equal(mesh.material.depthWrite,false)
for(let k=0;k<16*n;k+=16){
  const x=points[k],y=points[k+1],z=points[k+2]
  assert(x< -54&&x> -73&&z> -12&&z<0&&y>0&&y<12)
  assert(points[k+12]>0&&points[k+13]>0&&points[k+14]>0)
  assert(Math.abs(Math.hypot(points[k+4],points[k+5],points[k+6])-1)<.00001)
}
for(const z of [-4.3,-14.3,5.7]){
  camera.position.set(-74,5.7,z)
  camera.lookAt(-64.6,5.7,-4.3)
  camera.updateMatrixWorld()
  field.update(camera)
  assert(mesh.visible)
  const ids=order.array
  assert.equal(new Set(ids).size,n)
  const length=Math.hypot(9.4,z+4.3)
  const depth=i=>((points[16*i]+74)*9.4-(points[16*i+2]-z)*(z+4.3))/length
  for(let i=1;i<n;i++){
    const d=depth(ids[i])-depth(ids[i-1])
    assert(d<=1/320+.0001,'behind camera or out-of-order lobe')
  }
}
camera.position.set(-55,5.7,-4.3)
camera.lookAt(-64.6,5.7,-4.3)
camera.updateMatrixWorld()
field.update(camera)
assert.equal(mesh.visible,false,'All southern lobes have zero weight from the reverse side')
for(const zone of ['basin','throat','nose','sod','elbow']){
  const bank=poolGaussians({},zone)
  const {geometry,material}=bank.mesh,centres=material.uniforms.lobes.value.image.data
  const target=geometry.boundingSphere.center
  for(const [x,y,z] of [[-16.558,26.5048,-38.895],[target.x-12,target.y,target.z],[-16.57,26.5048,-39.67]]){
    camera.position.set(x,y,z)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    bank.update(camera)
    const front=x===target.x-12
    assert.equal(bank.mesh.visible,front||zone==='nose'||zone==='elbow',zone)
    if(!bank.mesh.visible){
      for(let j=0;j<16*geometry.instanceCount;j+=16){
        const dx=x-centres[j],dy=y-centres[j+1],dz=z-centres[j+2]
        assert(dx>=0||zone==='throat'&&dz/Math.hypot(dx,dy,dz)<-.91,'Hidden primitive can contribute in '+zone)
      }
    }
  }
  bank.dispose()
}
camera.position.set(0,200,0)
field.update(camera)
assert.equal(mesh.visible,false)
field.dispose()
