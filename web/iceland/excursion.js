import {MathUtils} from 'three'
import {$,toast} from '../ui.js'
import {write as label,setBearing,keyHints,labelAction} from '../hud.js'
import {base,origin} from './scene.js'
import {berths,findMooring,en,threshold} from './mooring.js'
import {walker,walkFrame,eyePose} from './ramble.js'
import {entryHall} from './porch.js'
import {trailMap} from './trail-map.js'
import {atVista,guidance,reached,vistaAt,vistaCamera} from './guide.js'

const {clamp,lerp,smoothstep,damp}=MathUtils
const metres=n=>n>=1000?(n/1000).toFixed(2)+' km':Math.round(n)+' m'
function walkingHints(mode,pairs){
  const hint=$('pilotHint')
  if(hint.dataset.mode===mode)return
  hint.dataset.mode=mode
  hint.innerHTML=keyHints(pairs)
}
export function excursion({api,atlas,f,ice,down,joy,clear,showView,resetFov,standInHall,
    eyeHeight,unpause,stepSound,snapshot}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let route=null,time=0,delay=0,exit=false,door=null,climb=0,target=null
  const land=()=>atlas.outside.landscape
  function sync(){
    const b=f.berth,p=f.hike,moored=b?.phase==='moored'
    const body=document.body
    body.classList.toggle('mooring',!!b)
    body.classList.toggle('ashore',moored)
    body.classList.toggle('hiking',!!p)
    if(!$('ice-land'))return
    $('ice-target').hidden=!p||!target
    $('ice-vista').hidden=!!target||!atVista(p)
    $('ice-shutter').hidden=!p?.photo||!!target||!land()?.canExpose
    if(!b){
      $('ice-land').disabled=false;label('ice-land','降落');labelAction('ice-land','就近降落 · H')
      return
    }
    label('ice-land',moored?'起飞':b.phase==='depart'?'起飞中':'取消降落')
    $('ice-land').disabled=b.phase==='depart'
    $('ice-run').setAttribute('aria-pressed',!!p?.run)
    labelAction('ice-land',$('ice-land').textContent+' · H')
  }
  function reset(){
    if(door){door.dispose();door=null}
    f.berth=f.hike=route=null
    exit=false;time=delay=climb=0;target=null
    sync()
  }
  function go(target,autoExit=false){
    if(!f.active||f.berth||atlas.id!=='iceland')return false
    const e=-origin.x-f.x,n=origin.z+f.z
    const dest=target??(Math.hypot(f.x,f.z)<9?berths[0]:{e,n,yaw:f.yaw})
    const site=findMooring(land().paths,dest.e,dest.n,dest.yaw)
    if(!site){
      toast('附近没有足够平坦的空地 · 飞向草坡或选择落点')
      return false
    }
    unpause();clear()
    if(f.cockpit){f.cockpit=false;showView();resetFov()}
    const dist=Math.hypot(e-site.e,n-site.n)
    route=ice.approachSite(site)
    f.berth={site,phase:'approach',name:dest.name||'附近空地',gear:0,contact:0,dist}
    exit=autoExit;time=delay=0
    $('boost').setAttribute('aria-pressed','false')
    if(!document.body.classList.contains('scenic'))$('note').hidden=true
    sync()
    return true
  }
  function hike(returning=false,fromDoor=false){
    const b=f.berth
    if(b?.phase!=='moored')return
    unpause()
    if(!fromDoor)clear()
    exit=false
    f.external=true;f.cockpit=false
    const p=walker(b.site,returning)
    if(fromDoor){
      p.x=clamp(api.root.x-2.7,threshold-.3,threshold+.3)
      p.z=clamp(api.root.z+.5,-4.075,-3.99)
      const [e,n]=en(b.site,p.x,p.z)
      p.e=e;p.n=n
      p.yaw=api.camera.rotation.y;p.pitch=api.camera.rotation.x;p.lead=0;p.stairs=false
    }
    if(returning){
      target=null
      const ground=land().paths.sample(p.e,p.n)
      p.floor=p.h=ground.h;p.kind=ground.kind;p.deck=false
      p.prints.push([p.e,p.n,p.h])
      p.travel=f.hike?.travel??0
    }
    f.hike=p
    standInHall(fromDoor?p:undefined)
    if(!door)door=entryHall(api)
    door.update(0)
    showView();sync()
    $('note').hidden=true
  }
  function board(pose){
    if(!f.hike)return
    door.update(-1)
    f.hike=null;f.external=false;target=null
    clear();resetFov();showView()
    standInHall(pose)
    sync()
  }
  function back(){
    const p=f.hike
    if(!p)return
    if(p.deck&&p.z> -8.8)board()
    else if(p.deck)face()
    else if(Math.hypot(p.x-threshold,p.z+f.berth.site.end)<1.37)board()
    else hike(true)
  }
  function leave(){
    const b=f.berth
    if(!b||f.hike||b.phase==='depart')return
    exit=false;clear();unpause()
    if(b.phase==='approach'){
      const airborne=b.gear===0
      ice.hold()
      if(airborne){reset();return}
    }
    // Always rise vertically at this location before releasing to the pilot.
    climb={alt:f.alt,gear:b.gear,contact:b.contact,to:Math.max(f.alt+5.6,route.alt+5.4)}
    b.phase='depart';time=0;sync()
  }
  function toggle(){
    if(f.hike)return false
    if(f.berth)leave()
    else go()
    return true
  }
  function controls(){
    $('ice-land').onclick=()=>toggle()
    $('ice-exit').onclick=()=>hike()
    $('ice-run').onclick=()=>run()
    $('ice-board').onclick=back
    $('ice-face').onclick=face
    $('ice-map').onclick=map
    $('ice-target').onclick=()=>mark(null)
    $('ice-vista').onclick=compose
    $('ice-shutter').onclick=shutter
    $('ice-photo').onclick=snapshot
    sync()
  }
  function mark(dest){
    target=dest
    $('ice-target').hidden=!target
    // The map can close between two animation frames. Publish the
    // chosen direction together with the button, including on touch.
    if(target&&f.hike)hud()
  }
  function map(){
    clear()
    trailMap(land(),f,{go,mark,face,target})
  }
  function run(){
    const p=f.hike
    if(p){p.run=!p.run;sync()}
  }
  // Turn the player's actual head and lens, without changing position,
  // the railings, the time of day or the height set in the home profile.
  function turnTo(p,yaw,look){
    const turn=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))
    p.face={t:0,duration:.34+.24*Math.abs(turn),turn,look,yaw:p.yaw,pitch:p.pitch}
    p.lead=0;p.stairs=false
  }
  function frameVista(p){
    const aspect=p.photo.aspect=api.camera.aspect
    const {bearing,lens,pitch}=vistaCamera(aspect,p)
    turnTo(p,Math.PI-f.yaw-bearing,pitch)
    p.zoomGoal=lens
  }
  function compose(){
    const p=f.hike
    if(!atVista(p)||target)return
    $('note').hidden=true
    if(p.photo){
      const {yaw,pitch,lens}=p.photo
      p.photo=null;p.zoomGoal=lens
      turnTo(p,yaw,pitch)
      return
    }
    p.photo={yaw:p.yaw,pitch:p.pitch,lens:p.zoomGoal??p.lens,instant:false}
    frameVista(p)
  }
  function shutter(){
    const photo=f.hike?.photo
    if(!photo||target||!land().canExpose)return
    photo.instant=!photo.instant
    toast(photo.instant?'即时快门，定格水花':'慢门，停稳后拍出水丝')
  }
  function face(){
    const p=f.hike
    if(!p)return
    if(p.photo){p.zoomGoal=p.photo.lens;p.photo=null}
    const gap=Math.hypot(p.x-threshold,p.z+6.39)
    const angle=p.deck?Math.PI:Math.atan2(p.x-threshold,p.z+6.39)
    // Frame the canopy from the trail. At the stair the useful landmark
    // is the entrance itself, especially if the house is uphill.
    const lift=smoothstep(gap,9,18)*(1-smoothstep(gap,48,82))
    const look=p.deck?.08:clamp(Math.atan2(f.berth.site.h+2.3+4.66*lift-p.floor,gap),-.57,.453)
    turnTo(p,angle,look)
  }
  function command(key){
    if(key==='KeyM'){map();return true}
    if(key==='KeyH'&&!f.hike)return toggle()
    if(!f.berth)return false
    if(f.hike){
      if(key==='KeyB')back()
      if(key==='KeyR')run()
      if(key==='KeyF')face()
      if(key==='KeyC')compose()
      if(key==='KeyJ')shutter()
      if(['KeyO','KeyY','KeyL','KeyN','KeyZ','KeyG','Escape','KeyT'].includes(key))return false
      return true
    }
    if(key==='KeyE'&&f.berth.phase==='moored'){hike();return true}
    if(key==='KeyP'&&f.berth.phase==='moored')return true
    if(key==='KeyV'||key==='KeyK')exit=false
    return ['KeyR','KeyF','KeyQ','KeyE','Equal','NumpadAdd','Minus','NumpadSubtract','Space','KeyC'].includes(key)
  }
  function update(dt){
    const b=f.berth
    time+=dt
    if(b.phase==='approach'){
      route.fly(Math.min(time,route.span))
      b.gear=smoothstep(time,route.span-1.37,route.span+.35)
      if(time>=route.span){
        f.x=route.x;f.z=route.z;f.alt=route.alt;f.yaw=b.site.yaw
        b.phase='descent';time=0
        b.drop=Math.max(2.64,(route.alt+base-b.site.h)/5.6)
      }
    }else if(b.phase==='descent'){
      b.gear=smoothstep(time,-1.37,.35)
      const ease=smoothstep(time,0,b.drop)
      f.alt=lerp(route.alt,b.site.h-base,ease)
      b.contact=smoothstep(ease,.28,.965)
      if(time>=b.drop){
        f.alt=b.site.h-base;b.phase='moored';b.contact=1
        ice.hold();time=0;delay=.92
        sync()
      }
    }else if(b.phase==='depart'){
      const span=Math.max(2.91,(climb.to-climb.alt)/6)
      const u=smoothstep(time,0,span)
      f.alt=lerp(climb.alt,climb.to,u)
      b.gear=climb.gear*(1-smoothstep(u,.11,.82))
      b.contact=climb.contact*(1-smoothstep(u,.02,.54))
      if(time>=span){
        f.alt=climb.to;ice.hold();reset()
        return
      }
    }else if(exit){
      delay-=dt
      if(delay<=0)hike()
    }else if(!f.external&&Math.abs(api.root.x-1.216)<.334&&api.root.z< -4.49&&
        Math.cos(api.camera.rotation.y)>.71&&(down('KeyW')||joy.y< -.36)){
      hike(false,true)
    }
    if(exit&&f.external&&!b.freeView){
      const reveal=smoothstep(time,0,route.span)
      const ease=b.phase==='approach'?reveal:1
      f.zoom=damp(f.zoom,lerp(1,.816,ease),2.24,dt)
      f.tilt=damp(f.tilt,lerp(.164,.119,ease),2.24,dt)
      f.orbit=damp(f.orbit,Math.PI-.466-.35*ease-f.yaw,2.24,dt)
    }
    if(f.hike){
      const p=f.hike
      if(p.photo&&!atVista(p)){
        p.zoomGoal=p.photo.lens
        p.photo=p.face=null
      }else if(p.photo){
        if(down('ArrowLeft','ArrowRight','KeyQ','KeyE','PageUp','PageDown'))p.photo.manual=true
        if(!p.photo.manual&&p.photo.aspect!==api.camera.aspect)frameVista(p)
      }
      if(walkFrame(land().paths,b.site,p,dt,down,joy,stepSound,reduced.matches)){
        board(p)
      }else door.update(p.entry?p.leaf:-1)
    }
  }
  function hud(){
    const p=f.hike,b=f.berth
    if(!b)return
    const {site,phase}=b
    const onFoot=!!p
    const heading=p?180-(p.yaw+f.yaw)*180/Math.PI:-f.yaw*180/Math.PI
    const bearing=((Math.round(heading)%360)+360)%360
    const status=phase==='descent'?'正在降落':phase==='depart'?'正在起飞':'已落地'
    label('ice-name',onFoot?'教会山':b.name)
    label('height',String(Math.round(onFoot?p.h:base+f.alt)))
    label('climb',onFoot?'徒步':phase==='approach'?'前往落点':status)
    setBearing(bearing)
    if(p){
      const gap=Math.hypot(p.x-threshold,p.z+6.39)
      const aim=p.yaw-Math.atan2(p.x-threshold,p.z+6.39)
      $('ice-arrow').style.transform='rotate('+aim.toFixed(3)+'rad)'
      $('ice-arrow').hidden=!!target?.returning
      label('ice-dist',target?.returning?'看向家':'家 · '+metres(gap))
      label('ice-board',p.deck?p.z> -8.8?'进屋':'面向门口':
        Math.hypot(p.x-threshold,p.z+site.end)<1.37?'直接进屋':'回到门前')
      if(target){
        const {aim,left,gap}=guidance(p,target)
        const de=aim[0]-p.e,dn=aim[1]-p.n
        const bearing=Math.PI-p.yaw-f.yaw
        $('target-arrow').style.transform='rotate('+(Math.atan2(de,dn)-bearing).toFixed(3)+'rad)'
        label('target-dist',(target.name||'标记')+' · '+(target.path?'':'直线 ')+metres(left))
        if(reached(p,target,{gap,left})){
          toast(target.vista?'到了，按 C 或点「'+target.vista+'」取景':target.returning?'到家了，沿楼梯进屋':'已到达标记附近')
          mark(null)
        }
      }
      const view=!target&&vistaAt(p)
      const frame=$('ice-vista')
      if(frame.hidden===!!view)frame.hidden=!view
      if(view){
        const text=(p.photo?'恢复视角':view.vista)+' · C'
        label('ice-vista',text)
        if(frame.title!==text)labelAction('ice-vista',text)
      }
      const button=$('ice-shutter')
      const show=!!(view&&p.photo&&land().canExpose)
      if(button.hidden===show)button.hidden=!show
      if(show){
        label('ice-shutter',p.photo.instant?'即时 · J':'慢门 · J')
        const title=p.photo.instant?'切换到慢门 · J':'切换到即时快门 · J'
        if(button.title!==title)labelAction('ice-shutter',title)
      }
      label('mileage',metres(p.travel)+' 步程')
      if(p.deck)walkingHints('porch',[['W','走动'],['B','回屋']])
      else walkingHints('walk',[['WASD','漫步'],['Shift','跑步'],['F','看向家'],['O','拍照']])
    }else{
      label('mileage',phase==='moored'?'冰岛 · 教会山':
        '距落点 '+metres(Math.hypot(site.e+origin.x+f.x,site.n-origin.z-f.z)))
      const view=['V',f.external?'进屋':'屋外']
      if(phase==='moored')walkingHints('moored-'+f.external,[['E','开门漫步'],view,['H','起飞']])
      else if(phase==='depart')walkingHints('depart',[view])
      else walkingHints('landing-'+f.external,[view,['H','取消降落']])
    }
  }
  function look(dx,dy){
    const p=f.hike
    if(p.photo&&(dx||dy))p.photo.manual=true
    p.stairs=false;p.face=null
    p.yaw-=.00315*dx
    p.pitch=clamp(p.pitch-.00315*dy,-1.42,1.42)
  }
  function zoom(delta){
    const p=f.hike
    const limit=Math.max(p.zoomGoal??p.lens,1.16)
    p.photo=null
    p.zoomGoal=clamp((p.zoomGoal??p.lens)+delta*.00069,.52,limit)
  }
  function pose(camera){
    const p=f.hike
    api.self().visible=false
    eyePose(camera,p,f.berth.site,eyeHeight())
  }
  return {update,go,reset,command,controls,hud,look,zoom,pose,hike,back,
    freeView(){if(f.berth)f.berth.freeView=true},cancelAuto(){exit=false}}
}
