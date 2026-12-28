import {Vector3,Quaternion,Euler,MathUtils} from 'three'
import {breach} from './breach.js'
import {forms} from './bodies.js'
import {runoff} from './whale-water.js'

const {smoothstep:smooth,lerp}=MathUtils
const {PI}=Math
// Use the swimming calf already beside the mother. Give it the same
// physics, flukes and live surface waves as the playable animal for one
// breach. The observation lens is independent of the pilot's coordinates.
export function whaleWatch(world,pilot,reduce,scene){
  const area=world.patches[7],{pod,root}=area
  const {calf,calfTime,flukes}=pod
  const body={form:forms.find(f=>f.id==='whale')}
  const p=new Vector3(),v=new Vector3(),natural=new Vector3(),eye=new Vector3()
  const subject=new Vector3(),direction=new Quaternion()
  const turn=new Quaternion(),rot=new Euler(0,0,0,'YXZ')
  const axis=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),PI/2)
  const ride=breach(world,body,p,v,reduce)
  let age=-1,yaw=0,homeAt=Infinity,userLook=false,view,drops
  function start(){
    drops?.hide()
    age=0;homeAt=Infinity;ride.reset();userLook=false
    view=pilot.angles
  }
  function update(dt,time,camera,aspect,watching){
    if(age<0)return
    if(!root.visible||!watching||dt>3){age=-1;drops?.hide();return}
    age+=dt
    const [x,y]=pilot.angles
    if(Math.abs(x-view[0])+Math.abs(y-view[1])>.024)userLook=true
    const launch=1.58
    if(age<launch)return
    natural.copy(calf.position).add(root.position)
    if(!ride.state.manual){
      p.copy(natural);v.set(0,.42,0)
      yaw=pod.whale.rotation.y-PI/2
      ride.state.strokeTime=calfTime.value
    }
    if(!Number.isFinite(homeAt)){
      ride.drive(dt,time-dt,{rise:1,lateral:0,surge:.15,fast:false,yaw,pitch:0})
      if(age>launch+.87&&!ride.active)homeAt=age
    }
    const state=ride.state
    const back=smooth(age,homeAt,homeAt+3.2)
    if(back>=1){age=-1;drops?.hide();return}
    const follow=smooth(age,launch,launch+.43)*(1-back)
    turn.setFromEuler(rot.set(state.pitch,state.yaw,state.bank)).multiply(axis)
    calf.quaternion.slerp(turn,follow)
    // After the dive, swim down in an arc to rejoin the wandering pair.
    if(back>0){
      p.addScaledVector(v,dt*(1-back))
      v.multiplyScalar(Math.exp(-dt*2.4))
    }
    calf.position.lerp(p.sub(root.position),follow)
    p.add(root.position)
    calfTime.value=lerp(calfTime.value,state.strokeTime+Math.max(0,age-homeAt)*1.22,follow)
    flukes.value.set(lerp(1,state.stroke,follow),state.curl*follow,state.flare*follow,state.air)
    if(ride.active){
      drops??=runoff(scene)
      drops.update(calf,dt,calfTime.value,flukes.value)
    }else drops?.hide()
    if(userLook)return
    const k=smooth(age,launch,launch+.95)*(1-smooth(age,homeAt,homeAt+2.71))
    if(!k)return
    eye.copy(camera.position);turn.copy(camera.quaternion)
    const fov=camera.fov
    ride.camera(camera,aspect,{chase:true,yaw,pitch:0,zoom:pilot.distance,dt})
    camera.position.lerp(eye,1-k);camera.quaternion.slerp(turn,1-k)
    const lift=smooth(age,launch,launch+.4)*(1-smooth(age,launch+.76,launch+1.25))
    if(lift>0){
      // The calf accelerates upward before the following eye catches up.
      // Lead with its shoulders to keep the rostrum inside the frame.
      direction.copy(camera.quaternion)
      subject.copy(calf.position).add(root.position)
      subject.y+=.56
      camera.lookAt(subject)
      camera.quaternion.slerp(direction,1-lift)
    }
    camera.fov=lerp(fov,camera.fov,k)+4.5*lift
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  return {start,update,get airborne(){return age>=0&&ride.active?calf:null},get phase(){return age<0?'swim':ride.state.phase}}
}
