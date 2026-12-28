// Run with Node from any directory. The archive images use a bottom-left
// origin for UVs, but the canvas copies the bronze doors from the top left.
import {strict as assert} from 'node:assert'
import {Stone} from '../../../../web/europe/milan/stone.js'
import {locations} from '../../../../web/europe/milan/spires.js'
import {flankFigures,flankFigure} from '../../../../web/europe/milan/flank-figures.js'
import {outerCrown} from '../../../../web/europe/milan/aisle-crowns.js'
import {uv} from '../../../../web/europe/milan/flank-stone.js'
import patches from '../../../../web/europe/milan/flank.json' with {type:'json'}
import depth from '../../../../web/europe/milan/flank-depth.json' with {type:'json'}
import profiles from '../../../../web/europe/milan/flank-profiles.json' with {type:'json'}

const rects=[['bronze',0,0,1040,1104]]
let area=0
for(const [key,[x,y,w,h]] of Object.entries(patches)){
  const l=x-7,r=x+w+7,t=3328-y-h-7,b=3328-y+7
  assert.ok(l>=0&&r<=3072&&t>=0&&b<=3328&&w>1&&h>1,key)
  for(const [other,left,top,right,bottom] of rects)
    assert.ok(l>=right||r<=left||t>=bottom||b<=top,key+' overlaps '+other)
  rects.push([key,l,t,r,b])
  area+=w*h
  assert.deepEqual(uv(key,0,0),[(x+.5)/3072,(y+.5)/3328])
  assert.deepEqual(uv(key,1,1),[(x+w-.5)/3072,(y+h-.5)/3328])
}
assert.equal(rects.length,139)
assert.equal(area,5355070)
assert.equal(Object.keys(depth).length,100)
for(const [key,[w,h,b64]] of Object.entries(depth)){
  assert.ok(patches[key]&&w>1&&h>1,key)
  assert.equal(Buffer.from(b64,'base64').length,w*h,key)
}
assert.equal(Object.keys(profiles).length,51)
for(const [key,rows] of Object.entries(profiles)){
  assert.ok(patches[key]&&depth[key]&&/^(3[3-9])[ew][0-3]$/.test(key),key)
  assert.equal(rows.length,9,key)
  for(const [l,r] of rows)assert.ok(0<=l&&l<r&&r<=76,key)
}
console.log(rects.length-1,'non-overlapping crops,',area,'pixels, 100 reliefs, 51 jamb outlines')

const sites=locations().filter(p=>flankFigures[p.id])
assert.equal(sites.length,29)
for(const {id,x,z,tip} of sites)if(id>=54&&id<=58){
  assert.ok(Math.abs(x-(11.2+9.6*(58-id)+outerCrown.x))<1e-5,'G'+id)
  assert.equal(z,outerCrown.z)
  assert.equal(tip,outerCrown.head)
}
// Two heads used to orbit the coordinate origin when
// tilted forward. Inspect the actual vertices through each head.
function section(pos,x,y,z,r,dy){
  let count=0
  for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-y)<dy
    &&Math.hypot(pos.getX(i)-x,pos.getZ(i)-z)<r)count++
  return count
}
for(const level of [0,1,2]){
  let triangles=0
  for(const {id} of sites){
    const b=new Stone(level)
    flankFigure(b,id)
    const g=b.geometry(),pos=g.attributes.position
    g.computeBoundingBox()
    for(const attr of Object.values(g.attributes)){
      assert.equal(attr.count,pos.count,'G'+id)
      assert.ok(attr.array.every(Number.isFinite),'G'+id)
    }
    assert.equal(g.index.count%3,0)
    assert.ok(g.index.count&&g.index.array.every(i=>i<pos.count),'G'+id)
    const {min,max}=g.boundingBox
    assert.ok(max.y>=.952&&max.y<=1.035&&min.y<0&&min.y>-.15,'G'+id+' height')
    if(level===2&&(id===54||id===81))
      assert.ok(section(pos,0,.924,0,.086,.018)>400,'G'+id+' tilted head')
    if(level===2&&id===81)
      assert.ok(section(pos,.126,.593,.153,.063,.023)>1000,'G81 child')
    triangles+=g.index.count/3
  }
  console.log({level,groups:sites.length,triangles})
}
