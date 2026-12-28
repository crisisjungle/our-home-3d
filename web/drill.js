import {$,dialog,close,toast,showRooms} from './ui.js'
import {createQuake} from './quake.js'
import {scenario} from './ground-motion.js'

const grades=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ']
const feel=['','通常无感','少数人有感','室内可感','门窗可能作响','小物可能摇动','不稳物品可能倾倒','家具可能移动','重家具可能倾倒','剧烈摇晃','极剧烈摇晃']
const sites={225:'偏软土',360:'坚实土',760:'岩地'}
const variation=['偏弱','中位','偏强']
const intensity=s=>'约 MMI '+grades[s.mmi]+' · '+feel[s.mmi]
const peaks=s=>'水平峰值 '+s.pga.toFixed(s.pga<.001?6:s.pga<.01?4:3)+' g · '+s.pgv.toFixed(s.pgv<.01?4:s.pgv<1?2:1)+' cm/s'
const summary=s=>'Mw '+s.magnitude.toFixed(1)+' · '+s.distance+' km · '+sites[s.vs30]+' · '+variation[s.residual+1]
const rooms={
 '客厅':'避开飘窗、铜吊灯、展示架和镜子。小圆茶几太低，别勉强钻入。附近没有坚固桌子时，就近在室内侧低伏，抱头护颈。',
 '工作区':'若身旁的工作桌稳固且桌下有空间，伏到桌下，抓紧桌腿。避开显示器、冰箱和高柜。',
 '卧室':'若已在床上，留在床上用枕头护住头颈。若已起身，远离窗与衣架，就近低伏护头。',
 '厨房':'避开吊柜、灶台和可能滑落的器皿，低伏护头。不要为取物或关火穿越厨房。',
 '玄关':'避开门扇、鞋柜和悬挂物，就近蹲伏护头。门框并非可靠掩护。',
 '卫生间':'若已在卫生间，避开镜子、玻璃隔断和吊柜，低伏护头。别从别处跑来躲。',
 '休闲阳台':'避开外窗、玻璃、外沿及高柜。尽可能就近移到室内侧，立即低伏护住头颈。',
 '生活阳台':'远离玻璃、外沿和可能掉落的物品，尽可能就近移到室内侧，低伏护头。'
}
const sources=`<div class="safety-source">
 <a href="https://www.mem.gov.cn/xw/xwfbh/2025n05y12xwfbh/" target="_blank" rel="noreferrer">应急管理部</a>
 <a href="https://www.cneb.gov.cn/kepuku/ziranzaihai/dizhizaihai/dizhen/" target="_blank" rel="noreferrer">国家应急广播</a>
 <a href="https://www.cdc.gov/earthquakes/safety/stay-safe-during-an-earthquake.html" target="_blank" rel="noreferrer">CDC 震时</a>
 <a href="https://www.cdc.gov/earthquakes/safety/stay-safe-after-an-earthquake.html" target="_blank" rel="noreferrer">CDC 震后</a>
</div>`
const after='摇晃停止后检查伤情及周围危险。需要撤离时，确认通道安全再走楼梯，勿用电梯。警惕余震，听从现场指挥。'
function setupDrill({api,sim,zone,pointAt,syncScreens,clear,go,stand,goods,settings,inBed,changeBed}){
 const quake=createQuake({sim,objects:api.objects,studio:api.studio})
 const hud=$('guidance')
 const prefs={magnitude:6.5,distance:5,vs30:360,residual:0,duration:0,lead:5}
 let waiting=0,place='',floor=0,bed=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,showing=false
 const nearby=()=>bed?'留在床上，用枕头遮护头颈，抓牢。不要光脚跑过可能有碎玻璃的地面。':rooms[place]
 function warningTip(seconds){
   if(bed)return '留在床上，立即用枕头护头颈。'
   if(!seconds)return '一感觉到摇晃，立即低伏、护住头颈并抓牢。'
   return seconds<=5?'立即低伏、保护头颈，就近抓牢。':'立即就近找坚固掩护，护住头颈。可同时出声提醒身边的人。'
 }
 function floorTip(f){
   if(f===1)return '即使在一层，震动中也不要冲出门。就近找掩护，震后再判断撤离。'
   return '身处 '+f+' 层，震动中不要冲向楼梯、搭电梯或跑去厕所。'+(f>=7?'高层可能持续摇晃，抓牢掩护物直到晃动停止。':'不要停在门框下。')
 }
 function show(){
   if(!api.local){toast('地震演练仅在单人模式开放，不会改动联机房间。');return}
   place=zone();floor=settings.floor;bed=inBed()
   const group=(key,title,values,format)=>`<label>${title}</label><div class="segment">${values.map(v=>`<button data-setting="${key}" data-option="${v}" aria-pressed="${prefs[key]===v}">${format(v)}</button>`).join('')}</div>`
   const range=(key,title,min,max,step)=>`<label for="q-${key}">${title} <output id="q-${key}-value"></output></label>
     <input id="q-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${prefs[key]}">`
   const panel=dialog('地震演练',`<div class="atlas seismic">
    <span class="fine">浅层走滑模拟 · 无真实预警，不评估楼房安全</span>
    <div class="inset" aria-live="polite"><strong id="q-intensity"></strong><p id="q-peaks"></p>
     <div class="q-scale" aria-hidden="true"><i></i></div>
    </div>
    ${range('magnitude','矩震级 Mw',3,8,.1)}
    ${range('distance','距断层地表投影',0,100,1)}
    <div class="q-pair">
     <div>${group('vs30','场地',[225,360,760],v=>sites[v])}</div>
     <div>${group('residual','同条件下的波动',[-1,0,1],v=>variation[v+1])}</div>
    </div>
    ${group('duration','演练时长',[0,5,10,15,30],i=>i?i+' 秒':'自动')}
    ${group('lead','模拟预警提前量',[0,5,10,20],i=>i?i+' 秒':'无预警')}
    <div class="q-place"><b>${floor} 层 · ${place}</b> <span id="q-brief"></span></div>
    <button id="q-begin" class="main">开始演练</button>
    <div class="at-row"><button id="q-room" class="soft">换房间</button><button id="q-bed" class="soft">${bed?'起身':'卧床演练'}</button><button id="q-reduce" class="soft"></button></div>
    <details><summary>震感与物件碰撞怎么算</summary>
     <p>同一震级在不同地点的震感会变。距离从房屋量到断层破裂面的地表投影，投影范围内按 0 km 计算。三种场地的 Vs30 分别为 225、360、760 m/s。</p>
     <p>水平加速度和速度取不同方向峰值的中位数。偏弱和偏强分别取对数中位值上下一个标准差。MMI 是按速度粗估的修订麦加利烈度，与中国地震烈度分级有区别。</p>
     <p>楼面随地面平移，楼层仅影响提示。使用合成波形，自动时长最多 45 秒。两盏吊灯可绕固定点摆动。物件按估算材质与质量碰撞，未模拟破碎、液体或建筑变形。</p>
     <div class="safety-source"><a href="https://pubs.usgs.gov/publication/70048353" target="_blank" rel="noreferrer">水平运动</a><a href="https://pubs.usgs.gov/publication/70185560" target="_blank" rel="noreferrer">竖向运动</a><a href="https://www.conservation.ca.gov/cgs/publications/ms48" target="_blank" rel="noreferrer">MMI 换算</a></div>
    </details>
    <details><summary>房间防护、震后撤离与依据</summary>
     <p>${nearby()} ${floorTip(floor)}</p>
     <p>${after} 若受困，尽量用短信、敲击管道或哨声求救。用衣物遮住口鼻，避免扬尘。楼层、预警秒数和模型都不能判断谁能生还。</p>
     <p>演练使用「窗外 → 校准」设置的楼层。无法核实桌子承重、墙体和楼梯实际状况，请遵从当地应急指令。</p>${sources}</details>
    </div>`)
   function sync(){
     const s=scenario(prefs)
     $('q-magnitude-value').textContent=s.magnitude.toFixed(1)
     $('q-distance-value').textContent=s.distance+' km'
     $('q-intensity').textContent=intensity(s)
     $('q-peaks').textContent=peaks(s)+' · '+s.duration+' 秒'
     panel.querySelector('.q-scale i').style.left=(s.mmi*10-5)+'%'
     $('q-brief').textContent=warningTip(prefs.lead)
     $('q-reduce').textContent=reduced?'镜头晃动 · 关':'镜头晃动 · 开'
     for(const b of panel.querySelectorAll('[data-setting]'))b.setAttribute('aria-pressed',String(prefs[b.dataset.setting]===+b.dataset.option))
   }
   for(const b of panel.querySelectorAll('[data-setting]'))b.onclick=()=>{prefs[b.dataset.setting]=+b.dataset.option;sync()}
   for(const key of ['magnitude','distance']){
     $('q-'+key).oninput=e=>{prefs[key]=e.target.valueAsNumber;sync()}
   }
   $('q-begin').onclick=begin;$('q-reduce').onclick=()=>{reduced=!reduced;sync()}
   $('q-room').onclick=()=>showRooms(i=>{go(i);show()})
   $('q-bed').onclick=()=>{if(changeBed())show();else $('q-brief').textContent='双人床不在房间里，请先从回收站取回。'}
   sync()
 }
 function begin(){
   if(sim.held()){toast('请先放下物品再演练');close();return}
   close();clear()
   if(quake.result)quake.restore()
   goods.beforeQuake()
   document.body.classList.add('tremor');document.body.classList.remove('aftermath')
   waiting=prefs.lead;showing=true;hud.hidden=false
   hud.innerHTML=`<strong id="q-phase"></strong><div class="advice" id="q-guide"></div><progress max="1" value="0"></progress><div class="at-flex"><button id="q-stop">提前结束</button><button id="q-cancel">退出并还原</button></div>`
   $('q-cancel').onclick=exit;$('q-stop').onclick=()=>{if(waiting)exit();else{quake.stop();report()}}
   if(!waiting)start()
   if(showing)status()
 }
 function start(){
   try{if(!quake.start(prefs))throw Error()}catch{exit();toast('无法创建演练场景，已退出。')}
 }
 function status(){
   const h=waiting?`演练预警 · ${Math.ceil(waiting)} 秒　立即就近防护`:`模拟 Mw ${quake.profile.magnitude.toFixed(1)} · ${quake.profile.distance} km　${bed?'留在床上，护住头颈':'伏地、遮挡、手抓牢'}`
   const line=waiting?(bed?'':warningTip(waiting))+nearby()+' '+floorTip(floor):nearby()+' 不冲出门，不跨房间，不下楼。'
   if($('q-phase').textContent!==h)$('q-phase').textContent=h
   if($('q-guide').textContent!==line)$('q-guide').textContent=line
   hud.querySelector('progress').value=waiting?1-waiting/prefs.lead:quake.progress
 }
 function report(){
   clear();stand();syncScreens()
   document.body.classList.add('aftermath')
   const r=quake.result
   hud.innerHTML=`<strong>Mw ${r.profile.magnitude.toFixed(1)} · ${r.total} 件中 ${r.moved} 件有变化</strong>
     <div class="advice">${r.fallen} 件跌落 · ${r.tilted} 件倾倒 · ${r.impacts.length} 对明显碰撞　可走动查看，暂不改变摆设。${after}</div>
     <div class="at-flex" style="margin-top:8px"><button id="q-results">查看清单</button><button id="q-visit">换房间</button><button id="q-again">再试一次</button><button id="q-restore" class="gold">还原震前布置</button></div>`
   $('q-visit').onclick=()=>showRooms(go)
   $('q-restore').onclick=exit
   $('q-again').onclick=()=>{exit();show()}
   $('q-results').onclick=()=>{
     const panel=dialog('震后清单',`<div class="atlas seismic">
       <div class="inset"><strong>${summary(r.profile)}</strong><p>${intensity(r.profile)}<br>设定${peaks(r.profile)}<br>已模拟 ${r.elapsed.toFixed(1)} / ${r.profile.duration} 秒</p></div>
       <input type="search" id="q-filter" placeholder="按物品、材料或房间筛选" aria-label="筛选物品与碰撞记录">
       <details id="q-contacts"><summary>明显碰撞 · ${r.impacts.length} 对</summary><p>按接触点碰前的法向相对速度估算。仅列至少 0.5 m/s 的新接触，同一对取最快一次，未模拟破损。</p></details>
       <details id="q-excluded" ${r.skipped.length?'':'hidden'}><summary>支撑不稳或重叠，保持原位 · ${r.skipped.length} 件</summary><p></p></details>
       <h3>物件变化 · ${r.moved} 件</h3>
       <p>从震前静稳位置计算，移动至少 1 cm 或倾斜至少 10° 才记录。倾斜超过 45° 算倾倒，最低点下降超过 20 cm 算跌落。两者可同时发生。点选物品可查看现场。</p>
       <div id="q-items"></div></div>`)
     panel.querySelector('#q-excluded p').textContent=r.skipped.join('、')
     const entries=[]
     function row(parent,title,detail,value,id){
       const target=id==null?null:api.objects[id]
       const item=document.createElement(target?'button':'div'),desc=document.createElement('span')
       item.className='line'
       desc.textContent=title
       const sub=document.createElement('small'),amount=document.createElement('b')
       sub.textContent=detail;amount.textContent=value
       desc.append(sub);item.append(desc,amount);$(parent).append(item)
       entries.push([item,title+' '+detail])
       if(target)item.onclick=()=>{close();pointAt(target)}
     }
     for(const c of r.impacts)row('q-contacts',c.name+' × '+c.other,c.material+' / '+c.otherMaterial,c.speed.toFixed(2)+' m/s')
     for(const c of r.changes){
       const mass=c.kg<1?Math.round(c.kg*1000)+' g':+c.kg.toFixed(2)+' kg'
       row('q-items',c.name+(c.fallen?' · 跌落':'')+(c.tilted?' · 倾倒':''),c.zone+' · '+c.material+' · '+mass,(c.distance*100).toFixed(1)+' cm',c.id)
     }
     $('q-filter').oninput=e=>{
       const value=e.target.value.trim()
       for(const [item,text] of entries)item.hidden=!text.includes(value)
       for(const id of ['q-contacts','q-items']){
         const count=$(id).querySelectorAll('.line:not([hidden])').length
         if(id==='q-contacts')$(id).querySelector('summary').textContent='明显碰撞 · '+count+' 对'
         else panel.querySelector('h3').textContent='物件变化 · '+count+' 件'
       }
     }
     if(!r.changes.length)$('q-items').textContent='本次没有达到记录阈值的变化。'
   }
 }
 function exit(){
   clear();waiting=0;showing=false
   quake.restore();syncScreens();document.body.classList.remove('tremor','aftermath')
   hud.hidden=true;hud.replaceChildren();api.studio.shadow()
 }
 function tick(dt){
   if(!showing||quake.result)return
   if(waiting>0){
     waiting=Math.max(0,waiting-dt)
     if(!waiting)start()
   }else quake.tick(dt)
   if(!showing)return
   if(quake.result)return report()
   status()
   if(!reduced&&quake.shake>0){
     // 视角与同一组三轴地面加速度同步，限制视觉幅度，关闭镜头不改变物理。
     const v=quake.motion,gain=.003/Math.max(1,v.length()/8)
     api.camera.position.addScaledVector(v,-gain)
     api.camera.rotateZ(v.x*gain*.7)
     api.camera.rotateX(-v.z*gain*.4)
   }
 }
 return {show,exit,tick,quake,prefs,get active(){return showing},get touring(){return showing&&!!quake.result}}
}

export {setupDrill}
