// The offshore world and the apartment have independent renderers in the
// same offline file. Warm the sea during the descent. While docked, the
// inactive renderer has no animation loop, input focus or running audio.
export const fromFlight=window.parent!==window&&
  (document.body.hasAttribute('data-landing')||new URLSearchParams(location.search).get('route')==='landing')
const origin=/^https?:/.test(location.origin)?location.origin:'*'
const channel='cottage'
const commands=['KeyW','KeyA','KeyS','KeyD','Space','KeyC','ShiftLeft','ShiftRight']
export function flightKeys(held){
  return commands.filter(k=>held.has(k))
}
export function signalFlight(status,data){
  if(fromFlight)window.parent.postMessage({channel,status,data},origin)
}
export function receiveFlight(onEntry){
  if(!fromFlight)return
  addEventListener('message',e=>{
    if(e.source!==window.parent||e.data?.channel!==channel)return
    if(e.data.status==='entry')onEntry(e.data.data)
  })
}

export function board(onExit,failed){
  // Reuse just the bundled sea entry. Parsing the apartment, flight and
  // landscape data again mid-descent can cost several consecutive frames.
  const code=document.getElementById('ocean-app').textContent
  const html=new Blob(['<!doctype html><html lang="zh-CN"><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<style>body{margin:0;overflow:hidden;overscroll-behavior:none}</style>',
    '<body data-landing><script>',code,'</script></body></html>'],{type:'text/html'})
  const url=URL.createObjectURL(html)
  const shell=document.createElement('dialog')
  shell.inert=true
  shell.id='boarding-sea';shell.setAttribute('aria-label','潜水小屋')
  shell.innerHTML='<iframe title="潜水小屋" allow="fullscreen; autoplay" tabindex="0"></iframe>'
  const frame=shell.querySelector('iframe')
  let ready=false
  function dispose(){
    clearTimeout(timer);removeEventListener('message',message)
    if(shell.open)shell.close()
    shell.remove()
    URL.revokeObjectURL(url)
  }
  function fail(){
    const active=shell.open
    dispose()
    if(active)onExit()
    failed()
  }
  function message(event){
    if(event.source!==frame.contentWindow||event.data?.channel!==channel)return
    const {status,data}=event.data
    if(status==='ready'){clearTimeout(timer);ready=true}
    // Do not reveal the previous waterline while the new first frame is
    // still in the message queue. The child confirms its pose after draw.
    if(status==='aboard'&&shell.open)frame.classList.add('ready')
    if(status==='surface'&&shell.open){
      frame.classList.remove('ready')
      shell.close()
      shell.inert=true
      onExit(data)
    }
    if(status==='failed')fail()
  }
  function enter(data){
    if(!ready||shell.open)return false
    shell.inert=false
    shell.showModal();frame.focus()
    const transfer=data.sky?.faces.map(face=>face.buffer)??[]
    frame.contentWindow.postMessage({channel,status:'entry',data},origin,transfer)
    return true
  }
  const timer=setTimeout(fail,30000)
  shell.oncancel=e=>{e.preventDefault();frame.focus()}
  addEventListener('message',message)
  frame.src=url+(location.hash==='#qa'?'#ocean-qa':'#ocean')
  document.body.append(shell)
  return {enter,dispose,get ready(){return ready},get active(){return shell.open}}
}
