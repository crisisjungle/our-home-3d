import {cityLink} from './europe/link.js'
import seaCover from './skylands/sea.webp'
import cliffsCover from './skylands/cliffs.webp'
import {isSkyland,skylands,skyNames} from './skylands/scene.js'
import {createOutside} from './outside.js'
import {$,dialog,close,toast} from './ui.js'
import town from './town.json'
import {centroid,orient,streetData} from './street-data.mjs'
import {base as fjordBase,skies,loadIcelandTextures,prepareIceland} from './iceland/scene.js'
import {stages} from './iceland/falls.js'
import {changeFlow} from './iceland/footing.js'
import fjordMap from './iceland/map.json'
import {parkingSurvey} from './iceland/parking-data.js'
import cover from './iceland/cover.webp'
import dusk from './iceland/cover-dusk.webp'
import day from './iceland/cover-day.webp'
import autumn from './iceland/cover-autumn.webp'
import harvest from './iceland/cover-harvest.webp'
import summer from './iceland/cover-summer.webp'
import spring from './iceland/cover-spring.webp'

const icelandSkies=[cover,dusk,day,autumn,harvest,summer,spring]

const worlds={...skylands,iceland:['冰岛 · 教会山','Kirkjufell  /  极光、溪瀑与峡湾'],real:['实景街区','成都 · 太古里'],city:['晴日河城','桥梁与车流'],coast:['灯塔海岸','暖沙与海风'],alpine:['雪峰湖畔','松林与雪山']}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function panorama(id){
 if(isSkyland(id))return `<div class="sky-cover ${id}" style="background-image:url(${id==='sea'?seaCover:cliffsCover})" role="img" aria-label="${worlds[id][0]}"></div>`
 if(id==='iceland')return `<img src="${cover}" alt="教会山与极光的游戏实景" class="iceland-cover">`
 const coast=id==='coast',snow=id==='alpine',real=id==='real'
 const sky=coast?'#ffce97':snow?'#a8cbe0':real?'#98c6bd':'#97cde4',water=coast?'#539eab':'#608f99'
 const shapes=snow?`<path fill="#718a9e" d="M0 72L50 24 81 54 123 9 161 48 193 20 250 61V98H0Z"/>
 <path fill="#f9fdff" d="M26 47L50 24 73 46 48 38 44 48 40 40ZM87 47L123 9 153 40 133 33 123 44 119 29 110 38 107 32ZM175 38L193 20 228 45 196 34 192 44 185 33Z"/>`:
 coast?`<path fill="#ecb678" d="M0 75L76 56 120 65 180 52 250 42V95H0Z"/>
 <path fill="#fff9dc" d="M180 27H192L198 81H175Z"/><path fill="#bc5842" d="M174 27L186 18 198 27ZM179 37H193L194 46H178ZM177 56H195L196 65H176Z"/><path fill="#25434c" d="M181 28H191V35H181Z"/>`:
 Array.from({length:real?16:12},(_,i)=>{
 const w=real?16:22,x=i*w,y=20+(i*53%47),h=80-y
 return `<rect x="${x}" y="${y}" width="${w-2}" height="${h}" fill="${['#477984','#eae0bf','#acbeb4','#65968f'][i%4]}"/><path d="M${x+3} ${y+4}v${Math.max(0,h-8)}" stroke="#ffedc7" stroke-width="${w-9}" stroke-dasharray="2 4"/>`
 }).join('')
 return `<svg viewBox="0 0 250 105" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
 <rect width="250" height="105" fill="${sky}"/><circle cx="${real?155:52}" cy="27" r="17" fill="#fff2c4"/>
 <path fill="#fff" opacity=".52" d="M62 27q5-8 14-5 12-19 23 0 11-1 16 5ZM158 15q4-6 11-4 6-11 16 0 9-2 12 4Z"/>
 ${shapes}<rect width="250" y="77" height="28" fill="${water}"/>
 <path fill="#ffffff80" d="M54 87h42l-5 1H53ZM134 97h62l-16 1h-46ZM88 82h38l-6 1H88Z"/>
 <path fill="#315d58" d="M0 73Q25 68 52 82L92 91 54 96 67 105H0ZM250 62L210 70 181 76 156 83 202 89 250 94Z"/>
 ${snow?Array.from({length:10},(_,i)=>`<path fill="#274e46" d="M${i*6-5} 90l6 -${15+i*17%30} 6 ${15+i*17%30}Z"/>`).join(''):''}
 ${id==='city'?'<path fill="none" stroke="#e9cd92" stroke-width="4" d="M0 82H250M42 88Q135 70 230 86"/>':''}
 </svg>`
}
function createAtlas({api,viewWindow,flight}){
 const local=api.local?JSON.parse($('localView').textContent):null
 const outside=createOutside(api)
 const storageKey=local?'home.private.scenery.v2':'home.scenery.v2'
 const preset=local?.data||town
 let id='real',data=preset,origin=[0,0],modified=false,name=local?.name||'成都 · 太古里'
 const settings={floor:local?.floor||7,bearing:local?.bearing??0,site:local?.site||0}
 if(api.local)try{
   const v=JSON.parse(localStorage.getItem(storageKey))
   if(v&&Number.isInteger(v.floor)&&v.floor>=1&&v.floor<=120&&v.bearing>=0&&v.bearing<=359){
     settings.floor=v.floor;settings.bearing=+v.bearing
     if(preset.buildings.some(b=>b.id===v.site))settings.site=v.site
   }
 }catch{}
 const position=()=>data.buildings.find(b=>b.id===settings.site)
 const config=()=>({base:Math.max(1,(settings.floor-1)*3),bearing:settings.bearing,origin})
 function areaLabel(area,site,block){
   if(block!==preset||!local||site===local.site)return area
   const tag=local.labels?.[site]
   return tag?area.split('·')[0].trim()+' · '+tag+' 栋':(site?'自选楼栋':'街区中心')
 }
 const label=()=>id==='real'?areaLabel(name,settings.site,data):worlds[id][0]
 let visit=0
 function apply(next,textures,prepared){
   visit++
   id=next
   const b=position()
   origin=b?centroid(b):[0,0]
   const region=id==='real'?orient(data,config()):id==='iceland'?{textures,prepared}:{base:18}
   outside.setScene(id,region)
   document.body.classList.toggle('iceland',id==='iceland')
   $('mapCredit').hidden=id!=='real'&&id!=='iceland'
   if(id!=='iceland'){
     document.body.classList.remove('scenic')
     $('hide-hud')?.setAttribute('aria-pressed',false)
   }
   refreshSky()
   if(!modified&&api.local)try{localStorage.setItem(storageKey,JSON.stringify(settings))}catch{}
 }
 apply(id)
 async function visitIceland(button,progress){
   if(id==='iceland'){choose(id);return true}
   const token=++visit
   const active=()=>visit===token&&(!button||(button.isConnected&&$('modal').open))
   const label=button?.querySelector('small')||button
   const caption=label?.textContent
   if(button){
     button.disabled=true
     button.setAttribute('aria-busy','true')
     label.textContent=label===button?'准备中…':'正在准备教会山与峡湾…'
   }
   try{
     // Give the selected card a paint before preparing the terrain on the main thread.
     if(button){
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
       if(!active())return false
     }
     const textures=await loadIcelandTextures()
     // Ignore a late result if the sheet has been closed or replaced.
     if(!active()){
       for(const item of Object.values(textures))item.value.dispose()
       return false
     }
     const prepared=await prepareIceland(textures,api.studio,phase=>{
       if(!active())return false
       if(phase&&label&&label.textContent!==phase)label.textContent=phase
       if(phase)progress?.(phase)
       return true
     })
     if(!prepared)return false
     if(!active()){prepared.dispose();return false}
     choose('iceland','balcony',textures,prepared)
     return true
   }catch(err){
     if(!button)throw err
     toast('冰岛景物暂时无法打开，请重新加载本地网页')
     return false
   }finally{
     if(button){button.disabled=false;button.removeAttribute('aria-busy');label.textContent=caption}
   }
 }
 function choose(next,side,textures,prepared){
   const changed=id!==next
   if(changed)apply(next,textures,prepared)
   close()
   if(flight.active){
     if(changed){
       flight.x=flight.z=flight.yaw=flight.speed=flight.v=0
       flight.alt=id==='iceland'?4:isSkyland(id)?0:clamp(flight.alt,22,96)
       if(!flight.external)viewWindow('balcony')
     }
   }else viewWindow(side||(['real','iceland'].includes(next)||isSkyland(next)?'balcony':'bay'))
   toast(label()+(id==='real'?` · 阳台 ${settings.bearing}°`:''))
 }
 function refreshSky(){
   if(id!=='iceland'&&!isSkyland(id))return
   const sky=outside.landscape.sky
   if(id==='iceland'){
     const level=outside.landscape.falls.stage
     for(const button of document.querySelectorAll('[data-flow]'))button.setAttribute('aria-pressed',+button.dataset.flow===level)
     for(const label of document.querySelectorAll('[data-flow-name]'))label.textContent=stages[level]
     for(const image of document.querySelectorAll('.iceland-cover')){
       image.src=icelandSkies[sky]
       image.alt='教会山 · '+skies[sky]+'（游戏实景）'
     }
   }
   for(const button of document.querySelectorAll('[data-sky]'))button.setAttribute('aria-pressed',+button.dataset.sky===sky)
   for(const button of document.querySelectorAll('[data-sky-name]'))button.textContent=(isSkyland(id)?skyNames:skies)[sky]
 }
 function setSky(index,instant=false){
   if(id!=='iceland'&&!isSkyland(id))return
   outside.landscape.setSky(index??(outside.landscape.sky+1)%(isSkyland(id)?skyNames:skies).length,instant)
   refreshSky()
 }
 function setFlow(level){
   if(id!=='iceland')return
   const land=outside.landscape,stage=level??(land.falls.stage+1)%stages.length
   if(!changeFlow(land,stage,flight.hike)){
     toast('水会漫过脚下，先走到高一点的岸上再换水量')
   }
   refreshSky()
 }
 const credit=`<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 贡献者 · ODbL</a>`
 function open(){
   const info=(local&&!modified?'本机私享 · ':'')+'楼高与立面含估算，校园内部、交通与远景为模拟'
   const s=dialog('窗外世界',`<div class="atlas">
    <div class="at-row"><a href="${api.studio.code.enabled?'?code=1':''}#ocean" target="_blank" rel="noopener" class="soft">遨游深海 · 潜水小屋 ↗</a>${cityLink(false,flight.cockpit)}</div>
    <div class="world-cards">${Object.keys(worlds).map(k=>`<button data-view="${k}" aria-pressed="${k===id}">${panorama(k)}<strong>${worlds[k][0]}</strong><small>${k==='real'?'街区数据':worlds[k][1]}</small></button>`).join('')}</div>
    <div class="inset"><strong id="at-name"></strong><p id="at-info"></p>
    ${id==='iceland'||isSkyland(id)?`<div class="segment">${(isSkyland(id)?skyNames:skies).map((sky,i)=>`<button data-sky="${i}">${sky}</button>`).join('')}</div>`:''}</div>
    ${flight.active?'':`<div class="at-row"><button class="soft" id="at-balcony">到阳台看</button><button class="soft" id="at-bay">到客厅飘窗</button>${id==='iceland'?'<button class="soft" id="at-lamp">灯下看山</button>':''}</div>`}
    <div class="at-row"><button class="soft" id="at-tune">校准楼栋与朝向</button><button class="main" id="at-fly">${flight.active?'继续旅行':'驾驶飞屋'}</button></div>
    ${id==='real'?`<p>${info}。${credit}${data===town?' · <a id="at-data" download="town.json">下载街区数据</a>':''}</p>`:''}
    ${id==='iceland'?`<details><summary>实景来源与署名</summary>
    <p>地形采用 <a href="https://www.pgc.umn.edu/data/arcticdem/" target="_blank" rel="noreferrer">PGC ArcticDEM</a>、冰岛自然科学研究所 ÍslandsDEM 和 <a href="https://doi.org/10.7910/DVN/C98DVS" target="_blank" rel="noreferrer">ArcticDEM 多期条带</a>。地表含修改的 Copernicus Sentinel 数据（2018–2026 年）。</p>
    <p>峡湾小镇西岸参照<a href="https://geo.alta.is/grundarfjordur/vefsja/" target="_blank" rel="noreferrer">市政航片、等高线和建筑档案</a>、Kjarrval 拍摄的 <a href="https://kartaview.org/details/2855622/139/track-info" target="_blank" rel="noreferrer">住宅街</a>与<a href="https://kartaview.org/details/2855610/479/track-info" target="_blank" rel="noreferrer">公路街景</a>（KartaView，<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）。街景摄于 2019 年，航片为 2025 年，门窗、院落与车辆为估计。道路和墙面使用 Poly Haven 通用材质（CC0）。</p>
    <p>山体纹理取自 Joe deSousa / Mustang Joe 的实景相片（CC0）、<a href="https://commons.wikimedia.org/wiki/File:Kirkjufell_-_35315960722.jpg" target="_blank" rel="noreferrer">salomon10 的西坡</a>、Sergei Gussev 的<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19390338584).jpg" target="_blank" rel="noreferrer">东南坡一</a>和<a href="https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg" target="_blank" rel="noreferrer">东南坡二</a>（后两位作品均为 <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>），经重投影、融合与调色。</p>
    <p>南坡航拍由 Caio Cezar 摄于冰岛（<a href="https://www.pexels.com/zh-cn/video/4k-34476925/" target="_blank" rel="noreferrer">近景</a>、<a href="https://www.pexels.com/video/34476928/" target="_blank" rel="noreferrer">横移</a>），用来恢复相机位置、地形和局部明暗，另据两段航拍估算秋季低云的浓淡与移动。部分天空与木、石、草材质来自 Poly Haven（CC0）。瀑布水流、房屋细部和极光为模拟。</p>
    <p>地形和正射图采用冰岛自然科学研究所 <a href="https://www.natt.is/en/resources/open-data/aerial-photos" target="_blank" rel="noreferrer">1957、1959、1975、1978、1983、1991、1993 年航测资料</a>和<a href="https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng" target="_blank" rel="noreferrer">2021 年 8 月 17 日瀑布正射图</a>，经重投影、立体匹配和地形修正。<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>。</p>
    <p>Mýrarhyrna 山体另采用 Sergei Gussev 的<a href="https://commons.wikimedia.org/wiki/File:Iceland_(20013053155).jpg" target="_blank" rel="noreferrer">西岸一</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19390495854).jpg" target="_blank" rel="noreferrer">西岸二</a>，<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>。图片经裁切、配准和调色。</p>
    <p>上潭南岸采用 <a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss,_Iceland,_20230505_1402_5192.jpg" target="_blank" rel="noreferrer">Jakub Hałun</a>、<a href="https://commons.wikimedia.org/wiki/File:Sn%C3%A6fellsnes_2025_02.jpg" target="_blank" rel="noreferrer">Manuelarosi</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）、<a href="https://commons.wikimedia.org/wiki/File:Views_like_this_(Unsplash).jpg" target="_blank" rel="noreferrer">Koushik C</a> 和 Joe deSousa 的<a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(29432886018).jpg" target="_blank" rel="noreferrer">两级全景</a>与<a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(28352251847).jpg" target="_blank" rel="noreferrer">逆流视角</a>（<a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0</a>）。北岸几何另用 <a href="https://commons.wikimedia.org/wiki/File:Grundarfj%C3%B6r%C3%B0ur_waterfall,_Iceland.jpg" target="_blank" rel="noreferrer">Lee Vilenski</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>），北岸岩石颜色来自 <a href="https://commons.wikimedia.org/wiki/File:Kirkjufell_(55443825831).jpg" target="_blank" rel="noreferrer">Thomas Heins</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>）与 <a href="https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(45524177525).jpg" target="_blank" rel="noreferrer">Joe deSousa</a>（<a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0</a>）。</p>
    <p>桥下分水岩用 <a href="https://commons.wikimedia.org/wiki/File:The_one_and_only_Kirkjufellfoss_(Unsplash).jpg" target="_blank" rel="noreferrer">Jeremy Bishop</a>（<a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0</a>）、Koushik C、Joe deSousa 的两张瀑布照片和 <a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_from_Below.jpg" target="_blank" rel="noreferrer">Eric Kilby</a>（<a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>）重建表面、颜色与高斯。南侧苔墙用 Lee Vilenski、Thomas Heins、Eric Kilby 的三张照片测形和取色，Jeremy Bishop、Manuelarosi 补充外缘。两处岩壁共用一张纹理。</p>
    <p>下瀑采用 Joe deSousa 的两张瀑布照片、Eric Kilby、<a href="https://commons.wikimedia.org/wiki/File:Waterfalls_in_Kirkjufell_(Unsplash).jpg" target="_blank" rel="noreferrer">Nicholas Kampouris</a>（<a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0</a>）、<a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss1.jpg" target="_blank" rel="noreferrer">Thomas Heins</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>）及 <a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss.jpg" target="_blank" rel="noreferrer">Waitblock</a>（作者已移除背景人物，<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）。<a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_2025.jpg" target="_blank" rel="noreferrer">Simon Strehl</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>）供步道校位、岩壁测量和复核。</p>
    <p>镇西短堤、东坡、砾滩与云层另用 Sergei Gussev 的海湾组图（<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>）。短堤用 <a href="https://commons.wikimedia.org/wiki/File:Iceland_(19826263149).jpg" target="_blank" rel="noreferrer">166</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19824950260).jpg" target="_blank" rel="noreferrer">167</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19390338584).jpg" target="_blank" rel="noreferrer">168</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19824985770).jpg" target="_blank" rel="noreferrer">169</a> 号，沿岸测形和云层参考 <a href="https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg" target="_blank" rel="noreferrer">170</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(20005250002).jpg" target="_blank" rel="noreferrer">171</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19825057230).jpg" target="_blank" rel="noreferrer">172</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(20013053155).jpg" target="_blank" rel="noreferrer">173</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19392113113).jpg" target="_blank" rel="noreferrer">174</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19390495854).jpg" target="_blank" rel="noreferrer">175</a> 号，<a href="https://commons.wikimedia.org/wiki/File:Iceland_(20013088635).jpg" target="_blank" rel="noreferrer">176</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(45876991612).jpg" target="_blank" rel="noreferrer">177</a>、<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19986871296).jpg" target="_blank" rel="noreferrer">178</a> 号用于核对。照片经配准、三角测量、局部反差提取或云缘拟合。</p>
    <p>山脚草坡与晴昼光照参考 <a href="https://commons.wikimedia.org/wiki/File:Monte_Kirkjufell_(Luglio_2024).jpg" target="_blank" rel="noreferrer">Paolova97</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）。机位与低云另参照 <a href="https://commons.wikimedia.org/wiki/File:Kirkjufell_6-2023.jpg" target="_blank" rel="noreferrer">Eric Kilby</a>（<a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>）和 <a href="https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(29324423858).jpg" target="_blank" rel="noreferrer">Joe deSousa</a>（CC0）。上潭岩棚的微小起伏取自 Rob Tuytel 的 <a href="https://polyhaven.com/a/mossy_rock" target="_blank" rel="noreferrer">Mossy Rock</a>（Poly Haven，CC0）。</p>
    <p>山脚步道采用 1978、1983、1993 年航片和 Caio Cezar 的航拍。旧告示牌的外观参照 <a href="https://www.nature-classic.at/tourenbuch/archiv-bergsteigen/1432-kirkjufell-snaefellsnes-island.html" target="_blank" rel="noreferrer">Ulli 与 Erich Haderer 的 Nature Classic</a> 和<a href="https://www.grundarfjordur.is/is/frettir-og-tilkynningar/kirkjufell-yfirlysing-landeigenda" target="_blank" rel="noreferrer">市政历史公告</a>，游戏内重新绘制。公路桥尺寸参考 <a href="https://www.vegagerdin.is/media/2023/06/bruaskra_a_-tjodvegum.pdf#page=19" target="_blank" rel="noreferrer">Vegagerðin 桥梁名录</a>。</p>
    <p>下潭前滩的尖石由 Waitblock、Simon Strehl、Joe deSousa 和 <a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss,_Iceland,_20230505_1405_5205.jpg" target="_blank" rel="noreferrer">Jakub Hałun 的第二张照片</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）共同测形。东面明暗只取自 Joe deSousa 的原图。</p>
    <p>西侧山口积雪参考 <a href="https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_26WPT_20180620_0_L2A" target="_blank" rel="noreferrer">2018 年 6 月</a> 和 <a href="https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_26WPT_20260613_0_L2A" target="_blank" rel="noreferrer">2026 年 6 月</a> 的 Sentinel-2 数据，结合 Sergei Gussev 的 173、174 号照片拟合雪沟与公路。Fellsendi 农舍的外观参考 174 号照片。</p>
    <p>东南岸采用八期 ArcticDEM 与冰岛自然科学研究所 1991 年的 <a href="https://www.natt.is/en/resources/open-data/aerial-photos" target="_blank" rel="noreferrer">7654、7655 号航片</a>（CC BY 4.0），结合 2023 年 7、8 月 Sentinel-2 影像和 <a href="https://www.openstreetmap.org/way/174192948" target="_blank" rel="noreferrer">OSM 步道</a> 估算砂砾和草坎的位置。浪沫与单颗石头为模拟。</p>
    <p>东南岸的 <a href="https://www.openstreetmap.org/way/792217631" target="_blank" rel="noreferrer">Kirkjufell 农舍</a>沿用 OSM 轮廓，结合 Sergei Gussev 的 168、170、172、178 号照片（CC BY 2.0）与市政 0806 号航拍估计屋脊高度。外观另参考 Joe deSousa 的 <a href="https://commons.wikimedia.org/wiki/File:Grundarfj%C3%B6r%C3%B0ur,_Iceland_(42541650734).jpg" target="_blank" rel="noreferrer">隔湾实拍</a>（CC0）。门板、锈迹和基脚为估计。</p>
    <p>西北海岸的草甸采用冰岛自然科学研究所 1991 年正射影像、八期 ArcticDEM 高程差和四期 Sentinel-2 植被观测，其中包括 <a href="https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_26WPT_20260908_0_L2A" target="_blank" rel="noreferrer">2026 年 9 月影像</a>。Contains modified Copernicus Sentinel data 2023, 2026. 九处建筑沿用 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> 轮廓，参考 Caio Cezar、Emily Bei Cheng、Jozef Vacval 和 Joe deSousa 的实景。屋顶高度和门窗为推算。</p>
    <p>下瀑南岸用 Joe deSousa 的两幅照片和 Simon Strehl 的 2025 年实拍测量草檐、融合岩色和拟合局部三维高斯。Thomas Heins 的照片参与测形，<a href="https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss,_Iceland,_20230505_1405_5205.jpg" target="_blank" rel="noreferrer">Jakub Hałun 的丰水照片</a>用于这一段的对照。两道跌水旁的草丘也参考了 <a href="https://commons.wikimedia.org/wiki/File:Waterfalls_in_Kirkjufell_(Unsplash).jpg" target="_blank" rel="noreferrer">Nicholas Kampouris 的雾天照片</a>。台阶和绳线位置取自 2021 年无人机正射图，另核对 OpenStreetMap 的<a href="https://www.openstreetmap.org/way/496973188" target="_blank" rel="noreferrer">上段步道</a>、<a href="https://www.openstreetmap.org/way/1281226697" target="_blank" rel="noreferrer">九级阶梯</a>和<a href="https://www.openstreetmap.org/way/1281226696" target="_blank" rel="noreferrer">下段砾石路</a>。阶高与背面轮廓为估算。</p>
    <p>海峡远岸采用 <a href="https://gatt.natt.is/geonetwork/srv/api/records/e6712430-a63c-4ae5-9158-c89d16da6361?language=eng" target="_blank" rel="noreferrer">ÍslandsDEM</a> 的 50 米高程，东侧山脊采用 10 米高程。还用 Caio Cezar 的航拍估计东侧山脊受光、南坡岩层明暗和 Hálsaból 草沟位置。东坡的岩草分界结合 1959、1975、1991 年航片与 Joe deSousa、Sergei Gussev 的海湾实拍确定。</p>
    <p>西北岸的 <a href="https://www.openstreetmap.org/way/472800203" target="_blank" rel="noreferrer">Hóp 湖</a>依照 © OpenStreetMap 贡献者的轮廓、1975 年与 1991 年航片和地形资料估算水线。晴昼显示丰水时的弯道，取自 58 个拍摄日中至少三期支持的连通区域。水位沿用现有地形平台。Contains modified <a href="https://dataspace.copernicus.eu/terms-and-conditions" target="_blank" rel="noreferrer">Copernicus Sentinel data</a> 2018–2026.</p>
    <p>原图经裁切、配准、遮挡筛选、三角测量、调色融合或高斯拟合。遮挡与水下部分为估算。署名说明中的岩面、桥岸、贴图和高斯数据按 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> 提供。</p>
    <p>北脊小岩头的草地和裸岩分布参考了 Mustang Joe 的两张照片和 Sergei Gussev 的<a href="https://commons.wikimedia.org/wiki/File:Iceland_(19826263149).jpg" target="_blank" rel="noreferrer">海湾</a>与<a href="https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg" target="_blank" rel="noreferrer">东南侧</a>照片（<a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>），再与 1957、1959 和 1991 年的航片对照。</p>
    <p>山顶岩带、石块与路径参照 <a href="https://www.peakbagger.com/peak.aspx?pid=31029" target="_blank" rel="noreferrer">Emily Bei Cheng 的航拍</a>，登山口参照 <a href="https://www.exploringtherockies.com/2021/08/21/kirkjufell-trip-report-an-icelandic-adventure/" target="_blank" rel="noreferrer">David Yarian 的实拍</a>，仅提取地形与位置特征。平台、停车区和入口参照<a href="https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005" target="_blank" rel="noreferrer">市政航拍和 Landslag 图纸</a>。农舍另参照 <a href="https://www.halsabol.is/gallery.php" target="_blank" rel="noreferrer">Hálsaból 相册</a> 及 Caio Cezar 的<a href="https://www.pexels.com/video/dramatic-aerial-view-of-kirkjufell-mountain-34476920/" target="_blank" rel="noreferrer">入口航拍</a>。<a href="https://www.pexels.com/video/drone-footage-of-kirkjufell-mountain-in-iceland-34476924/" target="_blank" rel="noreferrer">山脊横移</a>用于补充配准。</p>
    <p>瀑布运动参考 Pexels 的 <a href="https://www.pexels.com/video/breathtaking-view-of-kirkjufell-mountain-32153148/" target="_blank" rel="noreferrer">Filippo V 上瀑近景</a>、<a href="https://www.pexels.com/video/waterfalls-falling-into-lake-13295821/" target="_blank" rel="noreferrer">Glenn Langhorst 下瀑实拍</a>和 <a href="https://www.pexels.com/video/mountain-and-waterfalls-5254508/" target="_blank" rel="noreferrer">Donal Ruane 全景</a>。<a href="https://www.pexels.com/license/" target="_blank" rel="noreferrer">Pexels License</a>。</p>
    <p>上瀑南槽还参照了 <a href="https://www.pexels.com/photo/view-of-the-mount-kirkjufell-and-kirkjufellsfoss-in-iceland-19531339/" target="_blank" rel="noreferrer">David Stanfield</a>、<a href="https://www.pexels.com/photo/kirkjufellsfoss-waterfall-with-kirkjufell-mountain-in-iceland-18529061/" target="_blank" rel="noreferrer">Gotta Be Worth It</a>、<a href="https://www.pexels.com/photo/kirkjufell-mountain-and-waterfall-in-iceland-36917525/" target="_blank" rel="noreferrer">Audrey Bory</a>、<a href="https://www.pexels.com/photo/kirkjufell-mountain-and-waterfall-at-sunset-31499025/" target="_blank" rel="noreferrer">Maksim Romashkin</a>、<a href="https://www.pexels.com/photo/majestic-kirkjufell-mountain-and-waterfall-scenery-36056479/" target="_blank" rel="noreferrer">Diego HG</a>、<a href="https://www.pexels.com/photo/breathtaking-kirkjufell-mountain-and-waterfalls-in-iceland-32757281/" target="_blank" rel="noreferrer">X1ntao ZHOU</a>、<a href="https://www.pexels.com/photo/majestic-kirkjufellsfoss-waterfall-in-iceland-35919334/" target="_blank" rel="noreferrer">Benjamin Alanis Ibarra</a>、<a href="https://www.pexels.com/photo/waterfalls-and-green-mountain-6186631/" target="_blank" rel="noreferrer">Koen Swiers</a> 的照片。苔藓微细起伏来自 <a href="https://ambientcg.com/view?id=Moss001" target="_blank" rel="noreferrer">ambientCG Moss 001</a>（CC0），形状与颜色依据现场影像估算。</p>
    <p>${credit} · <a id="at-data" download="kirkjufell.json">下载道路与房屋数据</a></p></details>`:''}
    </div>`)
   s.querySelector('[data-view=real] small').textContent=areaLabel(name,settings.site,data)
   if($('at-data'))$('at-data').href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(id==='iceland'?{...fjordMap,parking:parkingSurvey}:town))
   $('at-name').textContent=label()
   $('at-info').textContent=id==='real'?`${settings.floor} 层 · 地板约 ${config().base} 米 · 阳台 ${settings.bearing}° · ${data.buildings.length} 处楼廓，${data.roads.length} 段道路`:'风格化场景 · 风景切换保留室内布置'
   for(const b of s.querySelectorAll('[data-view]'))b.onclick=()=>b.dataset.view==='iceland'?visitIceland(b):choose(b.dataset.view)
   if(id==='iceland'){
     $('at-info').textContent='斯奈山半岛 · 峰顶 463 米。阳台朝向教会山，客厅飘窗望向西侧群山。'
     for(const button of s.querySelectorAll('[data-sky]'))button.onclick=()=>setSky(+button.dataset.sky)
     refreshSky()
   }
   if(isSkyland(id)){
     $('at-info').textContent=worlds[id][1]+'。加球升高，剪绳下降，双人可分工驾驶。'
     for(const button of s.querySelectorAll('[data-sky]'))button.onclick=()=>setSky(+button.dataset.sky)
     refreshSky()
   }
   if(!flight.active){
     $('at-balcony').onclick=()=>choose(id,'balcony')
     $('at-bay').onclick=()=>choose(id,'bay')
     if($('at-lamp'))$('at-lamp').onclick=()=>choose(id,'lamp')
   }
   $('at-tune').onclick=tune
   $('at-fly').onclick=()=>{close();if(!flight.active)$('voyage').click()}
 }
 function tune(){
   let block=data,site=settings.site,custom=modified,area=name
   dialog('实景校准',`<div class="atlas">
    <span class="fine" id="at-label"></span>
    <canvas class="at-map" id="at-map" width="960" height="428" aria-label="楼栋轮廓，点击切换所在楼栋"></canvas>
    <p>上北下南，点楼栋切换落点。扇形表示阳台方向。楼高按层数或用途估算，模拟车流与真实路况无关。</p>
    <div class="at-row"><label>所在楼层<input type="number" id="at-floor" min="1" max="120" value="${settings.floor}"></label><label>阳台朝向 · 正北为 0°<input type="number" id="at-heading" min="0" max="359" value="${settings.bearing}"></label></div>
    <details><summary>更换街区 · 坐标查询或离线导入</summary>
    <p>输入 WGS84 纬度、经度。仅点击查询时将这两个数发送到 VK Maps 托管的 Overpass 服务（maps.vk.com）读取开放地图。建议只查公开地标，结果只在本次打开期间使用。</p>
    <div class="at-row"><label>纬度<input id="at-lat" min="-80" max="80" type="number" step="any" placeholder="30.6533"></label><label>经度<input id="at-lon" type="number" min="-180" max="180" step="any" placeholder="104.0831"></label></div>
    <div class="at-row"><button class="soft" id="at-query">查询附近 400 米</button><button class="soft" id="at-offline">导入地图文件</button></div>
    <input type="file" accept=".json,application/json" id="at-file" hidden>
    <p>也可填好地图中心经纬度，导入 OSM 原始 JSON 文件（含节点或几何，最多 12 MB）。文件只在本机读取。</p>
    <div class="at-row">${local?'<button class="soft" id="at-city">成都 · 太古里</button>':''}<button class="soft" id="at-preset">恢复内置街区</button></div>
    </details>
    <p id="at-status" role="status"></p>
    <div class="at-row"><button class="soft" id="at-back">返回</button><button class="main" id="at-apply">应用并查看</button></div></div>`)
   const canvas=$('at-map'),ctx=canvas.getContext('2d'),heading=$('at-heading'),floor=$('at-floor'),status=$('at-status')
   const scale=1.48
   let cx,cz
   function draw(){
     const b=block.buildings.find(o=>o.id===site)
     const [x,z]=b?centroid(b):[0,0]
     cx=480-x*scale;cz=214-z*scale
     const a=(+heading.value-90)*Math.PI/180
     $('at-label').textContent=areaLabel(area,site,block)+' · '+(b?'已选楼廓中心':'默认落点')+' · 阳台 '+heading.value+'°'
     ctx.resetTransform();ctx.clearRect(0,0,960,428);ctx.translate(cx,cz);ctx.scale(scale,scale)
     function path(points){
       ctx.beginPath()
       for(const p of points)ctx.lineTo(...p)
     }
     for(const p of block.water||[]){
       path(p);ctx.closePath();ctx.fillStyle='#a5d6df';ctx.fill()
     }
     for(const r of block.roads){
       path(r.points);ctx.strokeStyle='#faf9f2';ctx.lineWidth=Math.max(3,r.width);ctx.stroke()
     }
     for(const m of block.buildings){
       path(m.points);ctx.closePath();ctx.fillStyle=m===b?'#196459':'#97aea3';ctx.fill()
     }
     ctx.beginPath();ctx.moveTo(x,z);ctx.arc(x,z,139/scale,a-.57,a+.57);ctx.closePath();ctx.fillStyle='#f5a83785';ctx.fill()
     ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+Math.cos(a)*144/scale,z+Math.sin(a)*144/scale);ctx.strokeStyle='#ab5f00';ctx.lineWidth=4/scale;ctx.stroke()
     ctx.beginPath();ctx.arc(x,z,10/scale,0,2*Math.PI);ctx.fillStyle='#eea23d';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()
     ctx.resetTransform();ctx.fillStyle='#153a33';ctx.font='bold 28px sans-serif';ctx.fillText('↑ 北',20,42)
     if(block===preset&&local?.labels){
       ctx.textAlign='center'
       for(const m of block.buildings){
         const tag=local.labels[m.id]
         if(!tag)continue
         const [a,b]=centroid(m)
         const px=cx+a*scale,py=cz+b*scale
         ctx.font='bold 24px sans-serif';ctx.lineWidth=6;ctx.strokeStyle='#faf9f2';ctx.fillStyle='#1a4b3f'
         ctx.strokeText(tag,px,py+6);ctx.fillText(tag,px,py+6)
       }
       for(const mark of local.landmarks||[]){
         ctx.save();ctx.translate(cx+mark.x*scale,cz+mark.z*scale);ctx.rotate(mark.angle||0)
         ctx.font='bold 20px sans-serif';ctx.lineWidth=5;ctx.strokeStyle='#faf9f2';ctx.fillStyle='#3e5e5e'
         ctx.strokeText(mark.text,0,6);ctx.fillText(mark.text,0,6);ctx.restore()
       }
       ctx.textAlign='left'
     }
   }
   heading.oninput=draw
   canvas.onclick=e=>{
     const r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*960-cx)/scale,z=((e.clientY-r.top)/r.height*428-cz)/scale
     let best=Infinity
     for(const m of block.buildings){const [a,b]=centroid(m),d=Math.hypot(x-a,z-b);if(d<best){best=d;site=m.id}}
     if(best>45)site=0
     draw()
   }
   draw()
   let loading
   const cancel=()=>loading?.abort()
   const coords=()=>{
     const lat=$('at-lat').valueAsNumber,lon=$('at-lon').valueAsNumber
     if(!Number.isFinite(lat+lon)||Math.abs(lat)>80||Math.abs(lon)>180){status.textContent='请填写有效的 WGS84 经纬度。';return}
     return [lat,lon]
   }
   const stage=(d,title)=>{
     if(!d.buildings.length){status.textContent='此处没有可用楼廓，已保留当前街区。';return}
     block=d;site=0;custom=true;area=title;draw()
     status.textContent='已找到 '+block.buildings.length+' 处建筑轮廓，点击应用。'
   }
   if(local)$('at-city').onclick=()=>{cancel();stage(town,'成都 · 太古里')}
   $('at-offline').onclick=()=>{if(coords())$('at-file').click()}
   $('at-file').onchange=async e=>{
     const file=e.target.files[0],center=coords()
     e.target.value=''
     if(!file||!center)return
     cancel()
     if(file.size>12*1024**2){status.textContent='地图文件过大，请选取较小的街区。';return}
     const ctl=loading=new AbortController()
     try{
       const raw=JSON.parse(await file.text())
       if(!ctl.signal.aborted)stage(streetData(raw,...center),'离线街区')
     }catch{status.textContent='无法读取，请检查 OSM JSON 文件和中心坐标。'}
   }
   $('modal').addEventListener('close',cancel,{once:true})
   $('at-back').onclick=()=>{cancel();open()}
   $('at-preset').onclick=()=>{
     cancel();block=preset;custom=false;site=local?.site||0;area=local?.name||'成都 · 太古里'
     heading.value=local?.bearing??0;floor.value=local?.floor||7;status.textContent='已选内置街区。';draw()
   }
   $('at-query').onclick=async e=>{
     const button=e.currentTarget
     const center=coords()
     if(!center)return
     const [lat,lon]=center
     cancel()
     const ctl=loading=new AbortController()
     const timeout=setTimeout(()=>ctl.abort('timeout'),29000)
     button.disabled=true;status.textContent='正在查询公开建筑与道路…'
     try{
       const near='(around:400,'+lat+','+lon+')'
       const query='[out:json][timeout:16];(way["building"]'+near+';way["highway"]'+near+';way["natural"="water"]'+near+';);out geom;'
       const r=await fetch('https://maps.vk.com/osm/tools/overpass/api/interpreter?data='+encodeURIComponent(query),{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer'})
       if(!r.ok)throw Error()
       const d=streetData(await r.json(),lat,lon)
       if(ctl.signal.aborted)return
       stage(d,'自选街区')
     }catch{if(!ctl.signal.aborted||ctl.signal.reason==='timeout')status.textContent='公共地图服务未响应，已保留原街区。可稍后重试。'}
     finally{clearTimeout(timeout);button.disabled=false}
   }
   $('at-apply').onclick=()=>{
     if(!floor.value||!floor.checkValidity()||!heading.value||!heading.checkValidity()){status.textContent='请填写楼层 1 至 120 和方向 0 至 359 的整数。';return}
     cancel();data=block;modified=custom;name=area
     Object.assign(settings,{floor:clamp(+floor.value,1,120),bearing:+heading.value,site})
     apply('real');choose('real')
   }
 }
 return {open,apply,choose,visitIceland,setSky,setFlow,refreshSky,tune,settings,outside,label,get id(){return id},get base(){return isSkyland(id)?0:id==='iceland'?fjordBase:id==='real'?config().base:18},get bearing(){return id==='real'?settings.bearing:0}}
}

export {createAtlas,panorama}
