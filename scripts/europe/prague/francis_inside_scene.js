import * as T from 'three'
import {interior} from '../../../web/europe/prague/francis/interior.js'
import controls from './francisInterior.json'
import {checkPlan} from './francis_inside_walk.js'

async function test(){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  const camera=new T.PerspectiveCamera(54,1,.043,440)
  const scene=new T.Scene()
  scene.background=new T.Color(0xf20ac7)
  const m=await interior()
  scene.add(m.group)
  scene.updateMatrixWorld(true)
  let tris=0,stars=0,texels=0
  const textures=new Set(),materials=new Set()
  m.group.traverse(mesh=>{
    if(!mesh.geometry)return
    const g=mesh.geometry
    tris+=g.index.count/3
    for(const a of ['position','uv','color']){
      if(g.getAttribute(a).array.some(n=>!Number.isFinite(n)))throw Error('Invalid attribute '+a+' '+mesh.name)
    }
    if(mesh.material.map)textures.add(mesh.material.map)
    materials.add(mesh.material)
  })
  for(const t of textures)texels+=t.image.width*t.image.height
  for(const key of ['x','z']){
    const low=key==='x'?.55:-8.73,hi=key==='x'?21.455:7.10
    for(let t=low;t<hi;t+=.026){
      const x=key==='x'?t:14.91,z=key==='z'?t:0
      if(!m.canWalk(x,z)||!Number.isFinite(m.ground(x,z)))throw Error('Blocked '+[x,z])
      stars++
    }
  }
  const poses={}
  m.views.forEach((pose,i)=>{
    if(!m.canWalk(pose.eye[0],pose.eye[2]))throw Error('View on furniture '+pose.name)
    poses['v'+(i+1)]=pose
  })
  for(const c of controls)poses[c.key]={...c,aspect:c.size[0]/c.size[1]}
  for(const [name,eye,target,fov,aspect]of[
    ['left',[13.21,1.57,2.77],[13.35,6.16,-9.4],54,1.5],
    ['right',[13.42,1.61,-2.58],[13.39,6.07,9.6],54,1.5],
    ['entry',[12.31,1.62,.14],[1.913,5.13,.08],62,1.5],
    ['threshold',[2.558,1.627,-.017],[0,1.667,.014],68,1.43],
    ['doorway',[.66,1.63,0],[12,2.67,0],72,1.63],
    ['west',[13.411,1.66,-7.974],[15.14,5.908,5.521],64,1.37],
    ['high',[15.13,11.45,.41],[19.62,2.672,-1.7],76,1.45],
    ['slab',[15.96,2.6,.151],[18.17,.003,.024],58,1.45],
    ['grille',[7.54,1.31,.092],[8.299,.003,.012],42,1.46],
    ['pew',[8.18,1.213,.092],[8.264,.517,1.373],66,1.46],
  ])poses[name]={eye,target,fov,aspect}
  window.capture=key=>{
    const night=key.startsWith('n'),pose=poses[night?key.slice(1):key]
    const {eye,target,up=[0,1,0],fov,aspect=1.669,offsetY=0}=pose
    renderer.setSize(Math.round(Math.min(1264,1336*aspect)),Math.round(Math.min(1336,1264/aspect)))
    camera.position.fromArray(eye)
    camera.up.fromArray(up)
    camera.lookAt(...target)
    camera.fov=fov
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9]=offsetY
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld(true)
    m.update(0,night?1:0)
    renderer.render(scene,camera)
    const gl=renderer.getContext()
    if(gl.isContextLost())throw Error('WebGL context lost')
    const {width,height}=renderer.domElement
    const rgba=new Uint8Array(width*height*4)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    let holes=0
    for(let p=0;p<rgba.length;p+=4){
      if(rgba[p]>237&&rgba[p+1]<15&&rgba[p+2]>194)holes++
    }
    if(holes)throw Error('Uncovered pixels '+key+' '+holes)
    let hits=0
    const ray=new T.Raycaster()
    for(const x of [-.96,-.5,0,.5,.96])for(const y of [-.96,-.5,0,.5,.96]){
      ray.setFromCamera({x,y},camera)
      if(ray.intersectObjects(m.group.children,true).length)hits++
    }
    return {url:renderer.domElement.toDataURL('image/jpeg',.938),hits}
  }
  window.release=()=>{
    m.group.traverse(mesh=>mesh.geometry?.dispose())
    for(const t of materials)t.dispose()
    for(const t of textures)t.dispose()
    renderer.dispose()
  }
  window.stats={id:m.id,indirect:m.group.userData.indirect,tris,texels,stars,cells:checkPlan(m),views:Object.keys(poses)}
}
test().catch(e=>window.failure=e.stack||String(e))
