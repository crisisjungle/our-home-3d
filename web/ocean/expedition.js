import * as T from 'three'
import {stations,zones} from './chart.js'
import {deck} from './deck.js'
import {oceanWorld,landingWorld} from './pelagic.js'
import {avatars,portraits,forms as identities} from './bodies.js'
import {undercurrent} from './stream.js'
import {airAbove} from './airstream.js'
import {whaleWatch} from './watch-whale.js'
import {nearest,zoneIndex,moorings,landform,transect} from './shelf.js'
import {depthLabel,distance,sonar} from './profile.js'
import {instruments} from './pilot.js'
import {photograph} from '../snapshot.js'
import {saloon} from './saloon.js'
import {soundscape} from './sound.js'
import {showFootage} from './footage.js'
import {posePairs,stamp,subjectFor,spawnFilm} from './cues.js'
import {bindHelm} from './helm.js'
import {fromFlight,signalFlight,flightKeys,receiveFlight} from './boarding.js'
import {passage} from './passage.js'
import {standalone} from '../code-world/standalone.js'
import {crossingAt} from './pass-view.js'

const {clamp}=T.MathUtils
const number=n=>n.toLocaleString('en-US')
const seats=['窗前','客厅','第一视角','跟随']
const beams=['关灯','广角','聚光']

export function leaveSea(route){
  if(fromFlight){signalFlight('surface');return}
  const url=new URL(location.href)
  for(const arg of ['route','station','focus','video','cue','seat','body'])url.searchParams.delete(arg)
  if(route)url.searchParams.set('route',route)
  url.hash=route?'ocean':''
  // Hash-only navigation doesn't boot the apartment.
  if(url.search===location.search){location.hash=url.hash;location.reload()}
  else location.replace(url)
}
export async function expedition(){
  const ui=deck(),{$,all,glyph,press,toast,band,touch}=ui
  const main=$('main'),glass=$('#glass'),canvas=$('#world')
  const fail=e=>{
    signalFlight('failed')
    $('#loading').hidden=false
    $('#loading').textContent='潜航中断。'+e.message
    console.error(e)
  }
  try{
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.008,154)
    const ink=standalone(renderer,camera,()=>hasModal()||docked)
    const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
    const landing=fromFlight&&!reduce
    let avatar
    const world=landing?await landingWorld(scene,water=>{
      // Compile the water, sky and hull while the reef is being grown.
      avatar=avatars(scene,water,true)
      renderer.compile(scene,camera)
    }):oceanWorld(scene)
    const sea=world.water
    avatar??=avatars(scene,sea,fromFlight)
    const pilot=instruments(camera,world,avatar,reduce),audio=soundscape(false)
    world.surface.onContact=audio.impact
    const glide=passage(pilot,world),wake=undercurrent(scene,pilot,avatar,reduce)
    const air=airAbove(scene,pilot,avatar),whales=whaleWatch(world,pilot,reduce,scene)
    const chart=sonar(ui,pilot,glide,order,plot,landmark)
    const options={bright:true,light:1,assist:false}
    const filmPanel=$('#compare'),diary=$('#diary'),atlas=$('#atlas'),settings=$('#settings')
    const replay=$('#replay'),scrub=$('#scrub'),timecode=$('#timecode'),loop=$('#loop')
    const seen=new Set(),channelPoint=new T.Vector3()
    // The first view only draws the coast. Submit hidden schools and deep
    // animals to the shader compiler one group per frame during launch.
    // Keep the actual sea lights and fog, without drawing or moving a group.
    const pending=scene.children.filter(child=>child.isGroup)
    if(fromFlight){
      $('#classic').hidden=true
      for(const id of ['#home']){
        glyph(id,null,'回飞屋')
        $(id).title='返回水面上的飞屋'
        $(id).setAttribute('aria-label',$(id).title)
      }
    }
    const params=new URLSearchParams(location.search)
    const start=Number(params.get('station'))
    const qa=location.hash==='#ocean-qa'
    let patch,leg,room,clip=null,autopilot=false,quiet=false,sound=false,freeze=false
    let mode='sea',seat=3,rate=1,time=0,elapsed=0,survey=0,scenic=false
    let last=performance.now(),jump=true,singleStep=false,aspect=1,raf
    let viewport='',pinTimer=0,roomFailed=false,spawning=false,illustrated=false
    let docked=fromFlight
    let near,reference=false,touringIndex=0,tourStep=1,arriveAction=null,courseLabel=''
    let rememberedSeat=3,dirty=true,firstLaunch=true
    const tourStops=[...stations].sort((a,b)=>a.depth-b.depth)
    const forms=$('#forms')
    const hasModal=()=>!!$('dialog[open]')
    const studying=()=>!filmPanel.hidden
    const isSea=()=>mode==='sea'
    const film=()=>leg.films[+$('#films').value||0]
    const current=()=>patch?.targets[pilot.index]
    // Reset at entry. The browser may deliver a dialog's close event
    // after the player has already started swimming again.
    const dialog=d=>{helm.reset();d.showModal()}
    const closeMenus=()=>all('dialog[open]').forEach(el=>el.close())
    function resize(){
      const w=Math.max(1,glass.clientWidth),h=Math.max(1,glass.clientHeight)
      const key=[w,h,devicePixelRatio].join('-')
      if(key===viewport)return
      viewport=key;aspect=w/h
      const ratio=Math.min(devicePixelRatio,1.58,Math.sqrt(1760000/(w*h)))
      renderer.setPixelRatio(ratio)
      renderer.setSize(w,h,false)
    }
    function restoreLight(){
      sea.setTarget(null);$('#pin').hidden=true;jump=true
    }
    function pin(e){
      if(!isSea())return
      if(quiet){hide(false);return}
      const p=$('#pin'),r=canvas.getBoundingClientRect()
      const x=e.clientX-r.x,y=e.clientY-r.y
      if(!options.light)options.light=1
      const point=[2*x/r.width-1,1-2*y/r.height]
      sea.setTarget(pilot.aim(...point),glide.active?camera:null)
      p.hidden=true;void p.offsetWidth;p.hidden=false
      p.style.left=x+'px';p.style.top=y+'px'
      clearTimeout(pinTimer);pinTimer=setTimeout(()=>p.hidden=true,770)
      labels()
    }
    function hide(value){
      if(!isSea()||studying())return
      quiet=value;main.classList.toggle('quiet',value)
      if(value)toast('')
    }
    function motion(on){
      freeze=!on
      if(!on&&clip?.loop)setLoop(false)
      for(const k of ['#freeze','#pause']){
        glyph(k,on?'stop':'go',on?(k==='#pause'?'暂停':'定格'):'继续')
        press($(k),!on)
      }
    }
    function cruise(value){
      autopilot=value;survey=0
      press($('#go'),value)
      glyph('#go',value?'stop':'navigator')
      $('#go').title=value?'停止巡游 R':'自动巡游 R'
      $('#go').setAttribute('aria-label',$('#go').title)
      $('#tour').textContent=value?'停止巡游':'自动巡游'
    }
    function manual(){
      arriveAction=null
      if(autopilot)cruise(false)
      if(glide.active){glide.stop();labels()}
    }
    function swim(code){
      const lift=code==='Space'||code==='KeyC'||code==='KeyE'||code==='KeyQ'
      if(mode==='ship'&&lift)skip()
      if(!isSea())return
      if(lift||scenic){
        if(studying())closeFilm()
        if(current()){
          pilot.inspect(-1);scenic=false;spawning=false
          restoreLight();labels()
        }
      }
      manual()
      if(studying()||current())return
      reference=false
      if(freeze){motion(true);labels()}
    }
    const read=(sel,text)=>{
      const el=$(sel)
      if(el.textContent!==text)el.textContent=text
    }
    function bearing(){
      if(!near)return
      const order=glide.active,name=glide.mark?.leg.title||courseLabel
      const d=pilot.depth,zone=zoneIndex(d)
      const close=near.range<12
      const p=pilot.position
      const flight=!avatar.index&&p.y>.33
      read('#playerName',flight?'飞行小屋':avatar.form.name)
      read('#title',current()?.label||(p.y>0?flight?'海面上空':'海面':close?leg.title:landform(p.x,p.z)))
      $('#riseHint').classList.toggle('held',pilot.keys.has('Space')||pilot.keys.has('KeyE'))
      $('#sinkHint').classList.toggle('held',pilot.keys.has('KeyC')||pilot.keys.has('KeyQ'))
      const dots=all('#signals b')
      dots.forEach((b,i)=>b.classList.toggle('on',i<=zone))
      const goal=order?glide.goal:near.mark.point
      const metres=p.distanceTo(goal)
      const crossing=pilot.alongShelf||order&&glide.slow
      const band=crossing&&p.distanceToSquared(transect(d,channelPoint))<36**2&&crossingAt(d)
      read('#bearing',band&&!glide.paused?band[3]:order?(glide.paused?'悬停　':'')+name+'　余 '+distance(metres):
        p.y>0?(flight?(touch?'按住下箭头入海':'C 下降入海'):(touch?'海面　·　向下潜水':'海面　·　C 下潜')):current()?.label||(near.range<1.8?leg.subject:near.mark.leg.title+'　'+distance(near.range)))
      const safe=!isSea()||near.mark.leg.id===1&&near.range<6&&options.bright&&!current()&&!studying()&&!autopilot&&!order
      if($('#safe').hidden!==safe)$('#safe').hidden=safe
      const sign=order||d>8335
      read('#plunge span',order?'停航':sign?'上浮':'下潜')
      read('#pace',order?'模拟航速':avatar.index?'游速':'航速')
      read('#prompt',freeze?(touch?'已暂停　·　驾驶台内继续':'时间已暂停　·　P 继续'):autopilot&&!order?'自动巡游':'')
      $('#prompt').hidden=!freeze&&(order||!autopilot)
    }
    function labels(){
      const {light,bright,assist}=options
      press($('#lamp'),light);$('#lamp').dataset.power=String(light)
      $('#lamp').title='探照灯 · '+beams[light]+'　L'
      $('#lamp').setAttribute('aria-label',$('#lamp').title)
      glyph('#bright',null,assist?'已增强补光':bright?'明亮海域':'自然暗海')
      press($('#bright'),bright);press($('#sound'),sound)
      glyph('#sound',sound?'sound':'silent')
      $('#sound').title=sound?'关闭水声 M':'开启水声 M'
      $('#sound').setAttribute('aria-label',$('#sound').title)
      read('#comfort',bright?'已开启补光，深海里也能看清背景。点击亮度按钮可体验自然暗海。':touch?'暗海中主要靠探照灯照明。点右上灯光切换，点「回浅海」恢复明亮。':'暗海中主要靠探照灯照明。按 L 切换灯光，按 Esc 可迅速回到浅海。')
      read('#playerName',avatar.form.name)
      read('#ship',avatar.index?'环视自身':'看艇身')
      forms.querySelectorAll('[data-form]').forEach(b=>press(b,+b.dataset.form===avatar.index))
      read('#lensName',touch?'视角':seats[seat])
      $('#view').title=seats[seat]+(touch?'　点按切换视角':'　切换视角 F')
      $('#view').setAttribute('aria-label',$('#view').title)
      all('[data-seat]').forEach(b=>press(b,+b.dataset.seat===seat))
      all('[data-rate]').forEach(b=>press(b,Number(b.dataset.rate)===rate))
      main.classList.toggle('external',seat===3)
      main.classList.toggle('closeup',pilot.index>=0&&isSea()&&!scenic)
      main.classList.toggle('crossing',glide.active)
      $('#spawn').hidden=!isSea()||scenic||!current()?.spawn
      $('#spawn').textContent=spawning?'停止产卵':'演示产卵'
      press($('#spawn'),spawning)
      if(!leg)return
      read('#depthTrip',glide.active?'停止航行':pilot.depth>8335?'沿途上浮':'连续下潜')
      $('#plunge').title=glide.active?'停止航行 J':'连续潜航 J'
      const stopped=freeze||glide.paused
      glyph('#pause',stopped?'go':'stop',stopped?'继续':'暂停')
      press($('#pause'),stopped)
      glyph('#drift',glide.paused?'go':'stop',glide.paused?'继续':'悬停')
      $('#subject').value=String(pilot.index)
      read('#inspect span',current()?'返回':'近观')
      $('#inspect').setAttribute('aria-label',current()?'回到先前位置':'查看附近生物 I')
      bearing();dirty=true
    }

    function clearPose(){
      clip=null;replay.hidden=true
      if(!studying())return
      all('#cueList button').forEach(b=>press(b,false))
      $('#cueNote').textContent=posePairs(film().video).length?'选一个时间点，定格模型或循环看 5 秒动作。':''
    }
    // Re-render only the model. Dragging or replaying should never reload
    // the YouTube iframe or undo the angle chosen by the observer.
    function setLoop(active){
      clip.loop=active;press(loop,active)
      loop.textContent=active?'停止循环':'循环 5 秒'
    }
    function updateReplay(){
      const offset=time-clip.start
      // A full pass starting at 5.2 s can subtract back to 4.999999999 s.
      // Wrap on that frame too, before the coral seeds are sampled.
      if(clip.loop){
        const laps=Math.floor((offset+1e-8)/5)
        if(laps>0)time=clip.start+Math.max(0,offset-5*laps)
      }else if(offset>5.00001||offset<-.00001){clearPose();return}
      const frame=Math.round((time-clip.start)*30)
      if(frame===clip.frame)return
      clip.frame=frame
      scrub.value=String(frame)
      $('#prior').disabled=frame===0
      $('#advance').disabled=frame===150
      const text='模型 '+(clip.start+frame/30).toFixed(2)+' 秒'
      timecode.textContent=text
      scrub.setAttribute('aria-valuetext',text)
    }
    function seekModel(t){
      manual();motion(false);time=clip?clamp(t,clip.start,clip.start+5):Math.max(0,t)
      if(clip)updateReplay()
    }
    function focusOn(index,spawn=false,at=time){
      manual();scenic=false;pilot.inspect(index);restoreLight()
      reference=studying()&&index<0
      spawning=!!(spawn&&current()?.spawn)
      if(spawning)patch.observe(index,true,at)
    }
    function matchPose(item,pair){
      const [,t,index,,view]=pair
      focusOn(index,spawnFilm(item.video),0)
      if(index<0){pilot.reset();reference=true}
      if(view)pilot.compose(...view)
      time=t;motion(false);labels()
    }
    function poseAt(pair){
      const [start,t]=pair,item=film()
      matchPose(item,pair)
      clip={start:Math.max(0,t-2),anchor:t,frame:-1}
      replay.hidden=false;setLoop(false);updateReplay()
      showFootage($('#player'),{...item,start})
      all('#cueList button').forEach(b=>press(b,Number(b.dataset.cue)===start))
      $('#compareTitle').textContent=(current()?.label||leg.title)+' · '+stamp(start)
      $('#cueNote').textContent='原片 '+stamp(start)+' 对应模型 '+t+' 秒。下方的回放只控制模型。'
    }
    function displaySource(reload=true){
      const item=film()
      if(reload)showFootage($('#player'),item)
      $('#compareTitle').textContent=(current()?.label||leg.title)+' · '+stamp(item.start)
      $('#observation').textContent=item.compare||leg.detail
      $('#review').textContent=item.checked?'实播抽查　'+item.checked:'补充片目 · 尚未核对动态画面'
      $('#sourceDepth').textContent=depthNote()
      $('#cueList').replaceChildren(...posePairs(item.video).map(pair=>{
        const b=document.createElement('button')
        b.dataset.cue=String(pair[0])
        b.textContent=stamp(pair[0])+'　'+pair[3]
        b.onclick=()=>{poseAt(pair);replay.scrollIntoView({block:'nearest'})}
        return b
      }))
      clearPose()
    }
    function depthNote(){
      return (leg.record?leg.record+' '+number(leg.depth)+' 米。':
        '观测坐标的示意水深为 '+number(leg.depth)+' 米，影片拍摄深度可能不同。')+
        (leg.remote?' 海沟生物的观察依据来自遥控摄像机或着陆器。':'')+
        (leg.big?' 大型动物的观测镜头保留了较远距离。':'')
    }
    function writePlacard(){
      $('#location').textContent=leg.site+' · '+zones[leg.zone].name
      $('#logTitle').textContent=leg.title
      $('#logText').textContent=leg.detail
      $('#logDepth').textContent=depthNote()
      $('#subject').replaceChildren(new Option('整片海域','-1'),...patch.targets.map((o,i)=>new Option(o.label,String(i))))
      const list=$('#films')
      list.replaceChildren()
      for(const checked of [true,false]){
        const group=document.createElement('optgroup')
        group.label=checked?'已抽查实拍':'补充片目 · 动作未核'
        for(const f of leg.films)if(Boolean(f.checked)===checked)group.append(new Option(f.title,String(f.index)))
        if(group.childElementCount)list.append(group)
      }
      $('#specimens').replaceChildren(...patch.targets.map((o,i)=>{
        const b=document.createElement('button')
        b.textContent=o.label;b.onclick=()=>{diary.close();look(i)}
        return b
      }))
    }
    function closeFilm(){
      if(!studying())return
      clearPose();reference=false
      $('#player').replaceChildren()
      filmPanel.hidden=true;main.classList.remove('study');rate=1
      labels();resize()
    }
    function look(index){
      if(!isSea())return
      if(index>=0&&!studying()&&!current()&&near.range>4){visit(leg.id,()=>look(index));return}
      focusOn(index)
      if(studying()){
        const next=current()?.source??0
        const changed=+$('#films').value!==next
        $('#films').value=String(next);displaySource(changed)
      }
      labels()
    }
    function chooseFilm(){
      const item=film()
      const index=subjectFor(item,patch.targets)
      focusOn(index,spawnFilm(item.video))
      if(spawning)motion(true)
      displaySource();labels()
    }
    function spawn(){
      if(!current()?.spawn)return
      spawning=!spawning
      patch.observe(pilot.index,spawning,time)
      if(spawning)motion(true)
      if(studying()){
        $('#films').value=String(spawning?3:current().source)
        displaySource()
      }
      labels()
    }
    function compare(){
      closeMenus()
      if(studying()){closeFilm();return}
      if(!isSea())return
      if(!current()&&near.range>4){visit(leg.id,compare);return}
      manual();hide(false);scenic=false
      // Schools and colony shapes need the whole field, rather than a single fish.
      if(!current()&&![4,5,7,15,18,19,23].includes(leg.id))look(leg.id===13?1:0)
      filmPanel.hidden=false;main.classList.add('study')
      $('#films').value=String(spawning?3:(current()?.source??(leg.id===7?1:0)))
      const arrival=leg.id===23&&!current()&&posePairs(film().video)[0]
      displaySource(!arrival)
      if(arrival)poseAt(arrival)
      labels();resize()
    }
    function setMode(m){
      mode=m
      main.classList.toggle('ship',m==='ship')
      if(m!=='sea')main.classList.remove('closeup')
      pilot.exterior(m==='ship')
      if(m==='ship')$('#phase').textContent=avatar.form.name
    }

    function syncLocation(force=false){
      const next=nearest(pilot.position)
      near=next
      if(near.range<4.2)seen.add(next.mark.leg.id)
      if(!force&&(studying()||current()||leg===next.mark.leg))return
      leg=next.mark.leg
      patch=world.patches[leg.id-1]
      pilot.locate(patch)
      spawning=false
      writePlacard()
      dirty=true
    }
    // Entry, recovery and offline reference capture may seed an exact
    // position. All in-world controls issue a continuous course instead.
    function startAt(id,ongoing=false){
      const spot=world.patches[id-1]
      if(!spot)return
      glide.stop();closeMenus();closeFilm();toast('')
      arriveAction=null;spawning=false;reference=scenic=false
      patch?.observe(-1)
      setMode('sea');pilot.init(spot)
      pilot.update(0,aspect,{chase:seat===3})
      hide(false);syncLocation(true)
      motion(true);cruise(ongoing)
      time=0;restoreLight();labels();resize()
      tourStep=1;touringIndex=tourStops.findIndex(s=>s.id===id)
      if(firstLaunch&&!qa&&!start&&!fromFlight&&!params.has('body')){
        firstLaunch=false
        toast(touch?
          '摇杆移动　拖动转向　点水深尺旁的菱形看海底':
          'WASD 移动　拖动转向　点击菱形前往观赏点',3800)
      }
    }
    function prepare(){
      closeMenus();closeFilm();hide(false);toast('')
      if(current())pilot.inspect(-1)
      reference=scenic=false;arriveAction=null;spawning=false
      manual();pilot.clear();restoreLight();motion(true)
    }
    function showcase(arriving=false){
      const id=leg.id
      // The panorama fits a shoal. Use a tracking lens for small and
      // free-swimming animals. Motion immediately gives the helm back.
      if([1,4,5,7].includes(id))return
      const match=id===8?/座头鲸/:id===9?/鳐/:null
      const target=match?Math.max(0,patch.targets.findIndex(o=>match.test(o.label))):0
      pilot.inspect(target,arriving)
      if(id===8){pilot.compose(Math.PI);whales.start()}
      scenic=true
      restoreLight();labels()
    }
    function landmark(id){
      visit(id,showcase,false,true)
    }
    function visit(id,then=null,auto=false,quick=false){
      if(!moorings[id-1]||!isSea())return
      prepare()
      glide.plot(id,quick,auto)
      arriveAction=then
      if(auto)cruise(true)
      labels()
    }
    function order(d){
      if(!isSea()||!Number.isFinite(d))return
      prepare()
      if(d<=0)d=avatar.index?-.12:-.17
      glide.dive(d)
      courseLabel=d<0?'浮出水面':'目标 '+depthLabel(d)
      labels()
    }
    function surface(){
      if(avatar.index){order(0);return}
      prepare()
      const target=pilot.position.clone()
      target.y=1.83
      glide.start(target,{vertical:true})
      courseLabel='浮出水面'
      labels()
    }
    function plot(mark,point){
      if(mark){landmark(mark.leg.id);return}
      prepare()
      glide.start(point,{vertical:true})
      courseLabel='海图选点'
      labels()
    }
    function moor(){
      closeMenus()
      manual();motion(true);labels()
    }
    function depthTrip(){
      if(!isSea())return
      if(glide.active){moor();return}
      prepare()
      const up=pilot.depth>8335
      glide.dive(up?3:8336,true)
      if(!up)arriveAction=()=>{
        if(glide.following&&!avatar.index&&seat===3&&leg.id===23)showcase(true)
        toast(scenic?'海沟谷底　·　'+(touch?'按住上浮即可离开':'空格上浮，J 沿坡返回'):
          '海沟谷底　·　'+(touch?'点「海沟鱼」近观':'按 I 近观幼鱼，空格上浮'))
      }
      courseLabel=up?'沿坡上浮':'海沟谷底'
      labels()
    }
    function changeSeat(n){
      if(roomFailed&&n<2){toast('未能载入客厅，已保留全景');return}
      if(n<2&&!room)loadRoom()
      closeMenus();closeFilm()
      if(n<2&&avatar.index)avatar.choose(0)
      seat=n
      if(!avatar.index)rememberedSeat=n
      if(!isSea())setMode('sea')
      if(current())look(-1)
      reference=false;labels()
      toast(['来到观景窗前','坐回客厅','第一视角','身后跟随'][n],1150)
    }
    function roles(){
      if(!isSea())return
      closeMenus();closeFilm();manual();hide(false)
      if(current())pilot.inspect(-1)
      scenic=false;labels()
      if(!illustrated){
        portraits(renderer,avatar,all('#school canvas'),sea)
        illustrated=true
      }
      dialog(forms)
    }
    function become(index){
      if(!isSea()||!avatar.bodies[index])return
      prepare()
      if(index&&pilot.position.y>.42){
        glide.dive(.55);arriveAction=()=>become(index)
        courseLabel='回水里变身'
        labels();return
      }
      if(!avatar.index)rememberedSeat=seat
      avatar.choose(index)
      seat=index?avatar.form.id==='whale'?3:2:rememberedSeat
      const p=pilot.position
      p.y=Math.max(p.y,world.floor(p.x,p.z)+pilot.clearance)
      if(index&&p.y>.18)p.y=.18
      labels()
      pilot.gear.reset()
      if(avatar.form.id==='whale'){
        const rise=touch?'点上箭头':'按空格'
        const hint=pilot.depth>11?(touch?'点「出水」快速上浮':'X 快速上浮')+'，靠近海面'+rise+'跃出':rise+'跃出水面，松开后可再跃'
        toast('座头鲸　·　'+hint)
      }else toast(avatar.form.name+(index?(touch?'　·　点「视角」切到身后':'　·　F 切到身后'):'　·　已回到小屋'))
    }
    function returnHome(){
      prepare()
      if(avatar.index)become(0)
      seat=rememberedSeat=3
      const target=pilot.position.clone()
      target.y=Math.max(8,target.y)
      glide.start(target,{vertical:true})
      courseLabel='升空'
      labels()
    }
    function photo(){
      // Clicking between animation frames must still capture this exact pose.
      renderView(mode==='ship',reference||studying()||!!current())
      const depth=pilot.position.y>0?'海面上空':Math.round(pilot.depth)+'米'
      photograph(canvas,(pilot.gear.flying?'飞屋':avatar.form.name)+'-'+depth,toast)
    }
    async function toggleSound(){
      try{sound=await audio.toggle();labels()}
      catch{toast('当前设备没有开启声音')}
    }
    function safety(){
      Object.assign(options,{bright:true,light:1,assist:true})
      avatar.choose(0)
      seat=rememberedSeat=3
      if(sound)toggleSound()
      startAt(1)
      toast('已回到日光下 · 补光和广角灯已打开')
    }
    function skip(){
      if(mode==='ship'){setMode('sea');labels()}
    }
    function map(){
      if(!isSea())return
      closeMenus()
      $('#logbook').textContent='已到访 '+seen.size+' / '+stations.length
      all('.port').forEach(b=>{
        b.toggleAttribute('data-found',seen.has(+b.dataset.leg))
        press(b,+b.dataset.leg===leg.id&&near.range<5)
      })
      const bandIndex=zoneIndex(pilot.depth)
      band(bandIndex)
      read('#depthTrip',glide.active?'停止航行':pilot.depth>8335?'沿途上浮':'连续下潜')
      dialog(atlas)
      atlas.scrollTop=0
      chart.open()
    }
    function lamp(){
      options.light=(options.light+1)%3
      restoreLight();labels();toast(['探照灯已关','广角照明 · 点选水中位置瞄准','聚光照明 · 点选水中位置瞄准'][options.light],1800)
    }
    function oneFrame(){seekModel(time+1/30)}
    const actions={
      map,readDepth:map,lamp,film:compare,logFilm:compare,closeFilm,skip,spawn,
      depthTrip,plunge:depthTrip,moor,air:surface,surface,
      drift:()=>{glide.pause(!glide.paused);labels()},
      photo,home:()=>fromFlight?depart(false):leaveSea(),classic:()=>leaveSea('classic'),
      safe:safety,shallow:safety,species:roles,
      return:returnHome,ship:()=>{prepare();setMode('ship');labels()},
      notes:()=>dialog(diary),more:()=>dialog(settings),
      go:()=>{
        closeMenus()
        if(autopilot){moor();return}
        prepare();cruise(true)
        touringIndex=tourStops.findIndex(s=>s.id===leg.id)
        tourStep=touringIndex===tourStops.length-1?-1:1
        if(near.range>5){
          touringIndex-=tourStep
          survey=10
        }
        else showcase()
        labels();toast('自动巡游　·　移动即可接管')
      },
      tour:()=>actions.go(),sound:toggleSound,
      bright:()=>{options.bright=!options.bright;options.assist=false;labels()},
      assist:()=>{
        Object.assign(options,{bright:true,assist:true,light:1})
        restoreLight();closeMenus();labels();toast('补光增强 · 广角灯已开')
      },
      hide:()=>{closeMenus();hide(!quiet)},show:()=>hide(false),
      view:()=>changeSeat(seat===3?2:3),
      inspect:()=>{closeMenus();look(current()?-1:0)},leave:()=>{closeFilm();look(-1);motion(true)},
      freeze:()=>{
        if(glide.active){actions.drift();return}
        motion(freeze);labels()
      },
      pause:()=>{actions.freeze();closeMenus()},
      rewind:()=>{time=0;clearPose()},frame:oneFrame,
      prior:()=>{if(clip)seekModel(time-1/30)},advance:oneFrame,
      loop:()=>{
        if(!clip)return
        if(clip.loop){motion(false);return}
        time=clip.start;setLoop(true);motion(true);updateReplay()
      },
      anchor:()=>{if(clip)seekModel(clip.anchor)},
      prev:()=>visit(leg.id-1),next:()=>visit(leg.id===stations.length?1:leg.id+1),
      reset:()=>{manual();if(current())look(pilot.index);else{pilot.reset();restoreLight()}},
      in:()=>pilot.adjust(1.24),out:()=>pilot.adjust(1/1.24)
    }
    for(const [id,action] of Object.entries(actions)){
      const el=$('#'+id)
      if(el)el.onclick=action
    }
    scrub.oninput=()=>{if(clip)seekModel(clip.start+scrub.valueAsNumber/30)}
    for(const b of all('[data-form]'))b.onclick=()=>become(+b.dataset.form)
    for(const b of all('[data-seat]'))b.onclick=()=>changeSeat(+b.dataset.seat)
    for(const b of all('[data-leg]'))b.onclick=()=>landmark(+b.dataset.leg)
    for(const b of all('[data-rate]'))b.onclick=()=>{rate=+b.dataset.rate;motion(true);labels()}
    $('#subject').onchange=e=>{look(+e.target.value);e.target.blur()}
    $('#films').onchange=e=>{chooseFilm();e.target.blur()}
    const helm=bindHelm(ui,pilot,{actions,manual:swim,pin,hasModal,studying,glide,get mode(){return mode},get quiet(){return quiet}})
    addEventListener('resize',resize)
    new ResizeObserver(resize).observe(glass)
    // A landing starts outside. Decoding another copy of the apartment
    // while flying through the clouds would block the pilot's controls.
    let home,roomArchive
    function loadRoom(){
      return home??=saloon(roomArchive).then(data=>{room=data}).catch(e=>{
        roomFailed=true;if(seat<2)seat=2;labels()
        console.warn('潜艇客厅不可用',e.message)
      })
    }
    if(!fromFlight)loadRoom()

    function watch(dt){
      const modal=hasModal(),moving=!modal&&!freeze&&!glide.paused
      const delta=moving?dt*rate:0
      let controlled=glide.active,travel=delta
      if(!controlled&&autopilot&&!modal){
        survey+=delta
        const dwell=leg.id===8?11.85:leg.id===18?8.5:leg.id===19?7.8:6.2
        if(survey>=dwell){
          touringIndex+=tourStep
          if(touringIndex<0||touringIndex>=tourStops.length){
            cruise(false);toast(tourStep===1?'已到海沟谷底':'已回到浅礁')
          }else{
            travel=Math.min(delta,survey-dwell)
            visit(tourStops[touringIndex].id,showcase,true)
            controlled=true
          }
        }
      }
      const arrived=controlled&&glide.tick(travel)
      const steering=modal||glide.paused?0:dt
      const held=controlled||(freeze||studying())&&!current()
      pilot.move(steering,time,held)
      time+=delta
      if(clip)updateReplay()
      syncLocation()
      if(arrived){
        const then=arriveAction
        arriveAction=null
        labels()
        if(then)then()
      }
      const orbit=mode==='ship'
      const ref=reference||studying()&&!current()
      const chase=orbit||seat===3
      const isolated=ref||!!current()
      pilot.gear.track(time,delta)
      world.animate(time,camera,pilot.position,isolated?patch:null)
      pilot.update(steering,aspect,{chase,reference:ref,frozen:!moving,tour:autopilot&&!controlled&&!reduce?Math.sin(survey*2*Math.PI/10):0})
      whales.update(arrived?0:delta,time,camera,aspect,scenic&&leg.id===8&&current()?.far)
      avatar.update(time,delta,pilot,chase,isolated,options.light)
      const day=world.update(time,camera,options,jump?0:delta,pilot.speed,ref&&leg.id===23&&!current())
      const vapor=air.update(time,camera,jump?0:delta)
      wake.update(delta,camera,chase,orbit||isolated,vapor)
      jump=false
      audio.tick(day,moving?pilot.boost:0,camera.position.y,
        isolated||avatar.index?null:pilot.gear.stroke,delta)
      if(!quiet&&isSea()){
        if(dirty||!modal)bearing()
        chart.tick(near);dirty=false
      }
      ink.update(dt,{external:!(room&&seat<2&&!orbit&&!isolated&&!avatar.index)})
      renderView(orbit,isolated)
    }
    function renderView(orbit,isolated){
      world.surface.reflect(renderer,camera,whales.airborne??(pilot.breach.phase!=='swim'?avatar.whale:null))
      ink.begin()
      renderer.render(scene,camera)
      const coded=ink.code.active
      if(!coded)wake.finish(renderer,camera)
      let eye=camera
      if(room&&seat<2&&!orbit&&!isolated&&!avatar.index){
        const far=seat===1,wide=clamp(aspect,1.13,2.15)
        const lens=far?68:65
        const x=far?3.55:4.135+.44*(1.74-wide)
        if(coded){ink.save();eye=room.camera}
        room.draw(renderer,aspect,[x,1.91,1.48],0,far?-.082:-.022,lens)
      }
      if(coded)ink.end(eye)
    }
    function draw(dt=0){
      watch(dt)
      if(pending.length)renderer.compile(pending.shift(),camera,scene)
    }
    function depart(flying=true){
      const {position:p,velocity:v,yaw}=pilot
      const speed=-Math.sin(yaw)*v.x-Math.cos(yaw)*v.z
      const payload=flying?{x:p.x,y:p.y,z:p.z,yaw,speed,quiet,sound,keys:flightKeys(helm.keyboard())}:{sound}
      docked=true;main.classList.add('docked');cancelAnimationFrame(raf)
      helm.reset();prepare()
      world.surface.setSky(null)
      if(sound)toggleSound()
      payload.codeWorld=ink.code.enabled
      signalFlight('surface',payload)
    }
    function boardFlight({x,z,y,yaw,vy,speed,held,auto,hidden,audible,sky,entryYaw,view,archive,codeWorld}){
      if(!docked)return
      docked=false;main.classList.remove('docked')
      ink.code.set(codeWorld?1:0)
      roomArchive=archive
      world.surface.setSky(sky,entryYaw)
      prepare();setMode('sea');avatar.choose(0);seat=rememberedSeat=3
      // Resume over the same water. The apartment world uses a different
      // scene scale, so the transfer happens above the surface, in flight.
      if(world.floor(x,z)>-1){x=0;z=0}
      pilot.position.set(x,y,z)
      syncLocation(true);pilot.reset()
      pilot.compose(yaw-pilot.yaw,-.08-pilot.pitch)
      pilot.connectView(view)
      pilot.velocity.set(-Math.sin(yaw)*speed,vy,-Math.cos(yaw)*speed)
      pilot.gear.reset()
      for(const code of flightKeys(new Set(held)))pilot.keys.add(code)
      if(auto&&!held.some(k=>k==='Space'||k==='KeyC')){
        const dest=pilot.position.clone()
        dest.y=-2.96
        glide.start(dest,{vertical:true,cruise:true})
        glide.look();courseLabel='入海'
      }
      if(!!audible!==sound)toggleSound()
      hide(!!hidden);resize();labels();draw(0)
      signalFlight('aboard')
      last=performance.now()
      if(!singleStep)raf=requestAnimationFrame(frame)
    }
    function frame(now){
      if(singleStep||docked)return
      try{
        const dt=document.hidden?0:clamp((now-last)*.001,0,.123)
        last=now;elapsed+=dt
        draw(dt)
        if(fromFlight&&isSea()&&!avatar.index&&!studying()&&!hasModal()&&pilot.position.y>3.52){
          depart()
          return
        }
        raf=requestAnimationFrame(frame)
      }catch(e){fail(e)}
    }
    if(landing)await new Promise(resolve=>setTimeout(resolve,0))
    resize()
    if(start>=1&&start<=stations.length&&Number.isInteger(start)){
      startAt(start)
      seat=2;reference=true;labels()
      if(['0','1','2','3'].includes(params.get('seat')))changeSeat(Number(params.get('seat')))
      if(params.has('focus')){look(Number(params.get('focus')));reference=true}
      const selected=leg.films.find(f=>f.video===params.get('video'))
      if(selected){
        filmPanel.hidden=false;main.classList.add('study')
        $('#films').value=String(selected.index)
        if(params.has('focus')){displaySource();labels()}else chooseFilm()
        const cue=posePairs(selected.video).find(p=>p[0]===Number(params.get('cue')))
        if(cue)poseAt(cue)
        resize()
      }
    }else{
      startAt(1)
      if(fromFlight)pilot.position.y=.43
    }
    const form=identities.findIndex(f=>f.id===params.get('body'))
    if(form>0)become(form)
    draw()
    $('#loading').hidden=true
    receiveFlight(boardFlight)
    signalFlight('ready')
    last=performance.now()
    if(!docked)raf=requestAnimationFrame(frame)
    if(qa)window.ocean={
      renderer,camera,scene,stations,get home(){return loadRoom()},actions,pilot,glide,options,world,avatar,chart,wake,air,whales,
      get mode(){return mode},get leg(){return leg?.id},get seat(){return seat},
      get time(){return time},get auto(){return autopilot},get patch(){return patch},
      get elapsed(){return elapsed},get gear(){return pilot.gear.stroke},get room(){return room},
      get frozen(){return freeze},get studying(){return studying()},
      goto:startAt,look,changeSeat,draw,become,order,visit,
      match(video,start){
        const item=leg.films.find(f=>f.video===video)
        const pair=posePairs(video).find(p=>p[0]===start)
        matchPose(item,pair);reference=true;draw(0)
      },
      step(dt){draw(dt)},pose(t){time=t;draw(0)},
      run(on){cancelAnimationFrame(raf);singleStep=!on;last=performance.now();if(on)raf=requestAnimationFrame(frame)}
    }
  }catch(e){fail(e)}
}

