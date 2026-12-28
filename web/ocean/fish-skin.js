import * as T from 'three'
import {skinNoise,turn} from './fish-form.js'
import {species} from './fish-shapes.js'

// All markings live in the undeformed body frame. Dark bands, rays and
// individual rows of scales stay attached through a full turn.
const plates={
  sergeant:`
    c=mix(vec3(.68,.83,.86),vec3(.13,.48,.65),smoothstep(-.5,1.,q));
    float citrine=smoothstep(.42,.75,q)*smoothstep(-.26,-.06,x)*(1.-smoothstep(.17,.38,x));
    c=mix(c,vec3(.99,.84,.05),citrine);
    float k=x-.037*q+.017*q*q;
    float bands=max(lineMask(k-.275,.026),lineMask(k-.115,.038));
    bands=max(bands,lineMask(k+.051,.035));
    bands=max(bands,lineMask(x+.189-q*.018,.024));
    bands=max(bands,lineMask(x+.272,.012));
    c=mix(c,vec3(.008,.019,.049),bands*smoothstep(-.9,-.53,q));
  `,
  clown:`
    float saddle=smoothstep(-.24,-.02,x)*(1.-smoothstep(.24,.406,x))*smoothstep(-.47,.28,q+.16*sin(27.*x));
    c=mix(vec3(.99,.365,.012),vec3(.095,.026,.012),saddle);
    float front=abs(x-.301-.036*q+.015*q*q)-(.055+.013*q+.009*q*q);
    float rear=abs(x+.014-.037*q)-(.033+.006*q-.006*q*q);
    float seam=min(front,rear)+.002*sin(q*12.+x*23.);
    c=mix(c,vec3(.075,.024,.014),1.-smoothstep(.005,.013,seam));
    c=mix(c,vec3(.62,.93,.98),1.-smoothstep(-.004,.003,seam));
    c+=vec3(.003,.055,.019)*(1.-smoothstep(-.14,.01,x));
  `,
  butterfly:`
    c=mix(vec3(.85,.93,.95),vec3(.73,.8,.85),smoothstep(-.75,.94,q));
    float k=x-.020*q-.003*q*q;
    float bars=fineStripe(k*25.,.079)*smoothstep(-.24,-.16,x)*(1.-smoothstep(.28,.34,x));
    c=mix(c,vec3(.028,.047,.067),bars*(.48+.43*smoothstep(-.8,.1,q)));
    float cap=x+.238-.113*q-.123*q*q-.115*pow(max(0.,q),4.);
    c=mix(c,vec3(.99,.72,.01),1.-smoothstep(-.014,.018,cap));
    float mask=lineMask(x-.379+.051*q,.042+.007*q);
    c=mix(c,vec3(.009,.014,.02),max(mask,lineMask(cap-.026,.050-.012*q*q)));
  `,
  parrot:`
    c=mix(vec3(.027,.142,.143),vec3(.008,.038,.045),smoothstep(-.85,.94,q));
    float band=lineMask(y+.022+.04*sin(16.*x),.007)*smoothstep(.185,.39,x);
    c+=vec3(0.,.095,.12)*(band+.18*smoothstep(.45,.62,q));
    c+=vec3(.108,.35,.17)*lineMask(length(p.xy-vec2(.289,.033)),.017);
    c+=vec3(.032,.036,.028)*lineMask(y-.017-.04*sin(7.*x),.003);
  `,
  sohal:`
    float bulk=smoothstep(-.7,-.34,q)*(1.-smoothstep(.43,.83,q));
    float f=1.-smoothstep(.158,.297,x);
    float band=fineStripe(7.7*q+2.1*x+.52*cos(q*2.+x*9.),.096);
    float face=fineStripe(12.*q+4.*sin(x*18.)*.18,.12);
    c=mix(vec3(.41,.58,.56),vec3(.009,.014,.024),bulk*(1.-.71*band)*f);
    c=mix(c,vec3(.011,.033,.059),smoothstep(.134,.22,x)*smoothstep(-.24,.42,q)*(.94-.46*face));
    c=mix(c,vec3(.045,.327,.32),1.-smoothstep(-.24,-.18,x));
    c=mix(c,vec3(.986,.237,.006),lineMask(y-.002,.007)*(1.-smoothstep(.025,.055,abs(x+.174))));
  `,
  puffer:`
    float belly=1.-smoothstep(-.78,-.38,q);
    c=mix(vec3(.104,.106,.091),vec3(.91,.917,.797),belly);
    vec2 uv=vec2(44.*x,(25.+7.*smoothstep(-.26,.12,x))*q*.21);
    uv.x+=.5*mod(floor(uv.y),2.)+.08*sin(2.3*uv.y);
    float seed=fleck(floor(uv));
    float spots=1.-smoothstep(.16,.225,length(fract(uv)-.5+.14*vec2(seed-.5,fleck(floor(uv)+1.)-.5)));
    c=mix(c,vec3(.98,.99,.9),spots*smoothstep(-.65,-.3,q)*(.61+.39*seed));
    float eye=length((p.xy-vec2(.304,.06))*vec2(1.,.92));
    float base=length((p.xy-vec2(.14,-.006))*vec2(1.46,.94));
    float halo=min(eye,base);
    c=mix(c,mix(vec3(.016,.014,.012),vec3(.78,.76,.54),fineStripe(halo*68.,.12)),1.-smoothstep(.066,.09,halo));
    float flank=smoothstep(.4,.67,-q)*(1.-smoothstep(.84,1.,-q));
    float slope=x+.082*(q+.26)*(q+.26);
    float bars=fineStripe(slope*11.6+.07*sin(39.*slope),.115);
    c=mix(c,vec3(.04,.049,.035),bars*flank*smoothstep(-.29,-.17,x)*(1.-smoothstep(.11,.14,x)));
  `,
  chromis:`
    c=mix(vec3(.31,.92,.77),vec3(.008,.54,.41),smoothstep(-.66,.74,q));
    c+=vec3(.049,.108,.29)*facing;
    c+=vec3(.047,.09,.18)*lineMask(y-.039+.088*(x-.37),.005)*smoothstep(.306,.447,x);
  `,
  anthias:`
    float male=step(.69,reefSeed);
    c=mix(vec3(1.,.207,.023),vec3(.89,.045,.095),male);
    c=mix(c,vec3(1.,.58,.29),.56*(1.-smoothstep(-.84,.13,q)));
    float face=lineMask(y-.5*(x-.36)-.019,.008)*smoothstep(.11,.195,x);
    c=mix(c,vec3(.61,.081,.45),face);
    c+=vec3(.04,.16,.07)*lineMask(y-.5*(x-.36)-.033,.006)*smoothstep(.11,.21,x);
  `,
  sardine:`
    c=mix(vec3(.69,.79,.83),vec3(.024,.147,.199),smoothstep(.11,.82,q));
    c+=vec3(.29,.24,.2)*lineMask(q-.06,.055);
    c+=vec3(.03,.07,.1)*facing;
    c=mix(c,vec3(.017,.047,.063),lineMask(length(p.xy-vec2(.272,.021)),.011));
  `,
  queen:`
    float edge=1.-smoothstep(-.295,-.215,x);
    c=mix(vec3(.051,.184,.256),vec3(.172,.318,.214),.77*smoothstep(-.73,.93,q));
    c=mix(c,vec3(.18,.08,.61),smoothstep(.21,.39,x));
    c=mix(c,vec3(.11,.235,.77),lineMask(x-.208-.043*q*q,.02));
    float crown=length((p.xy-vec2(.285,.124))*vec2(1.,1.7));
    c=mix(c,vec3(0.,.56,.86),lineMask(crown,.044));
    c=mix(c,vec3(.011,.023,.04),lineMask(crown,.032));
    c+=vec3(.05,.03,.4)*lineMask(crown,.008);
    c=mix(c,vec3(.86,.79,.027),edge+smoothstep(.415,.493,x));
    c+=vec3(.028,.078,.43)*lineMask(y-.6*(x-.306)+.056,.008)*smoothstep(.207,.32,x);
  `,
  blue:`
    c=mix(vec3(.036,.054,.47),vec3(.028,.19,.8),smoothstep(-.8,.54,q));
    c=mix(c,vec3(.003,.011,.047),smoothstep(.69,.81,abs(q))*(1.-smoothstep(-.22,-.09,x)));
  `,
  blacksmith:`
    c=mix(vec3(.37,.46,.52),vec3(.079,.14,.23),smoothstep(-.79,.73,q));
    vec2 uv=vec2(x*46.,q*10.);
    uv.x+=mod(floor(uv.y),2.)*.5;
    c*=1.-.65*(1.-smoothstep(.12,.22,length(fract(uv)-.55)))*(1.-smoothstep(-.1,.1,x));
  `,
  rockfish:`
    c=mix(vec3(.38,.39,.36),vec3(.056,.077,.103),smoothstep(-.81,.8,q));
    float patchy=dapple(p.xy*13.)*.67+.33*dapple(p.xy*32.);
    c*=mix(.53,1.33,smoothstep(.3,.65,patchy));
    float mask=fineStripe(13.*(x+.69*y),.16)*smoothstep(.231,.316,x);
    c*=1.-.46*mask;
  `,
  squirrel:`
    c=mix(vec3(.61,.083,.025),vec3(.275,.023,.016),.54+.37*q);
    float stripes=fineStripe(3.72*q-.49*x,.105);
    c=mix(c,vec3(.94,.82,.67),stripes*(1.-smoothstep(.21,.29,x)));
    c=mix(c,vec3(.92,.82,.68),lineMask(x-.246-.065*q,.012));
    c=mix(c,vec3(.91,.74,.64),1.-smoothstep(-.26,-.13,x));
    c=mix(c,vec3(.92,.82,.66),lineMask(y+.047-.011*q,.008)*smoothstep(.345,.426,x));
  `
}
const edging={
  sergeant:`if(id==1.)c*=.48+.42*v;`,
  clown:`if(id==2.)c=mix(c,vec3(.75,.82,.733),smoothstep(.63,1.,u));`,
  butterfly:`if(id==1.)c=mix(c,vec3(.038,.044,.037),lineMask(v-.065,.075));`,
  parrot:`if(id==2.||id==1.)c+=vec3(.025,.26,.57)*smoothstep(.82,.99,outer);`,
  sohal:`
    if(id==3.)c=mix(vec3(.038,.038,.026),c,smoothstep(.12,.43,u)*(1.-smoothstep(.92,1.,u)));
    else c+=vec3(.046,.15,.31)*smoothstep(.81,.98,outer);
  `,
  puffer:`
    if(id==3.)c=mix(vec3(.054,.054,.04),c,smoothstep(.19,.64,u));
    if(id==2.){
      float k=abs(attr.w);
      float pale=1.-smoothstep(.046,.13,min(abs(k-.48),k));
      c=mix(vec3(.076,.087,.072),vec3(.88,.89,.75),pale*.87);
    }
  `,
  blue:`if(id==2.)c=mix(c,vec3(.014,.019,.124),smoothstep(.51,.82,abs(attr.w)));`,
  queen:`
    if(id==1.)c=mix(c,vec3(.99,.71,.016),smoothstep(.83,.98,v));
    if(id==4.)c=vec3(.87,.7,.006);
  `,
  squirrel:`
    if(id==2.)c=mix(c,vec3(.94,.102,.011),smoothstep(.7,.92,abs(attr.w)));
    if(id==1.)c*=.54+.46*smoothstep(.07,.14,abs(fract(u*14.)-.51));
  `
}

// Flexion originates behind the head and travels to the tail. Compress the
// projected length as the spine turns. Rotate the section normal with the bend.
const vertex=`
attribute vec4 partUV;
uniform vec4 swimming;
varying vec3 reefP;
varying vec4 reefAttr;
varying float reefSeed;
float finWave(float x,float phase){
  float f=max(0.,(.222-x)/.722);
  return swimming.z*f*f*sin(phase-4.36*f);
}
`
const beginNormal=`
#include <beginnormal_vertex>
float phase=swimming.w;
#ifdef USE_INSTANCING
  phase=fract(float(gl_InstanceID)*.61803399);
#endif
reefSeed=phase;
float motion=swimming.x*swimming.y*(.945+phase*.121)+phase*6.283185;
float beat=motion+.34*sin(motion*.23);
float tilt=(finWave(position.x+.004,beat)-finWave(position.x-.004,beat))*125.;
objectNormal.x-=tilt*objectNormal.z;
`
const beginPosition=`
#include <begin_vertex>
reefP=position;
reefAttr=partUV;
if(partUV.x==0.){
  float gill=position.x-.216-.044*partUV.w*partUV.w;
  transformed.z*=1.+.042*exp(-gill*gill*3680.)*(.52+.48*sin(motion*.52));
}
if(partUV.x==3.){
  float row=partUV.y;
  float f=sin(motion*1.47+partUV.z*.76-row*.79);
  transformed.z+=partUV.w*row*(.024+.055*f);
  transformed.x+=row*.021*f;
  transformed.y+=row*(.043*cos(motion*1.47+partUV.z*.4-.3)-.009);
}
if(partUV.x==1.)transformed.z+=partUV.z*.012*sin(motion*1.54+position.x*17.);
if(partUV.x==2.)transformed.z+=partUV.y*.009*sin(motion-5.3+partUV.z*.8);
transformed.z+=finWave(position.x,beat);
transformed.x+=max(.0,.21-position.x)*tilt*tilt*.073-tilt*position.z;
`

function fragment(name){
  return `
varying vec3 reefP;
varying vec4 reefAttr;
varying float reefSeed;
${skinNoise}
float fineStripe(float phase,float width){
  float aa=clamp(fwidth(phase)*.5,.008,.48);
  float sharp=1.-smoothstep(width-aa,width+aa,abs(fract(phase)-.5));
  return mix(sharp,2.*width,smoothstep(.12,.44,aa));
}
vec3 reefSkin(vec3 orig,vec3 normal,vec3 view){
  vec3 p=reefP,c=orig;
  vec4 attr=reefAttr;
  float id=floor(attr.x+.5),u=attr.y,v=attr.z,q=attr.w,x=p.x,y=p.y;
  float facing=1.-abs(dot(normal,view));
  if(id==0.){
    { ${plates[name]} }
    float plate=(1.-smoothstep(.18,.263,x))*${name==="puffer"?"0.":"1."};
    float lat=y-.064+.112*x*x+.007*sin(x*17.);
    float cover=lineMask(x-.208-.042*q*q,.0035)*(1.-smoothstep(.5,.87,abs(q)));
    c*=1.-.31*cover;
    vec2 uv=vec2(x*44.,v*43.+.38*sin(x*8.));
    uv.x+=.5*mod(floor(uv.y),2.);
    float scale=length((fract(uv)-vec2(.21,.5))*vec2(1.08,1.));
    float falloff=1.-smoothstep(.16,.81,max(fwidth(uv.x),fwidth(uv.y)));
    float flakes=(fleck(floor(uv))-.5)*.18+.20*lineMask(scale-.61,.07)-.095*lineMask(scale-.701,.035);
    c*=1.+.64*plate*falloff*flakes;
    c+=plate*falloff*vec3(.009,.014,.017)*smoothstep(.48,.87,scale);
    c+=vec3(.015,.021,.019)*lineMask(lat,.0019)*plate;
    float sheen=pow(max(.0,facing),3.);
    c+=vec3(.038,.073,.094)*sheen;
    c*=.796+.157*dapple(p.xy*14.)+.148*dapple(p.xy*51.)+.094*dapple(p.xy*173.);
    c*=1.-.19*pow(abs(q),4.);
    c+=vec3(.03,.043,.044)*smoothstep(.83,.98,-q);
  }else if(id<4.5){
    float outer=(id==1.)?v:u;
    float r=(id==1.)?u*24.:v*18.;
    ${edging[name]||''}
    float striae=fineStripe(r+.036*sin(outer*12.),.082);
    c*=.698+.14*outer+.36*striae;
    if(id==3.||id==4.)c*=.80+.24*outer;
    c+=vec3(.057,.077,.087)*smoothstep(.82,.99,outer);
    c+=vec3(.029,.033,.031)*striae;
  }
  return max(vec3(.0),c);
}
`
}

export function scales(name,clock,seed=.8,membrane=false){
  const s=species[name],swimming=new T.Vector4(0,s.beat*turn,s.stroke,seed)
  const material=new T.MeshPhongMaterial({vertexColors:true,specular:name==='sardine'?0x86aab6:0x3a4746,
    shininess:name==='sardine'?57:32,side:T.DoubleSide})
  if(membrane){
    material.transparent=true
    material.depthWrite=false
    material.forceSinglePass=true
  }
  material.customProgramCacheKey=()=>`fish-anatomy-${name}-${membrane}`
  material.onBeforeCompile=shader=>{
    shader.uniforms.swimming={value:swimming}
    shader.vertexShader=vertex+shader.vertexShader
      .replace('#include <beginnormal_vertex>',beginNormal)
      .replace('#include <begin_vertex>',beginPosition)
    shader.fragmentShader=fragment(name)+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      diffuseColor.rgb=reefSkin(diffuseColor.rgb,normal,normalize(vViewPosition));
    `)
    if(membrane)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=reefAttr.x==1.?reefAttr.z:reefAttr.y;
      float strand=reefAttr.x==1.?reefAttr.y*24.:reefAttr.z*18.;
      float ray=fineStripe(strand+.036*sin(edge*12.),.112);
      float sheet=reefAttr.x==3.?.48:reefAttr.x==4.?.39:.26;
      diffuseColor.a=1.-sheet*(.31+.69*edge)*(1.-.73*ray);
      #include <opaque_fragment>
    `)
  }
  material.onBeforeRender=()=>{swimming.x=clock.value}
  return material
}
