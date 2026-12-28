// Project the entrance against the same terrain used by the live collision grid.
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const {mkdirSync,writeFileSync}=require('node:fs')
const bundle=buildSync({stdin:{contents:`
  export {createGround} from './ground.js'
  export {point,local,parkingMask} from './parking-plan.js'
  export {station,roadside} from './road-profile.js'
  export {default as survey} from './map.json'
`,resolveDir:resolve(__dirname,'../../../../web/iceland')},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,roadside,station,parkingMask,survey}=js.exports
const [e,n]=survey.roads.find(r=>r[0]===818169507)[2][0]
const s=station(e,n),[,,dn,de]=roadside(s-.5,0)
const ground=createGround()
const nx=661,ny=681,west=-86,south=242,step=.1
const out=resolve(process.argv[2]||'work/air29')
const y=new Float32Array(nx*ny),mask=new Uint8Array(768*512*2)
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)y[i+j*nx]=ground.elevation(west+i*step,south+j*step)
parkingMask(mask,768,0)
mkdirSync(out,{recursive:true})
const frame={e,n,s,de,dn,nx,ny,west,south,step}
console.log(frame)
writeFileSync(resolve(out,'world.json'),JSON.stringify(frame)+'\n')
writeFileSync(resolve(out,'grade.bin'),Buffer.from(y.buffer))
writeFileSync(resolve(out,'mask.bin'),mask)
