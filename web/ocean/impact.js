import * as T from 'three'
import {seeded} from './chart.js'

const {sin,cos,sqrt,exp,abs,min,max,hypot,PI}=Math
const {smoothstep:smooth,clamp}=T.MathUtils
const tau=2*PI,g=9.81,capacity=3

// Distances are in body radii. A packet travels at a fraction of sqrt(gR),
// with the trailing ripples spreading and decaying behind the crest. The
// centre drifts with the horizontal impulse. Sample the same displacement
// in the pilot, the lens and the water grid, including along the trench.
function height(p,x,z){
  const t=p.phase
  const travel=1-exp(-.57*t)
  const u=(x-p.x)/p.radius-p.dx*travel,v=(z-p.z)/p.radius-p.dz*travel
  const along=u*p.dx+v*p.dz
  const r=sqrt(u*u+v*v-.61*along*along+.003)
  const h=(r-.68-.84*t)/(1+.135*t)
  const wave=cos(3.94*h)*exp(-1.71*h*h)
  const pit=(p.entry?-.76:.42)*exp(-.92*r*r-.57*t)
  return p.amplitude*p.radius*(wave+pit)
}

// Centres are made eye-relative in double precision before upload. A whale
// still has a distinctly rippled wake nine kilometres from the shore.
export const impactField=`
  uniform int collisionCount;
  uniform vec4 collision[${capacity}];
  uniform vec4 currentFlow[${capacity}];
  vec2 drift(int i,vec2 p){
    vec4 strike=collision[i];
    return (p-strike.xy)/strike.z-currentFlow[i].xy*(1.-exp(-.57*strike.w));
  }
  float strikeRadius(vec2 p,vec2 axis){
    float along=dot(p,axis);
    return sqrt(dot(p,p)-.61*along*along+.003);
  }
  float disturbed(vec2 p){
    float h=0.;
    for(int i=0;i<${capacity};i++){
      if(i>=collisionCount)break;
      vec4 flow=currentFlow[i],strike=collision[i];
      vec2 d=drift(i,p);
      float r=strikeRadius(d,flow.xy),t=strike.w;
      float v=(r-.68-.84*t)/(1.+.135*t);
      float wave=cos(3.94*v)*exp(-1.71*v*v);
      float pit=flow.w*exp(-.92*r*r-.57*t);
      h+=flow.z*strike.z*(wave+pit);
    }
    return h;
  }
`

// Analytic slope, then advected foam following the breaker and the torn-up
// wake inside it. Keep the microstructure when the radial grid is coarse.
export const impactColor=`
  float whiteWater(vec2 p,inout vec2 slope,vec2 ripples){
    float foam=0.;
    for(int i=0;i<${capacity};i++){
      if(i>=collisionCount)break;
      vec4 flow=currentFlow[i],strike=collision[i];
      float t=strike.w,s=1.+.135*t;
      vec2 d=drift(i,p),axis=flow.xy;
      float r=strikeRadius(d,axis);
      if(r>3.8+1.36*t)continue;
      float v=(r-.68-.84*t)/s;
      float grad=exp(-1.71*v*v)*(-3.94*sin(3.94*v)-3.42*v*cos(3.94*v))/s;
      grad-=1.84*r*flow.w*exp(-.92*r*r-.57*t);
      slope+=flow.z*grad*(d-.61*dot(d,axis)*axis)/r;
      vec2 q=d/(1.+.095*t);
      float distortion=n(q*.28+.1*ripples+axis*.43);
      vec2 uv=q+.19*distortion+.32*ripples-.17*axis-sin(d.yx*6.-t*.4)*.053;
      float fold=n(.68*uv)+.46*n(2.6*uv-.051*t)+.19*n(10.4*uv);
      float edge=v+.93*(distortion-.5)+.68*dot(ripples,d)/r;
      float cap=n(.24*d/r-.37*axis+distortion*.13);
      float crest=exp(-8.4*edge*edge)*smoothstep(.23,.77,cap);
      float turbulent=exp(-.34*r*r/(1.+.37*t));
      float froth=flow.z*(1.94*turbulent+1.37*crest);
      float lace=smoothstep(.71,1.26,fold+.27*froth+.14*crest);
      foam+=froth*(.11+1.38*lace);
    }
    return min(.96,foam);
  }
`

function shell(geo,uniforms,vertexShader,fragmentShader,name,order){
  const material=new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true
  })
  const mesh=new T.Mesh(geo,material)
  mesh.name=name;mesh.renderOrder=order
  mesh.frustumCulled=false
  mesh.visible=false
  return mesh
}

// The rising sheet breaks along lobes with different launch velocities.
// Each strip has a separate ballistic lip that sheds droplets as it falls.
function curtain(u,waveParams){
  const columns=192,rows=19,data=[],idx=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const a=tau*(i%columns)/columns
    data.push(cos(a),j/rows,sin(a))
    if(!j||!i)continue
    const k=j*(columns+1)+i
    idx.push(k-columns-2,k-1,k,k-columns-2,k,k-columns-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
  geo.setIndex(idx)
  return shell(geo,u,waveParams+`
    uniform float age,span,launch,entry,seed,radiusScale,highSide;
    uniform vec2 carry,source;
    varying vec3 coord,eye;
    varying float crest;
    void main(){
      vec2 dir=position.xz;
      float y=position.y;
      float angle=atan(dir.y,dir.x);
      float choppy=sin(7.*angle+seed)+.61*sin(13.*angle-2.41*seed)+.37*sin(29.*angle+3.14*seed);
      float coarse=.5+.5*cos(4.*angle+seed);
      float low=.5+.5*sin(3.*angle-2.*seed);
      vec2 forward=length(carry)>.001?normalize(carry):vec2(cos(seed),sin(seed));
      float side=dot(dir,vec2(-forward.y,forward.x));
      float wing=abs(side);
      // Shoulder and flank displace more water than the nose. The
      // asymmetry of the two fans reverses as the animal rolls over.
      float roll=highSide*side;
      float delay=span*mix(.017+.064*low+.043*coarse,.116+.17*low+.102*coarse-.051*roll,entry);
      float t=max(0.,age-delay);
      float f=mix(.68+.23*wing,(.34+.76*wing)*(1.+.19*roll),entry);
      float speed=launch*f*(.68+.106*choppy+.18*coarse);
      float lip=max(0.,speed*t-4.905*t*t);
      float spread=mix(.134,.32+.36*wing,entry)*(.61+.34*low+.15*choppy);
      float x=radiusScale*(.45+.09*choppy+.31*coarse)
              +launch*spread*(1.-exp(-.98*t))*mix(.52,1.53,y*y);
      vec2 p=dir*x+carry*(1.-exp(-1.7*t))*mix(.078+.34*y,.21+.036*y,entry);
      p+=radiusScale*.094*y*y*vec2(sin(11.*y+seed+5.*angle),cos(6.*angle+7.*y));
      vec2 local=source+p;
      float base=elevation(local);
      float h=base+lip*y*(.98+.02*sin(19.*y+angle*9.))-.17*radiusScale*(1.-y)*(1.-y);
      eye=vec3(local.x,h-cameraPosition.y,local.y);
      crest=smoothstep(0.,.39,lip/radiusScale)*(1.-smoothstep(.54,1.65,t/span));
      coord=vec3(dir.x*(1.1+.46*y)+seed,y,dir.y*(1.1+.46*y));
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*eye,1.);
    }
  `,`
    uniform sampler2D wind;
    uniform float age,span,weight,entry,gap,radiusScale;
    varying vec3 coord,eye;
    varying float crest;
    float noise(vec2 x){return texture2D(wind,x).a;}
    void main(){
      float t=age/span,h=coord.y;
      vec2 p=coord.xz*1.68+vec2(.16,-.047)*t+vec2(.04,-.08)*sin(9.*h);
      float cell=noise(p+.15*h);
      vec2 swirl=p+vec2(.37,.12)*cell;
      float stria=noise(swirl*2.4+vec2(.31,-.29)*(h-t));
      float fine=noise(swirl*6.7-.36*t)+.48*noise(17.3*swirl+.57*h);
      float cover=.57*cell+.7*stria+.66*fine;
      float thinned=.82+.44*h+.16*t-.16*smoothstep(.91,1.,h);
      float lace=smoothstep(thinned-.17,thinned+.18,cover);
      vec3 normal=normalize(cross(dFdx(eye),dFdy(eye)));
      float rim=pow(max(0.,1.-abs(dot(normal,normalize(eye)))),2.);
      float froth=smoothstep(.78,1.5,cover+.44*rim);
      vec3 color=mix(vec3(.012,.17,.23),vec3(.77,.95,1.),froth);
      color+=vec3(.21,.156,.12)*max(0.,dot(normal,vec3(-.4,.32,-.84)))+.26*rim;
      float alpha=weight*crest*(.07+.87*lace)*(.95-.52*h+.28*rim)*mix(.77,1.,entry);
      alpha*=smoothstep(.0,.22,h);
      alpha*=smoothstep(-.079,.085,gap)*smoothstep(.16,.91*radiusScale+.21,length(eye));
      gl_FragColor=vec4(color,clamp(alpha,.0,.95));
      #include <colorspace_fragment>
    }
  `,'破水浪冠',11.24)
}


// Drops share the initial velocity field of the sheet. Fine mist encounters
// more drag. Submerged grains follow the descending column, lose momentum
// much sooner, then climb towards the interface with residual circulation.
function spray(u){
  const count=3900,geo=new T.InstancedBufferGeometry()
  geo.instanceCount=0
  geo.setIndex([0,1,2,0,2,3])
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  const field=()=>new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
  const birth=field(),flight=field(),grain=field()
  geo.setAttribute('birth',birth);geo.setAttribute('flight',flight);geo.setAttribute('grain',grain)
  const mesh=shell(geo,u,`
    uniform vec2 source;
    uniform float age,span,weight,gap,radiusScale;
    attribute vec4 birth,flight,grain;
    varying vec2 uv2;
    varying vec4 tint;
    varying vec3 phase;
    void main(){
      float t=age-birth.w,life=t/grain.y;
      bool below=flight.w>1.5;
      bool cloud=mod(flight.w,2.)>.5;
      if(life<0.||life>1.||(below?gap>.23:gap<-.23)){
        gl_Position=vec4(-2.,-2.,0.,1.);
        return;
      }
      vec3 p=birth.xyz;
      vec3 v=flight.xyz;
      float drag=below?2.34+.37*grain.w:(cloud?1.46:.4);
      float elapsed=(1.-exp(-drag*t))/drag;
      p.xz+=v.xz*elapsed;
      v.xz*=exp(-drag*t);
      if(below){
        float buoyancy=.21+.46*grain.w;
        p.y+=v.y*elapsed+buoyancy*(t-elapsed);
        v.y=v.y*exp(-drag*t)+buoyancy;
        float angle=grain.z*8.31+t*3.2;
        p.xz+=vec2(cos(angle),sin(angle*.84))*.41*elapsed*sqrt(radiusScale);
      }else{
        p.y+=t*v.y-4.905*t*t;
        v.y-=9.81*t;
      }
      vec3 world=vec3(source.x+p.x,p.y-cameraPosition.y,source.y+p.z);
      vec3 view=mat3(viewMatrix)*world;
      float size=grain.x;
      if(cloud)size*=.49+1.5*smoothstep(.0,.8,life);
      else size*=1.-.31*life;
      float vigour=weight*smoothstep(.0,.075,life)*(1.-smoothstep(.42,1.,life));
      vigour*=smoothstep(.021+size,.057+2.4*size,-view.z);
      float medium=smoothstep(-.16,.16,gap);
      if(below)vigour*=exp(.094*view.z)*(1.-medium)*(1.-smoothstep(.0,.14,p.y));
      else vigour*=medium*smoothstep(-.135,.026,p.y);
      vec2 trail=(mat3(viewMatrix)*v).xy;
      vec2 dir=cloud?vec2(sin(grain.z+life),cos(grain.z+life)):normalize(trail+vec2(.0001));
      float extent=size+(cloud||below?.0:min(size*4.1,.0026*length(trail)));
      view.xy+=extent*dir*position.y+size*vec2(dir.y,-dir.x)*position.x;
      uv2=position.xy;
      phase=vec3(t/span,grain.z,flight.w);
      vec3 rgb=below?mix(vec3(.018,.33,.39),vec3(.93,1.,1.),grain.w):vec3(.82,.956,1.)*(.56+.69*grain.w);
      tint=vec4(rgb,vigour);
      gl_Position=projectionMatrix*vec4(view,1.);
    }
  `,`
    uniform sampler2D wind;
    varying vec2 uv2;
    varying vec4 tint;
    varying vec3 phase;
    void main(){
      float r=dot(uv2,uv2);
      if(r>1.)discard;
      float a=tint.a;
      vec3 rgb=tint.rgb;
      if(mod(phase.z,2.)>.5){
        vec2 p=uv2*.41+phase.y;
        float swash=texture2D(wind,p+.076*phase.x).a;
        float fine=texture2D(wind,2.55*p+.29*swash-.037*phase.x).a;
        float grain=texture2D(wind,8.35*p+fine*.17).a;
        float density=.58*swash+.57*fine+.42*grain;
        float f=smoothstep(.37,1.04,density);
        float b=1.-r;
        a*=b*b*(.046+.38*f);
        if(phase.z<1.5)a*=1.14;
        rgb*=.72+.38*f;
      }else{
        float gloss=exp(-10.*length(uv2+vec2(.23,.38)));
        float rim=exp(-6.*abs(r-.62));
        if(phase.z>1.5){
          rgb+=.56*rim+1.4*gloss;
          a*=.17+.62*rim+gloss;
        }else{
          a*=1.-smoothstep(.03,1.,r);
          rgb+=.17*rim+.43*gloss;
        }
      }
      gl_FragColor=vec4(rgb,min(.95,a));
      #include <colorspace_fragment>
    }
  `,'白浪、飞沫与气泡柱',11.51)
  function emit(p,random,sample){
    const {radius:r,speed,entry,launch,span,carry}=p
    const theta=carry.length()>.001?Math.atan2(p.dz,p.dx):u.seed.value
    const intensity=min(1,.19+.5*r+.033*speed)
    const number=Math.round(intensity*count*(.39+.61*p.weight))
    const roll=u.highSide.value
    const jets=Array.from({length:37},(_,i)=>{
      const a=theta+tau*(i+random())/37
      const side=sin(a-theta),wing=abs(side)
      const lift=entry?(.34+.84*wing)*(1+.19*roll*side):.71+.19*wing
      return {a,base:.41+.45*random(),lift:(.47+.43*random())*lift,
        spread:(.45+.96*wing)*(.8+.34*random()),delay:.11+.21*random()-.054*side*roll}
    })
    p.airEnd=p.waterEnd=0
    for(let i=0;i<number;i++){
      const choice=random()
      const kind=choice<.45?0:choice<(entry?.59:.49)?1:choice<.91?2:3
      const below=kind>1,mist=kind%2
      const jet=jets[Math.floor(random()*jets.length)]
      const a=jet.a+(random()-.5)*(.08+.34*random())
      const radial=r*(jet.base+random()*.31)
      const x=radial*cos(a),z=radial*sin(a)
      // First contact sheds a little spray. The bulk of the jets rise
      // later, followed by water closing the cavity in the centre.
      const stage=entry&&!below?random():0
      const bow=stage>0&&stage<.16,returning=stage>.8
      let start=random()**2*(below?.57:.34)
      if(bow)start*=.36
      else if(returning)start+=.35
      else if(stage>0)start+=jet.delay
      const flightTime=span*start
      const y=sample(p.x+x,p.z+z,flightTime)+r*(below?-.13:.083)*random()
      birth.setXYZW(i,x,y,z,flightTime)
      const hot=random()
      let side,lift,follow,life,width
      if(below){
        side=launch*(.052+.23*random())*jet.spread
        lift=entry?-speed*(.14+hot*.71):-launch*(.05+.41*hot)
        follow=entry?.65*hot+.23:.19+.29*hot
        width=mist?r*(.11+.41*random()):r*(.009+.051*random()**3)
        life=(.41+.76*random())*(.68+span*3.66)
      }else{
        side=launch*jet.spread*(entry?.52:.14)*(.41+.64*random())
        lift=launch*jet.lift*(mist?.37+.55*hot:.57+.55*hot)
        if(bow){side*=.48;lift*=.53}
        if(returning){
          side*=.52
          lift=launch*(.27+.53*hot)
          if(mist&&hot<.5)lift*=.53
        }
        follow=entry?.04+.29*random():.17+.39*random()
        width=mist?r*(.14+.48*random()):r*(.005+.033*random()**3)
        life=max(.072,lift/g*(1.55+.57*random()))
      }
      flight.setXYZW(i,side*cos(a)+carry.x*follow,lift,side*sin(a)+carry.y*follow,kind)
      grain.setXYZW(i,width,life,random()*tau,.21+.79*random())
      if(below)p.waterEnd=max(p.waterEnd,flightTime+life)
      else p.airEnd=max(p.airEnd,flightTime+life)
    }
    for(const a of [birth,flight,grain]){
      a.clearUpdateRanges();a.addUpdateRange(0,number*4)
      a.needsUpdate=true
    }
    geo.instanceCount=number
  }
  return {emit,mesh}
}

// A fixed pool retains the first wave after the whale lands. Burst data
// is uploaded once on contact; time and camera-relative offsets advance it.
export function impacts(root,u,waveParams,base){
  const field=()=>Array.from({length:capacity},()=>new T.Vector4())
  u.collisionCount={value:0}
  u.collision={value:field()}
  u.currentFlow={value:field()}
  const slots=Array.from({length:capacity},()=>{
    const uniforms={...u,age:{value:0},span:{value:0},launch:{value:0},radiusScale:{value:0},entry:{value:0},
      weight:{value:0},seed:{value:0},highSide:{value:0},carry:{value:new T.Vector2()},source:{value:new T.Vector2()}}
    const sheet=curtain(uniforms,waveParams)
    const cloud=spray(uniforms)
    root.add(sheet,cloud.mesh)
    return {uniforms,sheet,cloud,carry:uniforms.carry.value,active:false}
  })
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let last=null,serial=0
  function stop(p){
    p.active=p.sheet.visible=p.cloud.mesh.visible=false
    p.cloud.mesh.geometry.instanceCount=0
  }
  function clear(){
    for(const p of slots)stop(p)
    u.collisionCount.value=0
    last=null;serial=0
  }
  function impact({x,z,vx=0,vz=0,speed,radius,kind,roll,time}){
    if(![x,z,vx,vz,radius,speed].every(Number.isFinite)||radius<=0||speed<.22)return
    if(kind!=='breach'&&kind!=='entry')return
    const r=clamp(radius,.028,2.8)
    const v=min(speed,28),unit=sqrt(g*r),horizontal=hypot(vx,vz)
    const intensity=v/unit
    if(intensity<.21)return
    const entry=kind==='entry'
    if(slots.some(p=>p.active&&p.entry===entry&&p.age<.095&&hypot(p.x-x,p.z-z)<radius))return
    const p=slots.find(q=>!q.active)||slots.reduce((a,b)=>a.phase>b.phase?a:b)
    const random=seeded(591134+serial++*2654435761)
    const quiet=reduced?.matches
    const weight=(quiet?.29:1)*(.3+.7*smooth(intensity,.16,3.1))*smooth(intensity,.1,.72)
    const impulse=(.58*v+.52*unit)*(entry?1:.91)*smooth(intensity,.05,.86)
    const launch=clamp(impulse,.18,3.35*unit)*(quiet?.43:1)
    const span=max(.09,launch/g)
    const a=min(.98/(horizontal||1),.38/unit)
    p.carry.set(vx,vz).multiplyScalar(min(1,3*unit/(horizontal||1)))
    const contact=Number.isFinite(time)?time:null
    Object.assign(p,{x,z,speed:v,radius:r,entry,contact,age:0,phase:0,amplitude:0,launch,span,unit,weight,
      dx:vx*a,dz:vz*a,active:true})
    const m=p.uniforms
    m.age.value=0;m.span.value=span;m.launch.value=launch;m.entry.value=Number(entry)
    m.seed.value=random()*tau;m.weight.value=weight;m.radiusScale.value=r
    m.highSide.value=roll===1||roll===-1?-roll:Math.sign(sin(3.1*m.seed.value))
    if(weight>=.12)p.cloud.emit(p,random,(x,z,delay)=>base(x,z,(contact??last??u.seconds.value)+delay))
    else p.airEnd=p.waterEnd=p.cloud.mesh.geometry.instanceCount=0
    return true
  }
  function update(t,eye,dt){
    if(last!=null&&t<last-1e-6)clear()
    const step=max(0,dt??(last==null?0:t-last))
    last=t
    let i=0
    for(const p of slots){
      if(!p.active)continue
      p.age+=p.contact==null?step:clamp(t-p.contact,0,step)
      p.contact=null
      p.phase=p.age*p.unit/p.radius
      const a=p.phase
      if(a>=21){stop(p);continue}
      p.amplitude=(p.entry?.32:.25)*p.weight*smooth(a,0,.45)*exp(-.158*a)*(1-smooth(a,13,21))
      const x=p.x-eye.x,z=p.z-eye.z
      const visible=x*x+z*z<120**2&&eye.y> -39
      p.uniforms.age.value=p.age
      p.uniforms.source.value.set(x,z)
      p.sheet.visible=visible&&p.weight>=.12&&eye.y> -1.1&&p.age<(p.entry?2.1:1.78)*p.span
      p.cloud.mesh.visible=visible&&((eye.y> -1.1&&p.age<p.airEnd)||(eye.y<1.1&&p.age<p.waterEnd))
      u.collision.value[i].set(x,z,p.radius,a)
      u.currentFlow.value[i].set(p.dx,p.dz,p.amplitude,p.entry?-.76:.42)
      i++
    }
    u.collisionCount.value=i
  }
  function level(x,z,t){
    let h=base(x,z,t)
    for(const p of slots)if(p.active)h+=height(p,x,z)
    return h
  }
  return {impact,update,clear,height:level}
}

