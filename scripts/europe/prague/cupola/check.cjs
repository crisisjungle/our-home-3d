// Test the exact rendered buffers, including the two survey owners, the
// west-door modification and the return that intersects the lower belfry.
// Run on a CPU with node scripts/europe/prague/cupola/check.cjs.
const T=require('three')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const data=path.join(root,'web/europe/prague')
const {outputFiles:[compiled]}=buildSync({stdin:{resolveDir:data,contents:`
  export {decode,survey} from './survey.js'
  export {crownParts,cupola} from './cupola/index.js'
  export {east} from './cupola/choir.js'
  export {courses} from './cupola/nave.js'
  export {westBase} from '../westgate/grade.js'
  export {maskSvSouth} from './svSouth/index.js'
`},platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {decode,survey,westBase,cupola,crownParts,courses,east,maskSvSouth}=mod.exports
const {meshes,header}=decode(fs.readFileSync(path.join(data,'data/city.bin')))
westBase(meshes,header)
const cap=cupola(meshes,header)
const {daylight,cupola:stats}=cap.group.userData
const attic=maskSvSouth(meshes,header)
const q=survey({...meshes,nicholasCrown:cap.survey,nicholasAttic:attic.survey},header,[],{pavingMask:false})
const source=crownParts()
const marks=[...require('./views.json'),...require('./ridge.json')]
assert.deepEqual(daylight.missing,[],'Run daylight.cjs with current geometry')
assert.equal(daylight.applied,source.reduce((n,{g})=>n+g.attributes.position.count,0))
assert.equal(new Set(marks.map(a=>a.key)).size,marks.length)
assert.deepEqual(stats.ids.map(i=>header.features[i][0]),['76469','77005'])
const atlas=require('../../../../web/europe/prague/cupola/panels.json')
for(const [k,[x,y,w,h]] of Object.entries(atlas.map)){
  assert(x>=7&&y>=7&&x+w+7<=atlas.width&&y+h+7<=atlas.height,k)
}
let min=Infinity
const v=new T.Vector3(),u=v.clone(),w=v.clone()
const {indices,position,owners}=cap.survey
for(let i=0;i<indices.length;i+=3){
  v.fromArray(position,3*indices[i])
  u.fromArray(position,3*indices[i+1]).sub(v)
  w.fromArray(position,3*indices[i+2]).sub(v)
  min=Math.min(min,u.cross(w).length())
  assert(stats.ids.includes(owners[i/3]))
}
assert(min>1.e-10,'Vanishing face at the municipal boundary')
const peaks={'76469':0,'77005':0}
for(const {g,id,key} of source){
  const {position:p,uv,normal,color}=g.attributes
  assert.equal(p.count,normal.count)
  assert.equal(p.count,color.count)
  assert.equal(p.count,uv.count)
  for(const a of [uv,p,normal,color])assert(a.array.every(Number.isFinite),key)
  if(key!=='tiles')assert(uv.array.every(x=>x>=0&&x<=1),'UV outside '+id+' '+key)
  for(let i=0;i<p.count;i++)peaks[id]=Math.max(peaks[id],p.getY(i))
}
const near=(a,b,d)=>assert(Math.abs(a-b)<=d,a+' vs '+b+' ±'+d)
near(peaks['76469'],86.049,.001)
near(peaks['77005'],85.949,.001)
const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const objects=source.map(({g,id,key})=>{
  const a=new T.Mesh(g,mat)
  a.name=id+'/'+key
  return a
})
let probes=0
function shoot(u,y,sign=1){
  probes++
  ray.set(v.fromArray(east(u,y,4)),w.set(-1,0,-.011).normalize())
  const hit=ray.intersectObjects(objects,false)[0]
  assert(hit,'Open gap at '+[u,y])
  assert(!sign||hit.object.name.startsWith('76469/'))
  return hit
}
for(const sign of [-1,1]){
  for(const p of [.54,.9,1.26,1.62,1.98]){
    const h=shoot(p*sign,42.643)
    assert.equal(h.object.name,'76469/tiles')
    assert(h.distance>7.7)
  }
  for(const p of [.72,1.08,1.44,1.8]){
    const h=shoot(p*sign,42.643)
    assert.equal(h.object.name,'76469/stone')
    near(h.distance,3.778,.014)
  }
}
for(const s of [-6.45,9.003,15.311]){
  for(const y of [23.19,30.467]){
    const h=shoot(s+.211,y)
    assert.equal(h.object.name,'76469/photo')
    near(h.distance,5.725,.003)
  }
  near(shoot(s+.22,32.89).distance,5.495,.003)
}
for(const x of [-.69,.03,.53])near(shoot(x,37.948).distance,4.057,.002)
for(const [x,y] of [[-6.225,36.121],[10.06,37.54],[13.452,37.55],[16.936,37.54]]){
  near(shoot(x,y).distance,5.725,.002)
}
for(const [x,y] of [[0,44.633],[-3.642,44.615],[3.686,44.59]]){
  assert(shoot(x,y).distance<4.39)
}

const tops=[[-576.681,-162.338,85.017,'76469'],[-563,-148.785,85.3455,'77005'],
  [-568.752,-177.673,60.326,'76469'],[-559.205,-162.183,46.0673,'76469'],
  [-563.5,-169.0742,44.634,'76469'],[-563.5,-155.6029,44.597,'76469']]
let cells=0,land=0
for(const original of [false,true]){
  q.setOriginal(original)
  for(const [x,z,y,id] of tops){
    const lot=q.lookup(x,z)
    assert.equal(lot.id,id)
    near(lot.y,y,.014)
    near(q.height(x,z),lot.y,.005)
    cells++
  }
  for(const a of marks){
    const [x,h,z]=a.eye
    assert(h>q.height(x,z)+1.29,a.key+' below roof')
    if(a.mode==='walk')near(h-q.walk(x,z),1.63,.027)
    assert.equal(a.frame[0],960)
    assert(a.frame[1]>0&&a.photo.source.startsWith('https://')&&a.photo.sha256.length===64)
    land++
  }
  // The short gable near each corner has a ridge, two slopes and a
  // closed lower edge. Crossing the join in flight must not drop down
  // to ground or to the lower municipal eave.
  for(const z of [-169.191,-155.667]){
    for(let i=0;i<=20;i++){
      const x=-564.625+.07*i
      const lo=q.height(x,z-.625),hi=q.height(x,z+.625)
      const top=q.height(x,z+(z< -160?.1168:.0641))
      assert(top>44.325&&top<44.813&&lo>43.61&&hi>43.61&&top-lo>.337&&top-hi>.337,
        [x,z,lo,hi,top].join(' '))
      cells+=3
    }
  }
  for(let i=0;i<118;i++){
    const z=-169.531+.127*i
    const reach=Math.abs(z+162.183)<4.1?60:46
    for(let j=0;j<reach;j++){
      const x=-565.716+.11*j
      const h=q.height(x,z)
      assert(h>41.729&&h<50.417,'Roof gap near '+[x,z,h])
      cells++
    }
  }
}
if(process.argv.includes('--sections')){
  const points=[]
  for(const [k,z0] of [-169.191,-155.667].entries()){
    for(let j=0;j<13;j++)for(let i=0;i<15;i++){
      const x=-564.75+.1*j,z=z0+.085*(i-7)
      points.push([k,x,z,q.height(x,z)])
    }
  }
  console.log(JSON.stringify(points))
}else console.log(JSON.stringify({...stats,staticParts:source.length,daylight:daylight.applied,
  roofPatches:courses.length,texturePatches:Object.keys(atlas.map).length,
  probes,land,cells,peaks}))
