// Sight lines at the five west portals of the cathedral. The two open
// vestibules extend beyond the city's interaction threshold. This tests
// the exterior meshes alone. See threshold-check.mjs for scene changes.
import assert from 'node:assert/strict'
import * as T from 'three'
import {elements} from '../../../web/europe/milan/church.js'
import {DOOR} from '../../../web/europe/milan/stone.js'
import {lights} from '../../../web/europe/milan/west-apertures.js'
import {apronAt,apronBlocked,piazzaRise} from '../../../web/europe/milan/apron.js'

const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const ray=new T.Raycaster()
const gates=[lights.left[0].axis,lights.north[0].axis,0,lights.south[0].axis,lights.right[0].axis]
assert.deepEqual(gates,[-23.255,-13.819,0,13.659,23.115])
const V=(...a)=>new T.Vector3(...a)
const round=x=>Number(x.toFixed(4))
function scene(level){
  const {templates,chunks}=elements(level)
  const all=[]
  function add(name,g,m){
    const o=new T.Mesh(g,material)
    if(m)o.matrixWorld.copy(m)
    if(!g.boundingBox)g.computeBoundingBox()
    o.box=g.boundingBox.clone().applyMatrix4(o.matrixWorld)
    if(o.box.min.x>1.5||o.box.max.x< -3.5||o.box.min.y>4.2)return
    o.name=name
    all.push(o)
  }
  for(const [name,g] of chunks)add(name,g)
  for(const [name,t] of templates)for(const m of t.matrices)add(name,t.geometry,m)
  return all
}
function first(all,x,y,z,dx,dy,dz,far){
  ray.set(V(x,y,z),V(dx,dy,dz))
  ray.far=far
  return ray.intersectObjects(all.filter(m=>ray.ray.intersectsBox(m.box)),false)[0]
}
function scan(all,z){
  const area=all.filter(m=>m.box.min.z<z+2.4&&m.box.max.z>z-2.4)
  const open=Math.abs(z)>10&&Math.abs(z)<18
  const reach=dz=>first(area,-3.5,1.63,z+dz,1,0,0,5.05)
  const x=reach(0).point.x
  if(!open){
    // The outer door seam projects slightly ahead of the two leaves.
    for(const dz of [-.88,-.44,.44,.88])for(const y of [.48,1.63,2.13,4.6,5.8]){
      const q=first(area,-3.5,y,z+dz,1,0,0,5.05)
      assert(q&&q.point.x<-.152,'Gap in closed door '+[y,z,dz])
      assert.equal(q.object.geometry.attributes.milanUv.getZ(q.face.a),DOOR)
    }
    return {centre:z,closedAt:round(x)}
  }
  assert(Math.abs(x-1.367)<.001)
  for(const dx of [-1.214,-.38,.02,.65,.88,1.19])for(const dz of [-.59,0,.59]){
    const bottom=first(area,dx,.25,z+dz,0,-1,0,.4)
    const top=first(area,dx,.25,z+dz,0,1,0,7)
    assert(bottom&&Math.abs(bottom.point.y)<.008)
    assert(!top||top.point.y>3.6)
  }
  for(const dz of [-.74,-.53,0,.53,.74])for(const y of [.08,.5,1.081,1.63,2.06]){
    const q=first(area,-3.5,y,z+dz,1,0,0,5.05)
    assert(q.object.name==='开启侧门'+Math.sign(z)&&Math.abs(q.point.x-1.367)<.001)
  }
  const gaps=[]
  for(const dx of [0,.6,.9,1.17,1.28]){
    const width=[-1,1].map(s=>{
      let r=2.4
      for(const y of [.06,.41,.87,1.081,1.23,1.64,1.93,2.06]){
        const q=first(area,dx,y,z,0,0,s,r)
        if(q)r=q.distance
      }
      assert(r>.745)
      return round(r)
    })
    gaps.push([dx,...width])
  }
  return {centre:z,back:round(x),gaps}
}
// First daylight lamp of review.cjs with COMPOSITE=1 MILAN_LIGHT=1.
// Sample the relief and cast towards the sun. Ignore self-intersections
// within the bronze when looking for a blocking marble jamb.
function jambShadow(all){
  const sun=V(-.602720779,.706284257,.371335712).normalize().toArray()
  const area=all.filter(m=>m.box.min.z<5&&m.box.max.z>0)
  function blocked(y,z){
    const surface=first(area,-3,y,z,1,0,0,3)
    assert(surface&&surface.object.geometry.attributes.milanUv.getZ(surface.face.a)===DOOR)
    const hit=first(area,surface.point.x-.038,y,z,...sun,5)
    return !!hit&&hit.point.x<-.4
  }
  for(const y of [2.9,4.7,6.4]){
    assert(!blocked(y,1.32),'Unexpected occlusion at '+y)
    assert(blocked(y,1.81),'Lost south jamb shadow at '+y)
    assert(blocked(y,2.19),'Lost south jamb at '+y)
  }
}
// Local fixed-FOV walk at the height of a visitor. This samples the
// cathedral landing and square, without the city's crowds or equestrian
// statue. It is a lighting probe, not a replacement for city navigation.
function trajectory(){
  const views=[]
  function pose(id,d,z,y){
    const x=-d
    assert(!apronBlocked(x,z),id)
    const floor=apronAt(x,z)??piazzaRise(x,z)-1
    views.push([id,[x,1.63+floor,z],[-.262,y,0],58,0,[0,1,0]])
  }
  for(const d of [84,70,60,54,50,48,46,44,42,40,38,36,34,32,30,29,28,27,24,21,17,13,10]){
    pose('square'+d,d,0,4.8)
  }
  for(let i=0;i<=32;i++)pose('transition'+i,43-i/8,0,4.8)
  for(let i=-12;i<=12;i++)pose('across'+i,5.7,i/4,3.4)
  for(const d of [10,8,7,6,5,4,3,2.5,2,1.75,1.5]){
    pose('sill'+Math.round(d*100),d,0,1.75)
  }
  return views
}
if(process.argv.includes('--trajectory')){
  console.log(JSON.stringify(trajectory()))
}else{
  for(const lod of [0,1,2]){
    const all=scene(lod)
    console.log('LOD',lod,'x / half width north and south (m)',JSON.stringify(gates.map(z=>scan(all,z))))
    if(lod===2)jambShadow(all)
  }
  console.log('Lighting probe viewpoints',trajectory().length)
}
