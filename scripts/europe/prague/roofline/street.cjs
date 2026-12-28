// Coordinates below use the IPR city datum. In the local street frame
// u increases toward the bridge, v toward the south pavement.
// This is a calibration surface, never used for rendering the street.
const path=require('node:path'),fs=require('node:fs')
const {buildSync}=require('esbuild')
const root=path.resolve(__dirname,'../../../..')
const {outputFiles:[compiled]}=buildSync({
  stdin:{resolveDir:root,contents:`
    export {decode,survey} from './web/europe/prague/survey.js'
    export {rows} from './web/europe/prague/mostecka/posts.js'
    export {malaObstacle} from './web/europe/prague/mala/index.js'
  `},
  target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
  external:['three'],loader:{'.webp':'empty','.bin':'binary','.gz':'binary','.jpg':'empty'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {decode,survey,rows,malaObstacle}=mod.exports
const {header,meshes}=decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
const q=survey(meshes,header,[],{pavingMask:false})
const streetSlope=.304,rate=Math.hypot(1,streetSlope)
function inside(x,z,h){
  if(q.lookup(x,z).y>h+1.09||malaObstacle(x,z))return false
  return !rows.some(([,a,c,n])=>n===2&&(a-x)**2+(c-z)**2<.179**2)
}
function extract(file){
  const h=new Float32Array(1251*201*2)
  for(let j=0;j<1251;j++){
    const u=-520+j*.1
    for(let i=0;i<201;i++){
      const v=15+i*.1
      const x=(u-streetSlope*v)/rate,z=(u*streetSlope+v)/rate
      const y=q.walk(x,z)
      const k=2*(j*201+i)
      h[k]=y;h[k+1]=Number(inside(x,z,y))
    }
  }
  fs.writeFileSync(file,Buffer.from(h.buffer))
  console.log('Sampled',h.length/2,'IPR street heights and obstructions')
}
if(require.main===module){
  if(!process.argv[2])throw Error('Supply an external path for the survey strip')
  extract(path.resolve(process.argv[2]))
}
module.exports={q,rows,inside}
