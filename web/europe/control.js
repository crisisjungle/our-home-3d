import {yoke} from '../airship/flightdeck.js'

// Keyboard, precise trackpads and two independent touch surfaces all drive
// the same controller. Losing focus always stops held keys and thumbsticks.
export function controls(canvas,pilot,actions,home){
  const {input}=pilot,touches=new Map()
  const grip=input.grip=yoke(home,()=>pilot.state.house===4&&!actions.busy())
  function pinch(){
    const [a,b]=touches.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==2)return
    if(actions.close())return
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
    if(grip.begin(e))return
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button})
    canvas.classList.add('drag')
  })
  canvas.addEventListener('pointermove',e=>{
    if(grip.move(e))return
    const a=touches.get(e.pointerId)
    if(!a)return
    const scale=touches.size===2?pinch():1
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    a.x=e.clientX;a.y=e.clientY
    if(touches.size===2)pilot.zoom(limitPinch(scale/Math.max(pinch(),1)))
    else if(touches.size===1){
      const sign=a.button===2?1:-1
      pilot.turn(sign*dx/innerHeight,sign*dy/innerHeight)
    }
  })
  function release(e){
    if(grip.release(e))return
    touches.delete(e.pointerId)
    if(!touches.size)canvas.classList.remove('drag')
  }
  canvas.addEventListener('pointerup',release);canvas.addEventListener('lostpointercapture',release)
  canvas.addEventListener('pointercancel',release);canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(actions.busy())return
    const amount=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1)
    pilot.zoom(Math.exp(Math.min(.21,Math.max(-.21,amount*(e.ctrlKey?.009:.0017)))))
  },{passive:false})
  const keys={KeyM:'map',KeyR:'photos',KeyI:'info',KeyF:'enter',KeyG:'land',KeyP:'tour',KeyH:'immersive',KeyV:'house',KeyK:'window',KeyL:'cockpit',
    KeyT:'time',KeyN:'bells',KeyB:'original',KeyJ:'art',BracketLeft:'back',BracketRight:'forward',KeyX:'snap',Slash:'keys',
    Digit1:'day',Digit2:'sunset',Digit3:'night'}
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)actions.run('escape');return}
    if(e.target.matches('input,textarea,select'))return
    if(e.code==='Space'&&e.target.matches('button:focus-visible'))return
    const command=keys[e.code]
    if(command){e.preventDefault();if(!e.repeat)actions.run(command);return}
    if(actions.busy())return
    if(/^(Key[WASDEQC]|Arrow(Right|Down|Up|Left)|Shift(Left|Right)|Space)$/.test(e.code)){
      e.preventDefault();input.keys.add(e.code)
    }
  })
  window.addEventListener('keyup',e=>input.keys.delete(e.code))
  const pad=document.querySelector('#stick'),handle=pad.firstElementChild
  function stick(e){
    const box=pad.getBoundingClientRect()
    const x=(e.clientX-box.left-box.width/2)/(box.width*.34),z=(e.clientY-box.top-box.height/2)/(box.height*.34)
    const scale=1/Math.max(1,Math.hypot(x,z))
    input.z=-z*scale;input.x=x*scale
    handle.style.transform='translate('+input.x*26+'px,'+(-input.z)*26+'px)'
  }
  function clearStick(){
    input.z=input.x=0;handle.style.transform=''
  }
  pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);stick(e)})
  pad.addEventListener('pointermove',e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)})
  pad.addEventListener('lostpointercapture',clearStick)
  for(const el of document.querySelectorAll('[data-lift]')){
    el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);input.y=Number(el.dataset.lift)})
    el.addEventListener('lostpointercapture',()=>input.y=0)
  }
  window.addEventListener('blur',()=>{pilot.resetMove();clearStick();touches.clear();canvas.classList.remove('drag')})
  document.addEventListener('visibilitychange',()=>pilot.resetMove())
}
function limitPinch(k){return Math.max(.76,Math.min(1.32,k))}
