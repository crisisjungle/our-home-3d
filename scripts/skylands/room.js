// Use the same house and removable exterior as the public viewer. The bay
// has its own near plane, so depth precision out at the falls stays intact.
import * as T from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {readHome} from '../../web/studio.js'

export async function windowSeat(r){
 const scene=new T.Scene(),archive=await (await fetch('/home')).blob()
 const {objects}=await readHome(scene,archive)
 const glass=new T.MeshBasicMaterial({color:0xffddaf,side:T.DoubleSide,transparent:true,opacity:.008,depthWrite:false})
 for(const item of objects)if(item){
    if(item.userData.role==='outside')item.visible=false
    if(/三联玻璃|外窗、矮墙|落地窗与插销/.test(item.name)){
      item.traverse(m=>{if(m.isMesh&&m.material?.name==='glass')m.material=glass})
    }
 }
 RectAreaLightUniformsLib.init()
 const day=new T.HemisphereLight(0x9ac3ff,0xd1926d,.7)
 scene.add(day)
 const lantern=objects.find(o=>o?.name?.includes('球形纸灯笼'))
 if(!lantern)throw Error('Expected the home lantern')
 const bulb=new T.PointLight(0xffbb73,2.42,5.65,1.88)
 bulb.position.copy(lantern.position)
 bulb.castShadow=true
 bulb.shadow.mapSize.set(1536,1536)
 Object.assign(bulb.shadow.camera,{near:.19,far:5.64})
 bulb.shadow.bias=-.00033;bulb.shadow.normalBias=.006;bulb.shadow.radius=7
 scene.add(bulb)
 r.shadowMap.type=T.PCFShadowMap
 r.shadowMap.autoUpdate=false
 let shadow=true
 const spill=new T.RectAreaLight(0xffdbb2,2.37,1.99,2.54)
 spill.position.set(3.68,1.49,5.28);spill.lookAt(3.72,1.3,1.03);scene.add(spill)
 const bounce=new T.RectAreaLight(0xffcc9c,1.32,2.31,2.15)
 bounce.position.set(3.57,1.45,.97);bounce.lookAt(3.62,1.58,5.26);scene.add(bounce)
 const eye=new T.PerspectiveCamera(53,16/9,.024,50)
 const dir=new T.Quaternion(),frame=new T.Quaternion(),Y=new T.Vector3(0,1,0)
 return {
  view(cam,s){
    const [x,y,z,a,b,c]=s.roomPose
    eye.position.set(x,y,z);eye.lookAt(a,b,c);eye.fov=s.fov
    dir.setFromAxisAngle(Y,s.f.yaw)
    const {pitch,roll}=s.f.motion
    frame.setFromEuler(new T.Euler(pitch,s.windowYaw*Math.PI/180,roll,'ZXY'))
    dir.multiply(frame)
    cam.quaternion.copy(eye.quaternion).premultiply(dir)
    cam.position.set(x-3.6,y+.68,z-1.83).applyQuaternion(dir).add(new T.Vector3(...s.pos))
    // A short patch of shade crosses the cabin as a cloud passes.
    const shade=s.canyon?.91+.18*Math.sin(6*s.u):1-.44*Math.exp(-((s.u-.45)**2)*19.)
    spill.color.set(s.canyon?0xbbe4ff:0xffd9af)
    spill.intensity=(s.canyon?3.35:2.75)*shade
    day.intensity=(s.canyon?.83:.64)*shade
  },
  draw(w,h,dx,dy,x,y){
    eye.translateX(x);eye.translateY(y)
    eye.setViewOffset(w,h,dx,dy,w,h);eye.updateMatrixWorld()
    r.clearDepth()
    r.shadowMap.enabled=true
    r.shadowMap.needsUpdate=shadow
    r.render(scene,eye)
    r.shadowMap.enabled=false;shadow=false
  }
 }
}
