import * as THREE from 'three'
import { createLandmarks, MODEL_LICENSE } from './portrait-net.js'

export const defaultAvatar = Object.freeze({
  height:165, build:1, shoulders:1, jaw:1, width:1, eyes:1, gap:1, eyebrows:1,
  nose:1, smile:1, mouth:1, eyesY:0, chin:1, glasses:false,
  hairstyle:'bob', expression:'smile', outfit:'hoodie',
  skin:'#f0bb96', hair:'#422f2a', shirt:'#487d74', pants:'#344252', shoes:'#f8f1de',
  iris:'#654034'
})

const {PI,sin,cos,sqrt,max,min,abs}=Math
const clamp=(v,l,h)=>max(l,min(v,h))
const mix=(a,b,f)=>a+(b-a)*f
const vector=(...v)=>new THREE.Vector3(...v)
const skeleton=new WeakMap()
const regularized=input=>{
  const out={}
  for(const [k,v] of Object.entries(defaultAvatar)){
    const next=input?.[k]
    out[k]=typeof v==='number' ? (Number.isFinite(next)?next:v) :
      typeof v==='boolean' ? !!next :
      v.startsWith('#') ? (/^#[a-fA-F0-9]{6}$/.test(next)?next:v) : (typeof next==='string'?next:v)
  }
  return out
}
function group(parent,x=0,y=0,z=0){
  const obj=new THREE.Group()
  parent?.add(obj)
  obj.position.set(x,y,z)
  return obj
}
function surface(parent,shape,mat,x=0,y=0,z=0){
  const obj=new THREE.Mesh(shape,mat)
  obj.position.set(x,y,z)
  obj.castShadow=true
  obj.receiveShadow=true
  parent.add(obj)
  return obj
}
function material(value,sheen=.74){
  return new THREE.MeshStandardMaterial({color:value,roughness:sheen,metalness:0})
}
function tone(c,f){return new THREE.Color(c).multiplyScalar(f)}
function bulb(o,c,x,y,z,w,h=w,d=w,n=18){
  const b=surface(o,new THREE.SphereGeometry(1,n,max(8,n>>1)),c,x,y,z)
  b.scale.set(w,h,d)
  return b
}
function stitch(o,c,r,points,n=12){
  const path=new THREE.CatmullRomCurve3(points.map(p=>vector(...p)))
  return surface(o,new THREE.TubeGeometry(path,n,r,6,false),c)
}
// Horizontal contours, indexed from hem to neckline. Angles start at the front (-Z).
function lathe(o,c,n,m,fn,reverse=false){
  const positions=[],tri=[]
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    positions.push(...fn(i*PI*2/n,j/m,j))
    if(j<m){
      const a=j*n+i,b=j*n+(i+1)%n
      tri.push(...(reverse?[a,b,a+n,a+n,b,b+n]:[a,a+n,b,b,a+n,b+n]))
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return surface(o,g,c)
}
function tailor(o,c,profiles,n=24,ripple=.0006){
  return lathe(o,c,n,profiles.length-1,(a,t,j)=>{
    const [yy,rx,rz,offset=0]=profiles[j]
    const fold=ripple*(cos(7*a+t*3)+.5*cos(13*a-t*8))*sin(PI*t)
    return [(rx+fold)*sin(a),yy,-(rz+fold)*cos(a)+offset]
  })
}
function strand(o,c,coords,thick,thin=1,n=13){
  const path=new THREE.CatmullRomCurve3(coords.map(x=>vector(...x)))
  const shape=new THREE.TubeGeometry(path,n,1,9,false)
  const pos=shape.getAttribute('position')
  for(let j=0;j<=n;j++){
    const t=j/n,p=path.getPointAt(t),r=thick*(.025+Math.pow(sin(PI*t),.57))
    for(let k=0;k<=9;k++){
      const id=j*10+k
      pos.setXYZ(id,p.x+r*(pos.getX(id)-p.x),p.y+r*(pos.getY(id)-p.y),p.z+r*thin*(pos.getZ(id)-p.z))
    }
  }
  shape.computeVertexNormals()
  return surface(o,shape,c)
}

function portrait(o,cfg,P,rig){
  const {skin,hair,lightHair,darkHair,white,ink}=P
  const {width,jaw,chin,gap,eyes,eyesY,eyebrows,nose,expression,mouth,smile,hairstyle}=cfg
  const w=.179*width
  const sideShape=q=>w*(1+(jaw-1)*clamp(-q*1.75,0,1)-.078*max(-q,0)**1.5)
  const yHeight=q=>q<0?.194*chin:.203
  const zBias=q=>.006-.019*max(-q,0)
  const depth=.167
  function front(x,y){
    const t=y/yHeight(y)
    return zBias(t)-depth*sqrt(max(.012,1-t*t-(x/sideShape(t))**2))
  }
  const scalp=lathe(o,skin,48,32,(a,t)=>{
    const phi=(t-.5)*PI*.9997,q=sin(phi)
    return [sideShape(q)*cos(phi)*sin(a),q*yHeight(q),zBias(q)-depth*cos(phi)*cos(a)]
  })
  scalp.name='脸型'
  const lip=material(new THREE.Color(cfg.skin).lerp(new THREE.Color('#802f34'),.72))
  const noseTip=material(tone(cfg.skin,.967))
  const blush=material(new THREE.Color(cfg.skin).lerp(new THREE.Color('#e86e69'),.37))
  const iris=material(cfg.iris,.28)
  const pupil=material('#211b1a',.26)
  let eyeY=-.029+eyesY
  for(const s of [-1,1]){
    const ex=s*.073*width*gap
    const socket=group(o,ex,eyeY,front(ex,eyeY)-.001)
    socket.rotation.y=-s*.402*gap/width
    socket.rotation.x=-.113
    socket.scale.set(eyes,eyes,eyes)
    const lens=group(socket)
    rig.eyes.push(lens)
    bulb(lens,white,0,0,-.001,.029,.032,.012,22)
    bulb(lens,iris,-s*.001,0,-.009,.022,.028,.009,22)
    bulb(lens,pupil,-s*.001,.002,-.013,.016,.022,.007)
    bulb(lens,white,.006,.012,-.02,.0057,.006,.002,10)
    bulb(lens,white,-.008,-.011,-.019,.0028,.0026,.0014,10)
    stitch(lens,ink,.0028,[[-.028*s,.007,0],[-.012*s,.029,-.003],[s*.007,.032,-.003],[s*.027,.017,-.003],[s*.034,.019,-.003]])
    const browY=eyeY+.058+(expression==='bright'?.011:0)
    const browPoints=[[.041,-.006],[.059,.001],[.082,.004],[.099,0],[.112,-.009]].map(([x,y])=>{
      x*=s*gap*width
      return [x,browY+y,front(x,browY+y)-.005]
    })
    strand(o,darkHair,browPoints,.005*eyebrows,1,9)
    const cheekX=ex*1.21
    const cheek=bulb(o,blush,cheekX,eyeY-.041,front(cheekX,eyeY-.041)+.001,.024,.012,.004)
    cheek.rotation.order='YXZ'
    cheek.rotation.y=-s*.56
    cheek.rotation.x=-.46
    bulb(o,skin,s*w*.97,-.042,.008,.027,.042,.027)
    bulb(o,blush,s*w*1.037,-.043,-.012,.011,.021,.009)
    if(hairstyle==='bun'||hairstyle==='long')bulb(o,P.brass,s*w*1.024,-.078,-.006,.009)
    if(cfg.glasses){
      const frame=surface(socket,new THREE.TorusGeometry(.046,.0038,8,30),ink,0,0,-.021)
      frame.scale.y=.89
      stitch(o,ink,.0029,[[s*(abs(ex)+.046*eyes),eyeY,front(ex,eyeY)-.003],[s*w,eyeY+.008,-.086],[s*(w+.01),eyeY+.014,.004]])
    }
  }
  if(cfg.glasses){
    const len=max(.008,.073*gap*width-.04*eyes)
    stitch(o,ink,.0034,[[-len,eyeY+.001,-.181],[0,eyeY+.009,-.184],[len,eyeY+.001,-.181]])
  }
  const ny=-.07*chin
  bulb(o,noseTip,0,ny,front(0,ny)+.001,.015*nose,.012*nose,.012*nose)
  const my=-.107*chin
  let mw=.036*mouth, rise=expression==='calm'?.003:.013*smile
  if(expression==='bright'){
    const lips=bulb(o,lip,0,my,front(0,my),mw,.019,.007)
    lips.rotation.x=-.55
    const teeth=bulb(o,white,0,my+.008,front(0,my+.008)-.002,mw*.74,.007,.007)
    teeth.rotation.x=-.52
  }else{
    stitch(o,lip,.0038,Array.from({length:9},(_,i)=>{
      const t=i/4-1,y=my+rise*t*t,x=mw*t
      return [x,y,front(x,y)-.002]
    }))
  }
  const short=hairstyle==='short',bun=hairstyle==='bun'
  // Cap, parted fringe, sculpted locks with a narrow sheen along the hair.
  lathe(o,hair,50,21,(a,t)=>{
    const q=cos(a), taper=q>0? q**.56 : .59*q
    const phi=.009+t*(2.02-.946*taper+.056*sin(4*a))
    return [(w+.021)*sin(phi)*sin(a),.007+.218*cos(phi),.012-.191*sin(phi)*cos(a)]
  },true)
  const f=(x,y,z)=>[x*width,y,z]
  for(const s of [-1,1]){
    const d=s===-1?.018:0
    strand(o,hair,[f(-.04,.156,-.112),f(s*.067,.127,-.147),f(s*.134,.087-d,-.123),f(s*.175,.013-d,-.069),f(s*.176,-.079,-.018)],short?.033:.038,.75)
    strand(o,lightHair,[f(-.04,.157,-.128),f(s*.067,.132,-.169),f(s*.133,.094-d,-.149),f(s*.17,.036-d,-.105)],.006,.74)
    if(!short&&!bun){
      const long=hairstyle==='long', end=long?-.384:-.189
      for(let j=0;j<4;j++){
        const z=.077-j*.036
        strand(o,j===0?darkHair:hair,[f(s*.118,.164,z),f(s*.161,.056,z),f(s*.174,-.082,z+.014),f(s*(.174+j*.005),end+.054,z+(long?-.067:.008)),f(s*(long?.151:.149),end+.012*j,z-(long?.091:0))],.044,.94,16)
      }
      strand(o,lightHair,[f(s*.184,.054,-.071),f(s*.186,-.04,-.069),f(s*.195,end+.08,long?-.102:-.043),f(s*.167,end+.026,long?-.133:-.042)],.0048)
    }
  }
  if(short){
    for(let j=0;j<5;j++){
      const x=j*.04-.111
      strand(o,j===2?lightHair:hair,[f(x-.005,.204,-.056),f(x+.041,.157,-.113),f(x+.06,.124,-.15),f(x+.043,.071+.007*j,-.155)],.032,.69)
    }
    strand(o,hair,[f(-.125,.135,.012),f(-.06,.206,-.035),f(.004,.232,-.029),f(.071,.245,-.006)],.025)
  }else if(bun){
    bulb(o,darkHair,-.009,.184,.123,.091,.086,.091,22)
    for(let j=-2;j<=2;j++){
      const coil=bulb(o,hair,j*.023-.014,.196,.113,.051,.083,.087)
      coil.rotation.z=j*.18-.32
    }
    surface(o,new THREE.TorusGeometry(.076,.009,9,27),P.shirt,0,.167,.105).rotation.x=.73
  }else{
    const long=hairstyle==='long'
    bulb(o,darkHair,0,long?-.104:-.04,.102,.193*width,long?.273:.164,.106,26)
    for(let j=-2;j<3;j++)strand(o,hair,[f(j*.052,.16,.103),f(j*.063,-.012,.146),f(j*.057,long?-.24:-.14,.14),f(j*.062,long?-.364:-.21,.102)],.049,.91)
  }
}


const limits = {
  height:[130,192], build:[.8,1.35], shoulders:[.86,1.19],
  width:[.86,1.15],jaw:[.83,1.18],chin:[.88,1.14],
  eyes:[.72,1.27],gap:[.82,1.19],eyesY:[-.017,.016],
  eyebrows:[.62,1.6],nose:[.62,1.45],mouth:[.66,1.43],smile:[.17,1.85]
}
function normalized(raw){
  const c=regularized(raw)
  for(const [k,range] of Object.entries(limits))c[k]=clamp(c[k],...range)
  return c
}

// Batch rigid surfaces per joint. Eyes stay separate for blinking. Several visitors
// can now share a scene without one draw submission per shoelace and hair strand.
function combineRigidParts(avatar){
  const shared=material(0xffffff,.69)
  shared.vertexColors=true
  const glossy=material(0xffffff,.31)
  glossy.vertexColors=true
  const old=new Set()
  function combine(joint){
    const rigid=joint.children.filter(child=>child.isMesh)
    for(const sub of joint.children)if(sub.isGroup)combine(sub)
    for(const polished of [false,true]){
      const parts=rigid.filter(m=>(m.material.roughness<.46)===polished)
      if(!parts.length)continue
      const count=parts.reduce((n,p)=>n+p.geometry.attributes.position.count,0)
      const position=new Float32Array(count*3),normal=new Float32Array(count*3),color=new Float32Array(count*3)
      const indices=[]
      let offset=0
      for(const child of parts){
        child.updateMatrix()
        const g=child.geometry.applyMatrix4(child.matrix)
        const n=g.attributes.position.count
        position.set(g.attributes.position.array,offset*3)
        normal.set(g.attributes.normal.array,offset*3)
        for(let j=0;j<n;j++)child.material.color.toArray(color,(offset+j)*3)
        for(let j=0;j<g.index.count;j++)indices.push(g.index.array[j]+offset)
        offset+=n
        g.dispose()
        old.add(child.material)
        child.removeFromParent()
      }
      const g=new THREE.BufferGeometry()
      g.setIndex(indices)
      for(const [key,attr] of Object.entries({position,normal,color}))g.setAttribute(key,new THREE.BufferAttribute(attr,3))
      surface(joint,g,polished?glossy:shared)
    }
  }
  combine(avatar)
  old.forEach(m=>m.dispose())
}

export function createAvatar(config=defaultAvatar){
  const c=normalized(config),w=c.build,b=c.shoulders
  const o=group(),body=group(o),chest=group(body),head=group(chest,0,.643,-.012)
  const P={
    skin:material(c.skin), hair:material(c.hair,.57),lightHair:material(tone(c.hair,1.27),.54),
    darkHair:material(tone(c.hair,.76),.61), shirt:material(c.shirt), hem:material(tone(c.shirt,.75)),
    pants:material(c.pants),cuff:material(tone(c.pants,1.34)), shoes:material(c.shoes),sole:material('#d1c3a8'),
    white:material('#fffaf3'), ink:material('#282023'), brass:material('#d59c4f',.38)
  }
  const rig={c,body,chest,head,eyes:[],arms:[],legs:[],toSole:new THREE.Matrix4()}
  skeleton.set(o,rig)
  const {skin,white,shirt,hem,pants,cuff,shoes,sole}=P
  o.name='住客'
  o.scale.setScalar(c.height/165)
  body.name='骨盆'
  head.name='头部'
  portrait(head,c,P,rig)
  bulb(chest,skin,0,.463,0,.077,.099,.073)
  const waist=group(chest)
  waist.scale.set(w,1,sqrt(w))
  const tee=c.outfit==='tee', coat=c.outfit==='cardigan'
  bulb(body,pants,0,.01,.002,.164*w,.099,.106*sqrt(w))
  tailor(waist,shirt,[
    [.006,.078,.074],[.01,.156,.105],[.029,.171,.112],[.078,.177,.117],
    [.132,.167,.114],[.229,.153,.099],[.319,.172,.106],[.366,.187*b,.112],
    [.404,.201*b,.11],[.43,.193*b,.103],[.453,.145*b,.093],
    [.466,.085,.08],[.453,.044,.041]
  ],28,.0028)
  tailor(waist,hem,[[.012,.155,.102],[.016,.168,.111],[.042,.176,.115],[.045,.172,.108]])
  if(tee){
    tailor(waist,hem,[[.454,.109,.088],[.464,.099,.086],[.47,.074,.079]])
    // two stitched stripes over the chest
    for(const yy of [.261,.288]){
      const contour=y=>[y,.158+(y-.229)*.222,.103+(y-.229)*.084]
      tailor(waist,white,[contour(yy),contour(yy+.013)],28,0)
    }
  }else if(coat){
    const trim=material(tone(c.shirt,.65))
    tailor(waist,white,[[.315,.058,.109],[.444,.103,.111],[.463,.08,.087]])
    for(const s of [-1,1]){
      stitch(waist,trim,.012,[[s*.082,.452,-.076],[s*.057,.386,-.112],[s*.011,.307,-.11],[s*.009,.245,-.102],[s*.01,.12,-.118],[s*.01,.03,-.114]])
    }
    for(let j=0;j<4;j++){
      const yy=.076+j*.066
      bulb(waist,P.brass,0,yy,-.113+.013*(yy>.18),.012,.012,.008,12)
    }
  }else{
    bulb(waist,hem,0,.416,.088,.155,.077,.092)
    for(const s of [-1,1]){
      stitch(waist,white,.0038,[[s*.055,.439,-.101],[s*.057,.39,-.113],[s*.049,.344,-.111],[s*.051,.301+.024*s,-.111]])
      bulb(waist,P.brass,s*.051,.298+.024*s,-.111,.005,.009,.004,10)
      stitch(waist,hem,.004,[[s*.113,.098,-.094],[s*.09,.155,-.097],[s*.068,.195,-.096]])
    }
    stitch(waist,hem,.003,[[-.068,.195,-.096],[0,.197,-.105],[.068,.195,-.096]])
  }
  // A small sprout sewn onto the garment
  for(const s of [-1,1]){
    const leaf=bulb(waist,s===1?P.brass:white,.102+.008*s,.342,-.091,.008,.016,.0045,12)
    leaf.rotation.z=-s*.59
  }
  for(const s of [-1,1]){
    const arm=group(chest,s*.185*b*w,.397,0), fore=group(arm,0,-.237,0)
    const hand=group(fore,0,-.252,0)
    hand.name=s<0?'左手':'右手'
    const relaxed=group(hand),closed=group(hand)
    rig.arms.push({s,arm,fore,hand,relaxed,closed})
    bulb(arm,shirt,0,-.015,0,.073,.076,.069)
    tailor(arm,shirt,tee?[
      [-.175,.064,.065],[-.144,.068,.07],[-.079,.07,.07],[-.009,.072,.069],[.023,.059,.058]
    ]:[
      [-.257,.055,.055],[-.213,.063,.066],[-.131,.062,.061],[-.092,.067,.066],[-.026,.072,.069],[.019,.064,.064]
    ],16,.0022)
    if(tee){
      bulb(arm,skin,0,-.184,0,.048,.096,.047)
      tailor(arm,hem,[[-.179,.066,.067],[-.166,.068,.069]],16)
    }
    bulb(fore,tee?skin:shirt,0,0,0,tee?.044:.061)
    if(tee){
      tailor(fore,skin,[[-.217,.033,.033],[-.161,.035,.036],[-.058,.048,.048],[.002,.043,.044]],16)
    }else{
      tailor(fore,shirt,[[-.199,.046,.041],[-.178,.057,.058],[-.109,.062,.061],[-.042,.065,.063],[.016,.057,.057]],16,.0025)
      tailor(fore,hem,[[-.219,.045,.045],[-.181,.05,.049]],16)
    }
    bulb(fore,skin,0,-.218,0,.033,.036,.032)
    bulb(relaxed,skin,0,0,-.006,.04,.058,.038)
    bulb(relaxed,skin,-s*.025,.012,-.035,.021,.028,.018,12)
    // In a grip the wrist turns independently of the elbow. Fingertips curl
    // around the near edge and the thumb opposes them on the other side.
    bulb(closed,skin,.009*s,0,0,.029,.043,.034)
    for(let i=0;i<4;i++){
      const y=.0255-.0168*i,x=s*(-.044+.002*i)
      const line=[[.022*s,y,-.004],[.006*s,y,-.026],[-.013*s,y,-.039],[x*.8,y,-.043],[x,y-.002,-.036]]
      stitch(closed,skin,.0092,line,9)
      bulb(closed,skin,...line[4],.0092,.0092,.0092,10)
    }
    stitch(closed,skin,.013,[[.01*s,.013,.022],[-.015*s,.025,.029],[-.039*s,.023,.02]],10)
    bulb(closed,skin,-.039*s,.023,.02,.013,.013,.013,10)
    const thigh=group(body,s*.087*w,0,0), shin=group(thigh,0,-.351,0), foot=group(shin,0,-.349,0)
    thigh.name=s<0?'左腿':'右腿'
    rig.legs.push({s,thigh,shin,foot})
    bulb(thigh,pants,0,-.022,0,.083*w,.093,.097)
    tailor(thigh,pants,[[-.363,.064,.066],[-.316,.071,.072],[-.278,.075,.078],[-.174,.079*w,.084],[-.086,.087*w,.094],[.014,.079*w,.091]],18,.0022)
    bulb(shin,pants,0,0,0,.066,.069,.068)
    tailor(shin,pants,[[-.318,.059,.055],[-.293,.062,.064],[-.27,.064,.062],[-.213,.064,.066],[-.175,.067,.07],[-.083,.071,.071],[.019,.066,.067]],18,.0022)
    tailor(shin,cuff,[[-.325,.063,.065],[-.321,.068,.067],[-.284,.069,.067],[-.281,.066,.064]],18)
    bulb(foot,white,0,.014,0,.048,.063,.048)
    tailor(foot,sole,[[-.094,.001,.001,-.05],[-.094,.061,.113,-.05],[-.09,.071,.122,-.05],[-.067,.072,.124,-.05],[-.059,.064,.119,-.05]])
    tailor(foot,shoes,[[-.073,.07,.122,-.05],[-.058,.071,.118,-.05],[-.033,.064,.11,-.05],[-.022,.064,.088,-.03],[-.015,.059,.061,-.012],[.008,.054,.049,0],[.01,.045,.045,0]])
    for(let j=0;j<3;j++){
      const yy=-.028+.01*j,zz=-.119+.018*j
      stitch(foot,white,.0036,[[-.03,yy-.004,zz],[0,yy+.003,zz],[.03,yy-.004,zz]],6)
    }
  }
  combineRigidParts(o)
  animateAvatar(o,'idle',0)
  return o
}

// The resident's body stays available to both mirrors. Only the forearms
// remain on the normal camera layer when looking out through their eyes.
export function separateArms(o){
  o.traverse(m=>{if(m.isMesh)m.layers.set(1)})
  for(const {fore} of skeleton.get(o).arms)fore.traverse(m=>m.layers.set(0))
}

export function animateAvatar(o,pose='idle',seconds=0,grip=null){
  const r=skeleton.get(o)
  if(!r)return
  const {body,chest,head,c}=r
  const run=pose==='run',walk=pose==='walk'||run,sit=pose==='sit',lie=pose==='lie',hold=pose==='carry'||!!grip
  const crouch=pose==='crouch'
  const careful=!!(grip?.[0]&&grip?.[1])
  const t=seconds*(run?10.2:7.15), breathe=sin(seconds*2.2)
  const swing=walk?sin(t):0
  const squatAngle=1.394,ankle=-1.282
  const squatHip=.094+.351*cos(squatAngle)+.349*cos(ankle)
  body.position.set(0,lie?0:sit?.096:crouch?squatHip:.795,crouch?.218:0)
  body.rotation.set(lie?PI/2:0,swing*(hold?.026:.072),walk?.03*swing:0)
  const shift=grip?.[0]&&grip?.[1]?(grip[0][0]+grip[1][0])*.5:0
  const twist=Number.isFinite(shift)&&Math.abs(shift)>.08?clamp(-shift*2.44,-.62,.62):0
  chest.rotation.set(hold?-.035:lie?.035:crouch?-.475:sit?-.085:run?-.196:walk?-.046:.009*breathe,walk&&!hold?-.17*swing:twist+.012*breathe,0)
  head.rotation.set(lie?-.083:crouch?.345:sit?-.015:run?.125:walk?.035:.017*breathe,.062*sin(seconds*.97)-twist,.014*sin(seconds*1.43))
  for(let i=0;i<2;i++){
    const blink=abs(((seconds+.4)%3.88)-.87)
    r.eyes[i].scale.y=(lie||c.expression==='wink'&&!i)?.065:clamp(blink/.088,.065,1)
  }
  let floorY=Infinity
  if(walk)body.updateMatrix()
  for(const {s,thigh,shin,foot} of r.legs){
    const cycle=s*swing, lift=walk?max(0,cos(t)*s):0
    const a=crouch?squatAngle:sit?1.52:lie?.011:walk&&careful?(run?.371:.313)*cycle+.05+.071*lift:walk?(run?.87:.51)*cycle+.073+(run?.26:.083)*lift:.026
    const k=crouch?ankle-squatAngle:sit?-1.416:lie?-.068:-.054-lift*(careful?.517:run?1.17:.718)
    thigh.rotation.set(a,0,s*(sit?.081:lie?.036:.013))
    shin.rotation.x=k
    foot.rotation.set(crouch?-ankle:lie?-.31:-(a+k)*.72-lift*(run?.46:.25),-s*.071,0)
    if(walk){
      thigh.updateMatrix();shin.updateMatrix();foot.updateMatrix()
      const m=r.toSole.copy(body.matrix).multiply(thigh.matrix).multiply(shin.matrix).multiply(foot.matrix).elements
      // Lowest point on the elliptical heel/toe ring in the avatar's local frame.
      floorY=min(floorY,m[13]-.094*m[5]-.05*m[9]-Math.hypot(.061*m[1],.113*m[9]))
    }
  }
  if(walk)body.position.y-=floorY-(run&&!careful?.128*Math.pow(swing,4):0)
  if(grip){body.updateMatrix();chest.updateMatrix()}
  for(const {s,arm,fore,hand:palm,relaxed,closed} of r.arms){
    const hand=grip?.[s<0?0:1]
    if(Array.isArray(hand)&&hand.length===3&&hand.every(Number.isFinite)){
      relaxed.visible=false;closed.visible=true
      // Two-link reach in chest space. The elbow bends down and away from the torso.
      const wrist=vector(...hand).applyMatrix4(body.matrix.clone().multiply(chest.matrix).invert()).sub(arm.position)
      const d=clamp(wrist.length(),.055,.487),axis=wrist.normalize()
      const along=(.237**2-.252**2+d*d)/(2*d),bend=vector(.48*s,-1,.08)
      bend.addScaledVector(axis,-axis.dot(bend)).normalize()
      const elbow=axis.clone().multiplyScalar(along).addScaledVector(bend,sqrt(max(0,.237**2-along**2)))
      const foreDir=axis.multiplyScalar(d).sub(elbow).normalize()
      arm.quaternion.setFromUnitVectors(vector(0,-1,0),elbow.normalize())
      fore.quaternion.setFromUnitVectors(vector(0,-1,0),foreDir.applyQuaternion(arm.quaternion.clone().invert()))
      palm.quaternion.copy(body.quaternion).multiply(chest.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).invert()
      if(twist)palm.rotateY(twist)
      continue
    }
    relaxed.visible=true;closed.visible=false;palm.quaternion.identity()
    const holding=hold&&!grip
    const idle=.127+.05*(c.build-1)
    const a=holding?1.304:crouch?1.01:sit?.29:lie?.02:walk?-.12-s*swing*(run?.76:.49):-.094+.023*breathe
    arm.rotation.set(a,holding?s*.102-.183:0,s*(sit?.058:lie?.147:holding?.088:idle))
    fore.rotation.set(holding?.443:crouch?.551:sit?.876:lie?.049:run?1.089:walk?.348:.176,0,sit?-s*.338:holding?-s*.244:-s*.057)
  }
}

export function disposeAvatar(avatar){
  if(!avatar)return
  const mats=new Set()
  avatar.traverse(x=>{x.geometry?.dispose(); if(x.material)mats.add(x.material)})
  mats.forEach(m=>m.dispose())
  avatar.removeFromParent()
  skeleton.delete(avatar)
}

let model
async function inferPortrait(file){
  // Process only in this browser. Neither the source pixels nor landmarks are
  // attached to the avatar, persisted, or handed to the multiplayer transport.
  const image=new Image(), url=URL.createObjectURL(file)
  const canvas=document.createElement('canvas')
  try{
    image.src=url
    try{await image.decode()}catch{throw Error('照片读不出来，可以试试 JPG 或 PNG。')}
    const rate=min(1,850/max(image.naturalWidth,image.naturalHeight))
    canvas.width=max(1,Math.round(image.naturalWidth*rate))
    canvas.height=max(1,Math.round(image.naturalHeight*rate))
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    const api=model??=createLandmarks()
    let found
    for(const inputSize of [320,480]){
      found=await api.detectSingleFace(canvas,new api.TinyFaceDetectorOptions({inputSize,scoreThreshold:.28})).withFaceLandmarks(true)
      if(found)break
    }
    if(!found)throw Error('没找到清晰的脸。请选一张正脸占比较大的单人照。')
    const p=found.landmarks.positions
    const d=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y)
    const eyeGap=.5*(d(36,45)+d(39,42)), eyeWidth=(d(36,39)+d(42,45))/2
    const w=d(0,16),h=d(27,8), jaw=d(4,12)/w, chin=d(33,8)/w
    if(!(w>32&&h>26&&eyeGap>14))throw Error('脸部细节太小，可以先裁剪照片。')
    const result={
      width:1+(w/h-1.27)*.37, jaw:1+(jaw-.742)*1.05,
      eyes:1+(eyeWidth/w-.206)*3.7, gap:1+(eyeGap/w-.436)*1.46,
      eyesY:clamp((.773-d(39,8)/w)*.095,-.015,.015),
      eyebrows:1+((d(17,21)+d(22,26))*.5/w-.246)*2.4,
      nose:1+(d(31,35)/w-.238)*2.7, mouth:1+(d(48,54)/w-.365)*2.16,
      chin:1+(chin-.408)*.85, smile:1+(d(57,8)-d(48,8)+w*.122)/w*3.4,
      expression:d(62,66)/w>.041?'bright':'smile'
    }
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data
    const sample=(areas,r)=>{
      const colors=[]
      for(const [x,y] of areas){
        for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
          const px=Math.round(x+r*i*.25),py=Math.round(y+r*j*.25)
          if(px<0||py<0||px>=canvas.width||py>=canvas.height)continue
          const idx=(py*canvas.width+px)*4
          if(rgba[idx+3]>204)colors.push(Array.from(rgba.slice(idx,idx+3)))
        }
      }
      if(colors.length<12)return null
      return [0,1,2].map(k=>colors.map(q=>q[k]).sort((a,b)=>a-b)[colors.length>>1])
    }
    const hex=arr=>'#'+arr.map(k=>Math.round(clamp(k,0,255)).toString(16).padStart(2,'0')).join('')
    const cheeks=sample([[mix(p[2].x,p[31].x,.55),p[31].y],[mix(p[14].x,p[35].x,.55),p[35].y]],w*.049)
    if(cheeks){
      const lightBias=clamp((175-cheeks[1])*.22,-20,30)
      result.skin=hex(cheeks.map((v,k)=>mix(v+lightBias,[235,179,143][k],.16)))
    }
    const roots=sample([18,20,23,25].map(i=>[p[i].x,p[i].y-w*.217]),w*.063)
    if(roots&&max(...roots)<183&&max(...roots)-min(...roots)<106){
      result.hair=hex(roots.map((v,k)=>v*.84+[14,11,10][k]))
    }
    for(const k in result)if(typeof result[k]==='number')result[k]=Number(result[k].toFixed(3))
    return result
  }finally{
    URL.revokeObjectURL(url)
    image.removeAttribute('src')
    canvas.width=canvas.height=1
  }
}

const editorCss=`
:host {all:initial; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; font-size:14px; color:var(--paper); --accent:var(--gold); --border:var(--rule); color-scheme:dark}
*,*::before,*::after{box-sizing:border-box}
dialog{padding:0;border:0;border-radius:12px;margin:auto;color:inherit;background:var(--night);width:min(930px,96vw);max-width:none;height:min(710px,94dvh);max-height:none;box-shadow:0 24px 60px #10251f40;overflow:hidden}
dialog::backdrop{background:#020e234d;backdrop-filter:blur(7px)}
button, label[for], select,input{font:inherit;color:inherit;cursor:pointer}
button,label[for]{display:inline-flex;align-items:center;justify-content:center;gap:7px;background:none;border:0;padding:0 13px;min-height:34px;border-radius:6px;white-space:nowrap}
button:hover,label[for]:hover{background:var(--wash);color:var(--accent)}
button:focus-visible, input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
button.active,.tab.active{background:var(--wash);color:var(--accent);font-weight:600;box-shadow:0 1px 6px #35443715}
main{height:100%;display:grid;grid-template-columns:1fr 1.09fr;grid-template-rows:auto minmax(0,1fr) auto}
header,footer{grid-column:1/-1;display:flex;align-items:center;padding:17px 24px;gap:10px}
header{border-bottom:1px solid var(--border)}
header strong{font:650 21px/1.4 var(--serif);letter-spacing:.08em}
.close{font-size:22px;margin-left:auto;width:35px;padding:0}
footer{border-top:1px solid var(--border)}
footer .save{background:var(--accent);color:var(--ink);min-height:40px;padding:0 27px;font-weight:600}
footer .save:hover{background:#ffedc1}
.reset{margin-right:auto;color:var(--muted);padding:0 4px;font-size:13px}
.stage{position:relative;overflow:hidden;background:radial-gradient(ellipse at center 35%,#dbe4e9,#899eab);min-height:0;isolation:isolate}
canvas{display:block;height:100%;width:100%;cursor:grab;touch-action:none}
canvas:active{cursor:grabbing}
.stage-nav{position:absolute;top:16px;left:16px;display:flex;padding:3px;background:var(--night);border-radius:6px}
.stage-nav button{font-size:12px;min-height:29px}
.drag{position:absolute;bottom:17px;left:50%;transform:translateX(-50%);color:var(--paper);pointer-events:none;font-size:12px;white-space:nowrap;display:flex;align-items:center;gap:5px;text-shadow:var(--shadow)}
section{min-height:0;padding:19px 23px 13px;display:flex;flex-direction:column}
.upload{display:flex;gap:15px;align-items:center;padding:0 0 12px}
.photo{background:var(--wash);color:var(--accent);font-weight:600;min-height:40px}
.photo.busy{opacity:.52;pointer-events:none}
small{color:var(--muted);font-size:12px;line-height:1.55}
.feedback{font-size:12px;line-height:1.55;color:var(--accent)}
.feedback:not(:empty){padding-bottom:11px}
nav{display:flex;background:var(--wash);border-radius:6px;padding:4px;gap:2px}
nav button{flex:1;font-size:13px;color:var(--muted)}
.scroll{flex:1;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;padding:9px 5px 12px 0}
.row{display:grid;grid-template-columns:66px 1fr auto;gap:9px;align-items:center;min-height:47px;border-bottom:1px solid var(--border)}
.row>span{font-size:13px;color:var(--paper)}
.row:last-child{border:0}
input[type=range]{min-width:32px;width:100%;appearance:none;background:linear-gradient(to right,var(--accent) var(--fill),var(--rule) var(--fill));height:4px;border-radius:5px;margin:0}
input[type=range]::-webkit-slider-thumb{appearance:none;width:16px;height:16px;border-radius:50%;border:3px solid #fff;background:var(--accent);box-shadow:0 0 0 1px #90a399,0 2px 4px #35463727}
input[type=range]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;border:3px solid #fff;background:var(--accent);box-shadow:0 0 0 1px #90a399}
output{min-width:50px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums;text-align:right}
.choices{display:flex;gap:5px;grid-column:2/-1;flex-wrap:wrap;padding:7px 0}
.choices button{font-size:13px;padding:0 12px;background:var(--wash);min-height:31px}
.choices button.active{background:#ffdc901a;box-shadow:none}
.chips{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:7px 0}
.chips button{min-height:24px;height:24px;width:24px;border-radius:50%;border:1px solid #28251919;padding:0}
.chips .active{outline:1.5px solid var(--accent);outline-offset:2px}
input[type=color]{border:0;width:29px;height:29px;background:none;padding:0}
input[type=color]::-webkit-color-swatch-wrapper{padding:2px}
input[type=color]::-webkit-color-swatch{border:1px solid #28251922;border-radius:6px}
details{margin-top:16px;font-size:11px;color:var(--muted)}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:730px){
dialog{width:100vw;height:100dvh;border-radius:0}
main{grid-template-columns:100%;grid-template-rows:auto minmax(130px,34dvh) minmax(0,1fr) auto}
header,footer{padding:9px 15px}
header strong{font-size:17px}
section{padding:12px 16px 3px}
.stage-nav{top:9px;left:9px}.stage-nav button{padding:0 9px}
.drag{bottom:10px;left:12px;transform:none;font-size:10px}
.choices button{padding:0 9px;font-size:12px}
.upload{padding-bottom:8px}.chips{gap:7px}.chips button{min-height:21px;height:21px;width:21px}
.row{grid-template-columns:54px 1fr auto;min-height:44px;gap:6px}
}
@media(max-height:580px) and (orientation:landscape){
dialog{height:100dvh;width:100vw;border-radius:0}
main{grid-template-columns:.72fr 1.28fr;grid-template-rows:auto minmax(0,1fr) auto}
header,footer{padding:5px 14px}section{padding:9px 13px}.drag{display:none}
}
`

export function editAvatar(config,onSave,onClose){
  if(document.querySelector('home-avatar-editor'))return
  const host=document.createElement('home-avatar-editor')
  document.body.append(host)
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`
  <style>${editorCss}</style>
  <dialog aria-labelledby="avatarHeading">
    <main>
      <header><strong id="avatarHeading">我的形象</strong><button class="close" aria-label="关闭">×</button></header>
      <div class="stage">
        <canvas aria-label="拖动旋转形象"></canvas>
        <div class="stage-nav"><button class="full active">全身</button><button class="face">面部</button></div>
        <div class="drag"><svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11C3 10.6 1 9 1 7C1 4.7 4.7 3 9 3S17 4.7 17 7C17 9 15 10.5 11 11M5 8.6L7.5 11 5 13"/></svg>拖动旋转</div>
      </div>
      <section>
        <div class="upload">
          <button class="photo"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="16" height="14" rx="3"/><circle cx="7" cy="8" r="1.55"/><path d="m3 15 4-4 2.4 2.4 4.1-4.1 4 4"/></svg>照片 AI 捏脸</button>
          <input hidden type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/avif">
          <small>选择单人正脸照。照片仅在本机分析，保存后可与朋友分享形象。</small>
        </div>
        <div class="feedback" aria-live="polite"></div>
        <nav aria-label="形象设置">
          <button class="tab active">五官</button><button class="tab">发型</button><button class="tab">体型</button><button class="tab">穿搭</button>
        </nav>
        <div class="scroll"></div>
      </section>
      <footer><button class="reset">恢复默认</button><button class="back">取消</button><button class="save">保存形象</button></footer>
    </main>
  </dialog>`
  const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s))
  const modal=$('dialog'), canvas=$('canvas'), list=$('.scroll'), status=$('.feedback')
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(min(devicePixelRatio||1,2))
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,16)
  const softbox=new THREE.DirectionalLight(0xfff1df,2.16)
  softbox.position.set(-3,4,-4)
  const rim=new THREE.DirectionalLight(0xffe5c4,2.36)
  rim.position.set(2,4,3)
  scene.add(softbox,rim,new THREE.HemisphereLight(0xfffdf7,0xe9e2db,1.81))
  // A feathered contact shadow follows the body scale.
  const decal=document.createElement('canvas')
  decal.width=decal.height=128
  const draw=decal.getContext('2d')
  const grad=draw.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'#6f543f74')
  grad.addColorStop(.55,'#6f543f28')
  grad.addColorStop(1,'#6f543f00')
  draw.fillStyle=grad
  draw.fillRect(0,0,128,128)
  const shadeMap=new THREE.CanvasTexture(decal)
  const shadow=surface(scene,new THREE.PlaneGeometry(1.05,.64),new THREE.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false}),0,-.006,0)
  shadow.rotation.x=-PI/2
  let cfg=normalized(config), character,angle=-.17,drag=null,tab=0,closeup=false,disposed=false,busy=false
  let changed=true,frameHandle,start=performance.now()
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w||!h)return
    const scale=cfg.height/165
    const aspect=w/h
    const span=closeup?max(.72,.58/aspect):max(2.122,1.09/aspect)
    camera.top=span/2; camera.bottom=-camera.top
    camera.right=camera.top*aspect;camera.left=-camera.right
    camera.updateProjectionMatrix()
    const aim=(closeup?1.411:.817)*scale
    camera.position.set(0,aim+(closeup?.095:.65),-5*scale)
    camera.lookAt(0,aim,0)
    camera.zoom=1/scale
    camera.updateProjectionMatrix()
    renderer.setSize(w,h,false)
    shadow.scale.setScalar(scale)
  }
  const observer=new ResizeObserver(resize)
  function selectZoom(next){
    closeup=next
    $('.full').classList.toggle('active',!next)
    $('.face').classList.toggle('active',next)
    resize()
  }
  $('.full').onclick=()=>selectZoom(false)
  $('.face').onclick=()=>selectZoom(true)
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,angle}}
  canvas.onpointermove=e=>{if(drag)angle=drag.angle+(e.clientX-drag.x)*.013}
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null}
  canvas.ondblclick=()=>{angle=0}
  function drawFrame(now){
    if(disposed)return
    if(changed){
      disposeAvatar(character)
      character=createAvatar(cfg)
      scene.add(character)
      changed=false
      resize()
    }
    animateAvatar(character,'idle',(now-start)/1000)
    character.rotation.y=angle
    renderer.render(scene,camera)
    frameHandle=requestAnimationFrame(drawFrame)
  }

  function row(label){
    const line=document.createElement('div')
    line.className='row'
    line.setAttribute('role','group')
    line.setAttribute('aria-label',label)
    const title=document.createElement('span')
    title.textContent=label
    line.append(title);list.append(line)
    return line
  }
  function slider(label,k){
    const line=row(label)
    const [lo,hi]=limits[k]
    const r=document.createElement('input'),out=document.createElement('output')
    r.type='range';r.min=lo;r.max=hi;r.step=k==='height'?1:k==='eyesY'?.001:.01
    r.value=cfg[k]
    r.setAttribute('aria-label',label)
    const point=()=>{
      const n=Number(r.value)
      r.style.setProperty('--fill',((n-lo)/(hi-lo)*100)+'%')
      out.textContent=k==='height'?n+' cm':k==='eyesY'?Math.round(n*1000)+' mm':Math.round(n*100)+'%'
    }
    point()
    r.oninput=()=>{cfg[k]=Number(r.value);point();changed=true}
    line.append(r,out)
  }
  function choices(label,k,values){
    const line=row(label), zone=document.createElement('div')
    zone.className='choices'
    for(const [name,value] of values){
      const b=document.createElement('button')
      b.textContent=name
      b.classList.toggle('active',cfg[k]===value)
      b.setAttribute('aria-pressed',cfg[k]===value)
      b.onclick=()=>{
        cfg[k]=value;changed=true
        for(const x of zone.children){
          x.classList.toggle('active',x===b)
          x.setAttribute('aria-pressed',x===b)
        }
      }
      zone.append(b)
    }
    line.append(zone)
  }
  function colors(label,k,palette){
    const line=row(label),zone=document.createElement('div')
    zone.className='chips'
    const picker=document.createElement('input')
    picker.type='color'
    picker.value=cfg[k]
    picker.title='自选'+label
    picker.setAttribute('aria-label',picker.title)
    const apply=value=>{
      cfg[k]=value;changed=true
      for(const b of zone.children){
        b.classList.toggle('active',b.dataset.rgb===value)
        b.setAttribute('aria-pressed',b.dataset.rgb===value)
      }
    }
    picker.oninput=()=>apply(picker.value)
    palette.forEach((value,i)=>{
      const b=document.createElement('button')
      b.dataset.rgb=value
      b.style.backgroundColor=value
      b.setAttribute('aria-label',label+' '+(i+1))
      b.classList.toggle('active',cfg[k]===value)
      b.setAttribute('aria-pressed',cfg[k]===value)
      b.onclick=()=>{picker.value=value;apply(value)}
      zone.append(b)
    })
    line.append(zone,picker)
  }
  function populate(){
    list.replaceChildren()
    list.scrollTop=0
    const wardrobe=['#efe8d9','#487d74','#829ab4','#e8ae96','#d7a343','#9e5f61','#344252','#292929']
    switch(tab){
      case 0:
        choices('表情','expression',[['微笑','smile'],['开怀','bright'],['放松','calm'],['眨眼','wink']])
        colors('肤色','skin',['#ffe2ca','#f5c8ac','#f0bb96','#dda180','#c48660','#a86546','#754632','#4b3029'])
        slider('脸宽','width');slider('下颌','jaw');slider('下巴','chin');slider('眼睛','eyes')
        slider('眼距','gap');slider('眼高','eyesY');slider('眉毛','eyebrows')
        colors('瞳色','iris',['#381e1a','#654034','#987047','#365a4c','#436076','#6b6880'])
        slider('鼻尖','nose');slider('嘴宽','mouth');slider('笑意','smile')
        break
      case 1:
        choices('发型','hairstyle',[['短发','short'],['波波头','bob'],['长发','long'],['丸子头','bun']])
        colors('发色','hair',['#201b1b','#422f2a','#764532','#b06f4b','#deb578','#939291','#815869','#2c3c52'])
        choices('眼镜','glasses',[['不戴',false],['圆框',true]])
        break
      case 2:
        slider('身高','height');slider('体型','build');slider('肩宽','shoulders')
        break
      case 3:
        choices('上衣','outfit',[['连帽衫','hoodie'],['短袖','tee'],['开衫','cardigan']])
        colors('上衣色','shirt',wardrobe)
        colors('长裤色','pants',wardrobe)
        colors('运动鞋','shoes',['#f8f1de','#f3abad','#764532','#829ab4','#bba393','#779989','#2c3c52','#292929'])
        break
    }
    $$('.tab').forEach((b,i)=>{b.classList.toggle('active',tab===i);b.setAttribute('aria-pressed',tab===i)})
    const detail=document.createElement('details')
    detail.innerHTML='<summary>本地模型与许可</summary><pre></pre>'
    detail.querySelector('pre').textContent=MODEL_LICENSE
    list.append(detail)
  }
  $$('.tab').forEach((btn,i)=>btn.onclick=()=>{tab=i;populate();selectZoom(tab<2)})
  $('.reset').onclick=()=>{cfg=normalized(defaultAvatar);changed=true;angle=-.17;populate();status.textContent=''}
  const upload=$('input[type=file]'),photo=$('.photo')
  photo.onclick=()=>upload.click()
  upload.onchange=async()=>{
    const file=upload.files?.[0]
    upload.value=''
    if(!file||disposed||busy)return
    busy=true
    photo.disabled=true
    photo.classList.add('busy')
    status.textContent='正在本机分析照片中的五官…'
    try{
      const patch=await inferPortrait(file)
      if(disposed)return
      cfg=normalized({...cfg,...patch})
      tab=0;angle=0;changed=true
      selectZoom(true);populate()
      status.textContent='已根据 68 个特征点调整五官，并尝试提取肤色和发色。可继续手动微调。'
    }catch(error){
      if(disposed)return
      const msg=String(error.message||'')
      status.textContent=/^[一-龥]/.test(msg)?msg:'照片分析没有完成，可更换照片或手动调整。'
    }finally{
      photo.disabled=false
      photo.classList.remove('busy')
      busy=false
    }
  }
  function finish(save=false){
    if(disposed)return
    disposed=true
    cancelAnimationFrame(frameHandle)
    observer.disconnect()
    disposeAvatar(character)
    shadow.geometry.dispose()
    shadow.material.dispose()
    shadeMap.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    modal.close()
    host.remove()
    if(save)onSave?.({...cfg})
    onClose?.()
  }
  modal.oncancel=e=>{e.preventDefault();finish()}
  modal.onclose=()=>finish()
  modal.onkeydown=e=>e.stopPropagation()
  $('.save').onclick=()=>finish(true)
  $('.back').onclick=$('.close').onclick=()=>finish()
  modal.showModal()
  observer.observe(canvas)
  populate()
  drawFrame(performance.now())
  return ()=>finish()
}
