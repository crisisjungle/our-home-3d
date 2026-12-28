// Run node scripts/europe/milan/west-jambs-check.mjs from the repository root.
// Work on the individual original volumes, not just their bounding boxes.
import assert from 'node:assert/strict'
import {volumeOf,connected} from './west-contacts.mjs'
import {Stone,FRONT,CAND} from '../../../web/europe/milan/stone.js'
import {lights} from '../../../web/europe/milan/west-apertures.js'
import {jamb} from '../../../web/europe/milan/west-jambs.js'
import atlas from '../../../web/europe/milan/west-lights.json' with {type:'json'}

const mat=FRONT+.25
function geometry(index,level,stage,part){
  const win=index<2?lights.centre[1]:lights.north[1]
  const b=new Stone(level)
  jamb(b,win,index,(u,v)=>[u,v],mat,[part])
  assert(b.p.every(Number.isFinite)&&b.n.every(Number.isFinite))
  const [x,y,w,h]=atlas.jambs[index][part[0]==='body'?2:1]
  for(let i=0;i<b.uv.length;i+=3){
    const u=b.uv[i],v=b.uv[i+1],k=b.uv[i+2]
    if(k===CAND)continue
    assert.equal(k,mat)
    assert(u>x&&u<x+w&&v>y&&v<y+h,'Outside photo '+index+' '+part[0])
  }
  const obj=volumeOf(b,level,part[0]+stage)
  const {bounds}=obj
  assert(Math.min(Math.abs(bounds.min.x),Math.abs(bounds.max.x))>=win.width/2+.09)
  assert(bounds.max.z<=.45&&bounds.min.y>win.sill+(index<2?1.32:.84)&&bounds.max.y<win.apex)
  return obj
}
for(let level=0;level<3;level++){
  const stats=[]
  let total=0
  for(const [index,[,,,parts]] of atlas.jambs.entries()){
    const meshes=parts.map((p,j)=>geometry(index,level,j,p))
    const shelf=meshes.find(m=>m.name.startsWith('shelf'))
    const shoe=meshes.find(m=>m.name.startsWith('shoe'))
    const head=meshes.find(m=>m.name.startsWith('head'))
    const height=head.bounds.max.y-shelf.bounds.max.y
    assert(shelf.bounds.min.z<-.35&&shelf.bounds.max.z>.21&&height>1.95&&height<2.28)
    if(level){
      assert(connected(shoe,shelf),'Feet off shelf '+index)
      const attached=new Set([shelf])
      for(const a of attached){
        for(const b of meshes)if(!attached.has(b)&&connected(a,b))attached.add(b)
      }
      const loose=meshes.filter(m=>!attached.has(m)).map(m=>m.name)
      assert.equal(loose.length,0,'Detached at '+index+' '+loose.join(','))
    }
    total+=meshes.reduce((s,m)=>s+m.faces.length,0)
    stats.push([meshes.length,+height.toFixed(3)])
  }
  console.log({level,faces:total,partsAndHeight:stats})
}

