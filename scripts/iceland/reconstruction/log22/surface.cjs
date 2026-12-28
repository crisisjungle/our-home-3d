// Rebuild the reference surface without changing the running model.
const fs=require('node:fs')
const [root,prior,out]=process.argv.slice(2)
const load=require('node:module').createRequire(root+'/package.json')
const {build}=load('esbuild')

async function readSurface(){
  const src=await build({
    stdin:{resolveDir:root+'/web/iceland',contents:"export {createGround} from './ground.js'"},
    plugins:[{name:'prior',setup(builder){
      builder.onLoad({filter:/north-walk\.json$/},()=>({contents:fs.readFileSync(prior,'utf8'),loader:'json'}))
    }}],
    platform:'node',format:'cjs',target:'node20',write:false,bundle:true
  })
  const mod={exports:{}}
  new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,load)
  const ground=mod.exports.createGround()
  const samples=[]
  for(let iz=0;iz<=560;iz++)for(let ix=0;ix<=300;ix++){
    const e=-7+.08*ix,n=62-.08*iz
    samples.push(e,n,ground.elevation(e,n))
  }
  fs.writeFileSync(out,Buffer.from(new Float32Array(samples).buffer))
}
readSurface().catch(error=>{console.error(error);process.exitCode=1})
