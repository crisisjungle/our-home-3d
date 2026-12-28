import R from '@dimforge/rapier3d-compat'
import {city} from './city.js'
import {cameraRig} from './reel.js'
import {pilot} from './pilot.js'
import {controls} from './control.js'
import {aboard} from './aboard.js'
import {hud} from './hud.js'
const $=selector=>document.querySelector(selector)
const params=new URLSearchParams(location.search)
const test=params.has('qa')
const start=$('#start')
function status(n,text){
  $('#loading i').style.width=n+'%';$('#label').textContent=text
}
async function boot(){
  const canvas=$('#city')
  let t=0,last=0,ui
  const [world]=await Promise.all([city(canvas,status,test),R.init()])
  const flight=pilot(world,(...args)=>ui?.signal(...args))
  const home=aboard(world),s=flight.state
  // Resizes and still photos refresh the view without advancing the craft.
  function draw(force=false,dt=0){
    home.render(dt,t,s,force)
    ui.tick(t,force)
  }
  function snapshot(){
    draw()
    canvas.toBlob(blob=>{
      if(!blob)return
      const a=document.createElement('a'),url=URL.createObjectURL(blob)
      a.href=url;a.download='教堂之城-'+s.id+'-'+Date.now()+'.png';a.click()
      setTimeout(()=>URL.revokeObjectURL(url),10000)
    })
  }
  ui=hud(world,flight,home,snapshot)
  controls(canvas,flight,ui,home)
  const resize=()=>{if(ui.photos.active())return ui.photos.layout();world.resize();flight.framing();draw()}
  addEventListener('resize',resize)
  addEventListener('visibilitychange',()=>last=0)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ui.message('画面暂时中断，正在恢复')})
  canvas.addEventListener('webglcontextrestored',()=>{world.reset();resize()})
  function step(dt,force=false){
    if(ui.photos.active())return
    t+=dt
    flight.tick(dt);draw(force,dt)
  }
  function loop(ms){
    if(!document.hidden){
      step(last?Math.min(.075,(ms-last)*.001):0)
      last=ms
    }
    requestAnimationFrame(loop)
  }
  status(90,'点亮花窗与石桥')
  await new Promise(ok=>requestAnimationFrame(ok))
  const cue=/^\d+$/.test(params.get('frame')||'')?await flight.filmFrame(+params.get('frame')):null
  if(cue!=null)t=cue
  else{
    flight.view(params.get('go')||'milan',Number(params.get('view'))||0)
    if(['1','2'].includes(params.get('sky')))flight.changeSky(+params.get('sky'))
    if(params.has('tour'))flight.tour(0)
    if(params.has('inside'))await flight.enter(s.id,Number(params.get('inside'))||0)
    else if(params.has('cockpit'))flight.flyHome(4)
  }
  if(params.has('match'))await ui.photos.show(params.get('match'))
  if(params.has('clean'))ui.hide(true)
  if(!ui.photos.active())draw(true)
  status(100,'准备就绪')
  $('main').hidden=params.has('clean')
  if(test){
    window.europe={world,flight,home,ui,step,draw,cameraRig,get t(){return t},set t(n){t=n}}
    start.hidden=true
  }else{
    requestAnimationFrame(loop)
    requestAnimationFrame(()=>{start.style.opacity=0;start.style.pointerEvents='none';setTimeout(()=>start.hidden=true,490)})
  }
  document.documentElement.dataset.ready='true'
}
boot().catch(e=>{
  console.error(e)
  start.hidden=false;start.style.opacity=1
  $('#label').textContent='无法载入三维场景。请使用支持 WebGL 2 的浏览器打开。'+e.message
  document.documentElement.dataset.ready='error'
})
