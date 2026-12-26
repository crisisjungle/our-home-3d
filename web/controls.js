import {$,dialog,close,icon,toast} from './ui.js'

const defaultSpeed=55
const speedKey='home.sensitivity'
const removedKey='home.removed.v1'
const furniture=/双人床|床垫与|墨蓝双人沙发|转椅$|弯木弧脚|两斗边柜|玄关鞋柜|工作桌|落地挂衣架|高脚衣帽架|衣架 · |晾衣架 |茶几$|小边桌|搁架$|梯架$|双层沥水架|双层调味架|四格开放柜|路由柜$|收纳矮柜$|四斗柜$|筷筒|纸箱$|折叠洗衣篮|脏衣筐|晾衣笼|收纳篮$|条纹篮|双耳编织篮|敞口方盒|浅网筐|飘窗 · 帆布袋|搁架 · 透明小盒|沙发边 · (米色软筐|粉色收纳箱)/
const appliances=/滚筒洗衣机|双门冰箱|微波炉|电饭煲|电水壶|小汤锅|深炒锅|白瓷餐盘|青边饭碗|客厅电视|电视遥控器|黑胶唱|电脑主机|笔记本电脑|扩展显示器|^手机$|波浪边穿衣镜|^外卖 · |^鸡蛋托$/
function button(text,handler){
  const b=document.createElement('button')
  b.textContent=text;b.onclick=handler
  return b
}
function read(key,other){
  try{return JSON.parse(localStorage.getItem(key))??other}catch{return other}
}
function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}

export function controls({api,lights,net,select,zone,ready,family}){
  const {objects,sim,state,set}=api
  const previous=read(speedKey,defaultSpeed)
  let speed=Number.isFinite(previous)&&previous>=10&&previous<=150?previous:defaultSpeed
  const eligible=objects.filter(o=>o.userData.kg&&!o.userData.joint&&!lights.switches.has(o)&&
    !furniture.test(o.name)&&!appliances.test(o.name))
  const allowed=new Set(eligible)
  const hidden=new Set()
  const entry=o=>o.userData.zone+'/'+o.name
  const key=o=>'removed'+o.userData.id
  const history=net.multiplayer?[]:read(removedKey,[])
  if(Array.isArray(history)&&history.length){
    const names=new Set(history)
    for(const o of eligible)if(names.has(entry(o)))state[key(o)]=true
  }
  let deleting=false,undoTimer,updatePanel
  $('modal').addEventListener('close',()=>{updatePanel=null})
  function mode(on){
    if(on&&!ready()){toast('请先起身并放下手里的物品');return}
    deleting=on
    $('deleteBar').hidden=!on
    $('view').classList.toggle('deleting',on)
    select(null)
  }
  $('finishDelete').onclick=()=>mode(false)
  function update(){
    let changed=false
    for(const o of eligible){
      const off=state[key(o)]===true
      if(off===hidden.has(o))continue
      if(off)hidden.add(o)
      else hidden.delete(o)
      sim.setRemoved(o,off)
      changed=true
    }
    if(changed){
      if(!net.multiplayer&&!save(removedKey,[...hidden].map(entry)))toast('浏览器不能保存，删除只在本次有效')
      $('undo').hidden=true
    }
    updatePanel?.(changed)
  }
  const canRemove=o=>allowed.has(o)&&o.visible&&!sim.carrying(o)
  function restore(o){
    set({[key(o)]:false})
    toast('已恢复 '+o.name)
  }
  function remove(o){
    if(!canRemove(o)){toast('这件物品需要保留');return}
    if(!ready()){mode(false);return}
    if(family(o).length){toast('请先移开附在上面的物品');return}
    select(null)
    set({[key(o)]:true})
    const undo=$('undo')
    undo.hidden=false
    undo.querySelector('span').textContent='已删除 '+o.name
    undo.querySelector('button').onclick=()=>restore(o)
    clearTimeout(undoTimer)
    undoTimer=setTimeout(()=>undo.hidden=true,5500)
  }
  function settings(){
    dialog('设置',`
      <div class="pref"><label for="sensitivity">鼠标灵敏度</label><output for="sensitivity" id="speed"></output></div>
      <input type="range" id="sensitivity" min="10" max="150" step="5">
      <div class="marks"><span>慢</span><button id="defaultSpeed">恢复默认</button><span>快</span></div>
      <p>移动鼠标、拖动和锁定视角时生效。100% 为原来的速度。</p>
      <div class="pref"><h3>整理物件</h3><button class="soft" id="deleteMode"></button></div>
      <p>开启后，单击物件就能删除，拖动画面转头。家具主体和必要设备会保留。${net.multiplayer?'联机房间里的朋友也会看到变化。':'删除记录保存在当前浏览器里。'}</p>
      <div id="deleted"></div>`)
    const slider=$('sensitivity')
    const showSpeed=()=>{slider.value=speed;$('speed').value=speed+'%'}
    slider.oninput=()=>{speed=slider.valueAsNumber;showSpeed();save(speedKey,speed)}
    $('defaultSpeed').onclick=()=>{slider.value=defaultSpeed;slider.oninput()}
    showSpeed()
    $('deleteMode').textContent=deleting?'退出点选删除':'开启点选删除'
    $('deleteMode').onclick=()=>{close();mode(!deleting)}
    function list(){
      const target=$('deleted')
      if(!target)return
      target.replaceChildren()
      if(!hidden.size)return
      const head=document.createElement('div');head.className='pref'
      head.append('已删除 · '+hidden.size,button('全部恢复',()=>set(Object.fromEntries([...hidden].map(o=>[key(o),false])))))
      target.append(head)
      for(const o of [...hidden].reverse()){
        const row=document.createElement('div');row.className='line'
        row.append(o.name,button('恢复',()=>restore(o)))
        target.append(row)
      }
    }
    updatePanel=changed=>{if(changed)list()}
    list()
  }
  function lighting(){
    const section=dialog('家里的灯',`
      <div class="bulk"><button id="onAll">全屋开灯</button><button id="offAll">全屋关灯</button><button id="time"></button></div>
      <div class="pref"><label for="roomLight">分房间控制</label><output id="lit"></output></div>
      <div class="roomSelect"><select id="roomLight"></select><button id="roomPower" class="soft"></button></div><div id="switches"></div>`)
    const groups=new Map(),room=$('roomLight')
    for(const l of lights.switches.values()){
      const name=l.o.userData.zone
      if(!groups.has(name))groups.set(name,[])
      groups.get(name).push(l)
    }
    for(const name of groups.keys())room.add(new Option(name,name))
    if(groups.has(zone()))room.value=zone()
    const anyOn=()=>groups.get(room.value).some(l=>l.on())
    $('roomPower').onclick=()=>lights.all(!anyOn(),groups.get(room.value))
    $('onAll').onclick=()=>lights.all(true)
    $('offAll').onclick=()=>lights.all(false)
    $('time').onclick=()=>set({night:!state.night})
    function refresh(){
      if(!section.contains(room))return
      $('roomPower').textContent=anyOn()?'本房关灯':'本房开灯'
      $('time').textContent=state.night?'切到白天':'切到夜晚'
      $('lit').value=[...lights.switches.values()].filter(l=>l.on()).length+' / '+lights.switches.size+' 盏亮着'
      for(const [i,b] of [...$('switches').children].entries()){
        const l=groups.get(room.value)[i]
        b.setAttribute('aria-checked',String(l.on()))
      }
    }
    room.onchange=()=>{
      $('switches').replaceChildren(...groups.get(room.value).map(l=>{
        const b=button(l.label,()=>l.toggle())
        b.setAttribute('role','switch')
        b.insertAdjacentHTML('afterbegin',icon(l===lights.star?'star':'lights'))
        b.append(document.createElement('i'))
        return b
      }))
      refresh()
    }
    room.onchange()
    updatePanel=refresh
  }
  return {canRemove,remove,settings,lighting,mode,update,get deleting(){return deleting},get gain(){return speed/100}}
}
