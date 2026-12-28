// Snapshot the decoded WebGL attributes (including terrain.elevation).
// Output is a scratch binary, in the exact 4 RGBA texels per instance
// layout consumed by web/iceland/gaussian.js.
const {resolve}=require('node:path')
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs')
const {buildSync}=require('esbuild')
const sample=process.argv[2]==='--height'
const mod={exports:{}}
const {outputFiles}=buildSync({stdin:{resolveDir:resolve(__dirname,'../../../../web/iceland'),
  contents:"export {createGround} from './ground.js'"+(sample?'':";export {surveyGaussians} from './gaussian.js'")},
  platform:'node',format:'cjs',write:false,bundle:true})
new Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,require)
const {createGround,surveyGaussians}=mod.exports
if(sample){
  const ground=createGround(),points=readFileSync(0)
  if(points.length%8)throw Error('Truncated east/north points')
  const out=Buffer.alloc(points.length/2)
  for(let i=0;i<points.length;i+=8)out.writeFloatLE(ground.elevation(points.readFloatLE(i),points.readFloatLE(i+4)),i/2)
  process.stdout.write(out)
  return
}
const dir=resolve(process.argv[2])
mkdirSync(dir,{recursive:true})
for(const layer of surveyGaussians(createGround(),{})){
  const {mesh}=layer
  const name=mesh.name.split(' ').pop()
  const n=mesh.geometry.instanceCount
  const pixels=mesh.material.uniforms.lobes.value.image.data
  writeFileSync(resolve(dir,name+'.f32'),Buffer.from(pixels.buffer,0,n*64))
  console.log(name,n)
  layer.dispose()
}
