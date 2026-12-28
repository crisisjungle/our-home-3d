import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {catalog,makeProp} from './goods-models.js'
import {marketPanel} from './goods-ui.js'
import {$,close,toast} from './ui.js'

const key='home.goods.v1',V=T.Vector3,Q=T.Quaternion,down=new V(0,-1,0)
const get=k=>catalog.find(p=>p.key===k)
const pos=o=>[...o.position.toArray(),...o.quaternion.toArray()]
const valid=p=>Array.isArray(p)&&p.length===7&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<25)
const same=(p,q)=>valid(p)&&q.every((n,i)=>Math.abs(n-p[i])<.00001)
const copy=(o,p)=>{o.position.fromArray(p);o.quaternion.fromArray(p,3).normalize()}
const isBin=o=>!!o&&(o.userData.good?o.userData.kind==='bin':/纸篓|厨余桶|垃圾桶/.test(o.name))
function zone(o){
  const {x,z}=o.position,y=-z
  return y<-.03?(x<1.92?(y< -3.728?'生活阳台':'厨房'):(y< -3.39?'休闲阳台':'卧室')):y>3.68?(x>2.14?'卫生间':'玄关'):x<2?'工作区':'客厅'
}
function read(){
  const empty={coins:1000,items:[],bin:[]}
  try{
    const d=JSON.parse(localStorage.getItem(key))
    if(!d||!Number.isSafeInteger(d.coins)||d.coins<0||!Array.isArray(d.items)||!Array.isArray(d.bin))return empty
    d.items=d.items.filter(r=>r&&get(r.type)&&typeof r.name==='string'&&r.name.length<=28&&/^#[0-9a-f]{6}$/i.test(r.color)&&Number.isFinite(r.cm)&&r.cm>=3&&r.cm<=110&&valid(r.home)&&valid(r.at)&&typeof r.uid==='string')
    return d
  }catch{return empty}
}

// 首次摆放先测试桌面和地面的支撑范围。中心点被占用时，在视线附近寻找空位。
function findPlace(o,api,sim,near){
  const start=api.root,world=sim.world,{x:w,y:h,z:d}=o.extent
  const base=near()?.clone()||start.clone().add(api.forward.clone().setY(0).normalize())
  const floorOnly=['table','bin'].includes(o.userData.kind)
  const shape=new R.Cuboid(.47*w,.496*h,.47*d)
  const allowed=c=>{const owner=c.parent()?.userData;return owner&&owner!==o&&owner.visible&&!sim.carrying(owner)}
  const top=(x,z)=>{
    const hit=world.castRay(new R.Ray(new V(x,1.47,z),down),1.53,true,undefined,undefined,undefined,undefined,allowed)
    if(!hit)return
    const support=hit.collider.parent().userData
    if(support.userData.good){
      if(support.userData.kind!=='table'||Math.hypot(support.position.x-x,support.position.z-z)>.47*support.extent.x)return
    }else if(support.userData.role!=='floor'&&!/桌|几|台面|地毯|地垫|边柜|矮柜|路由柜|层板/.test(support.name))return
    return 1.47-hit.toi
  }
  const inside=(x,z)=>x>0&&x<5.43&&z<5.96&&z>-5.02&&!(x>4.5&&z< -3.7)
  const tryPoint=(x,z)=>{
    if(!inside(x,z)||Math.hypot(x-start.x,z-start.z)<.23+Math.max(w,d)/2)return
    const y=top(x,z)
    if(y==null||y>1.36||floorOnly&&y>.11||y+h>2.46)return
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const tx=x+.34*w*u,tz=z+.34*d*v
      if(!inside(tx,tz)||Math.abs((top(tx,tz)??-9)-y)>.032)return
    }
    const pt=new V(x,y+h*.5+.004,z),eye=start.clone().add(new V(0,1.42,0))
    const delta=pt.clone().sub(eye)
    if(world.castRay(new R.Ray(eye,delta),1,true,undefined,undefined,undefined,undefined,c=>c.parent()?.userData?.userData.role==='wall'))return
    const q=new Q().setFromAxisAngle(new V(0,1,0),Math.atan2(start.x-x,start.z-z))
    if(world.intersectionWithShape(pt,q,shape,undefined,undefined,undefined,undefined,allowed))return
    // Rapier 查询树在下一物理步才纳入新刚体，避免连续下单时互相重叠。
    for(const obj of api.objects)if(obj!==o&&obj.visible&&obj.userData.good&&Math.abs(x-obj.position.x)<(w+obj.extent.x)*.48&&Math.abs(z-obj.position.z)<(d+obj.extent.z)*.48&&Math.abs(pt.y-obj.position.y)<(h+obj.extent.y)*.48)return
    return pt
  }
  for(const r of [0,.23,.43,.72,1.07]){
    for(let i=0;i<(r?12:1);i++){
      const a=Math.PI*i/6
      const out=tryPoint(base.x+r*Math.cos(a),base.z+r*Math.sin(a))
      if(out)return out
    }
  }
}
export function setupGoods({api,sim,rayTargets,select,near,pointAt}){
  if(!api.local)return {
    open:()=>toast('商城、录入和回收站只在单人模式开放，联机房间不读取个人存档。'),
    overBin:()=>false,actions:()=>[],tick(){},refresh(){},reset(){},trash(){},undo(){},save(){},picked(){},beforeQuake(){}
  }
  const db=read(),{objects,scene}=api
  const map=new Map(),inventory=new Map(),bins=new Set(objects.filter(isBin))
  // 原物件按场景中的唯一名称匹配，避免重新导出时因序号变化而误收别的物品。
  const known=new Map(objects.filter(o=>o.userData.kg).map(o=>['base:'+o.name,o]))
  let lamp=null,probe=null,sinceSave=0,minute=-1,noticeTimer,unsaved=false
  const msg=document.createElement('div')
  msg.className='gd-undo';msg.hidden=true;msg.setAttribute('role','status')
  msg.innerHTML='<span></span><button type="button">撤销</button>'
  msg.lastChild.onclick=()=>undo()
  document.body.append(msg)
  function save(){
    for(const [o,r] of map){
      if(o.visible&&!sim.carrying(o)&&!o.body.isDynamic()&&valid(pos(o)))r.at=pos(o)
    }
    try{localStorage.setItem(key,JSON.stringify(db));unsaved=false}
    catch{unsaved=true}
    return !unsaved
  }
  function notify(text){
    msg.hidden=true
    toast(unsaved?text+' · 本地存储不可用，进度仅本次有效':text)
  }
  function beforeQuake(){
    msg.hidden=true;probe=null
    save()
  }
  function uid(o){return map.get(o)?.uid||'base:'+o.name}
  function mark(o,r){
    let item=o.children[0]
    const shade=item.getObjectByName('shade')
    if(shade){
      shade.material.emissive.setHex(r.on?0xffae49:0)
      shade.material.emissiveIntensity=.65
      if(r.on&&!lamp){
        lamp=new T.PointLight(0xffce80,0,1.65,1.7)
        scene.add(lamp)
      }
    }
    const coffee=item.getObjectByName('coffee')
    if(coffee)coffee.visible=!!r.on
  }
  function install(o,r){
    o.userData.id=objects.length
    copy(o,r.home)
    o.initial=o.position.clone();o.original=o.quaternion.clone()
    copy(o,r.at)
    o.userData.zone=zone(o)
    scene.add(o);objects.push(o)
    for(const m of o.children[0].children)rayTargets.push(m)
    sim.register(o)
    map.set(o,r);known.set(r.uid,o)
    if(isBin(o))bins.add(o)
    mark(o,r)
    minute=-1
    if(r.stored){o.visible=false;sim.suspend(o)}
  }
  function hide(o){
    sim.suspend(o);o.visible=false;api.studio.shadow()
    if(probe?.o===o)probe=null
  }
  function show(o,p){
    copy(o,p);o.visible=true
    if(map.has(o))o.userData.zone=zone(o)
    sim.resume(o)
  }
  for(const r of db.items)install(makeProp(get(r.type),r),r)
  db.bin=db.bin.filter(b=>{
    if(!b||!valid(b.at)||!known.has(b.uid)||inventory.has(b.uid))return false
    const o=known.get(b.uid)
    inventory.set(b.uid,b);hide(o)
    return true
  })
  function binShortcut(){
    $('recycle').hidden=!db.bin.length
    $('recycle').ariaLabel='回收站 · '+db.bin.length+' 件'
  }
  binShortcut()
  function refresh(){
    for(const b of db.bin)known.get(b.uid).visible=false
  }
  function reset(){
    probe=null
    for(const [o,r] of map){
      if(r.stored)hide(o)
      else show(o,r.at)
    }
    for(const b of db.bin)hide(known.get(b.uid))
    msg.hidden=true
  }
  function purchase(product,{name,color,cm,source}){
    const cost=source==='shop'?product.price:0
    if(db.coins<cost)return '体验币不足，仍可免费录入自己的物品。'
    if(!Number.isFinite(cm)||cm<3||cm>110)return '请填写 3 至 110 厘米的高度。'
    if(db.items.length>=64)return '本机最多保存 64 件新增物品。'
    const r={uid:'own:'+db.items.length,type:product.key,color,cm,source,name:name.trim().slice(0,24)||product.name,on:false}
    const o=makeProp(product,r)
    const spot=findPlace(o,api,sim,near)
    if(!spot){
      o.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
      return '前方没有足够空间。请靠近空桌面或空地重新试试，本次没有扣款。'
    }
    o.position.copy(spot)
    o.rotation.y=Math.atan2(api.root.x-spot.x,api.root.z-spot.z)
    r.home=r.at=pos(o)
    db.items.push(r);db.coins-=cost
    install(o,r)
    save();close();api.lookAt?.(o.position);select(o);api.studio.shadow()
    notify(r.name+' 已摆在'+o.userData.zone+(cost?' · 余 '+db.coins+' 体验币':''))
  }
  function stash(o){
    const r=map.get(o)
    if(!r||!o.visible)return
    hide(o);r.stored=true
    save();select(null)
    notify('已收纳到「我的物品」')
  }
  function place(o){
    const r=map.get(o)
    if(!r||inventory.has(uid(o)))return
    const spot=findPlace(o,api,sim,near)
    if(!spot)return '附近没有空位，请换个位置再摆。'
    if(sim.carrying(o))sim.suspend(o)
    r.stored=false
    const q=new Q().setFromAxisAngle(new V(0,1,0),Math.atan2(api.root.x-spot.x,api.root.z-spot.z))
    r.at=[...spot.toArray(),...q.toArray()]
    show(o,r.at);save();close();api.lookAt?.(o.position);select(o);notify(o.name+' 已摆好')
  }
  function picked(o){
    probe=o?{o,origin:pos(o),prev:o.position.clone(),age:0}:null
  }
  function trash(o){
    if(!o?.visible||!o.userData.kg||inventory.has(uid(o)))return false
    const at=probe?.o===o?probe.origin:sim.carrying(o)?[...o.initial.toArray(),...o.original.toArray()]:pos(o)
    if(!valid(at))return false
    const b={uid:uid(o),at}
    db.bin.push(b);inventory.set(b.uid,b);binShortcut()
    hide(o);save();select(null)
    msg.firstChild.textContent=o.name+' 已回收'+(unsaved?' · 仅本次有效':'')
    msg.hidden=false
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>msg.hidden=true,6200)
    return true
  }
  function undo(b=db.bin[db.bin.length-1],takeOut=false){
    if(!b||!inventory.has(b.uid)){notify('回收站是空的');return}
    const o=known.get(b.uid)
    if(takeOut&&sim.held())return '请先放下手中的物品。'
    db.bin.splice(db.bin.indexOf(b),1);inventory.delete(b.uid);binShortcut()
    show(o,b.at);save()
    msg.hidden=true;close()
    if(takeOut){
      if(sim.grasp(o,[],Math.atan2(-api.forward.x,-api.forward.z)))picked(o)
      select(null)
    }else select(o)
    notify(o.name+(takeOut?' 已拿回手中':' 已放回原处'))
  }
  // 原模型中的纸篓是简化的实心碰撞盒。在桶口上缘截取向下穿越的轨迹，
  // 只追踪玩家刚扔出的这一件，避免把初始摆在桶里的废纸、旁边的摆件自动回收。
  function overBin(o){
    if(probe?.o!==o)return false
    for(const bin of bins){
      if(!bin.visible||sim.carrying(bin)||Math.max(o.extent.x,o.extent.z)>Math.max(bin.extent.x,bin.extent.z)*1.5)continue
      const p=bin.worldToLocal(o.position.clone())
      if(p.y>bin.extent.y*.5&&Math.hypot(p.x/bin.extent.x,p.z/bin.extent.z)<.5)return true
    }
    return false
  }
  function catchDrop(dt){
    if(!probe)return
    const {o,prev}=probe
    if(!o.visible){probe=null;return}
    if(sim.held()===o){prev.copy(o.position);return}
    probe.age+=dt
    if(probe.age>8.5){probe=null;return}
    if(o.position.y<prev.y+.001){
      for(const b of bins){
        if(!b.visible||b===o||sim.carrying(b)||Math.max(o.extent.x,o.extent.z)>Math.max(b.extent.x,b.extent.z)*1.5)continue
        if(o.position.distanceToSquared(b.position)>1.8)continue
        const v=b.worldToLocal(o.position.clone()),a=b.worldToLocal(prev.clone())
        const top=b.extent.y*.5+o.extent.y*.5+.045
        const t=(a.y-top)/(a.y-v.y)
        const q=Number.isFinite(t)&&t>=0&&t<=1?a.lerp(v,t):v
        if(q.y>top+.004||q.y<-.05)continue
        if(Math.hypot(q.x/(b.extent.x*.52),q.z/(b.extent.z*.52))<=1){
          trash(o);return
        }
      }
    }
    prev.copy(o.position)
  }
  function tick(dt){
    catchDrop(dt)
    if(!map.size)return
    let nearest=Infinity,changed=false
    const t=Math.floor(Date.now()/60000)
    sinceSave+=dt
    for(const [o,r] of map){
      if(!o.visible)continue
      if(r.type==='clock'&&minute!==t){
        const date=new Date(),min=date.getMinutes()
        o.getObjectByName('hour').rotation.z=-(date.getHours()+min/60)*Math.PI/6
        o.getObjectByName('minute').rotation.z=-min*Math.PI/30
      }
      if(r.type==='lamp'&&r.on&&lamp){
        const d=o.position.distanceToSquared(api.root)
        if(d<nearest){
          nearest=d;lamp.position.copy(o.position);lamp.position.y+=o.extent.y*.06
        }
      }
      if(sinceSave>.35&&!sim.carrying(o)&&!o.body.isDynamic()&&!same(r.at,pos(o))){
        o.userData.zone=zone(o);changed=true
      }
    }
    if(lamp)lamp.intensity=nearest<Infinity?.55:0
    minute=t
    if(sinceSave>.35){sinceSave=0;if(changed)save()}
  }
  const open=marketPanel({api,db,known,purchase,stash,place,trash,undo,pointAt})
  function actions(o,h){
    const list=[],add=(label,run)=>list.push({label,run})
    if(isBin(o)||o?.name.startsWith('废纸 ')&&[...bins].some(b=>b.visible&&b.position.distanceTo(o.position)<.25)){
      if(h&&h!==o)add('扔进垃圾桶',()=>trash(h))
      else{
        add('回收站 · '+db.bin.length,()=>open('bin'))
        if(db.bin.length)add('撤销上次丢弃',()=>undo())
      }
    }
    const x=o||h,r=map.get(x)
    if(r&&x.visible){
      if(r.type==='lamp'||r.type==='cup'){
        const label=r.type==='lamp'?(r.on?'关台灯':'开台灯'):(r.on?'喝一口':'倒入咖啡')
        add(label,()=>{r.on=!r.on;mark(x,r);save();notify(label)})
      }
      if(r.type==='clock')add('看时间',()=>toast(new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})))
      if(!h||x===h)add('收纳',()=>stash(x))
    }
    return list
  }
  return {open,actions,overBin,tick,refresh,reset,trash,undo,picked,save,beforeQuake}
}
