// Output a finite, local triangle set only. Used for ambient occlusion
// in the Týn School arcade and pedestrian-height clearance checks.
const {buildSync}=require('esbuild')
const path=require('node:path')
const fs=require('node:fs')
const root=path.resolve(__dirname,'../../..')
const js=buildSync({stdin:{resolveDir:root,contents:`
import {Workshop} from './web/europe/tyn/masonry.js'
import {terrace} from './web/europe/tyn/terrace.js'
import {tables,chairs} from './web/europe/tyn/cafe.js'
import {decode,survey} from './web/europe/prague/survey.js'
import fs from 'node:fs'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}
export function build(root,dest){
  const {meshes,header}=decode(fs.readFileSync(root+'/web/europe/prague/data/city.bin'))
  const b=new Workshop(),prague=survey(meshes,header,[])
  const a=Math.atan(.313),c=Math.cos(a),s=Math.sin(a)
  const floor=(x,z)=>prague.ground(777.05+c*x+s*z,-127.3-s*x+c*z)
  terrace(b,prague.ground)
  const pts=[]
  for(const {vertices,indices}of b.batches.values()){
    for(let i=0;i<indices.length;i+=3){
      const a=[]
      for(let j=i;j<i+3;j++){
        const k=indices[j]*3
        const [x,y,z]=vertices.slice(k,k+3)
        a.push(x,z,y-floor(x,z))
      }
      if(Math.max(a[2],a[5],a[8])<.041)continue
      if(a[0]< -40.||a[0]> -30.)continue
      pts.push(...a)
    }
  }
  const rows=tables.flatMap(t=>chairs(t,prague.ground))
  const occupied=rows.filter(p=>p.scan!=null)
  if(occupied.length!==new Set(occupied.map(k=>k.scan)).size)throw Error("Duplicated guest")
  let gap=2
  for(const a of rows){
    for(const b of rows)if(a!==b)gap=Math.min(gap,Math.hypot(a.x-b.x,a.z-b.z))
  }
  console.log('occupied seats',occupied.length,'closest chairs',gap,'triangles',pts.length/9)
  if(gap<.535)throw Error('Touching chairs')
  fs.writeFileSync(dest,Buffer.from(new Float32Array(pts).buffer))
}
`},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.webp':'empty','.bin':'empty'}}).outputFiles[0].text
const kit={exports:{}}
new Function('module','require',js)(kit,require)
kit.exports.build(root,process.argv[2])
