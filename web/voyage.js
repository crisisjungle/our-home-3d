import {MathUtils} from 'three'
import {$,close,toast} from './ui.js'
import {createAtlas} from './atlas.js'
import {pilot} from './iceland/flight.js'
import {flightHUD,launchDialog,shortcuts} from './iceland/hud.js'
import {excursion} from './iceland/excursion.js'
import {berths} from './iceland/mooring.js'

import {isSkyland} from './skylands/scene.js'
import {liftSound,windscape} from './airship/sound.js'
import {datum,draft,orbit,sail,retune,trim,ground} from './airship/pilot.js'
import {ticket,deck,staff,counter,instruments} from './airship/panel.js'
import {write,labelAction} from './hud.js'
import {guide,initialYaw} from './airship/guide.js'
import {crossingLens} from './code-world/itinerary.js'
import {cockpit} from './airship/crew.js'
import {maxLift,minLift} from './airship/lift.js'
import {flightDeck,yoke} from './airship/flightdeck.js'
import {suspension} from './airship/motion.js'
import {flightRush} from './airship/rush.js'
import {board,flightKeys} from './ocean/boarding.js'
import {photograph} from './snapshot.js'

const {clamp,damp}=MathUtils
function setupVoyage({api,net,life,archive,viewWindow,keys,joy,standInHall,eyeHeight,clear,prepare,unlock}){
 const hud=$('journey'),camera=api.camera
 const initial={active:false,external:false,cockpit:false,motion:null,balloons:18,x:0,z:0,alt:0,v:0,speed:0,yaw:0,orbit:Math.PI-.32,tilt:.11,zoom:1,turn:0,setting:0,level:0}
 const f={...initial},route=guide(f)
 const helm=flightDeck(),rush=flightRush()
 let physics=null,heading=0,altitude=0,briefMirror=0,pinnedMirror=false
 let winchTarget=0,winchDelay=0,liftBeforeSkim=18
 let diveReady=false,loweredForDive=false,cabin=null,skyline=null
 let direct=false,manualLevel=null,seaFix=null,entryYaw=0,verticalRepeat=0,boardingFailed=false
 let tap=0,tapLeft=0,followCrossing=false
 const presses=new Map()
 const atlas=createAtlas({api,viewWindow,flight:f})
 const ice=pilot(f,atlas.outside)
 const {sceneMode,nextWindow,waterSounds,soundTick,stepSound}=shortcuts(atlas,viewWindow,life)
 const inIceland=()=>atlas.id==='iceland'
 let mode='',boost=false,visited=false,ambient=null
 let paused=false,fov=67,activeKeys=new Set(),distance=0
 const crew=cockpit({net,f,atlas,initial,isPaused:()=>paused,
   onBoard(scene,state,role){
     const pilotView=role==='pilot'&&$('start-cockpit')?.getAttribute('aria-pressed')==='true'
     if(atlas.id!==scene)atlas.choose(scene)
     atlas.setSky(state.sky)
     start(false,state,pilotView)
     if(role==='crew')switchCamera()
     toast(role==='crew'?'你是气球手 · 加球升高，剪绳下降':'双人飞屋已出发 · 邀请同伴按 T 加入')
   },
   onExit(message){if(f.active)end(message)},
   onLift:applyLift,onPause:setPaused,
   onChange(){
     if(f.active&&!inIceland())staff(crew,atlas)
     if($('crew-offer')&&$('modal').open)crew.offer($('crew-offer').dataset.to)
     $('voyage').classList.toggle('crew-waiting',!!crew.waiting)
   }
 })
 const down=(...ids)=>ids.some(id=>keys.has(id)||activeKeys.has(id))
 const shore=excursion({api,atlas,f,ice,down,joy,clear,showView,resetFov,viewWindow,standInHall,
   eyeHeight,unpause:()=>setPaused(false),stepSound,snapshot:()=>command('KeyO')})
 const stick=yoke(helm,()=>f.cockpit&&!paused&&!$('modal').open&&crew.role!=='crew')
 function look(x,y){
   if(f.hike)return shore.look(x,y)
   if(f.berth)shore.freeView()
   if(f.cockpit)return helm.look(x,y)
   if(x||y)followCrossing=false
   f.orbit-=x*.005;f.tilt=clamp(f.tilt+y*.004,inIceland()?-.19:-.54,1.16)
 }
 function showView(){
   briefMirror=0;pinnedMirror=false
   document.body.classList.toggle('cabin',!f.external)
   document.body.classList.toggle('at-helm',f.cockpit)
   write('flight-view',f.external?'进屋':'屋外')
   write('cockpit-view',f.cockpit?'屋外':'驾驶舱')
   $('cockpit-view').setAttribute('aria-pressed',f.cockpit)
   $('flight-view').setAttribute('aria-pressed',!f.external)
   write('next-window',f.cockpit?'回正':'换窗')
   labelAction('next-window',f.cockpit?'视线回正 · K':'切换窗景 · K')
   $('roof-view')?.setAttribute('aria-pressed',!f.cockpit)
 }
 function takeHelm(){
   if(f.berth)return
   const keep=f.external
   f.cockpit=!f.cockpit;f.external=true
   if(f.cockpit&&document.body.classList.contains('locked'))unlock()
   helm.center(true);showView()
   if(keep)stick.release()
   else clear()
   api.studio.shadow()
 }
 function switchCamera(){
   if(f.hike)return
   if(f.berth)shore.cancelAuto()
   f.external=!f.external;f.cockpit=false
   showView()
   if(!f.external){
     resetFov()
     if(!visited)viewWindow('balcony')
     visited=true
   }
   clear()
   api.studio.shadow()
 }
 function resetFov(){
   camera.fov=camera.aspect<1?78:67;camera.updateProjectionMatrix()
 }
 function end(message){
   if(!f.active)return
   discardSea();armDive(false)
   crew.leave();route.stop();silence()
   clear();paused=false
   shore.reset()
   activeKeys.clear()
   Object.assign(f,initial)
   physics?.dispose();physics=null;helm.dispose();rush.dispose()
   document.body.classList.remove('airborne','cabin','scenic','balloon-flight','at-helm')
   $('hide-hud').setAttribute('aria-pressed',false)
   mode=''
   hud.classList.remove('operator','delegated')
   hud.hidden=true;hud.replaceChildren()
   camera.fov=fov;camera.updateProjectionMatrix()
   if(inIceland()||isSkyland(atlas.id))viewWindow('balcony')
   api.studio.shadow()
   toast(typeof message==='string'?message:'已回到起点 · '+atlas.label())
 }
 function applyLift(delta){
   direct=false;manualLevel=null
   const previous=f.balloons
   f.balloons=clamp(previous+delta,minLift,maxLift)
   const change=f.balloons-previous
   if(!change){
     if(crew.role!=='pilot'||!crew.occupied)toast(delta>0?'已达到最大载球量':'需要保留六束安全气球')
     return
   }
   if(crew.role!=='crew'&&paused)setPaused(false)
   if(isSkyland(mode))retune(f,mode,change)
   liftSound(life.audio(),change)
   if(inIceland())ice.changeAltitude(change*6)
   else{
     counter(f,change)
     if(change<0&&f.cockpit&&!pinnedMirror&&!document.body.classList.contains('scenic')){
       briefMirror=2.65
       $('roof-view').setAttribute('aria-pressed',true)
     }
   }
   crew.publish()
 }
 function syncWinch(){
   const button=$('skim')
   if(!button)return
   const low=(winchTarget||f.balloons)===minLift
   write('skim',low?'拉升':'掠水')
   button.setAttribute('aria-pressed',low)
   labelAction('skim',low?'分批加球，回到先前的载球量 · H':'分批剪到 6 束，贴水滑行 · H')
 }
 function lift(delta){
   if(route.crossing)setGuide(false)
   armDive(false)
   life.activate();winchTarget=0
   if(!crew.changeLift(delta))applyLift(delta)
   syncWinch()
 }
 function stepWinch(dt){
   if(!winchTarget||crew.member)return
   winchDelay-=dt
   if(winchDelay>0)return
   const delta=winchTarget-f.balloons
   if(delta)applyLift(clamp(delta,-2,2))
   if(f.balloons===winchTarget)winchTarget=0
   winchDelay=.56
   syncWinch()
 }
 function skim(){
   if(crew.member||!$('skim'))return
   direct=false;manualLevel=null
   armDive(false)
   if(paused)setPaused(false)
   life.activate()
   if((winchTarget||f.balloons)===minLift)winchTarget=liftBeforeSkim
   else{
     liftBeforeSkim=winchTarget||f.balloons
     winchTarget=minLift
   }
   winchDelay=0;stepWinch(0)
 }
 function armDive(ready){
   diveReady=ready
   const button=$('submerge')
   if(!button)return
   button.setAttribute('aria-pressed',ready)
   labelAction('submerge',ready?'取消下潜 · U':'下降，触海后自动变成潜水小屋 · U')
   write('submerge',ready?'取消':'下潜')
 }
 function dive(){
   if(crew.member||!$('submerge')||cabin?.active)return
   if(diveReady){
     armDive(false)
     if(loweredForDive)skim()
     toast('已取消下潜')
     return
   }
   if(paused)setPaused(false)
   loweredForDive=(winchTarget||f.balloons)!==minLift
   if(loweredForDive)skim()
   else{
     // A manual climb can leave the six bundles trimmed to hover. U must
     // still target the sea even though the count already reads minimum.
     direct=false;manualLevel=null
     if(isSkyland(mode))retune(f,mode,0)
   }
   armDive(true)
   toast('触海后自动变形 · 再按 U 取消')
 }
 function discardSea(){
   cabin?.dispose();cabin=null;seaFix=null;skyline=null
 }
 function resumeFlight(data){
   const {x,z,y,yaw,keys:held,speed,quiet}=data||{}
   if(typeof data?.codeWorld==='boolean')api.studio.code.set(data.codeWorld?1:0)
   clear();armDive(false);winchTarget=0
   const water=isSkyland(mode)?-datum(mode):-atlas.base
   if(Number.isFinite(x)&&Number.isFinite(z)&&Number.isFinite(yaw)){
     f.yaw=entryYaw+yaw
     seaFix={x,z,ax:f.x,az:f.z}
     f.alt=water+clamp((y-.21)/.067,draft,isSkyland(mode)?99:27)
     f.v=held?.includes('Space')?29:0
   }else f.v=0
   f.level=f.alt;f.setting=f.balloons;manualLevel=f.alt
   f.turn=0
   const limit=isSkyland(mode)?82:29
   f.speed=Number.isFinite(speed)?clamp(speed/.067,-.64*limit,limit):0
   if(typeof quiet==='boolean'&&quiet!==document.body.classList.contains('scenic'))clean()
   // Rigging is reeled into the submarine. Start with the current lines
   // taut; loose balloons from before the dive have long since drifted off.
   atlas.outside.rig.stow()
   f.motion.release=0;f.motion.releaseAge=Infinity
   f.motion.frozen=false;f.motion.splash=0
   for(const code of flightKeys(new Set(held)))keys.add(code)
   direct=down('Space','KeyC')
   if(data?.sound&&isSkyland(mode)&&!ambient&&life.audio())sounds()
   syncWinch()
 }
 function seaView(water,t){
   if(!f.external||f.cockpit||f.zoom<.71||f.tilt<-.19||f.tilt>.65)return
   // Save the actual chase lens, including the current balloon release,
   // and the lens the pilot will return to above the waves.
   const view=cam=>({position:cam.position.clone().sub(atlas.outside.rig.group.position).toArray(),
     angle:cam.quaternion.toArray(),fov:cam.fov,aspect:cam.aspect})
   const back=camera.clone(false)
   orbit(back,{...f,alt:water+50,motion:{waterGap:50}},atlas.outside.heightAt,mode,t)
   return {inward:view(camera),outward:view(back)}
 }
 function approachSea(water,t){
   const gap=f.alt-water
   if(crew.member||!$('submerge')||paused||$('modal').open)return
   const manual=down('KeyC')&&!down('Space')
   if(gap>165&&cabin){cabin.dispose();cabin=null;skyline=null}
   if(!(manual||diveReady)){
     boardingFailed=false;skyline=null;return
   }
   if(gap<138&&!cabin&&!boardingFailed){
     cabin=board(resumeFlight,()=>{
       cabin=null;skyline=null;boardingFailed=true;armDive(false)
       toast('海域未能载入，松开后再按 C 可重试')
     })
   }
   if(gap>46||boardingFailed)return
   // Check the actual footprint at the cliff edge and under the keel at the
   // lighthouse. An approach over solid rock must never become a dive.
   const waterRoute=mode==='sea'||(mode==='cliffs'?
     ground(atlas.outside.heightAt,f.x,f.z)<=water+.001:atlas.outside.waterAt(f.x,f.z))
   if(!waterRoute)return
   const world=atlas.outside.landscape
   if(world?.skyline&&!skyline){
     const sky=skyline={at:performance.now(),pending:true}
     world.skyline(api.studio.renderer,f.x,water+18,f.z)
       .then(data=>{sky.data=data},()=>{/* Use the local sea sky if readback is unavailable. */})
       .finally(()=>{sky.pending=false})
   }
   if(gap>17||skyline?.pending&&performance.now()-skyline.at<160)return
   if(!cabin?.ready)return gap<2?'正在接近海面':''
   const first=!seaFix
   if(first)entryYaw=f.yaw
   const c=Math.cos(entryYaw),s=Math.sin(entryYaw)
   const dx=first?0:(f.x-seaFix.ax)*.067,dz=first?0:(f.z-seaFix.az)*.067
   const data={yaw:f.yaw-entryYaw,x:first?0:seaFix.x-c*dx+s*dz,
     z:first?0:seaFix.z-s*dx-c*dz,y:clamp(.21+gap*.067,.31,1.36),
     vy:clamp(f.v*.067,-2.8,-1.16),speed:f.speed*.067,
     held:flightKeys(keys),auto:diveReady||activeKeys.has('KeyC'),
     hidden:document.body.classList.contains('scenic'),audible:!!ambient,
     sky:skyline?.data,entryYaw,view:seaView(water,t),archive,codeWorld:api.studio.code.enabled}
   if(!cabin.enter(data))return
   skyline=null
   if(route.active)setGuide(false)
   armDive(false);winchTarget=0
   clear();unlock()
   f.motion.frozen=true;f.motion.splash=0
   silence()
 }
 // Short taps keep the two-bundle trim. Hold the exact same buttons for
 // fine vertical flight. A long press must not fire a trim on release.
 function winchButton(id,code,delta){
   const b=$(id)
   const idle=delta<0?'剪绳':'加球'
   let dragged=false
   b.onpointerdown=e=>{
     if(crew.member||e.button!==0||presses.has(code))return
     b.setPointerCapture(e.pointerId)
     dragged=false
     const timer=setTimeout(()=>{
       if(!b.isConnected||!b.hasPointerCapture(e.pointerId)||crew.member)return
       dragged=true
       // Resuming clears all earlier inputs. Retain this pointer's own
       // release hook so lifting the finger always ends vertical thrust.
       const finish=presses.get(code)
       presses.delete(code)
       verticalControl(code,true)
       presses.set(code,finish)
       activeKeys.add(code);b.classList.add('active')
       write(id,delta<0?'下降':'上升')
     },245)
     presses.set(code,()=>{
       clearTimeout(timer);presses.delete(code)
       activeKeys.delete(code);b.classList.remove('active')
       if(b.isConnected)write(id,idle)
     })
   }
   b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>presses.get(code)?.()
   b.oncontextmenu=e=>e.preventDefault()
   b.onclick=e=>{
     if(!dragged||!e.detail)lift(delta)
     dragged=false
   }
 }
 function verticalControl(key,touch=false){
   if(crew.member){
     lift(key==='Space'?2:-2)
     verticalRepeat=.46
     return
   }
   if(paused){setPaused(false);if(!touch)keys.add(key)}
   tap=key==='Space'?1:-1;tapLeft=.11
   if(inIceland())return
   if(route.active)setGuide(false)
   armDive(false);winchTarget=0
   direct=true
 }
 function trackHeight(){
   // The nearest balloon load follows a manually commanded altitude. On
   // release, buoyancy holds here until the next explicit trim or order.
   const delta=f.v*.12
   f.level=clamp(f.alt+delta,isSkyland(mode)?-datum(mode)+draft:-atlas.base+draft,660)
   manualLevel=f.level
   let n=minLift
   const level=k=>isSkyland(mode)?trim(mode,k):(k-12)*7
   while(n<maxLift&&f.level>.5*(level(n)+level(n+2)))n+=2
   if(f.balloons!==n){f.balloons=n;counter(f);syncWinch()}
   f.setting=n
 }
 function setPaused(value){
   if(paused===value)return
   paused=value;clear()
   // Publish one consistent stop state, including input between two frames.
   if(f.motion){
     f.motion.frozen=paused
     f.motion.splash=0
     if(paused)f.motion.rush=0
   }
   write('park',paused?'继续':'悬停')
   $('park').setAttribute('aria-pressed',paused)
 }
 function pause(){
   if(crew.role==='crew')return
   setPaused(!paused);crew.publish()
 }
 function start(tour=false,snapshot=null,firstPerson=false){
   if(f.active)return
   close();prepare();distance=0;fov=camera.fov
   Object.assign(f,initial,{active:true,external:true,cockpit:firstPerson})
   resetFov()
   document.body.classList.add('airborne')
   hud.hidden=false
   controls(!snapshot)
   if(snapshot){
     const {x,z,alt,v,speed,yaw,balloons}=snapshot
     Object.assign(f,{x,z,alt,v,speed,yaw,balloons})
     setPaused(snapshot.paused)
     counter(f)
   }
   if(tour&&inIceland())ice.tour(tour)
   update(0,0)
 }
 function depart(id,firstPerson=false){
   if(f.active||!isSkyland(id))return
   if(atlas.id!==id)atlas.choose(id)
   $('note').hidden=true
   start(false,null,firstPerson)
 }
 function sky(){
   if(crew.role==='crew')return
   atlas.setSky();crew.publish()
 }
 function clean(){
   const hidden=document.body.classList.toggle('scenic')
   $('clean-frame').setAttribute('aria-pressed',hidden)
   $('clean-frame').blur()
 }
 function changeScene(){
   if(crew.member)return toast('双人飞行请先返航，再选新的目的地')
   atlas.open()
 }
 function scopeToggle(){
   const button=$('roof-view')
   briefMirror=0;pinnedMirror=true
   button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true')
 }
 function instrumentsPass(target){
   if(!f.active||!f.cockpit)return
   const {renderer}=api.studio
   renderer.setRenderTarget(target)
   return helm.draw(renderer,f,heading,altitude,atlas.outside.landscape)
 }
 function afterDraw(){
   if(!f.active)return
   const {renderer,code}=api.studio
   if(!code.active){
     rush.draw(renderer,camera,f,atlas.outside.landscape?.lightMix)
     if(f.cockpit)helm.draw(renderer,f,heading,altitude,atlas.outside.landscape)
   }
   if((f.external&&!f.cockpit)||inIceland()||document.body.classList.contains('scenic'))return
   const frame=$('roof-view')
   if(frame?.getAttribute('aria-pressed')==='true')atlas.outside.rig.scope?.(renderer,frame,f.motion,code)
 }
 function windowToggle(){
   if(f.cockpit)helm.center()
   else if(inIceland())nextWindow()
   else if(isSkyland(atlas.id))viewWindow('next')
   else viewWindow(Math.abs(api.root.z-4.7)<1.25?'bay':'balcony')
 }
 function silence(){
   ambient?.stop();ambient=null
   $('wind-sound')?.setAttribute('aria-pressed',false)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&ambient)silence()})
 window.addEventListener('pagehide',silence)
 function sounds(){
   if(ambient)silence()
   else{
     life.activate()
     const ctx=life.audio()
     if(!ctx)return toast('请先回家打开声音')
     ambient=windscape(ctx)
   }
   $('wind-sound').setAttribute('aria-pressed',!!ambient)
 }
 function crossFalls(){
   if(f.active||crew.member)return
   depart('cliffs')
   api.studio.code.set(1)
   followCrossing=true
   crossingLens(f,0)
   setGuide(true,'crossing')
 }
 function setGuide(go,id=mode){
   if(!isSkyland(mode)||crew.role==='crew')return
   if(go){
     if(paused)setPaused(false)
     route.begin(id)
     boost=false;$('boost').setAttribute('aria-pressed',false)
   }else{
     if(route.crossing&&f.motion){
       f.level=f.alt
       f.setting=f.balloons
     }
     route.stop()
   }
   $('guide').setAttribute('aria-pressed',route.active)
   write('guide',route.active?'接管':'领航')
 }
 function toggleTour(){
   if(f.berth)return
   if(paused)pause()
   ice.tour()
 }
 function controls(takeoff=false){
   shore.reset()
   stick.release()
   discardSea()
   direct=boardingFailed=false;manualLevel=null
   diveReady=loweredForDive=false
   winchTarget=winchDelay=0;liftBeforeSkim=18
   mode=atlas.id;route.stop();f.setting=0;visited=!f.external
   physics?.dispose();physics=suspension(takeoff);f.motion=null;helm.center(true)
   if(!isSkyland(mode))silence()
   paused=boost=false;activeKeys.clear();f.turn=0
   document.body.classList.toggle('balloon-flight',!inIceland())
   document.body.classList.remove('scenic')
   $('hide-hud').setAttribute('aria-pressed',false)
   resetFov()
   if(inIceland())ice.reset()
   else Object.assign(f,{orbit:Math.PI-(mode==='cliffs'?(camera.aspect<.8?-.055:.164):.32),tilt:mode==='sea'?.12:mode==='cliffs'?-.072:.18,zoom:1.085})
   if(f.cockpit&&mode==='cliffs'&&!f.x&&!f.z)f.yaw=initialYaw(mode)
   hud.innerHTML=inIceland()?flightHUD:deck(atlas)
   for(const button of hud.querySelectorAll('[data-key]')){
     button.onpointerdown=e=>{
       button.setPointerCapture(e.pointerId)
       if(['Space','KeyC'].includes(button.dataset.key))verticalControl(button.dataset.key,true)
       activeKeys.add(button.dataset.key);button.classList.add('active')
     }
     button.onpointerup=button.onlostpointercapture=button.onpointercancel=()=>{activeKeys.delete(button.dataset.key);button.classList.remove('active')}
   }
   if(inIceland()){
     hud.querySelector('.steer').classList.add('ice-hands')
     shore.controls()
     $('tour').onclick=toggleTour
     $('boost').onclick=()=>{ice.toggleBoost();$('boost').setAttribute('aria-pressed',ice.boost)}
   }else{
     winchButton('less','KeyC',-2);winchButton('more','Space',2)
     if($('skim')){$('skim').onclick=skim;syncWinch()}
     if($('submerge'))$('submerge').onclick=dive
     if($('weather')){
       $('wind-sound').setAttribute('aria-pressed',!!ambient)
       $('wind-sound').onclick=sounds
       $('weather').onclick=sky
       $('guide').onclick=()=>setGuide(!route.active)
     }
     $('roof-view').onclick=scopeToggle
     $('clean-frame').onclick=clean
     $('pass').onclick=()=>$('invite').click()
     $('boost').onclick=()=>{if(route.active)setGuide(false);boost=!boost;$('boost').setAttribute('aria-pressed',boost)}
     staff(crew,atlas);counter(f);atlas.refreshSky()
   }
   $('park').onclick=pause
   showView()
   $('cockpit-view').onclick=takeHelm
   $('next-window').onclick=windowToggle
   $('flight-view').onclick=switchCamera;$('other-sky').onclick=changeScene
   $('homeport').onclick=end
 }
 function arrive(site=berths[0]){
   if(!inIceland())return
   if(!f.active)start()
   return shore.go(site,true)
 }
 function show(){
   if(f.active)return
   if(inIceland()&&!crew.waiting)return launchDialog(atlas,(tour,inside)=>{
     if(tour==='walk')return arrive()
     const seat=document.body.dataset.iceSeat
     start(tour,null,inside==='cockpit')
     if(inside&&inside!=='cockpit'){
       switchCamera()
       if(seat&&seat!=='balcony')viewWindow(seat)
     }
   })
   ticket(atlas,{start,depart,crew})
 }
 function command(key){
   if(f.active&&mode!==atlas.id)controls()
   if(f.active&&inIceland()&&shore.command(key))return true
   if(f.active&&(key==='Space'||key==='KeyC')){verticalControl(key);return true}
   if(f.active&&key==='KeyO'){
     api.studio.draw(instrumentsPass);afterDraw()
     const renderer=api.studio.renderer
     photograph(renderer.domElement,'飞屋旅行',toast,f.hike?renderer.getContext():null)
     return true
   }
   if(f.active&&key==='KeyF'){takeHelm();return true}
   if(f.cockpit&&key==='KeyK'){helm.center();return true}
   if(inIceland()){
     if(key==='KeyY'){atlas.setSky();return true}
     if(key==='KeyL'){atlas.setFlow();return true}
     if(key==='KeyN'){waterSounds();return true}
     if(key==='KeyZ'){sceneMode();return true}
     if(key==='KeyK'&&!f.external){nextWindow();return true}
     if(key==='KeyR'&&f.active){toggleTour();return true}
     if(key==='Escape'&&document.body.classList.contains('scenic')){sceneMode();return true}
   }
   if(!f.active)return false
   if(!inIceland()){
     if(key==='KeyZ'||(key==='Escape'&&document.body.classList.contains('scenic'))){clean();return true}
     if(key==='KeyM'&&isSkyland(mode)){sounds();return true}
     if(key==='KeyH'&&$('skim')){skim();return true}
     if(key==='KeyU'&&$('submerge')){dive();return true}
     if(key==='KeyR'&&isSkyland(mode)){setGuide(!route.active);return true}
     if(key==='KeyY'&&isSkyland(mode)){sky();return true}
     if(key==='KeyK'&&!f.external){windowToggle();return true}
     if(key==='KeyB'&&(!f.external||f.cockpit)){scopeToggle();return true}
     if(key==='KeyE'||key==='KeyQ'){lift(key==='KeyE'?2:-2);return true}
   }
   switch(key){
    case 'KeyT':case 'Escape':end();break
    case 'KeyV':switchCamera();break
    case 'KeyG':changeScene();break
    case 'KeyP':pause();break
    case 'Equal':case 'NumpadAdd':lift(2);break
    case 'Minus':case 'NumpadSubtract':lift(-2);break
   }
   return true
 }
 function update(dt,t){
   if(f.active){
     if(mode!==atlas.id)controls()
     let status=''
     const up=down('Space'),downward=down('KeyC')
     const liftInput=up||downward?Number(up)-Number(downward):tapLeft>0?tap:0
     tapLeft=Math.max(0,tapLeft-dt)
     const vertical=crew.member?0:liftInput
     if(crew.member&&liftInput&&(crew.role==='crew'||!crew.occupied)){
       verticalRepeat-=dt
       if(verticalRepeat<=0){lift(liftInput*2);verticalRepeat=.46}
     }
     if(crew.role==='crew'){
       const {x,z}=f
       crew.follow(dt)
       distance+=Math.hypot(f.x-x,f.z-z)
     }else if(!paused&&!$('modal').open){
       stepWinch(dt)
       const drive=(key,arrow)=>activeKeys.has(key)||keys.has(arrow)||(f.external&&down(key))?1:0
       const torque=clamp(drive('KeyA','ArrowLeft')-drive('KeyD','ArrowRight')+stick.turn,-1,1)
       const gas=clamp(drive('KeyW','ArrowUp')-drive('KeyS','ArrowDown')+stick.gas,-1,1)
       if(inIceland()){
         if(f.berth){
           const {x,z}=f
           shore.update(dt)
           distance+=Math.hypot(f.x-x,f.z-z)
         }else{
           status=ice.move(dt,torque,gas,vertical||Number(down('KeyE'))-Number(down('KeyQ')),down('ShiftLeft','ShiftRight'))
           distance+=Math.abs(f.speed)*dt
         }
       }else if(isSkyland(mode)){
         const fast=boost||down('ShiftLeft','ShiftRight')
         if(route.active&&(gas||torque||fast))setGuide(false)
         const input=route.active?route.drive():{steer:torque,drive:gas}
         if(input.level!==undefined){f.level=input.level;f.setting=f.balloons}
         if(route.crossing&&followCrossing)crossingLens(f,f.motion.time)
         status=sail(f,mode,atlas.outside.heightAt,dt,input.steer,input.drive,fast,vertical)
         if(input.done){setGuide(false);status='已抵达航线终点，继续自由飞行'}
         else if(status&&route.active&&!f.speed)setGuide(false)
         distance+=Math.abs(f.speed)*dt
       }else{
       f.turn=damp(f.turn,torque,7,dt)
       f.yaw+=dt*f.turn*.76
       const fast=boost||down('ShiftLeft','ShiftRight')
       const drag=1+.6*(f.motion?.wet||0)+.084*(f.motion?.cloud||0)
       f.speed=damp(f.speed,(fast?29:17)*gas/drag,1.7*drag,dt)
       // Forward follows the balcony sightline (+Z), also in the cabin.
       const dx=Math.sin(f.yaw)*f.speed,dz=Math.cos(f.yaw)*f.speed
       const nx=f.x+dx*dt,nz=f.z+dz*dt
       const ground=atlas.outside.heightAt(f.x,f.z)
       const limit=atlas.outside.heightAt(nx,nz)
       if(Math.hypot(nx,nz)>300){status='已到街区边缘，转向或后退';f.speed=0}
       else if(limit>f.alt-2.5&&limit>ground+.4){
         status='前方有建筑，请加气球或转向';f.speed=0
       }else{f.x=nx;f.z=nz;distance+=Math.abs(f.speed)*dt}
       // Damped buoyancy. More gas raises the equilibrium height.
       const floating=atlas.outside.waterAt(f.x,f.z)
       const bed=atlas.outside.heightAt(f.x,f.z)
       const lake=mode==='coast'||mode==='alpine'
       const low=floating?-atlas.base+draft:Math.max(lake?-atlas.base:0,bed+2)
       const target=Math.max(floating?low-7:0,manualLevel??(f.balloons-12)*7,floating?-Infinity:bed+3)
       f.v=vertical?damp(f.v,vertical*(fast?31:16),3.8,dt):clamp(f.v+dt*clamp((target-f.alt)*.95-1.7*f.v,-10,11),-12,12)
       f.alt=clamp(f.alt+dt*f.v,low,660)
       if(f.alt===low&&f.v<0||f.alt===660&&f.v>0)f.v=0
       }
       if(!inIceland()&&!crew.member&&(vertical||direct)){
         trackHeight();direct=!!vertical
       }
     }
     const mirror=$('roof-view')
     if(briefMirror>0&&!paused&&!$('modal').open){
       briefMirror-=dt
       if(briefMirror<=0)mirror?.setAttribute('aria-pressed',false)
     }
     const scope=(f.cockpit||!f.external&&!hud.classList.contains('delegated'))&&mirror?.getAttribute('aria-pressed')==='true'&&!document.body.classList.contains('scenic')
     const water=isSkyland(mode)?-datum(mode):['iceland','coast','alpine'].includes(mode)?-atlas.base:-Infinity
     physics.update(dt,f,{water,waves:atlas.outside.wake?.field,cloudAt:atlas.outside.cloudAt,
       frozen:paused||$('modal').open,showCanopy:!!(scope||f.external&&!f.cockpit)})
     if(f.berth?.contact){
       const factor=1-f.berth.contact
       f.motion.pitch*=factor;f.motion.roll*=factor;f.motion.heave*=factor
     }
     // player() prepared the apartment camera at the start of this frame.
     // Keep the flight pose in the last draw underneath the incoming sea.
     if(f.hike)shore.pose(camera)
     else if(f.cockpit)helm.pose(camera,f,dt)
     else if(f.external&&inIceland())ice.cameraPose(camera,t,dt)
     else if(f.external)orbit(camera,f,atlas.outside.heightAt,mode,t)
     const boarding=approachSea(water,t)
     if(cabin?.active)return
     if(boarding)status=boarding
     else if(diveReady&&!crew.member&&!paused&&!$('modal').open)
       status=status||((mode!=='sea'&&f.balloons===minLift&&Math.abs(f.v)<.2)
         ?'请驶向开阔海面，触水后自动下潜':'正在下降 · 触海后自动变形 · U 取消')
     const fast=(inIceland()?ice.boost:boost)||down('ShiftLeft','ShiftRight')
     // Keep the calibrated Iceland lens on automatic routes and when
     // the player hides the instruments to photograph the landscape.
     f.motion.sightseeing=inIceland()&&(!!f.berth||ice.touring||document.body.classList.contains('scenic'))
     rush.update(dt,camera,f,fast,inIceland()?67:isSkyland(mode)?82:29)
     if(ambient&&!life.audio())silence()
     ambient?.update(mode,f,paused)
     crew.publish(performance.now(),false)
     const bearing=(atlas.bearing-Math.round(f.yaw*180/Math.PI)%360+360)%360
     heading=bearing;altitude=f.alt+atlas.base+datum(mode)
     if(f.berth)shore.hud()
     else if(inIceland()){
       write('ice-name','教会山')
       write('tour',ice.touring?'接管':'环游')
       if($('tour').ariaPressed!==String(ice.touring)){
         $('tour').ariaPressed=String(ice.touring)
         labelAction('tour',ice.touring?'接管驾驶 · R':'沿岸环游 · R')
       }
       instruments(f,mode,paused,crew,{heading,altitude,distance,fast,guided:ice.touring,guideName:ice.name})
       const level=Math.round(clamp(altitude/1150,0,1)*100)
       if(level!==Number(hud.dataset.level)||!hud.dataset.level){
         hud.dataset.level=level
         hud.style.setProperty('--level',level+'%')
       }
     }else instruments(f,mode,paused,crew,{heading,altitude,distance,fast,guided:route.active})
     if(status!==hud.dataset.status){
       if(status)toast(status)
       write('route-alert',status)
       hud.dataset.status=status
     }
   }
   soundTick(f,paused)
   atlas.outside.tick(dt,t,f)
 }
 return {f,atlas,crew,route,stick,afterDraw,instrumentsPass,receiveCrew:crew.receive,depart,crossFalls,arrive,show,command,look,update,end,
   get paused(){return paused},
   get diving(){return !!cabin?.active},
   resetInput(){
     tapLeft=0;stick.release()
     for(const release of presses.values())release()
     activeKeys.clear()
     for(const b of hud.querySelectorAll('[data-key].active'))b.classList.remove('active')
   },
   zoom(v){
     if(f.hike)return shore.zoom(v)
     if(f.cockpit)return helm.zoom(v)
     if(f.berth)shore.freeView()
     followCrossing=false
     f.zoom=clamp(f.zoom+v*.0008,inIceland()?.53:.33,inIceland()?2.5:2.15)
   }}
}

export {setupVoyage}
