import {mosteckaSeconds,mosteckaAt} from './prague/mostecka/path.js'
import {portalNear,suggestGate} from './milan/threshold.js'
import {ridgeFloor} from './milan/nave-frame.js'
import {westStep,climb} from './steps.js'
import {atFrame,cameraRig} from './reel.js'
import {tynWalk} from './tyn/walk.js'
import {yard,riverside,entrance,shoreWalk} from './prague/cihelna/promenade.js'
import {firstLight,finalLight} from './prague/cihelna/sky.js'
import {tracking,duration} from './fabric/skyline.js'
import * as T from 'three'
import {datedStreet} from './prague/cupola/calendar.js'
import {named,viewpoint,decks,itinerary,district} from './journeys.js'
const {clamp,euclideanModulo}=T.MathUtils
const eyeHeight=1.63
const Y=new T.Vector3(0,1,0)
const nearest=(x,z,test,limit=36)=>{
  const hit=test(x,z)
  if(hit!=null)return [x,hit,z]
  for(let r=.58;r<limit;r+=.59){
    const n=Math.ceil(r*7.2)
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
      const y=test(u,v)
      if(y!=null)return [u,y,v]
    }
  }
}
export function pilot(city,notify){
  const camera=city.camera,pos=camera.position
  camera.rotation.order='YXZ'
  const state={id:'milan',mode:'air',view:0,roomView:0,sky:0,tour:false,time:0,house:0,quick:false,free:false,speed:0,
    turn:0,loading:false,autoLook:false,doorHint:false}
  const route=itinerary(city),velocity=new T.Vector3()
  const input={x:0,y:0,z:0,panX:0,panY:0,keys:new Set()}
  let trackTime=null,settling=false
  const guides={
    tyn:tynWalk(city),scala:climb(city,decks.upper),
    river:{duration:finalLight-firstLight,
      camera:t=>({...viewpoint(city,'bridge',state.view),riverSecond:firstLight+t})},
    ...Object.fromEntries(Object.entries({yard,riverside,entrance,shoreWalk}).map(([key,guide])=>
      [key,{duration:guide.duration,camera:t=>guide.at(t,city.prague.walk),fixedSky:true}])),
    mostecka:{duration:mosteckaSeconds,camera:t=>mosteckaAt(t,city.prague.walk)}
  }
  let paused=false,version=0,outdoor=null,fov=60,chosenSky=0,walkCycle=0,interval=0
  const dir=new T.Vector3(),target=new T.Vector3(),orient=new T.Euler(0,0,0,'YXZ')
  const notice=(s)=>notify('message',s)
  function resetMove(){
    input.grip?.release()
    velocity.setScalar(0);state.speed=0;state.turn=0
    input.keys.clear();input.x=0;input.y=0;input.z=0;input.panX=0;input.panY=0
  }
  function stop(){
    trackTime=null
    if(!state.tour&&!state.autoLook)return
    if(state.tour){state.free=true;paused=true;state.speed=0}
    state.tour=state.autoLook=false;notify('change')
  }
  function framing(){
    // Preserve horizontal framing on portrait phones, but never turn a
    // vertical nave view into an extreme fisheye view.
    const factor=clamp(1.37/camera.aspect,1,1.75)
    camera.fov=state.house===4?61+5*clamp(1-camera.aspect,0,1):
      state.house===2||state.house===3?68:Math.min(107,2*Math.atan(Math.tan(fov*Math.PI/360)*factor)*180/Math.PI)
    camera.updateProjectionMatrix()
  }
  function frame(v){
    pos.fromArray(v.eye)
    settling=false
    if(v.up)camera.up.fromArray(v.up)
    else camera.up.copy(Y)
    camera.lookAt(...v.target)
    camera.up.copy(Y)
    // The selected photographic date survives a walk and an indoor visit.
    camera.userData.calendar=v.reference??null
    camera.userData.riverSecond=v.riverSecond
    camera.userData.ridge=['ridge38','ridge43','ridge156','prof1','prof30','prof2','prof24'].includes(v.reference)||datedStreet(v.reference)?v.reference:null
    camera.userData.november=v.reference==='ot1'||v.reference==='ot2'
    camera.userData.clearRiver=v.reference===27452||v.reference==='hV2'
    if(v.reference)state.sky=v.sky??0
    fov=v.fov||67
    framing()
  }
  function flash(){
    city.reset();state.free=false;paused=false;notify('change');notify('fade')
  }
  function view(id=state.id,index=0){
    if(!Object.hasOwn(named,id))id='milan'
    if(!Number.isSafeInteger(index))index=0
    version++;state.loading=false
    if(city.original&&city.byId[id])toggleOriginal(false,true)
    city.setRoom(null);outdoor=null;state.house=0
    const i=euclideanModulo(index,named[id].views.length),v=viewpoint(city,id,i)
    Object.assign(state,{id,mode:v.mode,view:i,tour:false,autoLook:false,roomView:0})
    trackTime=v.travel?0:null
    state.sky=chosenSky
    frame(v.travel?{...v,...(guides[v.travel]?.camera(0)??tracking(0))}:v)
    resetMove();flash()
  }
  function capture(){
    return {id:state.id,view:state.view,mode:state.mode,eye:pos.toArray(),rotation:camera.rotation.toArray(),fov,calendar:camera.userData.calendar,riverSecond:camera.userData.riverSecond,ridge:camera.userData.ridge,clear:camera.userData.clearRiver,november:camera.userData.november}
  }
  // A tall seasonal canvas crosses the 2016 camera ray to V30. Restore
  // the visitor's own setting when they leave that line of sight.
  let drapes
  function resetDrapes(){
    if(!drapes)return
    drapes.group.visible=drapes.visible
    drapes=null
  }
  function roomView(index,keep=false){
    const room=city.indoor
    if(!room)return
    if(!keep){
      state.autoLook=false
      room.resetMeridian?.()
    }
    state.roomView=euclideanModulo(Number.isSafeInteger(index)?index:0,room.views.length)
    const shot=room.views[state.roomView]
    resetDrapes()
    if(shot.hideExhibition&&room.exhibition){
      drapes={group:room.exhibition,visible:room.exhibition.visible}
      room.exhibition.visible=false
    }
    if(room.cabinets)room.cabinets.visible=!shot.clearApse
    room.vents?.set(shot.ventOpen)
    if(room.glassCover&&shot.sash)room.glassCover.visible=!shot.oldSash
    trackTime=shot.motion?0:null
    frame(shot);resetMove();flash()
    interval=0
  }
  async function enter(id=state.id,index=0,gate=null){
    if(!city.roomAvailable(id))return
    if(city.original&&city.byId[id])toggleOriginal(false,true)
    if(city.indoor?.id===id){roomView(index);return}
    stop()
    const token=++version
    state.loading=true;notify('change')
    try{
      const room=await city.room(id)
      if(token!==version)return
      outdoor=!city.indoor&&(state.id===id||closestDoor()?.id===id)?capture():null
      Object.assign(state,{id,loading:false,mode:'inside',house:0})
      city.setRoom(room)
      if(gate){
        const landing=room.views.findIndex(q=>q.gate===gate.key)
        if(landing>=0)index=landing
      }
      roomView(index)
    }catch(e){
      if(token===version){state.loading=false;notice('内堂载入失败，仍停留在原处');notify('change')}
      throw e
    }
  }
  function leave(){
    resetDrapes()
    version++;state.loading=false
    if(!city.indoor){notify('change');return}
    const id=state.id
    stop();city.setRoom(null)
    if(!outdoor){view(id,1);return}
    Object.assign(state,{mode:outdoor.mode,id:outdoor.id,view:outdoor.view})
    pos.fromArray(outdoor.eye);camera.rotation.fromArray(outdoor.rotation)
    camera.userData.calendar=outdoor.calendar
    camera.userData.riverSecond=outdoor.riverSecond
    camera.userData.ridge=outdoor.ridge
    camera.userData.november=outdoor.november
    camera.userData.clearRiver=outdoor.clear;fov=outdoor.fov;framing();outdoor=null;resetMove();flash()
  }
  function next(by){
    if(city.indoor)roomView(state.roomView+by)
    else view(state.id,state.view+by)
  }
  function toggleOriginal(value=!city.original,silent=false){
    if(city.indoor||state.loading)leave()
    const old=state.id
    city.setOriginal(value);route.clearPath();stop()
    if((value&&city.byId[old])||!silent){
      Object.assign(state,{mode:'air',id:district(city,pos.x,pos.z).id,view:0,free:true})
      paused=false
      resetMove()
    }
    if(!silent){
      pos.y=Math.max(pos.y,city.surface(pos.x,pos.z)+1.7)
      state.free=true
      notify('change');notify('fade')
      notice(value?'布拉格原貌 · 已恢复原街区':'教堂之城 · 五座教堂已就位')
    }
  }
  function changeSky(value){
    const next=euclideanModulo(value,3)
    if(next!==state.sky&&!city.indoor&&trackTime!=null){
      const key=named[state.id].views[state.view]?.travel
      if(key==='river'||guides[key]?.fixedSky)stop()
    }
    state.sky=chosenSky=next;notify('change')
  }
  function tour(seek){
    trackTime=null
    if(city.indoor){
      state.autoLook=!state.autoLook;interval=0
      if(state.autoLook&&city.indoor.views[state.roomView].motion)roomView(state.roomView,true)
      else notify('change')
      return
    }
    if(state.tour&&seek==null){stop();return}
    state.time=seek??(paused?state.time:route.startAt(state.id))
    paused=false
    if(city.original&&seek==null&&(state.time<route.startAt('bridge')||state.time>=route.startAt('fiore')))state.time=route.startAt('bridge')
    state.mode='air';state.tour=true;resetMove()
    seekTour(state.time);city.reset();notify('change');notify('fade')
  }
  function seekTour(time){
    state.time=euclideanModulo(time,route.total)
    const v=route.sample(state.time)
    let id=v.id
    if(city.original&&city.byId[id])id=district(city,v.eye[0],v.eye[2]).id
    if(id!==state.id){state.id=id;state.view=0;notify('change')}
    frame(v)
    state.speed=24;state.free=false
  }
  function takeOff(minAltitude=0){
    if(city.indoor)leave()
    state.mode='air';state.free=true
    pos.y=Math.max(pos.y,city.surface(pos.x,pos.z)+Math.max(1.15,minAltitude))
    if(Math.abs(camera.rotation.x)>1.14)camera.rotation.x=Math.sign(camera.rotation.x)*.84
    resetMove();notify('change')
  }
  function fromOutlook(){
    if(pos.z<=1600||city.indoor)return
    trackTime=null
    // This long lens is outside the walkable survey. Join the actual
    // riverfront at Charles Bridge before accepting navigation input.
    state.sky=chosenSky;frame(viewpoint(city,'bridge',0))
    Object.assign(state,{id:'bridge',view:0,free:true,mode:'air'})
    city.reset();notify('change');notify('fade')
    notice('已从远眺机位回到可自由漫游的河岸')
  }
  function land(){
    stop()
    fromOutlook()
    if(city.indoor)return leave()
    if(state.mode!=='air'){takeOff(3.15);return}
    state.house=0
    const g=nearest(pos.x,pos.z,city.land,48)
    if(!g){notice('脚下是河面，先飞到桥上或岸边');framing();notify('change');return}
    state.mode='walk'
    settling=false
    pos.fromArray(g);pos.y+=eyeHeight
    camera.rotation.x=clamp(camera.rotation.x,-.26,.33)
    fov=67;framing();resetMove();flash();state.free=true
  }
  function flyHome(n){
    input.grip?.release()
    if(city.indoor||state.loading)leave()
    if(n!==0)fromOutlook()
    if(n!==0&&state.mode!=='air')takeOff(14)
    if(!state.house&&n&&!state.tour){
      pos.y=Math.max(pos.y,city.surface(pos.x,pos.z)+14)
      camera.rotation.x=clamp(camera.rotation.x,-.84,.18)
    }
    state.house=euclideanModulo(n,5)
    framing();notify('change')
  }
  function turn(x,y){
    if(!x&&!y)return
    stop()
    fromOutlook()
    const s=Math.tan(camera.fov*Math.PI/360)
    camera.rotation.y-=2*s*x
    camera.rotation.x=clamp(camera.rotation.x-2*s*y,-1.566,1.566)
    camera.rotation.z=0
    if(!state.free){state.free=true;notify('change')}
  }
  function zoom(k){
    if(state.house===4){notify('lens',Math.log(k)/.0017);return}
    if(state.house>=2)return
    stop();fov=pos.z>1600?clamp(fov*k,6.5,10.3):clamp(fov*k,fov<10?4.8:10,92);framing()
  }
  function orientForWalking(){
    if(!city.indoor)return true
    const model=city.indoor
    if(pos.y<eyeHeight+1&&model.canWalk(pos.x,pos.z))return true
    const g=nearest(pos.x,pos.z,(x,z)=>model.canWalk(x,z)?model.ground(x,z):null)
    if(!g)return false
    pos.fromArray(g);pos.y+=eyeHeight
    camera.rotation.x=clamp(camera.rotation.x,-.4,.77)
    fov=67;framing();city.reset()
    return true
  }
  function stroll(dx,dz,bank){
    if(!orientForWalking())return
    const deck=decks[state.mode]
    const beforeX=pos.x,beforeZ=pos.z
    const movement=()=>{
      // A blocked step keeps the previous eye height, including its bob.
      const moved=Math.hypot(pos.x-beforeX,pos.z-beforeZ)
      walkCycle+=moved*4.5
      return moved>1e-6
    }
    if(deck){
      const m=city.byId.milan,[from,to,center,width,h]=deck
      if(state.mode==='upper'||state.mode==='northUpper'){
        const k=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065))
        function step(u,v){
          const a=pos.x-m.x+u,b=pos.z-m.z+v,y=westStep(a,b,deck)
          if(y==null)return false
          pos.set(m.x+a,m.base+y+eyeHeight,m.z+b)
          return true
        }
        for(let i=0;i<k;i++){
          if(step(dx/k,dz/k))continue
          if(dx)step(dx/k,0)
          if(dz)step(0,dz/k)
        }
        return movement()
      }
      pos.x=clamp(pos.x+dx,m.x+from,m.x+to)
      pos.z=clamp(pos.z+dz,m.z+center-width,m.z+center+width)
      pos.y=m.base+(state.mode==='ridge'?ridgeFloor(pos.z-m.z):h)+eyeHeight
      return movement()
    }
    const walk=(x,z)=>{
      if(city.indoor){
        const m=city.indoor
        if(!m.canWalk(x,z))return false
        pos.set(x,m.ground(x,z)+eyeHeight,z);return true
      }
      if(Math.abs(x)>1224||Math.abs(z)>757)return false
      const y=city.land(x,z)
      const floor=bank?city.ground(pos.x,pos.z):pos.y-eyeHeight
      if(y==null||Math.abs(y-floor)>.57)return false
      pos.set(x,y+eyeHeight,z);return true
    }
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.145))
    for(let i=0;i<n;i++){
      if(!walk(pos.x+dx/n,pos.z+dz/n)){
        if(dx)walk(pos.x+dx/n,pos.z)
        if(dz)walk(pos.x,pos.z+dz/n)
      }
    }
    return movement()
  }
  function soar(dx,dy,dz){
    const radius=state.house?6.15:.46,clearAt=(x,z)=>city.surface(x,z)+radius
    const n=Math.ceil(Math.max(1,Math.hypot(dx,dz)/.57))
    // Block walls but skim continuous sloping terrain. The camera cannot
    // teleport onto a roof by pushing against the base of a tower.
    for(let i=0;i<n;i++){
      const step=(a,b)=>{
        const x=clamp(pos.x+a,-1210,1210),z=clamp(pos.z+b,-746,746)
        const y=clearAt(x,z)
        if(y>pos.y+.54+Math.max(0,dy/n))return false
        pos.x=x;pos.z=z;return true
      }
      if(!step(dx/n,dz/n)){
        if(dx)step(dx/n,0)
        if(dz)step(0,dz/n)
      }
      pos.y=clamp(pos.y+dy/n,clearAt(pos.x,pos.z),490)
    }
  }
  function tick(dt){
    if(state.loading)return
    const on=k=>input.keys.has(k)?1:0
    const grip=state.house===4?input.grip:null
    let fwd=clamp(on('KeyW')-on('KeyS')+input.z+(grip?.gas||0),-1,1)
    let across=clamp(on('KeyD')-on('KeyA')+input.x,-1,1)
    let lift=clamp(on('KeyE')+on('Space')-on('KeyQ')-on('KeyC')+input.y,-1,1)
    const x=on('ArrowRight')-on('ArrowLeft')+input.panX-(grip?.turn||0),y=on('ArrowDown')-on('ArrowUp')+input.panY
    if(x||y)turn(x*dt,y*dt)
    if(fwd||lift||across){
      fromOutlook()
      if(!datedStreet(camera.userData.ridge))camera.userData.ridge=null
      camera.userData.november=false
      camera.userData.clearRiver=false
      if(!state.free){state.free=true;notify('change')}
      stop();paused=false
    }
    if(state.tour){seekTour(state.time+dt);return}
    if(trackTime!=null){
      const motion=city.indoor?city.indoor.views[state.roomView]?.motion:
        guides[named[state.id].views[state.view]?.travel]
      const end=motion?.duration??duration
      trackTime=Math.min(trackTime+dt,end)
      frame(motion?motion.camera(trackTime):tracking(trackTime))
      if(trackTime>=end){
        trackTime=null
        if(state.autoLook)interval=5.6
      }
      return
    }
    if(pos.z<=1600&&state.free&&!city.indoor&&(state.mode==='walk'||state.mode==='air')){
      const spot=district(city,pos.x,pos.z),old=named[state.id].pin
      if(spot.id!==state.id&&spot.distance+12<Math.hypot(pos.x-old[0],pos.z-old[1])){
        state.id=spot.id;state.view=0;notify('change')
      }
    }
    if(state.autoLook){
      interval+=dt
      if(interval>=6.6)roomView(state.roomView+1,true)
    }
    state.turn=x
    if(lift>0&&state.mode!=='air'&&!city.indoor)takeOff(2.4)
    const flying=state.mode==='air',fast=on('ShiftLeft')||on('ShiftRight')||state.quick
    const speed=flying?(fast?76:clamp(5+(pos.y-city.ground(pos.x,pos.z))*.26,4,34)):(fast?4.3:1.91)
    orient.set(flying?camera.rotation.x:0,camera.rotation.y,0)
    target.set(across,0,-fwd).applyEuler(orient);target.y+=flying?lift:0
    target.clampLength(0,1).multiplyScalar(speed)
    velocity.lerp(target,1-Math.exp(-(flying?7:14)*dt))
    state.speed=velocity.length()
    // Keep the feet on the actual steps, even when leaving a measured
    // camera at a different lens height. Let only the eye settle.
    const bank=!city.indoor&&state.mode==='walk'&&pos.x< -8&&pos.x> -132&&pos.z< -130&&pos.z> -343&&
      String(camera.userData.calendar).startsWith('brick')
    if(state.speed<.012){
      velocity.setScalar(0);state.speed=0
      if(bank&&settling){
        const aim=city.ground(pos.x,pos.z)+eyeHeight
        pos.y=T.MathUtils.damp(pos.y,aim,10,dt)
        if(Math.abs(aim-pos.y)<.0005){pos.y=aim;settling=false}
      }
      return
    }
    dir.copy(velocity).multiplyScalar(dt)
    if(flying)soar(dir.x,dir.y,dir.z)
    else{
      const prior=pos.y
      const moved=stroll(dir.x,dir.z,bank)
      if(bank){
        const target=city.ground(pos.x,pos.z)+eyeHeight
        const dy=T.MathUtils.damp(prior,target,10,dt)-prior
        pos.y=prior+clamp(dy,-1.64*dt,1.64*dt)
        settling=true
      }
      if(city.indoor&&fov<57){fov=T.MathUtils.damp(fov,68,7,dt);framing()}
      if(moved&&!bank&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
        pos.y+=.014*Math.sin(walkCycle)*Math.min(1,state.speed)
    }
  }
  function closestDoor(){
    if(city.indoor||state.house)return null
    if(Math.abs(pos.y-72.65)<5.8&&Math.hypot(pos.x+836.92,pos.z+465.8)<12)return named.castle
    if(Math.abs(pos.y-11.87)<2.55&&Math.hypot(pos.x-776.19,pos.z+127.43)<6.4)return named.tyn
    if(Math.abs(pos.y-19.5)<3.65&&pos.x>=-633.4&&pos.x<=-624.69&&
       [-152.64,-163.36,-174.07].some(z=>Math.abs(z-pos.z)<4.05))return named.nicholas
    // Thresholds at Křižovnické náměstí. The portico extends to the
    // pavement. Keep the entrance prompt in the central bay.
    if(Math.abs(pos.y-10.396)<1.51&&Math.hypot(pos.x-197.1185,pos.z-20.1388)<5.07)return named.francis
    if(Math.abs(pos.y-9.57)<1.32&&pos.x>213.74&&pos.x<220.64&&Math.abs(pos.z-38.379)<1.53)return named.salvator
    if(city.original)return null
    const m=city.byId.milan
    if(m&&Math.abs(pos.y-m.base-eyeHeight)<.87){
      const gate=portalNear(pos.x-m.x,pos.z-m.z)
      if(gate)return gate
    }
    return city.sites.find(s=>s.id!=='milan'&&Math.abs(pos.y-s.y)<5.8&&pos.x>=s.x-12&&pos.x<=s.x+1&&Math.abs(pos.z-s.z)<5)
  }
  function doorHint(){
    const near=closestDoor()
    if(near||city.indoor||state.house||city.original||state.mode!=='walk')return near
    const m=city.byId.milan
    if(!m||Math.abs(pos.y-m.base-eyeHeight)>.87)return null
    return suggestGate(pos.x-m.x,pos.z-m.z)
  }
  function through(near){
    if(near.guide){
      const index=named.milan.views.findIndex(v=>v.gate===near.key)
      if(index>=0)return view('milan',index)
    }else return enter(near.id,0,near.id==='milan'?near:null)
  }
  // The same coordinates feed the offline guide and the interactive
  // comparison. Only documented cameras are accepted from a deep link.
  function surveyEye(q){
    if(q.camera)return q.camera.eye
    if(q.indoor)return q.id===city.indoor?.id?city.indoor.views[q.index]?.eye:null
    return viewpoint(city,q.id,q.index).eye
  }
  async function observe(q){
    if(q.indoor){
      if(state.id!==q.id||state.house)view(q.id)
      await enter(q.id,q.index)
    }else view(q.id,q.index)
    stop();resetMove()
    // Crops and neighbouring frames may share the light and people of
    // a wider shot. Keep their unique album keys separate from that date.
    if(q.camera)frame({...q.camera,fov:q.fov,reference:q.reference??q.key})
    if(q.roll)camera.rotateZ(q.roll)
    fov=q.fov
    // A survey viewpoint sometimes lies above a pew or beyond a roof
    // railing. The first walking step uses the normal nearest clear path.
    if(q.camera&&!q.indoor&&state.mode!=='air'){
      const floor=city.land(pos.x,pos.z)
      if(floor==null||Math.abs(floor+eyeHeight-pos.y)>.42)state.mode='air'
    }
    state.sky=q.sky??0
    framing();city.reset();notify('change')
  }
  // The link from the screening room restores the actual dolly position,
  // then releases the camera. Never resume an automatic route on load.
  async function filmFrame(index){
    const cue=atFrame(index)
    if(!cue)return null
    const {shot:c,u,time}=cue
    resetDrapes()
    view(c.id,c.inside?0:c.view)
    if(c.inside)await enter(c.id,c.view)
    if(city.indoor?.exhibition){
      const group=city.indoor.exhibition
      if(!drapes&&group.visible!==!!c.exhibition)drapes={group,visible:group.visible}
      group.visible=!!c.exhibition
    }
    if(c.motion)tick(c.motion[0]+(c.motion[1]-c.motion[0])*u)
    else fov=cameraRig(camera,c,fov).slide(u)
    stop();resetMove()
    if(state.mode==='walk'){
      const floor=city.land(pos.x,pos.z)
      if(floor==null||Math.abs(floor+eyeHeight-pos.y)>.46)state.mode='air'
    }
    state.sky=chosenSky=c.sky??0
    framing();camera.updateMatrixWorld()
    city.reset();notify('change')
    return time+6.73
  }
  function seekTo(pose){
    resetDrapes()
    version++;state.loading=false;stop();city.setRoom(null);outdoor=null;state.mode='air';state.house=0
    if(pose.id)state.id=pose.id
    if(Number.isInteger(pose.sky))state.sky=pose.sky
    frame(pose);resetMove();flash()
  }
  function centerHit(){
    const p=new T.Vector3(),ray=camera.getWorldDirection(new T.Vector3())
    let at=0,prev=0
    do{
      p.copy(ray).multiplyScalar(at).add(pos)
      if(Math.abs(p.x)>1277||Math.abs(p.z)>797)break
      if(p.y<city.surface(p.x,p.z)){
        for(let i=0;i<8;i++){
          const mid=(at+prev)*.5
          p.copy(ray).multiplyScalar(mid).add(pos)
          if(p.y<=city.surface(p.x,p.z))at=mid
          else prev=mid
        }
        p.copy(ray).multiplyScalar(at+.02).add(pos)
        return p
      }
      prev=at;at+=clamp(at*.006,.38,2.25)
    }while(at<2400)
    return null
  }
  return {state,input,route,tick,view,enter,roomView,leave,next,framing,stop,resetMove,tour,seekTour,toggleOriginal,changeSky,
    takeOff,land,flyHome,turn,zoom,closestDoor,doorHint,through,centerHit,seekTo,surveyEye,observe,filmFrame}
}
