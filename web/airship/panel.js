import {action,compassTape,setBearing,glyph,wings,write,labelAction,keyHints} from '../hud.js'
import {cityLink} from '../europe/link.js'
import {$,dialog} from '../ui.js'
import {panorama} from '../atlas.js'
import {skylands,isSkyland} from '../skylands/scene.js'
import {maxLift,minLift,perBundle} from './lift.js'
import {datum} from './pilot.js'

export function ticket(atlas,{start,depart,crew}){
  const selected=isSkyland(atlas.id)?atlas.id:'sea'
  const sheet=dialog('飞屋旅行',`<div class="atlas boarding">
    <div class="world-cards">${Object.keys(skylands).map(s=>
      `<button data-destination="${s}" aria-pressed="${s===selected}">${panorama(s)}<strong>${skylands[s][0]}</strong><small>${skylands[s][1]}</small></button>`).join('')}</div>
    <div class="segment" role="group" aria-label="起飞视角"><button id="start-outside" aria-pressed="true">屋外跟拍</button><button id="start-cockpit" aria-pressed="false">驾驶舱</button></div>
    <div class="at-row"><button class="soft" id="fly-where">更多风景</button>${!crew.waiting?'<button class="soft" id="to-iceland">冰岛极光</button>':''}<button class="main" id="fly-now">飞往${skylands[selected][0]}</button></div>
    ${!crew.waiting && cityLink(true) ? '<div class="at-row">'+cityLink(true)+'</div>' : ''}
    <div id="crew-offer"></div>
    <details><summary>驾驶与快捷键</summary><p>F 坐进驾驶舱，WASD 或拖动双柄舵驾驶，Shift 加速。拖动窗景环视，K 回正。轻点加球或剪绳，长按连续升降。空格上升，C 下降，P 悬停。单人按 H 掠水，再按 H 拉升。在开阔海面按住 C 入水，U 辅助下潜。</p>
    <p>V 进屋或回到屋外，K 换窗。进屋后 WASD 走动，方向键掌舵。R 领航，Y 换天色，Z 隐藏仪表，O 拍照，T 返航。</p></details>
    <div class="at-row" id="current-flight"><button class="soft" id="launch"></button></div>
  </div>`)
  let to=selected,helm=false
  function seat(value){
    helm=value
    $('start-outside').setAttribute('aria-pressed',!helm)
    $('start-cockpit').setAttribute('aria-pressed',helm)
    const city=sheet.querySelector('[data-europe]')
    if(city)city.outerHTML=cityLink(true,helm)
  }
  $('start-outside').onclick=()=>seat(false)
  $('start-cockpit').onclick=()=>seat(true)
  $('launch').textContent='从当前窗景出发 · '+atlas.label()
  $('launch').onclick=()=>start(false,null,helm)
  $('fly-where').onclick=atlas.open
  if($('to-iceland'))$('to-iceland').onclick=async e=>{
    if(!await atlas.visitIceland(e.currentTarget))return
    $('voyage').click()
    if(helm)$('start-cockpit')?.click()
  }
  $('fly-now').onclick=()=>depart(to,helm)
  function select(scene){
    to=scene
    for(const b of sheet.querySelectorAll('[data-destination]'))b.setAttribute('aria-pressed',b.dataset.destination===to)
    $('current-flight').hidden=atlas.id===to
    $('fly-now').textContent='飞往'+skylands[to][0]
    $('crew-offer').dataset.to=to
    crew.offer(to)
  }
  for(const b of sheet.querySelectorAll('[data-destination]'))b.onclick=()=>select(b.dataset.destination)
  select(to)
}

export const viewControls=`${action('park','hold','悬停或继续 · P','悬停','aria-pressed="false"')}
    ${action('cockpit-view','yoke','驾驶舱或屋外 · F','驾驶舱','aria-pressed="false"')}
    ${action('flight-view','house','进屋或到屋外 · V','进屋','aria-pressed="false"')}
    ${action('next-window','center','切换窗景 · K','换窗')}`
export const driveControls=`<div class="airspeed">
    <span class="caption">${glyph('bolt')}<span id="drive-mode">航速</span></span>
    <div class="reading"><output id="airspeed" aria-label="航速，米每秒" aria-live="off"></output>m/s</div>
    <div class="throttle"><i id="speed-bar" class="meter-fill"></i></div>
  </div>
  <div class="steer" role="group" aria-label="转向与推进">
    <button data-key="KeyA" title="左转 · A" aria-label="左转">${glyph('back')}</button>
    <button data-key="KeyW" title="前进 · W" aria-label="前进">${glyph('ascend')}</button>
    <button data-key="KeyS" title="后退 · S" aria-label="后退">${glyph('ascend')}</button>
    <button data-key="KeyD" title="右转 · D" aria-label="右转">${glyph('back')}</button>
    ${action('boost','boost','加速 · Shift','加速','aria-pressed="false"')}
  </div>`
export const levelReading=`<span class="caption"><output id="climb" class="climb" aria-live="off"></output>高度 ${glyph('alt')}</span>
    <div class="reading"><output id="height" aria-label="高度，米" aria-live="off"></output>m</div>`

export function deck(atlas){
  const sky=isSkyland(atlas.id)
  return `<div class="logbook">
    ${wings}
    <div><b class="scene-title" id="route-name"></b>
    <div class="miles"><output id="mileage" aria-live="off"></output><span id="crew-role" hidden></span></div></div>
  </div>
  ${compassTape()}
  <div class="helm" role="group" aria-label="航行与视角">
    ${viewControls}
    ${action('other-sky','map','切换场景 · G','换景')}
    ${action('pass','invite','邀请同伴','邀请','hidden')}
    ${action('homeport','back','返航 · T','返航')}
  </div>
  <div class="lens" role="group" aria-label="风景与航线">
    ${sky?action('wind-sound','air','风声、水声和风铃 · M','','aria-pressed="false"')
      +action('guide','guide','自动掌舵，保留升降控制 · R','领航','aria-pressed="false"')
      +action('weather','sun','切换晴空和晚霞 · Y','<span data-sky-name></span>'):''}
    ${sky||atlas.id==='coast'||atlas.id==='alpine'?action('skim','skim','贴水滑行 · H','掠水','aria-pressed="false"'):''}
    ${sky||atlas.id==='coast'?action('submerge','dive','下降，触海后自动变成潜水小屋 · U','下潜','aria-pressed="false"'):''}
    ${action('clean-frame','frame','收起或显示仪表 · Z')}
  </div>
  ${driveControls}
  <button id="roof-view" aria-pressed="true" title="展开或折叠屋顶镜 · B" aria-label="展开或折叠气球实时镜头"><span>${glyph('roof')}屋顶镜</span></button>
  <div class="altimeter">
    ${levelReading}
    <div class="lift-dial" aria-hidden="true">${'<i></i>'.repeat(1+(maxLift-minLift)/2)}</div>
    <output id="gas"></output>
    <span id="lift-event" role="status"></span>
  </div>
  <div class="winch" role="group" aria-label="调节高度">
    ${action('less','snip','剪绳 · −　单人长按下降 · C','剪绳')}
    ${action('more','lift','加球 · ＋　单人长按上升 · 空格','加球')}
  </div>
  <small id="pilotHint" class="key-hints"></small><span id="route-alert" role="status"></span>`
}
export function staff(crew,atlas){
  const mate=crew.role==='crew',delegated=crew.role==='pilot'&&crew.occupied
  $('journey').classList.toggle('operator',mate)
  $('journey').classList.toggle('delegated',delegated)
  $('crew-role').hidden=!crew.member
  write('crew-role',mate?'气球手':delegated?'驾驶员 · 双人':'驾驶员 · 等待同伴')
  $('pass').hidden=crew.role!=='pilot'||crew.occupied
  $('other-sky').hidden=crew.member
  $('park').hidden=mate
  if($('weather'))$('weather').hidden=$('guide').hidden=mate
  if($('skim'))$('skim').hidden=crew.member
  if($('submerge'))$('submerge').hidden=crew.member
  write('homeport',mate?'离开':'返航')
  labelAction('homeport',mate?'离开航班 · T':'返航 · T')
  write('route-name',atlas.label())
}
export function counter(f,delta=0){
  const count=f.balloons
  write('gas',count+' 束 · '+count*perBundle+' 只')
  // Even at the trim limit a single pilot may still hold to dive or rise.
  const crew=!$('crew-role').hidden
  $('less').disabled=crew&&count<=minLift
  $('more').disabled=crew&&count>=maxLift
  const marks=document.querySelectorAll('.lift-dial i')
  marks.forEach((m,i)=>m.classList.toggle('full',i<=(count-minLift)/2))
  if(!delta)return
  const e=$('lift-event')
  e.textContent=(delta>0?'充入 ':'剪开 ')+Math.abs(delta)+' 束 · '+Math.abs(delta)*perBundle+' 只'
  e.getAnimations().forEach(a=>a.cancel())
  e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,offset:.12},{opacity:1,offset:.73},{opacity:0,transform:'translateY(-8px)'}],{duration:1570})
}
const hints={
  outside:[['WASD','驾驶'],['Shift','加速'],['F','驾驶舱'],['V','进屋'],['空格 / C','升降']],
  cabin:[['WASD','走动'],['↑↓←→','驾驶'],['K','换窗'],['V','屋外'],['空格 / C','升降']],
  helm:[['WASD','驾驶'],['空格 / C','升降'],['Shift','加速'],['K','回正'],['F','屋外']],
  mate:[['＋ / −','调高度'],['V','换视角'],['K','换窗']],
  paused:[['P','继续飞行']],
  touring:[['↑↓←→','接管'],['R','结束环游'],['V','换视角']],
  guided:[['↑↓←→','接管'],['＋ / −','调高度'],['V','换视角']]
}
function shortcuts(mode){
  const el=$('pilotHint')
  if(el.dataset.mode===mode)return
  el.dataset.mode=mode
  el.innerHTML=keyHints(hints[mode])
}
export function instruments(f,id,paused,crew,{heading,altitude,distance,fast,guided,guideName='领航'}){
  const moving=!paused&&Math.abs(f.v)>.4
  const climb=paused?'悬停':f.motion?.wet>.04?'掠水':moving?(f.v>0?'↑ ':'↓ ')+Math.abs(f.v).toFixed(1)+' m/s':'平飞'
  const speed=paused?0:Math.abs(f.speed)
  const print=speed.toFixed(1)
  if($('airspeed').textContent!==print){
    write('airspeed',print)
    $('speed-bar').style.transform='scaleX('+Math.min(1,speed/(id==='iceland'?67:isSkyland(id)?82:29))+')'
  }
  const boosting=fast&&!paused&&crew.role!=='crew'
  $('boost').classList.toggle('active',boosting)
  write('drive-mode',paused?'悬停':guided?guideName:f.speed<-.1?'倒航':'航速')
  write('height',String(Math.round(altitude)))
  write('climb',climb)
  if(isSkyland(id)&&crew.role!=='crew'&&f.setting)$('climb').title='目标高度约 '+Math.round(f.level+datum(id))+' 米，接近地面时自动避让'
  setBearing(heading)
  write('mileage',(distance<1000?Math.round(distance)+' m':(distance/1000).toFixed(2)+' km')+' 航程')
  shortcuts(crew.role==='crew'?'mate':paused?'paused':guided?(id==='iceland'?'touring':'guided'):f.cockpit?'helm':f.external?'outside':'cabin')
}
