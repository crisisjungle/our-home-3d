import {MathUtils} from 'three'
import song from './amsnp.mp3'

// The hydrophone recording is a brief encounter, with quiet gaps between calls.
export function soundscape(withRecording=true){
  if(!withRecording)return crossing()
  let ctx,gain,filter,clip,next=0,enabled=false
  async function toggle(){
    if(!ctx){
      ctx=new AudioContext()
      gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)
      filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=270;filter.connect(gain)
      let seed=7
      const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),a=noise.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=(seed=seed*16807%2147483647)/1073741824-1
      const current=ctx.createBufferSource();current.buffer=noise;current.loop=true;current.connect(filter);current.start()
      for(const hz of [51.9,52.07,77.8]){
        const wave=ctx.createOscillator(),level=ctx.createGain()
        wave.frequency.value=hz;level.gain.value=.048
        wave.connect(level).connect(gain);wave.start()
      }
      if(withRecording){
        const bytes=Uint8Array.from(atob(song.split(',')[1]),c=>c.charCodeAt(0))
        ctx.decodeAudioData(bytes.buffer).then(value=>clip=value)
      }
    }
    enabled=!enabled
    if(enabled)await ctx.resume()
    else await ctx.suspend()
    return enabled
  }
  function tick(day){
    if(!ctx||!enabled)return
    const t=ctx.currentTime
    filter.frequency.setTargetAtTime(120+day*330,t,.4)
    gain.gain.setTargetAtTime(document.hidden?0:.39,t,.4)
    if(day>.6&&clip&&t>next){
      const whale=ctx.createBufferSource(),envelope=ctx.createGain()
      whale.buffer=clip;whale.connect(envelope).connect(gain)
      envelope.gain.setValueAtTime(0,t);envelope.gain.linearRampToValueAtTime(.9,t+.45)
      envelope.gain.setValueAtTime(.9,t+clip.duration-1);envelope.gain.linearRampToValueAtTime(0,t+clip.duration)
      whale.start();next=t+29
    }
  }
  document.addEventListener('visibilitychange',()=>{if(enabled)document.hidden?ctx.suspend():ctx.resume()})
  return {toggle,tick}
}

// One loop of gently modulated stereo noise. The voices read different
// sections at slightly different rates, keeping the swell out of phase.
function swell(ctx){
  // A fixed bandwidth keeps the energy below 2 kHz consistent across
  // output sample rates, and bounds the shared buffer at about 1.7 MB.
  const noise=ctx.createBuffer(2,24000*9,24000)
  const left=noise.getChannelData(0),right=noise.getChannelData(1)
  let seed=691
  const random=()=>(seed=seed*16807%2147483647)/1073741824-1
  for(let i=0;i<noise.length;i++){
    const a=i*(2*Math.PI/noise.length)
    const tide=.85+.116*Math.sin(a)+.068*Math.sin(3*a+.6)
    const common=.72*random()
    left[i]=tide*(common+.28*random())
    right[i]=tide*(common+.28*random())
  }
  return noise
}

function current(ctx,noise,master,offset,rate,cut){
  const source=ctx.createBufferSource(),level=ctx.createGain()
  const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter()
  source.buffer=noise;source.loop=true;source.playbackRate.value=rate
  high.type='highpass';high.frequency.value=cut
  low.type='lowpass';low.frequency.value=cut*3
  high.Q.value=low.Q.value=-3
  level.gain.value=0
  source.connect(high).connect(low).connect(level).connect(master)
  source.start(0,offset)
  let hz=0,volume=0
  return (t,frequency,amount)=>{
    if(Math.abs(frequency-hz)>1){
      low.frequency.setTargetAtTime(frequency,t,.16)
      hz=frequency
    }
    if(Math.abs(amount-volume)>.0004||(!amount&&volume)){
      level.gain.setTargetAtTime(amount,t,amount>volume?.083:.23)
      volume=amount
    }
  }
}

// A low, short displacement pulse followed by a longer breaking sheet.
// An ascent sheds water sooner and more quietly than a diving whale.
export function contactSound(ctx,master,noise,{radius,speed,kind},time=ctx.currentTime){
  const power=Math.min(1,Math.sqrt(radius/1.24)*speed/12)
  if(power<.043)return
  const entry=kind==='entry',span=Math.min(1,Math.sqrt(radius/1.13))
  function burst(at,cut,amount,attack,duration){
    const wave=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
    wave.buffer=noise;wave.playbackRate.value=1.32-.49*span
    filter.type='lowpass';filter.Q.value=-2
    filter.frequency.setValueAtTime(cut,at)
    filter.frequency.exponentialRampToValueAtTime(.21*cut,at+duration)
    const envelope=level.gain
    envelope.setValueAtTime(0,at)
    envelope.linearRampToValueAtTime(amount*power,at+attack)
    envelope.exponentialRampToValueAtTime(.0001,at+duration)
    wave.connect(filter).connect(level).connect(master)
    wave.start(at,entry?2.5:.31,duration+.02)
  }
  burst(time,203+118*(1-span),entry?1.1:.51,.026,.22+.47*span)
  burst(time+(entry?.084:.025),2850,entry?.72:.37,entry?.19:.082,.37+1.62*span)
  if(entry)burst(time+.29*span,1130,.38,.16,.52+2.07*span)
}

// This winch has no prerecorded timeline. Pitch follows cable speed and
// each pair of catches closes at the same travel as the physical hinge.
function winch(ctx,master,noise){
  const motor=ctx.createOscillator(),gain=ctx.createGain()
  const air=current(ctx,noise,master,4.82,.76,390)
  motor.type='triangle';gain.gain.value=0
  motor.connect(gain).connect(master);motor.start()
  let previous=null,level=0,lastClick=-1
  function latch(t,up){
    const note=ctx.createOscillator(),envelope=ctx.createGain()
    note.frequency.setValueAtTime(up?510:359,t)
    note.frequency.exponentialRampToValueAtTime(up?149:114,t+.067)
    envelope.gain.setValueAtTime(0,t)
    envelope.gain.linearRampToValueAtTime(.066,t+.006)
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.107)
    note.connect(envelope).connect(master)
    note.start(t);note.stop(t+.11)
    const click=ctx.createBufferSource(),band=ctx.createBiquadFilter(),tap=ctx.createGain()
    click.buffer=noise;band.type='bandpass';band.frequency.value=up?2370:1580
    tap.gain.setValueAtTime(0,t)
    tap.gain.linearRampToValueAtTime(.28,t+.004)
    tap.gain.exponentialRampToValueAtTime(.0001,t+.084)
    click.connect(band).connect(tap).connect(master);click.start(t,2.17,.086)
  }
  return (t,stroke,dt)=>{
    const start=previous
    previous=stroke
    const moving=dt>0&&dt<.28&&stroke!=null&&start!=null
    const speed=moving?(stroke-start)/dt:0
    const power=MathUtils.smoothstep(Math.abs(speed),.63,7.8)*(1-MathUtils.smoothstep(stroke??10,4.8,6))
    if(power||level){
      motor.frequency.setTargetAtTime(81+power*116+(speed<0?31:0),t,.048)
      gain.gain.setTargetAtTime(power*.022,t,.033)
      air(t,883+power*631,.112*power)
      level=power
    }
    if(Math.abs(speed)>.97&&t-lastClick>.195){
      for(const pivot of [1.46,2.53,4.72]){
        if((start<pivot)!==(stroke<pivot)){
          latch(t,speed<0);lastClick=t;break
        }
      }
    }
  }
}

function crossing(){
  let ctx,master,wind,water,wake,machine,noise,muteTimer,enabled=false
  let day=1,speed=0,y=-3,lag=0,last=0
  const unit=x=>Math.max(0,Math.min(1,x))
  function mix(reset){
    const t=ctx.currentTime,dt=t-last
    if(!reset&&dt<.022)return
    last=t
    // The difference from a slow copy of the throttle is a short wash
    // on both acceleration and braking. It fades at constant speed.
    if(reset||dt>.8)lag=speed
    const rising=Math.max(0,speed-lag),falling=Math.max(0,lag-speed)
    lag+=(speed-lag)*(1-Math.exp(-dt/.42))
    const u=unit((y+.24)/.44),air=u*u*(3-2*u)
    const deep=1-Math.exp(Math.min(y,0)/1700)
    wind(t,1340+420*day+220*speed,.103*Math.sqrt(air))
    water(t,258+290*day-57*deep,.285*Math.sqrt(1-air)*(1-.16*deep))
    wake(t,415+190*day+410*speed+256*rising+164*falling,
      (.115*speed+.178*rising+.215*falling)*(1-.74*air))
  }
  function tick(light=1,boost=0,height=-3,stroke=null,dt=0){
    day=unit(light);speed=unit(boost);y=height
    if(ctx&&enabled&&!document.hidden){
      mix(false)
      machine(ctx.currentTime,stroke,dt)
    }
  }
  function sync(){
    if(!ctx)return
    clearTimeout(muteTimer)
    const t=ctx.currentTime,volume=master.gain
    machine(t,null,0)
    volume.cancelScheduledValues(t)
    if(enabled&&!document.hidden){
      mix(true)
      volume.setTargetAtTime(.46,t,.09)
      return ctx.resume()
    }
    // Silence is scheduled on the audio clock so a hidden tab can stop
    // painting immediately. Suspend only after the short release.
    volume.setTargetAtTime(0,t,.007)
    volume.setValueAtTime(0,t+.055)
    muteTimer=setTimeout(()=>{if(!enabled||document.hidden)ctx.suspend()},75)
  }
  async function toggle(){
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
      noise=swell(ctx)
      wind=current(ctx,noise,master,0,1.07,210)
      water=current(ctx,noise,master,2.71,.94,86)
      wake=current(ctx,noise,master,5.49,1,170)
      machine=winch(ctx,master,noise)
    }
    enabled=!enabled
    await sync()
    return enabled
  }
  document.addEventListener('visibilitychange',sync)
  function impact(event){if(enabled&&ctx&&!document.hidden)contactSound(ctx,master,noise,event)}
  return {toggle,tick,impact}
}
