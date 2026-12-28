import {MathUtils,Vector3} from 'three'
import {origin,base} from './scene.js'
import {draft} from '../airship/pilot.js'
import {flightRadius as maxRadius} from './mooring.js'

const {clamp,damp}=MathUtils
// The south-western ridge reaches 995.5 m in the national grid.
const ceiling=1150-base
const axis=new Vector3(0,1,0),centre=new Vector3(2.7,10.3,-.5)
const rim=[]
for(const radius of [5.4,10.1])for(let k=0;k<20;k++)
  rim.push([Math.sin(k*Math.PI/10)*radius,Math.cos(k*Math.PI/10)*radius])
// Seconds, east, north, floor ASL, unwrapped balcony bearing in degrees.
// The wind carries the house sideways along the bay while the balcony follows
// the mountain. The same camera remains free to orbit, even during a tour.
const coast=[
  [0,-origin.x,origin.z,base,0],[6,37,-33,31,0],[11,103,-8,39,3],
  [18,280,140,54,-2],[29,658,492,76,-21],[44,1049,1110,141,-61],
  [57,1140,1760,189,-98],[75,718,2545,310,-147],[89,120,2700,392,-188],
  [105,-558,2210,334,-232],[119,-762,1447,197,-278],[135,-534,710,114,-314],
  [149,-167,227,74,-339],[157,34,55,46,-350],[163,67,-25,34,-358],
  [167.8,54,-32,31,-359],
  [172,-origin.x,origin.z,base,-360]
]
// The second itinerary follows the stream back to the bridge then crosses
// the summit from south to north. Final column is extra down-pitch in radians.
const summit=[
  [0,-origin.x,origin.z,base,0,0],[5,57,-28,29,-13,.39],[9,96,4,24,-64,.34],
  [14,107,29,11,-104,.23],[18,96,24,8,-109,.218],
  // Climb before the rim meets the high spur beside the lower jet.
  [22,74,19,14.25,-108,.254],[26,51,17,18.9,-98,.31],[31,21,13,29,-94,.30],
  [36,-9,10,34,-49,.36],[41,-47,38,43,2,.0],[48,-6,247,68,13,.0],
  // Linger over the wide turf shelf at the measured oblique viewpoint
  // before turning across the spine. All pilot overrides stay active.
  [56,125,618,172,12,.046],[63,281,965,331,2,.207],
  [66,306,1081,393,-1,.293],[69,300,1157,429,-4,.276],
  [72,263,1284,469,-4,.283],[76,239,1453,497,-2,.432],
  [80,227,1688,500,17,.51],[87,305,2032,473,81,.49],
  [95,672,2128,357,167,.39],[104,1085,1803,271,231,.25],
  [115,1210,1264,192,281,.12],[128,868,630,103,321,.05],
  [140,405,165,52,352,.035],[150,97,2,37,360,.024],
  [158,-origin.x,origin.z,base,360,0]
]
// A slow pass over the summer cottages. The front of the house follows
// the yard, then the river. Both the balcony and exterior stay steerable.
const pasture=[
  [0,-origin.x,origin.z,base,0,0],[5,54,-24,31,-18,.22],[10,64,42,36,-14,.26],
  [17,21,170,58,16,.018],[23,-46,230,86,17,-.02],
  [29,-134,335,70,17,.074],[35,-175,469,47,24,.136],
  [40,-159,547,32,31,.192],[46,-129,595,28.8,30,.158],
  [52,-102,614,31,16,.198],[58,-68,627,35,-18,.276],
  [64,-13,663,49,-74,.29],[69,34,635,60,-114,.318],
  [76,51,496,65,-155,.206],[82,65,299,57,-173,.142],
  [87,100,134,39,-163,.192],[92,109,42,19,-125,.215],
  [96,94,12,12,-95,.234],[101,61,-14,25,-57,.281],
  [106,30,-36,30,-12,.123],[110,-origin.x,origin.z,base,0,0]
]
export const routes={coast,summit,pasture}
export function sampleTour(time,route=coast){
  const t=clamp(time,0,route.at(-1)[0])
  let i=1
  while(i<route.length-1&&t>route[i][0])i++
  const a=route[i-2]||route[0],b=route[i-1],c=route[i],d=route[i+1]||c
  const dt=c[0]-b[0],u=(t-b[0])/dt
  return [1,2,3,4,5].map(k=>{
    if(k===5&&route===coast)return .108*MathUtils.smoothstep(time,18,67)*(1-MathUtils.smoothstep(time,120,162))
    const start=a===b?0:dt*(c[k]-a[k])/(c[0]-a[0])
    const end=d===c?0:dt*(d[k]-b[k])/(d[0]-b[0])
    return b[k]+(c[k]-b[k])*u*u*(3-2*u)+start*u*(1-u)**2-end*(1-u)*u*u
  })
}
export function pilot(f,outside){
  const offset=new Vector3()
  let level=0,elapsed=0,touring=false,approach=null,boost=false,cameraHeading=0
  let route=coast,duration=route.at(-1)[0],dip=0,bridge=0,resume=0,arrival=0
  // Collision with the entire hull, including corners, not just the centre.
  function ground(x,z){
    let h=outside.heightAt(x,z)
    for(const [dx,dz] of rim)h=Math.max(h,outside.heightAt(x+dx,z+dz))
    return h
  }
  function reset(){
    Object.assign(f,{turn:0,tilt:.164,orbit:Math.PI-.466,zoom:1,v:0,speed:0,balloons:21})
    level=Math.max(f.alt,11)
    cameraHeading=f.yaw
    elapsed=0;touring=false;approach=null;boost=false;dip=bridge=resume=arrival=0
  }
  function manual(){
    if(!touring)return
    touring=false;approach=null
    level=f.alt;f.v=0;f.speed=0
  }
  function changeAltitude(delta){
    manual()
    level=clamp(Math.max(level,f.alt-2)+delta,-base,ceiling)
  }
  // Intercept a fixed point instead of chasing a route that keeps advancing.
  // Sample the clearance corridor once, including the whole hull. Taking the
  // upper envelope in both time directions makes us climb before a slope and
  // descend gradually after it. The only extra legs are vertical at the ends.
  function intercept(x,z,alt,yaw,distance){
    const turn=Math.atan2(Math.sin(f.yaw-yaw),Math.cos(f.yaw-yaw))
    const span=Math.max(2.2,distance/42,Math.abs(f.alt-alt)/13,Math.abs(turn)*2)
    const count=Math.ceil(span*24),step=span/count
    const heights=new Float64Array(count+1),lerp=MathUtils.lerp
    const from={x:f.x,z:f.z,alt:f.alt,yaw:yaw+turn,dip,bridge}
    const lift=22,drop=18
    for(let i=0;i<=count;i++){
      const u=MathUtils.smoothstep(i,0,count)
      const floor=ground(lerp(from.x,x,u),lerp(from.z,z,u))
      const margin=2.85+3.4*MathUtils.smoothstep(Math.min(i,count-i)*step,0,1.1)
      heights[i]=Math.max(lerp(from.alt,alt,u),floor+margin)
    }
    for(let i=count-1;i>=0;i--)heights[i]=Math.max(heights[i],heights[i+1]-step*lift)
    for(let i=1;i<=count;i++)heights[i]=Math.max(heights[i],heights[i-1]-step*drop)
    const lead=(heights[0]-from.alt)/lift,tail=(heights[count]-alt)/drop
    const pathHeight=t=>{
      if(t<0)return Math.max(from.alt,heights[0]+t*lift)
      if(t>=span)return Math.max(alt,heights[count]-(t-span)*drop)
      const q=t/step,i=Math.min(Math.floor(q),count-1)
      return lerp(heights[i],heights[i+1],q-i)
    }
    const ease=.24
    return {...from,time:0,span:span+lead+tail+2*ease,join(t){
      const at=t-lead-ease
      let sum=0
      for(let k=-4;k<=4;k++)sum+=pathHeight(at+ease*k*.25)
      return [MathUtils.smoothstep(at,0,span),sum/9]
    }}
  }
  function tour(kind='coast'){
    if(touring){manual();return}
    route=routes[kind]||coast
    duration=route.at(-1)[0]
    // Join at the nearest point on the loop. Always blend from the current pose.
    let best=Infinity
    for(let t=0;t<duration-3;t+=.5){
      const [e,n]=sampleTour(t,route)
      const distance=Math.hypot(e+origin.x+f.x,n-origin.z-f.z)
      if(distance<best){best=distance;elapsed=t}
    }
    if(elapsed>duration-10&&best>120)elapsed=0
    const [e,n,h,heading]=sampleTour(elapsed,route)
    const x=-e-origin.x,z=n-origin.z,bearing=-heading*Math.PI/180
    // On the launch pad the authored path already starts at the correct pose.
    const direct=elapsed===0&&Math.hypot(f.x,f.z,f.alt,f.yaw)<.01
    approach=direct?null:intercept(x,z,h-base,bearing,Math.hypot(x-f.x,z-f.z))
    resume=direct?2:0
    touring=true
  }
  function follow(dt){
    if(approach)approach.time=Math.min(approach.span,approach.time+dt)
    else{
      elapsed=Math.min(duration,elapsed+dt*MathUtils.smoothstep(resume,0,2))
      resume=Math.min(2,resume+dt)
    }
    const [e,n,h,bearing,tilt]=sampleTour(elapsed,route)
    const prevX=f.x,prevZ=f.z
    const [blend,want]=approach?approach.join(approach.time):[1,h-base]
    const lerp=(key,target)=>approach?MathUtils.lerp(approach[key],target,blend):target
    f.x=lerp('x',-e-origin.x);f.z=lerp('z',n-origin.z)
    f.yaw=lerp('yaw',-bearing*Math.PI/180)
    dip=lerp('dip',tilt)
    const ramp=MathUtils.smoothstep
    bridge=lerp('bridge',route===summit?ramp(elapsed,14,30)*(1-ramp(elapsed,35,45)):0)
    arrival=route===coast&&!approach&&elapsed>164?ramp(elapsed,164,172):damp(arrival,0,1.6,dt)
    const floor=ground(f.x,f.z)+(approach?2.85:3.05)
    f.alt=Math.min(ceiling,Math.max(floor,want,f.alt-22*dt))
    f.speed=dt>0?Math.hypot(f.x-prevX,f.z-prevZ)/dt:0
    f.v=0
    if(approach&&approach.time>=approach.span)approach=null
    if(elapsed===duration&&!approach){manual();return '环游结束，已在瀑布旁悬停'}
    return ''
  }
  function move(dt,steer,drive,lift,fast){
    const yaw=f.yaw
    const status=integrate(dt,steer,drive,lift,fast)
    const turn=dt>0?Math.sin(f.yaw-yaw)/dt:0
    f.turn=damp(f.turn,clamp(turn*1.33,-1,1),6.6,dt)
    // Track while indoors as well, so switching back mid-turn doesn't cause
    // the follow camera to replay an earlier heading.
    const lag=Math.atan2(Math.sin(cameraHeading-f.yaw),Math.cos(cameraHeading-f.yaw))
    cameraHeading=f.yaw+lag*Math.exp(-dt*3.86)
    return status
  }
  function integrate(dt,steer,drive,lift,fast){
    if(steer||drive||lift)manual()
    if(touring)return follow(dt)
    dip=damp(dip,0,1.76,dt);bridge=damp(bridge,0,1.76,dt)
    if(steer||drive||lift||Math.hypot(f.x,f.z,f.alt)>.5)arrival=damp(arrival,0,1.63,dt)
    const scale=(fast||boost)?1:.42
    const turn=steer*dt*(fast?.61:.82)
    f.yaw+=turn
    const drag=1+.65*(f.motion?.wet||0)+.084*(f.motion?.cloud||0)
    f.speed=damp(f.speed,drive*scale*(drive>0?67:42)/drag,1.78*drag,dt)
    if(lift)level=clamp(f.alt+lift*(fast?64:26),-base,ceiling)
    const west=Math.sin(f.yaw),north=Math.cos(f.yaw)
    const water=(x,z,h)=>h===-base&&outside.waterAt?.(x,z)
    const X=f.x+west*f.speed*dt,Z=f.z+north*f.speed*dt
    const expected=ground(X,Z)
    // A sharp turn can bring a wall into the new direction in one frame.
    // Give the house time to climb before crossing that contour.
    if(!water(X,Z,expected)&&expected>f.alt-3.05+dt*31){
      const now=ground(f.x,f.z)
      const k=clamp((f.alt-2.85+dt*30-now)/Math.max(.001,expected-now),0,1)
      f.speed*=k
    }
    const dx=west*f.speed,dz=north*f.speed
    const nx=f.x+dx*dt,nz=f.z+dz*dt
    let status=''
    if(Math.hypot(nx,nz)>maxRadius){
      f.speed=0;status='已到峡湾边界，请转向或后退'
    }else{
      f.x=nx;f.z=nz
    }
    const floor=ground(f.x,f.z)
    // Look ahead as speed rises to let the craft clear steep ridges smoothly.
    const floating=water(f.x,f.z,floor)
    const support=floor+(floating?draft:2.85)
    let clear=floating?support:floor+3.6
    if(Math.abs(f.speed)>1){
      for(let i=1;i<=16;i++){
        const t=i*.144
        const a=f.x+dx*t,b=f.z+dz*t,bed=ground(a,b)
        const h=bed+(water(a,b,bed)?draft:3.6)
        clear=Math.max(clear,h-t*t*(Math.abs(f.speed)*.26+4))
      }
    }
    const target=clamp(Math.max(clear,level),-base+draft,ceiling)
    const sink=floating&&target===support&&f.alt>target?4:0
    f.v=damp(f.v,clamp((target-f.alt)*1.71-sink,-35,Math.max(33,Math.abs(f.speed)*1.62)),4,dt)
    const next=f.alt+dt*f.v
    f.alt=clamp(Math.max(support,next),-base+draft,ceiling)
    if(f.alt!==next)f.v=0
    if(lift)level=f.alt
    if(lift<0&&floor+4.4>f.alt)status=floating?'贴水滑行 · E 拉升':'已接近地面 · 自动避让'
    if(lift>0&&f.alt>ceiling-1)status='已到飞行高度上限'
    return status
  }
  function cameraPose(camera,t){
    const wide=clamp((camera.aspect-.6)/.7,0,1)
    // Rise over the foreground bank at the end of the coast tour. Keep the
    // window at its true starting height and respect a manually orbited view.
    const custom=Math.hypot(f.zoom-1,f.tilt-.164,Math.sin((f.orbit-Math.PI+.466)*.5))
    const land=wide*arrival*(1-MathUtils.smoothstep(custom,.02,.37))
    const vfov=69-11*wide+5.5*land
    if(camera.fov!==vfov){camera.fov=vfov;camera.updateProjectionMatrix()}
    const frame=clamp((f.zoom-.4)/.56,0,1)
    centre.y=4.4+(6.1+.11*(f.balloons-18))*frame
    const r=clamp((55+9*wide+.47*(f.balloons-18))/Math.min(1,camera.aspect*1.76)*f.zoom,24,166)
    const a=f.orbit+cameraHeading-f.yaw-.286*bridge-.147*land,y=clamp(f.tilt+dip+.214*bridge+.207*land,-.19,1.23)
    offset.set(Math.sin(a)*Math.cos(y)*r,Math.sin(y)*r+.09*Math.sin(t*.84),Math.cos(a)*Math.cos(y)*r)
    camera.position.copy(offset).add(centre)
    offset.applyAxisAngle(axis,f.yaw)
    for(let j=1;j<=26;j++){
      const k=j/26
      const floor=outside.heightAt(f.x+offset.x*k,f.z+offset.z*k)-f.alt+2.1
      camera.position.y=Math.max(camera.position.y,centre.y+(floor-centre.y)/k)
    }
    // Set the yaw and pitch in world space. Rotating a tilted camera about
    // its own y axis rolls the horizon markedly while crossing the ridge.
    const tangent=Math.tan(vfov*Math.PI/360)
    const dir=offset.subVectors(centre,camera.position).normalize()
    const u=Math.min((.27+(.17+.066*bridge)*wide)*tangent*camera.aspect,.565,.8*Math.sqrt(1-dir.y*dir.y))*frame
    const v=-(.19+.09*wide-.117*bridge+.10*land)*tangent*frame
    const pitch=Math.asin(clamp(dir.y*Math.sqrt(1+u*u/(1+v*v)),-1,1))-Math.atan(v)
    const yaw=Math.atan2(-dir.x,-dir.z)+Math.atan2(u,Math.cos(pitch)-v*Math.sin(pitch))
    camera.rotation.set(pitch,yaw,0,'YXZ')
  }
  function hold(){
    manual()
    level=f.alt;cameraHeading=f.yaw
    f.turn=f.speed=f.v=dip=bridge=arrival=0
    boost=false
  }
  function approachSite(site){
    hold()
    const x=-site.e-origin.x,z=site.n-origin.z
    const alt=Math.max(site.h-base+4.6,ground(x,z)+3.8)
    const trip=intercept(x,z,alt,site.yaw,Math.hypot(x-f.x,z-f.z))
    return {span:trip.span,alt,x,z,fly(time){
      const [blend,h]=trip.join(time)
      f.x=MathUtils.lerp(trip.x,x,blend);f.z=MathUtils.lerp(trip.z,z,blend)
      // Turn the hull into its berth without dragging the observer around
      // with it. Keep any orbit the pilot adds during the descent.
      const bearing=f.orbit+cameraHeading
      f.yaw=MathUtils.lerp(trip.yaw,site.yaw,blend)
      f.alt=h
      cameraHeading=f.yaw;f.orbit=bearing-cameraHeading
    }}
  }
  return {reset,move,cameraPose,changeAltitude,tour,manual,hold,approachSite,get touring(){return touring},
    get name(){return (approach?'接入':'')+(route===coast?'沿岸环游':route===pasture?'牧场低飞':'双瀑越峰')},
    get elapsed(){return elapsed},get boost(){return boost},toggleBoost(){boost=!boost}}
}

