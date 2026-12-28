import {MathUtils} from 'three'
import {$,toast} from '../ui.js'
import {skylands} from '../skylands/scene.js'
import {initialYaw} from './guide.js'

function snapshot({x,z,alt,yaw,speed,v,balloons},paused,sky){
  return {x,z,alt,yaw,speed,v,balloons,paused,sky}
}

// Local camera, indoor avatar and furniture never enter the flight packet.
// Only the pilot integrates the physics; the second seat interpolates poses.
export function cockpit({net,f,atlas,initial,onBoard,onExit,onChange,onLift,onPause,isPaused}){
  const idle={role:'none',occupied:false,trip:0,scene:null}
  let room=idle,pending='',remote=null,last=-Infinity,online=false
  const member=()=>room.role!=='none'
  const state=()=>snapshot(f,isPaused(),atlas.outside.landscape?.sky??0)
  function send(request){
    if(net.sendCrew(request))return true
    toast('没有连上房间，请通过联机启动打开')
    return false
  }
  function board(scene){
    if(pending||member())return
    if(room.trip){
      if(room.occupied)return toast('双人飞屋已满员')
      if(send({action:'join',trip:room.trip}))pending='join'
    }else{
      const first=snapshot(initial,false,scene===atlas.id?atlas.outside.landscape?.sky||0:0)
      if(scene==='cliffs'&&$('start-cockpit')?.getAttribute('aria-pressed')==='true')first.yaw=initialYaw(scene)
      if(send({action:'start',scene,state:first}))pending='start'
    }
  }
  function leave(){
    if(member()){
      net.sendCrew({action:'leave',trip:room.trip})
      room=idle;remote=null
    }
    pending='';last=-Infinity
  }
  function publish(now=performance.now(),force=true){
    if(room.role!=='pilot'||!f.active||(!force&&now-last<65))return
    last=now
    net.sendCrew({action:'state',trip:room.trip,state:state()})
  }
  function changeLift(delta){
    if(room.role==='crew')send({action:'lift',trip:room.trip,delta})
    else if(room.role==='pilot'&&room.occupied)toast('升降由屋内的气球手负责')
    else return false
    return true
  }
  function receive(e){
    if(e.type==='error'){
      pending='';toast(e.reason);onChange();return
    }
    if(e.type==='room'){
      const previous=room
      room=e
      online=net.hasCrew()
      if(!online)pending=''
      if(member()&&previous.role==='none'){
        if(!pending){leave();return}
        pending=''
        if(e.role==='crew')remote=e.state
        onBoard(e.scene,e.state,e.role)
      }else if(!member()&&previous.role!=='none'){
        pending='';remote=null
        onExit(online?'驾驶员已返航':'联机中断，已安全返航')
      }else if(room.role==='pilot'&&previous.occupied!==room.occupied){
        toast(room.occupied?'气球手已进屋，升降交给对方':'气球手已离开，你可以接管气球')
        publish()
      }else if(!f.active&&room.trip&&!room.occupied&&room.trip!==previous.trip){
        toast('「'+skylands[room.scene][0]+'」等一位气球手 · 按 T 加入')
      }
      onChange()
      return
    }
    if(!f.active||e.trip!==room.trip)return
    if(e.type==='lift'&&room.role==='pilot'&&room.occupied)onLift(e.delta)
    if(e.type==='state'&&room.role==='crew'){
      remote=e.state
      if(remote.balloons!==f.balloons)onLift(remote.balloons-f.balloons)
      if(remote.sky!==atlas.outside.landscape?.sky)atlas.setSky(remote.sky)
      // Publish the final coordinates and the stop flag in the same event.
      if(remote.paused)follow(0)
      onPause(remote.paused)
    }
  }
  function follow(dt){
    if(!remote)return
    const {x,z,alt,yaw,speed,v,paused}=remote
    const snap=paused||Math.hypot(x-f.x,z-f.z,alt-f.alt)>55
    const k=snap?1:1-Math.exp(-dt*16)
    f.turn=MathUtils.damp(f.turn,MathUtils.clamp((yaw-f.yaw)*16,-1,1),5,dt)
    for(const key of ['x','z','alt','yaw'])f[key]=snap?remote[key]:f[key]+(remote[key]-f[key])*k
    f.speed=speed;f.v=v
  }
  function offer(scene){
    const block=$('crew-offer')
    if(!block)return
    const waiting=room.trip&&!room.occupied
    if(!online){
      block.innerHTML='<button id="crew-help" class="soft">怎样双人同飞？</button><span>一人掌舵，一人在屋里管气球</span>'
      $('crew-help').onclick=()=>$('invite').click()
      return
    }
    if(room.occupied){block.textContent='双人飞屋已满员，仍可独自出发。';return}
    block.innerHTML='<button id="crew-board" class="soft"></button><span></span>'
    const btn=$('crew-board')
    btn.textContent=waiting?'加入 · 当气球手':'双人同飞 · 我掌舵'
    btn.disabled=!!pending
    block.lastElementChild.textContent=waiting?'飞往'+skylands[room.scene][0]+'，进屋负责加球和剪绳':'邀请朋友同飞'+skylands[scene][0]
    btn.onclick=()=>{board(scene);btn.disabled=!!pending}
  }
  return {receive,offer,board,leave,publish,changeLift,follow,get role(){return room.role},
    get occupied(){return room.occupied},get member(){return member()},get waiting(){return online&&room.trip&&!room.occupied&&!member()}}
}
