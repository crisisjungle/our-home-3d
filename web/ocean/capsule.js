import * as T from 'three'
import {cottage,anchor} from '../airship/cottage.js'
import {envelope,envelopeIndices} from '../airship/envelope.js'
import {packing,strand,perBundle} from '../airship/lift.js'
import {seeded} from './chart.js'

const {sin,cos,PI,pow,abs}=Math
const {smoothstep:step,lerp}=T.MathUtils
const tau=PI*2,forward=new T.Vector3(0,1,0)
const honey=0xffaf22,lemon=0xffd952,mint=0x46cdb1,lagoon=0x08737e,peach=0xf76545,brass=0xd18934,navy=0x163a56,ivory=0xfff1cb

function parts(){
  const root=new T.Group(),paints=new Map()
  function material(color){
    if(color?.isMaterial)return color
    if(!paints.has(color))paints.set(color,new T.MeshPhongMaterial({
      color,shininess:color===brass?69:36,specular:color===brass?0xd9923e:0x494036
    }))
    return paints.get(color)
  }
  function joint(parent,x,y,z,name){
    const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o
  }
  function shape(parent,g,color,x,y,z){
    const o=new T.Mesh(g,material(color))
    o.position.set(x,y,z);parent.add(o);o.castShadow=o.receiveShadow=true;return o
  }
  function oval(parent,x,y,z,a,b,c,color){
    const o=shape(parent,new T.SphereGeometry(1,32,18),color,x,y,z)
    o.scale.set(a,b,c);return o
  }
  function ring(parent,x,y,z,r,w,color){
    return shape(parent,new T.TorusGeometry(r,w,12,56),color,x,y,z)
  }
  function rod(parent,a,b,r,color,R=r){
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)),len=dir.length()
    const o=shape(parent,new T.CylinderGeometry(R,r,len,24),color,...a)
    o.position.addScaledVector(dir,.5);o.quaternion.setFromUnitVectors(forward,dir.normalize());return o
  }
  return {root,joint,shape,oval,rod,ring}
}

function house(root,shape,clock){
  const wall=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,specular:0x191918,shininess:21})
  wall.onBeforeCompile=shader=>{
    shader.uniforms.drop=clock
    shader.vertexShader='attribute float kind;varying vec3 plank;varying float tag;uniform float drop;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Fold the steps up inside the new bow, around their top riser.
        if(position.x<-.5&&position.z<-7.36&&position.y<1.36){
          float a=1.38*smoothstep(3.,4.65,drop);
          vec2 v=position.yz-vec2(.05,-7.36);
          transformed.yz=vec2(.05,-7.36)+mat2(cos(a),sin(a),-sin(a),cos(a))*v;
        }
        plank=position;tag=kind;
      `)
    shader.fragmentShader='varying vec3 plank;varying float tag;uniform float drop;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(abs(tag-3.)<.1){
        float shade=.5+.5*sin(2.78*(plank.x+plank.z)+.94*plank.y);
        vec3 glass=mix(vec3(.031,.13,.19),vec3(.47,.79,1.),shade);
        outgoingLight=mix(glass,vec3(1.25,.53,.11)*(.86+.33*shade),smoothstep(3.8,6.,drop)*.83);
      }
      if(abs(tag-4.)<.1)outgoingLight=vec3(1.,.7,.2);
      if(drop>6.)outgoingLight*=1.+.11*sin(plank.x*5.+drop*2.+1.17*plank.y);
      #include <opaque_fragment>
    `)
  }
  const geometry=cottage()
  geometry.computeVertexNormals()
  shape(root,geometry,wall,0,0,0).name='原来的飞屋 · 山墙与飘窗'
}

function bouquet(root,count){
  const {slots}=packing(),load=slots.slice(0,count)
  const material=new T.MeshPhongMaterial({specular:0x878997,shininess:64})
  const g=envelope(16)
  const {indices,full,coarse}=envelopeIndices(g,16)
  g.setIndex(indices.slice(full,full+coarse))
  const balloons=new T.InstancedMesh(g,material,count),dummy=new T.Object3D()
  const rig=new T.Group();root.add(rig);rig.position.set(...anchor)
  rig.add(balloons);balloons.frustumCulled=false
  balloons.name='彩球 · 收束进烟囱'
  const cordGeometry=new T.BufferGeometry()
  const lines=load.filter(b=>!b.below),arr=new T.Float32BufferAttribute(new Float32Array(lines.length*24),3)
  cordGeometry.setAttribute('position',arr)
  const cords=new T.LineSegments(cordGeometry,new T.LineBasicMaterial({color:0xe9d7b5,transparent:true,opacity:.24}))
  cords.frustumCulled=false;rig.add(cords)
  // Mount all columns on one winding drum. A radius-based delay used to
  // leave a vertical needle of balloons after the outer trains disappeared.
  // The cords and knots must meet even when the winch reverses in a swell.
  load.forEach((b,i)=>{
    balloons.setColorAt(i,new T.Color(b.dye))
    dummy.position.set(b.x,b.y,b.z)
    dummy.scale.setScalar(b.size)
    dummy.updateMatrix();balloons.setMatrixAt(i,dummy.matrix)
  })
  let j=0
  for(const b of lines)for(let i=0;i<4;i++)for(const v of [i/4,(i+1)/4]){
    const [x,y,z]=strand(b,v)
    arr.setXYZ(j++,x,y,z)
  }
  return (time,t)=>{
    const turn=step(t,.76,3.08),k=1-turn
    const tension=sin(PI*turn)
    rig.visible=k>.002
    if(!rig.visible)return
    rig.rotation.set(.018*sin(time*.83),.03*cos(time*.41)+.87*turn,.022*cos(time*.75))
    rig.scale.set(k,k*(1-.097*tension),k)
    cords.material.opacity=.24*step(k,.12,.56)
  }
}

function fairing(){
  const g=new T.SphereGeometry(1,84,46),p=g.attributes.position
  const rounded=(x,e)=>Math.sign(x)*pow(abs(x),e)
  for(let i=0;i<p.count;i++){
    const z=rounded(p.getZ(i),.77),y=p.getY(i),x=p.getX(i)
    p.setXYZ(i,rounded(x,.71)*(5.09-.29*z),rounded(y,.77)*2.263-.92+.24*z*z,9.32*z-.68)
  }
  g.computeVertexNormals();return g
}

export function capsule(balloonCount=9*perBundle,fromFlight=false){
  const {root,joint,shape,oval,ring,rod}=parts(),clock={value:0}
  // Aerial flight points down +Z. The swimmer points down -Z. Keep the
  // porch on the same end of the vessel through both changes of medium.
  const deck=fromFlight?joint(root,0,0,0,'飞屋甲板'):root
  if(fromFlight)deck.rotation.y=PI
  house(deck,shape,clock)
  const fly=bouquet(deck,balloonCount)
  const keel=joint(root,0,0,0,'琥珀色耐压浮壳')
  const hull=shape(keel,fairing(),honey,0,0,0)
  const band=new T.MeshPhongMaterial({color:lemon,specular:0x574d1d,shininess:32})
  band.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 keel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkeel=position;')
    shader.fragmentShader='varying vec3 keel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float h=keel.y-.004*keel.z*keel.z;
      vec3 paint=mix(vec3(.036,.31,.32),vec3(1.,.51,.012),smoothstep(-2.37,-2.32,h));
      paint=mix(paint,vec3(1.,.938,.65),1.-smoothstep(.049,.075,abs(h+2.02)));
      paint=mix(paint,vec3(.99,.31,.024),smoothstep(-.14,.31,h)*.48);
      diffuseColor.rgb=paint;
    `)
  }
  hull.material=band
  // The rounded brass casings are independent from both the interior lamps
  // and the actual steerable searchlight used in the observation scenes.
  const lamps=[],fins=[],pods=[],lights=[]
  for(const side of [-1,1]){
    const can=joint(keel,side*2.16,-.61,-9.43,'黄铜眼灯')
    can.rotation.y=-.13*side
    oval(can,0,0,.15,1.04,1.06,.76,peach)
    ring(can,0,0,-.34,.806,.16,navy)
    ring(can,0,0,-.476,.742,.091,brass)
    const lensMat=new T.MeshPhongMaterial({color:0x294a5b,emissive:0xffe79c,emissiveIntensity:0})
    oval(can,0,0,-.477,.71,.71,.24,lensMat)
    oval(can,-.21,.286,-.694,.119,.117,.053,ivory)
    const light=shape(can,new T.CylinderGeometry(.65,2.75,8,40,1,true),
      new T.ShaderMaterial({
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
        uniforms:{strength:{value:0}},
        vertexShader:'varying vec2 feather;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);feather=vec2(uv.y, dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}',
        fragmentShader:'varying vec2 feather;uniform float strength;void main(){gl_FragColor=vec4(1.,.86,.53,strength*pow(feather.x,2.55)*smoothstep(.0,.53,abs(feather.y))*.16);}'
      }),0,0,-4.59)
    light.rotation.x=PI*.5;light.castShadow=false
    lamps.push({lensMat,light})
    const skid=joint(root,side*3.65,-.62,0,'侧浮筒')
    pods.push(skid)
    oval(skid,side*.66,.12,0,1.26,1.28,6.42,honey)
    for(const z of [-3.85,0,3.85]){
      const x=side*(1.86-.023*z*z)
      const glass=new T.MeshPhongMaterial({color:0x235565,emissive:[0xff8967,0xffcb3f,0x74fae2][lights.length%3],emissiveIntensity:0})
      lights.push(glass)
      oval(skid,x,.26,z,.14,.35,.35,glass)
      ring(skid,x,.26,z,.39,.067,brass).rotation.y=PI*.5
    }
    for(const z of [-2.19,2.19]){
      const q=ring(skid,side*.66,.1,z,1.22,.064,ivory)
      q.scale.set(1.,1,.95)
    }
    const fin=joint(skid,side*1.46,-.19,1.24,'薄荷色侧鳍')
    fins.push([fin,side])
    // A striped pivot remains visible as the flipper swings out.
    rod(fin,[side*.31,0,-.85],[side*.31,0,1.36],.237,brass)
    ring(fin,side*.31,0,1.36,.21,.043,ivory)
    const blade=oval(fin,side*1.43,0,.42,2.42,.203,1.33,mint)
    blade.rotation.y=-side*.36
    const stripe=oval(fin,side*2.73,0,.89,.2,.216,1.03,ivory)
    stripe.rotation.y=-side*.36
    oval(fin,side*3.37,0,1.09,.45,.175,.78,lagoon)
  }
  const smile=chainPoints(24,f=>[(f-.5)*2,-1.09-.298*sin(PI*f),-9.98+.185*cos(PI*f)**2])
  shape(keel,new T.TubeGeometry(new T.CatmullRomCurve3(smile),24,.071,8),navy,0,0,0)
  // The drive folds flat under the porch. The side yokes push the guard
  // clear of the cottage before the four blades swing into the slipstream.
  const carriage=joint(keel,0,-.87,9.22,'折叠推进器')
  const prop=joint(carriage,0,0,0,'护圈桨')
  for(const side of [-1,1]){
    rod(carriage,[side*1.74,.29,-2.04],[side*1.43,.21,-.08],.151,navy)
    rod(carriage,[side*1.32,.32,-1.8],[side*1.43,.21,-.16],.081,brass)
    oval(carriage,side*1.48,.21,-.033,.226,.23,.215,lemon)
  }
  ring(prop,0,0,.07,1.54,.169,peach)
  ring(prop,0,0,.3,1.54,.063,ivory)
  rod(prop,[0,0,-1.4],[0,0,.71],.45,lagoon,.26)
  const blades=[]
  for(let i=0;i<4;i++){
    const blade=joint(prop,0,0,0,'桨叶')
    blade.rotation.order='ZXY';blade.rotation.z=i*PI*.5
    blades.push(blade)
    oval(blade,0,.77,0,.36,.75,.112,brass).rotation.y=.63
  }
  const drum=joint(root,...anchor,'绞盘与潜望镜座')
  ring(drum,0,.02,0,.53,.09,peach).rotation.x=PI/2
  const collar=ring(drum,0,.12,0,.41,.058,brass)
  collar.rotation.x=PI/2
  for(const side of [-1,1]){
    rod(drum,[side*.38,0,-.21],[side*.38,0,.21],.155,navy)
    ring(drum,side*.38,0,.218,.112,.039,ivory)
  }
  const scope=joint(root,0,8.72,0,'潜望镜')
  rod(scope,[0,0,0],[0,2.31,0],.328,honey)
  rod(scope,[0,2.31,.03],[0,2.31,-1.54],.349,honey,.44)
  oval(scope,0,2.31,0,.35,.35,.35,honey)
  for(const y of [.38,1.12,1.71])rod(scope,[0,y,0],[0,y+.12,0],.361,peach)
  ring(scope,0,2.31,-1.57,.45,.096,brass)
  oval(scope,0,2.31,-1.577,.414,.414,.18,navy)
  oval(scope,-.125,2.458,-1.75,.074,.074,.031,ivory)
  const shield=joint(root,1.37,1.38,-6.31,'弧形窗罩')
  const glass=new T.MeshPhongMaterial({color:0x6bebf9,transparent:true,opacity:.138,depthWrite:false,shininess:97,specular:0xffffff})
  oval(shield,0,0,0,2.13,1.68,1.26,glass).castShadow=false
  const seal=ring(shield,0,0,-.71,1.49,.041,brass);seal.scale.x=1.24
  function fit(time,t,lit=true){
    clock.value=t;fly(time,t)
    const k=step(t,0,1.46)
    const frame=step(t,.18,1.73),slide=step(t,.91,2.53),lift=step(t,3.04,4.72)
    keel.scale.set(lerp(.58,1,k),.02+.98*k+.051*sin(10*t)*k*(1-k),.55+.45*k)
    keel.visible=k>.0001;keel.position.y=lerp(-.5,0,k)
    for(const pod of pods){
      const side=Math.sign(pod.position.x)
      pod.visible=frame>.0001
      pod.scale.set(.09+.91*frame,.09+.91*frame,.68+.32*frame)
      pod.position.x=side*(2.25+frame*1.4+.45*sin(PI*frame))
      pod.position.y=-.62-.86*sin(PI*frame)
      pod.rotation.z=side*(frame-1)*1.61
    }
    for(const [fin,side] of fins){
      const open=step(t,2.38+.09*side,4.11+.09*side)
      fin.rotation.z=side*((1-open)*1.42+.045*sin(time*1.39)-.09*sin(PI*open))
      fin.rotation.y=-side*(1-open)*.53
    }
    carriage.visible=slide>.005
    carriage.position.z=6.02+3.2*slide
    carriage.rotation.x=(1-slide)*PI*.48
    carriage.scale.setScalar(.34+.66*slide)
    // The hub tips back and the blades unfold into the ring in opposite
    // pairs. The cable guide rises to support the telescope after stowing.
    blades.forEach((blade,i)=>blade.rotation.x=-1.37*(1-step(t,1.37+(i%2)*.33,2.78+(i%2)*.33)))
    prop.rotation.z=time*2.81
    drum.rotation.y=.87*step(t,.76,3.08)
    const lock=step(t,2.91,3.65)
    collar.position.y=.11+.24*lock
    drum.scale.y=.77+.61*sin(PI*step(t,.5,3.58))+.26*lock
    scope.visible=lift>.005
    scope.position.y=8.72-(1-lift)*1.14
    scope.scale.y=.18+.82*lift
    scope.rotation.y=-1.2*(1-step(t,3.41,4.97))
    shield.scale.y=step(t,4.63,5.82);shield.visible=shield.scale.y>.01
    lamps.forEach(({lensMat,light},i)=>{
      const level=lit?step(t,4.96+i*.39,5.32+i*.39):0
      lensMat.emissiveIntensity=level*1.36;light.material.uniforms.strength.value=level
    })
    lights.forEach((m,i)=>m.emissiveIntensity=step(t,1.31+i*.26,1.69+i*.26)*.96)
  }
  fit(0,-1)
  return {root,fit}
}
function chainPoints(n,fn){
  return Array.from({length:n+1},(_,i)=>new T.Vector3(...fn(i/n)))
}
