// From the raw survey directory. Read the lattice before carving the
// north bank, even if the previous generation has already been installed.
const {buildSync}=require('esbuild')
const {resolve,join}=require('node:path')
const {mkdirSync,readFileSync,writeFileSync}=require('node:fs')
const dir=resolve(__dirname,'../../../web/iceland')
const work=process.env.PEAT_WORK||'work/peat'
const source=readFileSync(join(dir,'ground.js'),'utf8')
  .replace("import peat from './peat.json'",'')
  .replace('const uncut=gradeBank(falls,peat.seat)','const uncut=()=>undefined')
if(source.includes('peat.seat'))throw Error('Check the extraction point in ground.js')
const code=buildSync({stdin:{contents:source,resolveDir:dir},bundle:true,
  format:'cjs',platform:'node',target:'node20',write:false})
const mod={exports:{}}
new Function('module','exports','require',code.outputFiles[0].text)(mod,mod.exports,require)
const base=mod.exports.createGround()
const grid=new Float32Array(501*551)
for(let j=0;j<501;j++)for(let i=0;i<551;i++)
  grid[551*j+i]=base.elevation(3+.05*i,25-.05*j)
mkdirSync(work,{recursive:true})
writeFileSync(join(work,'ground.bin'),Buffer.from(grid.buffer))
