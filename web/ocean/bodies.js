import * as T from 'three'
import {capsule} from './capsule.js'
import {minLift,perBundle} from '../airship/lift.js'
import {anatomy,species,membranes} from './fish-shapes.js'
import {scales} from './fish-skin.js'
import {turtle,ray} from './fish-swimmers.js'
import {humpback,finPoint} from './pod.js'
import {whaleScale} from './breach.js'
import {runoff} from './whale-water.js'

// Dimensions are in the same units as the survey meshes. The velocity
// and acceleration presets are tuned for play, not species speed records.
// 'eye' is slightly above the snout, so the actual moving head can be seen
// at the bottom of the field without a camera inside a closed mesh.
export const forms=[
  {id:'sub',name:'潜水小屋',style:'双灯推进',speed:2.9,surge:6.8,thrust:3.8,space:.285,view:61,tail:1.31,size:1.35},
  {id:'clown',name:'双带海葵鱼',style:'短促摆尾',speed:.94,surge:5.9,thrust:8.7,space:.059,view:86,eye:[.331,.183],tail:.127,size:.131},
  {id:'butterfly',name:'细纹蝴蝶鱼',style:'贴礁穿梭',speed:1.46,surge:5.3,thrust:6.8,space:.103,view:82,eye:[.235,.272],tail:.232,size:.251},
  {id:'queen',name:'女王神仙鱼',style:'展鳍巡游',speed:1.77,surge:5.1,thrust:6.1,space:.13,view:80,eye:[.29,.17],tail:.302,size:.337},
  {id:'turtle',name:'绿海龟',style:'前肢划水',speed:1.72,surge:4.5,thrust:2.68,space:.306,view:76,eye:[.455,.177],tail:1.10,size:1.23},
  {id:'ray',name:'斑纹鳐',style:'波动滑翔',speed:2.38,surge:5.8,thrust:3.15,space:.244,view:84,eye:[.276,.251],tail:1.98,size:1.71},
  {id:'whale',name:'座头鲸',style:'破浪腾跃',speed:4.76,surge:3.22,thrust:2.46,space:.81,view:86,tail:8*whaleScale,size:16*whaleScale},
  {id:'puffer',name:'纹腹叉鼻鲀',style:'扇鳍悬游',speed:.73,surge:4.6,thrust:11.1,space:.102,view:87,eye:[.304,.163],tail:.29,size:.301},
  {id:'sohal',name:'红海刺尾鱼',style:'急速横切',speed:2.12,surge:5.8,thrust:7.9,space:.128,view:83,eye:[.329,.161],tail:.326,size:.335}
]
export function avatars(scene,sea,landed=false){
  const root=new T.Group()
  root.name='同行者 · 玩家控制'
  const clock={value:0}
  const flukes={value:new T.Vector4(1,0,0,0)}
  const craft=capsule(landed?minLift*perBundle:undefined,landed)
  craft.fit(0,10.2)
  const fins=[]
  craft.root.traverse(o=>{if(o.name==='薄荷色侧鳍')fins.push(o)})
  const bodies=forms.map(form=>{
    const frame=new T.Group()
    root.add(frame)
    frame.name=form.name
    if(form.id==='sub'){
      craft.root.scale.setScalar(.067)
      craft.root.position.set(0,-.153,.28)
      frame.add(craft.root)
    }else if(form.id==='whale'){
      const whale=humpback(clock,flukes)
      whale.name='座头鲸 · 幼鲸'
      whale.rotation.y=Math.PI/2
      whale.scale.setScalar(whaleScale)
      frame.add(whale)
    }else{
      const body=new T.Group()
      frame.add(body)
      let length=1
      if(form.id==='ray')ray(body,clock)
      else if(form.id==='turtle')turtle(body,clock)
      else{
        const s=species[form.id]
        length=s.length
        const mesh=new T.Mesh(anatomy(s,true),scales(form.id,clock))
        mesh.add(new T.Mesh(membranes(s),scales(form.id,clock,.8,true)))
        mesh.scale.setScalar(length)
        body.add(mesh)
      }
      body.rotation.y=Math.PI/2
      body.position.set(0,-form.eye[1]*length,form.eye[0]*length)
    }
    frame.visible=false
    return frame
  })
  sea.coat(root)
  scene.add(root)
  let key=0,drops
  function choose(index){
    if(!forms[index])return
    drops?.hide()
    bodies[key].visible=false
    key=index
    clock.value=0
    flukes.value.set(1,0,0,0)
  }
  function update(t,dt,pilot,chase,hidden,light){
    const speed=pilot.speed/forms[key].speed
    clock.value+=dt*(.43+.78*Math.min(1,speed)+.89*Math.min(1,speed/forms[key].surge))
    const frame=bodies[key]
    frame.visible=!hidden&&(chase||key!==0)
    if(!frame.visible||forms[key].id!=='whale'||!pilot.breach?.manual||pilot.breach.phase==='swim')drops?.hide()
    if(!frame.visible)return
    if(!key)craft.fit(t+clock.value,pilot.gear?.stroke??10.2,light)
    root.position.copy(pilot.position)
    root.rotation.set(pilot.pitch,pilot.yaw,pilot.bank,'YXZ')
    if(!key&&pilot.gear){
      const {tilt,heel,stroke}=pilot.gear
      root.rotation.x=T.MathUtils.clamp(pilot.pitch*(.3+.7*T.MathUtils.smoothstep(stroke,3,7))+tilt,-1.54,1.54)
      root.rotation.z+=heel
    }
    if(forms[key].id==='whale'){
      const s=pilot.breach
      if(s?.manual){
        root.rotation.set(s.pitch,s.yaw,s.bank,'YXZ')
        clock.value=s.strokeTime
        flukes.value.set(s.stroke,s.curl,s.flare,s.air)
        if(s.phase!=='swim'){
          drops??=runoff(scene)
          drops.update(frame.children[0],dt,clock.value,flukes.value)
        }
      }else flukes.value.set(.65,0,0,0)
      return
    }
    if(species[forms[key].id]){
      // The front of the dorsal membrane can extend past the subjective
      // lens (notably on the butterflyfish). Keep it for external views.
      frame.children[0].children[0].children[0].visible=chase
    }
    const flutter=Math.min(speed,1)*Math.sin(clock.value*5.7)
    frame.rotation.set(chase?(key?.011:.016)*Math.cos(t*1.42):0,
      chase&&key?.034*flutter:0,chase&&key?.04*flutter:0)
    if(!key)frame.position.y=.014*Math.sin(t*2.013)
  }
  // Use the actual animated fin tip, including the hull's roll and bob.
  // Animal wakes originate either side of the caudal peduncle.
  function trailingEdge(index,out){
    const sign=index?1:-1
    if(!key)return fins[index].localToWorld(out.set(sign*3.37,0,1.72)).sub(root.position)
    if(forms[key].id==='whale'){
      finPoint(out,-8.07,.1,sign*2.8,clock.value,flukes.value)
      return bodies[key].children[0].localToWorld(out).sub(root.position)
    }
    const {size,tail}=forms[key]
    return bodies[key].localToWorld(out.set(sign*.052*size,-.152*size,.9*tail)).sub(root.position)
  }
  return {choose,update,root,bodies,craft,trailingEdge,
    get whale(){return forms[key].id==='whale'&&bodies[key].visible?bodies[key].children[0]:null},
    get index(){return key},get form(){return forms[key]}}
}


// Render the choice menu from the same meshes as swimming. This small studio
// is used once for transparent portraits. It contains no terrain or ocean.
export function portraits(renderer,avatar,canvases,water){
  const w=300,h=166
  const rt=new T.WebGLRenderTarget(w,h,{samples:0})
  rt.texture.colorSpace=T.SRGBColorSpace
  const studio=new T.Scene(),cam=new T.OrthographicCamera(-w/h,w/h,1,-1,.1,24)
  const light=new T.DirectionalLight(0xfff2df,2.6)
  light.position.set(-4,6,-2)
  studio.add(new T.HemisphereLight(0xdcebff,0xeac9a9,1.92),light)
  studio.fog=new T.FogExp2(0xb6d6df,.0001)
  const old=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),a=renderer.getClearAlpha()
  const pixels=new Uint8Array(w*h*4)
  const sun=water.uniforms.solar.value
  try{
    renderer.setClearColor(0,0)
    renderer.setRenderTarget(rt)
    water.uniforms.solar.value=0
    for(let i=0;i<canvases.length;i++){
      const frame=avatar.bodies[i].clone()
      frame.visible=true;frame.rotation.set(0,0,0)
      frame.traverse(o=>{if(o.isMesh&&o.material.transparent&&o.geometry.attributes.partUV)o.visible=true})
      studio.add(frame)
      const model=forms[i],s=model.size
      const scale=[.59,.409,.44,.43,.46,.665,.344,.38,.417][i]*s
      cam.left=-scale*w/h;cam.right=scale*w/h;cam.top=scale;cam.bottom=-scale
      const centre=new T.Vector3(0,i===0?.062:-.135*s,(i===0?.21:i===5?.43:.38)*s)
      if(model.id==='whale')centre.set(0,-.049*s,0)
      cam.position.set(-3,i===5?3:i===4?1.96:.63,i===0?-3.44:-.95).add(centre)
      if(model.id==='whale')cam.position.set(-8,2,-3).add(centre)
      cam.lookAt(centre);cam.updateProjectionMatrix()
      renderer.render(studio,cam)
      renderer.readRenderTargetPixels(rt,0,0,w,h,pixels)
      const ctx=canvases[i].getContext('2d')
      const data=ctx.createImageData(w,h)
      for(let y=0;y<h;y++)data.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
      ctx.putImageData(data,0,0)
      studio.remove(frame)
    }
  }finally{
    water.uniforms.solar.value=sun
    renderer.setRenderTarget(old);renderer.setClearColor(bg,a)
    rt.dispose()
  }
}

