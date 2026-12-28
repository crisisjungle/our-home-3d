import * as T from 'three'
import {lens} from '../../../web/europe/lens.js'
import {interior} from '../../../web/europe/prague/nicholas/index.js'

import registered from './nicholas_registered.json'
import {banks,bankOffset,stations,crossing,radius,apex,archHead} from '../../../web/europe/prague/nicholas/plan.js'

async function check(){
  if(bankOffset!==registered.movablePews.offsetMetres||stations.some((x,i)=>x!==registered.stations[i])||
     crossing!==registered.domeAxis||radius*2!==registered.internalDrumDiameter||
     apex!==registered.insideLantern||archHead!==registered.arch){
    throw Error('Check registered Nicholas dimensions against plan.js')
  }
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
    ...registered.views.slice(0,3).map(p=>({...p,w:p.frame[0],h:p.frame[1],name:p.id,roll:p.camera[6]})),
    {name:'Gallery view from 11:47',eye:[25.52,12.12,-7.71],target:[29.17,1.32,6.24],fov:66},
    {name:'Nave floor',eye:[28.33,1.6,-.14],target:[24.21,-.08,.1],fov:55},
    {name:'Upper arcade',eye:[24.91,1.76,-.41],target:[26.14,11.86,7.66],fov:61},
    {name:'Eastward tilt',eye:[6.1,1.55,.08],target:[38.7,18.4,.15],fov:36},
    {name:'Michael',eye:[32.39,1.6,-7.22],target:[37.13,4.84,-10.37],fov:59,w:860,h:1050},
    {name:'Organ return',eye:[21.31,1.6,4.98],target:[3.6,6.74,0],fov:61},
    {name:'Below the pulpit',eye:[32.92,1.61,-4.98],target:[37.98,4.47,-5.02],fov:71},
    {name:'Check left',eye:[24.73,1.6,-5.09],target:[20.82,3.12,-6.4],fov:69},
    {name:'Check right',eye:[24.73,1.6,5.09],target:[20.82,3.12,6.4],fov:69},
    {name:'West arches',eye:[6.13,1.61,.3],target:[9.435,4.62,-9.4],fov:66},
    {name:'Barbara',eye:[7.8,1.6,0],target:[5.16,4.39,-8.54],fov:66},
    {name:'Anne',eye:[8.47,1.65,4.34],target:[11.7,3.5,11.3],fov:66},
    {name:'Organ loft',eye:[29.02,1.61,-.3],target:[3.1,12.2,-.04],fov:45},
    ...registered.views.slice(3,4).map(p=>({...p,w:p.frame[0],h:p.frame[1],name:p.id,roll:p.camera[6]})),
    {name:'Candle tray',eye:[banks[0][0]-2.38,1.57,2.37],target:[banks[0][0]-.53,.94,2.51],fov:57},
    {name:'Altar runner',eye:[51.97,1.61,.02],target:[60.69,1.89,0],fov:38},
    {name:'Behind the gallery',eye:[7.8,1.59,-.5],target:[10.3,5.71,-6.31],fov:75},
    ...registered.views.slice(4).map(p=>({...p,w:p.frame[0],h:p.frame[1],name:p.id,roll:p.camera[6]})),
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
    if(pose.roll)cam.rotateZ(pose.roll)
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
  window.survey=()=>survey(renderer,scene,room)
  window.check={reached:paths(room),indirect:room.group.userData.indirect,faces,meshes,vertices,checks,views:poses.map(x=>x.name)}
}
check().catch(e=>window.failure=e.stack||e.message)

// Prove that each viewpoint can be reached on foot from the western door.
// A spot may be valid in isolation while a missing doorway traps the user.
function paths(room) {
  const step=.2,w=332,h=148,z0=74,mark=new Int8Array(w*h),queue=new Int32Array(w*h)
  let r=0,n=0
  const add=i=>{
    if(mark[i])return
    const x=(i%w)*step,z=(Math.floor(i/w)-z0)*step
    if(!room.canWalk(x,z)){mark[i]=-1;return}
    mark[i]=1
    queue[n++]=i
  }
  add(w*z0+48)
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

// A sealed interior should have no rays terminating on the background.
// Exclude perforated artwork and other alpha-tested cutouts. A blocked
// sample is counted only when actual solid geometry stands behind them.
function survey(renderer,scene,room) {
  const n=96
  const target=new T.WebGLRenderTarget(n,n)
  const cam=new T.PerspectiveCamera(90,1,.042,128)
  const override=new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffffff})
  const pixels=new Uint8Array(n*n*4)
  const skip=room.group.children.filter(x=>x.isMesh&&x.material.alphaTest)
  const previous=scene.background
  scene.background=new T.Color(0)
  scene.overrideMaterial=override
  for(const mesh of skip)mesh.visible=false
  const checks=[...room.views.map(p=>p.eye),[11.5,1.59,4.49],[17.31,1.59,7.64],
    [30.71,1.59,.44],[42.58,1.59,-4.67],[50.84,1.59,-8.46],[52.51,1.63,8.54],
    [6.18,1.62,4.83],[8.93,1.61,-4.91],[10.05,1.64,4.72],[8.4,1.56,.16]]
  const lost=[]
  let total=0,holes=0
  renderer.setRenderTarget(target)
  for(const eye of checks){
    cam.position.set(...eye)
    if(!room.canWalk(eye[0],eye[2]))throw Error('Invalid survey point '+eye)
    for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
      cam.up.set(0,d[1]?0:1,d[1]?-1:0)
      cam.lookAt(...d.map((v,i)=>v+eye[i]))
      renderer.clear()
      renderer.render(scene,cam)
      renderer.readRenderTargetPixels(target,0,0,n,n,pixels)
      let bad=0
      for(let i=0;i<n*n;i++){
        if(pixels[4*i])continue
        bad++
        if(bad%19===1){
          const ray=new T.Vector3((i%n+.5)*2/n-1,(Math.floor(i/n)+.5)*2/n-1,.5)
          ray.unproject(cam).sub(cam.position).normalize()
          lost.push([eye,ray.toArray().map(v=>+v.toFixed(6))])
        }
      }
      holes+=bad
      total+=n*n
    }
  }
  renderer.setRenderTarget(null)
  target.dispose()
  override.dispose()
  scene.overrideMaterial=null
  scene.background=previous
  for(const mesh of skip)mesh.visible=true
  return {total,holes,lost}
}
