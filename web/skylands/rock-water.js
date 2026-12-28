import * as T from 'three'
import {random} from '../outside-art.js'
import {seaLevel,lighting} from './rock-surface.js'
import {channel,spillways} from './rock-mesas.js'
import {jets,jetPath,sampleJet,jetDrift,throwLength} from './fall-course.js'

const {cos,sin}=Math

const seaFragment=lighting+`
varying vec3 p;
void main(){
  vec3 r=p-cameraPosition;
  float d=length(r);r/=max(.01,d);
  vec2 q=p.xz;
  float t=seconds;
  float sea=cloud(q*.015+vec2(.018*t,0.));
  float detail=noise(q*vec2(.039,.274)+.21*t+sea);
  float rip=noise(q*vec2(.13,.75)+vec2(detail,-.48*t));
  float roll=(.56*detail+.44*rip-.5);
  vec3 normal=normalize(vec3(.035*(detail-.5),1.,.138*roll));
  vec3 reflected=reflect(r,normal);
  vec2 uv=atlasUV(q);
  float coast=0.;
  float wall=0.;
  if(all(lessThan(abs(uv-.5),vec2(.46)))){
    vec2 wind=vec2(sea-.5,roll)*7.;
    coast=textureLod(relief,atlasUV(q+wind),1.3).g;
    vec2 ahead=reflected.xz;
    // Broad, soft reflections are broken into streaks by the crosswind.
    vec3 ht=vec3(textureLod(relief,atlasUV(q+ahead*54.+wind),2.1).r,
                 textureLod(relief,atlasUV(q+ahead*161.+wind),3.3).r,
                 textureLod(relief,atlasUV(q+ahead*377.+wind),4.1).r)*1020.;
    ht-=vec3(54.,161.,377.)*max(reflected.y,.01);
    vec3 coverage=smoothstep(vec3(-37.),vec3(83.),ht+roll*188.);
    wall=dot(coverage,vec3(.39,.36,.25));
  }
  float f=pow(max(.0,1.+r.y),3.);
  vec3 base=mix(vec3(.014,.163,.278),vec3(.028,.535,.447),clamp(coast*3.+sea*.96,.0,1.));
  vec3 sky=mix(skyHue()*.81,vec3(.096,.157,.215),wall);
  float sunLight=sunVis(p+vec3(0.,2.9,0.));
  vec3 water=mix(base*(sunLight*.71+.37),sky,.12+.58*f);
  water*=mix(vec3(1.),vec3(.64,.49,.53),lightMix.y);
  float sun=pow(max(.0,dot(reflected,sunDir)),96.);
  water+=sunColor()*sun*(.17+sunLight*.69);
  water+=vec3(.126,.193,.165)*roll;
  float white=0.;
  for(int i=0;i<4;i++){
    vec3 inlet=outlets[i];
    vec2 pd=(q-inlet.xy)/vec2(1.,.62);
    float u=length(pd)/inlet.z;
    float edge=u+.33*(sea-.5)+.23*roll;
    white+=1.-smoothstep(.34,.89,edge);
    white+=smoothstep(.78,.98,sin(51.*edge-t*2.7))*.61*(1.-smoothstep(.75,1.42,u));
    white+=exp(-5.*abs(edge-.94))*.14;
  }
  white+=smoothstep(.058,.34,coast+.097*roll)*(.34+.56*rip);
  white+=smoothstep(.92,.99,rip+.20*roll)*(.15+.39*sunLight);
  vec3 foam=mix(vec3(1.08,1.23,1.26),vec3(1.22,.78,.56),lightMix.y);
  water=mix(water,foam,clamp(white,0.,1.));
  gl_FragColor=vec4(veil(water,p),1.);
  #include <colorspace_fragment>
}`

const fallFragment=lighting+`
varying vec3 p;varying vec4 flow;
void main(){
  float s=flow.y;
  float f=flow.x;
  float t=seconds;
  vec3 pale=mix(vec3(1.21,1.47,1.57),vec3(1.49,.96,.726),lightMix.y);
  vec3 deep=mix(vec3(.027,.33,.537),vec3(.12,.221,.335),lightMix.y);
  vec3 col;
  float alpha=1.;
  if(flow.z < 0.){
    vec2 q=p.xz;
    float wobble=cloud(vec2(q.x*.14,q.y*.20+t*2.4));
    float ripple=noise(q*vec2(.32,1.45)+vec2(wobble,t*5.9));
    float surge=smoothstep(.01,.98,.84*wobble+.29*ripple);
    float edge=smoothstep(.79,1.,abs(f))+.94*(1.-smoothstep(.0,.14,s));
    col=mix(deep*.69,pale*.79,clamp(.21*surge+.61*edge+.54*ripple*surge*edge,0.,1.));
    float shine=smoothstep(.86,.99,ripple+.17*surge);
    col+=vec3(.37,.47,.43)*shine+.14*cloud(p.xz*.031);
    col*=.71+.36*sunVis(p+vec3(.0,3.,.0));
  }else{
    float u=flow.z;
    float v=8.83*s-t;
    float wind=noise(vec2(u*.071,2.2*s-.23*t))-.5;
    float clump=cloud(vec2(u*.098,v*1.18));
    float line=noise(vec2(u*1.17+clump+.9*s,v*1.95));
    float wisps=noise(vec2(u*.36+wind,v*.82));
    float spray=noise(vec2(u*1.67+clump,v*21.7));
    float rim=smoothstep(.38,.98,abs(f));
    float gloss=.71*clump+.33*line+.16*wisps+.13*spray-.21+.13*rim+.17*s;
    float nearLip=1.-smoothstep(.02,.15,s);
    col=mix(deep,pale,smoothstep(.08,1.07,gloss+.18*nearLip));
    col*=.81+.11*wisps+.18*line+.08*spray;
    float ragged=noise(vec2(u*.077+.51*clump,v*.73));
    float split=smoothstep(.20,.94,s);
    alpha=clamp(1.-.61*rim-.56*split+.69*(wisps+clump-.97)+.18*line,0.,1.);
    alpha*=smoothstep(.04,.37,.78-abs(f)+.21*clump+.22*spray+.16*nearLip+.15*ragged);
    alpha*=clamp((1.+.61*split*(ragged-.56))*flow.w,0.,1.);
    alpha*=1.-.72*smoothstep(.78,.99,s);
  }
  gl_FragColor=vec4(veil(col,p),alpha);
  #include <colorspace_fragment>
}`

const sprayVertex=`
uniform float seconds,screenHeight;
attribute vec4 offset;
varying float strength;
void main(){
  float life=fract(offset.x+seconds*offset.y);
  float z=offset.z;
  float moving=step(-201.,position.y);
  float height=mix(life,-life*.76,moving);
  vec3 world=position+vec3((offset.w-.5)*2.,height, -1.28*life)*z*.95;
  vec4 mv=modelViewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(z*(.6+life)*screenHeight/max(10.,-mv.z),1.,345.);
  strength=sin(life*3.14159)*(.28+.11*offset.w)*smoothstep(.0,z*1.48,-mv.z);
  strength*=1.-.58*moving;
}`
const sprayFragment=`
uniform vec3 lightMix;
varying float strength;
void main(){
  float d=length(gl_PointCoord-.5);
  float core=1.-smoothstep(.0,.48,d);
  gl_FragColor=vec4(mix(vec3(.79,1.04,1.16),vec3(1.14,.72,.52),lightMix.y),core*core*strength);
  #include <colorspace_fragment>
}`

function prism(group,uniforms){
  const g=new T.PlaneGeometry(1,1,72,5)
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const a=u*Math.PI
    const r=201+(v-.5)*28
    position.setXYZ(i,82+r*cos(a),seaLevel+1.11*r*sin(a),289-.09*r*cos(a))
  }
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 U;
      void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 U;
      uniform vec3 lightMix;
      void main(){
        vec3 rgb=1.18*exp(-27.*pow(abs(U.y-vec3(.77,.49,.23)),vec3(2.)));
        rgb+=vec3(.15)+vec3(.34,.0,.35)*exp(-98.*(U.y-.14)*(U.y-.14));
        float ratio=(295.-cameraPosition.z)/length(vec3(82.,-138.,295.)-cameraPosition);
        float fade=smoothstep(.0,.34,min(U.x,1.-U.x))*smoothstep(.12,.69,ratio);
        float halo=smoothstep(.0,.29,min(U.y,1.-U.y));
        gl_FragColor=vec4(rgb,.17*fade*halo*(1.-lightMix.y));
        #include <colorspace_fragment>
      }`
  })
  m.forceSinglePass=true
  const rainbow=new T.Mesh(g,m)
  rainbow.name='虹桥';rainbow.renderOrder=6;group.add(rainbow)
}

export function addWater(group,uniforms,map){
  const rng=random(7393),pos=[],indices=[],flow=[],mist=[],drift=[]
  function grid(cols,rows,point){
    const from=pos.length/3
    for(let j=0;j<=rows;j++){
      for(let i=0;i<=cols;i++){
        point(i/cols*2-1,j/rows)
        if(i===cols||j===rows)continue
        const a=from+j*(cols+1)+i,b=a+1,c=a+cols+1
        indices.push(a,b,c,b,c+1,c)
      }
    }
  }
  const mouths=[]
  for(const o of spillways){
    const start=indices.length
    grid(16,44,(f,s)=>{
      const z=o.z+o.l*s
      const [x,w]=channel(o,z)
      pos.push(x+w*f*(1.+.28*Math.min(s*9.,1)),o.y-.06+.051*s,z)
      flow.push(f,s,-1,1)
    })
    map.raster(pos,indices.slice(start))
    const reach=throwLength(o)
    mouths.push(new T.Vector3(o.x,o.z-reach,o.w*.92))
    // Time is the parametric coordinate. Constant horizontal launch speed,
    // accelerating vertical speed and small perturbations give separate veils.
    for(const jet of jets){
      const [a,b]=jet
      grid(Math.ceil((b-a)*o.w*.53)+1,24,(f,s)=>{
        const path=jetPath(o,jet,(a+(b-a)*(.5+.5*f))*o.w)
        pos.push(...sampleJet(path,s))
        flow.push(f,s,path.phase,path.volume)
      })
    }
    for(let i=0;i<86;i++){
      const s=.24+.68*rng()
      mist.push(o.x+(rng()-.5)*o.w*(1.+s*.46),o.y-(o.y-seaLevel)*s*s,o.z-reach*s)
      drift.push(rng(),.24+.31*rng(),(16+55*rng())*(.47+s),rng())
    }
    for(let i=0;i<142;i++){
      const q=rng()-.5
      mist.push(o.x+q*o.w*1.35,seaLevel+rng()*19,o.z-reach*(.79+.38*rng()))
      drift.push(rng(),.09+.22*rng(),17+76*rng(),rng())
    }
  }
  const sheet=new T.BufferGeometry()
  sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  sheet.setAttribute('flowData',new T.Float32BufferAttribute(flow,4));sheet.setIndex(indices)
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:jetDrift+`attribute vec4 flowData;
      varying vec3 p;varying vec4 flow;
      uniform float seconds;
      void main(){
        p=position;flow=flowData;
        if(flow.z>.0)p=driftJet(p,flow.z,flow.y,seconds);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:fallFragment})
  m.forceSinglePass=true
  const falls=new T.Mesh(sheet,m);falls.name='四道飞瀑';falls.renderOrder=2;group.add(falls)
  const ocean=new T.Mesh(new T.PlaneGeometry(19000,19000).rotateX(-Math.PI*.5),new T.ShaderMaterial({
    uniforms:{...uniforms,outlets:{value:mouths}},
    vertexShader:`varying vec3 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:'uniform vec3 outlets[4];\n'+seaFragment
  }))
  ocean.position.y=seaLevel;ocean.name='绿松石海湾';group.add(ocean)
  const p=new T.BufferGeometry()
  p.setAttribute('position',new T.Float32BufferAttribute(mist,3))
  p.setAttribute('offset',new T.Float32BufferAttribute(drift,4))
  const plume=new T.Points(p,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,vertexShader:sprayVertex,fragmentShader:sprayFragment
  }))
  plume.name='浪花与水雾';plume.renderOrder=4;group.add(plume)
  prism(group,uniforms)
}
