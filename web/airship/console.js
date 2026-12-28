import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {attitude,headingTape,needleAngle,readout,scalePlate} from './dials.js'
import {windshield} from './windshield.js'

const pi=Math.PI
const {cos,sin}=Math
const ink=0x14262b,enamel=0x1d4b4c,iron=0x254047,wood=0x844530,brass=0xd6a05b,
  edge=0xffdc8b,leather=0x46261e,cream=0xfff2c4,ruby=0xc83d2e

// Local coordinates in metres. +Z faces the pilot. Solid parts of each moving
// assembly are baked into one buffer, including the brass inlay and rivets.
function workshop(parent,finish){
  const pieces=[]
  function place(g,color,kind,x,y,z,rx=0,ry=0,rz=0){
    if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose()}
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    const n=g.attributes.position.count,dye=new T.Color(color),rgba=new Float32Array(n*4)
    for(let i=0;i<n;i++){rgba[i*4]=dye.r;rgba[i*4+1]=dye.g;rgba[i*4+2]=dye.b;rgba[i*4+3]=kind}
    g.setAttribute('paint',new T.BufferAttribute(rgba,4))
    g.deleteAttribute('uv')
    pieces.push(g)
  }
  function box(color,kind,x,y,z,w,h,d,r=0,angle=0){
    place(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,kind,x,y,z,0,0,angle)
  }
  function disc(color,kind,x,y,z,r,depth,segments=48){
    place(new T.CylinderGeometry(r,r,depth,segments),color,kind,x,y,z,pi/2)
  }
  function bead(color,kind,x,y,z,r){
    place(new T.SphereGeometry(r,10,6),color,kind,x,y,z)
  }
  function ring(color,kind,x,y,z,r,girth,angle=0){
    place(new T.TorusGeometry(r,girth,8,56),color,kind,x,y,z,angle)
  }
  function tube(color,kind,r,path,n=32){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    place(new T.TubeGeometry(curve,n,r,10),color,kind,0,0,0)
  }
  function flush(label){
    const mesh=new T.Mesh(mergeGeometries(pieces),finish)
    mesh.name=label;parent.add(mesh)
    for(const g of pieces)g.dispose()
    pieces.length=0
    return mesh
  }
  return {box,disc,bead,ring,tube,flush}
}
function coating(lightMix,light){
  return new T.ShaderMaterial({
    uniforms:{lightMix:{value:lightMix},key:{value:light}},
    vertexShader:`
      attribute vec4 paint;
      varying vec4 dye;
      varying vec3 p,n,eye;
      void main(){
        p=position;dye=paint;
        n=normalMatrix*normal;
        vec4 v=modelViewMatrix*vec4(p,1.);
        eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform vec3 lightMix,key;
      varying vec4 dye;
      varying vec3 p,n,eye;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.102,.107,.099));
        a+=dot(a,a.yzx+31.3);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 N=normalize(n),V=normalize(eye),K=normalize(key);
        float metal=step(.5,dye.a)*(1.-step(1.5,dye.a));
        float rim=1.-clamp(dot(N,V),0.,1.);
        float night=lightMix.z;
        float gold=lightMix.y;
        vec3 base=dye.rgb;
        float grain=hash(gl_FragCoord.xy)-.5;
        if(dye.a>1.5&&dye.a<2.5){
          float u=p.x*18.+p.z*7.,v=p.y*136.;
          float swirl=sin(.71*u+.92*v)+.47*sin(1.63*u-.4*v)+.23*sin(2.2*u+1.7*v);
          float rings=sin(8.*v+u*1.3+swirl*1.2);
          base*=.91+.089*swirl+.05*rings+.05*grain;
        }
        float top=.5+.5*N.y;
        float gloss=pow(max(0.,dot(N,normalize(V+K))),mix(34.,90.,metal));
        vec3 sky=mix(vec3(.85,1.06,1.22),vec3(1.37,.78,.45),gold);
        vec3 ambient=mix(vec3(.19,.14,.14),.87*sky,top*top);
        vec3 beam=mix(vec3(1.13,.97,.74),vec3(1.72,.81,.34),gold);
        vec3 c=base*(ambient+max(0.,dot(N,K))*beam*.92);
        c+=beam*gloss*mix(.085,.55,metal);
        vec3 R=reflect(-V,N);
        float band=smoothstep(.15,.31,R.y)*(1.-smoothstep(.68,.86,R.y));
        float bar=pow(max(0.,dot(R,normalize(vec3(-.57,.47,.58)))),19.);
        c+=mix(vec3(.08,.14,.18),base*1.24,metal)*(.65*band+.62*bar+.31*pow(rim,3.))*(.12+.88*metal);
        c*=mix(vec3(1.),vec3(.21,.36,.5),night);
        c*=1.-.11*metal;
        float lamp=dot(N,normalize(vec3(.14,-.64,.85)))*.35+.64;
        c+=base*vec3(1.,.52,.17)*lamp*(.28+.84*night);
        if(dye.a>2.5)c=base*(1.18+.32*night);
        c*=1.+.037*grain;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}

export function instrumentCabin(aspect){
  const cabin=new T.Scene(),mix=new T.Vector3(1,0,0),light=new T.Vector3(.55,.7,.4)
  const finish=coating(mix,light),textures=[]
  const width=T.MathUtils.clamp(aspect*.61,.26,1.55)
  const unit=Math.min(1,width/.575)
  const sill=Math.max(.59,width*.86),narrow=1-unit
  const glass=windshield(cabin,width,mix)
  const frame=workshop(cabin,finish)
  // Swept window pillars continue overhead and around both shoulders.
  for(const side of [-1,1]){
    const pillar=[[-.47,.78,-.9],[-.31,.836,-.943],[.12,.927,-1.05],[.4,.879,-1.04],[.515,.793,-1.008],[.635,.72,-1]]
    const section=(lateral=0,depth=0)=>pillar.map(([y,k,z])=>[side*(width*(k+.06*narrow)+lateral*unit),y,z+depth*unit])
    frame.tube(wood,2,.047*unit,section(),22)
    frame.tube(enamel,0,.034*unit,section(0,.021),22)
    frame.tube(brass,1,.006*unit,section(-.032,.032),22)
    frame.tube(edge,1,.003*unit,section(.03,.037),22)
    const curve=new T.CatmullRomCurve3(section(0,.054).map(p=>new T.Vector3(...p)))
    for(let i=0;i<11;i++){
      const t=i/10
      const p=curve.getPoint(t)
      frame.bead(brass,1,p.x,p.y,p.z,.0064*unit)
    }
    const sideRail=[[-1.12,1],[-.88,.99],[-.33,.97],[.43,.96],[1.45,1]]
    for(const [y,r,paint,kind] of [[-.413,.082,wood,2],[-.349,.036,enamel,0],[-.32,.008,brass,1]]){
      frame.tube(paint,kind,r,sideRail.map(([z,u])=>[side*sill*u,y,z]),18)
    }
    frame.box(enamel,0,side*sill,-.79,.16,.16,.76,2.61,.042)
    frame.box(iron,0,side*(sill-.11),-.55,.16,.16,.07,2.51,.03)
    frame.box(brass,1,side*(sill-.187),-.545,.16,.012,.009,2.49,.004)
    frame.box(leather,2,side*(sill-.124),-.509,.16,.132,.033,2.48,.016)
    frame.box(wood,2,side*sill,.58,.17,.112,.115,2.61,.039)
    frame.box(iron,0,side*(sill-.041),.574,.17,.069,.094,2.62,.027)
    frame.box(brass,1,side*(sill-.074),.551,.17,.008,.009,2.61,.004)
    for(let j=0;j<11;j++){
      const z=-1.02+j*.22
      frame.bead(brass,1,side*(sill-.075),.578,z,.006)
      frame.bead(brass,1,side*(sill-.081),-.454,z,.006)
    }
    frame.tube(iron,0,.042,[[side*sill*.95,-.45,-.16],[side*sill,.17,-.25],[side*sill*.9,.66,-.39]])
    frame.tube(brass,1,.006,[[side*(sill*.95-.041),-.35,-.16],[side*(sill-.041),.17,-.25],[side*(sill*.9-.041),.66,-.39]])
    frame.tube(wood,2,.048,[[side*sill,-.4,-1.03],[side*(sill+.03),.16,-1.039],[side*sill,.68,-1.028]])
    frame.tube(wood,2,.087,[[side*sill,-.42,.76],[side*sill,.16,.78],[side*sill,.68,.82]])
    for(let j=0;j<8;j++){
      const z=-.886+j*.057
      frame.box(ink,0,side*(sill-.087),-.766,z,.019,.208,.029,.009)
      frame.box(iron,0,side*(sill-.099),-.766,z,.014,.2,.012,.006)
    }
  }
  frame.box(ink,0,0,-1.07,.16,sill*2.15,.07,2.69)
  frame.box(iron,0,0,.73,.16,sill*2.23,.22,2.69,.05)
  frame.box(wood,2,0,-.16,1.46,sill*2.13,1.78,.14,.05)
  for(let i=-5;i<=5;i++){
    frame.box(i%2?0x4a3029:0x51352d,2,i*sill*.18,.613,.14,sill*.18-.003,.028,2.58,.008)
  }
  for(const z of [-.77,-.15,.48,1.12]){
    frame.box(enamel,0,0,.577,z,sill*2,.066,.084,.021)
    frame.box(brass,1,0,.544,z,sill*1.96,.008,.015,.003)
    for(let i=-3;i<=3;i++)frame.bead(brass,1,i*sill*.28,.544,z,.006)
  }
  frame.box(wood,2,0,.662,-1.065,sill*2.18,.21,.159,.041)
  frame.box(enamel,0,0,.628,-1.048,sill*2.1,.106,.139,.021)
  for(const [up,r,color,kind,depth] of [[.596,.049,wood,2,0],[.586,.035,enamel,0,.025],[.553,.005,brass,1,.037],[.62,.005,edge,1,.033]]){
    frame.tube(color,kind,r,Array.from({length:9},(_,i)=>{
      const a=(i-4)/4
      return [sill*1.15*a,up-.065*a*a,-1.018+.013*a*a+depth]
    }))
  }
  for(let i=-6;i<=6;i++){
    const k=i/6
    frame.bead(brass,1,k*sill*.854,.585-.035*k*k,-.955+.007*k*k,.0075)
  }
  // Broad windshield coaming with inset upper lip and the instrument binnacle.
  frame.box(wood,2,0,-.712,-1.03,sill*2.24,.77,.19,.045)
  frame.box(ink,0,0,-.341,-1.029,sill*2.16,.044,.2,.021)
  frame.box(brass,1,0,-.37,-.93,sill*2.12,.009,.012,.004)
  frame.box(enamel,0,0,-.555,-.932,sill*2.14,.297,.035,.017)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)frame.disc(brass,1,s*width*(.56+i*.122),-.388,-.925,.006,.01,12)
    for(let i=0;i<6;i++)frame.box(ink,0,s*width*.713,-.434-.015*i,-.911,.19*unit,.008,.008,.003)
  }
  frame.flush('驾驶舱 · 曲木窗框、压条与舷侧护栏')
  const panel=new T.Group()
  panel.position.set(0,-.361+.086*narrow,-.906)
  panel.rotation.x=-.23
  panel.scale.setScalar(unit)
  cabin.add(panel)
  const shop=workshop(panel,finish)
  shop.box(leather,2,0,-.118,-.049,1.002,.535,.111,.054)
  shop.box(brass,1,0,-.116,-.002,.971,.517,.029,.014)
  shop.box(enamel,0,0,-.116,.009,.961,.505,.032,.015)
  shop.box(ink,0,0,.133,-.04,.927,.032,.123,.016)
  shop.box(wood,2,0,.14,-.02,.925,.021,.097,.01)
  for(const side of [-1,1]){
    shop.box(brass,1,side*.317,.132,.021,.218,.006,.012,.003)
    for(let i=0;i<3;i++){
      const y=.1-.112*i
      shop.disc(ink,0,side*.456,y,.027,.009,.007,12)
      shop.disc(brass,1,side*.456,y,.032,.006,.006,12)
      shop.box(ink,0,side*.456,y,.036,.008,.0015,.002,0,i*.67)
    }
  }
  function screen(tex,x,y,z,w,h){
    const g=h?new T.PlaneGeometry(w,h):new T.CircleGeometry(w,64)
    const mat=new T.MeshBasicMaterial({map:tex})
    const face=new T.Mesh(g,mat)
    textures.push(tex)
    face.position.set(x,y,z);panel.add(face)
    return face
  }
  function dial(x,y,r,tex,needle){
    const z=.047
    shop.disc(ink,0,x,y,z,r+.018,.042)
    shop.ring(brass,1,x,y,z+.022,r+.007,.008)
    shop.ring(edge,1,x,y,z+.028,r+.006,.0016)
    shop.ring(ink,0,x,y,z+.019,r,.003)
    screen(tex,x,y,z+.022,r)
    if(!needle)return
    const hand=workshop(panel,finish)
    hand.box(cream,3,0,r*.32,0,r*.042,r*1.03,.003,.0015)
    hand.box(ruby,3,0,r*.753,.001,r*.046,r*.213,.003)
    hand.disc(brass,1,0,0,.003,r*.098,.007,20)
    hand.disc(ink,0,0,0,.008,r*.064,.005,20)
    const n=hand.flush('仪表指针')
    n.position.set(x,y,z+.03)
    return n
  }
  const level=attitude(),tape=headingTape(),digits=readout()
  dial(0,-.006,.094,level.tex)
  const horizontal=dial(-.218,.005,.081,scalePlate('航速','m/s',100,10,'#96efd3',.78),true)
  const height=dial(.218,.005,.081,scalePlate('高度','×100 m',12,6,'#ffca82',1),true)
  const power=dial(-.38,-.001,.051,scalePlate('气球','束',30,6,'#92e1c7',1),true)
  const air=dial(.38,-.001,.051,scalePlate('风速','m/s',100,5,'#79c9d2',.83),true)
  shop.box(brass,1,0,.139,.044,.261,.051,.022,.01)
  shop.box(ink,0,0,.139,.055,.254,.043,.009,.004)
  screen(tape.tex,0,.139,.061,.239,.033)
  for(const side of [-1,1]){
    shop.box(brass,1,side*.223,.132,.044,.129,.042,.022,.008)
    shop.box(ink,0,side*.223,.132,.055,.122,.036,.009,.004)
    screen(side<0?digits.speed:digits.height,side*.223,.132,.061,.112,.031)
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(.327+i*.033)
      shop.disc(ink,0,x,-.094,.032,.012,.017,18)
      shop.disc(i===0?ruby:brass,1,x,-.094,.048,.008,.018,16)
      shop.bead(i===0?0xfb513b:0x9ed7a8,3,x,-.094,.059,.006)
    }
    shop.box(brass,1,s*.221,-.111,.033,.124,.008,.01,.003)
  }
  shop.flush('栖风号 · 黄铜仪表台')
  const hub=new T.Group()
  hub.position.set(0,-.402+.064*narrow,-.773)
  hub.scale.setScalar(unit)
  cabin.add(hub)
  const wheel=workshop(hub,finish)
  for(const s of [-1,1]){
    const reach=.42-.088*narrow
    const path=[[0,0,0],[.143*s,-.016,0],[(reach-.047)*s,.013,-.009],[reach*s,.047,0],[(reach-.002)*s,.115,.017]]
    wheel.tube(iron,0,.018,path)
    wheel.tube(leather,2,.023,path.slice(2))
    wheel.bead(leather,2,...path.at(-1),.023)
    wheel.bead(brass,1,...path[2],.023)
    wheel.tube(brass,1,.003,path.slice(0,3).map(([x,y,z])=>[x,y+.008,z+.015]))
    for(let i=0;i<6;i++)wheel.ring(i===5?brass:leather,i===5?1:2,reach*s,.055+.01*i,.002+.0025*i,.023,.002,pi/2+.24)
    wheel.bead(s===1?ruby:brass,1,s*(reach-.008),.124,.034,.009)
  }
  wheel.disc(ink,0,0,0,0,.063,.072)
  wheel.ring(brass,1,0,0,.036,.051,.006)
  wheel.disc(enamel,0,0,0,.037,.046,.007)
  for(let i=0;i<8;i++){
    const a=i*pi/4,l=i%2?.021:.033
    wheel.box(i%2?brass:edge,1,-.5*l*sin(a),.5*l*cos(a),.043,.005,l,.004,0,a)
  }
  wheel.bead(ruby,1,0,0,.047,.009)
  const grip=wheel.flush('双柄驾驶舵')
  function update(f,bearing,altitude,weather,sun,screenHeight){
    // Leave room for the two touch controls on short portrait screens.
    const raise=narrow?T.MathUtils.clamp(109/screenHeight-.122,0,.057)*Math.min(1,narrow*3):0
    panel.position.y=-.361+.086*narrow+raise
    hub.position.y=-.402+.064*narrow+raise
    const m=f.motion
    mix.copy(weather)
    light.set(-sun.x,Math.max(.24,sun.y),.53).normalize()
    const speed=m.frozen?0:Math.abs(f.speed)
    level.update(m.roll,m.pitch);tape.update(bearing);digits.update(speed,altitude)
    horizontal.rotation.z=needleAngle(speed/100)
    height.rotation.z=needleAngle(altitude/1200)
    power.rotation.z=needleAngle(f.balloons/30)
    air.rotation.z=needleAngle(m.airSpeed/100)
    hub.rotation.z=.36*f.turn
    hub.rotation.x=.16*Math.tanh(m.az/17)
    glass.update(m)
  }
  function dispose(){
    cabin.traverse(node=>{
      node.geometry?.dispose()
      if(node.material!==finish)node.material?.dispose()
    })
    for(const t of textures)t.dispose()
    finish.dispose();cabin.clear()
  }
  return {scene:cabin,update,dispose,grip}
}
