import * as T from 'three'
import {visitors as yardVisitors} from '../prague/cihelna/courtVisitors.js'
import {guests} from '../prague/cihelna/seats.js'
import {crossingVisitors} from '../prague/roofline/queue.js'
import {mosteckaVisitors} from '../prague/roofline/walk19.js'
import {paths} from './routes.js'
import {casts} from './visitors.js'
import {resting} from './rest.js'
import {terracePatrons,summer} from '../prague/cupola/veranda.js'
import {schnellPatrons} from '../prague/mala/schnell.js'
import {wetMay} from '../prague/cupola/calendar.js'
import {towerVisitors} from '../prague/cupola/clockStreet.js'
import {pedestrians} from '../prague/cupola/innStreet.js'
import {patrons} from '../tyn/cafe.js'

const jacket=[0xffefde,0x42619a,0xe88742,0x922823,0x474a4b,0x29292a,0xcbd3e5,0xd8b15f,0x42857e,0x886280,0xbedab2].map(x=>new T.Color(x))
export async function crowd(prague,sites){
  const group=new T.Group(),actors=[]
  const origin=new T.Object3D(),test=new T.Vector3(),vp=new T.Matrix4(),clip=new T.Frustum()
  let seed=18476
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const solar={sun:{value:new T.Vector3()},opacity:{value:.4},field:{value:null},dark:{value:0}}
  const routes=paths(sites),stops=resting(sites).concat(patrons(prague.ground),schnellPatrons(prague.ground),terracePatrons(),pedestrians(prague.ground),towerVisitors(prague.walk),mosteckaVisitors(),crossingVisitors(prague.walk),guests(),yardVisitors())
  const max=routes.reduce((n,l)=>n+l.count,stops.length)
  const registry=await casts(max,solar)
  // The Mostecká summer atlas must not reshuffle the established cast
  // on any other day or location when more scans are added.
  const walkers=[...registry.values()].filter(a=>a.id<100&&a.stride>0).map(a=>a.id)
  const neutral=new T.Color(-1,-1,-1)
  const list=[...registry.values()].flatMap(v=>v.pair)
  for(const mesh of list)group.add(mesh,mesh.projected)
  
  let pavement=null
  for(const route of routes){
    const {line,count,width,speed,room,square}=route
    const gap=line.total/count
    let previous
    for(let i=0;i<count;i++){
      let kind
      do kind=walkers[Math.floor(rand()*walkers.length)]
      while(kind===previous&&walkers.length>1)
      previous=kind
      let color=jacket[Math.floor(rand()*jacket.length)].clone().multiplyScalar(1.25+rand()*.58)
      if(rand()<.465)color=neutral
      const scale=.975+.05*rand()
      actors.push({square,room,line,base:(i+rand()*.52)*gap,kind,color,side:(rand()-.5)*width,
        rate:speed,scale,offset:rand()*123,amplitude:Math.min(gap*.074,.57)})
      if(route.spacing?.[i]){
        const a=actors[actors.length-1]
        ;[a.base,a.side]=route.spacing[i]
      }
      if(route.formation){
        const a=actors[actors.length-1],pair=route.formation[i]
        if(pair){
          a.base=pair[0];a.side=pair[1]
          if(pair.length>2)a.color=new T.Color(pair[2]).multiplyScalar(1.4)
          a.amplitude=route.measured ? .032 : .087
          if(pair.length>3){
            const cast=registry.get(pair[3])
            if(!cast?.stride)throw Error('没有可用的步行动作 '+pair[3])
            a.kind=cast.id
            if(pair.length>4){
              // Both feet in the 2018 exposure are touching the road.
              // Match the stride here, keeping phase continuous elsewhere.
              const time=6.73
              a.amplitude=0
              a.offset=pair[4]-a.rate*time/(cast.stride*a.scale)
            }
          }
        }else{
          const n=count-route.formation.length
          a.base=11+(line.total-12)*(i-route.formation.length+.27*rand())/n
        }
      }
    }
  }
  for(const v of stops){
    if(registry.has(v.kind))actors.push({...v,color:v.coat!==undefined?new T.Color(v.coat).multiplyScalar(v.ink??1.39):neutral})
  }
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1.17,1.39).rotateX(-Math.PI/2),
    new T.ShaderMaterial({depthWrite:false,transparent:true,
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;void main(){vec2 p=2.*v-1.;gl_FragColor=vec4(.016,.011,.012,.41*exp(-dot(p,p)*4.8));}'}),max)
  shade.frustumCulled=false;shade.name='足下阴影';group.add(shade)
  function update(t,camera,original,light,indoor){
    camera.updateMatrixWorld()
    const room=indoor?.id||null
    solar.sun.value.copy(light.sunDir)
    solar.opacity.value=room?0:light.lightMix.x*.42+light.lightMix.y*.28
    solar.dark.value=room?0:light.lightMix.z+.15*light.lightMix.y
    // At long focal lengths even a visitor 10 m from the camera can fill
    // a large part of the frame. Keep the immediate sight line open.
    const narrow=T.MathUtils.smoothstep(16-camera.fov,0,12)
    const focus=Math.max(room?1.75:1.03,(1.22+narrow*2.09)/Math.tan(camera.fov*Math.PI/360))
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const mesh of list)mesh.count=0
    shade.count=0
    for(const a of actors){
      if(a.streetCircuit&&['brickWorks','brickGallery','brickDusk'].includes(camera.userData.calendar))continue
      if(a.brickSeat!=null&&camera.userData.calendar==='brickTour')continue
      if(a.room!==room||original&&a.square||a.outOfShot||a.summerSeat&&!summer(camera.userData.ridge))continue
      if(a.sceneDate&&camera.userData.calendar!==a.sceneDate)continue
      if(a.line?.omitOn&&camera.userData.calendar===a.line.omitOn)continue
      if(a.streetPlate&&camera.userData.ridge!==a.streetPlate)continue
      if(a.streetCafe&&!wetMay(camera.userData.ridge))continue
      const walked=a.stopped?0:t*a.rate+a.amplitude*Math.sin(.26*t+a.offset)
      const turn=a.line?.east&&(camera.userData.calendar==='e2'||camera.userData.calendar==='u0')
      const {x,z,dx,dz,metres}=a.stopped?a:turn?
        a.line.east.sample(a.base*a.line.east.total/a.line.total+walked,a.side):
        a.line.sample(a.base+walked,a.side)
      if((x-camera.position.x)**2+(z-camera.position.z)**2>340**2)continue
      const roofSlope=a.roofSlope??a.line?.slopeAt?.(z)
      const y=a.floorY??a.line?.roofAt?.(z)??(a.seated?a.y:room?indoor.ground(x,z):a.square?(a.square.y>25?a.square.y:pavement?.(x,z)??a.square.y):pavement?.(x,z)??prague.walk(x,z))
      test.set(x,y+.9,z)
      const range=test.distanceTo(camera.position)
      if(range>340||range<(a.seated?.69:focus)||
         clip.planes.some(p=>p.distanceToPoint(test)<-1.28))continue
      const model=registry.get(a.kind)
      const mesh=model.pair[range>48?1:0],i=mesh.count++,size=a.scale
      origin.rotation.y=a.stopped?a.yaw:Math.atan2(dx,dz)
      origin.scale.setScalar(size);origin.position.set(x,y+(a.seated?0:.012),z);origin.updateMatrix()
      mesh.setMatrixAt(i,origin.matrix)
      if(roofSlope!=null){
        // Only tilt the contact shadow. The upper body remains upright.
        origin.rotation.set(-Math.atan(roofSlope),origin.rotation.y,0,'XYZ')
        origin.updateMatrix()
        origin.rotation.x=0
      }
      shade.setMatrixAt(shade.count++,origin.matrix)
      const phase=a.stopped?(1/7.21)*t+a.offset:a.offset+(metres??walked)/(model.stride*size)
      const frames=a.stopped?48:32,start=a.stopped?32:0
      const u=((phase%1+1)%1)*frames,k=Math.floor(u)
      mesh.geometry.attributes.pose.setXYZ(i,start+k,start+(k+1)%frames,u-k)
      if(roofSlope!=null)mesh.geometry.attributes.slope.setXYZ(i,0,roofSlope,1)
      else if(!room&&!a.square&&!a.summerSeat&&range<155){
        const bx=prague.walk(x+.33,z)-prague.walk(x-.33,z)
        const bz=prague.walk(x,z+.33)-prague.walk(x,z-.33)
        mesh.geometry.attributes.slope.setXYZ(i,Math.abs(bx)<.12?bx/.66:0,Math.abs(bz)<.12?bz/.66:0,0)
      }else mesh.geometry.attributes.slope.setXYZ(i,0,0,0)
      mesh.geometry.attributes.coat.setXYZ(i,a.color.r,a.color.g,a.color.b)
      mesh.geometry.attributes.clothTone.setXYZ(i,a.shade??1,a.trousers??1,a.dye??.578)
    }
    for(const mesh of list){
      mesh.visible=mesh.count>0
      mesh.projected.visible=mesh.visible&&solar.opacity.value>.015
      mesh.projected.count=mesh.count
      if(mesh.visible){
        mesh.geometry.attributes.clothTone.needsUpdate=true
        mesh.instanceMatrix.needsUpdate=mesh.geometry.attributes.pose.needsUpdate=mesh.geometry.attributes.coat.needsUpdate=mesh.geometry.attributes.slope.needsUpdate=true
      }
    }
    shade.instanceMatrix.needsUpdate=true
  }
  return {group,actors,update,routes,registry,setGround(fn){pavement=fn},setLamps(field){solar.field.value=field}}
}
