import * as T from 'three'
import {p,Y,readHome,studio as makeStudio} from './studio.js'
import {makeWorld} from './physics.js'
import {findView} from './sight.js'
import {makePlacement} from './placement.js'
import {createAvatar,separateArms,animateAvatar,disposeAvatar,defaultAvatar,editAvatar} from './avatar.js'
import {controls} from './controls.js'
import {connect} from './net.js'
import {setupStations} from './stations.js'
import {setupBath} from './plumbing.js'
import {examine} from './examine.js'
import {setupCupboards} from './cupboards.js'
import {storage} from './storage.js'
import {setupLinen} from './linen.js'
import {setupBaskets} from './baskets.js'
import {setupHousehold} from './household.js'
import {setupFixtures} from './fixtures.js'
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
 const placement=makePlacement(scene,sim,rayTargets,validHit)
 const root=new V(),eye=new V(),direction=new V(),origin=new V(),aim=new V()
 let nextHint=0,crouched=false
 let landing=null,focus=null,seat=null,walking=false,third=false,yaw=0,pitch=-.198,distance=1.76,spin=0,locationName='',editor=false
 let name='朋友',config=defaultAvatar,me
 try{name=localStorage.getItem('home.nickname')||name;config=JSON.parse(localStorage.getItem('home.look'))||config}catch{}
 function character(c){
    if(me)disposeAvatar(me)
    config=c;me=createAvatar(c);separateArms(me);scene.add(me);studio.shadow()
 }
 character(config)
 function rename(n){name=n;try{localStorage.setItem('home.nickname',name)}catch{}}
 function set(patch){Object.assign(state,patch);refresh();send(patch)}
 function wear(look){
    character({...config,...look})
    try{localStorage.setItem('home.look',JSON.stringify(config))}catch{}
    toast('glasses' in look?(config.glasses?'戴上了眼镜':'已摘下眼镜'):'已换装 · 按 V 查看')
 }
 const api={self:()=>me,look:()=>config,wear,studio,objects,state,scene,camera,set,toast,move:sim.move,held:sim.held,release:()=>sim.release(null,true),sim,root,rayTargets,take,readBook}
 const linen=setupLinen(api),fixtures=setupFixtures(api),baskets=setupBaskets(api),daily=setupHousehold(api)
 const life=setupLife(api),stations=setupStations(api),bath=setupBath(api),store=storage(api),cup=setupCupboards(api)
 function refresh(){
   nextHint=0
   prefs.update()
   if(focus?.removed)select(null)
   if(seat?.root.removed)stand()
   life.update(state);stations.update(state);bath.update(state);cup.update(state);linen.update();baskets.update();daily.update();studio.shadow()
 }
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
 const prefs=controls({api,lights:life.lights,net,select,zone,family,ready:()=>!seat&&!sim.held()})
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
   nextHint=0
   const d=v.clone().sub(root).sub(new V(0,eyeHeight(),0)).normalize()
   yaw=Math.atan2(-d.x,-d.z);pitch=clamp(Math.asin(d.y),-1.39,1.35)
 }
 function go(i){
    if(seat)stand()
    crouched=false
    const [n,x,y,tx,ty,tz]=rooms[i]
    root.copy(p(x,y,0));look(p(tx,ty,tz));select(null);place()
    if(!third){
      camera.position.copy(root);camera.position.y+=eyeHeight()
      camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld(true)
    }
    studio.shadow()
 }
 const height=()=>clamp(Number(config.height)||165,130,192)*.01
 function eyeHeight(){return seat?(seat.pose==='lie'?.146:height()*.439):height()*(crouched?.535:.912)}
 function pointAt(o){
   if(o.removed)return
   if(prefs.deleting)prefs.mode(false)
   if(seat)stand()
   if(sim.carrying(o)){toast('这件物品已经拿在手里');return}
   const cabinet=fixtures.reveal(o)||store.reveal(o)
   stations.microwave.reveal(o)
   if(stations.insideFridge(o)&&!state.fridgeOpen)stations.openFridge()
   const r=rooms.findIndex(([n])=>n===(cabinet||o).userData.zone)
   go(r<0?0:r)
   if(/冰箱|冷冻食品袋|门架 · |磁贴|小葱|鸡蛋|小白菜|番茄|胡萝卜|橙子|纸盒牛奶/.test(o.name))go(8)
   if(/黑胶/.test(o.name))go(9)
   if(stations.microwave.target(o))root.copy(p(1.321,.32,0))
   if(o.userData.zone==='厨房')root.copy(p(1.265,clamp(-o.position.z+.645,-3.29,-.36),0))
   if(o.userData.zone==='卧室'&&o.position.z>1.36)root.copy(p(2.75,-1.11,0))
   if(o.userData.zone==='客厅'&&o.position.z< -2.44)root.copy(p(2.733,1.524,0))
   if(o.userData.zone==='卫生间')root.copy(p(2.942,4.49,0))
   if(/阳台衣柜|衣柜顶门|衣柜 · |亚麻收纳箱/.test(o.name))go(10)
   if(/滚筒洗衣机|洗衣机舱门/.test(o.name))go(11)
   if(/玻璃水杯$/.test(o.name)&&o.userData.zone==='客厅')root.copy(p(2.54,2.5,0))
   if(cabinet){
     const view={
       '白色玄关鞋柜':p(1.372,-o.initial.z,0),
       '阳台衣柜':o.position.y>2.17?p(3.986,o.position.z>4.11?-4.647:-3.691,0):
         p(2.943,o.position.z>4.136?-4.211:-clamp(o.position.z,3.707,3.989),0),
       '窗边 · 象牙白收纳矮柜':p(3.592,-4.477,0),
       '飘窗 · 分格柜与台面':p(4.978,1.674,0),'白色路由柜':p(2.587,2.257,0),
       '奶油白浴室柜':p(o.position.x<3.87?3.279:4.075,5.075,0),'洗漱台右侧高柜':p(3.331,4.914,0),
       '电视旁四斗柜':p(4.439,1.456,0),'双门冰箱':p(1.851,.284,0)
     }[cabinet.name]
     if(view)root.copy(view.sub(cabinet.initial).applyQuaternion(cabinet.quaternion).add(cabinet.position))
   }
   if(cabinet?.name==='浴室镜柜'||/^浴室镜[柜门]$/.test(o.name))root.copy(p(3.817,4.949,0))
   if(/晾衣架 |晾衣横杆/.test(o.name))root.copy(p(1.365,-3.986,0))
   if(cabinet&&o.position.y<.72&&!sim.held()&&!['阳台衣柜','奶油白浴室柜'].includes(cabinet.name))crouched=true
   const target=o.position.clone()
   if(stations.insideFridge(o)){
     if(o.name.startsWith('门架 · ')){
       root.copy(p(.991,-.058,0))
       target.y+=o.extent.y*.374
     }
     if(o.position.y<.76&&!sim.held())crouched=true
     if(o.name.startsWith('胡萝卜')&&height()<1.5)root.copy(p(1.206,-o.position.z,0))
     if(o.name.startsWith('鸡蛋')){
       root.copy(p(1.002+Math.max(0,height()-1.65)*1.48,.113,0))
       target.y+=o.name==='鸡蛋托'?0:.018
       if(o.name==='鸡蛋托')target.z+=.082
     }
   }
   if(cabinet&&cabinet.name!=='奶油白浴室柜'){
     // Aim at the spine or handle on the front face of a deep shelf.
     const local=root.clone().sub(o.position).applyQuaternion(o.quaternion.clone().invert())
     const normal=new V()
     if(Math.abs(local.x)>Math.abs(local.z))normal.x=Math.sign(local.x)
     else normal.z=Math.sign(local.z)
     target.add(normal.multiply(o.extent).multiplyScalar(.442).applyQuaternion(o.quaternion))
   }
   if(cabinet?.name==='阳台衣柜'){
     if(target.y>2.17){
       target.y+=.03
       target.x+=.012
     }
     if(o.name==='亚麻收纳箱 2')target.z-=.068
   }
   if(o.userData.kg&&!third){
     const vantage={root,api,validHit,eyeHeight:eyeHeight(),lowHeight:!sim.held()&&!crouched?height()*.535:0}
     let view=findView({...vantage,o,target})
     if(view?.hidden){
       const bin=baskets.inside(o)
       if(bin){
         target.copy(bin.position)
         view=findView({...vantage,o:bin,target})
         if(!sim.held())toast('已选中'+o.name+'，按空格从'+bin.name+'取出')
       }else if(!sim.held())toast('物品有遮挡，已选中'+o.name+'，按空格拿起')
     }
     if(view&&!view.hidden){
       root.set(view.x,0,view.z)
       if(view.low)crouched=true
       target.copy(view.at)
     }
   }
   look(target);select(o);place()
 }
 const marker=new T.Box3Helper(new T.Box3(),0xffdf8c)
 marker.material.transparent=true;marker.material.opacity=.58;marker.material.depthWrite=false;marker.visible=false;scene.add(marker)
 function select(o,point=null){
   if(o?.removed)o=null
   nextHint=0;placement.show(null)
   landing=point;focus=o;marker.visible=!!o&&!!o.userData.kg&&!sim.held()
   if(marker.visible)marker.box.setFromCenterAndSize(o.position,o.extent).expandByScalar(.004)
   actionRefresh(true)
 }
 function family(o){
    const group=new Set([o,...stations.family(o),...life.family(o),...store.family(o),...fixtures.family(o),...daily.family(o)])
    for(const item of group){
      if(!linen.folded(item)&&!baskets.inside(item))for(const top of sim.supportedBy(item))group.add(top)
    }
    group.delete(o)
    return [...group].filter(k=>k.visible)
 }
 function original(o){
    if(!o)return
    if(seat)stand()
    if(sim.held()&&sim.held()!==o){release();if(sim.held())return}
    if(sim.held()===o)sim.release(null,true)
    const members=[o,...family(o)]
    const onRail=/^(晾衣架 |衣架 · 弯钩 |落地挂衣架 · )/.test(o.name)
    const attached=onRail?members.slice(1).map(k=>{
      const inv=o.quaternion.clone().invert()
      return [k,k.position.clone().sub(o.position).applyQuaternion(inv).add(o.initial),inv.multiply(k.quaternion)]
    }):[]
    linen.restore(o);store.restore(o);fixtures.restore(o)
    if(/帘/.test(o.name))set({['curtain'+o.userData.id]:null})
    if(onRail){
      sim.move(o,o.initial,o.original)
      for(const args of attached)sim.move(...args)
    }else for(const k of members)sim.move(k,k.initial,k.original)
    if(/双门冰箱|冰箱冷藏门/.test(o.name)){set({fridgeOpen:false});stations.tick(.5,performance.now()*.001)}
    stations.restore(o)
    fixtures.restoreHanging(o)
    baskets.restore(o)
    select(null);toast(o.name+' 已归位')
 }
 function resetHome(sendReset=true){
    if(prefs.deleting)prefs.mode(false)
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
   if(prefs.deleting)prefs.mode(false)
   crouched=false
   if(sim.held())release()
   if(sim.held())return
   linen.clearSeat(info)
   seat={...info,from:root.clone(),previous:yaw,startThird:third}
   const sleeping=seat.pose==='lie'
   yaw=seatYaw();pitch=sleeping?.72:-.189
   if(third){yaw+=sleeping?lieAngle():2.59;pitch=sleeping?-.454:-.24}
   root.copy(life.pos(seat.root,seat.at));place()
   select(null);studio.shadow()
 }
 function lieAngle(){return seat.root.name==='墨蓝双人沙发'?-1.64:1.42}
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
 function readBook(o){
   const pages=[
     ['窗边的午后','风从纱帘的缝隙钻进来，纸灯笼轻轻转了半圈。摇椅空着，书却翻到昨天读过的那一页。'],
     ['雨停以后','雨滴从窗沿落下，在玻璃上留下一条弯弯的线。厨房开始飘出米饭的香气。'],
     ['唱片的另一面','唱针落下之前，总有一小段沙沙声。我们等着第一个音符，也等窗外的灯一盏盏亮起来。']
   ]
   let i=o.userData.id%pages.length
   function turn(){
     const [title,body]=pages[i]
     dialog(o.name,'<h3>'+title+'</h3><p>'+body+'</p><button class="main" id="nextPage">下一页</button>')
     $('nextPage').onclick=()=>{i=(i+1)%pages.length;turn()}
   }
   turn()
 }
 function take(o){
   if(!o?.userData.kg||!o.visible)return
   if(prefs.deleting)prefs.mode(false)
   if(stations.microwave.inside(o)&&!state.microwaveOpen){
     toast(stations.microwave.busy()?'正在加热，完成后再开门':'先打开微波炉门');return
   }
   if(stations.microwave.busy()&&(o===stations.microwave.oven||o.name==='双门冰箱')){
     toast('请先停止微波炉加热');return
   }
   if(stations.insideFridge(o)&&!state.fridgeOpen){toast('先打开冷藏门');return}
   if(stations.frozen(o)&&!state[fixtures.panels.get(objects.find(k=>k.name==='冰箱冷冻门')).key]){
     toast('先打开冷冻门');return
   }
   if(sim.held()){
     if(sim.carrying(o))return
     release()
     if(sim.held())return
   }
   if(o.name==='黑胶唱片'&&state.playing)set({playing:false})
   if(o.name==='黑胶唱片'){
     const cover=objects.find(m=>m.name==='唱机透明防尘盖')
     const d=fixtures.panels.get(cover)
     if(state[d.key]&&o.position.distanceTo(life.pos(d.body,o.initial))<.12){
       const patch={}
       d.change(false,patch)
       set(patch)
     }
   }
   baskets.pickup(o)
   linen.pickup(o)
   if(sim.grasp(o,family(o),yaw)){
      if(crouched){
        const at=o.position.clone()
        crouched=false;look(at)
      }
      followHeld(performance.now()*.001)
      select(null);studio.shadow()
   }
 }
 function followHeld(t){
   eye.copy(root);eye.y+=eyeHeight()
   sim.follow(eye,yaw,t,height()/1.65)
 }
 function release(hurl=false,point=null){
   const o=sim.held()
   if(!o)return
   followHeld(performance.now()*.001)
   if(!hurl){
     const where=placement.resolve(point||surfaceAtCenter(),yaw)
     if(!where.valid){toast(where.reason);return}
     point=where.point
     linen.putDown(o)
     sim.place(point)
   }else{
     linen.putDown(o)
     sim.release(direction)
   }
   select(null);studio.shadow()
 }
 function validHit(h){
   const o=h.object.owner
   let mesh=h.object
   while(mesh&&mesh!==o){if(!mesh.visible)return false;mesh=mesh.parent}
   return o?.visible&&!sim.carrying(o)&&h.object.visible&&
     (h.object.material.name!=='glass'||/移门|纱门|玻璃门|防尘盖|玻璃杯|玻璃壶|电水壶|纯净水瓶|水杯|花瓶|玻璃瓶|冰箱|微波炉门|舱门/.test(o.name))
 }
 function surfaceAtCenter(){
   hitXY(innerWidth/2,innerHeight/2)
   return lastSurface
 }
 let lastSurface=null
 function hitXY(x,y,dist=5.25){
   lastSurface=null
   ray.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},camera)
   ray.far=dist
   const hits=ray.intersectObjects(rayTargets,false)
   for(const h of hits){
     const o=h.object.owner
     if(!validHit(h))continue
     if(h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.84&&h.point.y<1.93)lastSurface=Object.assign(h.point.clone(),{support:o})
     return o
   }
   return null
 }
 function usable(o){return o&&!['floor','outside','decor'].includes(o.userData.role)&&!(/^(wall|ceiling)$/.test(o.userData.role)&&!/移门|纱门|玻璃门|灯|开关|入户门|暖风面板|晾衣横杆/.test(o.name))}
 function center(){let o=hitXY(innerWidth/2,innerHeight/2);return usable(o)?o:null}
 function spaceAction(o,h){
   if(!o)return
   if(stations.microwave.target(o)||/^(滚筒洗衣机|洗衣机舱门)$/.test(o.name))return stations.actions(o,h).find(a=>a.space)
   if(h)return stations.returnCold(o,h)||fixtures.actions(o,h).find(a=>a.space)||linen.actions(o,h).find(a=>a.space)||daily.actions(o,h).find(a=>a.space)
 }
 function space(){
   if(seat||prefs.deleting)return
   const o=focus||center(),h=sim.held()
   const action=spaceAction(o,h)
   if(action){run(action);select(null)}
   else if(h)release(false,landing)
   else take(o)
 }
 let key='',actions=[],lastActions=0
 function choices(o){
   let h=sim.held(),a=[],add=(label,run,k,door=false)=>a.push({label,run,k,door})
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
   const fixture=stations.microwave.inside(o)?stations.microwave.oven:o
   let special=[...stations.actions(o,h),...fixtures.actions(fixture,h),...bath.actions(o,h),...life.actions(o||h),...store.actions(o),...cup.actions(o),...linen.actions(o,h),...daily.actions(o,h)]
   if(!h&&!seat){
      const s=life.seatFor(o)
      if(s?.root.name==='墨蓝双人沙发')special.unshift({label:'躺下',run:()=>sit({...s,at:p(4,3.058,.539),pose:'lie',yaw:Math.PI/2})})
      if(s)special.unshift({label:s.pose==='lie'?'躺下':'坐下',run:()=>sit(s)})
   }
   if(stations.microwave.target(o)&&h&&!state.microwaveOpen){
     const open=special.findIndex(b=>b.label==='打开微波炉门')
     if(open>0)special.unshift(...special.splice(open,1))
   }
   if(o&&((/^(滚筒洗衣机|洗衣机舱门)$/.test(o.name)&&state.washerOpen)||
     (stations.microwave.target(o)&&state.microwaveOpen))){
      // Keep E for the door while Space transfers a single item.
      const door=special.findIndex(b=>b.label==='关门'||b.label==='关上微波炉门')
      if(door>0)special.unshift(...special.splice(door,1))
   }
   // Double-click is attached to a mechanism, independent of the current
   // inventory, a mirror's reflection action, or the order of these buttons.
   const door=special.find(b=>b.door)
   const spaceTarget=special.find(b=>b.space)
   for(let b of special)add(b.label,b.run,b===door?'双击':b===spaceTarget?'空格':a.length===0?'E':'',b.door)
   if(h){
      if(h===life.lights.remote&&zone()==='客厅'){
        add('看向星星灯',()=>{
          const star=life.lights.star.o
          look(star.position.clone().add(new V(0,-.18,0)))
          select(star)
        })
      }
      if(landing)add('摆在这里',()=>release(false,landing),a.length===0?'E':'')
      add('放下',()=>release(false,landing),spaceTarget?'':'空格');add('旋转',()=>sim.rotate(Math.PI/4),'Q');add('扔出去',()=>release(true),'右键');add('归位',()=>original(h),'R')
   }else if(!seat&&o?.userData.kg){
      add('拿起',()=>take(o),spaceTarget?'':'空格');add('细看',()=>examine(o))
      if(o.position.distanceTo(o.initial)>.025||Math.abs(o.quaternion.w)<.999)add('归位',()=>original(o),'R')
      if(prefs.canRemove(o))add('删除',()=>prefs.remove(o))
   }
   return a
 }
 function run(a){if(!a)return;unlock();life.activate();a.run();actionRefresh(true)}
 function actionRefresh(force=false){
   if(!force&&performance.now()-lastActions<110)return
   lastActions=performance.now()
   const h=sim.held(),o=focus||null
   if(marker.visible&&o)marker.box.setFromCenterAndSize(o.position,o.extent).expandByScalar(.004)
   actions=choices(o)
   const title=seat?seat.root.name:h?h.name+(o?'  →  '+o.name:''):o?.name||''
   const id=title+actions.map(a=>a.label).join(',')
   if(id===key&&!force)return
   key=id;$('actions').hidden=!actions.length
   $('actionname').textContent=title
   $('act').replaceChildren(...actions.map((b,i)=>{
      const btn=document.createElement('button')
      if(b.label==='删除'){btn.className='remove';btn.innerHTML=icon('trash')}
      if(b.k){const k=document.createElement('kbd');k.textContent=b.k;btn.append(k)}
      btn.append(b.label);btn.onclick=()=>run(actions[i])
      return btn
   }))
 }
 function confirmReset(){
   dialog('恢复初始布置？','<p>已删除的物品也会恢复。物品归位，炉灶、音乐和其他互动恢复到刚进门时的状态。'+(online>1?'房间里的朋友也会一起重置。':'')+'</p><button class="main" id="yes">全部还原</button>')
   $('yes').onclick=()=>{close();resetHome()}
 }
 function mute(){muted=!muted;$('sound').innerHTML=icon(muted?'mute':'sound');life.mute(muted);stations.mute(muted);bath.mute(muted);toast(muted?'声音已关闭':'声音已打开')}
 function toggle(){viewMode(!third);if(seat){yaw=seatYaw()+(third?(seat.pose==='lie'?lieAngle():2.59):0);pitch=third?seat.pose==='lie'?-.454:-.24:seat.pose==='lie'?.79:-.17}}
 $('place').onclick=()=>showRooms(go)
 $('person').onclick=toggle
 $('dress').onclick=()=>{keys.clear();editor=true;editAvatar(config,c=>{
    character(c);viewMode(true);try{localStorage.setItem('home.look',JSON.stringify(c))}catch{}
 },()=>{editor=false})}
 $('invite').onclick=()=>invitation(net.invite(),online,name,rename)
 $('sound').onclick=mute;$('help').onclick=()=>help(studio.quality)
 $('things').onclick=()=>showList(objects,pointAt,original)
 $('reset').onclick=confirmReset
 $('lights').onclick=prefs.lighting
 $('settings').onclick=prefs.settings
 const ctrl=e=>e.ctrlKey||e.metaKey||e.altKey
 window.addEventListener('keydown',e=>{
   if(modal.open||editor||ctrl(e))return
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
   keys.add(e.code);if(e.repeat)return
   if(['KeyM','KeyB','KeyH'].includes(e.code))unlock()
   switch(e.code){
    case 'KeyN':set({night:!state.night});toast(state.night?'已切换到夜晚':'已切换到白天');break
    case 'KeyM':$('place').click();break
    case 'KeyB':$('things').click();break
    case 'KeyH':$('help').click();break
    case 'KeyC':
      if(!seat&&!sim.held()){
        crouched=!crouched
        if(focus)look(focus.position)
        nextHint=0
        toast(crouched?'蹲下查看 · 按 C 或走动站起':'已站起')
      }
      break
    case 'KeyV':toggle();break
    case 'Escape':if(prefs.deleting)prefs.mode(false);else if(seat)stand();else if(focus||landing)select(null);else if(sim.held())release();break
    case 'KeyL':if(locked())unlock();else canvas.requestPointerLock?.()?.catch(()=>toast('可直接移动鼠标转头'));break
    case 'Space':
    case 'KeyF':space();break
    case 'KeyE':{
      if(prefs.deleting)break
      const aimed=!focus&&!seat
      if(aimed){const o=center();select(o,sim.held()?lastSurface:null)}
      run(actions[0])
      if(aimed)select(null)
      break
    }
    case 'KeyQ':if(sim.held())sim.rotate(Math.PI/8);else if(seat)turnSeat(Math.PI/4);break
    case 'KeyD':if(seat)turnSeat(-Math.PI/4);break
    case 'KeyA':if(seat)turnSeat(Math.PI/4);break
    case 'KeyR':{const o=sim.held()||focus;if(o?.userData.kg)original(o);break}
   }
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 let touch,lastTap={t:0},stickId
 document.addEventListener('pointerdown',e=>{if(e.target!==canvas)lastTap={t:0}})
 const locked=()=>document.pointerLockElement===canvas
 function unlock(){if(locked())document.exitPointerLock()}
 let mouse=null
 function turn(dx,dy,gain=prefs.gain){
   if(sim.held())nextHint=0
   yaw-=dx*.0048*gain;pitch=clamp(pitch-dy*.0043*gain,-1.46,1.43)
   if(focus||landing)select(null)
 }
 canvas.onpointerenter=e=>{mouse=e}
 canvas.onpointerleave=()=>{mouse=null}
 document.addEventListener('pointerlockchange',()=>{mouse=null;touch=null})
 function blur(){mouse=null;keys.clear();joy.set(0,0);touch=null;stickId=null;$('stick').firstChild.style.transform=''}
 addEventListener('blur',blur)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   if(editor||modal.open)return
   life.activate();stations.activate?.()
   if(!locked())canvas.setPointerCapture(e.pointerId)
   if(e.button===2){release(true);return}
   touch={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
 }
 canvas.onpointermove=e=>{
   if(editor||modal.open)return
   const prev=mouse;mouse=e
   if(e.pointerType==='mouse'&&!touch){
     // Selecting something pauses free look so the action buttons remain reachable.
     if(locked())turn(e.movementX,e.movementY)
     else if(prev&&!prefs.deleting&&!focus&&!landing&&!e.altKey&&!e.buttons)turn(e.clientX-prev.clientX,e.clientY-prev.clientY)
     return
   }
   if(!touch||e.pointerId!==touch.id)return
   let dx=e.clientX-touch.x,dy=e.clientY-touch.y
   touch.x=e.clientX;touch.y=e.clientY;touch.travel+=Math.abs(dx)+Math.abs(dy)
   if(touch.travel<4)return
   turn(dx,dy,e.pointerType==='mouse'?prefs.gain:1)
 }
 function directLight(o){
   // A cabinet, extractor hood or remote has other functions of its own.
   if(!o||/浴室镜柜|油烟机/.test(o.name))return
   if(/开关/.test(o.name))return life.lights.actions(o)[0]
   const lamp=life.lights.switches.get(o)
   if(lamp)return {label:(lamp.on()?'关掉':'打开')+lamp.label,run:lamp.toggle}
 }
 function machineBusy(o){
   if(stations.microwave.target(o)&&stations.microwave.busy())return '加热中，请先停止加热'
   if(/^(洗衣机舱门|滚筒洗衣机)$/.test(o.name)&&state.wash&&Date.now()-state.wash<26000)return '洗衣中，请先停止洗衣'
 }
 canvas.onpointerup=e=>{
   if(!touch||touch.id!==e.pointerId)return
   const tapped=touch.travel<5
   touch=null
   if(!tapped){lastTap={t:0};return}
   const x=locked()?innerWidth/2:e.clientX,y=locked()?innerHeight/2:e.clientY
   const o=hitXY(x,y)
   unlock()
   const now=performance.now(),near=now-lastTap.t<420&&Math.hypot(x-lastTap.x,y-lastTap.y)<18
   // In delete mode the first tap can expose a second object right behind it.
   const twice=near&&(prefs.deleting||o&&o===lastTap.o)
   lastTap=twice?{t:0}:{o,t:now,x,y}
   if(prefs.deleting){
     if(!twice)prefs.remove(o)
     return
   }
   if(!usable(o)&&!(sim.held()&&lastSurface)){select(null);return}
   select(o,sim.held()?lastSurface:null)
   const light=directLight(o)
   if(light){
     if(!twice)run(light)
   }else if(twice){
     const busy=machineBusy(o)
     if(busy){toast(busy);return}
     run(actions.find(a=>a.door)||actions[0])
   }else if(!actions.length)toast(o.name+' · 固定设施')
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
       crouched=false
       const bulky=sim.grip()?.every(Boolean)
       const speed=bulky?(running?1.68:1.18):(running?2.69:1.47)
       const d=vec.applyAxisAngle(Y,yaw).multiplyScalar(dt*speed)
       sim.walk(root,d.x,d.z);place()
       if(focus||landing)select(null)
    }
    if(seat){
       if(spin){const a=Math.min(spin,dt*3.25);turnSeat(a);spin-=a}
       root.copy(life.pos(seat.root,seat.at))
    }
    const pose=seat?.pose||(walking?running?'run':'walk':sim.held()?'carry':crouched?'crouch':'idle')
    const facing=seat?seatYaw():yaw
    me.position.copy(root);me.rotation.y=facing;me.visible=third
    if(sim.held())followHeld(t)
    animateAvatar(me,pose,t,sim.grip())
    eye.copy(root);eye.y+=eyeHeight()
    if(seat?.pose==='lie')eye.add(new V(0,0,.58).applyAxisAngle(Y,facing))
    camera.rotation.set(pitch,yaw,0,'YXZ')
    direction.set(0,0,-1).applyQuaternion(camera.quaternion)
    if(!third)camera.position.copy(eye)
    else{
      origin.copy(root);origin.y+=seat?seat.pose==='lie'?.19:.47:crouched?.68:1.119
      aim.copy(direction).negate().multiplyScalar(seat?.pose==='lie'?Math.min(distance,1.46):distance)
      aim.y+=.273
      let len=aim.length()
      aim.normalize()
      ray.set(origin,aim);ray.far=len+.06
      let nearest=ray.intersectObjects(rayTargets,false).find(h=>{
         const o=h.object.owner
         return o.visible&&o!==seat?.root&&!sim.carrying(o)&&(o.userData.role==='wall'||o.userData.role==='ceiling'||o.userData.role==='floor'||o.userData.kg>6||o.userData.joint||/帘|衣柜|洗衣机|浴室柜/.test(o.name))
      })
      if(nearest)len=Math.max(.08,nearest.distance-.073)
      camera.position.copy(origin).addScaledVector(aim,len)
      if(len<.46){me.visible=false;camera.position.copy(eye)}
      else camera.lookAt(origin.clone().addScaledVector(direction,.65))
    }

    if(me.visible)camera.layers.enable(1)
    else{
      camera.layers.disable(1)
      me.visible=!!sim.held()
    }
    if(t-lastPose>.074){
       lastPose=t;net.sendPose({x:root.x,y:root.y,z:root.z,yaw:facing,name,pose,grip:sim.grip(),avatar:config})
       if(third)studio.shadow()
    }
    for(const a of peers.values()){
       const m=a.group;m.position.lerp(a.to,Math.min(1,dt*15));m.rotation.y=a.pkt.yaw
       const overlap=Math.hypot(m.position.x-root.x,m.position.z-root.z)<.34
       const near=Math.hypot(m.position.x-camera.position.x,m.position.z-camera.position.z)<.33
       m.visible=a.tag.visible=!(near||overlap)
       animateAvatar(m,a.pkt.pose,t,a.pkt.grip);a.tag.position.copy(m.position)
       a.tag.position.y+=a.pkt.pose==='lie'?.44:a.pkt.pose==='sit'?1.14:a.pkt.pose==='crouch'?1.112:Math.min(2.13,(a.pkt.avatar?.height||165)*.01+.18)
    }
 }
 function aimHint(t){
   if(t<nextHint)return
   nextHint=t+.095
   const hint=$('target')
   placement.show(null)
   if(prefs.deleting){
     hint.hidden=true
     const hover=!modal.open&&!touch&&mouse?.pointerType==='mouse'&&hitXY(mouse.clientX,mouse.clientY)
     marker.visible=!!prefs.canRemove(hover)
     if(marker.visible)marker.box.setFromCenterAndSize(new V(),hover.extent).applyMatrix4(hover.matrixWorld)
     $('deleteBar').firstChild.textContent=marker.visible?'单击删除 · '+hover.name:'单击删除 · 拖动转头'
     return
   }
   if(seat||modal.open){hint.hidden=true;return}
   const o=focus||center()
   const h=sim.held()
   const action=spaceAction(o,h)
   const where=h&&!action?placement.resolve(focus?landing:lastSurface,yaw):null
   if(where)placement.show(where)
   if(focus){hint.hidden=true;return}
   const offered=o?choices(o):[]
   const door=offered.find(a=>a.door)
   const light=directLight(o)
   const label=offered[0]?.label
   const use=door?' · 双击'+door.label:light?' · 单击'+light.label:label&&!['放下','摆在这里','拿起'].includes(label)?' · E '+label:''
   if(action){
     hint.textContent=o.name+' · 空格'+action.label+(door?use:'')
     hint.hidden=false
     return
   }
   const pickup=o?.userData.kg&&!h?' · 空格拿起':''
   const put=where&&!where.lower?(where.beside?'空格放在旁边':where.valid?'空格摆放':where.reason):''
   hint.textContent=[(o?.name||'')+use+pickup,put].filter(Boolean).join(' · ')
   hint.hidden=!hint.textContent
 }
 let lastPose=-1,last=performance.now()
 function frame(now){
    const dt=clamp((now-last)/1000,.001,.065);last=now;let t=now*.001
    if(modal.open||editor)keys.clear()
    if(!editor){
      sim.tick(dt,t);player(dt,t);life.tick(dt,t);stations.tick(dt,t);bath.tick(dt,t);cup.tick(dt,t);fixtures.tick(dt);daily.tick(t);linen.tick(t);actionRefresh();aimHint(t)
      studio.draw()
    }
    requestAnimationFrame(frame)
 }
 viewMode(false);go(0);refresh();place()
 // Local inspection interface for scene tests and future object editing.
 if(location.hash==='#qa')window.home={api,sim,go,player,look,center,fixtures,linen,pointAt,select,run,release,turnSeat,stand,toggle,root,life,stations,bath,net,peers,resetHome,hitXY,get actions(){return actions},get seat(){return seat},get third(){return third},get me(){return me},get yaw(){return yaw}}
 progress(94,'准备入住…');await next();frame(performance.now());await next()
 $('boot').hidden=true
 window.addEventListener('pagehide',()=>net.close())
}
main().catch(e=>{progress(0,'暂时打不开，请用新版 Chrome 打开。'+e.message);console.error(e)})
