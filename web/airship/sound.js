// Narrow-band air from a valve, two small metal impacts from the shears.
// Share the apartment's AudioContext and mute switch; no sound files or loops.
const noise=new WeakMap()
export function liftSound(ctx,delta,when){
  if(!ctx||ctx.state==='closed')return
  const now=when??ctx.currentTime,fill=delta>0
  if(!noise.has(ctx)){
    const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.66),ctx.sampleRate)
    const data=b.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    noise.set(ctx,b)
  }
  function source(airy,start,end,delay,attack,length,amplitude){
    const t=now+delay,d=t+length,g=ctx.createGain()
    const src=airy?ctx.createBufferSource():ctx.createOscillator()
    let osc=src
    if(airy){
      src.buffer=noise.get(ctx)
      osc=ctx.createBiquadFilter();osc.type='bandpass';osc.Q.value=fill?1.92:1.08
      src.connect(osc)
    }else src.type='sine'
    osc.frequency.setValueAtTime(start,t)
    osc.frequency.exponentialRampToValueAtTime(end,d)
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(amplitude,t+attack)
    g.gain.exponentialRampToValueAtTime(.00001,d)
    osc.connect(g).connect(ctx.destination);src.start(t);src.stop(d+.02)
  }
  if(fill){
    source(true,1160,3150,0,.104,.64,.19)
    source(false,290,480,.05,.046,.31,.026)
    source(false,635,792,.31,.014,.32,.021)
  }else{
    source(true,1750,5020,0,.028,.13,.24)
    source(true,6430,1710,.09,.004,.14,.24)
    source(false,1850,928,.096,.003,.09,.045)
    source(false,590,265,.111,.008,.27,.038)
  }
}

// The same air, rigging and water feed the cabin and the outside view.
// No stream plays until the user chooses to listen.
export function windscape(ctx,when=ctx.currentTime){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*3.6),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  let seed=123459
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    data[i]=seed/2147483648-1
  }
  const bus=ctx.createGain()
  bus.connect(ctx.destination)
  function layer(type,frequency,q,offset){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),vol=ctx.createGain()
    source.buffer=buffer;source.loop=true
    filter.type=type;filter.frequency.value=frequency;filter.Q.value=q
    vol.gain.value=0
    source.connect(filter).connect(vol).connect(bus);source.start(when,offset)
    return {source,filter,vol}
  }
  const air=layer('lowpass',380,-4,0),water=layer('bandpass',895,.62,.729)
  const rig=layer('bandpass',680,6.7,1.81),foam=layer('highpass',1850,-5,2.28)
  const rumble=layer('lowpass',144,-2,1.27)
  let nextBell=when+.9,last=-Infinity,step=0,closed=false
  function chime(t,hz,level){
    for(const [multiple,scale,len] of [[1,1,2.46],[2.006,.21,1.06],[2.763,.16,.38],[4.25,.072,.22]]){
      const src=ctx.createOscillator(),g=ctx.createGain()
      src.frequency.value=hz*multiple
      g.gain.setValueAtTime(.00001,t)
      g.gain.linearRampToValueAtTime(level*scale,t+.019)
      g.gain.exponentialRampToValueAtTime(.00001,t+len)
      src.connect(g).connect(bus);src.start(t);src.stop(t+len+.03)
    }
  }
  function update(id,f,paused,t=ctx.currentTime){
    if(closed)return
    const m=f.motion
    const volume=f.cockpit?.78:f.external?1:.42
    // A water impact may last a single simulation frame. Trigger before
    // the slower filter updates so low frame rates never drop the attack.
    if(!paused&&m?.splash){
      const level=m.splash*volume
      for(const [offset,frequency,peak,duration] of [[.02,215,1.1,.62],[.8,760,.47,.86],[1.65,2950,.19,1.49]]){
        const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
        src.buffer=buffer;filter.type='bandpass';filter.Q.value=.67
        const start=t+(frequency>1000?.057:0)
        filter.frequency.setValueAtTime(frequency*1.56,start)
        filter.frequency.exponentialRampToValueAtTime(frequency*.48,start+duration)
        g.gain.setValueAtTime(.00001,start)
        g.gain.linearRampToValueAtTime(level*peak,start+.04)
        g.gain.exponentialRampToValueAtTime(.00001,start+duration)
        src.connect(filter).connect(g).connect(bus)
        src.start(start,offset);src.stop(start+duration+.02)
      }
    }
    if(t-last<.055)return
    last=t
    const ear=f.hike
    const px=ear?18-ear.e:f.x,pz=ear?ear.n+44:f.z,py=ear?ear.h-25:f.alt
    const near=(x,y,z,d)=>1/(1+((x-px)**2+(z-pz)**2+(py-y)**2)/(d*d))
    // In Iceland the floor starts 25 m above the fjord at E18 N-44.
    const flow=id==='iceland'?near(14,-11,44,41)+.69*near(-41,-20,51,32):
      id==='cliffs'?near(122,15,492,220)+.53*near(-334,58,436,147):near(f.x,-405,f.z,135)
    const bell=id==='iceland'?.02:id==='cliffs'?near(-330,73,418,290):.19
    const speed=paused?0:Math.min(1,(m?.airSpeed??Math.hypot(f.speed,f.v))/75)
    const gust=m?.gust??.5+.31*Math.sin((t-when)*1.33)+.18*Math.sin((t-when)*2.12)
    const cloud=paused?0:m?.cloud||0
    const spray=paused?0:Math.min(1,(m?.wet||0)*speed*2.74)
    const tension=speed*(.51+.49*gust+.32*Math.abs(f.turn||0))
    const cut=f.cockpit?.75:1
    air.filter.frequency.setTargetAtTime((280+155*gust+890*speed-205*cloud)*cut,t,.16)
    air.vol.gain.setTargetAtTime(volume*(.053+.094*speed+.034*gust+.049*cloud),t,.18)
    rig.filter.frequency.setTargetAtTime(285+704*speed+73*gust+43*Math.sin(t*5.72),t,.09)
    rig.vol.gain.setTargetAtTime(volume*tension*.052,t,.12)
    rumble.vol.gain.setTargetAtTime(volume*(.34*tension+.18*cloud+.51*(paused?0:m?.impact||0)),t,.072)
    water.vol.gain.setTargetAtTime(volume*((.011+.112*flow)*(.84+.24*gust)+.16*spray),t,.26)
    foam.vol.gain.setTargetAtTime(volume*spray*(.026+.017*Math.sin(t*4.37)),t,.09)
    if(t>=nextBell&&!ear){
      const hz=[523.25,783.99,659.25,880,587.33,987.77,659.25,783.99][step%8]
      chime(t+.02,hz,volume*(.008+.041*bell))
      nextBell=t+[.489,1.173,2.231,1.781,.632,2.23][step++%6]
    }
  }
  function stop(t=ctx.currentTime){
    if(closed)return
    closed=true;bus.gain.setTargetAtTime(0,t,.055)
    water.source.onended=()=>bus.disconnect()
    for(const layer of [air,water,foam,rig,rumble])layer.source.stop(t+.4)
  }
  // Short irregular heel and toe impacts. Reuse the weather noise and
  // master bus so mute/stop apply to footsteps in the same frame.
  function footstep(kind,running){
    if(closed)return
    const wood=kind==='wood',steel=kind==='steel',grass=kind==='grass'
    const now=ctx.currentTime
    for(let j=0;j<2;j++){
      const t=now+(j?.061:0),len=j?.111:.179
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
      src.buffer=buffer
      filter.type=j?'bandpass':'lowpass'
      filter.Q.value=j?.84:1.24
      filter.frequency.value=(.89+.21*Math.random())*(j?(grass?1530:steel?2450:wood?680:3200):wood?207:steel?301:128)
      g.gain.setValueAtTime(.0001,t)
      g.gain.linearRampToValueAtTime((running?1.22:1)*(j?(wood?.049:.081):.64),t+.013)
      g.gain.exponentialRampToValueAtTime(.0001,t+len)
      src.connect(filter).connect(g).connect(bus)
      src.start(t,.06+Math.random()*2.8);src.stop(t+len+.03)
    }
  }
  return {update,stop,step:footstep}
}
