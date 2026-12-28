// Touch and keyboard both apply forces to the active swimmer. Looking around
// during a depth transfer disengages camera guidance, not the depth order.
export function bindHelm({$,press},pilot,state){
  const {actions,manual,pin,hasModal,studying,glide}=state
  const canvas=$('#world'),pad=$('#pad'),thumb=$('#pad b')
  const {keys,joy}=pilot
  const pointers=new Map(),touched=new Set()
  const controls=new Set(['KeyW','KeyS','KeyA','KeyD','Space','KeyC','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'])
  const shortcuts={
    KeyL:'lamp',KeyH:'hide',KeyG:'map',KeyM:'sound',KeyF:'view',KeyB:'species',KeyX:'air',
    KeyR:'go',KeyV:'film',KeyI:'inspect',KeyZ:'hide',KeyK:'reset',KeyJ:'depthTrip',
    KeyP:'freeze',KeyO:'photo',Period:'frame',Comma:'prior',PageUp:'prev',PageDown:'next',
    Equal:'in',Minus:'out'
  }
  function reset(){
    pointers.clear();touched.clear();pilot.clear(true);thumb.style.transform=''
    for(const id of ['#up','#down','#dash','#boost'])press($(id),false)
  }
  addEventListener('blur',reset)
  addEventListener('visibilitychange',reset)
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(hasModal()){
      if(e.composedPath()[0]?.tagName==='INPUT')return
      const open=$('dialog[open]')
      if(!e.repeat&&((e.code==='KeyG'&&open.id==='atlas')||(e.code==='KeyB'&&open.id==='forms'))){
        e.preventDefault();open.close()
      }
      return
    }
    if(e.code==='Escape'){
      e.preventDefault()
      if(e.repeat)return
      if(state.mode!=='sea')actions.skip()
      else if(studying())actions.closeFilm()
      else if(state.quiet)actions.show()
      else if(pilot.index>=0)actions.leave()
      else actions.safe()
      return
    }
    const active=e.composedPath()[0]
    if(active?.tagName==='SELECT')return
    if(active?.tagName==='INPUT'&&/^(Arrow|Page|Home|End)/.test(e.code))return
    if(controls.has(e.code)){
      e.preventDefault()
      if(e.code.startsWith('Arrow'))glide.look()
      else if(e.code.startsWith('Shift'))press($('#boost'),true)
      else{
        manual(e.code)
        if(!e.repeat&&['Space','KeyC','KeyE','KeyQ'].includes(e.code))pilot.stroke(e.code)
      }
      keys.add(e.code)
      return
    }
    if(e.repeat)return
    const action=shortcuts[e.code]
    if(!action||state.mode==='ship'&&!['reset','in','out','photo','view'].includes(action))return
    e.preventDefault();actions[action]()
  })
  addEventListener('keyup',e=>{
    keys.delete(e.code)
    if(e.code.startsWith('Shift'))press($('#boost'),false)
  })
  const spread=()=>{
    const [a,b]=pointers.values()
    return Math.max(12,Math.hypot(b.x-a.x,b.y-a.y))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,distance:0})
    if(pointers.size>1)for(const a of pointers.values())a.distance=20
  }
  canvas.onpointermove=e=>{
    const a=pointers.get(e.pointerId)
    if(!a)return
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    const prev=pointers.size===2?spread():0
    a.distance+=Math.abs(dx)+Math.abs(dy)
    a.x=e.clientX;a.y=e.clientY
    if(a.distance<3)return
    if(prev)pilot.adjust(spread()/prev)
    else{glide.look();pilot.drag(dx,dy)}
  }
  canvas.onpointerup=e=>{
    if(pointers.get(e.pointerId)?.distance<5)pin(e)
    pointers.delete(e.pointerId)
  }
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  canvas.onwheel=e=>{
    e.preventDefault()
    if(!['sea','ship'].includes(state.mode))return
    pilot.adjust(Math.exp(Math.max(-.45,Math.min(.45,-e.deltaY*.0019))))
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
  pad.onpointermove=e=>{
    if(!pad.hasPointerCapture(e.pointerId))return
    manual()
    const r=pad.getBoundingClientRect()
    joy.set(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2).divideScalar(.34*r.width).clampLength(0,1)
    thumb.style.transform='translate('+joy.x*r.width*.28+'px,'+joy.y*r.width*.28+'px)'
  }
  pad.onlostpointercapture=()=>{joy.setScalar(0);thumb.style.transform=''}
  for(const [id,key] of [['#up','Space'],['#down','KeyC'],['#dash','Boost'],['#boost','Boost']]){
    const button=$(id)
    button.onpointerdown=e=>{
      button.setPointerCapture(e.pointerId)
      if(key!=='Boost'){manual(key);pilot.stroke(key)}
      keys.add(key);touched.add(key);press(button,true)
    }
    button.onlostpointercapture=()=>{keys.delete(key);touched.delete(key);press(button,false)}
  }
  // A touch ends with its originating surface. Transferring it as a
  // physical key would leave the craft climbing forever after release.
  return {reset,keyboard:()=>new Set([...keys].filter(key=>!touched.has(key)))}
}

