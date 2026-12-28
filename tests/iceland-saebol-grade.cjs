// West approach. The 2 m strip touches both a second 2 m cut and
// the 20 m parent. At each re-entrant corner two edges of one
// coarse triangle need new vertices. Check the rendered mesh itself.
const assert=require('node:assert/strict')
const path=require('node:path')
const src=require('esbuild').buildSync({stdin:{
  contents:"export {createGround} from './ground.js'",
  resolveDir:path.resolve(__dirname,'../web/iceland')
},platform:'node',format:'cjs',target:'node20',loader:{'.webp':'empty'},write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
const ground=mod.exports.createGround()
const {e,n,pitch,nx,ny}=require('../web/iceland/saebol-grade.json')
const east=e+pitch*(nx-1),south=n-pitch*(ny-1)
assert.deepEqual([e,n,pitch,east,south],[1680,-180,2,1960,-420])
const target='格伦达菲厄泽 · 西侧坡道',residential='格伦达菲厄泽 · 海湾住宅街'
const court='格伦达菲厄泽 · 坡上公寓'
const pasture='格伦达菲厄泽 · 马场与西入口'
const key=(x,z)=>x+','+z
const point=new Map(),edges=new Map(),normals=new Map()
function line(x,z,dx,dz,count){
  for(let i=0;i<count;i++,x+=dx,z+=dz){
    const h=ground.elevation(x,z),id=key(x,z)
    assert(Math.abs(h-ground.townBase(x,z))<.0001,'Parent displacement at '+id)
    if(h<=0||ground.elevation(x+dx,z+dz)<=0)continue
    const next=key(x+dx,z+dz)
    point.set(id,h)
    point.set(next,ground.elevation(x+dx,z+dz))
    edges.set(id+'>'+next,[])
  }
}
line(e,n,pitch,0,nx-1)
line(east,n,0,-pitch,ny-1)
line(east,south,-pitch,0,nx-1)
line(e,south,0,pitch,ny-1)
line(1960,-260,pitch,0,60)
line(2080,-260,0,-pitch,50)
line(2080,-360,-pitch,0,60)
let area=0,facets=0
ground.build(null).traverse(mesh=>{
  if(![target,residential,court,pasture,'峡湾'].includes(mesh.name))return
  const {position:p,normal:t}=mesh.geometry.attributes,ix=mesh.geometry.index.array
  const ids=new Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=-p.getX(i),z=p.getZ(i)
    if(x<e||x>2080||z<south||z>n||x!==e&&x!==east&&x!==2080&&z!==n&&z!==south&&z!==-260&&z!==-360)continue
    const k=key(x,z)
    if(!point.has(k))continue
    ids[i]=k
    assert(Math.abs(p.getY(i)-point.get(k))<.00001,'Tile seam height '+k)
    const normal=[t.getX(i),t.getY(i),t.getZ(i)]
    if(normals.has(k))assert.deepEqual(normal,normals.get(k),'Tile seam normal '+k)
    normals.set(k,normal)
  }
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    if(mesh.name===target){
      const size=(p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      assert.equal(Math.abs(size),pitch**2)
      area+=Math.abs(size)/2
      facets++
    }
    if(!ids[a]&&!ids[b]&&!ids[c])continue
    for(let j=0;j<3;j++){
      const u=ids[ix[i+j]],v=ids[ix[i+(j+1)%3]]
      if(!u||!v)continue
      const edge=edges.get(u+'>'+v)??edges.get(v+'>'+u)
      if(edge)edge.push(mesh.name)
    }
  }
})
for(const [id,parts] of edges){
  const [x,z]=id.split('>')[0].split(',').map(Number)
  const [X,Z]=id.split('>')[1].split(',').map(Number)
  const expecting=x===east&&X===x&&z<=n&&z>-260?[target,residential]:
    x===e&&X===x&&z< -360?[target,pasture]:
    x===east&&X===x&&z<=-260&&z>-360?[target,court]:
    z===-260&&z===Z&&X>east?[court,residential]:x>east||X>east?[court,'峡湾']:[target,'峡湾']
  assert.deepEqual(parts.sort(),expecting.sort(),'Non-manifold boundary '+id)
}
assert.equal(normals.size,point.size)
// 123 of 690 boundary segments run into the sea.
assert.equal(edges.size,567)
assert.equal([...edges.values()].filter(pair=>pair.includes(residential)).length,100)
assert(area>60000)
console.log('West approach',{facets,area,boundary:edges.size,normals:normals.size})
