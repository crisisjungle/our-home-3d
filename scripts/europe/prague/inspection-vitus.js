import * as T from 'three'
import {lens} from '../../../web/europe/lens.js'
import {interior} from '../../../web/europe/prague/vitus/index.js'

async function check(){
  const room=await interior()
  const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
  renderer.setPixelRatio(1)
  renderer.autoClear=false
  renderer.info.autoReset=false
  const scene=new T.Scene(),host=lens(renderer,false)
  scene.background=new T.Color(0x151311)
  scene.add(room.group)
  const cam=new T.PerspectiveCamera(53,16/9,.043,440)
  let faces=0,meshes=0,vertices=0
  room.group.traverse(o=>{
    if(o.isMesh){
      meshes++
      const g=o.geometry
      faces+=g.index.count/3
      vertices+=g.attributes.position.count
      for(const [key,a] of Object.entries(g.attributes)){
        if(!a.array.every(Number.isFinite))throw Error('Bad attribute '+o.name+': '+key)
      }
    }
  })
  const extra=[
    {name:'Yogendra Negi',eye:[15.197,1.709,.512],target:[96.95,15.80,-.504],fov:42.69,w:1100,h:734},
    {name:'Diego Delso · west',eye:[49.13,1.802,.305],target:[6,2.03,-.575],fov:83.34,w:960,h:798,shiftY:-294},
    {name:'Mucha',eye:[26.26,1.65,-13.04],target:[26.24,5.98,-20.1],fov:61,w:820,h:1120},
    {name:'Choir',eye:[88.96,2.28,10.23],target:[103.74,4.25,1.89],fov:54},
    {name:'Gallery',eye:[93,3,10.31],target:[79.88,4.9,11.55],fov:58},
    {name:'Crown',eye:[63,1.63,2.4],target:[98,25,.5],fov:49},
    {name:'Floor',eye:[22.47,1.63,.37],target:[26,.2,0],fov:64},
    {name:'Rose',eye:[34,1.63,.30],target:[5.99,23.93,0],fov:35},
    {name:'Wenceslas · east',eye:[60.31,1.91,20.67],target:[70,4.99,20.67],fov:72},
    {name:'Pulpit',eye:[64.77,1.63,-1.03],target:[70.38,3.5,-5.49],fov:55},
    {name:'Crossing',eye:[57.28,1.63,-.20],target:[61,5.38,-6.05],fov:62},
    {name:'Wenceslas · doorway',eye:[57.58,1.63,18.04],target:[68.3,2.16,18.54],fov:69},
    {name:'Wenceslas · floor',eye:[60.8,1.63,18.32],target:[63.39,-.18,19.78],fov:49},
  ]
  const poses=[...room.views,...extra]
  const checks=room.views.map(({eye:[x,y,z]})=>room.canWalk(x,z))
  const draw=(id,night=0)=>{
    const pose=typeof id==='number'?poses[id]:id
    const {eye,target,fov=53,w=1152,h=680,shiftY=0}=pose
    renderer.setSize(w,h)
    cam.clearViewOffset()
    cam.position.set(...eye)
    cam.up.set(0,1,0)
    cam.lookAt(...target)
    cam.aspect=w/h
    cam.fov=fov
    if(shiftY)cam.setViewOffset(w,h,0,shiftY,w,h)
    cam.updateProjectionMatrix()
    room.update(0,night,cam)
    renderer.info.reset()
    if(id<room.views.length)host.render(scene,cam,night,true)
    else {renderer.clear();renderer.render(scene,cam)}
    if(renderer.getContext().isContextLost())throw Error('Lost context')
    return {calls:renderer.info.render.calls,url:renderer.domElement.toDataURL('image/jpeg',.94)}
  }
  window.draw=draw
  window.check={reached:paths(room),indirect:room.group.userData.indirect,faces,meshes,vertices,checks,views:poses.map(x=>x.name)}
}
check().catch(e=>window.failure=e.stack||e.message)

// Prove that each viewpoint can be reached on foot from the western door.
// A spot may be valid in isolation while a missing doorway traps the user.
function paths(room) {
  const step=.25,w=482,h=225,z0=111,mark=new Int8Array(w*h),queue=new Int32Array(w*h)
  let r=0,n=0
  const add=i=>{
    if(mark[i])return
    const x=(i%w)*step,z=(Math.floor(i/w)-z0)*step
    if(!room.canWalk(x,z)){mark[i]=-1;return}
    mark[i]=1
    queue[n++]=i
  }
  add(w*z0+12)
  while(r<n){
    const i=queue[r++]
    for(const k of [i-1,i+1,i-w,i+w])add(k)
  }
  for(const view of room.views){
    const [x,,z]=view.eye
    if(mark[Math.round(x/step)+(Math.round(z/step)+z0)*w]!==1)throw Error('Disconnected '+view.name)
  }
  return n
}
