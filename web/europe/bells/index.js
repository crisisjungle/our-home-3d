// These are two finite field recordings. Start on an explicit gesture only.
// Keep the selected tower fixed in world space. The muffling and stereo
// direction are a listening aid, not an acoustic survey of the churches.
import vitus from './vitus.mp3'
import giotto from './fiore.mp3'
import {named} from '../journeys.js'

const recordings={
  castle:{label:'圣维特大教堂',src:vitus,at:[-768.3,147,-458.3]},
  fiore:{label:'乔托钟楼',src:giotto,at:[427.1,79,-480.4]}
}
export function belfries(city,state,button,notice){
  let context,token=0,current=null
  const buffers=new Map()
  const updateButton=()=>{
    const label=current?'停止聆听 · '+current.label:'听钟声 · N'
    button.title=label
    button.setAttribute('aria-label',label)
    button.setAttribute('aria-pressed',String(!!current))
  }
  updateButton()
  function hear(){
    if(!current?.gain||document.hidden)return
    const {gain,low,pan,at}=current,{camera,indoor}=city
    // Interior cameras are in a local coordinate frame. The bell tower
    // is above street level, outside the enclosing walls.
    const base=city.byId[indoor?.id]
    const [x,z]=indoor?(base?[base.x,base.z]:named[indoor.id].pin):[camera.position.x,camera.position.z]
    const dx=at[0]-x,dz=at[2]-z,distance=Math.hypot(dx,dz,at[1]-(indoor?10:camera.position.y))
    const m=camera.matrixWorld.elements
    const p=indoor?0:Math.max(-.78,Math.min(.78,(dx*m[0]+dz*m[2])/Math.max(distance,70)*.8))
    const filter=indoor?1580:Math.max(2700,14560-13*distance)
    const volume=(indoor?.55:state.house>=2?.63:.84)/Math.sqrt(1+(distance/407)**2)
    const now=context.currentTime
    gain.gain.setTargetAtTime(volume,now,.228)
    low.frequency.setTargetAtTime(filter,now,.27)
    pan.pan.setTargetAtTime(p,now,.12)
  }
  function stop(instant=false){
    token++
    if(current?.source){
      const {gain,source}=current,now=context.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0,now,.045)
      source.stop(now+(instant?0:.23))
    }
    current=null
    updateButton()
  }
  async function play(which){
    const last=current
    stop()
    if(last&&(!which||last.which===which))return
    const id=which||(!city.original&&['fiore','agnese','loreto','nome'].includes(state.id)?'fiore':'castle')
    const row=recordings[id],mark=token
    current={...row,which:id}
    updateButton()
    try{
      context??=new AudioContext()
      await context.resume()
      if(!buffers.has(id))buffers.set(id,context.decodeAudioData(row.src.slice().buffer))
      const buffer=await buffers.get(id)
      if(mark!==token||document.hidden)return
      const source=context.createBufferSource(),low=context.createBiquadFilter()
      const pan=context.createStereoPanner(),gain=context.createGain()
      gain.gain.value=0
      low.type='lowpass';low.Q.value=-1.6
      source.buffer=buffer
      source.connect(low).connect(pan).connect(gain).connect(context.destination)
      Object.assign(current,{source,low,pan,gain})
      source.onended=()=>{
        source.disconnect();low.disconnect();pan.disconnect();gain.disconnect()
        if(mark===token){current=null;updateButton()}
      }
      source.start()
      hear()
      notice('实地录音 · '+row.label+(id==='castle'?'，2012 年复活节':'，2025 年 1 月'))
    }catch{
      buffers.delete(id)
      if(mark===token){stop(true);notice('当前浏览器无法播放钟声')}
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(true)})
  return {hear,play}
}
