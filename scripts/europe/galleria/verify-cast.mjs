// Regression for the offline monument. Does not invoke Blender or a browser.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {bronzeFigure,marbleLion} from '../../../web/europe/place/sculpt.js'

const base=new URL('../../../web/europe/place/',import.meta.url)
const read=name=>fs.readFileSync(new URL(name,base))
const json=name=>JSON.parse(read(name))
const ao=json('sculpt-ao.json'),patina=json('patina.json'),atlas=json('procession.json')
const [W,H]=atlas.size
assert.equal(read('procession.webp').toString('ascii',8,12),'WEBP')
for(const id of ['west','east','north','south','palm','eagle','garland','scales','scalesShort','rope','northWreath']){
  const [x,y,w,h]=atlas.rects[id]
  assert(x>=8&&y>=8&&w>0&&h>0&&x+w<=W-8&&y+h<=H-8,id)
}
for(const [id,load] of [['bronze',bronzeFigure],['north',m=>marbleLion(-1,m)],['south',m=>marbleLion(1,m)]]){
  const g=load(read('cast-'+id+'.bin'))
  const n=g.attributes.position.count
  assert(g.index.array.every(v=>v>=0&&v<n))
  for(const attribute of Object.values(g.attributes)){
    assert(attribute.array.every(Number.isFinite))
    assert.equal(attribute.count,n)
  }
  assert.equal(Buffer.from(ao[id],'base64').length,Math.ceil(n/2))
  assert.equal(Buffer.from(patina[id],'base64').length,n)
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
  const cast=new T.Raycaster()
  if(id==='bronze'){
    if(process.argv.includes('--silhouette')){
      const work='/tmp/ai-runs/home/europe/galleria/equestrian'
      fs.mkdirSync(work,{recursive:true})
      fs.writeFileSync(work+'/cast.f32',g.attributes.position.array)
      fs.writeFileSync(work+'/index.u32',new Uint32Array(g.index.array))
    }
    assert(min.y>-.01&&min.y<.01)
    assert(Math.abs(max.y-5.55)<.004)
    assert(min.x< -4&&max.x>2.22)
    assert(max.z>2&&min.z< -1)
    // The view from the Duomo should pass through a solid bronze horse,
    // with a muzzle above the breast and separately projected front legs.
    for(const [y,z] of [[2.23,0],[4.27,-.11],[1.06,-.462],[1.06,.447]]){
      cast.set(new T.Vector3(4,y,z),new T.Vector3(-1,0,0))
      const hits=cast.intersectObject(mesh)
      assert(hits.length>=2&&hits[0].point.x>1,'empty section at '+y+','+z)
    }
  }else{
    assert(min.y<-.42&&max.y>2.08)
    assert(min.x< -2&&max.x>2)
    assert((id==='north'? -min.z:max.z)>1.94)
  }
  console.log(id,n,'vertices,',g.index.count/3,'triangles')
}
