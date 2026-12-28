import * as T from 'three'
import {createPrague} from '../../../web/europe/prague/index.js'
import {prepareSlopes,roofing} from '../../../web/europe/fabric/index.js'
import {statues} from '../../../web/europe/statuary/index.js'
import {maskSalvator,salvator} from '../../../web/europe/salvator/index.js'
import {plan,xyz} from '../../../web/europe/prague/francis/frame.js'
import {named,viewpoint,itinerary} from '../../../web/europe/journeys.js'
import {mosteckaAt,mosteckaSeconds} from '../../../web/europe/prague/mostecka/path.js'

const shot=(eye,target,fov=54,aspect=1.64)=>({eye,target,fov,aspect})
function transit(city){
  let gates=0,headroom=Infinity,flight=0,low=Infinity,street=0,rise=0
  for(const active of [true,false]){
    city.setOriginal(active)
    for(const u of [-2.9,0,2.9]){
      for(let i=0;i<=180;i++){
        const t=i/180,x=145.05+11.275*t-.264*u,z=35.05+3.10*t+.965*u
        const height=city.walk(x,z),deck=city.approach(x,z)
        if(deck==null||!(Math.abs(height-deck)<.04))throw Error('Blocked underpass '+[x,z,deck,height])
        headroom=Math.min(headroom,16.951-height-1.63)
        gates++
      }
    }
  }
  const check=pose=>{
    if(![...pose.eye,...pose.target,pose.fov].every(Number.isFinite))throw Error('Broken camera '+pose.label)
    return pose
  }
  const route=itinerary({surface:city.height})
  for(let t=route.startAt('bridge');t<route.startAt('mala')+.001;t+=.1){
    const [x,y,z]=check(route.sample(t)).eye
    const clearance=y-city.height(x,z)
    low=Math.min(low,clearance)
    if(clearance<-.001)throw Error('Flight below roof '+[x,y,z,clearance])
    flight++
  }
  let last
  for(let i=0;i<=20*mosteckaSeconds;i++){
    const pose=check(mosteckaAt(i/20,city.walk))
    const y=pose.eye[1]
    if(last!==undefined)rise=Math.max(rise,Math.abs(last-y))
    last=y
    street++
  }
  if(!(headroom>2.8&&rise<.195))throw Error('Access profile '+[headroom,rise])
  return {gates,headroom,flight,low,street,rise}
}
function read(city){
  let chapel
  city.group.traverse(m=>{if(m.userData.francis)chapel=m})
  if(!chapel)throw Error('Missing Francis')
  let steps=0,peak=0
  const id=chapel.userData.francis.id
  const probe=(x,z)=>{
    const info=city.lookup(x,z)
    if(info.id!==id||!Number.isFinite(info.y))throw Error('Unexpected ID '+[x,z,info.id])
    return info.y
  }
  for(const active of [true,false]){
    city.setOriginal(active)
    for(const u of [-.51,.31,1.18]){
      let last=0
      for(let i=0;i<481;i++){
        const d=3.942-.01*i
        const [x,z]=plan(u,d),y=city.walk(x,z)
        const h=city.approach(x,z)
        const yMax=probe(x,z)
        if(h==null||Math.abs(h-y)>.001||!(y>7.9&&y<9.04)||yMax<y-.01)throw Error('Blocked staircase '+[x,z,h,y,yMax])
        if(last&&Math.abs(y-last)>.199)throw Error('Discontinuity '+[last,y])
        steps++
        last=y
      }
    }
    peak=probe(...plan(.226,-14.883))
  }
  let texels=0
  const textures=new Set()
  chapel.traverse(m=>{
    if(!m.isMesh)return
    const b=m.geometry.attributes.position.array
    if(!b.every(Number.isFinite))throw Error(m.name+' contains a non-finite point')
    if(m.material.map)textures.add(m.material.map)
    if(m.userData.municipalId!==id)throw Error('Missing owner of '+m.name)
  })
  for(const t of textures)texels+=t.image.width*t.image.height
  return {...chapel.userData.francis,texels,peak,stations:steps,...transit(city)}
}

async function inspect(){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.076,4900)
  const sun=new T.DirectionalLight(0xfff3dd,2.46)
  sun.position.set(286,433,176)
  const ambient=new T.HemisphereLight(0xfefeff,0xb19781,1.72)
  const city=await createPrague({prepare:prepareSlopes,maskFacades:maskSalvator})
  const roof=await roofing(city)
  const artwork=await statues(city)
  const church=await salvator(city)
  scene.add(artwork.group,church.group)
  const water=new T.Mesh(city.waterGeometry,new T.MeshBasicMaterial({color:0x476783,side:T.DoubleSide}))
  scene.add(sun,ambient,city.group,water)
  // Leave only optical control coordinates in the scratch directory.
  // The heads lie on the measured parapets; the MHMP registry records
  // approximate plan positions of the poles on each side of the bridge.
  window.bridgeLampHeads=city.lamps.map(({x,y,z})=>[x,y+3.04,z])
  window.stats=read(city)
  const poses={
    gateWest:shot([165.33,11.632,40.54],[145.071,15.103,35.05],48,1.50),
    gateEast:shot([134.25,13.367,33.057],[155.75,14.12,37.913],48,1.63),
    gateInside:shot([149.596,12.967,36.318],[158.852,13.977,38.95],67,1.68),
    gateReverse:shot([152.734,12.714,37.18],[144.302,13.328,34.91],64,1.68),
    street:shot(xyz(.39,9.43,23.1),xyz(.29,19.18,-1),69,.873),
    entrance:shot(xyz(.21,9.38,10.39),xyz(.27,11.17,-1.14),46,1.36),
    gate:shot(xyz(.23,10.38,4.37),xyz(.29,11.42,-1.04),60,1.01),
    overhead:shot(xyz(.41,18.57,2.91),xyz(.41,8.25,1.79),41),
    steps:shot(xyz(-4.1,9.45,6.45),xyz(.52,8.218,1.59),50),
    aisle:shot(xyz(-6.59,9.36,8.02),xyz(-4.53,14.31,-.91),54,.9),
    niches:shot(xyz(.93,16.448,3.89),xyz(.25,16.782,-1),43,1.13),
    west:shot(xyz(-14.48,9.132,5.48),xyz(-8.99,16.382,-2.31),79,.934),
    east:shot(xyz(16.283,9.254,7.115),xyz(9.512,16.786,-3.262),75,.963),
    return:shot(xyz(16.534,9.718,3.81),xyz(12.015,13.242,-14.21),67),
    pillar:shot(xyz(14.61,9.623,2.052),xyz(10.09,11.206,-2.02),52,1.04),
    cornice:shot(xyz(-1.78,20.055,10.64),xyz(.31,22.8,-.96),46),
    angel:shot(xyz(-1.33,28.14,5.1),xyz(.263,29.157,-1.48),38),
    crown:shot(xyz(3.322,33.381,16.05),xyz(.161,29.875,-3.235),52),
    drum:shot(xyz(5.07,32.912,.64),xyz(-.65,32.81,-6.688),63),
    dome:shot(xyz(18.91,41.22,4.987),xyz(.23,39.712,-14.859),50),
    lantern:shot(xyz(5.37,48.31,-5.717),xyz(.23,48.026,-14.859),46),
    roof:shot(xyz(7.102,62.613,-18.474),xyz(.226,32.513,-14.918),69),
    back:shot(xyz(-17.112,41.423,-39.348),xyz(.21,37.729,-15.79),55),
    square:shot([162.419,9.153,37.591],xyz(-2.919,18.23,-1.97),65),
  }
  for(const [key,label] of [['eastFront','东塔门前'],['eastTunnel','穿过东塔'],['crossSquare','十字军广场回望']]){
    const i=named.bridge.views.findIndex(v=>v.label===label)
    poses[key]=viewpoint({byId:{},ground:city.walk},'bridge',i)
  }
  window.register=views=>{
    Object.assign(poses,views)
    return [...Object.keys(poses),'n126','nstreet','nentrance','ndome','nsquare']
  }
  window.capture=key=>{
    const night=key.startsWith('n')&&poses[key]===undefined
    const {eye,target,up,fov,aspect=1.48}=poses[night?key.slice(1):key]
    renderer.setSize(Math.round(Math.min(1200,1320*aspect)),Math.round(Math.min(1320,1200/aspect)))
    camera.position.set(...eye)
    camera.up.set(...(up||[0,1,0]))
    camera.lookAt(...target)
    camera.fov=fov
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    sun.intensity=night?.13:2.46
    ambient.intensity=night?.22:1.72
    scene.background=new T.Color(night?0x091834:0xc2e0ed)
    scene.fog=new T.FogExp2(night?0x121c3c:0xf3ece1,night?.00072:.00065)
    city.update(0,night?1:0,camera)
    roof(camera)
    artwork.update(0,night?1:0,camera)
    church.update(night?1:0,camera)
    renderer.render(scene,camera)
    if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
    const info=city.lookup(eye[0],eye[2])
    const ray=new T.Raycaster(camera.position,camera.getWorldDirection(new T.Vector3()),0,150)
    const hit=ray.intersectObject(city.group,true).find(h=>h.object.visible&&h.object.isMesh)
    return {url:renderer.domElement.toDataURL('image/jpeg',.932),
      at:[info.id,+info.y.toFixed(2)],near:hit?[hit.object.name,+hit.distance.toFixed(2)]:null}
  }
  window.release=()=>{church.dispose();city.dispose();water.material.dispose();renderer.dispose()}
}
inspect().catch(e=>window.failure=e.stack||e.message)
