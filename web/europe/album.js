// A photographic plate and a live, identically projected WebGL viewport.
// The split line touches neither the scene nor its lighting. For a steady
// comparison the crowd and the water are sampled at a single common time.
import {icon} from './icons.js'
import {named} from './journeys.js'
const $=name=>document.getElementById('proof-'+name)
const pad=n=>String(n).padStart(2,'0')
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const frames=JSON.parse(document.getElementById('surveys').textContent)
const dial=document.getElementById('proof')
const roles={d2_3:'nome',m6_4:'nome',d2_10:'nome',m6_1:'nome',f161:'francis',f43:'francis',ks85L:'salvator',ks83L:'salvator',sv143L:'salvator',sv35L:'salvator'}
export function album(city,pilot,message,repaint){
  const {camera,renderer}=city,canvas=renderer.domElement
  const edge=$('edge'),port=$('port'),slider=$('toggle'),photo=$('photo'),picker=$('choose')
  const active=()=>!dial.hidden
  const buttons=[...slider.querySelectorAll('button')]
  let split=50,current=null,busy=false,drag=null,last=null
  // Only the documentary view restores Prague across the river.
  // Preserve the visitor's choice on close, including direct plate links.
  let restoreCity=false
  function releaseCity(){
    if(restoreCity)city.setOriginal(false)
    restoreCity=false
  }
  let group
  for(const q of frames){
    if(group?.dataset.place!==q.id){
      group=document.createElement('optgroup')
      group.dataset.place=q.id;group.label=named[q.id].name
      picker.append(group)
    }
    group.append(new Option(q.title,q.key))
  }
  $('prev').innerHTML=icon('prev');$('next').innerHTML=icon('next')
  $('detail').insertAdjacentHTML('afterbegin',icon('book'))
  $('explore').insertAdjacentHTML('beforeend',icon('next'))
  edge.innerHTML=icon('prev')+icon('next')
  function setSplit(x){
    split=clamp(x,0,100)
    const px=port.clientWidth*split/100
    port.style.setProperty('--split',split+'%')
    $('left').hidden=px<84;$('right').hidden=px>port.clientWidth-84
    edge.setAttribute('aria-valuenow',Math.round(split))
    edge.setAttribute('aria-valuetext','实拍 '+Math.round(split)+'%')
    for(const b of buttons){
      const u=+b.dataset.mix
      b.setAttribute('aria-pressed',String(u===50?split>0&&split<100:u===split))
    }
  }
  function details(visible){
    $('detail').setAttribute('aria-expanded',String(visible))
    $('sheet').hidden=!visible
  }
  function layout(){
    if(!current||!active()||busy)return
    const [w,h]=current.frame,b=$('space').getBoundingClientRect()
    const scale=Math.min(b.width/w,b.height/h)
    const width=Math.max(2,Math.round(w*scale)),height=Math.max(2,Math.round(h*scale))
    const left=Math.round(b.left+.5*(b.width-width)),top=Math.round(b.top+.5*(b.height-height))
    for(const el of [canvas,port]){
      el.style.width=width+'px';el.style.height=height+'px'
      el.style.left=left+'px';el.style.top=top+'px'
    }
    // Preserve the original pixel aspect and principal point even when
    // the small display viewport rounds to a different aspect ratio.
    city.resize(w,h,Math.min(1.5,Math.max(1,scale),Math.sqrt(2600000/(w*h))))
    camera.userData.plateNear=current.nearClip||0
    camera.userData.proofKey=current.key
    camera.userData.cylinder=current.camera?.cylinder
    camera.setViewOffset(w,h,(current.hShift||0)*w*.5,(current.shift||0)*h*.5,w,h)
    camera.fov=current.fov
    camera.updateProjectionMatrix()
    city.reset()
    repaint(current.visitorTime??6.73)
    setSplit(split)
  }
  function close(){
    if(!active()||busy)return
    releaseCity()
    dial.hidden=true
    document.body.classList.remove('on-plate')
    details(false)
    for(const prop of ['width','height','left','top'])canvas.style.removeProperty(prop)
    camera.clearViewOffset()
    city.indoor?.setLegacyWest?.(false)
    camera.userData.plateNear=0
    delete camera.userData.proofKey
    delete camera.userData.cylinder
    city.resize()
    // Long lens plates may look through a neighbouring district. Return
    // to the regular stop before restoring the walking clipping range.
    if(current?.nearClip||current?.returnToView){
      // A survey camera can stand where choir stalls or a crowd barrier
      // now block walking. Keep the room and go to its clear visitor stop.
      if(current.indoor)pilot.roomView(current.index)
      else pilot.view(current.id,current.index)
    }
    pilot.framing();city.reset();pilot.resetMove()
    canvas.focus({preventScroll:true})
    repaint(6.73)
    // The still-plate renderer uses a fixed time. Begin the crossing
    // against the live clock when the user resumes walking.
    city.indoor?.resetMeridian?.()
    photo.removeAttribute('src')
  }
  function candidates(){
    const s=pilot.state,indoors=!!city.indoor
    const list=frames.filter(q=>q.id===s.id||!indoors&&roles[q.key]===s.id)
    const local=list.filter(q=>q.indoor===indoors)
    return local.length?local:list
  }
  function choose(){
    const list=candidates(),s=pilot.state
    const j=city.indoor?s.roomView:s.view
    if(last&&list.includes(last)&&last.id===s.id&&last.index===j)return last
    const exact=list.find(q=>q.id===s.id&&j===q.index)
    if(exact&&!s.free)return exact
    if(list.length===0)return null
    let best=list[0],min=Infinity
    for(const q of list){
      const a=pilot.surveyEye(q)
      if(!a)continue
      const d=Math.hypot(...a.map((v,i)=>v-camera.position.getComponent(i)))
      if(d<min){min=d;best=q}
    }
    return best
  }
  async function show(key){
    if(busy)return
    const q=key?frames.find(x=>x.key===key):choose()
    if(!q){message('这里还没有对应实拍，可按 I 查看参考图纸');return}
    releaseCity()
    message('')
    busy=true;details(false);drag=null
    delete camera.userData.proofKey
    city.indoor?.setLegacyWest?.(false)
    pilot.stop();pilot.resetMove()
    const n=frames.indexOf(q)
    dial.hidden=false
    dial.setAttribute('aria-busy','true')
    document.body.classList.add('on-plate')
    $('label').textContent=q.title
    $('count').textContent=pad(n+1)+' / '+frames.length+'　'+named[q.id].name
    $('tip').textContent=q.read
    $('note').textContent=q.read
    $('diff').textContent=q.stat||'按可辨认的结构估计镜头位置，尚无独立标记点的误差记录。'
    $('author').href=q.source
    $('author').textContent=q.author+' · 查看原片 ↗'
    $('terms').href=q.terms
    $('terms').textContent=q.license
    photo.alt='实拍 · '+q.title
    photo.src='data:image/webp;base64,'+document.getElementById('frame-'+q.key).textContent
    picker.value=q.key
    picker.disabled=true
    $('prev').disabled=$('next').disabled=$('explore').disabled=true
    try{
      await Promise.all([photo.decode(),pilot.observe(q)])
      city.indoor?.setLegacyWest?.(q.key==='vitWest')
      if(q.pragueOnly&&!city.original){
        restoreCity=true
        city.setOriginal(true)
      }
      current=last=q
      split=50
      busy=false;dial.setAttribute('aria-busy','false');layout()
    }catch(error){
      busy=false;close()
      message('这张实拍未载入，请选择其他地点')
      console.error(error)
    }finally{
      dial.setAttribute('aria-busy','false')
      picker.disabled=false
      $('prev').disabled=$('next').disabled=$('explore').disabled=false
    }
  }
  function move(dir){return show(frames[(frames.indexOf(current)+dir+frames.length)%frames.length].key)}
  const point=e=>{
    const b=port.getBoundingClientRect()
    setSplit((e.clientX-b.left)/b.width*100)
  }
  port.onpointerdown=e=>{
    if(e.button!==0||busy)return
    e.preventDefault();details(false)
    drag=e.pointerId;port.setPointerCapture(drag)
    point(e)
  }
  port.onpointermove=e=>{if(drag===e.pointerId)point(e)}
  port.onlostpointercapture=()=>{drag=null}
  for(const b of buttons)b.onclick=()=>setSplit(+b.dataset.mix)
  picker.onchange=()=>show(picker.value)
  $('detail').onclick=()=>details($('sheet').hidden)
  $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
  $('explore').onclick=close
  function command(action){
    if(busy)return
    if(action==='escape'&&!$('sheet').hidden)details(false)
    else if(action==='photos'||action==='escape')close()
    else if(action==='back'||action==='forward')move(action==='back'?-1:1)
  }
  dial.addEventListener('keydown',e=>{
    if(e.target===picker||busy)return
    const value={ArrowLeft:split-2,ArrowRight:split+2,Home:0,End:100}[e.code]
    if(value!=null){e.preventDefault();setSplit(value)}
  })
  return {active,command,layout,show,frames,get current(){return current},candidates}
}
