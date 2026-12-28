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
import {setupGoods} from './goods.js'
import {isSkyland} from './skylands/scene.js'
import {setupVoyage} from './voyage.js'
import {setupDrill} from './drill.js'
import {examine} from './examine.js'
import {setupCupboards} from './cupboards.js'
import {storage} from './storage.js'
import {setupLinen} from './linen.js'
import {setupBaskets} from './baskets.js'
import {setupHousehold} from './household.js'
import {setupFixtures} from './fixtures.js'
import {setupLife} from './life.js'
import {cityDeparture} from './europe/link.js'
import {$,labels,icon,dialog,close,toast,rooms,showRooms,showList,invitation,help} from './ui.js'
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp
const canvas=$('view'),modal=$('modal')
const inCity=cityDeparture(modal)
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
 const {objects,rayTargets,archive}=await readHome(scene)
 progress(55,'摆放 '+objects.length+' 个场景对象…');await next()
 const state=Object.create(null),peers=new Map(),keys=new Set(),joy=new T.Vector2(),ray=new T.Raycaster()
 let net,online=1,muted=false
 const send=patch=>net?.sendPatch(patch)
 const sim=await makeWorld(objects,send,studio.shadow)
 const placement=makePlacement(scene,sim,rayTargets,validHit)
 const root=new V(),eye=new V(),direction=new V(),origin=new V(),aim=new V()
 let nextHint=0,crouched=false
 let landing=null,focus=null,seat=null,walking=false,third=false,yaw=0,pitch=-.198,distance=1.76,locationName='',editor=false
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
 const local=!(/^https?:$/.test(location.protocol)&&/^\/[A-Za-z0-9_-]{32}\/$/.test(location.pathname))
 // The room has live invitations and no personal inventory or drills.
 if(!local){
   $('market').hidden=$('drill').hidden=true
   $('tools').prepend($('dress'))
   $('expedition').append($('invite'))
 }
 const api={local,forward:direction,lookAt:look,self:()=>me,look:()=>config,wear,studio,objects,state,scene,camera,set,toast,move:sim.move,held:sim.held,release:()=>sim.release(null,true),sim,root,rayTargets,take,readBook}
 const linen=setupLinen(api),fixtures=setupFixtures(api),baskets=setupBaskets(api),daily=setupHousehold(api)
 const life=setupLife(api),stations=setupStations(api),bath=setupBath(api),store=storage(api),cup=setupCupboards(api)
 function refresh(){
   nextHint=0
   prefs.update()
   if(focus?.removed)select(null)
   if(seat?.root.removed)stand()
   life.update(state);stations.update(state);bath.update(state);cup.update(state);linen.update();baskets.update();daily.update();goods.refresh();studio.shadow()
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
 let roomStatus
 net=connect({onCrew:e=>voyage.receiveCrew(e),onPeer:posePeer,onLeave:dropPeer,onPatch:patch,onStatus:status=>{
   online=status.count
   if(local)return
   roomStatus=status
   const canInvite=!!net.invite()
   $('invite').title=canInvite?'邀请朋友':status.online?'本机房间':'房间连接'
   labels('invite','invite',status.online?(canInvite?'邀请':'本机')+' · '+online+' 人':'房间连接')
 }})
 const prefs=controls({api,lights:life.lights,net,select,zone,family,ready:()=>!seat&&!sim.held()})
 progress(78,'调好光线…')
 let roomAnchor=null
 function zone(){
   // Several predefined viewpoints stand at the doorway of the named room.
   if(roomAnchor&&root.distanceToSquared(roomAnchor.pos)<.09)return roomAnchor.name
   roomAnchor=null
   let {x,z}=root,y=-z
   return y<-.03?(x<1.92?(y< -3.728?'生活阳台':'厨房'):(y< -3.39?'休闲阳台':'卧室')):y>3.68?(x>2.14?'卫生间':'玄关'):x<2?'工作区':'客厅'
 }
 function place(){
   let n=zone();if(n===locationName)return
   locationName=n;$('place').innerHTML=n+icon('down')
   $('place').ariaLabel='当前在'+n+'，切换房间'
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
    windowLean.set(0,0,0);leaning=false
    if(seat)stand()
    crouched=false
    const [n,x,y,tx,ty,tz]=rooms[i]
    root.copy(p(x,y,0));roomAnchor=i<8?{name:n,pos:root.clone()}:null
    look(p(tx,ty,tz));select(null);place()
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
   if(o.userData.good){look(o.position);select(o);place();return}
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
    if(o.userData.good)return []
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
    if(o.userData.good){sim.move(o,o.initial,o.original);select(null);return}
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
    sim.reset();goods.reset();focus=null;marker.visible=false
    let data={}
    for(const k of Object.keys(state)){data[k]=null;delete state[k]}
    if(sendReset){
       for(const o of objects)data['o'+o.userData.id]=null
       state.$clear=Date.now();data.$clear=state.$clear;send(data)
    }
    refresh();go(0);toast('已恢复最初的布置')
 }
 function sit(info,preview=false){
   if(!info)return
   if(prefs.deleting)prefs.mode(false)
   crouched=false
   if(sim.held())release()
   if(sim.held())return
   if(!preview)linen.clearSeat(info)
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
   root.copy(seat.from);yaw=seat.previous;pitch=-.187;seat=null;place()
   select(null);studio.shadow()
 }
 function turnSeat(a){
   if(!seat||!seat.root.name.includes('转椅'))return
   const o=seat.root,r=new Q().setFromAxisAngle(Y,a),pivot=life.pos(o,seat.at)
   for(const m of [...family(o),o])sim.move(m,m.position.clone().sub(pivot).applyQuaternion(r).add(pivot),r.clone().multiply(m.quaternion))
   yaw+=a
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
      goods.picked(o)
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
   cancelCharge();spaceObject=null
   const o=sim.held()
   if(!o)return
   const recycle=!hurl&&!point&&goods.overBin(o)
   if(!recycle)followHeld(performance.now()*.001)
   if(recycle){
     linen.putDown(o)
     sim.release()
   }else if(!hurl){
     const where=placement.resolve(point||surfaceAtCenter(),yaw)
     if(!where.valid){toast(where.reason);return}
     point=where.point
     linen.putDown(o)
     sim.place(point)
   }else{
     linen.putDown(o)
     sim.release(direction,false,typeof point==='number'?point:1)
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
   if(!o||o.userData.good||h?.userData.good)return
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
 function near(){
   hitXY(innerWidth/2,innerHeight/2,2.55)
   return lastSurface||root.clone().addScaledVector(direction.clone().setY(0).normalize(),1.05)
 }
 // Stand in front of the low cabinet. Only the first-person eye leans
 // towards the glass; the player capsule and the shared pose stay on the floor.
 // 观景点在玻璃前，双脚落在摇椅前的过道，避开矮柜旁脚踏。
 const windowLean=new V(),balconyStand=new V(3.545,0,3.94)
 let windowSeat='balcony',leaning=false,unleanTime=0
 function viewWindow(side){
   if(seat)stand()
   viewMode(false)
   windowLean.set(0,0,0);leaning=false
   if(atlas.id==='iceland'){
     if(side==='next')side=windowSeat==='balcony'?'bay':windowSeat==='bay'?'lamp':'balcony'
     windowSeat=side
     const lift=clamp((flight.alt-120)/500,0,1)
     const mobile=camera.aspect<1
     if(side==='balcony'){
       root.copy(p(4.142,-4.605,0));look(p(mobile?3.45:4.12,-11,eyeHeight()+.137-1.67*lift))
     }else if(side==='lamp'){
       root.copy(p(4.13,-3.83,0));look(p(mobile?3.62:3.10,-10,eyeHeight()+.81-1.6*lift))
     }else{
       root.copy(p(4.46,2.10,0));look(p(9.21,1.42,eyeHeight()+.58-1.26*lift))
     }
     document.body.dataset.iceSeat=side
   }else if(isSkyland(atlas.id)){
     if(side==='next')side=windowSeat==='balcony'?'bay':'balcony'
     windowSeat=side
     const drop=clamp(flight.alt*.003,-.44,1.5)
     if(side==='balcony'){
       root.copy(p(4.14,-4.59,0));look(p(4.07,-11,eyeHeight()+(atlas.id==='cliffs'?.02:-.58)-drop))
     }else{
       root.copy(p(4.46,2.10,0));look(p(9.21,1.42,eyeHeight()-.34-drop))
     }
   }else if(side==='balcony'){
     const high=atlas.base+flight.alt>=40
     root.copy(p(4.18,high?-4.87:-4.71,0));look(p(4.18,-11,high?-.36:.79))
   }else{
     root.copy(p(5.05,1.91,0));look(p(9.21,1.91,.74))
   }
   if(side==='balcony'){
     windowLean.copy(root)
     root.copy(balconyStand)
     windowLean.sub(root)
     leaning=true;unleanTime=0
   }
   select(null);place()
 }
 function prepare(){
   if(seat)stand()
   if(sim.held())release()
   if(sim.held())original(sim.held())
   clearInput();select(null)
 }
 const goods=setupGoods({api,sim,rayTargets,go,select,near,pointAt})
 function standInHall(pose){
   windowLean.set(0,0,0);leaning=false;roomAnchor=null
   if(seat)stand()
   if(third)viewMode(false)
   root.set(2.7+(pose?.x??-1.484),0,(pose?.z??-4.33)-.5)
   yaw=pose?.yaw??Math.PI;pitch=pose?.pitch??-.077
   select(null);place()
   camera.position.copy(root);camera.position.y+=eyeHeight()
   camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld(true)
 }
 const voyage=setupVoyage({api,net,life,archive,viewWindow,keys,joy,standInHall,eyeHeight,clear:clearInput,prepare,unlock})
 const {f:flight,atlas}=voyage
 function changeBed(){
   if(seat?.pose==='lie'){stand();return true}
   const bed=objects.find(o=>!o.userData.good&&o.visible&&o.name.startsWith('双人床 · 奶油白床架'))
   const pose=life.seatFor(bed)
   if(!pose)return false
   stand();go(2);sit(pose,true)
   return true
 }
 const drill=setupDrill({api,sim,zone,pointAt,syncScreens:stations.syncScreens,clear:()=>{unlock();clearInput();select(null)},go,stand,goods,settings:atlas.settings,inBed:()=>seat?.pose==='lie',changeBed})
 $('worlds').onclick=atlas.open
 $('voyage').onclick=voyage.show
 $('codes').onclick=()=>{
   const office=dialog('代码世界',`<div class="grid code-actions">
    <button id="code-switch">${icon('code')}<span>${studio.code.enabled?'回到现实':'从这里进入'}</span><b>0</b></button>
    <button id="code-hike">${icon('walk')}<span><small>冰岛徒步</small></span></button>
    <button id="code-flight">${icon('flight')}<span>穿云越瀑</span><b>9</b></button></div>
    <p>用 WASD 或摇杆走动。飞行中按 F 进驾驶舱，V 回屋看窗外。随时按 0 切换。</p>`)
   office.querySelector('#code-switch').onclick=()=>{close();studio.code.toggle()}
   office.querySelector('#code-hike').onclick=async e=>{
     if(!flight.active&&!voyage.crew.member&&await atlas.visitIceland(e.currentTarget))codeHike()
   }
   office.querySelector('#code-flight').onclick=()=>{close();voyage.crossFalls()}
 }
 function codeHike(){
   if(atlas.id!=='iceland')return
   atlas.setSky(2)
   if(voyage.arrive())studio.code.set(1)
 }
 $('drill').onclick=()=>{close();if(sim.held())toast('请先放下拿着的物品');else drill.show()}
 $('market').onclick=()=>goods.open('shop')
 $('recycle').onclick=()=>goods.open('bin')
 function choices(o){
   let h=sim.held(),a=[],add=(label,run,k,door=false)=>a.push({label,run,k,door})
   if(seat){
      add('起身',stand,'E')
      if(third)add('回到本人视野',()=>{viewMode(false);yaw=seatYaw();pitch=seat.pose==='lie'?.79:-.17},'V')
      if(!o)return a
   }
   const custom=h?.userData.good||o?.userData.good
   const special=(!seat?goods.actions(o,h):[])
   const fixture=stations.microwave.inside(o)?stations.microwave.oven:o
   if(!custom)special.push(...stations.actions(o,h),...fixtures.actions(fixture,h),...bath.actions(o,h),...life.actions(o||h),...store.actions(o),...cup.actions(o),...linen.actions(o,h),...daily.actions(o,h))
   if(!h&&!seat&&!custom){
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
      add('放下',()=>release(false,landing),spaceTarget?'':'空格');add('旋转',()=>sim.rotate(Math.PI/4),'Q');add('扔出去',()=>release(true),'左键蓄力');add('归位',()=>original(h),'R')
   }else if(!seat&&o?.userData.kg){
      add('拿起',()=>take(o),spaceTarget?'':'空格');add('细看',()=>examine(o))
      if(o.position.distanceTo(o.initial)>.025||Math.abs(o.quaternion.w)<.999)add('归位',()=>original(o),'R')
      if(prefs.canRemove(o))add('删除',()=>prefs.remove(o))
   }
   return a
 }
 function run(a){if(!a)return;life.activate();a.run();actionRefresh(true)}
 function actionRefresh(force=false){
   if(!force&&performance.now()-lastActions<110)return
   lastActions=performance.now()
   const h=sim.held(),o=focus?.removed?null:focus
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
   dialog('恢复初始布置？','<p>物品归位，炉灶、音乐和其他互动恢复到刚进门时的状态。'+(local?'保留个人新增物品、余额与回收记录。':online>1?'房间里的朋友也会一起重置。':'')+'</p><button class="main" id="yes">全部还原</button>')
   $('yes').onclick=()=>{close();resetHome()}
 }
 function mute(){
   muted=!muted
   $('sound').innerHTML=icon(muted?'mute':'sound')
   $('sound').title=$('sound').ariaLabel=muted?'打开声音':'关闭声音'
   life.mute(muted);stations.mute(muted);bath.mute(muted);toast(muted?'声音已关闭':'声音已打开')
 }
 function toggle(){viewMode(!third);if(seat){yaw=seatYaw()+(third?(seat.pose==='lie'?lieAngle():2.59):0);pitch=third?seat.pose==='lie'?-.454:-.24:seat.pose==='lie'?.79:-.17}}
 $('place').onclick=()=>showRooms(go)
 $('person').onclick=toggle
 $('dress').onclick=()=>{close();clearInput();editor=true;editAvatar(config,c=>{
    character(c);viewMode(true);try{localStorage.setItem('home.look',JSON.stringify(c))}catch{}
 },()=>{editor=false})}
 $('invite').onclick=()=>invitation(net.invite(),online,name,rename,roomStatus)
 $('sound').onclick=mute;$('help').onclick=()=>help(studio.quality)
 $('things').onclick=()=>showList(objects,pointAt,original)
 $('reset').onclick=confirmReset
 $('lights').onclick=prefs.lighting
 $('settings').onclick=prefs.settings
 const ctrl=e=>e.ctrlKey||e.metaKey||e.altKey
 const fingers=new Map()
 const span=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 let touch=null,lastTap={t:0},stickId,spaceObject=null,charging=null,lastTarget=0,freeLook=false
 // Menu selections and undo break the sequence of taps on the 3D view.
 document.addEventListener('pointerdown',e=>{if(e.target!==canvas)lastTap={t:0}},true)
 const aiming=()=>document.pointerLockElement===canvas||freeLook
 const power=()=>charging?clamp((performance.now()-charging.time)/1100,0,1):0
 function cancelCharge(){charging=null;$('charge').hidden=true}
 function clearInput(){
   keys.clear();joy.set(0,0);touch=null;fingers.clear();stickId=null;$('stick').firstChild.style.transform=''
   cancelCharge()
   if(spaceObject&&sim.held()===spaceObject)release()
   spaceObject=null
   voyage.resetInput()
 }
 function reflectMode(){
   document.body.classList.toggle('locked',aiming())
   $('aimtip').textContent=aiming()?'Esc / 右键 · 释放鼠标':'单击画面 · 鼠标转头'
   if(!aiming())clearInput()
 }
 function unlock(){
   freeLook=false
   if(document.pointerLockElement===canvas)document.exitPointerLock()
   else reflectMode()
 }
 function fallback(){
   if(!modal.open&&!editor){freeLook=true;reflectMode();toast('已开启鼠标跟随 · Esc 或右键释放')}
 }
 function lock(){
   if(!canvas.requestPointerLock){fallback();return}
   try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}
 }
 document.addEventListener('pointerlockchange',reflectMode)
 document.addEventListener('pointerlockerror',fallback)
 function trackTarget(){
   const o=hitXY(innerWidth/2,innerHeight/2)
   const surface=sim.held()?lastSurface:null
   const next=usable(o)||surface?o:null
   if(next!==focus||!!surface!==!!landing)select(next,surface)
   else if(surface)landing=surface
 }
 function interact(){
   const auto=!seat&&!focus&&!aiming()
   if(!seat&&(aiming()||!focus))trackTarget()
   run(actions[0])
   if(auto)select(null)
 }
 window.addEventListener('keydown',e=>{
   if(voyage.diving||modal.open||editor||ctrl(e)||e.target.closest?.('input,textarea,select,[contenteditable]'))return
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
   keys.add(e.code);if(e.repeat)return
   if(e.code==='Escape'&&aiming()){unlock();return}
   if(e.code==='Digit0'||e.code==='Numpad0'){studio.code.toggle();return}
   if(drill.active){
     if(e.code==='Escape')drill.exit()
     if(e.code==='KeyM'&&drill.touring)showRooms(go)
     return
   }
   if(!flight.active&&(e.code==='Digit9'||e.code==='Numpad9')){voyage.crossFalls();return}
   if(voyage.command(e.code))return
   if(['KeyM','KeyB','KeyH'].includes(e.code))unlock()
   switch(e.code){
    case 'KeyN':set({night:!state.night});toast(state.night?'已切换到夜晚':'已切换到白天');break
    case 'KeyM':$('place').click();break
    case 'KeyB':$('things').click();break
    case 'KeyH':$('help').click();break
    case 'KeyP':$('market').click();break
    case 'KeyG':$('worlds').click();break
    case 'KeyT':$('voyage').click();break
    case 'KeyJ':$('drill').click();break
    case 'KeyX':$('recycle').click();break
    case 'KeyZ':goods.undo();break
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
    case 'KeyL':if(aiming())unlock();else lock();break
    case 'KeyF':space();break
    case 'KeyE':if(!prefs.deleting)interact();break
    case 'Space':{
      const before=sim.held()
      if(aiming())trackTarget()
      space()
      if(aiming()&&!before)spaceObject=sim.held()
      break
    }
    case 'KeyQ':if(sim.held())sim.rotate(Math.PI/8);else if(seat)turnSeat(Math.PI/4);break
    case 'KeyD':if(seat)turnSeat(-Math.PI/4);break
    case 'KeyA':if(seat)turnSeat(Math.PI/4);break
    case 'KeyR':{const o=sim.held()||focus;if(o?.userData.kg)original(o);break}
   }
 })
 window.addEventListener('keyup',e=>{
   keys.delete(e.code)
   if(e.code==='Space'&&spaceObject){
     if(sim.held()===spaceObject)release()
     spaceObject=null
   }
 })
 addEventListener('blur',clearInput)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()})
 function turn(dx,dy,scale,gain=prefs.gain){
   if(flight.external){voyage.look(dx,dy);return}
   scale*=gain;nextHint=0
   if(!drill.active&&seat?.root.name.includes('转椅'))turnSeat(-dx*scale)
   else yaw-=dx*scale
   pitch=clamp(pitch-dy*scale*(aiming()?1:.0043/.0048),-1.46,1.43)
   if(!aiming()&&(focus||landing))select(null)
 }
 let mouse=null
 canvas.onpointerenter=e=>{mouse=e}
 canvas.onpointerleave=()=>{mouse=null}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   if(editor||modal.open)return
   life.activate();stations.activate?.()
   if(flight.cockpit&&!aiming()&&voyage.stick.begin(e))return
   if(e.pointerType==='mouse'){
     if(e.button===2){unlock();return}
     if(e.button!==0)return
     if(flight.active&&(atlas.id!=='iceland'||flight.cockpit)&&!aiming()){
       canvas.setPointerCapture(e.pointerId)
       touch={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
       return
     }
     if(!flight.active&&!drill.active&&!aiming()){
       const o=hitXY(e.clientX,e.clientY)
       if(e.altKey||prefs.deleting||directLight(o)||sim.held()||usable(o)&&!o.name.includes('转椅')){
         canvas.setPointerCapture(e.pointerId)
         touch={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
         return
       }
     }
     if(!flight.active&&!drill.active&&sim.held()){
       charging={time:performance.now(),o:sim.held(),id:e.pointerId}
       $('charge').hidden=false
       if(!aiming())canvas.setPointerCapture(e.pointerId)
       return
     }
     if(!aiming()){
       if(!flight.active&&!drill.active){
         const o=hitXY(e.clientX,e.clientY)
         if(usable(o))select(o)
       }
       lock()
     }else if(!flight.active&&!drill.active)interact()
     return
   }
   canvas.setPointerCapture(e.pointerId)
   if(flight.external)fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   touch={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
 }
 // Locked movement is delivered as relative mouse events even at screen edges.
 document.addEventListener('mousemove',e=>{
   if(!aiming()||editor||modal.open||!(e.movementX||e.movementY))return
   turn(e.movementX,e.movementY,.0026)
 })
 canvas.onpointermove=e=>{
   if(flight.cockpit&&!aiming()&&voyage.stick.move(e))return
   if(flight.external&&fingers.has(e.pointerId)){
     const before=fingers.size===2?span():0
     fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
     if(before){
       voyage.zoom((before-span())*4.5)
       return
     }
   }
   if(editor||modal.open)return
   const prev=mouse;mouse=e
   if(!touch&&prev&&!aiming()&&!flight.active&&!drill.active&&!prefs.deleting&&!focus&&!landing&&!e.altKey&&!e.buttons&&e.pointerType==='mouse')
     turn(e.clientX-prev.clientX,e.clientY-prev.clientY,.0048)
   if(!touch||e.pointerId!==touch.id)return
   let dx=e.clientX-touch.x,dy=e.clientY-touch.y
   touch.x=e.clientX;touch.y=e.clientY;touch.travel+=Math.abs(dx)+Math.abs(dy)
   if(touch.travel>=4)turn(dx,dy,.0048,e.pointerType==='mouse'?prefs.gain:1)
 }
 window.addEventListener('pointerup',e=>{
   if(charging&&e.button===0&&e.pointerId===charging.id){
     if(charging.o===sim.held()&&!modal.open&&!editor)release(true,power())
     else cancelCharge()
   }
 })
 function releaseFinger(e){
   fingers.delete(e.pointerId)
   if(fingers.size===1){
     const [id,xy]=fingers.entries().next().value
     touch={...xy,id,travel:5}
   }else if(!fingers.size)touch=null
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
   if(voyage.stick.release(e))return
   if(fingers.has(e.pointerId)){releaseFinger(e);return}
   if(!touch||touch.id!==e.pointerId)return
   const tapped=touch.travel<5&&!flight.active&&!drill.active
   touch=null
   if(!tapped){lastTap={t:0};return}
   const x=aiming()?innerWidth/2:e.clientX,y=aiming()?innerHeight/2:e.clientY
   const o=hitXY(x,y)
   if(aiming())unlock()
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
 canvas.onpointercancel=e=>{if(voyage.stick.release(e))return;releaseFinger(e);cancelCharge()}
 canvas.addEventListener('lostpointercapture',voyage.stick.release)
 canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(flight.external)voyage.zoom(e.deltaY)
    else if(sim.held())sim.offset(e.deltaY*.002)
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
 stick.onpointerup=stick.onpointercancel=clearInput
 function down(...k){return k.some(s=>keys.has(s))?1:0}
 function player(dt,t){
    const running=down('ShiftLeft','ShiftRight')
    const key=(k,arrow)=>flight.active?down(k):down(k,arrow)
    const vec=new V(key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+joy.x,0,key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+joy.y).clampLength(0,1)
    walking=!flight.external&&(!drill.active||drill.touring)&&!seat&&vec.lengthSq()>.002&&!editor&&!modal.open
    const atGlass=atlas.id==='iceland'&&windowLean.lengthSq()>0
    if(walking){
       crouched=false
       const bulky=sim.grip()?.every(Boolean)
       const speed=bulky?(running?1.68:1.18):(running?2.69:1.47)
       const d=vec.applyAxisAngle(Y,yaw).multiplyScalar(dt*speed)
       // Start the first step gently while straightening up beside the glass.
       if(atGlass)d.multiplyScalar(T.MathUtils.smoothstep(unleanTime+dt*.5,0,.21))
       sim.walk(root,d.x,d.z);place()
       if(focus||landing)select(null)
    }
    if(seat){
       root.copy(life.pos(seat.root,seat.at))
    }
    const pose=seat?.pose||(walking?running?'run':'walk':sim.held()?'carry':crouched?'crouch':'idle')
    const facing=seat?seatYaw():yaw
    me.position.copy(root);me.rotation.y=facing;me.visible=third||flight.external
    if(sim.held())followHeld(t)
    animateAvatar(me,pose,t,sim.grip())
    eye.copy(root);eye.y+=eyeHeight()
    if(windowLean.lengthSq()>0){
      if(seat||third||Math.abs(root.z-balconyStand.z)>.85||Math.abs(root.x-balconyStand.x)>.85)windowLean.set(0,0,0)
      if(walking||-Math.cos(yaw)<.76)leaning=false
      if(atGlass){
        if(!leaning)unleanTime+=dt*(walking&&running?1.85:1)
        eye.addScaledVector(windowLean,1-T.MathUtils.smoothstep(unleanTime,0,.63))
        if(unleanTime>=.63)windowLean.set(0,0,0)
      }else{
        if(!leaning)windowLean.multiplyScalar(Math.exp(-dt*11))
        if(windowLean.lengthSq()<1e-6)windowLean.set(0,0,0)
        eye.add(windowLean)
      }
    }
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
 let intro=false
 function showControls(){
   intro=false
   document.body.classList.remove('code-intro')
   window.removeEventListener('keydown',showControls,true)
   window.removeEventListener('pointerdown',showControls,true)
 }
 let lastPose=-1,last=performance.now(),lastDraw=0
 function frame(now){
    const elapsed=clamp((now-last)/1000,.001,.5),dt=Math.min(elapsed,.065);last=now;let t=now*.001
    if(voyage.diving){
       requestAnimationFrame(frame);return
    }
    if(modal.open||editor){
       if(freeLook)unlock()
       if(keys.size||spaceObject||charging)clearInput()
    }
    if(!editor){
      if(!drill.active)sim.tick(dt,t)
      player(dt,t)
      if(!drill.active){
        life.tick(dt,t);stations.tick(dt,t,elapsed);bath.tick(dt,t);cup.tick(dt,t);goods.tick(dt,t);fixtures.tick(elapsed);daily.tick(t);linen.tick(t)
      }
      if(!flight.active&&!drill.active&&!modal.open){
        if(aiming()&&now-lastTarget>90){trackTarget();lastTarget=now}
        if(charging){
          if(!sim.held()||charging.o!==sim.held())cancelCharge()
          else $('charge').querySelector('b').style.transform='scaleX('+power()+')'
        }
        actionRefresh();aimHint(t)
      }else{
        placement.show(null);$('target').hidden=true
      }
      voyage.update(dt,t);drill.tick(dt)
      studio.code.update(dt,flight,atlas,root)
      if(intro&&(!studio.code.enabled||studio.code.progress>=1))showControls()
      if(drill.active)stations.syncScreens()
      // The progress label still repaints at full rate. Give texture uploads
      // and shader compilation priority over the defocused view behind it.
      if(!inCity()&&(!modal.open||now-lastDraw>=300||!modal.querySelector('button[aria-busy="true"]'))){
        studio.draw(voyage.instrumentsPass);voyage.afterDraw();lastDraw=now
      }
    }
    requestAnimationFrame(frame)
 }
 viewMode(false);go(0);refresh();place()
 if(['#iceland','#iceland-walk','#code','#code-hike'].includes(location.hash))await atlas.visitIceland(null,phase=>progress(86,phase))
 if(location.hash==='#code'){
   atlas.setSky(1,true)
   // This is a standing spot in the aisle, not the camera over the bed.
   if(atlas.id==='iceland'&&sim.canStand(4.24,2.93)){
     standInHall({x:4.24-2.7,z:2.93+.5})
     look(new V(3.38,1.34,6.4));player(0,0)
   }
   $('note').hidden=true
   studio.code.toggle(true,1.45)
   intro=true
   document.body.classList.add('code-intro')
   window.addEventListener('keydown',showControls,true)
   window.addEventListener('pointerdown',showControls,true)
 }
 if(location.hash==='#code-flight'){voyage.crossFalls();voyage.command('KeyZ')}
 if(location.hash==='#code-hike')codeHike()
 if(location.hash==='#iceland-walk'&&atlas.id==='iceland'){atlas.setSky(2);voyage.arrive()}
 if(location.hash==='#sky'||location.hash==='#cliffs')voyage.depart(location.hash==='#sky'?'sea':'cliffs',true)
 // Local inspection interface for scene tests and future object editing.
 if(location.hash==='#qa')window.home={api,look,center,fixtures,linen,goods,drill,voyage,atlas,sim,go,player,pointAt,select,run,release,turnSeat,stand,toggle,root,life,stations,bath,net,peers,resetHome,hitXY,get actions(){return actions},get seat(){return seat},get third(){return third},get me(){return me},get yaw(){return yaw}}
 progress(94,'准备入住…');await next();frame(performance.now());await next()
 $('boot').hidden=true
 window.addEventListener('pagehide',()=>{if(drill.active)drill.exit();goods.save();net.close()})
}
main().catch(e=>{progress(0,'暂时打不开，请用新版 Chrome 打开。'+e.message);console.error(e)})
