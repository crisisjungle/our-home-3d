// Geometry half of roof-evidence.py. Test the actual cathedral, one uniform
// tier at a time. No frame synthesis, visibility flags or edited cameras.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Triangle,Vector3} from 'three'
import {wingY} from '../../../web/europe/milan/west-wings.js'
import {atticPoint} from '../../../web/europe/milan/attic-frame.js'
import {elements,sites} from '../../../web/europe/milan/church.js'

const {eye,marks,views}=JSON.parse(readFileSync(0,'utf8'))
const material=new MeshBasicMaterial({side:DoubleSide})
const ray=new Raycaster()
const origin=m=>new Vector3().setFromMatrixPosition(m.matrixWorld)
const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z)

function scene(level){
  const all=[]
  const add=(name,g,m)=>{
    if(!g.boundingBox)g.computeBoundingBox()
    const obj=new Mesh(g,material)
    obj.name=name
    if(m)obj.matrixWorld.copy(m)
    obj.bounds=g.boundingBox.clone().applyMatrix4(obj.matrixWorld)
    all.push(obj)
  }
  const {templates,chunks}=elements(level)
  for(const [key,g] of chunks)add(key,g)
  for(const [key,t] of templates)for(const m of t.matrices)add(key,t.geometry,m)
  return all
}

function sight(meshes,a,b){
  ray.set(a,b.clone().sub(a).normalize())
  return ray.intersectObjects(meshes.filter(m=>ray.ray.intersectsBox(m.bounds)),false)[0]
}

// Measure support on the intended object separately from the line of sight.
// The closest triangle may belong to another fold on the same carving.
function guard(meshes){
  const a=new Vector3(...atticPoint(eye))
  return marks.map(([name,statue,coords])=>{
    const p=new Vector3(...atticPoint(coords))
    const key=statue?'雕像 soldier watch':'飞扶壁龛盖 watch · Dfilm'
    const target=meshes.find(m=>m.name===key&&distance(origin(m),p.x,p.z)<.5)
    const g=target.geometry,idx=g.index.array,v=g.attributes.position
    const tri=new Triangle(),q=new Vector3()
    const local=p.clone().applyMatrix4(target.matrixWorld.clone().invert())
    let gap=Infinity
    for(let j=0;j<idx.length;j+=3){
      tri.setFromAttributeAndIndices(v,idx[j],idx[j+1],idx[j+2])
      tri.closestPointToPoint(local,q)
      gap=Math.min(gap,q.distanceTo(local))
    }
    const first=sight(meshes,a,p)
    return [name,gap*target.matrixWorld.getMaxScaleOnAxis(),first?.object===target,
      first?.object.name,first&&first.distance-a.distanceTo(p)]
  })
}

function measure(meshes,{view:[key,eye,aim,fov,,up,dx=0,dy=0],w,h,tips,windows}){
  const camera=new PerspectiveCamera(fov,w/h,.1,500)
  if(dx||dy)camera.setViewOffset(w,h,dx*w*.5,dy*h*.5,w,h)
  camera.position.set(...eye)
  camera.up.set(...up)
  camera.lookAt(...aim)
  camera.updateMatrixWorld()
  const project=p=>{
    const q=p.clone().project(camera)
    return [(1+q.x)*w/2,(1-q.y)*h/2]
  }
  // Highest vertex in the image of the isolated figure. An arm, the
  // halo or an attribute can project higher than the axis of the head.
  const crowns=tips.map(([x,y,z])=>{
    const figures=meshes.filter(m=>m.name.startsWith('雕像 ')&&distance(origin(m),x,z)<.001&&
      Math.abs(origin(m).y-y)<5)
    assert.equal(figures.length,1,key+' '+[x,y,z])
    const m=figures[0],v=m.geometry.attributes.position
    let top=[0,Infinity],point
    for(let i=0;i<v.count;i++){
      const p=new Vector3().fromBufferAttribute(v,i).applyMatrix4(m.matrixWorld)
      // The southern control is the Madonnina, not the separate staff
      // and lightning conductor which extend above the crown to 110.62 m.
      if(m.name==='雕像 mary open'&&distance(p,x,z)>.55)continue
      const q=project(p)
      if(q[1]<top[1]){top=q;point=p}
    }
    const first=sight(meshes,camera.position,point)
    const blocked=first&&first.object!==m&&first.distance<point.distanceTo(camera.position)-.001
    return [top,blocked?first.object.name:null]
  })
  // Sweep the section at mid-height, parallel to the front of each
  // hood. A sight line must clear all the stone behind the slit too.
  const slits=windows.flatMap(id=>[-1,1].map(s=>{
    const {x,z}=sites.find(p=>p.id===id)
    const point=(y,u=0)=>new Vector3(x-.447,wingY(y),z+.852*s+u)
    // Approach the underside of the actual head from below. LOD0 has
    // a slab, LOD1 and LOD2 have a moulded arch with a projecting edge.
    const stone=meshes.find(m=>m.name==='西面侧塔 '+id)
    const across=y=>sight([stone],new Vector3(x-2,wingY(y),z+.852*s),point(y))
    let lo=44.9,hi=45.26
    assert(!across(lo)&&across(hi))
    for(let j=0;j<15;j++){
      const y=(lo+hi)/2
      if(across(y))hi=y
      else lo=y
    }
    const n=41
    let through=0
    const others={}
    for(let i=0;i<n;i++){
      const hit=sight(meshes,camera.position,point(44.375,.316*((i+.5)/n-.5)))
      if(!hit)through++
      else if(hit.object!==stone){
        const p=origin(hit.object)
        const site=sites.find(s=>distance(p,s.x,s.z)<.001)
        const label=site?'G'+site.id:hit.object.name
        others[label]=(others[label]||0)+1
      }
    }
    const width=project(point(44.375,.158))[0]-project(point(44.375,-.158))[0]
    return [project(across(hi).point),width,width*through/n,others]
  }))
  return {key,crowns,slits}
}

function tier(level){
  const meshes=scene(level)
  return {guard:level===2?guard(meshes):null,views:views.map(v=>measure(meshes,v))}
}
console.log(JSON.stringify([0,1,2].map(tier)))
