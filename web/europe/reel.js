// One film frame maps to the shot's centre-of-exposure instant.
// Both the film recorder and the interactive viewer use these transforms.
import {cuts,duration} from '../../scripts/europe/itinerary.cjs'

export function atFrame(n){
  if(!Number.isSafeInteger(n)||n<0||n>=24*duration)return null
  const time=(n+.5)/24
  const shot=cuts.find(c=>time<c.start+c.seconds)
  return {shot,u:(time-shot.start)/shot.seconds,time}
}

export function cameraRig(camera,c,lens=camera.fov){
  if(c.eye){
    camera.position.fromArray(c.eye)
    camera.up.fromArray(c.up||[0,1,0])
    camera.lookAt(...c.target)
    camera.up.set(0,1,0)
  }
  const base=camera.position.clone(),start=camera.quaternion.clone()
  const right=base.clone().set(1,0,0).applyQuaternion(start)
  const facing=camera.getWorldDirection(base.clone())
  const fov=c.fov??lens
  const [x=0,y=0,z=0,pan=0,tilt=0,roll=0,zoom=0]=c.travel
  function slide(u){
    const a=.73*u+.27*u*u*(3-2*u)-.5,d=a*Math.PI/180
    camera.position.copy(base).addScaledVector(right,x*a).addScaledVector(facing,z*a)
    camera.position.y+=y*a
    camera.quaternion.copy(start)
    camera.rotateY(pan*d);camera.rotateX(tilt*d);camera.rotateZ(roll*d)
    camera.fov=fov+zoom*a
    return camera.fov
  }
  return {base,right,facing,fov,slide}
}
