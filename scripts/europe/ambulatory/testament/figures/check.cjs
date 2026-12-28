// Validate the actual packed mesh after UV seam duplication, independently
// of the whole church. Verify that each body still meets its own corbel.
const esbuild=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../../../..')
const source=esbuild.buildSync({
 stdin:{resolveDir:root,contents:`
   import * as T from 'three'
   import {workshop} from './web/europe/inside/stone.js'
   import {testamentJambs,installTestamentFigures} from './web/europe/inside/ambulatory/testament/figures/index.js'
   import opening from './web/europe/inside/ambulatory/opening.json'
   import layout from './scripts/europe/ambulatory/testament/figures/layout.json'
   import sections from './scripts/europe/ambulatory/testament/figures/sections.json'
   import coverage from './scripts/europe/ambulatory/testament/figures/coverage.json'
   import {strict as assert} from 'node:assert'

   const mats={stone:new T.MeshBasicMaterial({side:T.DoubleSide}),testamentStone:new T.MeshBasicMaterial()}
   const k=workshop(mats,'V21'), group=new T.Group()
   const angle=.739896981,c=Math.cos(angle),d=Math.sin(angle)
   const point=(u,y,z)=>[144.724+u*c-z*d,y,-13.6825+u*d+z*c]
   testamentJambs(k,point)
   k.finish(group)
   const figures=installTestamentFigures(group,mats)
   group.updateMatrixWorld()
   assert.equal(group.children.length,2)
   const stone=group.children[0],g=figures.geometry
   assert.equal(figures.material,mats.testamentStone)
   assert.equal(stone.material,mats.stone)
   assert.equal(g.index.count,layout.triangles*3)
   assert.equal(g.attributes.position.count,layout.corners)
   assert.equal(layout.figures.length,8)
   assert.equal(g.attributes.uv.normalized,true)
   for(const mesh of group.children){
     for(const attr of Object.values(mesh.geometry.attributes)){
        assert.ok(attr.array.every(Number.isFinite))
     }
   }
   const a=new T.Vector3(),b=new T.Vector3(),c0=new T.Vector3()
   const bounds=[]
   const pos=g.attributes.position
   const A=new T.Vector3(),B=new T.Vector3()
   let count=0
   for(const [sign,j,n,N,m,M,f,F,P] of layout.figures){
     const section=sections[sign][j]
     const key=(sign<0?'L':'R')+(j+1)
     const plate=coverage[key]
     assert.equal(P,plate.pixels)
     assert.ok(plate.covered>.26&&plate.covered<.64)
     assert.ok(Object.keys(plate.byPhoto).length>=2)
     assert.equal(F,section.triangles)
     const ledge=section.ledge_y
     let volume=0,worst=0,zero=0
     const box=new T.Box3()
     for(let p=m;p<m+M;p++){
       a.fromBufferAttribute(pos,p)
       const x=a.x-144.724,z=a.z+13.6825
       a.set(sign*(c*x+d*z),a.y,-d*x+c*z)
       box.expandByPoint(a)
       b.fromBufferAttribute(g.attributes.normal,p)
       worst=Math.max(worst,Math.abs(b.length()-1))
     }
     for(let p=3*f;p<3*(f+F);p+=3){
       const ids=[g.index.array[p],g.index.array[p+1],g.index.array[p+2]]
       for(const idx of ids)assert.ok(idx>=m&&idx<m+M)
       a.fromBufferAttribute(pos,ids[0])
       b.fromBufferAttribute(pos,ids[1])
       c0.fromBufferAttribute(pos,ids[2])
       A.subVectors(b,a)
       B.subVectors(c0,a)
       const cross=A.cross(B)
       if(cross.length()<1e-9)zero++
       volume+=a.dot(cross)/6
     }
     count+=F
     const shelf=point(sign*5.082,ledge+.12,opening.z+.44)
     const ray=new T.Raycaster(new T.Vector3(...shelf),new T.Vector3(0,-1,0),.005,.4)
     const hits=ray.intersectObject(stone)
     assert.ok(box.min.x>(key==='R2'?4.56:4.6)&&box.max.x<5.52&&box.min.z>.86&&box.max.z<1.71,key)
     assert.ok(Math.abs(box.min.y-ledge)<.016,key)
     assert.ok(Math.abs(box.max.y-section.head_y)<.001,key)
     assert.ok(volume>.09&&volume<.27,key)
     assert.equal(zero,0,'Collapsed triangles on '+key)
     assert.ok(worst<.0001,'Null normal on '+key)
     assert.ok(hits.length>0&&Math.abs(hits[0].distance-.12)<.011,'No shelf for '+key)
     bounds.push([key,[...box.min,...box.max].map(x=>Number(x.toFixed(3))),Number(volume.toFixed(4)),zero,
        Number(worst.toFixed(4)),hits.length&&Number(hits[0].distance.toFixed(3))])
   }
   assert.equal(count,layout.triangles)
   module.exports={bounds,stone:stone.geometry.index.count/3,figures:count}
 `},bundle:true,write:false,platform:'node',target:'node22',format:'cjs',packages:'external',loader:{'.bin':'binary'}
}).outputFiles[0].text
const result={exports:{}}
new Function('require','module','exports',source)(require,result,result.exports)
assert.ok(result.exports.stone<65000)
console.log({bodies:result.exports.bounds.length,figures:result.exports.figures,jambs:result.exports.stone})
