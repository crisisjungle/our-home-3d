// Identify the objects silhouetted over three terminal peaks on the same
// wide cameras used by west-gables-fit.py. Pass the generated --views file.
import {registered} from './flank/wide-view.mjs'
import {readFileSync} from 'node:fs'
import {DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector2} from 'three'
import {elements} from '../../../web/europe/milan/church.js'
import {locations} from '../../../web/europe/milan/spires.js'
const views=JSON.parse(readFileSync(process.argv[2],'utf8'))
const {templates,chunks}=elements(2)
const material=new MeshBasicMaterial({side:DoubleSide})
const meshes=[]
function add(name,geometry,matrix){
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const a=geometry.boundingBox.clone()
  if(matrix)a.applyMatrix4(matrix)
  if(a.max.y<32||a.min.y>80||a.min.x>43||a.min.z>37||a.max.z< -37)return
  const m=new Mesh(geometry,material)
  m.name=name
  if(matrix)m.matrixWorld.copy(matrix)
  meshes.push(m)
}
for(const [name,g] of chunks)add(name,g)
for(const [name,{geometry,matrices}] of templates)for(const m of matrices)add(name,geometry,m)
// Before the first-bay correction seven shots hit the two shaft profiles or
// their figures. Keep the exact screen coordinates to see what is now clear.
// west-needles-check.mjs separately projects the whole sampling columns.
// The last two points are controls on an unobstructed bay.
const sites=locations().filter(p=>p.id===59||p.id===86)
const samples=[
  ['Pe5',1321,760],['Pe5',1320,773],['Pe5',1323,806],
  ['Pa8',403,679],['Pa8',403,696],['Pa8',403,722],
  ['Pa8',1601,713],['Pa8',1605,719],['Pa8',1602,731],
  ['Pa8',584,599],['Pa8',583,612]
]
const ray=new Raycaster()
for(const current of [false,true])for(const [id,x,y] of samples){
  const view=views.find(q=>q[0]===id)
  const [,eye,target,fov,,up,dx,dy]=current?registered(view):view
  const h=id==='Pe5'?1440:2560
  const camera=new PerspectiveCamera(fov,1920/h,.1,198)
  if(dx||dy)camera.setViewOffset(1920,h,960*dx,h*.5*dy,1920,h)
  camera.position.set(...eye)
  camera.up.set(...up)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  ray.setFromCamera(new Vector2((x+.5)/960-1,1-(y+.5)*2/h),camera)
  const hit=ray.intersectObjects(meshes,false)[0]
  const site=sites.find(s=>hit&&Math.hypot(s.x-hit.point.x,s.z-hit.point.z)<.64)
  const part=site?(hit.point.y>site.tip-(site.id===59?1.62:1.40)?'statue':'stone'):''
  console.log(current?'registered':'archive',id,x,y,hit?.object.name||'clear',part,hit?.point.toArray().map(x=>x.toFixed(3))||'')
}
