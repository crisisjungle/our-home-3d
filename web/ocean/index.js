import {setBearing} from '../hud.js'
import {standalone} from '../code-world/standalone.js'
import * as T from 'three'
import {water,noiseMap,submerge} from './water.js'
import {rift} from './rift.js'
import {createJellies} from './jellies.js'
import {createPod} from './pod.js'
import {soundscape} from './sound.js'
import {spiral} from './spiral.js'
import {panel,icon} from './panel.js'
import {expedition,leaveSea} from './expedition.js'

const {clamp,damp}=T.MathUtils
const V=T.Vector3
// Seconds, eye, gaze. Dwell near the animals and speed up over open water.
const shots=[
  [0,0,-15,18,0,-11,-6],
  [6,2,-16,11,4,-11,-5],
  [12,7,-16,1,11,-12,-11],
  [18,6,-20,-19,1,-28,-38],
  [24,-4,-34,-46,-6,-49,-66],
  [31,-5,-58,-72,0,-68,-95],
  [36,1,-69,-84,0,-69,-95],
  [41,4,-70,-91,0,-69,-95],
  [47,5,-71,-99,0,-69,-96],
  [51,4,-75,-105,-3,-86,-121],
  [59,-2,-98,-126,0,-110,-139],
  [63,0,-110,-139,0,-123,-150],
  [67,-3,-131,-152,-1,-141,-171],
  [72,1,-141,-161,-1,-142,-173],
  [77,3,-144,-167,-2,-144,-172],
  [84,1,-142,-176,-4,-140,-175],
  [90,0,-139,-182,6,-141,-196]
]
const stops=[0,6,10,13]
const path=start=>new T.CatmullRomCurve3(shots.map(s=>new V(...s.slice(start,start+3))))
const track=path(1),target=path(4)
function route(time,eye,look){
  const end=shots.length-1
  let i=0
  while(i<end-1&&time>shots[i+1][0])i++
  const u=(i+(time-shots[i][0])/(shots[i+1][0]-shots[i][0]))/end
  track.getPoint(u,eye);target.getPoint(u,look)
}

export async function dive(){
  if(new URLSearchParams(location.search).get('route')!=='classic')return expedition()
  const $=panel(),canvas=$('canvas'),hud=$('.hud')
  try{
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.06,350)
    const ink=standalone(renderer,camera)
    camera.rotation.order='YXZ'
    const sun=new T.DirectionalLight(0xd0fbff,2),hemi=new T.HemisphereLight(0xc3f5ff,0x406793,1.3)
    sun.position.set(4,14,-7)
    const torch=new T.SpotLight(0xf3faff,460,45,.66,.86,1.9)
    torch.target.position.set(0,0,-5)
    torch.position.set(.32,.17,-.14);camera.add(torch,torch.target)
    scene.add(sun,hemi,camera)
    let seed=2718
    const random=()=>(seed=seed*16807%2147483647)/2147483647
    const clock={value:0},noise=noiseMap(random),sea=water(scene,noise,random,clock),pod=createPod(scene)
    const jelly=createJellies(scene),floor=await rift(scene,random,noise),audio=soundscape()
    const ribbon=spiral(scene,random)
    submerge(scene,noise,clock)
    function resize(){
      const w=innerWidth,h=innerHeight
      camera.aspect=w/h;camera.fov=w<h?Math.min(99,Math.max(76,2*Math.atan(.52*h/w)*180/Math.PI)):66;camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2100000/(w*h))))
      renderer.setSize(w,h,false)
    }
    resize();addEventListener('resize',resize)
    const keys=new Set(),joy=new T.Vector2(),vel=new V(),wish=new V(),old=new V(),gaze=new V()
    const pos=camera.position,rot=camera.rotation,eye=new V(),angles=new T.Euler(0,0,0,'YXZ')
    let time=0,origin=0,second=0,auto=false,paused=true,look=null,lit=true
    function pilot(on){
      auto=on
      $('#go').setAttribute('aria-pressed',on)
      $('#go').innerHTML=icon(on?'stop':'go')+(on?'停下':paused&&second>0?'继续潜航':'自动潜航')
    }
    function manual(){
      if(auto||paused){paused=false;pilot(false)}
    }
    function fly(){
      route(second,eye,gaze)
      pos.copy(eye);camera.lookAt(gaze)
    }
    function goto(i){
      second=shots[stops[i]][0];paused=true;vel.set(0,0,0)
      if(!i)origin=time
      fly();pilot(false)
    }
    function toggle(){
      if(auto){paused=true;pilot(false);return}
      if(!paused||second>=90){
        let best=Infinity
        for(let s=0;s<=89;s++){
          route(s,eye,gaze)
          const d=eye.distanceToSquared(pos)
          if(d<best){best=d;second=s}
        }
        if(second>=88){goto(0)}
      }
      paused=false;pilot(true)
    }
    const stations=Array.from($('nav').children)
    stations.forEach((b,i)=>b.onclick=()=>goto(i))
    $('#go').onclick=toggle
    $('#sound').onclick=async()=>$('#sound').setAttribute('aria-pressed',await audio.toggle())
    $('#lamp').onclick=()=>$('#lamp').setAttribute('aria-pressed',lit=!lit)
    $('#lamp').setAttribute('aria-pressed',lit)
    $('#sound').setAttribute('aria-pressed',false)
    $('#home').onclick=()=>leaveSea()
    $('#hide').onclick=()=>hud.classList.toggle('quiet')
    goto(0)
    const moveKeys=['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','Space','KeyC','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']
    addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(moveKeys.includes(e.code)){e.preventDefault();keys.add(e.code);return}
      if(e.repeat)return
      const action={KeyL:'#lamp',KeyH:'#hide',KeyZ:'#hide',KeyM:'#sound',KeyR:'#go'}[e.code]
      if(action)$(action).click()
      if(/^Digit[1234]$/.test(e.code))goto(Number(e.code.at(-1))-1)
      if(e.code==='Escape')hud.classList.remove('quiet')
    })
    addEventListener('keyup',e=>keys.delete(e.code))
    addEventListener('blur',()=>{keys.clear();joy.set(0,0);look=null;$('#pad b').style.transform=''})
    canvas.onpointerdown=e=>{
      if(look)return
      canvas.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0}
    }
    canvas.onpointermove=e=>{
      if(look?.id!==e.pointerId)return
      const dx=e.clientX-look.x,dy=e.clientY-look.y
      look.x=e.clientX;look.y=e.clientY;look.dist+=Math.abs(dx)+Math.abs(dy)
      if(look.dist<3)return
      manual();rot.y-=dx*.005;rot.x=clamp(rot.x-dy*.005,-1.53,1.53)
    }
    canvas.onlostpointercapture=e=>{
      if(look?.id===e.pointerId){if(look.dist<5)hud.classList.remove('quiet');look=null}
    }
    const pad=$('#pad')
    pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
    pad.onpointermove=e=>{
      if(!pad.hasPointerCapture(e.pointerId))return
      const r=pad.getBoundingClientRect()
      joy.set(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2).divideScalar(30).clampLength(0,1)
      $('#pad b').style.transform='translate('+joy.x*27+'px,'+joy.y*27+'px)'
    }
    pad.onlostpointercapture=()=>{joy.set(0,0);$('#pad b').style.transform=''}
    for(const [id,k] of [['#up','Space'],['#down','KeyC']]){
      $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);keys.add(k)}
      $(id).onlostpointercapture=()=>keys.delete(k)
    }
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
    function steer(dt){
      const turn=axis('ArrowLeft','ArrowRight'),pitch=axis('ArrowUp','ArrowDown')
      wish.set(axis('KeyD','KeyA')+joy.x,0,axis('KeyS','KeyW')+joy.y)
      const rise=Number(keys.has('Space')||keys.has('KeyE'))-Number(keys.has('KeyC')||keys.has('KeyQ'))
      if(wish.lengthSq()||turn||pitch||rise)manual()
      if(auto){
        second=Math.min(90,second+dt)
        route(second,eye,gaze)
        pos.lerp(eye,Math.min(1,dt*5,dt*11/Math.max(.01,pos.distanceTo(eye))))
        gaze.sub(eye).normalize()
        angles.set(Math.asin(gaze.y),Math.atan2(-gaze.x,-gaze.z),0)
        rot.y+=Math.atan2(Math.sin(angles.y-rot.y),Math.cos(angles.y-rot.y))*(1-Math.exp(-dt*4))
        rot.x=damp(rot.x,angles.x,4,dt)
        vel.setScalar(0)
        if(second===90){paused=false;pilot(false)}
      }else{
        rot.y+=turn*dt*1.4;rot.x=clamp(rot.x+pitch*dt*1.4,-1.53,1.53)
        wish.applyQuaternion(camera.quaternion);wish.y+=rise
        wish.clampLength(0,1).multiplyScalar(keys.has('ShiftLeft')||keys.has('ShiftRight')?14:6)
        vel.lerp(wish,1-Math.exp(-dt*7));pos.addScaledVector(vel,dt)
      }
      floor.constrain(pos,old)
    }
    let last=performance.now(),active=-1
    function frame(now){
      const dt=clamp((now-last)/1000,0,.08)
      last=now;time+=dt;old.copy(pos);steer(dt)
      const day=sea(time,camera)
      hemi.intensity=.21+1.09*day;sun.intensity=.17+1.83*day
      torch.intensity=lit?285*(1-.93*day):0
      floor.tick(time,camera,canvas.height);pod(time-origin,camera);jelly(time,camera);ribbon(time,camera);audio.tick(day)
      const station=pos.z>-50?0:pos.z>-112?1:pos.z>-151?2:3
      if(active!==station){
        $('#station').textContent=stations[station].textContent
        active=station;stations.forEach((b,i)=>b.setAttribute('aria-pressed',i===active))
      }
      setBearing(T.MathUtils.euclideanModulo(-Math.round(rot.y*180/Math.PI),360),'compass',undefined,hud.getRootNode())
      $('#depth').textContent=(-pos.y).toFixed(1)
      $('#depth-bar').style.transform='scaleX('+clamp(-pos.y/150,0,1)+')'
      ink.update(dt);ink.begin()
      renderer.render(scene,camera)
      if(ink.code.active)ink.end()
      requestAnimationFrame(frame)
    }
    frame(last);$('#loading').remove()
    if(location.hash==='#ocean-qa')window.ocean={camera,renderer,scene,goto,get auto(){return auto},get elapsed(){return second},seek(t){second=clamp(t,0,90);fly()}}
  }catch(e){
    $('#loading').textContent='入水失败，请检查浏览器的 WebGL 2 支持。'+e.message
    console.error(e)
  }
}
