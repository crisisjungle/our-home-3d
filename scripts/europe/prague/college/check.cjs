// Run from the checkout with node scripts/europe/prague/college/check.cjs.
// Decode the real city and verify replacement coverage and reachable street corners.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const T=require('three')
const {buildSync}=require('esbuild')
const root=path.resolve(__dirname,'../../../..')
const {outputFiles:[compiled]}=buildSync({
  stdin:{resolveDir:root,contents:`
    export {maskCollege,streetGeometry} from './web/europe/prague/college/index.js'
    export {sheets,counts} from './web/europe/prague/college/grid.js'
    export {doors,sideDoors} from './web/europe/prague/college/shops.js'
    export {glazing,dormers,openWindows} from './web/europe/prague/college/eagle.js'
    export {bays,upper,southUpper} from './web/europe/prague/college/palace.js'
    export {decode,survey} from './web/europe/prague/survey.js'
    export {relief} from './web/europe/fabric/relief.js'
    export {ridgeCaps} from './web/europe/fabric/ridges.js'
  `},
  target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {maskCollege,streetGeometry,sheets,counts,doors,sideDoors,glazing,dormers,openWindows,
       bays,upper,southUpper,decode,survey,relief,ridgeCaps}=mod.exports
const {header,meshes}=decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
meshes.surveyRelief=relief(header)
meshes.clayRidge=ridgeCaps(meshes.roofs,header)
const saved={}
for(const [key,m] of Object.entries(meshes))saved[key]=[m.indices,m.owners,m.position,m.retired]
const sample=()=>{
  const q=survey(meshes,header,[],{pavingMask:false})
  const readings=[]
  let clear=0
  for(const f of Object.values(sheets)){
    for(let i=0;i<=74;i++){
      for(const d of [-2,-.14,.67,1.49,2.1,4]){
        const [x,z]=f.line.plan(f.line.w*i/74,d)
        const val=q.lookup(x,z)
        readings.push([val.y,val.id,q.ground(x,z),q.walk(x,z)])
        if(d>=1.49&&val.y-q.walk(x,z)<1.09)clear++
      }
    }
  }
  // Each recorded pose must have a clear 28 cm radius at street level.
  for(const [x,z] of [[-543.51717,-146.66437],[-540.04388,-143.0237],[-521.6,-142],
      [-532.8,-138],[-522,-187],[-520,-156],[-508.4,-162]]){
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12,m=x+.28*Math.sin(a),n=z+.28*Math.cos(a)
      assert(q.height(m,n)-q.walk(m,n)<1.09,'Blocked pose '+[x,z])
    }
  }
  return {readings,clear}
}
const before=sample()
maskCollege(meshes,header)
assert.deepEqual(counts(header),[13,4,2])
const expected={wall3:{76697:13,76583:2},wall4:{76583:4},wall7:{76697:3},roofs:{76697:9},clayRidge:{76697:40},surveyRelief:{76697:52}}
const masks={}
for(const [name,m]of Object.entries(meshes)){
  for(const [j,part]of [m.indices,m.owners,m.position,m.retired].entries())assert.equal(part,saved[name][j])
  if(!m.superseded)continue
  const seen={}
  for(let i=0;i<m.owners.length;i++)if(m.superseded[i]){
    const id=header.features[m.owners[i]][0]
    seen[id]=(seen[id]||0)+1
  }
  if(Object.keys(seen).length)masks[name]=seen
}
assert.deepEqual(masks,expected)
assert.deepEqual(sample(),before,'Walking, ground or roof height changed')
const materials={}
for(const key of ['stone','gromling','returns','shop','portal','lamp','cafe','parapet']){
  materials[key]=new T.MeshBasicMaterial({side:T.DoubleSide})
  materials[key].name=key
}
const group=streetGeometry(materials)
group.updateMatrixWorld(true)
const tri=new T.Triangle()
let triangles=0
for(const {geometry:g,name,material}of group.children){
  const v=g.attributes.position
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),name)
  if(!['lamp','stone'].includes(material.name)){
    const uv=g.attributes.uv.array
    assert(uv.every(x=>x>=0&&x<=1),'Bad texel on '+name+' '+[Math.min(...uv),Math.max(...uv)])
  }
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=g.index.array.subarray(i,i+3)
    assert(Math.max(a,b,c)<v.count,name)
    tri.setFromAttributeAndIndices(v,a,b,c)
    assert(tri.getArea()>1e-8,name+' degenerate face '+i/3+' '+JSON.stringify(tri))
    triangles++
  }
  g.computeBoundingBox()
  assert(g.boundingBox.min.y>10.5&&g.boundingBox.max.y<(['stone','parapet'].includes(material.name)?29.43:29.2),name)
}
assert(triangles<45000&&group.children.length<=8,'Triangles '+triangles)
const ray=new T.Raycaster()
let hits=0
function first(k,u,v,lo,hi,material){
  const f=sheets[k]
  const origin=new T.Vector3(...f(u,v,1.8))
  const dir=new T.Vector3(...f(u,v)).sub(origin).normalize()
  ray.set(origin,dir)
  const h=ray.intersectObjects(group.children,false)[0]
  assert(h,'Missing relief '+[k,u,v])
  const depth=1.8-h.distance,name=h.object.material.name
  assert(depth>=lo&&depth<=hi,'Out of plane '+[k,u,v,depth,name])
  if(material)assert.equal(name,material,'Covered aperture '+[k,u,v])
  hits++
}
for(const [k,panes]of Object.entries({...glazing,...sideDoors,E:doors})){
  for(const [i,[a,c]]of panes.entries()){
    first(k,a+.42*(c-a),746,-.23,-.04,k==='E'?'shop':k==='S'&&!i?'portal':k==='L'||k==='W'?'cafe':null)
  }
}
for(const [k,row]of Object.entries({...bays,...openWindows})){
  for(const [j,[a,c]]of row.entries()){
    const main=k==='L'||k==='W'
    const [m,n]=k==='S'?southUpper[j]:[a,c]
    first(k,m+.146*(n-m),main?348:370,-.121,-.031)
    first(k,a+.146*(c-a),main?523:558,-.121,-.031)
  }
}
for(const [k,row]of Object.entries(upper)){
  const off=k==='E'?-.07:k==='N'?.021:.029
  for(const [a,c]of row)first(k,a+.163*(c-a),k==='N'?181:197,off-.121,off-.031)
}
for(const [k,row]of Object.entries(dormers)){
  for(const [a,c,tip,y,z,d]of row)first(k,(a+c)/2,(y+z)/2,d+.031,d+.044,'returns')
}
for(const u of [144.6,253.8])first('S',u,652,.155,.16,'portal')
console.log(JSON.stringify({masks,triangles,materials:group.children.length,apertures:hits,
  heightSamples:before.readings.length,clear:before.clear,footRings:7}))
