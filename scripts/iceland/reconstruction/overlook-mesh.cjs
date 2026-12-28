/* Export the exact browser triangles for the two sun positions and AO.
 * Run from the reconstruction cache. No camera or photographic colours. */
const fs=require('node:fs')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const bundle=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {overlook,overlookMask} from './overlook.js'
    export {random} from '../outside-art.js'
    export {returnGrid} from './alcove.js'
    export {scatterGeometry} from './terrace.js'
    export {makeFalls} from './falls.js'
    export {Scene} from 'three'
  `,resolveDir:resolve(__dirname,'../../../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,overlook,returnGrid,Scene}=mod.exports
const ground=createGround(),scene=new Scene()
const river=new Scene()
mod.exports.makeFalls(river,{},ground)
const brink=river.children.find(obj=>obj.geometry?.attributes.weather&&obj.name.includes('河床')).geometry
const cells=[]
const mesh=overlook(scene,{},ground,(...args)=>cells.push(args),{ambient(){}})
const data=[]
const {position:p,pattern:m}=mesh.geometry.attributes
const indices=mesh.geometry.index.array
for(let j=0;j<indices.length;j+=3){
  for(let i=j;i<j+3;i++)data.push(p.getX(indices[i]),p.getY(indices[i]),p.getZ(indices[i]))
  data.push(m.getZ(indices[j]))
}
const count=data.length/10
function g(e,n){return [-e,ground.elevation(e,n),n]}
for(let e=-23;e<52;e+=.5)for(let n=-50;n<17;n+=.5){
  const a=g(e,n),b=g(e+.5,n),c=g(e,n-.5),d=g(e+.5,n-.5)
  data.push(...a,...b,...c,-1,...b,...d,...c,-1)
}
fs.mkdirSync('work/town',{recursive:true})
// Ground, crest and overhang can have identical plan coordinates.
const wall=returnGrid(ground)
const {position:q,normal:r}=wall.attributes
const faces=wall.index.array
for(let i=0;i<faces.length;i+=3){
  for(let j=i;j<i+3;j++)data.push(q.getX(faces[j]),q.getY(faces[j]),q.getZ(faces[j]))
  data.push(-2)
}
const vertex=new Float32Array(q.count*6)
for(let i=0;i<q.count;i++){
  vertex.set(q.array.subarray(3*i,3*i+3),6*i)
  vertex.set(r.array.subarray(3*i,3*i+3),6*i+3)
}
fs.writeFileSync('work/town/alcove.bin',Buffer.from(vertex.buffer))
const ridge=brink.attributes.position, ids=brink.index.array
for(const label of ['elbow','nose','shoulder','outer']){
  const {start,span,i0,i1,j0,j1}=brink.userData[label]
  const grid=new Float32Array((i1-i0+1)*(j1-j0+1)*3)
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    const p=start+i*span+j,l=3*((j-j0)*(i1-i0+1)+i-i0)
    grid[l]=-ridge.getX(p);grid[l+1]=ridge.getZ(p);grid[l+2]=ridge.getY(p)
  }
  fs.writeFileSync(`work/town/${label}.bin`,Buffer.from(grid.buffer))
  fs.writeFileSync(`work/town/${label}.json`,JSON.stringify({width:i1-i0+1,height:j1-j0+1}))
  if(label!=='elbow'){
    const t=[]
    const last=start+span*(brink.userData[label].cols+1)
    for(let i=0;i<ids.length;i+=3){
      if(ids[i]<start||ids[i]>=last)continue
      for(let j=i;j<i+3;j++)t.push(-ridge.getX(ids[j]),ridge.getZ(ids[j]),ridge.getY(ids[j]))
    }
    const filename=label==='nose'?'divider':label+'-faces'
    fs.writeFileSync('work/town/'+filename+'.bin',Buffer.from(new Float32Array(t).buffer))
  }
}
for(let i=0;i<ids.length;i+=3){
  const start=ids[i]
  const e=-ridge.getX(start),n=ridge.getZ(start),z=ridge.getY(start)
  if(e< -6||e>20||n< -34||n> -9||z<10.3)continue
  for(let j=i;j<i+3;j++)data.push(ridge.getX(ids[j]),ridge.getY(ids[j]),ridge.getZ(ids[j]))
  data.push(-3)
}
const populate=require('./terrace-scatter.cjs')
const seeds=populate(data,mod.exports.random,mod.exports.overlookMask)
const {geometry,probes}=mod.exports.scatterGeometry(seeds,true)
const blocks=geometry.index.array, chips=geometry.attributes.position
for(let i=0;i<blocks.length;i+=3){
  for(let j=i;j<i+3;j++)data.push(chips.getX(blocks[j]),chips.getY(blocks[j]),chips.getZ(blocks[j]))
  data.push(5)
}
fs.writeFileSync('work/town/scatter.bin',Buffer.from(probes.buffer))
fs.writeFileSync('work/town/decks.bin',Buffer.from(new Float32Array(data).buffer))
fs.writeFileSync('work/town/floor.json',JSON.stringify(cells))
console.log({count,triangles:data.length/10,obstacles:cells.length})
