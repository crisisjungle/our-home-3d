import {MathUtils, Vector3, Quaternion, Matrix4} from 'three'

const {smoothstep:smooth,lerp}=MathUtils
const {max,min,atan,tan,PI}=Math
const rad=PI/180

// Depth interval, transit weight, label, helm bearing and pitch. The
// last four fields are a subject, an eye point, field of view and drift in
// metres. They belong to the open water populations, not the station set.
// Keep the eye near the bow for a school and glide to the side for macro.
export const crossings=[
  [38,45,1090,'座头鲸母子',-.14,-.07, [13,-42.91,-198],[4,-41.2,-180.8],52,4],
  [78,98,1040,'斑纹鳐与银鱼群',.22,-.42, [-4.5,-90.5,-290],[-2.9,-88.4,-286],56,-2.7],
  [269,298,915,'血腹栉水母',.35,-.8, [-17.28,-284.86,-504.1],[-16.63,-283.84,-502.95],48,-1.56],
  [596,606,1020,'管眼鱼',.66,-.36, [19.4,-600.99,-723.5],[19.51,-600.96,-723.31],42,-.12],
  [690,704,834,'红色盔水母',.16,-.78, [14.4,-697.73,-786.4],[15.3,-697.43,-784.54],46,1.52],
  [980,1015,990,'管水母螺旋',.83,-.68, [18.4,-1006,-1013],[26.4,-996,-1009],51,7.3],
  [2120,2175,1130,'巨型幻影水母',.93,-.74, [10.6,-2156,-1839],[15.6,-2150,-1834.5],54,-5.7],
  [2871,2906,1290,'热泉烟囱',.45,-.95, [-5,-2897.4,-2527],[1.2,-2894.1,-2520.7],49,4.2],
  [3962,3972,1320,'海猪群落',.75,-.96, [16.6,-3981.14,-4298.15],[16.97,-3980.81,-4297.64],45,-.36],
  [4939,4975,1040,'玻璃海绵林',.63,-.98, [-40.29,-4961.59,-6814.2],[-38.33,-4960.63,-6813.48],49,1.91],
  [5901,5917,1110,'深渊坡脚 · 大耳章鱼',.66,-1.05, [9.07,-5916.66,-7504],[9.36,-5916.58,-7503.61],45,.24],
  [6932,6949,1070,'海沟内壁 · 大耳章鱼',.66,-1.02, [7.97,-6956.27,-7974],[8.31,-6956.14,-7973.79],45,-.32],
  [8010,8028,1530,'沟壁鱼群',.92,-.71, [14.44,-8022.32,-8618.94],[15.04,-8022.13,-8618.25],50,-.54]
]
export function crossingAt(depth){
  for(const band of crossings)if(depth>=band[0]&&depth<=band[1])return band
}

// The boom follows the live position in both directions. It can't reach
// from a different canyon or engage just because the same depth is crossed.
// Steering and looking around release the view without moving the sub.
export function passView(world){
  const eye=new Vector3(),aim=new Vector3(),across=new Vector3(),axis=new Vector3()
  const orientation=new Quaternion(),matrix=new Matrix4(),up=new Vector3(0,1,0)
  let band,travel=0,strength=0,watch=false
  function reset(){band=null;strength=0;watch=false}
  function glance(next,u){
    if(next!==band)reset()
    watch=true;band=next;travel=u
  }
  function apply(camera,position,zoom,dt){
    if(!band)return
    const guided=watch
    if(!guided&&dt)strength=max(0,strength-1.83*dt)
    watch=false
    const [,,,,,,centre,point,angle,span]=band
    aim.fromArray(centre)
    eye.fromArray(point)
    const range=eye.distanceTo(position)
    if(range>38){reset();return}
    const u=travel
    if(guided&&dt){
      const f=smooth(u,.01,.36)*(1-smooth(u,.64,.99))
      strength=MathUtils.clamp(f*(1-smooth(range,22,36)),strength-1.83*dt,strength+2.15*dt)
    }
    if(strength<.0001)return
    // Slide across the animal while the vehicle advances. At full reach
    // the small arc keeps the subject in focus as fins and tentacles move.
    axis.subVectors(eye,aim)
    across.crossVectors(up,axis).normalize()
    eye.addScaledVector(across,span*(u-.5))
    eye.y=max(eye.y,world.floor(eye.x,eye.z)+.072)
    orientation.setFromRotationMatrix(matrix.lookAt(eye,aim,up))
    const k=strength
    // Swing the boom wide of the hull, including the return journey.
    camera.position.lerp(eye,k)
    camera.position.addScaledVector(across,-6.3*k*(1-k))
    camera.position.y+=4.3*k*(1-k)
    camera.position.y=max(camera.position.y,world.floor(camera.position.x,camera.position.z)+.072)
    camera.quaternion.slerp(orientation,k)
    const wide=max(1,1.04/camera.aspect)
    const lens=min(114,2*atan(tan(angle*rad*.5)*wide/zoom)/rad)
    camera.fov=lerp(camera.fov,lens,k)
    camera.near=lerp(camera.near,.0014,k)
  }
  return {reset,glance,apply}
}
