import {Float32BufferAttribute,FrontSide} from 'three'
import {Tissue,group,mud,profile,shadow,TAU} from './deep-anatomy.js'
const {sin,cos,PI,pow}=Math

// Second animal in the Nautilus sequence. A common unit of one body length
// places the mantle from y=.15 to .5, the tips of the arms near y=-.5.
const section=profile([
  [.065,.101,-.001],[.105,.105,.001],[.165,.106,.001],[.212,.109,.002],[.303,.117,-.005],
  [.372,.116,-.014],[.424,.107,-.024],[.455,.091,-.028],
  [.482,.064,-.029],[.494,.040,-.031],[.50,0,-.032]
])

function mantle(animal,time) {
  const veil=new Tissue(),sac=new Tissue(),eyeballs=new Tissue()
  let r,z
  veil.grid(90,64,(u,v)=>{
    const y=.065+.435*v
    if(!u)[r,z]=section(y)
    const a=TAU*u
    const w=r*(1+.013*cos(4*a+v)-.008*sin(2*a+1.7*v))
    return [w*cos(a),y,z+.95*w*sin(a),0xc491bc,.73+.16*v+.041*cos(7*a+2*v)]
  })
  sac.oval([.004,.309,-.028],[.092,.153,.082],0xa36680,37,.085)
  sac.oval([-.017,.370,.018],[.050,.062,.028],0x944d69,23)
  for(const side of [-1,1]){
    const pathway=[]
    for(let i=0;i<12;i++) {
      const t=i/11
      pathway.push([side*(.049+.021*sin(4*t)),.159+.21*t,.034+.024*cos(t*2.3)])
    }
    sac.strand(pathway,[.002,.003,.004,.002],0xa67592,7,28)
    // The two bright round eye surfaces remain visible through the skin.
    const x=side*.074
    eyeballs.oval([x,.246,.063],[.048,.043,.036],0xb67fa7,23,0,side*.63)
    eyeballs.oval([1.085*x,.247,.077],[.034,.032,.031],0xe5dae3,24)
    eyeballs.oval([1.16*x,.249,.101],[.017,.019,.008],0xc6bcd1,21,-.07,side*.38)
    eyeballs.oval([1.16*x,.248,.108],[.004,.007,.004],0x736782,16,.49*side)
    eyeballs.oval([1.13*x,.257,.110],[.006,.006,.003],0xfafbf6,11)
    eyeballs.strand([[x*.78,.216,.077],[x*1.10,.215,.082],[x*1.39,.233,.067],
      [x*1.39,.262,.069],[x*1.09,.280,.079]],
      [.005,.008,.005,.004,.0004],0xce98b9,8,21)
  }
  sac.mesh(animal,'透过外套膜的内脏轮廓',{shine:24,opacity:.68,side:FrontSide,order:1,
    pattern:'diffuseColor.rgb*=.69+.55*pigment(p*30.);'})
  veil.mesh(animal,'粉紫色圆顶外套膜',{shine:48,opacity:.71,side:FrontSide,order:3,time,soft:.24,
    specular:0x706e84,
    pattern:`
      float m=pigment(p*37.);
      diffuseColor.rgb*=.71+.28*m+.18*pigment(p*216.);
      diffuseColor.rgb+=vec3(.07,.06,.13)*smoothstep(.39,.5,p.y);
    `,
    finish:`
      outgoingLight+=vec3(.12,.13,.18)*fresnel*fresnel;
      diffuseColor.a=(.67+.24*fresnel+.075*pigment(p*36.))*smoothstep(.065,.143,p.y);
    `,
    flex:'p.xz*=1.+.017*sin(2.37*bioTime-9.*p.y)*smoothstep(.23,.36,p.y);'})
  eyeballs.mesh(animal,'明亮的双眼',{shine:86,soft:.21,specular:0x77819e})
}

function wings(animal,time){
  const pair=[]
  for(const s of [-1,1]){
    const joint=group(animal,'侧鳍根部',s*.093,.342,-.021)
    const ear=new Tissue()
    ear.grid(34,39,(u,v)=>{
      const a=u*TAU
      const r=(.043+.089*v)*pow(sin(PI*v),.63)
      const sag=-.047*pow(v,2.3)+.013*sin(PI*v)
      return [s*.237*v,sag+.26*r*cos(a)*(1-.49*v),r*sin(a)-.017*v,
        0xcaa2c2,.63+.28*v+.12*cos(a)]
    })
    ear.mesh(joint,'平伸的膜质侧鳍',{time,opacity:.73,order:2,shine:38,soft:.22,
      pattern:'diffuseColor.rgb*=.80+.32*pigment(p*58.);',
      flex:`
        float v=abs(p.x)/.237;
        float closure=pow(.5-.5*cos(bioTime*.638),6.);
        p.z*=1.-.79*closure;
        p.y+=.029*v*v*sin(2.71*bioTime-3.9*v);
      `})
    pair.push([joint,s])
  }
  return t=>{
    const fold=pow(.5-.5*cos(t*.638),6)
    for(const [joint,s] of pair) {
      const beat=t*2.71+.12*s
      joint.rotation.set(.40+.17*cos(beat),s*(.13+1.406*fold),
        s*(-.034+.225*sin(beat)-.14*fold),'YZX')
    }
  }
}

// The web, arm musculature and individual suckers fold together. At full
// closure the membrane is gathered in the grooves between the eight arms.
// The second movement is a turn with some arms extended and others hooked,
// as seen from behind in the Kingman Ridges film. Integrate the tangent
// along two circular arcs. A straight arm is the zero-curvature limit.
const gather=`
  float v=clamp((.162-p.y)/.662,0.,1.);
  float beat=.5+.5*sin(2.71*bioTime-v*2.);
  float flare=pow(.5+.5*cos(.638*bioTime-1.46),5.);
  float fan=flare*(.77+.23*beat);
  float turn=.19*v*sin(.81*bioTime-v*2.);
  vec2 dir=p.xz/max(.0001,length(p.xz));
  vec2 axis=uv*2.-1.;
  float cycle=mod(bioTime,36.);
  float spread=smoothstep(21.,25.,cycle)*(1.-smoothstep(27.,32.,cycle));
  float side=dot(axis,vec2(-.96,.28));
  float arch=spread*smoothstep(-.39,.74,side);
  float extent=max(0.,.162-p.y);
  float amp=arch*(.92+.095*sin(.98*bioTime+axis.y*3.7));
  if(amp>.0001&&extent>0.){
    float first=.18+.045*axis.y;
    float up=(2.69+.16*axis.y)*amp;
    float down=(3.38+.56*axis.y)*amp;
    float bend=min(extent,first)*up/first;
    float tip=bend-max(0.,extent-first)*down/(.645-first);
    vec2 arc=vec2(1.-cos(bend),-sin(bend))*first/up
            +vec2(cos(tip)-cos(bend),sin(tip)-sin(bend))*(.645-first)/down;
    float r=.072*pow(1.-.90*v,.82)*(1.+.17*sin(3.14159*v));
    float skin=dot(axis,p.xz)-r;
    p.xz+=axis*(arc.x+(.072-r)*amp+(cos(tip)-1.)*skin);
    p.y+=extent+arc.y+sin(tip)*skin;
  }
  fan*=1.-spread;
  p.xz*=1.+v*(.14*beat+1.15*fan);
  p.xz+=dir*(.086*fan*v*v)+axis*(.073*spread*(1.-arch)*v*v);
  p.y+=.146*fan*v*v;
  p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
  p.xz+=v*v*vec2(.027*sin(2.1*bioTime-v*5.4),.031*cos(.974*bioTime-v*3.));
`
function rootOfArm(a,v){
  const radius=.072*pow(1-.90*v,.82)*(1+.17*sin(PI*v))
  const height=.639+.022*cos(3*a)+.007*cos(5*a)
  return [radius*cos(a),.162-v*height,radius*sin(a)]
}

function arms(animal,time) {
  const web=new Tissue(),arms=new Tissue(),suckers=new Tissue()
  // The UV pair identifies the ray on which each vertex was constructed.
  // All vertices of one sucker, including its inner lip, follow one arm.
  const webUV=[],armUV=[],cupUV=[]
  function append(axis,mesh,a){
    const u=.5+.5*cos(a),v=.5+.5*sin(a)
    while(axis.length/2<mesh.xyz.length/3)axis.push(u,v)
  }
  web.grid(144,57,(u,v)=>{
    const a=u*TAU,pleat=cos(8*a)
    webUV.push(.5+.5*cos(a),.5+.5*sin(a))
    const t=v*(.45+.50*pow(.5+.5*pleat,2.2))
    const [x,y,z]=rootOfArm(a,t)
    const radius=(1.18+.095*pleat)*(1-.037*v)
    return [x*radius,y,z*radius,0xb287aa,.60+.28*v+.075*pleat]
  })
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    const path=Array.from({length:25},(_,j)=>rootOfArm(a,j/24))
    path.unshift([.047*cos(a),.246,.047*sin(a)],[.064*cos(a),.188,.064*sin(a)])
    arms.strand(path,[.016,.030,.029,.028,.023,.016,.009,.0006],0xad80a2,13,48,.82+.065*cos(i))
    for(let j=0;j<13;j++){
      const v=.135+j*.064
      const [x,y,z]=rootOfArm(a,v)
      const r=.025*(1-.70*v),t=.007*(1-.46*v)
      const cx=x-r*cos(a),cz=z-r*sin(a)
      suckers.oval([cx,y,cz],[t,t*1.09,t],0xf2dad8,8)
      for(const s of [-1,1]){
        const dx=s*.007*sin(a),dz=-s*.007*cos(a)
        suckers.strand([[cx+dx,y,cz+dz],[cx+dx*1.52,y-.009,cz+dz*1.52],
          [cx+dx*2.04,y-.012,cz+dz*2.04]],[.0018,.001,.0002],0xd4a6c0,4,3)
      }
    }
    append(armUV,arms,a)
    append(cupUV,suckers,a)
  }
  const pattern='diffuseColor.rgb*=.73+.25*pigment(p*31.)+.14*pigment(p*155.);'
  function surface(mesh,uv,label,style){
    const result=mesh.mesh(animal,label,{time,flex:gather,...style})
    result.geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  }
  surface(arms,armUV,'逐渐收细的八腕',{pattern,shine:31,soft:.23})
  surface(web,webUV,'折入腕束间的薄膜',{pattern,shine:36,soft:.27,opacity:.71,order:2})
  surface(suckers,cupUV,'内侧吸盘及两旁的须',{shine:27,soft:.15})
}

export function swimmingDumbo(root){
  const L=.223,label='游动的大耳章鱼'
  const focus=group(root,label,.474,-.268,-.99,L)
  const time={value:0}
  const patch=shadow(root,.474,mud+.00035,-.99,.138,.104,.30)
  mantle(focus,time)
  arms(focus,time)
  const beat=wings(focus,time)
  function tick(t){
    time.value=t
    beat(t)
    const a=.265*t
    const lift=.025*sin(.62*t)+.005*sin(2.71*t-.67)
    focus.position.set(.474+.036*sin(a),-.267+lift,-.990+.042*cos(a))
    const turn=pow(Math.max(0,1-((t%36-24)/5)**2),2)
    focus.rotation.set(.121*sin(.6*t)-.32*turn,.16*sin(.39*t)+.73*turn,
      .094*cos(.49*t)-turn*(.76-.48*sin((t%36-24)*.86)),'YXZ')
    patch.position.x=focus.position.x+.011
    patch.position.z=focus.position.z-.024
    patch.material.uniforms.shade.value=.23-.94*lift
  }
  return {tick,focus,radius:.534*L,label,elevation:.035}
}
