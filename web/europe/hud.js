import {compassTape,glyph,keyHints,setBearing,write} from '../hud.js'
import {belfries} from './bells/index.js'
import {icon,button} from './icons.js'
import {places,named} from './journeys.js'
import {bibliography,escapeHTML} from './sources.js'
import {album} from './album.js'
import {bearing} from './aboard.js'
const $=s=>document.querySelector(s)
const pad=i=>String(i).padStart(2,'0')
const clock=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
const pos=([x,z])=>'left:'+((x+1280)*100/2560)+'%;top:'+((z+800)*100/1600)+'%;'
const labels={nome:[792,366],loreto:[922,146],agnese:[620,74],nicholas:[-640,-218],
  mala:[-415,-28],francis:[146,-126],salvator:[231,96],tyn:[731,-159]}
const hudModes={air:'自由飞行',walk:'街巷步行',inside:'堂内步行',ridge:'屋脊步道',lower:'北侧低廊',upper:'南侧高廊',northUpper:'北侧高廊',southLower:'南侧低廊'}
const cameraModes=['自由视角','飞屋跟拍','从阳台看','从飘窗看','驾驶舱']
const times=['白昼','黄昏','入夜']
const shortcut=[
  ['实拍对照、回到漫游','R'],['移动、加速','W A S D / Shift'],['上升、下降','E / Q'],['环顾、调焦','拖动 / 滚轮'],['转向','方向键'],
  ['地图、参考资料','M / I'],['上一处、下一处','[ / ]'],['入堂或离开','F'],['起飞或落地','G'],['跟游或暂停','P'],
  ['飞屋跟拍、切换窗景','V / K'],['进出驾驶舱','L'],['白昼、黄昏、入夜','1 / 2 / 3'],['布拉格原貌','B'],['隐藏或恢复界面','H'],['听钟声或停止','N'],['保存画面','X'],['返回','Esc']
]
export function hud(city,pilot,aboard,snapshot){
  const {state:s}=pilot
  const photos=album(city,pilot,message,t=>aboard.render(0,t,s,true))
  let panel='',immersive=false,timeout=0,stamp=0,lastDoor
  const dock=$('#dock'),side=$('#side'),title=$('#title'),guide=$('#guide'),focus=$('#focus')
  const nav=$('#views'),mode=$('#mode'),seek=$('#scrub'),door=$('#door')
  const windowView=()=>s.house===2||s.house===3
  $('#mark').innerHTML=icon('cathedral')
  $('#orientation').innerHTML=compassTape('heading')
  $('#speed-mark').innerHTML=glyph('bolt')
  $('#height-mark').innerHTML=glyph('alt')
  $('#tools').innerHTML=button('photos','compare','对照实拍 · R')+button('bells','bell','听钟声 · N')+
    button('snap','camera','保存画面 · X')+button('immersive','look','隐藏界面 · H')+button('keys','help','更多操作与资料 · ?')
  const bells=belfries(city,s,$('#tools [data-do=bells]'),message)
  $('#lift').innerHTML='<button data-lift="1" aria-label="升高">'+icon('up')+'</button><button data-lift="-1" aria-label="下降">'+icon('down')+'</button>'
  $('#restore').innerHTML=icon('look')
  seek.max=pilot.route.total;$('#length').textContent=clock(pilot.route.total)
  seek.addEventListener('input',()=>{pilot.seekTour(+seek.value);city.reset()})
  seek.addEventListener('change',()=>seek.blur())
  function message(value){
    const el=$('#toast')
    clearTimeout(timeout)
    el.textContent=value;el.style.opacity=value?1:0
    if(!value)return
    timeout=setTimeout(()=>el.style.opacity=0,2600)
  }
  function change(){
    const p=named[s.id],r=city.indoor
    const views=r?r.views:p.views,n=r?s.roomView:s.view,v=views[n]||views[0],guided=s.tour||s.autoLook
    $('#kicker').textContent=city.original&&(s.free||s.tour)?'PRAHA':p.latin
    title.textContent=city.original&&(s.free||s.tour)?'布拉格原貌':p.name
    title.title=title.textContent
    nav.innerHTML=button('back','prev','上一处 · [')+
      '<button data-do="views" title="选择观察点">'+(s.tour?'沿途视角':s.free&&!r?'观景点':v.label||v.name)+icon('down')+'</button>'+
      '<span class="index">'+pad(n+1)+' / '+pad(views.length)+'</span>'+button('forward','next','下一处 · ]')
    const cockpit=s.house===4,flying=s.mode==='air'&&!r
    const phase=s.loading?'正在进入教堂':s.house?cameraModes[s.house]:r?'堂内漫游':hudModes[s.mode]
    mode.innerHTML=cockpit&&!s.loading?button('views','down','驾驶舱',true):phase
    $('#telemetry').hidden=!(s.house===1||cockpit||(flying&&!s.house&&s.free&&!s.tour))
    $('#orientation').hidden=!!r
    const guideTour=button('tour',guided?'pause':'play',guided?'暂停':r?'赏画':'跟游',false,guided?'active':'')
    const visit=city.roomAvailable(s.id)&&(!city.original||!city.byId[s.id])
    if(r){
      dock.innerHTML=button('map','map','地图')+guideTour+
        (v.cabinets&&r.cabinets?button('cabinets','disk',r.cabinets.visible?'移开木亭':'放回木亭',true):
        v.vent&&r.vents?button('vent','disk',r.vents.open?'合上花窗':'推开花窗',true):
        v.sash&&r.glassCover?button('sash','disk',r.glassCover.visible?'看旧照彩窗':'看走拍白格',true):r.exhibition?button('art','disk',r.exhibition.visible?'收起吊画':'展开吊画',true):'')+
        button('leave','exit','出堂',true,'primary')
    }else{
      dock.innerHTML=button('map','map','地图 · M')+guideTour+button('land',flying?'walk':'plane',flying?'落地':'起飞',true)+
        button('cabin','house',s.house?'换视角':'飞屋',false,s.house?'active':'')+
        (visit?button('enter','arch','进教堂',true,'primary'):'')
    }
    document.body.classList.toggle('helm',cockpit)
    guide.innerHTML=keyHints(r?[['WASD','走动'],['[ ]','换景'],['F','出堂']]:
      flying?[['WASD','飞行'],['E / Q','升降'],['Shift','加速'],['L',cockpit?'退出驾驶舱':'驾驶舱']]:
      [['WASD','走动'],['Shift','快走'],['G','起飞']])
    $('#transport').hidden=!s.tour
    $('#lift').hidden=!flying
    $('#lights').innerHTML=button('time',['sun','sunset','moon'][s.sky],times[s.sky]+' · 切换到'+times[(s.sky+1)%3])
    if(windowView()&&!aboard.ready){
      message('正在打开家里的窗户')
      aboard.load().then(()=>{if(windowView())message(cameraModes[s.house])}).catch(e=>{
        console.error(e)
        if(windowView()){pilot.flyHome(0);message('窗景打开失败')}
      })
    }
    stamp=-1;tick(0,true)
  }
  function row(command,text,active=false,lead='',tail=''){
    return '<button class="row'+(active?' active':'')+'" data-do="'+command+'">'+lead+'<b>'+text+'</b>'+(tail||'<span class="tail">'+icon('next')+'</span>')+'</button>'
  }
  function pill(cmd,name,gold=false){
    return '<button class="pill'+(gold?' gold':'')+'" data-do="'+cmd+'">'+name+'</button>'
  }
  function drawer(key){
    if(!key){close();return}
    if(panel===key){close();return}
    const p=named[s.id],r=city.indoor
    let html='',heading=''
    if(key==='map'){
      heading='城市地图'
      const chart=city.chart()
      // Small offsets separate neighbouring churches on this small map. Their
      // real point locations remain available on the individual views.
      const pins=places.map((q,j)=>{
        if(city.original&&city.byId[q.id])return ''
        const pin=labels[q.id]||q.pin
        const line=pin===q.pin?'':'<svg viewBox="-1280 -800 2560 1600" class="leaders" aria-hidden="true"><path d="M'+
          q.pin.join(' ')+'L'+pin.join(' ')+'"/><circle cx="'+q.pin[0]+'" cy="'+q.pin[1]+'" r="13"/></svg>'
        return line+'<button style="'+pos(pin)+'" class="'+(s.id===q.id?'active':'')+'" data-do="go-'+q.id+'" title="'+q.name+'" aria-label="'+q.name+'">'+(j+1)+'</button>'
      }).join('')
      html='<div class="chart"><img alt="由三维场景正射生成的城市地图" src="'+chart+'"><span class="north">N ↑</span>'+pins+'<b id="dot"></b></div>'+
        pill('original',city.original?'回到教堂之城':'切换布拉格原貌')+pill('keys','漫游操作')+
        '<p>'+(city.original?'原街区已恢复。选择意大利教堂即可切回移植版。':'在布拉格的街道和河岸之间，探访五座从意大利移来的教堂。')+'</p>'+
        places.map((q,j)=>row('go-'+q.id,q.name,q.id===s.id&&!s.free,'<span class="num">'+pad(j+1)+'</span>',
          '<small>'+q.region+(city.roomAvailable(q.id)?' · 可入内':'')+'</small>')).join('')
    }else if(key==='views'){
      heading=p.name
      const views=r?r.views:p.views
      html='<p>'+p.latin+'</p>'+pill('map','城市地图')+(!r&&city.roomAvailable(s.id)?pill('enter','进教堂',true):r?pill('leave','回到室外',true):'')+
        pill('info','查资料')+pill('photos','实拍对照 · R')+
        '<h3>'+(r?'室内观察点':'沿途观察点')+'</h3>'+
        views.map((v,j)=>row('spot-'+j,v.label||v.name,j===(r?s.roomView:s.view),'<span class="num">'+pad(j+1)+'</span>',
        '<small>'+(r?v.eye[1]>3?'高处特写':'步行':hudModes[v.mode])+'</small>')).join('')
    }else if(key==='keys'){
      heading='漫游操作'
      html='<p>按住画面拖动来环顾，滚轮或双指捏合可看细节。触屏用左侧摇杆移动。选择跟游后，随时可以拖动接管。</p>'+
        pill('info','实拍与图纸')+pill('full','全屏')+pill('original','切换原貌')+
        shortcut.map(([a,b])=>'<div class="row key"><span>'+a+'</span><span>'+b+'</span></div>').join('')+
        '<p>点击观察点名称切换机位。进教堂后可以自由走动，部分壁画另有高处特写，移动时会回到地面。</p>'
    }else if(key==='info'){
      heading='实拍与图纸'
      const matches=photos.candidates()
      html=(matches.length?pill('photos','拖动对照实拍 · R',true)+
        matches.map(q=>row('photo-'+q.key,q.title,false,icon('compare'),'<small>'+(q.indoor?'堂内':'室外')+'</small>')).join(''):'')+
        bibliography(city,pilot)+
        '<h3>在钟楼下听</h3><p>两段现场录音，按一次播放，再按一次停止。转身或走进教堂，声音会随位置变化。</p>'+
        pill('ring-castle','圣维特 · 55 秒')+pill('ring-fiore','乔托钟楼 · 20 秒')
    }else if(key==='cabin'){
      heading='栖风号 · 飞行视角'
      html='<p>按 L 进出驾驶舱，拖动或按方向键转向，滚轮调焦。<br>W/S 前后飞，A/D 横移，Q/E 升降，按住 Shift 加速。<br>触屏用左侧摇杆移动，右侧按键升降。</p>'+
        cameraModes.map((text,n)=>row('cam-'+n,text,s.house===n,icon(['plane','house','look','look','compass'][n]),
          '<small>'+['Esc','V','K','K','L'][n]+'</small>')).join('')
    }else if(key==='credit'){
      heading='图像、数据与许可'
      const txt=escapeHTML($('#attribution').textContent).replace(/https?:\/\/[^\s〈〉，。；）]+/g,url=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+url+'</a>')
      html=pill('info','回到资料')+'<pre>'+txt+'</pre>'
    }else return
    pilot.resetMove()
    panel=key;side.hidden=false;focus.hidden=key!=='info'||!!city.indoor
    document.body.classList.add('panel')
    side.innerHTML='<div class="sidehead"><h2>'+heading+'</h2>'+button('close','close','关闭',false,'mini')+'</div><div class="content">'+html+'</div>'
    tick(0,true)
  }
  function close(){
    const had=!!panel
    panel='';side.hidden=true;side.textContent='';focus.hidden=true
    document.body.classList.remove('panel')
    if(had)$('#city').focus({preventScroll:true})
    return had
  }
  function hide(value){
    immersive=value;$('#hud').hidden=value;$('#restore').hidden=!value
    document.body.classList.toggle('immersive',value)
    close()
  }
  function run(action){
    if(!action)return
    if(photos.active())return photos.command(action)
    if(action==='photos'||action.startsWith('photo-')){
      close()
      if(immersive)hide(false)
      return photos.show(action==='photos'?null:action.slice(6))
    }
    if(action==='escape'){
      if(close())return
      if(immersive)hide(false)
      else if(s.loading||city.indoor)pilot.leave()
      else if(s.tour)pilot.stop()
      else if(s.house)pilot.flyHome(0)
      else if(s.mode!=='air')pilot.takeOff(2.4)
      return
    }
    if(['map','views','keys','cabin','info','credit'].includes(action)){drawer(action);return}
    if(action==='close'){close();return}
    if(['day','sunset','night','time'].includes(action)){
      pilot.changeSky(action==='time'?s.sky+1:['day','sunset','night'].indexOf(action));return
    }
    close()
    if(action.startsWith('go-')){pilot.view(action.slice(3));return}
    if(action.startsWith('spot-')){
      const n=Number(action.slice(5))
      if(city.indoor)pilot.roomView(n)
      else pilot.view(s.id,n)
      return
    }
    if(action.startsWith('cam-')){pilot.flyHome(Number(action.slice(4)));return}
    if(action.startsWith('ring-')){bells.play(action.slice(5));return}
    switch(action){
      case 'bells':bells.play();break
      case 'tour':pilot.tour();break
      case 'enter':
        if(city.indoor)pilot.leave()
        else if(pilot.doorHint())pilot.through(pilot.doorHint())
        else if(city.roomAvailable(s.id)&&(!city.original||!city.byId[s.id]))pilot.enter()
        else drawer('map')
        break
      case 'leave':pilot.leave();break
      case 'land':pilot.land();break
      case 'cabinets':{
        const r=city.indoor
        if(!r?.cabinets)break
        if(!r.cabinets.visible&&r.woodBlocks(city.camera.position.x,city.camera.position.z)){
          message('正站在木亭或烛台的位置，请往回廊退两步')
          break
        }
        r.cabinets.visible=!r.cabinets.visible
        message(r.cabinets.visible?'按走拍放回四座告解亭和烛台':'按 2007 年的实拍移开陈设，露出两侧名录')
        city.reset()
        change()
        break
      }
      case 'vent':{
        const v=city.indoor?.vents
        if(!v)break
        v.set(!v.open,true)
        message(v.open?'按 2018 年两张实拍，让底排中间八扇向堂内倾斜约 25°':'合上中间八扇，两端各两扇保持原位')
        city.reset()
        change()
        break
      }
      case 'sash':
        if(city.indoor?.glassCover){
          const pane=city.indoor.glassCover
          pane.visible=!pane.visible
          city.reset()
          message(pane.visible?'走拍里，底排左起第四格呈白色':'较早的照片中，这一格透出彩色玻璃')
          change()
        }
        break
      case 'art':
        if(city.indoor?.exhibition){const a=city.indoor.exhibition;a.visible=!a.visible;change()}
        break
      case 'back':pilot.next(-1);break
      case 'forward':pilot.next(1);break
      case 'original':pilot.toggleOriginal();break
      case 'house':pilot.flyHome(s.house&&s.house!==4?0:1);break
      case 'window':pilot.flyHome(s.house===2?3:2);break
      case 'cockpit':pilot.flyHome(s.house===4?0:4);break
      case 'snap':snapshot();break
      case 'immersive':hide(!immersive);break
      case 'full':
        if(document.fullscreenElement)document.exitFullscreen()
        else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>hide(true))
        else hide(true)
        break
    }
  }
  function tick(t,force=false){
    if(!force&&t-stamp<.13)return
    stamp=t
    bells.hear()
    const c=city.camera,pt=c.position
    const heading=bearing(c)
    if(!city.indoor)setBearing(heading,'heading',['北','东北','东','东南','南','西南','西','西北'][Math.round(heading/45)%8]+' '+heading+'°')
    if(!$('#telemetry').hidden){
      const meters=pt.y-city.ground(pt.x,pt.z),speed=Math.abs(s.house?aboard.flight.speed:s.speed)
      write('speed',speed.toFixed(1))
      write('elevation',meters.toFixed(meters<10?1:0))
      $('#speed-bar').style.transform='scaleX('+Math.min(speed/76,1)+')'
      $('#height-bar').style.transform='scaleX('+Math.min(1,Math.max(0,meters/490))+')'
    }
    if(s.tour){seek.value=s.time;$('#time').textContent=clock(s.time)}
    const near=pilot.doorHint()
    if(lastDoor!==near){
      lastDoor=near;door.hidden=!near
      if(near)door.innerHTML=icon('arch')+'<span>'+(near.guide?'':'进入')+near.name+' · F</span>'
    }
    const dot=$('#dot')
    if(dot){
      const [x,z]=city.indoor?named[s.id].pin:[pt.x,pt.z]
      dot.style.cssText=pos([x,z])+'transform:translate(-50%,-50%) rotate('+heading+'deg)'
    }
  }
  function signal(kind,value){
    if(kind==='lens')aboard.zoom(value)
    if(kind==='change')change()
    if(kind==='message')message(value)
    if(kind==='fade'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
      $('#cut').animate([{opacity:.52},{opacity:0}],{duration:295,easing:'ease-out'})
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-do]')
    if(!b||b.disabled)return
    run(b.dataset.do)
    if(event.detail)b.blur()
  })
  return {run,close,tick,signal,message,hide,photos,busy:()=>photos.active()||!!panel||s.loading,get panel(){return panel}}
}
