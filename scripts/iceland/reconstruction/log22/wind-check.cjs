// On the finished terrain, audit the growing fronts without changing
// the runtime. A second, unrendered pass records trunk attachment only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]||__dirname+'/../../../..')
const out=process.argv[3],src=root+'/web/iceland'
const {buildSync}=require('node:module').createRequire(root+'/package.json')('esbuild')
const text=fs.readFileSync(src+'/settlement.js','utf8')
const entry=text.replace('return {height,update:camera=>','return {height,field,shades,update:camera=>')
assert.notEqual(text,entry)
function bundle(contents){
  const mod={exports:{}}
  const built=buildSync({stdin:{contents,resolveDir:src},platform:'node',target:'node20',bundle:true,format:'cjs',write:false})
  new Function('module','exports','require',built.outputFiles[0].text)(mod,mod.exports,require)
  return mod.exports
}
const {createGround,settlement,Scene}=bundle(entry+`
  export {createGround} from './ground.js'
  export {Scene} from 'three'`)
const {shelterbelt,batch}=bundle(fs.readFileSync(src+'/gardens.js','utf8')+`
  export {shelterbelt}
  export {batch} from '../outside-art.js'`)
const scene=new Scene(),uniforms={},ground=createGround(),town=settlement(scene,uniforms,ground)
const field=scene.getObjectByName('Hálsaból · 防风林和牧场').geometry
const {position:p,pattern:t}=field.attributes
const h=(e,n)=>Math.max(ground.elevation(e,n),town.height(e,n))
const roots=[],trunks=batch()
let burial=Infinity
trunks.tube=(x,y,z,r,top,len,color,sides,offset=0)=>{
  roots.push([-x,z,y,r])
  for(let j=0;j<sides;j++){
    const a=offset+j*2*Math.PI/sides
    burial=Math.min(burial,ground.elevation(-x-r*Math.sin(a),z+r*Math.cos(a))-y)
  }
}
shelterbelt(trunks,ground,()=>{},{tree(){},ambient(){}})
let vertices=0,exposed=0,clearance=Infinity
for(let j=0;j<p.count;j++){
  if(Math.abs(t.getZ(j)-5.31)>.001)continue
  const e=-p.getX(j),n=p.getZ(j),y=p.getY(j)
  // Both extremes exceed (1 + .38) * .033 metres of horizontal wind.
  const d=Math.min(h(e,n),h(e+.046,n),h(e-.046,n))-y
  clearance=Math.min(clearance,d)
  if(d<0)exposed++
  vertices++
}
const floor=new Float32Array(841*721*4)
for(let i=0,k=0;i<841;i++)for(let j=0;j<721;j++){
  const e=-184+j*.25,n=560+i*.25,y=ground.elevation(e,n)
  floor[k++]=y
  floor[k++]=Math.max(y,town.field.elevation(e,n))
  floor[k++]=h(e,n)
  floor[k++]=town.shades.shoulder(e,n)
}
const ruts=uniforms.yardPaths.value.image.data
const summary={points:floor.length/4,triangles:field.index.count/3,trunks:roots.length,
  vertices,exposed,clearance,burial,maskBytes:ruts.byteLength}
console.log(JSON.stringify(summary,null,2))
assert.ok(vertices>110000&&roots.length>400)
assert.ok(clearance>.015&&burial>.03)
assert.equal(exposed,0)
assert.ok(floor.every(Number.isFinite))
if(out){
  fs.mkdirSync(out,{recursive:true})
  for(const [name,bytes] of [['map',floor],['ruts',ruts]]){
    fs.writeFileSync(path.join(out,name+'.bin'),Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength))
  }
  fs.writeFileSync(path.join(out,'roots.json'),JSON.stringify(roots))
  fs.writeFileSync(path.join(out,'wind.json'),JSON.stringify(summary,null,2))
}
