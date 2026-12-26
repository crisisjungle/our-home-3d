import * as T from 'three'
import {p} from './studio.js'

// Keep the bloom local to the paper shade. Depth testing still hides it behind walls.
function starHalo(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.25,.6],[.48,.22],[.72,.065],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const halo=new T.Sprite(new T.SpriteMaterial({
    map:new T.CanvasTexture(c),color:0xffaa57,opacity:.48,blending:T.AdditiveBlending,depthWrite:false
  }))
  halo.scale.set(.94,.94,1)
  return halo
}

// Each fixture owns its luminous surface. Keep the light count stable across switches.
export function setupLights(api){
  const {studio,objects,state,set}=api
  const lamps=new Map(),switches=new Map(),down=[]
  const by=name=>objects.find(o=>o.name===name)
  function surfaces(o){
    const glow=[]
    o.traverse(m=>{
      if(m.material?.name==='glow'){
        m.material=m.material.clone()
        glow.push(m.material)
      }
    })
    return glow
  }
  function control(o,key,label,initial=false,invert=false){
    // The historical 'lantern' flag stores whether the paper lantern is OFF.
    const value=()=>state[key]??initial
    const entry={o,key,label,invert,on:()=>invert?!value():value(),toggle:()=>set({[key]:!value()})}
    switches.set(o,entry)
    return entry
  }
  function register(name,label,position,power,range,color=0xffe4bf,initial=true){
    const o=by(name)
    if(!o)throw Error('找不到灯 '+name)
    const key='light'+o.userData.id
    const l=new T.PointLight(color,0,range,1.72)
    l.position.copy(position||o.initial).sub(o.initial);o.add(l)
    const entry=control(o,key,label,initial)
    Object.assign(entry,{light:l,power,glow:surfaces(o)})
    lamps.set(o,entry)
    return entry
  }
  register('客厅 · 六臂卷草铜吊灯','客厅吊灯',p(3.62,1.81,2.16),4,3.88)
  register('搁架 · 白色小灯','搁架小灯',p(4.591,3.45,2.086),.39,1.35,0xffe2ae,false)
  const star=register('飘窗 · 星星吊饰','星星灯',p(5.155,1.772,2.286),.54,1.57,0xffb459,false)
  register('搁架 · 复古风灯','搁架风灯',p(3.859,3.572,1.976),.047,.55,0xffba6a,false)
  register('搁架 · 尖顶小提灯','搁架小提灯',p(3.971,3.58,1.96),.038,.46,0xffb75c,false)
  const remote=by('电视遥控器'),indicator=surfaces(remote),halo=starHalo()
  star.light.add(halo)
  for(const m of star.glow){
    // Carry the alternating paper colours through to the illuminated folds.
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;')
    }
  }
  register('飘窗落地灯','飘窗落地灯',p(4.852,2.256,1.497),1.28,2.15,0xffcc87)
  register('圆顶落地灯','床头灯',p(5.15,-.421,1.309),1.11,1.97)
  register('工作区白色吊灯','工作区吊灯',p(.33,1.32,1.754),1.63,2.58)
  register('卧室吸顶灯','卧室顶灯',p(3.72,-1.78,2.47),4.4,3.8)
  register('玄关顶面和玻璃吊灯','玄关灯',p(1.28,4.674,2.17),2.8,2.84)
  register('厨房水槽灯','水槽灯',p(1.073,-1.37,2.53),2.7,2.82,0xfff5dc)
  register('厨房灶台灯','灶台灯',p(1.073,-2.89,2.53),2.65,2.82,0xfff5dc)
  register('不锈钢油烟机','烟机照明',p(.37,-2.53,1.585),.77,1.3,0xffe7b0,false)
  register('阳台圆顶灯','生活阳台灯',p(.901,-4.058,2.54),1.98,2.39)
  register('卫生间顶灯与换气面板','卫生间顶灯',p(3.194,4.889,2.35),3.82,3.12,0xe3f6ff)
  for(let i=1;i<=10;i++){
    const o=by('客厅筒灯 '+i)
    const entry=register(o.name,o.name,o.initial.clone().add(new T.Vector3(0,-.125,0)),.63,1.88)
    down.push(entry)
  }
  // These three light sources live in their own appliance modules.
  const task=by('黑色长臂台灯'),fridge=by('双门冰箱')
  control(task,'taskLamp','台灯')
  control(by('浴室镜柜'),'bathLamp','镜前灯')
  control(by('窗边 · 球形纸灯笼'),'lantern','纸灯笼',false,true)
  const deskGlow=surfaces(task),fridgeGlow=surfaces(fridge)
  function update(){
    let sum=0
    for(const l of lamps.values()){
      const on=l.on()
      if(on)sum+=l.power
      l.light.intensity=on?l.power:0
      for(const m of l.glow){m.emissiveIntensity=on?1.16:0;m.color.setScalar(on?1:.43)}
    }
    halo.visible=star.on()
    for(const m of indicator)m.emissiveIntensity=star.on()?1.6:0
    for(const m of deskGlow)m.emissiveIntensity=state.taskLamp?1:0
    for(const m of fridgeGlow)m.emissiveIntensity=state.fridgeOpen?1:0
    studio.setLight(Math.min(1,(sum+(!state.lantern?1.5:0)+(state.bathLamp?.72:0)+(state.taskLamp?.53:0))/37),!!state.night)
  }
  function all(on,group=switches.values()){
    set(Object.fromEntries([...group].map(l=>[l.key,l.invert?!on:on])))
  }
  function actions(o){
    const list=[],add=(label,run)=>list.push({label,run})
    const toggle=l=>add((l.on()?'关掉':'打开')+l.label,l.toggle)
    const name=o?.name||''
    if(lamps.has(o))toggle(lamps.get(o))
    if(name==='踢脚线与墙面开关')toggle(lamps.get(by('客厅 · 六臂卷草铜吊灯')))
    if(name==='卧室 · 床头灯开关')for(const n of ['圆顶落地灯','卧室吸顶灯'])toggle(lamps.get(by(n)))
    if(name==='入口墙壁开关和台面插座')for(const n of ['厨房水槽灯','厨房灶台灯'])toggle(lamps.get(by(n)))
    if(/铜吊灯|墙面开关|筒灯/.test(name)){
      const on=!down.some(l=>l.on())
      add(on?'打开全部筒灯':'关掉全部筒灯',()=>set(Object.fromEntries(down.map(l=>[l.key,on]))))
    }
    if(/开关|铜吊灯|吸顶灯|玄关顶面/.test(name)){
      add('全屋关灯',()=>all(false));add('全屋开灯',()=>all(true))
      add(state.night?'切换白天':'切换夜晚',()=>set({night:!state.night}))
    }
    // Keep the selected wall switch's own lamp first, even while holding the remote.
    if(o!==star.o&&(o===remote||api.held()===remote))toggle(star)
    return list
  }
  return {lamps,switches,star,remote,actions,update,all}
}
