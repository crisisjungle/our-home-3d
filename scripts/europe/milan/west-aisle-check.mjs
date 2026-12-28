// Isolate both actual tower instances and the two previously misplaced
// closed gables. All test rays are in the same world coordinates as the nave.
import {wingY,wingHead,wingScale,wingPlinth} from '../../../web/europe/milan/west-wings.js'
import assert from 'node:assert/strict'
import {Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three'
import {Stone,HALF,FRONT} from '../../../web/europe/milan/stone.js'
import {spires,locations} from '../../../web/europe/milan/spires.js'
import {westReturns,edgeSurface} from '../../../web/europe/milan/west-returns.js'
import {towerImage,aisleCourses,aisleLobe} from '../../../web/europe/milan/west-aisle-towers.js'
import atlas from '../../../web/europe/milan/west-returns.json' with {type:'json'}
import {volumeOf,connected} from './west-contacts.mjs'

const mat=new MeshBasicMaterial({side:DoubleSide})
const sites=locations().filter(s=>s.id===12||s.id===17)
const cast=new Raycaster()
assert.equal(sites.length,2)
function tileCheck(g,idx,level){
  const uv=g.attributes.milanUv
  const [w,h]=atlas.size
  const tiles=atlas.aisle.slice(idx,idx+2).map(a=>a[3])
  const seen=new Set(),ids=g.index.array
  for(let j=0;j<ids.length;j+=3){
    if(uv.getZ(ids[j])!==edgeSurface)continue
    const tri=ids.subarray(j,j+3)
    const tile=tiles.findIndex(([l,t,r,b])=>tri.every(i=>{
      const x=uv.getX(i)*w,y=(1-uv.getY(i))*h
      return uv.getZ(i)===edgeSurface&&x>l&&x<l+r&&y>t&&y<t+b
    }))
    assert(tile>=0,'Statue spans different atlas tiles')
    seen.add(tile)
  }
  assert.equal(seen.size,level?2:0)
  const tablet=idx?[1787,106,1801,138]:[510,100,528,133]
  const corners=new Set()
  for(let i=0;i<uv.count;i++)if(uv.getZ(i)===FRONT){
    const x=Math.round(uv.getX(i)*2312-.5),y=Math.round((1-uv.getY(i))*1632-.5)
    assert((x===tablet[0]||x===tablet[2])&&(y===tablet[1]||y===tablet[3]))
    corners.add(x+'/'+y)
  }
  assert.equal(corners.size,level?4:0)
}

function statue(idx,level){
  const parts=atlas.aisle[idx][1].map(part=>{
    const b=new Stone(level)
    towerImage(b,idx,[part])
    return volumeOf(b,level,'G'+(idx<2?12:17)+' '+part[0])
  })
  const base=idx%2?40.847:34.2
  assert(Math.abs(parts[0].bounds.min.y-base)<1e-6)
  const contact=new Stone(level)
  if(idx%2)contact.box(0,base-.08,.715,.536,.16,.552)
  else contact.box(0,base-.043,.7405,.761,.086,.653)
  assert(connected(parts[0],volumeOf(contact,level,'shelf')))
  for(const arm of parts.slice(1))assert(connected(parts[0],arm),'Unattached '+idx)
}

for(let level=0;level<=2;level++){
  const booth=new Stone(level)
  booth.at(0,0,0,-HALF,westReturns)
  const wall=new Mesh(booth.geometry(),mat)
  const templates=new Map()
  spires(new Stone(level,templates),sites)
  for(const {id,z,x,a,tip} of sites){
    assert.deepEqual([x,z,a,tip],[-1.87,id===12?-18.66:18.66,-HALF,51.581])
    const {geometry:g,matrices}=templates.get('西面侧塔 '+id)
    assert.equal(matrices.length,1)
    const shaft=new Mesh(g,mat)
    shaft.matrixWorld.copy(matrices[0])
    g.computeBoundingBox()
    const box=g.boundingBox
    assert(Math.abs(box.min.y-32.415)<.0001)
    assert.equal(tip,wingHead)
    assert(Math.abs(wingY(box.max.y)-(tip-2.22))<.0001)
    assert(Math.abs(matrices[0].elements[5]-wingScale)<1e-7)
    assert(Math.abs(box.clone().applyMatrix4(matrices[0]).min.y-wingPlinth)<.0001)
    // Limit the additional cost separately for the stepped risers,
    // hooded openings, two revised outlines and measured edge lobes.
    const before=id===12?[484,5677,13149]:[496,5699,13595]
    const allowance=id===12?[82,1162,2442]:[82,1162,2370]
    assert(g.index.count/3<=before[level]+allowance[level])
    const idx=id===12?0:2
    tileCheck(g,idx,level)
    if(level){
      statue(idx,level)
      statue(idx+1,level)
    }
    // Distinguish the rear of the opening, the statue and the actual
    // face of the solid gable. Guard against an old pillar inside a niche.
    const depth=(u,y)=>{
      cast.set(new Vector3(-6,wingY(y),z+u),new Vector3(1,0,0))
      cast.far=7
      const h=cast.intersectObjects([wall,shaft],false)[0]
      return h?-h.point.x:null
    }
    const check=(u,y,min,max)=>{
      const d=depth(u,y)
      assert(d>min&&d<max,'G'+id+' expected stone at '+[u,y]+', got '+d)
    }
    check(.434,35.11,2.08,2.27)
    check(-.434,35.11,2.08,2.27)
    check(0,35.114,2.581,2.972)
    check(0,36.514,2.08,2.27)
    check(0,36.809,2.87,3.182)
    check(0,38.482,2.925,3.245)
    if(level)check(0,41.383,2.644,2.892)
    let clear=0
    for(const s of [-1,1])for(const du of [-.066,0,.066])for(const y of [43.698,44.087,44.567,44.999]){
      assert.equal(depth(.902*s+du,y),null,'Lateral slot filled')
      clear++
    }
    for(const s of [-1,1]){
      check(.902*s,45.423,1.922,2.324)
      check(.852*s,43.565,2.34,2.36)
      check(.745*s,44.349,2.55,2.62)
      check(.852*s,45.198,2.30,2.33)
      check(.720*s,46.73,2.07,2.16)
      if(!level)continue
      // Both sides of the lower crease fall back from the intermediate
      // corner. A flat bevel or a 90-degree repetition fails this test.
      check(.36*s,41.41,2.532,2.548)
      check(.617*s,41.41,2.747,2.759)
      check(.868*s,41.41,2.563,2.575)
      check(.617*s,41.70,2.699,2.715)
      if(level!==2)continue
      const rows=aisleCourses[idx/2][Number(s>0)]
      assert.equal(rows.length,id===12&&s>0?5:7)
      for(const y of rows){
        const part=new Stone(level)
        aisleLobe(part,s,y)
        volumeOf(part,level,'aisle ornament')
        // At the lobe's centre the support must lie between its front
        // and back. A painted or detached ornament does not qualify.
        cast.set(new Vector3(-6,wingY(y),z+.607*s),new Vector3(1,0,0))
        const hit=cast.intersectObject(shaft,false).map(h=>x-h.point.x)
        const d=y>43.54?.814:.839
        assert(Math.abs(hit[0]-d-.066)<.002)
        const behind=hit.findIndex(v=>Math.abs(v-d+.0675)<.001)
        assert(behind>=2&&hit[1]<hit[0]-.02&&hit[1]>hit[behind]+.012)
      }
    }
    console.log('LOD',level,'G'+id,g.index.count/3,'faces',clear,'open rays')
  }
}
