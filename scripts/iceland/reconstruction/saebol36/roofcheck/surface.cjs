// Read the triangles actually emitted by the village, including roof overhangs.
// No browser, drawing context or generated web bundle on disk.
const path=require('node:path')
const {buildSync}=require('esbuild')
const resolveDir=path.resolve(__dirname,'../../../../../web/iceland')
const contents=`export {createGround} from './ground.js'
  export {saebolVillage} from './saebol.js'
  export {saebolLots,townUV} from './saebol-plan.js'
  export {batch} from '../outside-art.js'`
const source=buildSync({stdin:{contents,resolveDir},platform:'node',target:'node20',
  format:'cjs',write:false,bundle:true}).outputFiles[0].text
const mod={exports:{}}
new Function('module','exports','require',source)(mod,mod.exports,require)
const {createGround,saebolVillage,saebolLots,townUV,batch}=mod.exports
const b=batch(),noop=()=>{}
const levels=saebolVillage(b,createGround(),{project:noop,light:noop,ambient:noop},[],noop,saebolLots)
const {attributes:{position,pattern},index}=b.geometry()
const surfaces=Object.fromEntries(saebolLots.map(({site})=>[site,[]]))

for(let i=0;i<index.count;i+=3){
  const style=pattern.getZ(index.getX(i))
  if(style!==-801&&style!==0)continue
  const vertices=[0,1,2].map(k=>{
    const j=index.getX(i+k)
    return [...townUV(-position.getX(j),position.getZ(j)),position.getY(j)]
  })
  // Plain triangular glass panes over #34 are untagged. Ignore the tiny
  // post caps and near-vertical planes with less than 0.05 m² plan area.
  const [[x,y],[a,c],[d,e]]=vertices
  if(Math.abs((a-x)*(e-y)-(c-y)*(d-x))<.1)continue
  if(style===0){
    if(vertices.every(([u,v,h])=>u>=14&&u<18.63&&v>=70.62&&v<74.68&&h>levels.get('34')+2.44))
      surfaces['34'].push(vertices)
    continue
  }
  const owners=saebolLots.filter(({parts})=>parts.some(([l,r,s,n])=>
    vertices.every(([u,v])=>u>l-.56&&u<r+.56&&v>s-.56&&v<n+.56)))
  if(owners.length!==1)throw new Error('Check ownership of roof '+JSON.stringify(vertices))
  surfaces[owners[0].site].push(vertices)
}
process.stdout.write(JSON.stringify(surfaces))
