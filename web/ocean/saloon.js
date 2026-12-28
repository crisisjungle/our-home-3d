import * as T from 'three'
import {readHome,p} from '../studio.js'

// The original apartment stays at its own scale. The sea behind its glazing
// is a second depth pass, so a medusa at 12 cm cannot intersect the furniture.
function bayWindow(scene){
  // Keep the sill, lamp, curtains and personal belongings. The window itself
  // retracts into the pressure hull, leaving a single large oval opening.
  const ring=new T.Group()
  ring.position.copy(p(5.79,1.91,1.46))
  ring.rotation.y=Math.PI*.5
  scene.add(ring)
  function corner(w,h,r){
    const shape=new T.Shape()
    shape.moveTo(-w+r,h)
    shape.lineTo(w-r,h);shape.quadraticCurveTo(w,h,w,h-r)
    shape.lineTo(w,-h+r);shape.quadraticCurveTo(w,-h,w-r,-h)
    shape.lineTo(-w+r,-h);shape.quadraticCurveTo(-w,-h,-w,-h+r)
    shape.lineTo(-w,h-r);shape.quadraticCurveTo(-w,h,-w+r,h)
    return shape
  }
  const paint=color=>new T.MeshPhongMaterial({color,shininess:41,specular:0x574936})
  const edge=(outer,inner,x,d,color)=>{
    outer.holes.push(inner)
    const mesh=new T.Mesh(new T.ExtrudeGeometry(outer,{bevelSegments:3,bevelSize:.008,bevelThickness:.01,depth:d}),paint(color))
    mesh.position.z=x;ring.add(mesh)
  }
  edge(corner(1.48,.94,.03),corner(1.303,.811,.27),-.265,.49,0xd0b591)
  edge(corner(1.422,.911,.29),corner(1.315,.812,.27),-.298,.048,0x096570)
  edge(corner(1.34,.838,.27),corner(1.304,.805,.27),-.322,.356,0xf8b752)
  edge(corner(1.319,.819,.27),corner(1.284,.785,.27),-.295,.137,0x153d49)
  const stud=new T.SphereGeometry(.016,12,8),mat=paint(0xffdf8f)
  for(const pt of corner(1.381,.871,.28).getSpacedPoints(35)){
    const bolt=new T.Mesh(stud,mat);bolt.position.set(pt.x,pt.y,-.312);ring.add(bolt)
  }
}

export async function saloon(archive){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.021,30)
  const {objects}=await readHome(scene,archive)
  for(const o of objects)if(o?.userData.role==='outside'||o?.name==='飘窗 · 三联玻璃与窗楣')o.visible=false
  bayWindow(scene)
  const key=new T.DirectionalLight(0xffe6c4,.49)
  key.position.set(5.4,6.3,-2.35)
  scene.add(key,new T.HemisphereLight(0xffecce,0xd1946b,1.14))
  for(const [x,y,h,i,color] of [[3.42,1.84,2.27,3.14,0xffb86a],[5.51,1.91,1.75,1.72,0x99f7ff],[3.83,-4.4,1.83,3.5,0x9ee7fc]]){
    const l=new T.PointLight(color,i,5,1.64);l.position.copy(p(x,y,h));scene.add(l)
  }
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate=false
  function draw(renderer,aspect,at=[4.36,1.91,1.48],az=0,el=-.032,fov=66){
    camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
    camera.position.copy(p(...at))
    camera.rotation.set(el,-Math.PI/2+az,0,'YXZ')
    const clear=renderer.autoClear
    renderer.autoClear=false;renderer.clearDepth()
    renderer.render(scene,camera)
    renderer.autoClear=clear
  }
  return {draw,scene,camera}
}
