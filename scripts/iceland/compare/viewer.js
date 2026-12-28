// No server or external code. Only explicit credit links access the network.
'use strict'
const $=id=>document.getElementById(id)
const {views,clips,home,index:catalog,count}=JSON.parse($('data').textContent)
const slider=$('comparison'),stage=$('stage'),rail=$('rail'),video=$('video')
const stamps=['实拍','原版','新版','新版 · 秋暮'],colors=['#ffd48b','#accde5','#cfe696','#cfe696']
const pad=i=>String(i).padStart(2,'0')
const duration=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
const chapters=$('chapters')
chapters.onchange=()=>{
  if(chapters.value==='')return
  video.currentTime=Number(chapters.value)
}
video.addEventListener('timeupdate',()=>{
  if(!movie||chapters.hidden||document.activeElement===chapters)return
  const marks=list[pos].chapters
  chapters.selectedIndex=1+marks.findLastIndex(([at])=>at<=video.currentTime+.01)
})
const selected=(button,yes)=>button.setAttribute('aria-pressed',String(yes))
$('sourceLink').href=$('more').href=catalog
$('play').href=home
$('tally').textContent=views.length+' 个机位　/　'+clips.length+' 段录屏　/　'+count+' 项资料'
$('stills').querySelector('small').textContent=views.length
$('movies').querySelector('small').textContent=clips.length
let movie=false,filter='全部',mode='real',list=views,pos=0,cut=46,drag=null
const previous=[null,null]
function text(parent,tag,content){
  const child=document.createElement(tag)
  child.textContent=content
  parent.appendChild(child)
  return child
}
function link(parent,content,url){
  if(!url)return text(parent,'span',content)
  const a=text(parent,'a',content)
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  return a
}
function resize(){
  if(slider.hidden)return
  const {w,h}=list[pos]
  const full=document.fullscreenElement===stage||stage.classList.contains('large')
  const height=full?stage.clientHeight:Math.max(innerWidth<650?197:310,innerHeight*.67)
  const width=Math.min(stage.clientWidth,height*w/h)
  slider.style.width=width+'px'
  slider.style.height=width*h/w+'px'
}
new ResizeObserver(resize).observe(stage)
window.addEventListener('resize',resize)
function split(value){
  cut=Math.max(0,Math.min(100,value))
  slider.style.setProperty('--cut',cut+'%')
  slider.setAttribute('aria-valuenow',Math.round(cut))
  $('labelL').style.opacity=cut<22?'0':'1'
  $('labelR').style.opacity=cut>75?'0':'1'
}
function slide(event){
  const rect=slider.getBoundingClientRect()
  split((event.clientX-rect.left)*100/rect.width)
}
slider.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag=e.pointerId;slider.setPointerCapture(drag)
  slide(e)
}
slider.onpointermove=e=>{if(e.pointerId===drag)slide(e)}
slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=()=>{drag=null}
slider.onkeydown=e=>{
  const key={ArrowLeft:cut-3,ArrowRight:cut+3,ArrowDown:cut-10,ArrowUp:cut+10,Home:0,End:100}
  if(key[e.key]!=null){e.stopPropagation();e.preventDefault();split(key[e.key])}
}
function stamp(index){
  const current=list[pos]
  if(index>=2&&current.lights)return '新版 · '+current.lights[index-2]
  return index===2&&(current.frames?.length===4||current.flow)?'新版 · '+(current.flow||'白昼'):stamps[index]
}
function badge(node,index){
  node.textContent=stamp(index)
  node.style.setProperty('--marker',colors[index])
}
function paint(){
  const current=list[pos]
  const {title,frames}=current
  const left=mode==='old'?1:0
  const right=frames?.length===4?Number($('light').value):2
  $('pair').hidden=movie
  $('filmTitle').hidden=!movie||!chapters.hidden
  $('season').hidden=movie||frames.length!==4
  for(const b of $('pair').children)selected(b,b.dataset.mode===mode)
  slider.hidden=movie||mode==='all'
  $('trio').hidden=movie||mode!=='all'
  video.hidden=!movie
  $('trio').replaceChildren()
  if(movie){
    if(video.getAttribute('src')!==current.url)video.src=current.url
    $('hint').textContent='点击播放，可用播放器全屏查看'
    $('position').textContent=current.w+' × '+current.h+'  /  '+duration(current.seconds)
    return
  }
  if(mode==='all'){
    for(const i of [0,1,right]){
      const button=text($('trio'),'button','')
      const img=new Image()
      img.src=frames[i];img.alt=title+' · '+stamp(i);button.appendChild(img)
      const label=text(button,'span','')
      label.className='stamp';badge(label,i)
      button.onclick=()=>{
        const enlarged=document.fullscreenElement===stage||stage.classList.contains('large')
        mode=i===1?'old':'real'
        paint();split(i>=2?0:100)
        if(!enlarged)slider.focus({preventScroll:true})
      }
    }
    $('hint').textContent='点击任意一张放大，拖动分界线比较'
  }else{
    $('left').src=frames[left];$('right').src=frames[right]
    $('left').alt=title+' · '+stamp(left);$('right').alt=title+' · '+stamp(right)
    badge($('labelL'),left);badge($('labelR'),right)
    slider.setAttribute('aria-label',$('labelL').textContent+'和'+$('labelR').textContent+'的分界线')
    $('hint').textContent='拖动分界线对照，点两侧边缘看全图'
    split(cut)
  }
  const [e,n,h]=current.location
  $('position').textContent='E '+e+'   N '+n+'   H '+h+' m'
  resize()
}
function show(n,scroll=false){
  video.pause()
  pos=(n+list.length)%list.length
  const current=list[pos]
  if(cut<2||cut>98)cut=46
  previous[Number(movie)]={filter,key:current.key}
  for(const [i,b] of Array.from(rail.children).entries())b.setAttribute('aria-current',String(i===pos))
  const b=rail.children[pos]
  if(b){
    const area=rail.getBoundingClientRect(),rect=b.getBoundingClientRect()
    if(rect.top<area.top||rect.bottom>area.bottom)rail.scrollTop+=rect.top-area.top-rail.clientHeight*.4
  }
  $('title').textContent=current.title
  $('caption').textContent=current.caption
  if(!movie&&current.frames.length===4){
    const [original,seasonal]=current.lights||['白昼','秋暮']
    const choice=$('light')
    choice.options[0].textContent=seasonal
    choice.options[1].textContent=original
    choice.value=mode==='real'?'3':'2'
  }
  chapters.hidden=!movie||!current.chapters?.length
  chapters.replaceChildren()
  if(!chapters.hidden){
    const start=new Option('选择片段','')
    start.disabled=true
    chapters.add(start)
    for(const [at,name] of current.chapters)chapters.add(new Option(duration(at)+'　'+name,at))
    chapters.selectedIndex=0
  }
  $('order').textContent=pad(pos+1)+' / '+pad(list.length)
  const line=$('credit')
  line.replaceChildren()
  if(movie){
    link(line,'单独打开录屏 ↗',current.url)
    if(current.source)link(line,current.author+' · '+current.id+' ↗',current.source)
  }else{
    link(line,current.author+' · '+current.id+' ↗',current.url)
    link(line,current.license,current.lic)
    if(current.license.includes('BY-SA'))text(line,'span','原图经裁切、配准和缩放，衍生图沿用相同许可。')
  }
  paint()
  history.replaceState(null,'','#'+current.key)
  if(scroll&&innerWidth<=920&&!stage.classList.contains('large'))$('pair').parentElement.scrollIntoView({block:'start'})
}
function tabs(name,findKey){
  filter=name
  const data=movie?clips:views
  list=data.filter(v=>filter==='全部'||v.type===filter)
  $('categories').replaceChildren()
  for(const k of new Set(['全部',...data.map(v=>v.type)])){
    const b=text($('categories'),'button',k)
    selected(b,k===filter);b.onclick=()=>tabs(k)
  }
  rail.replaceChildren()
  list.forEach((v,i)=>{
    const b=text(rail,'button','')
    const img=new Image()
    img.src=v.thumb;img.alt='';b.appendChild(img)
    const name=text(b,'span','')
    text(name,'small',v.type+'　'+(movie?duration(v.seconds):pad(i+1)))
    name.append(v.title)
    b.onclick=()=>show(i,true)
  })
  show(Math.max(0,list.findIndex(v=>v.key===findKey)))
}
function setKind(value,key){
  movie=value
  selected($('movies'),movie)
  selected($('stills'),!movie)
  const last=previous[Number(movie)]
  tabs(last?.filter||'全部',key||last?.key)
}
$('pair').onclick=e=>{
  if(e.target.dataset.mode){
    mode=e.target.dataset.mode
    if(cut<2||cut>98)cut=46
    if(list[pos].frames.length===4)$('light').value=mode==='real'?'3':'2'
    paint()
  }
}
$('light').onchange=paint
$('stills').onclick=()=>setKind(false)
$('movies').onclick=()=>setKind(true)
$('prev').onclick=()=>show(pos-1)
$('next').onclick=()=>show(pos+1)
async function toggleFull(){
  if(document.fullscreenElement===stage)return document.exitFullscreen()
  if(!stage.classList.contains('large')&&stage.requestFullscreen){
    try{await stage.requestFullscreen();return}catch{}
  }
  const expanded=stage.classList.toggle('large')
  document.body.style.overflow=expanded?'hidden':''
  resize()
}
$('full').onclick=$('close').onclick=toggleFull
document.addEventListener('fullscreenchange',resize)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&stage.classList.contains('large'))return toggleFull()
  if(e.altKey||e.ctrlKey||e.metaKey||['VIDEO','SELECT','INPUT'].includes(e.target.tagName))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();show(pos+(e.key==='ArrowLeft'?-1:1))
  }
})
const key=location.hash.slice(1)
setKind(clips.some(v=>v.key===key),key)
