// Isolate the measured window to check the three glass batches, physical
// breaks in the bars, and sight lines through the sampled apertures.
const esbuild=require('esbuild')
const path=require('node:path')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../../..')
const source=esbuild.buildSync({
 stdin:{resolveDir:root,contents:`
   import * as T from 'three'
   import {workshop} from './web/europe/inside/stone.js'
   import {gospelWindow} from './web/europe/inside/ambulatory/gospel/index.js'
   import {pitch,step} from './web/europe/inside/ambulatory/testament/craft.js'
   import {glassHeight} from './web/europe/inside/ambulatory/gospel/wheel.js'
   import opening from './web/europe/inside/ambulatory/opening.json'
   import {strict as assert} from 'node:assert'

   const mats={}, names=['iron','stone','gospel','gospelMinistry','gospelRose','fourthLight']
   for(const n of names)mats[n]=new T.MeshBasicMaterial({side:T.DoubleSide})
   const k=workshop(mats,'V19'), group=new T.Group()
   gospelWindow(k,(x,y,z)=>[x,y-opening.sill,z-opening.z],opening.z)
   k.finish(group)
   group.updateMatrixWorld()
   assert.equal(group.children.length,6)
   const totals={}
   for(const mesh of group.children){
      const a=mesh.geometry.attributes
      const key=mesh.name.split(' / ')[1]
      totals[key]=mesh.geometry.index.count/3
      for(const attribute of Object.values(a))assert.ok(attribute.array.every(Number.isFinite),key)
      if(key.startsWith('gospel')){
        assert.ok(a.uv.array.every(v=>v>=-1e-6&&v<=1+1e-6))
        for(let i=0;i<a.position.count;i++)assert.ok(Math.abs(a.position.getZ(i))<1e-6)
      }
   }
   assert.equal(totals.gospel+totals.gospelMinistry,2*11*12)
   assert.equal(totals.gospelMinistry,12)
   assert.ok(Math.abs(glassHeight(0)-22.63)<.01)
   for(let c=0;c<500;c++){
     const x=c*opening.width/1000
     assert.equal(glassHeight(x),glassHeight(-x))
   }
   function ray(x,h){
     const line=new T.Raycaster(new T.Vector3(x,h,.3),new T.Vector3(0,0,-1),.001,1)
     return line.intersectObjects(group.children,false).map(i=>i.object.name.split(' / ')[1])
   }
   for(let c=0;c<12;c++){
      const u=(c-5.5)*pitch
      const base=ray(u,.48*step)
      assert.equal(base[0],c===3?'fourthLight':'gospel')
      assert.ok(base.includes('gospel'))
      assert.equal(base.includes('fourthLight'),c===3)
      for(let layer=1;layer<=3;layer++){
        const row=ray(u,(layer+.49)*step)
        assert.ok(!row.includes('fourthLight'))
        assert.equal(row[0],c<3&&layer>=2?'gospelMinistry':'gospel')
      }
      for(let j=1;j<=11;j++){
        const wing=c<4||c>=8
        const edge=ray(u,j*step)
        const should=(wing?j<=4||j>=8:j<=10)
        assert.equal(edge.includes('iron'),should,'iron at '+c+' / '+j)
      }
   }
   for(let j=0;j<=12;j++)assert.equal(ray((j-6)*pitch,.71)[0],'stone')
   assert.equal(ray(0,17.87)[0],'stone')
   assert.ok(ray(0,17.87).includes('gospelRose'))
   module.exports=totals
 `},bundle:true,write:false,platform:'node',format:'cjs',packages:'external'
}).outputFiles[0].text
const result={exports:{}}
new Function('require','module','exports',source)(require,result,result.exports)
assert.ok(result.exports.stone<90000)
console.log(result.exports)
