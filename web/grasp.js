import {Vector3 as V, Quaternion as Q, MathUtils} from 'three'
import {Y} from './studio.js'

const {clamp}=MathUtils
const vec=arr=>new V().fromArray(arr)
const heading=v=>Math.atan2(v.x,-v.z)
const turn=a=>new Q().setFromAxisAngle(Y,a)

// Positions on props come from the exported model, in metres. Only the arm targets
// are expressed in the unscaled coordinates of the resident.
export function suspension(o){
  if(o.draped)return {kind:'fabric',angle:0}
  const info=o.userData.grip
  if(!info)return
  if(info.kind==='pole'){
    const low=vec(info.low),high=vec(info.high),shade=info.shade&&vec(info.shade)
    const arm=shade?shade.clone().sub(high):low.clone().sub(high)
    const dome=!shade&&o.name.includes('落地灯')
    // A leaning tool rests diagonally across the body, with the top to the right.
    const angle=dome?0:heading(arm)+(shade?0:1.34)
    return {kind:'pole',angle,low,high,shade,dome}
  }
  if(info.kind==='sling'){
    const hook=vec(info.hook)
    const vertical=hook.clone().sub(vec(info.base)).normalize()
    const level=new Q().setFromUnitVectors(vertical,Y)
    return {kind:'sling',hook,level,angle:heading(vec(info.front).sub(vec(info.base)).applyQuaternion(level))}
  }
}

// Rotating a hanging textile adjusts its landing orientation. Keep both hands
// attached to the hem, and keep the shade on the far side of the lamp post.
export function carryPose(load,yaw,scale,time){
  const {grasp:g,o,depth,spin}=load
  load.dropQ=turn(yaw+g.angle+spin)
  let angle=g.angle
  if(g.kind==='pole'&&g.shade)angle+=Math.sin(spin)*1.06
  if(g.kind==='sling')angle+=Math.sin(spin)*.86
  const q=turn(angle)
  let aim,grip
  const hand=v=>v.clone().divideScalar(scale).toArray()
  if(g.kind==='pole'){
    const {dome,shade}=g
    const tool=!dome&&!shade
    // Tilt the dome very slightly away from the face. The base is level again on release.
    if(dome)q.premultiply(new Q().setFromAxisAngle(new V(1,0,0),-.084))
    // Sweep the whole tool across the floor. Hand positions are evaluated on
    // the moving shaft below, so neither wrist leaves it during the stroke.
    const phase=tool&&load.sweepStart!=null?clamp((time-load.sweepStart)/1.04,0,1):0
    const cycle=Math.sin(phase*Math.PI*4)*Math.sin(phase*Math.PI)
    const mop=tool&&o.name.includes('拖把')
    if(tool)q.premultiply(turn(cycle*(mop?.09:.32)))
    const low=g.low.clone().applyQuaternion(q),high=g.high.clone().applyQuaternion(q)
    const y=o.extent.y*.5+(tool?.005-.004*Math.sin(phase*Math.PI):.051)
    const upper=Math.min((dome?1.271:1.184)*scale,y+high.y-(tool?.019:.036))
    const lower=upper-(dome?.118:tool?.123:.151)*scale
    const at=h=>low.clone().lerp(high,clamp((h-y-low.y)/(high.y-low.y),0,1))
    const mid=at((upper+lower)*.5)
    const reach=dome?clamp(.464+depth*.11,.462,.469):tool?clamp(.343+depth,.311,.35):clamp(.363+depth,.34,.394)
    aim=new V(-mid.x,y,-reach*scale-mid.z)
    if(tool){
      aim.x+=cycle*(mop?.035:.105)*scale
      if(mop)aim.z-=.05*cycle*scale
    }
    const left=at(lower).add(aim),right=at(upper).add(aim)
    left.x-=.017*scale
    right.x+=.017*scale
    left.z+=(dome?.031:.014)*scale
    right.z+=(dome?.031:.014)*scale
    if(dome){
      // Turn the shoulders and lamp together so the shade leaves the sightline free.
      const side=turn(-.533)
      for(const v of [aim,left,right])v.applyQuaternion(side)
      q.premultiply(side)
    }
    grip=[hand(left),hand(right)]
  }else if(g.kind==='sling'){
    q.multiply(g.level)
    const hook=g.hook.clone().applyQuaternion(q)
    const anchor=new V(.228*scale,Math.max(1.175*scale,hook.y+o.extent.y*.5+.044),-Math.max(.345,.368+depth)*scale)
    aim=anchor.clone().sub(hook)
    grip=[null,hand(anchor)]
  }else{
    const [l,r]=o.graspPoints
    const dist=clamp(.383+depth,.357,.416)*scale
    const level=clamp(o.extent.y+.151,1.129*scale,1.22*scale)
    aim=new V(0,level-Math.max(l.y,r.y),-dist-(l.z+r.z)*.5)
    aim.y=Math.max(o.extent.y*.5+.024,aim.y)
    grip=[hand(l.clone().add(aim)),hand(r.clone().add(aim))]
  }
  return {aim,grip,q:q.premultiply(turn(yaw))}
}

export function simplePose(o,size,back,depth,scale){
  const one=size.x<.11&&size.z<.13&&o.userData.kg<1.2
  let grip
  const reach=(.386+depth)*scale
  const distance=Math.max(.276*scale+back,reach+(one?0:back-.022))
  const y=clamp((one?1.243:1.085)*scale,size.y+.018,Math.max(size.y+.018,2.51-size.y))
  const side=one?.19:0
  const aim=new V(side*scale,y,-distance)
  if(one){
    const palm=Math.min(.105,size.x/scale+.017)
    grip=[null,[side+palm,y/scale,-(distance-.012)/scale]]
  }else{
    const w=clamp(size.x/scale+.013,.048,.241)
    const h=clamp((y-Math.min(.035,size.y*.3))/scale,.954,1.16)
    const z=-(distance-back+Math.min(.046,size.z*.72))/scale
    grip=[[-w,h,z],[w,h,z]]
  }
  return {aim,grip}
}
