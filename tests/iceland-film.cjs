// The portable subset keeps the four cross-checked southern surfaces and
// rejects the ambiguous high snowfield. Exercise decoded runtime objects,
// including the exact ground interpolator, bounding spheres and GPU state.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const T=require('three')
const survey=require('../web/iceland/survey-field.json')
const mod={exports:{}}
const {outputFiles}=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),
  contents:"export {createGround} from './ground.js';export {surveyGaussians} from './gaussian.js'"},
  platform:'node',format:'cjs',write:false,bundle:true})
new Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,require)
const {createGround,surveyGaussians}=mod.exports
const ground=createGround(),patches=surveyGaussians(ground,{})
const camera=new T.PerspectiveCamera(42,16/9,.083,9800)
const point=new T.Vector3(),axis=new T.Vector3()
assert.deepEqual(survey.patches.map(p=>p.name),['foot','fore','ravine','braes'])
assert.equal(patches.length,4)
let total=0,lo=1,hi=-1
for(const [j,layer] of patches.entries()){
  const {mesh,update}=layer
  const {material,geometry}=mesh
  const spec=survey.patches[j],sphere=geometry.boundingSphere
  assert.equal(geometry.instanceCount,spec.count)
  assert(material.defines.SURVEY_PATCH&&!material.defines.POOL_FACE)
  assert.equal(material.blending,T.CustomBlending)
  assert.equal(material.blendSrc,T.DstColorFactor)
  assert.equal(material.blendDst,T.OneMinusSrcAlphaFactor)
  assert(material.depthTest&&!material.depthWrite&&!mesh.userData.riverReceiver)
  const array=material.uniforms.lobes.value.image.data
  assert.equal(array.length,4096*Math.ceil(spec.count/256))
  let dark=0,light=0
  for(let i=0,k=0;i<spec.count;i++,k+=16){
    point.fromArray(array,k)
    const east=-point.x,north=point.z
    assert(sphere.containsPoint(point))
    assert(east>spec.e&&east<spec.e+spec.width&&north>spec.n&&north<spec.n+spec.height)
    const delta=point.y-ground.elevation(east,north)
    assert(delta>.025&&delta<.269)
    lo=Math.min(lo,delta);hi=Math.max(hi,delta)
    assert(array[k+3]>0&&array[k+3]<=1)
    axis.fromArray(array,k+4)
    assert(Math.abs(axis.length()-1)<1.e-6&&axis.y>.46)
    if(array[k+8]>.5)light++
    if(array[k+8]<.5)dark++
    assert(array[k+12]>.3&&array[k+12]<1.12&&array[k+13]>.3&&array[k+13]<1.12)
    assert(array[k+14]>.04&&array[k+14]<.375)
  }
  assert(Math.min(dark,light)>spec.count*.22)
  total+=spec.count
  function check(dir,range,visible){
    camera.position.copy(sphere.center).add(new T.Vector3(0,0,range))
    camera.lookAt(camera.position.clone().add(new T.Vector3(0,0,dir)))
    camera.updateMatrixWorld()
    update(camera)
    assert.equal(mesh.visible,visible)
  }
  check(-1,700,true)
  check(1,700,false)
  check(-1,1800,false)
  assert.equal(geometry.attributes.primitive.version,0)
  layer.dispose()
}
assert.equal(total,survey.count)
assert(total>410000&&total<=510000)
console.log('South film patches',patches.length,'points',total,'surface offsets',lo,hi)

