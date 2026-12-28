/* Runtime checks on the single Hálsaból parent tile, its filtered field
 * and the exclusions for the drive, buildings and the quayside footpath.
 * Run node tests/iceland-farm.cjs from the project root. */
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {inflateSync}=require('node:zlib')
const {buildSync}=require('esbuild')
const root=resolve('web/iceland')
const pack=buildSync({stdin:{resolveDir:root,contents:[
  "export {ShaderMaterial,Scene,DataTexture,RGFormat,LinearMipmapLinearFilter} from 'three'",
  "export {createGround} from './ground.js'",
  "export {settlement} from './settlement.js'",
  "export {surfaceVertex,landFragment} from './light.js'",
  "export {halsabolMaterial} from './halsabol.js'"
].join('\n')},bundle:true,format:'cjs',target:'node20',platform:'node',
loader:{'.webp':'dataurl'},write:false})
const mod={exports:{}}
new Function('module','exports','require',pack.outputFiles[0].text)(mod,mod.exports,require)
const {ShaderMaterial,Scene,DataTexture,RGFormat,LinearMipmapLinearFilter,
  createGround,settlement,surfaceVertex,landFragment,halsabolMaterial}=mod.exports
const original=new DataTexture(new Uint8Array(4),1,1)
const uniforms={bankPhoto:{value:original},autumn:{value:0}}
const mat=new ShaderMaterial({vertexShader:surfaceVertex,fragmentShader:landFragment,uniforms})
assert.equal(halsabolMaterial(null),null)
const ground=createGround(),tiles=ground.build(mat)
const found=[]
tiles.traverse(m=>{if(m.material?.defines?.HALSABOL_SURVEY)found.push(m)})
assert.equal(found.length,1)
const mesh=found[0],owner=mesh.material
mesh.geometry.computeBoundingBox()
const {min,max}=mesh.geometry.boundingBox
assert.deepEqual([-max.x,min.z,-min.x,max.z],[-176,240,336,752])
assert.equal(owner.fragmentShader,landFragment)
assert.match(landFragment,/#ifdef HALSABOL_SURVEY/)
assert.equal(uniforms.bankPhoto.value,original)
assert.equal(owner.uniforms.autumn,uniforms.autumn)
settlement(new Scene(),uniforms,ground)
for(const k of ['houseShade','yardPaths','guestLamps']){
  assert(uniforms[k])
  assert.equal(owner.uniforms[k],uniforms[k],'Missing late settlement uniform '+k)
}
const tex=owner.uniforms.bankPhoto.value
assert.notEqual(tex,original)
assert.equal(tex.format,RGFormat)
assert.equal(tex.minFilter,LinearMipmapLinearFilter)
assert(tex.generateMipmaps&&!tex.flipY)
const {width,height,data}=tex.image
assert.deepEqual([width,height,data.length],[640,640,819200])
const stored=inflateSync(Buffer.from(require(resolve(root,'halsabol.json')).bytes,'base64'))
assert.equal(stored.length,width*height)
const drive=uniforms.yardPaths.value.image
// The lower trace and its northwest shoulder share the green channel.
// Keep the old centre clear and leave red (the drive) untouched.
function turf(e,n){
  const k=2*(Math.floor(4*(n-367))*drive.width+Math.floor(4*(e+196)))
  assert.equal(drive.data[k],0)
  return drive.data[k+1]
}
assert(turf(-71.57,569.19)>200)
assert(turf(-72.72,570.83)>55)
assert.equal(turf(-70.17,566.79),0)
assert.equal(turf(-74.59,573.4),0)
const sheds=[[-89.7,648.7,9,11],[-66.1,630.5,10,11],[-71,645.6,10,10],[-93.2,573.1,6,7],
  [-156,709,18,27],[-159.8,677.5,10,9]]
let changed=0,active=0,full=0
for(let i=0;i<stored.length;i++){
  const a=stored[i]&31,b=stored[i]>>5
  assert.equal(data[2*i],a*8)
  assert.equal(data[2*i+1],b*36)
  if(!b){
    assert.equal(a,16,'Contrast leaked outside measured coverage')
    continue
  }
  const e=-156+.4*(i%width+.5),n=748-.4*(Math.floor(i/width)+.5)
  assert(e> -150&&e<96&&n>500&&n<740&&ground.elevation(e,n)<90)
  assert(e< -63||e>67||n>551,'Footpath insert overlap')
  assert(!sheds.some(([x,y,r,t])=>Math.abs(x-e)<r&&Math.abs(y-n)<t))
  if(e< -4&&e>=-170&&(n>=557||e>=-109)){
    const u=Math.floor((e+196)*4),v=Math.floor((n-367)*4)
    assert(drive.data[2*(u+v*drive.width)]<=6,'Survey touches a gravel drive')
  }
  active++
  if(a!==16)changed++
  if(b===7)full++
}
assert.deepEqual([active,changed,full],[196481,181048,132092])
let released=false
tex.addEventListener('dispose',()=>{released=true})
owner.dispose()
assert(released)
console.log({surveys:found.length,active,changed,full,area:active*.16,bytes:data.byteLength})

