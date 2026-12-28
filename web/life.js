import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {setupLights} from './lights.js'
import {p,Y} from './studio.js'
const V=T.Vector3,Q=T.Quaternion
const seats=[
 [/双人床|床垫|绗缝靠枕|睡枕|奶茶色棉被|深咖绒毯|薄灰家居衣|浅蓝棉衫|炭灰外套|米白绒里被|淡粉色折毯/,'双人床 · 奶油白床架与车木立柱',p(4.16,-1.48,.638),Math.PI/2,'lie'],
 [/墨蓝双人沙发|白小靠垫|沙发 ·|黑绒方枕|羽绒靠枕|圆枕|奶油靠垫|兔耳抱枕/,'墨蓝双人沙发',p(4.12,3.094,.414),Math.PI,'sit'],
 [/阅读摇椅|摇椅 ·/,'阅读摇椅 · 弯木弧脚和钢架',p(3.342,-4.481,.466),-Math.PI/2,'sit'],
 [/白色工作转椅|小花绒毯/,'白色工作转椅',p(1.043,1.617,.51),Math.PI/2+.11,'sit'],
 [/奶油色宽扶手转椅|咖啡色外套/,'奶油色宽扶手转椅',p(1.252,2.766,.51),Math.PI/2-1.14,'sit'],
 [/编织蒲团/,'编织蒲团',null,0,'sit'],
 [/云朵脚凳/,'云朵脚凳',p(3.51,2.169,.299),Math.PI,'sit'],
 [/马桶盖|^马桶$/,'马桶',p(3.998,5.027,.474),Math.PI/2,'sit'],
 [/黄色圆凳/,'黄色圆凳',null,0,'sit'],
 [/薄荷色浴凳/,'薄荷色浴凳',null,Math.PI/2,'sit']
]
function score(){
 let ctx,out,next=0,index=0,playing=false,muted=false
 function note(freq,when,dur,vol,kind){
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.frequency.value=freq;osc.type=kind
   gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(vol,when+.023)
   gain.gain.exponentialRampToValueAtTime(.0001,when+dur)
   osc.connect(gain).connect(out);osc.start(when);osc.stop(when+dur+.05)
 }
 const chords=[[48,55,59,64,67],[45,52,55,60,64],[41,48,52,57,60],[43,50,53,57,62],[40,47,50,55,59],[45,52,55,60,64],[38,45,48,53,57],[43,50,57,59,62]]
 const melodic=[0,2,1,4,3,1,2,3,0,1,3,2,4,2,3,1,0,2,3,4,2,3,1,3,0,3,4,1,3,2,1,2]
 const hz=n=>440*2**((n-69)/12)
 return {
  activate(){try{if(!ctx){ctx=new AudioContext();out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)}ctx.resume()}catch{}},
  mute(b){muted=b},
  audio(){return muted?null:ctx},
  chirp(duck){
    if(!ctx||muted)return
    const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
    osc.type=duck?'triangle':'sine';osc.frequency.setValueAtTime(duck?465:612,t)
    osc.frequency.exponentialRampToValueAtTime(duck?990:1230,t+.072);osc.frequency.exponentialRampToValueAtTime(328,t+.194)
    g.gain.setValueAtTime(.096,t);g.gain.exponentialRampToValueAtTime(.0001,t+.255)
    osc.connect(g).connect(ctx.destination);osc.start();osc.stop(t+.26)
  },
  tick(on,d){
   if(!ctx)return
   out.gain.setTargetAtTime(on&&!muted?Math.min(.79,1.1/(.66+d*.73)):0,ctx.currentTime,.096)
   if(!on){playing=false;return}
   if(!playing||next<ctx.currentTime){next=ctx.currentTime+.05;playing=true}
   while(next<ctx.currentTime+.34){
     const chord=chords[(index>>3)%8]
     const i=melodic[index%32]
     if(index%4===0)note(hz(chord[0]-12),next,1.31,.12,'sine')
     note(hz(chord[i]),next,1.08,.075,'triangle')
     note(hz(chord[i]+12),next+.013,.83,.054,'sine')
     if(index%8===2||index%8===6)note(hz(chord[index%8===6?4:3]+12),next+.02,1.67,.056,'sine')
     next+=index%2?.301:.389;index++
   }
  }
 }
}
export function setupLife(api){
 const {objects,scene,camera,move,state,set,toast,studio}=api
 const by=s=>objects.find(o=>o.name===s)
 const lights=setupLights(api)
 const music=score(),record=by('黑胶唱片'),player=by('黑胶唱机'),tv=by('客厅电视')
 const pos=(o,a)=>a.clone().sub(o.initial).applyQuaternion(o.quaternion).add(o.position)
 const panel=document.createElement('canvas');panel.width=768;panel.height=432
 const ctx=panel.getContext('2d')
 const texture=new T.CanvasTexture(panel);texture.colorSpace=T.SRGBColorSpace
 const screen=new T.Mesh(new T.PlaneGeometry(.757,.426),new T.MeshBasicMaterial({map:texture}))
 screen.rotation.y=Math.PI;screen.position.copy(p(3.954,.288,1.192)).sub(tv.initial);tv.add(screen)
 const led=new T.PointLight(0x9bd8ff,0,1.9,1.55);led.position.z=-.15;tv.add(led)
 const heater=by('白色移动暖气片')
 const warm=new T.PointLight(0xff9a49,0,1.4,1.6);heater.add(warm)
 const mist=new T.InstancedMesh(new T.SphereGeometry(.026,8,6),new T.MeshBasicMaterial({color:0xc2e4ed,transparent:true,opacity:.28,depthWrite:false}),38)
 mist.frustumCulled=false;by('白色卵形加湿器').add(mist)
 const air=new T.Group()
 for(let i=0;i<4;i++){
   const shape=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([p(0,0,0),p(-.22,0,-.162),p(-.55,.03,-.235)]),14,.004,6,false),new T.MeshBasicMaterial({color:0xc5efff,transparent:true,opacity:.55}))
   shape.position.z=i*.15-.225;air.add(shape)
 }
 const ac=by('壁挂空调 · 导风板与线管')
 air.position.set(-.118,-.111,0);ac.add(air)
 const toys=objects.filter(o=>/毛绒玩具|搁板玩偶|小摆件|沙发小熊|抱枕/.test(o.name))
 const paper=by('窗边 · 球形纸灯笼')
 const lamp=new T.PointLight(0xffdda2,1.8,2.5,1.7)
 lamp.position.copy(p(3.71,-4.35,1.92));scene.add(lamp)
 paper?.traverse(m=>{if(m.isMesh&&m.material.name==='glow'){m.material=m.material.clone();m.lantern=true}})
 const glass=by('波浪边穿衣镜')
 let reflection
 function mirror(){
   if(!reflection&&state.hallMirror){
      const shape=new T.Shape()
      const path=glass.userData.outline.map(([x,z])=>new T.Vector2(-x,z))
      shape.setFromPoints(path);shape.closePath()
      reflection=new Reflector(new T.ShapeGeometry(shape,30),{textureWidth:400,textureHeight:690,clipBias:0,color:0x808782,multisample:0})
      reflection.camera.layers.enable(1)
      reflection.getRenderTarget().texture.type=T.UnsignedByteType
      reflection.position.copy(p(3.292,.235,.865)).sub(glass.initial);reflection.rotation.y=Math.PI
      reflection.raycast=()=>{}
      const draw=reflection.onBeforeRender
      reflection.onBeforeRender=function(...args){
         const self=api.self(),was=self.visible;self.visible=true
         try{return draw.apply(this,args)}finally{self.visible=was}
      }
      glass.add(reflection)
   }
   if(reflection)reflection.visible=!!state.hallMirror&&camera.position.distanceToSquared(glass.position)<5.36
 }
 const fan=by('路由柜 · 黑色小风扇'),rotor=new T.Group()
 rotor.position.copy(p(2.771,3.303,1.207)).sub(fan.initial)
 fan.add(rotor)
 for(let i=0;i<5;i++){
   const blade=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:0x494852}))
   const a=i*Math.PI*.4
   blade.scale.set(.042,.018,.006)
   blade.position.set(.043*Math.cos(a),.043*Math.sin(a),0)
   blade.rotation.z=a+.4
   rotor.add(blade)
 }
 const curtains=objects.filter(o=>o.userData.kg&&/帘/.test(o.name)).map(o=>{
   const axis=/飘窗|侧帘/.test(o.name)?'z':'x'
   const sign=axis==='z'?(o.initial.z< -1.5?-1:1):o.name.includes('右侧')?-1:1
   const width=o.extent[axis],scale=o.name.includes('飘窗')?.51:.19
   const offset=new V()
   offset[axis]=sign*width*(1-scale)*.5
   return {o,axis,width,scale,offset,key:'curtain'+o.userData.id}
 })
 const droplets=new T.Object3D()
 function update(){
    lights.update()
    for(const {o,key,axis,scale,width} of curtains){
      const k=state[key]?scale:1
      if(o.children[0].scale[axis]===k)continue
      o.children[0].scale[axis]=k
      o.extent[axis]=width*k
      api.sim.colliders(o,[[[0,0,0],o.extent.toArray(),[0,0,0,1]]])
    }
    lamp.intensity=state.lantern?0:1.5
    paper?.traverse(m=>{if(m.lantern){m.material.emissiveIntensity=state.lantern?0:1;m.material.color.setScalar(state.lantern?.47:1)}})
    screen.visible=!!state.tv;led.intensity=state.tv?.4:0
    warm.intensity=state.heater?.55:0

    mist.visible=!!state.mist;air.visible=!!state.air
    if(!state.playing)record.children[0].rotation.y=0
 }
 let lastFrame=-1
 function tick(dt,t){
   mirror()
   if(state.deskFan)rotor.rotation.z-=dt*18
   for(const o of toys){
     const elapsed=(Date.now()-(state['squeeze'+o.userData.id]||0))*.001
     const squash=elapsed<.68&&elapsed>=0?.47*Math.sin(11*elapsed)*Math.exp(-4*elapsed):0
     o.children[0].scale.set(1+squash*.5,1-squash,1+squash*.5)
   }
   const on=!!state.playing&&record.position.distanceTo(pos(player,record.initial))<.12
   music.tick(on,camera.position.distanceTo(record.position))
   if(on)record.children[0].rotation.y=-t*3.49
   if(air.visible)air.position.x=-.26+.131*Math.cos(t*4)
   if(mist.visible)for(let i=0;i<38;i++){
      let k=(t*.46+i*.174)%1
      droplets.position.set(.043*Math.sin(i*4+k*4),.171+k*.483,.044*Math.cos(i+k*4))
      droplets.scale.setScalar((1-k)*.55+.13);droplets.updateMatrix();mist.setMatrixAt(i,droplets.matrix)
      mist.instanceMatrix.needsUpdate=true
   }
   if(screen.visible&&lastFrame!==Math.floor(t*16)){
     lastFrame=Math.floor(t*16)
     const grd=ctx.createLinearGradient(0,0,0,432)
     grd.addColorStop(0,'#5e90b8');grd.addColorStop(.6,'#ffa778');grd.addColorStop(1,'#42698c')
     ctx.fillStyle=grd;ctx.fillRect(0,0,768,432)
     ctx.fillStyle='#ffe6a1';ctx.beginPath();ctx.arc(502,154+26*Math.sin(t*.18),62,0,Math.PI*2);ctx.fill()
     for(let j=0;j<12;j++){
       ctx.beginPath();ctx.moveTo(0,432)
       for(let x=0;x<782;x+=8)ctx.lineTo(x,205+j*20+8*Math.sin(t*.7+x*.012+j*.26)+5*Math.sin(x*.038-t))
       ctx.lineTo(768,432);ctx.fillStyle='hsl('+(197+j*1.2)+',38%,'+(57-3*j)+'%)';ctx.fill()
     }
     texture.needsUpdate=true
   }
 }
 const family=o=>{
   const list=[]
   if(o===player)list.push(record)
   if(o.name.startsWith('阅读摇椅 · 弯木'))list.push(by('阅读摇椅 · 奶油绗缝坐垫'),by('摇椅 · 浅花色小毯'))
   if(o.name.startsWith('双人床'))list.push(...objects.filter(k=>seats[0][0].test(k.name)&&o!==k))
   return list.filter(k=>k&&k.position.distanceTo(pos(o,k.initial))<.1)
 }
 function seatFor(o){
   if(!o)return null
   for(const [pattern,name,at,yaw,pose] of seats){
     if(!pattern.test(o.name))continue
     const root=by(name)
     if(!root||root!==o&&o.position.distanceTo(pos(root,o.initial))>.38)continue
     return {root,at:at||root.initial.clone().add(new V(0,root.extent.y*.5,0)),yaw,pose}
   }
 }
 function actions(o){
   const a=lights.actions(o),s=o?.name||''
   const add=(label,run)=>a.push({label,run})
   const toggle=(key,label,off='关闭'+label,on='开启'+label)=>add(state[key]?off:on,()=>set({[key]:!state[key]}))
   if(/黑胶|唱片封套|直立唱片封面|奶油色音箱/.test(s)){
     add(state.playing?'暂停唱片':'播放黑胶',()=>{
       music.activate()
       if(!state.playing){
         if(api.held()===record)api.release()
         move(record,pos(player,record.initial),player.quaternion)
         toast('正在播放《午后》 · 原创器乐循环')
       }
       set({playing:!state.playing})
     })
   }
   if(o===tv||o===lights.remote||api.held()===lights.remote)toggle('tv','电视')
   if(s==='可视门铃'||s==='胡桃木入户门')add('邀请朋友',()=>document.getElementById('invite').click())
   if(s.includes('纸灯笼'))toggle('lantern','纸灯笼','打开纸灯笼','熄灭纸灯笼')
   if(/毛绒玩具|搁板玩偶|小摆件|沙发小熊|抱枕/.test(s))add('捏一捏',()=>{set({['squeeze'+o.userData.id]:Date.now()});music.chirp(s.includes('小黄鸭'))})
   if(s==='波浪边穿衣镜')toggle('hallMirror','镜面反射','关掉镜面反射','照镜子')
   if(/外套|棉衫|家居衣|上衣|羽绒服/.test(s))add('试穿同色上衣',()=>{
      const shirt=s.includes('灰黑')?'#48454d':s.includes('藏青')?'#26304e':/石墨|炭灰/.test(s)?'#484342':s.includes('蓝')?'#a8cedf':s.includes('灰')?'#bab6b1':'#f3e6d5'
      api.wear({shirt,outfit:/外套|羽绒服/.test(s)?'cardigan':'tee'})
   })
   if(/拖鞋|黑鞋/.test(s))add('换同色鞋',()=>api.wear({shoes:s.includes('灰')?'#aeafa9':s.includes('黑')?'#29272d':'#efb6b0'}))
   if(s==='黑框眼镜')add(api.look().glasses?'摘眼镜':'戴眼镜',()=>api.wear({glasses:!api.look().glasses}))

   if(o===fan)toggle('deskFan','小风扇')
   if(s==='白色移动暖气片')toggle('heater','暖气')
   if(/壁挂空调|空调遥控器/.test(s))toggle('air','空调')
   if(/卵形加湿器/.test(s))toggle('mist','加湿器')
   if(/帘/.test(s)&&o.userData.kg){
     const {key,offset}=curtains.find(c=>c.o===o)
     add(state[key]?'拉回窗帘':'拉开窗帘',()=>{
       const delta=offset.clone().applyQuaternion(o.quaternion).multiplyScalar(state[key]?-1:1)
       move(o,o.position.clone().add(delta),o.quaternion)
       set({[key]:!state[key]})
     })
   }
   return a
 }
 update()
 return {lights,actions,family,tick,update,seatFor,pos,mute:b=>music.mute(b),activate:music.activate,audio:music.audio}
}
