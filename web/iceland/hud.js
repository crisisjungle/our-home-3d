import {$,icon,dialog,toast} from '../ui.js'
import {windscape} from '../airship/sound.js'
import {panorama} from '../atlas.js'
import {skies} from './scene.js'
import {stages} from './falls.js'

import {action,compassTape,wings,glyph} from '../hud.js'
import {viewControls,driveControls,levelReading} from '../airship/panel.js'

export const flightHUD=`
  <div class="logbook ice-log">
    ${wings}<div><b class="scene-title" id="ice-name">教会山</b>
      <div class="miles"><output id="mileage" aria-live="off"></output></div>
    </div>
  </div>
  ${compassTape()}
  <div class="ice-stop" role="group" aria-label="地图与落点">
    ${action('ice-map','map','查看地图与落点 · M','地图')}
    ${action('ice-land','land','就近降落或升空 · H','降落')}
    ${action('ice-exit','walk','从玄关走到屋外 · E','开门漫步')}
    ${action('ice-photo','camera','保存不带界面的照片 · O','拍照')}
  </div>
  <div class="ice-trail" role="group" aria-label="步行路线与取景">
    <button id="ice-target" title="取消步行标记" hidden><i id="target-arrow">${glyph('ascend')}</i><span id="target-dist"></span>${glyph('close')}</button>
    ${action('ice-vista','frame','对准山瀑 · C','山瀑同框','hidden')}
    ${action('ice-shutter','shutter','切换快门 · J','慢门','aria-keyshortcuts="J" hidden')}
  </div>
  <div class="ice-trek" role="group" aria-label="徒步">
    <button id="ice-face" title="看向飞屋 · F"><i id="ice-arrow">${glyph('ascend')}</i><span id="ice-dist"></span></button>
    ${action('ice-run','run','持续跑步 · R','跑步','aria-pressed="false"')}
    ${action('ice-board','house','回到门廊或进入家中 · B','回到门前')}
  </div>
  <div class="helm ice-nav" role="group" aria-label="航行与视角">
    ${viewControls}
    ${action('other-sky','sky','切换场景 · G','换景')}
    ${action('homeport','back','回到起点窗边 · T','返航')}
  </div>
  ${driveControls}
  <div class="altimeter">${levelReading}</div>
  <div class="winch ice-lift" role="group" aria-label="调节高度">
    ${action('rise','ascend','上升 · 空格','上升','data-key="Space"')}
    ${action('descend','ascend','下降 · C','下降','data-key="KeyC"')}
  </div>
  <small id="pilotHint" class="key-hints"></small>`

export function launchDialog(atlas,launch){
  const touch=matchMedia('(pointer:coarse)').matches
  const d=dialog('飞越冰岛',`<div class="atlas">
    <div class="flight-art">${panorama('iceland')}</div>
    <div class="inset"><strong>教会山 · 斯奈山半岛</strong>
    <p>把家停在瀑布边，从玄关走上观景台。也可以驾驶飞屋，沿着海岸飞越山脊。</p></div>
    <div class="at-row ice-walk-in"><button class="main" id="launch-land">${icon('home')} 降落双瀑 · 出门漫步</button></div>
    <div class="segment" role="group" aria-label="天色">${skies.map((s,i)=>`<button data-sky="${i}">${s}</button>`).join('')}</div>
    <div class="segment" role="group" aria-label="瀑布水量">${stages.map((s,i)=>`<button data-flow="${i}">${s}</button>`).join('')}</div>
    <div class="segment" role="group" aria-label="起飞视角"><button id="start-outside" aria-pressed="true">屋外跟拍</button><button id="start-cockpit" aria-pressed="false">驾驶舱</button><button id="start-inside" aria-pressed="false">留在屋里</button></div>
    <p id="start-hint"></p>
    <p>${touch?'飞行时点「降落」，落稳后点「开门漫步」。地图可以选择落点。':'H 降落或起飞，E 开门漫步，M 地图。V 进出屋，K 换窗，Y 换天色，L 调水量，N 听风，Z 收起界面，T 返航。'}</p>
    <div class="at-row ice-launch"><button class="soft" id="launch-tour">沿岸环游</button><button class="soft" id="launch-summit">双瀑越峰</button><button class="soft" id="launch-pasture">牧场低飞</button><button class="main" id="launch">自由驾驶</button></div></div>`)
  for(const button of d.querySelectorAll('[data-sky]'))button.onclick=()=>atlas.setSky(+button.dataset.sky)
  for(const button of d.querySelectorAll('[data-flow]'))button.onclick=()=>atlas.setFlow(+button.dataset.flow)
  atlas.refreshSky()
  let inside=false
  function chooseCamera(cabin){
    inside=cabin
    $('start-outside').setAttribute('aria-pressed',!inside)
    $('start-inside').setAttribute('aria-pressed',inside===true)
    $('start-cockpit').setAttribute('aria-pressed',inside==='cockpit')
    if(inside==='cockpit'){
      $('start-hint').textContent=touch?'按住方向键驾驶，拖动看侧窗。左下加速，右下升降。':'WASD 驾驶，空格 / C 升降，Shift 加速。拖动环视，K 回正，F 换到屋外。'
      return
    }
    const drive=inside?'在窗边看着家起飞。方向键驾驶，WASD 在屋内走动。':'WASD 驾驶。单击画面后移动鼠标环视，滚轮拉近或拉远。'
    const gestures=inside?'左侧摇杆在屋里走动，右下角的方向键掌舵。拖动窗景环视，点「屋外」看飞屋。':'按住方向键驾驶，右侧控制升降。单指拖动环视，双指缩放，点「进屋」回到窗边。'
    $('start-hint').textContent=touch?gestures:drive+'空格上升，C 下降，按住 Shift 加速，P 悬停。'
  }
  $('start-outside').onclick=()=>chooseCamera(false)
  $('start-cockpit').onclick=()=>chooseCamera('cockpit')
  $('start-inside').onclick=()=>chooseCamera(true)
  chooseCamera(false)
  $('launch-land').onclick=()=>launch('walk')
  $('launch').onclick=()=>launch(false,inside)
  $('launch-tour').onclick=()=>launch('coast',inside)
  $('launch-summit').onclick=()=>launch('summit',inside)
  $('launch-pasture').onclick=()=>launch('pasture',inside)
}

export function shortcuts(atlas,viewWindow,life){
  const bar=document.createElement('div')
  bar.id='iceland-tools'
  bar.className='scene-ui'
  bar.setAttribute('role','group')
  bar.setAttribute('aria-label','冰岛窗景')
  bar.innerHTML=`${action('ice-audio','air','听风声和瀑布 · N','','aria-pressed="false"')}
    ${action('tour','guide','沿岸环游 · R','环游','aria-pressed="false"')}
    ${action('change-sky','sun','切换天色 · Y','<span data-sky-name>极光</span>')}
    ${action('change-flow','flow','切换瀑布水量 · L','<span data-flow-name>常水</span>')}
    ${action('window-seat','window','切换阳台、飘窗和灯下 · K','换窗')}
    ${action('hide-hud','frame','隐藏或显示界面 · Z','','aria-pressed="false"')}`
  document.body.append(bar)
  const listen=$('ice-audio')
  let sound=null
  function silence(){
    sound?.stop();sound=null
    listen.setAttribute('aria-pressed','false')
  }
  function waterSounds(){
    if(sound)return silence()
    life.activate()
    const ctx=life.audio()
    if(!ctx)return toast('请先用家里的声音开关取消静音')
    sound=windscape(ctx)
    listen.setAttribute('aria-pressed','true')
    listen.blur()
  }
  function soundTick(f,paused){
    if(!sound)return
    if(atlas.id!=='iceland'||!life.audio())return silence()
    sound.update('iceland',f,paused)
  }
  listen.onclick=waterSounds
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound)silence()})
  window.addEventListener('pagehide',silence)
  function sceneMode(){
    if(atlas.id!=='iceland')return
    const state=document.body.classList.toggle('scenic')
    $('hide-hud').setAttribute('aria-pressed',state)
    $('hide-hud').blur()
  }
  function nextWindow(){
    viewWindow('next')
  }
  $('window-seat').onclick=nextWindow
  $('change-sky').onclick=()=>atlas.setSky()
  $('change-flow').onclick=()=>atlas.setFlow()
  $('hide-hud').onclick=sceneMode
  return {sceneMode,nextWindow,soundTick,waterSounds,stepSound:(kind,run)=>sound?.step(kind,run)}
}

