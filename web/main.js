import * as T from 'three'
import {p,Y,readHome,studio as makeStudio} from './studio.js'
import {makeWorld} from './physics.js'
import {createAvatar,animateAvatar,disposeAvatar,defaultAvatar,editAvatar} from './avatar.js'
import {connect} from './net.js'
import {setupStations} from './stations.js'
import {setupBath} from './plumbing.js'
import {examine} from './examine.js'
import {setupCupboards} from './cupboards.js'
import {storage} from './storage.js'
import {setupLife} from './life.js'
import {$,labels,icon,dialog,close,toast,rooms,showRooms,showList,invitation,help} from './ui.js'
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp
const canvas=$('view'),modal=$('modal')
const progress=(n,t)=>{$('boot').querySelector('i').style.width=n+'%';$('boot').querySelector('small').textContent=t}
const next=()=>new Promise(r=>requestAnimationFrame(()=>r()))
function nameTag(text){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=86
 const c=canvas.getContext('2d');c.beginPath();c.roundRect(2,3,380,80,40);c.fillStyle='#11362dd4';c.fill();c.fillStyle='#fff';c.textAlign='center';c.font='500 39px sans-serif'
 c.fillText(String(text).slice(0,14),192,57,340)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const m=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 m.scale.set(.65,.148,1);return m
}
async function main(){
 progress(21,'打开房间和家具…');await next()
 const studio=makeStudio(canvas),{scene,camera}=studio
 const {objects,rayTargets}=await readHome(scene)
 progress(55,'摆放 '+objects.length+' 个场景对象…');await next()
 const state=Object.create(null),peers=new Map(),keys=new Set(),joy=new T.Vector2(),ray=new T.Raycaster()
 let net,online=1,muted=false
 const send=patch=>net?.sendPatch(patch)
 const sim=await makeWorld(objects,send,studio.shadow)
 const root=new V(),eye=new V(),direction=new V(),origin=new V(),aim=new V()
 let landing=null,focus=null,seat=null,walking=false,third=false,yaw=0,pitch=-.198,distance=1.76,spin=0,locationName='',editor=false
 let name='朋友',config=defaultAvatar,me
 try{name=localStorage.getItem('home.nickname')||name;config=JSON.parse(localStorage.getItem('home.look'))||config}catch{}
 function character(c){
    if(me)disposeAvatar(me)
    config=c;me=createAvatar(c);scene.add(me);studio.shadow()
 }
 character(config)
 function rename(n){name=n;try{localStorage.setItem('home.nickname',name)}catch{}}
 function set(patch){Object.assign(state,patch);refresh();send(patch)}
 function wear(look){
    character({...config,...look})
    try{localStorage.setItem('home.look',JSON.stringify(config))}catch{}
    toast('glasses' in look?(config.glasses?'戴上了眼镜':'已摘下眼镜'):'已换装 · 按 V 查看')
 }
 const api={self:()=>me,look:()=>config,wear,studio,objects,state,scene,camera,set,toast,move:sim.move,held:sim.held,release:()=>sim.release()}
 const life=setupLife(api),stations=setupStations(api),bath=setupBath(api),store=storage(api),cup=setupCupboards(api)
 function refresh(){life.update(state);stations.update(state);bath.update(state);cup.update(state);studio.shadow()}
 function patch(data){
   if(data.$clear&&data.$clear!==state.$clear){resetHome(false);state.$clear=data.$clear}
   let changed=false
   for(const [k,v] of Object.entries(data)){
     if(/^o[0-9]+$/.test(k)){if(v)sim.remote(objects[+k.slice(1)],v);continue}
     if(k!=='$clear'){state[k]=v;changed=true}
   }
   if(changed)refresh()
 }
 function dropPeer(id){
    let a=peers.get(id);if(!a)return
    disposeAvatar(a.group);scene.remove(a.tag);a.tag.material.map.dispose();a.tag.material.dispose()
    peers.delete(id);studio.shadow()
 }
 function posePeer(id,pkt){
   const hash=JSON.stringify(pkt.avatar)+pkt.name
   let a=peers.get(id)
   if(!a||a.hash!==hash){
      dropPeer(id)
      const group=createAvatar(pkt.avatar||defaultAvatar),tag=nameTag(pkt.name||'朋友')
      group.position.set(pkt.x,pkt.y,pkt.z);scene.add(group,tag)
      peers.set(id,a={hash,group,tag,to:new V()})
   }
   a.pkt=pkt;a.to.set(pkt.x,pkt.y,pkt.z);studio.shadow()
 }
 net=connect({onPeer:posePeer,onLeave:dropPeer,onPatch:patch,onStatus:({online:isOn,count})=>{
   online=count;labels('invite','invite',isOn?'邀请 · '+count+' 人':'邀请朋友')
 }})
 progress(78,'调好光线…')
 function zone(){
   let {x,z}=root,y=-z
   return y<-.03?(x<1.92?(y< -3.728?'生活阳台':'厨房'):(y< -3.39?'休闲阳台':'卧室')):y>3.68?(x>2.14?'卫生间':'玄关'):x<2?'工作区':'客厅'
 }
 function place(){
   let n=zone();if(n===locationName)return
   locationName=n;$('place').innerHTML=icon('nav')+n+icon('down')
 }
 function viewMode(t){
    third=t;me.visible=third
    labels('person',third?'third':'first',third?'第三人称':'第一人称')
    $('person').ariaLabel=third?'切至第一人称':'切至第三人称'
    studio.shadow()
 }
 function look(v){
   const d=v.clone().sub(root).sub(new V(0,eyeHeight(),0)).normalize()
   yaw=Math.atan2(-d.x,-d.z);pitch=clamp(Math.asin(d.y),-1.39,1.35)
 }
 function go(i){
    if(seat)stand()
    const [n,x,y,tx,ty,tz]=rooms[i]
    root.copy(p(x,y,0));look(p(tx,ty,tz));select(null);place()
    if(!third){
      camera.position.copy(root);camera.position.y+=eyeHeight()
      camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld(true)
    }
    studio.shadow()
 }
 const height=()=>clamp(Number(config.height)||165,130,192)*.01
 function eyeHeight(){return seat?(seat.pose==='lie'?.146:height()*.439):height()*.912}
 function pointAt(o){
   if(seat)stand()
   const r=rooms.findIndex(([n])=>n===o.userData.zone)
   go(r<0?0:r)
   if(/冰箱|磁贴|鸡蛋|小白菜|番茄|胡萝卜|橙子|纸盒牛奶/.test(o.name))go(8)
   if(/黑胶|遥控器|唱片/.test(o.name)&&o.userData.zone==='客厅')go(9)
   if(o.userData.zone==='厨房')root.copy(p(1.265,clamp(-o.position.z+.645,-3.29,-.36),0))
   if(o.userData.zone==='卧室'&&o.position.z>1.36)root.copy(p(2.75,-1.11,0))
   if(o.userData.zone==='客厅'&&o.position.z< -2.44)root.copy(p(2.733,1.524,0))
   if(o.userData.zone==='卫生间')root.copy(p(2.942,4.49,0))
   look(o.position);select(o);place()
 }
 const marker=new T.Box3Helper(new T.Box3(),0xffdf8c)
 marker.material.transparent=true;marker.material.opacity=.58;marker.material.depthWrite=false;marker.visible=false;scene.add(marker)
 function select(o,point=null){
   landing=point;focus=o;marker.visible=!!o&&!!o.userData.kg&&!sim.held()
   if(marker.visible)marker.box.setFromObject(o).expandByScalar(.004)
   actionRefresh(true)
 }
 const family=o=>[...new Set([...stations.family(o),...life.family(o),...store.family(o)])].filter(k=>k!==o&&k.visible)
 function original(o){
    if(!o)return
    if(seat)stand()
    if(sim.held())sim.release(null,true)
    store.restore(o)
    const members=[o,...family(o)]
    for(const k of members)sim.move(k,k.initial,k.original)
    if(/双门冰箱|冰箱冷藏门/.test(o.name))set({fridgeOpen:false})
    if(o.name==='纱门')set({meshDoor:false})
    if(o.name==='路由柜右门')set({sideDoor:false})
    select(null);toast(o.name+' 已归位')
 }
 function resetHome(sendReset=true){
    if(seat)stand()
    sim.reset();focus=null;marker.visible=false
    let data={}
    for(const k of Object.keys(state)){data[k]=null;delete state[k]}
    if(sendReset){
       for(const o of objects)data['o'+o.userData.id]=null
       state.$clear=Date.now();data.$clear=state.$clear;send(data)
    }
    refresh();go(0);toast('已恢复最初的布置')
 }
 function sit(info){
   if(!info)return
   if(sim.held())sim.release()
   seat={...info,from:root.clone(),previous:yaw,startThird:third}
   const sleeping=seat.pose==='lie'
   yaw=seatYaw();pitch=sleeping?.72:-.189
   if(third){yaw+=sleeping?1.42:2.59;pitch=sleeping?-.72:-.24}
   root.copy(life.pos(seat.root,seat.at));place()
   select(null);studio.shadow()
 }
 function seatYaw(){
    const d=new V(0,0,-1).applyAxisAngle(Y,seat.yaw).applyQuaternion(seat.root.quaternion)
    return Math.atan2(-d.x,-d.z)
 }
 function stand(){
   if(!seat)return
   root.copy(seat.from);yaw=seat.previous;pitch=-.187;seat=null;spin=0;place()
   select(null);studio.shadow()
 }
 function turnSeat(a){
   if(!seat||!seat.root.name.includes('转椅'))return
   const o=seat.root,r=new Q().setFromAxisAngle(Y,a),pivot=life.pos(o,seat.at)
   for(const m of [...family(o),o])sim.move(m,m.position.clone().sub(pivot).applyQuaternion(r).add(pivot),r.clone().multiply(m.quaternion))
   if(!third)yaw+=a
 }
 function take(o){
   if(!o?.userData.kg||!o.visible)return
   if(o.name==='黑胶唱片'&&state.playing)set({playing:false})
   if(sim.grasp(o,family(o),yaw)){select(null);studio.shadow()}
 }
 function release(hurl=false){
   if(!sim.held())return
   if(hurl&&sim.held().position.distanceTo(eye)>3.0)sim.follow(eye,direction,yaw,performance.now()*.001)
   sim.release(hurl?direction:null);select(null);studio.shadow()
 }
let lastSurface=null
 function hitXY(x,y,dist=5.25){
   lastSurface=null
   ray.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},camera)
   ray.far=dist
   const hits=ray.intersectObjects(rayTargets,false)
   for(const h of hits){
     const o=h.object.owner
     if(!o?.visible||sim.carrying(o)||!h.object.visible)continue
     if(h.object.material.name==='glass'&&!/移门|纱门|水杯|花瓶|玻璃瓶/.test(o.name))continue
     if(h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.84&&h.point.y<1.93)lastSurface=h.point.clone()
     return o
   }
   return null
 }
 function usable(o){return o&&!['floor','outside','decor'].includes(o.userData.role)&&!(/^(wall|ceiling)$/.test(o.userData.role)&&!/移门|吊灯|开关|纸灯笼|入户门/.test(o.name))}
 function center(){let o=hitXY(innerWidth/2,innerHeight/2);return usable(o)?o:null}
 let key='',actions=[],lastActions=0
 function choices(o){
   let h=sim.held(),a=[],add=(label,run,k)=>a.push({label,run,k})
   if(seat){
      add('起身',stand,'E')
      if(seat.root.name.includes('转椅')){
         add('向左转',()=>turnSeat(Math.PI/4),'Q')
         add('向右转',()=>turnSeat(-Math.PI/4),'D')
         add(spin?'停下':'转一圈',()=>spin=spin?0:Math.PI*2)
      }
      if(third)add('回到本人视野',()=>{viewMode(false);yaw=seatYaw();pitch=seat.pose==='lie'?.79:-.17},'V')
      if(!o)return a
   }
   let special=[...stations.actions(o,h),...bath.actions(o,h),...life.actions(o||h),...store.actions(o),...cup.actions(o)]
   if(!h&&!seat){
      const s=life.seatFor(o)
      if(s)special.unshift({label:s.pose==='lie'?'躺下':'坐下',run:()=>sit(s)})
   }
   for(let b of special)add(b.label,b.run,a.length===0?'E':'')
   if(h){
      if(landing)add('摆在这里',()=>{sim.place(landing);select(null);toast('已摆好')},a.length===0?'E':'')
      add('放下',()=>release(),'F');add('旋转',()=>sim.rotate(Math.PI/4),'Q');add('扔出去',()=>release(true),'空格');add('归位',()=>original(h),'R')
   }else if(!seat&&o?.userData.kg){
      add('拿起',()=>take(o),'F');add('细看',()=>examine(o))
      if(o.position.distanceTo(o.initial)>.025||Math.abs(o.quaternion.w)<.999)add('归位',()=>original(o),'R')
   }
   return a
 }
 function run(a){if(!a)return;life.activate();a.run();actionRefresh(true)}
 function actionRefresh(force=false){
   if(!force&&performance.now()-lastActions<110)return
   lastActions=performance.now()
   const h=sim.held(),o=focus||null
   actions=choices(o)
   const title=seat?seat.root.name:h?h.name+(o?'  →  '+o.name:''):o?.name||''
   const id=title+actions.map(a=>a.label).join(',')
   if(id===key&&!force)return
   key=id;$('actions').hidden=!actions.length
   $('actionname').textContent=title
   $('act').replaceChildren(...actions.map((b,i)=>{
      const btn=document.createElement('button')
      if(b.k){const k=document.createElement('kbd');k.textContent=b.k;btn.append(k)}
      btn.append(b.label);btn.onclick=()=>run(actions[i])
      return btn
   }))
 }
 function confirmReset(){
   dialog('恢复初始布置？','<p>物品归位，炉灶、音乐和其他互动恢复到刚进门时的状态。'+(online>1?'房间里的朋友也会一起重置。':'')+'</p><button class="main" id="yes">全部还原</button>')
   $('yes').onclick=()=>{close();resetHome()}
 }
 function mute(){muted=!muted;$('sound').innerHTML=icon(muted?'mute':'sound');life.mute(muted);stations.mute(muted);bath.mute(muted);toast(muted?'声音已关闭':'声音已打开')}
 function toggle(){viewMode(!third);if(seat){yaw=seatYaw()+(third?(seat.pose==='lie'?1.42:2.59):0);pitch=third?seat.pose==='lie'?-.72:-.24:seat.pose==='lie'?.79:-.17}}
 $('place').onclick=()=>showRooms(go)
 $('person').onclick=toggle
 $('dress').onclick=()=>{keys.clear();editor=true;editAvatar(config,c=>{
    character(c);viewMode(true);try{localStorage.setItem('home.look',JSON.stringify(c))}catch{}
 },()=>{editor=false})}
 $('invite').onclick=()=>invitation(net.invite(),online,name,rename)
 $('sound').onclick=mute;$('help').onclick=()=>help(studio.quality)
 $('things').onclick=()=>showList(objects,pointAt,original)
 $('reset').onclick=confirmReset
 const ctrl=e=>e.ctrlKey||e.metaKey||e.altKey
 window.addEventListener('keydown',e=>{
   if(modal.open||editor||ctrl(e))return
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
   keys.add(e.code);if(e.repeat)return
   switch(e.code){
    case 'KeyM':$('place').click();break
    case 'KeyB':$('things').click();break
    case 'KeyH':$('help').click();break
    case 'KeyV':toggle();break
    case 'Escape':if(seat)stand();else if(sim.held())release();else select(null);break
    case 'KeyF':if(sim.held())release();else if(!seat)take(focus||center());break
    case 'KeyE':{if(!focus&&!seat)select(center());run(actions[0]);break}
    case 'KeyQ':if(sim.held())sim.rotate(Math.PI/8);else if(seat)turnSeat(Math.PI/4);break
    case 'KeyD':if(seat)turnSeat(-Math.PI/4);break
    case 'KeyA':if(seat)turnSeat(Math.PI/4);break
    case 'Space':release(true);break
    case 'KeyR':{const o=sim.held()||focus;if(o?.userData.kg)original(o);break}
   }
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 let touch,lastTap={t:0},stickId
 function blur(){keys.clear();joy.set(0,0);touch=null;stickId=null;$('stick').firstChild.style.transform=''}
 addEventListener('blur',blur)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   if(editor||modal.open)return
   life.activate();stations.activate?.();canvas.setPointerCapture(e.pointerId)
   if(e.button===2){release(true);return}
   touch={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
 }
 canvas.onpointermove=e=>{
   if(!touch||e.pointerId!==touch.id)return
   let dx=e.clientX-touch.x,dy=e.clientY-touch.y
   touch.x=e.clientX;touch.y=e.clientY;touch.travel+=Math.abs(dx)+Math.abs(dy)
   if(touch.travel<4)return
   yaw-=dx*.005;pitch=clamp(pitch-dy*.0048,-1.46,1.43)
   if(focus||landing)select(null)
 }
 canvas.onpointerup=e=>{
   if(!touch||touch.id!==e.pointerId)return
   if(touch.travel<5){
     const o=hitXY(e.clientX,e.clientY)
     if(usable(o)||sim.held()&&lastSurface){
       select(o,sim.held()?lastSurface:null)
       if(o===lastTap.o&&performance.now()-lastTap.t<370)run(actions[0])
       else if(!actions.length)toast(o.name+' · 固定设施')
       lastTap={o,t:performance.now()}
     }else select(null)
   }
   touch=null
 }
 canvas.onpointercancel=()=>touch=null
 canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(sim.held())sim.offset(e.deltaY*.002)
    else if(third)distance=clamp(distance+e.deltaY*.002,.64,3.4)
    else{camera.fov=clamp(camera.fov+e.deltaY*.028,38,84);camera.updateProjectionMatrix()}
 },{passive:false})
 const stick=$('stick')
 stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e)}
 stick.onpointermove=e=>{
   if(e.pointerId!==stickId)return
   const b=stick.getBoundingClientRect();joy.set((e.clientX-b.left-52)/38,(e.clientY-b.top-52)/38).clampLength(0,1)
   stick.firstChild.style.transform='translate('+joy.x*35+'px,'+joy.y*35+'px)'
 }
 stick.onpointerup=stick.onpointercancel=blur
 function down(...k){return k.some(s=>keys.has(s))?1:0}
 function player(dt,t){
    const running=down('ShiftLeft','ShiftRight')
    const vec=new V(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joy.x,0,down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+joy.y).clampLength(0,1)
    walking=!seat&&vec.lengthSq()>.002&&!editor&&!modal.open
    if(walking){
       const d=vec.applyAxisAngle(Y,yaw).multiplyScalar(dt*(running?2.69:1.47))
       sim.walk(root,d.x,d.z);place()
       if(focus||landing)select(null)
    }
    if(seat){
       if(spin){const a=Math.min(spin,dt*3.25);turnSeat(a);spin-=a}
       root.copy(life.pos(seat.root,seat.at))
    }
    const pose=seat?.pose||(walking?running?'run':'walk':sim.held()?'carry':'idle')
    const facing=seat?seatYaw():yaw
    me.position.copy(root);me.rotation.y=facing;me.visible=third
    animateAvatar(me,pose,t)
    eye.copy(root);eye.y+=eyeHeight()
    if(seat?.pose==='lie')eye.add(new V(0,0,.58).applyAxisAngle(Y,facing))
    camera.rotation.set(pitch,yaw,0,'YXZ')
    direction.set(0,0,-1).applyQuaternion(camera.quaternion)
    if(!third)camera.position.copy(eye)
    else{
      origin.copy(root);origin.y+=seat?seat.pose==='lie'?.19:.47:1.119
      aim.copy(direction).negate().multiplyScalar(distance)
      aim.y+=.273
      let len=aim.length()
      aim.normalize()
      ray.set(origin,aim);ray.far=len+.06
      let nearest=ray.intersectObjects(rayTargets,false).find(h=>{
         const o=h.object.owner
         return o.visible&&o!==seat?.root&&!sim.carrying(o)&&(o.userData.role==='wall'||o.userData.role==='ceiling'||o.userData.role==='floor'||o.userData.kg>6)
      })
      if(nearest)len=Math.max(.08,nearest.distance-.073)
      camera.position.copy(origin).addScaledVector(aim,len)
      if(len<.46){me.visible=false;camera.position.copy(eye)}
      else camera.lookAt(origin.clone().addScaledVector(direction,.65))
    }
    if(sim.held())sim.follow(eye,direction,yaw,t)
    if(t-lastPose>.074){
       lastPose=t;net.sendPose({x:root.x,y:root.y,z:root.z,yaw:facing,name,pose,avatar:config})
       if(third)studio.shadow()
    }
    for(const a of peers.values()){
       const m=a.group;m.position.lerp(a.to,Math.min(1,dt*15));m.rotation.y=a.pkt.yaw
       const overlap=Math.hypot(m.position.x-root.x,m.position.z-root.z)<.34
       const near=Math.hypot(m.position.x-camera.position.x,m.position.z-camera.position.z)<.33
       m.visible=a.tag.visible=!(near||overlap)
       animateAvatar(m,a.pkt.pose,t);a.tag.position.copy(m.position)
       a.tag.position.y+=a.pkt.pose==='lie'?.44:a.pkt.pose==='sit'?1.14:Math.min(2.13,(a.pkt.avatar?.height||165)*.01+.18)
    }
 }
 let lastPose=-1,last=performance.now()
 function frame(now){
    const dt=clamp((now-last)/1000,.001,.065);last=now;let t=now*.001
    if(modal.open||editor)keys.clear()
    if(!editor){
      sim.tick(dt,t);player(dt,t);life.tick(dt,t);stations.tick(dt,t);bath.tick(dt,t);cup.tick(dt,t);actionRefresh()
      studio.draw()
    }
    requestAnimationFrame(frame)
 }
 viewMode(false);go(0);refresh();place()
 // Local inspection interface for scene tests and future object editing.
 if(location.hash==='#qa')window.home={api,sim,go,player,pointAt,select,run,release,turnSeat,stand,toggle,root,life,stations,bath,net,peers,resetHome,hitXY,get actions(){return actions},get seat(){return seat},get third(){return third},get me(){return me},get yaw(){return yaw}}
 progress(94,'准备入住…');await next();frame(performance.now());await next()
 $('boot').hidden=true
 window.addEventListener('pagehide',()=>net.close())
}
main().catch(e=>{progress(0,'暂时打不开，请用新版 Chrome 打开。'+e.message);console.error(e)})
