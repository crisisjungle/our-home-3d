const esbuild=require('esbuild'), path=require('node:path')
const root=path.resolve(__dirname,'../../..')
const code=esbuild.buildSync({stdin:{resolveDir:root,contents:`
  import * as T from 'three'
  import {strict as assert} from 'node:assert'
  import {workshop} from './web/europe/inside/stone.js'
  import {northOrgan} from './web/europe/inside/northOrgan/index.js'

  const mats=Object.fromEntries(['iron','stone','gold','alloy','oak','caseGlass','lit','retroStone']
    .map(n=>[n,new T.MeshBasicMaterial({side:T.DoubleSide,name:n})]))
  const group=new T.Group(),k=workshop(mats,'Nord')
  northOrgan(k)
  k.finish(group)
  group.updateMatrixWorld(true)
  assert.equal(group.children.length,Object.keys(mats).length)
  let triangles=0,maxDepth=0
  for(const o of group.children){
    const g=o.geometry
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),o.name)
    assert(g.index.array.every(i=>i<g.attributes.position.count))
    triangles+=g.index.count/3
    const q=g.attributes.position
    for(let i=0;i<q.count;i++){
      const y=q.getY(i),z=-q.getZ(i)
      if(y<2.18){
        if(q.getX(i)>116.3)assert(z<10.1)
        maxDepth=Math.max(maxDepth,z)
      }
      assert(q.getX(i)>105.681&&q.getX(i)<125.944&&z>9.03&&z<13.57&&y>=0&&y<20.3)
    }
  }
  function hit(x,y){
    const ray=new T.Raycaster(new T.Vector3(112-x,y,-18),new T.Vector3(0,0,1))
    const q=ray.intersectObjects(group.children)
    assert(q.length,'gap '+x+' '+y)
    return q[0].object.material.name
  }
  assert(maxDepth<11.97)
  assert.equal(hit(2.235,5.901),'lit')
  assert.equal(hit(-2.235,5.901),'stone')
  assert.equal(hit(0,1.62),'iron')
  assert.equal(hit(.068,1.62),'oak')
  for(const x of [0,2.377,-2.377,1.251,-1.251])assert.equal(hit(x,10.758),'alloy')
  for(const x of [-1.251,1.251])assert.equal(hit(x,13.985),'alloy')
  assert.equal(hit(3.206,11.667),'gold')
  assert.equal(hit(-3.206,11.667),'gold')
  assert.equal(hit(3.147,7.65),'stone')
  assert.equal(hit(-3.147,7.65),'stone')
  for(let j=0;j<60;j++)for(const h of [.198,1.4,2.62,4.61,5.322,6.691,7.45,9.772,12.281,16.377])hit(-3.5+j*.118,h)
  for(let i=0;i<3;i++)assert.equal(hit(-9.616+2.62*(i-1),7.06),'oak')
  assert.equal(hit(-9.616,1.95),'oak')
  assert.equal(hit(-9.616,4.27),'retroStone')
  assert.equal(hit(-9.616,10.33),'oak')
  for(const s of [-1,1])assert.equal(hit(4.84*s,11.9),'oak')
  console.log({triangles,maxDepth})
`},target:'node20',loader:{'.bin':'binary'},platform:'node',format:'cjs',write:false,bundle:true}).outputFiles[0].text
new Function('require',code)(require)
