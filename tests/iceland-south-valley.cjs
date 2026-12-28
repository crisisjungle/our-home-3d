// Check the 20 -> 4 -> 2 m transitions, all shared boundary normals and
// the actual heights at the centroids of rendered triangles.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const grids=require('../web/iceland/south-valley.json')
const film=require('../web/iceland/south-albedo.json')
const mod={exports:{}}
const {outputFiles}=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),
  contents:"export {createGround} from './ground.js';export {inflateMap} from './decode.js'"},
  platform:'node',format:'cjs',write:false,bundle:true})
new Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,require)
const {createGround,inflateMap}=mod.exports
const T=require('three')
const uniforms={valleyDetail:{value:'southern film'},slopePhoto:{value:'mountain'}}
const ground=createGround(),land=ground.build(new T.ShaderMaterial({uniforms}))
// Settlement installs these after terrain.build. A copy taken during
// terrain construction made the parking shader read texture unit zero.
for(const key of ['yardPaths','houseShade','gateCover'])uniforms[key]={value:key}
let loaded=0,parking=0
land.traverse(mesh=>{
  if(!mesh.isMesh)return
  const {material:m,geometry:g}=mesh
  if(!m?.defines?.SOUTH_VALLEY)return
  for(const k of ['yardPaths','houseShade','gateCover'])assert.equal(m.uniforms[k],uniforms[k])
  assert.equal(m.uniforms.slopePhoto,uniforms.valleyDetail)
  if(!g.boundingBox)g.computeBoundingBox()
  const {min,max}=g.boundingBox
  if(min.x<=34&&max.x>=34&&min.z<=177&&max.z>=177)parking++
  loaded++
})
assert(loaded>0&&parking>0,'Missing the valley/parking material overlap test')
const names=['峡湾','教会山河 · 南谷','教会山河 · 西南岩壁']
let shared=0,centres=0
for(const [level,{e,n,nx,ny,step}] of grids.entries()){
  const other=grids[level+1]
  const east=e+(nx-1)*step,south=n-(ny-1)*step
  assert.equal(step,[4,2][level])
  const periphery=new Map()
  let area=0
  for(const mesh of land.children){
    const child=mesh.name===names[level+1]
    if(!child&&mesh.name!==names[level])continue
    const {position:p,normal}=mesh.geometry.attributes
    const index=mesh.geometry.index.array
    const needed=new Uint8Array(p.count)
    for(let k=0;k<index.length;k+=3){
      const a=index[k],b=index[k+1],c=index[k+2]
      needed[a]=needed[b]=needed[c]=1
      const x=-p.getX(a),z=p.getZ(a),u=-p.getX(b),v=p.getZ(b),r=-p.getX(c),s=p.getZ(c)
      const ex=(x+u+r)/3,nz=(z+v+s)/3
      if(!child){
        assert(!(ex>e&&ex<east&&nz>south&&nz<n),'Duplicate parent terrain face')
        continue
      }
      area+=Math.abs((u-x)*(s-z)-(r-x)*(v-z))/2
      if(k%39===0){
        const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
        assert(Math.abs(ground.elevation(ex,nz)-y)<.0001,'Walking height disagrees with rendered hill')
        centres++
      }
    }
    for(let i=0;i<p.count;i++){
      if(!needed[i])continue
      const x=-p.getX(i),z=p.getZ(i)
      if(!(((x===e||x===east)&&z<=n&&z>=south)||((z===n||z===south)&&x>=e&&x<=east)))continue
      const k=x+z*65536
      const pair=periphery.get(k)||{}
      pair[child?'inside':'outside']=[p.getY(i),normal.getX(i),normal.getY(i),normal.getZ(i)]
      periphery.set(k,pair)
    }
  }
  const hole=other?(other.nx-1)*(other.ny-1)*other.step**2:0
  assert.equal(area+hole,(east-e)*(n-south))
  assert.equal(periphery.size,2*(nx+ny-2))
  for(const [k,{inside,outside}] of periphery){
    assert(inside&&outside,'Unpaired edge '+k)
    assert.deepEqual(inside,outside,'Surface seam '+k)
    shared++
  }
}
const data=new Int8Array(inflateMap(film.data).buffer)
assert.equal(data.length,film.side**2)
let measured=0
for(const q of data){assert(q>=-15&&q<=15);if(q)measured++}
assert(measured>2e6)
assert.equal(ground.spacing(-1212,-1240,-1200,-1230),2)
assert.equal(ground.spacing(-512,-1740,-500,-1730),4)
console.log({shared,centres,measured})
