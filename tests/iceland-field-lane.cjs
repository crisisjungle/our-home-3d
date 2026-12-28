// Check the Háls track in the real yard atlas and terrain, without
// requiring any originals from the aerial archive.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {fieldLaneId,fieldLane,fieldMask,fieldTile,inFieldSlot,surveyedRoads} from './field-lane.js'
  export {default as survey} from './map.json'
  export {batch} from '../outside-art.js'
  export {createGround} from './ground.js'
  export {roads,settlement} from './settlement.js'
  export {Scene} from 'three'
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {fieldLaneId,fieldLane,fieldMask,fieldTile,inFieldSlot,surveyedRoads,
  survey,batch,createGround,roads,settlement,Scene}=mod.exports
const i=survey.roads.findIndex(([id])=>id===540587370)
const old=survey.roads[i][2]
assert.equal(fieldLaneId,540587370)
assert.equal(surveyedRoads[i][2],fieldLane)
assert.equal(surveyedRoads.length,survey.roads.length)
survey.roads.forEach((row,j)=>{if(j!==i)assert.equal(surveyedRoads[j],row)})
for(const k of [0,-1])assert.deepEqual(fieldLane.at(k).slice(0,2),old.at(k))

const ground=createGround(),uniforms={}
settlement(new Scene(),uniforms,ground)
const {data,width,height}=uniforms.yardPaths.value.image
assert.deepEqual([width,height],[768,2048])
const lane=new Uint8Array(data.length)
fieldMask(lane,width,4)
let count=0
for(let j=0;j<height;j++)for(let k=0;k<width;k++){
  const e=(k+.5)/4-196,n=(j+.5)/4+367,p=2*(j*width+k)
  if(j<1536&&inFieldSlot(e,n)){
    assert.equal(data[p],lane[p])
    assert.equal(data[p+1],lane[p+1])
  }
  if(!lane[p]&&!lane[p+1])continue
  // Leave a gutter to the farm plots and the parking rows.
  assert(inFieldSlot(e-4,n-4)&&e< -8&&n<747)
  count++
}
assert(count>9000)
function sample(e,n){
  const [x,y]=fieldTile(e,n)
  const p=2*(Math.floor(4*(x+196))+width*Math.floor(4*(y-367)))
  return [data[p],data[p+1]]
}
for(let j=1;j<fieldLane.length;j++){
  const [e,n]=fieldLane[j-1],[E,N]=fieldLane[j]
  const dx=E-e,dy=N-n,len=Math.hypot(dx,dy)
  for(let t=.1;t<1;t+=.2){
    const [gravel]=sample(e+t*dx,n+t*dy)
    assert(gravel>187,'Gap in lane')
  }
  if(len<7)continue
  const at=r=>sample(e+.5*dx+r*dy/len,n+.5*dy-r*dx/len)
  assert(at(0)[1]<42,'Compacted centre strip')
  for(const side of [-1,1]){
    assert(at(.765*side)[1]>85,'Missing wheel track')
    assert.equal(at(3.4*side)[0],0)
  }
}

// Removing the old strip must not disable the entrance exclusion.
const b=batch(),trail=roads(b,ground,{drive(){}})
assert(trail(...fieldLane[0].slice(0,2)))
const {position,pattern}=b.geometry().attributes
for(let j=0;j<position.count;j++){
  if(Math.abs(pattern.getZ(j)-1)>.001)continue
  const e=-position.getX(j),n=position.getZ(j)
  if(n<789||n>838)continue
  assert(Math.abs(e+228+.82*(n-805))>16,'Elevated gravel over the field')
}
console.log('Háls lane controls, occupied texels',{controls:fieldLane.length,count})
