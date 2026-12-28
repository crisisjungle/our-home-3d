import * as T from 'three'
import {noiseMap} from './water.js'
import {seeded} from './chart.js'

// The same water column is sampled behind the last rock and in the sky.
// Work in linear light, including atmospheric perspective. The warm part of
// sunlit colours attenuates much faster than the blue-green component.
const column=`
  uniform sampler2D swell;
  uniform float tidalTime,solar,glassLevel,fillLevel,beamGain,canopy;
  uniform vec3 seaLow,seaHigh,spotAxis;
  float seaN(vec2 uv){return texture2D(swell,uv).r;}
  vec3 current(vec3 d) {
    float up=smoothstep(-.77,1.,d.y);
    vec3 water=mix(seaLow,seaHigh,up*up);
    vec3 sun=normalize(vec3(-.37,.72,-.91));
    float flare=max(dot(d,sun),0.);
    if(solar>.005){
      vec2 v=d.xz-sun.xz*(d.y/sun.y);
      vec2 ray=v/(length(v)+.08);
      vec2 base=(cameraPosition.xz+glassLevel*(sun.xz/sun.y))*.016;
      float shaft=0.;
      for(int i=0;i<3;i++){
        float z=float(i)+1.;
        vec2 a=base+ray*(.27+.43*z)+vec2(-.012,.005)*tidalTime*z;
        shaft+=pow(max(0.,seaN(a)+.21*seaN(3.1*a)-.48),2.)*.91;
      }
      water+=solar*vec3(.55,.94,.96)*((.1+flare*.52)*shaft+.24*pow(flare,8.));
      if(d.y>.025){
        vec2 uv=(cameraPosition.xz+glassLevel*d.xz/d.y)*vec2(.069,.177);
        vec2 s=vec2(seaN(.57*uv+tidalTime*.024),seaN(uv*.48-tidalTime*.02));
        float ripple=seaN(uv+.45*s+tidalTime*.034)+.47*seaN(uv*2.7-s-tidalTime*.042)
                     +.24*seaN(6.2*uv+tidalTime*.072);
        float above=smoothstep(.06,.74,d.y)*solar;
        if(canopy>.1){
          float leaves=.24+.73*smoothstep(.4,1.2,ripple);
          water=mix(water,vec3(.61,.365,.068)+vec3(1.08,.637,.178)*pow(flare,4.),canopy*leaves*above);
          above*=.35;
        }
        water+=above*(vec3(.51,.81,.89)*((ripple-.84)*1.42+smoothstep(1.,1.36,ripple)*(.21+1.6*pow(flare,4.)))
                +vec3(1.,1.,.84)*(pow(flare,185.)+.42*pow(flare,36.))*(.21+.9*ripple));
      }
    }
    float cosine=max(0.,dot(spotAxis,d));
    water+=vec3(.135,.22,.21)*beamGain*(.38*pow(cosine,12.)+.42*pow(cosine,32.));
    return max(water,vec3(.0003,.001,.002));
  }
`
const waterLight=`
  {
    vec3 delta=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    float len=length(delta);
    vec3 dir=delta/max(.00001,len);
    vec3 psea=cameraPosition+delta;
    if(solar>.01 && len<25. && psea.y<.04){
      // The caustic field moves in world space, including on moving fish.
      vec2 q=(psea.xz+vec2(.52,1.26)*psea.y)*vec2(.18,.225);
      vec2 shift=vec2(tidalTime*.016,-tidalTime*.011);
      vec2 warp=vec2(seaN(q*.55+shift),seaN(q*.71-shift));
      float distA=abs(seaN(q+.24*warp+shift)-.5);
      float distB=abs(seaN(1.61*q-.12*warp-shift)-.49);
      float lace=exp(-24.*distA)*exp(-1.8*distB)+.75*exp(-30.*distB);
      float litUp=max(0.,dot(normal,mat3(viewMatrix)*normalize(vec3(-.37,.72,-.91))));
      outgoingLight*=1.+solar*(.18+litUp)*(.98*lace-.16)*(1.-smoothstep(8.,25.,len));
    }
    vec3 water=current(dir);
    float wet=smoothstep(-.065,.07,-psea.y);
    float distK=len*mix(.001,fogDensity,wet);
    vec3 absorb=exp(-distK*vec3(1.24,.48,.36)-distK*distK*.62);
    absorb*=1.-smoothstep(2.2,3.3,distK);
    float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    if(peak>.64)outgoingLight*=(.64+.36*(1.-exp(-2.77*(peak-.64))))/peak;
    outgoingLight=mix(water,outgoingLight,absorb);
  }`
function drifting(uniforms,random){
  const g=new T.BufferGeometry(),xyz=[]
  for(let i=0;i<3400;i++)xyz.push(14*random(),14*random(),14*random())
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float tidalTime,beamGain,solar;
      uniform vec3 spotAxis,suspended;
      varying float gain;
      void main(){
        float k=fract(position.y*234.24);
        vec3 d=position+vec3(tidalTime*.018+.086*sin(position.z+tidalTime*.49),-tidalTime*(.018+.026*k),.067*cos(tidalTime*.32+position.x));
        d=mod(d-suspended+7.,14.)-7.;
        vec4 mv=viewMatrix*vec4(d+cameraPosition,1.);
        float r=length(d);
        float c=pow(max(0.,dot(normalize(d),spotAxis)),9.);
        gain=smoothstep(.19,1.,r)*(1.-smoothstep(2.,6.6,r))*(.22+.68*k*k)*(.32+.64*beamGain*c+.14*solar);
        gain*=1.-smoothstep(-.21,.0,d.y+cameraPosition.y);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((1.5+2.3*k)/max(.18,-mv.z),1.,8.);
      }`,
    fragmentShader:`
      varying float gain;
      void main(){
        gl_FragColor=vec4(.76,.96,1.,gain*(1.-smoothstep(.04,.49,length(gl_PointCoord-.5))));
      }`
  })
  const snow=new T.Points(g,m)
  snow.frustumCulled=false;snow.renderOrder=8;return snow
}

export function habitat(scene){
  const random=seeded(168323)
  const field=noiseMap(random)
  const low=new T.Color(),high=new T.Color(),axis=new T.Vector3(0,0,-1)
  const u={suspended:{value:new T.Vector3()},canopy:{value:0},swell:{value:field},tidalTime:{value:0},solar:{value:1},glassLevel:{value:6},
    seaLow:{value:low},seaHigh:{value:high},fillLevel:{value:1},spotAxis:{value:axis},beamGain:{value:1}}
  const sky=new T.Mesh(new T.SphereGeometry(90,36,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:u,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:column+`
      varying vec3 ray;
      void main(){
        gl_FragColor=vec4(current(normalize(ray)),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=.008*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
      }`
  }))
  sky.renderOrder=-100;sky.name='深度散射与水面天光'
  const snow=drifting(u,random)
  const hemi=new T.HemisphereLight(0xe4fbff,0x9cbdca,1.65)
  const sun=new T.DirectionalLight(0xfff5df,2)
  sun.position.set(-.37,.72,-.91)
  const spot=new T.SpotLight(0xfff6df,0,22,.76,.84,.45)
  const rim=new T.DirectionalLight(0x85def7,.52)
  rim.position.set(2,1.4,3)
  scene.fog=new T.FogExp2(0x21839a,.07)
  scene.add(sky,snow,hemi,sun,rim,spot,spot.target)
  const enhanced=new WeakSet()
  function coat(root){
    root.traverse(node=>{
      const materials=Array.isArray(node.material)?node.material:[node.material]
      for(const m of materials){
        if(!(m?.isMeshStandardMaterial||m?.isMeshLambertMaterial||m?.isMeshPhongMaterial)||!m.fog||enhanced.has(m))continue
        enhanced.add(m)
        const modify=m.onBeforeCompile,key=m.customProgramCacheKey()
        m.customProgramCacheKey=()=>key+'-lagoon-light-2'
        m.onBeforeCompile=(shader,r)=>{
          modify.call(m,shader,r)
          Object.assign(shader.uniforms,u)
          shader.fragmentShader=column+shader.fragmentShader
            .replace('#include <opaque_fragment>',waterLight+'\n#include <opaque_fragment>')
            .replace('#include <fog_fragment>','')
        }
      }
    })
  }
  const aim=new T.Vector3(),lampOrigin=new T.Vector3(),fixed=new T.Vector3(),right=new T.Vector3()
  let point=null,relative=false
  function setTarget(p,view){
    point=p?.clone()||null
    relative=!!view
    if(point&&view)view.worldToLocal(point)
  }
  const lastEye=new T.Vector3(),travel=new T.Vector3()
  function update(t,camera,{bright,light,assist},dt,lander=false){
    u.tidalTime.value=t
    const {x,y,z}=camera.position
    const {smoothstep:smooth,lerp}=T.MathUtils
    const h=Math.max(.21,-y)
    const day=Math.exp(-.016*Math.max(0,h-5))*(1-smooth(h,93,200))
    const kelp=1-smooth(Math.hypot(x-22,z+25,y+5),3.8,18)
    const blue=1-smooth(Math.hypot(x-22,z+126,y+16),12,49)
    const twilight=smooth(h,94,1100),trench=smooth(h,3600,7500)
    // Optical attenuation and the observer's artificial fill light are
    // separate. Even the safe setting loses its warm wavelengths with depth.
    const comfort=assist?1.28:bright?1-.37*twilight:.009+.054*(1-twilight)
    const fill=lerp(comfort,1,day)
    u.canopy.value=kelp;u.solar.value=day;u.glassLevel.value=h;u.fillLevel.value=fill
    low.setHex(0x074366).lerp(fixedColor.setHex(0x0a2144),twilight).lerp(fixedColor.setHex(0x092344),trench).multiplyScalar(comfort)
    high.setHex(0x288fb3).lerp(fixedColor.setHex(0x296297),twilight).lerp(fixedColor.setHex(0x266787),trench).multiplyScalar(comfort)
    low.lerp(fixedColor.setHex(0x056884),day).lerp(fixedColor.setHex(0x0c5050),kelp).lerp(fixedColor.setHex(0x063877),blue)
    high.lerp(fixedColor.setHex(0x56dbdd),day).lerp(fixedColor.setHex(0xb7d594),kelp).lerp(fixedColor.setHex(0x39b9ed),blue)
    // Retain a glimmer of blue overhead long after the slope fades.
    if(!bright&&!assist)high.add(fixedColor.setHex(0x166991).multiplyScalar((1-day)*(1-smooth(h,154,750))))
    if(lander&&!assist){
      low.setHex(0x01071a)
      high.setHex(0x0b1e42)
    }
    sky.position.copy(camera.position)
    scene.fog.color.copy(low).lerp(high,.30)
    // A long grazing beam picks out the slope beyond the animal in front.
    // Leave the unassisted water column dark when the lamp is off.
    const survey=smooth(h,65,260)
    scene.fog.density=Math.max(.033,lerp(.076,.052,twilight)+.012*day+.029*kelp-.043*blue
      +.086*Math.max(0,1-fill)*(1-day)-(bright?.042:0)*survey)
    hemi.color.setHex(0xd6f5ff).lerp(fixedColor.setHex(0xdbffdc),kelp)
    hemi.groundColor.setHex(0x7596ad).lerp(fixedColor.setHex(0x85a8b4),day)
    hemi.intensity=.036+1.89*fill
    sun.intensity=.047+fill*1.24+day*.71
    rim.intensity=.035+fill*.48
    snow.visible=y<.12
    // Keep nearby particles legible during time-compressed dives. Below
    // cruising speed they retain their precise world coordinates.
    travel.subVectors(camera.position,lastEye)
    if(dt>0)u.suspended.value.add(travel.clampLength(0,dt*5.7))
    else if(!camera.position.equals(lastEye))u.suspended.value.copy(camera.position)
    lastEye.copy(camera.position)
    right.set(.118,.064,.01).applyQuaternion(camera.quaternion)
    lampOrigin.copy(camera.position).addScaledVector(right,day*.76+.24)
    spot.position.copy(lampOrigin)
    // A passing sub can travel farther than the beam in a single second.
    // Keep the selected bearing during transit. At rest, track the selected
    // rock until it leaves the view, then light the route ahead again.
    if(point&&!relative){
      aim.copy(point).project(camera)
      if(Math.abs(aim.x)>1.07||Math.abs(aim.y)>1.07||Math.abs(aim.z)>1)point=null
    }
    if(point){
      aim.copy(point)
      if(relative)aim.applyMatrix4(camera.matrixWorld)
    }
    else aim.set(0,0,-2.2).applyQuaternion(camera.quaternion).add(camera.position)
    // Smooth the *direction*, never an old position left behind the craft.
    aim.sub(lampOrigin).normalize()
    if(!dt)fixed.copy(aim)
    else fixed.lerp(aim,1-Math.exp(-dt*10.5)).normalize()
    axis.copy(fixed)
    spot.target.position.copy(lampOrigin).add(fixed)
    const focus=light===2
    const lightPower=(focus?3.53:1.68)*(1.-day*.61)
    const underwater=1-smooth(y,-.12,.3)
    spot.angle=focus?.365:.91
    spot.distance=22+survey*(focus?38:26)
    spot.intensity=light?underwater*(lightPower+.18*trench+.42*survey):0
    u.beamGain.value=light?underwater*(focus?.73:.26)*(1.-day*.74):0
    // Only the reference lens takes on the short illumination range of
    // the lander. Free swimming keeps the selected visibility and light.
    if(lander&&!assist){
      hemi.intensity=.22;sun.intensity=.12;rim.intensity=.12
      scene.fog.density=.94
      spot.distance=1.74
      spot.angle=focus?.53:1.06
      spot.intensity=light?(focus?4.61:3.89):0
      u.beamGain.value=light?.012:0
    }
    return day
  }
  const fixedColor=new T.Color()
  return {coat,update,setTarget,uniforms:u}
}

export function releasePatch(root){
  const freed=new Set()
  function dispose(o){if(o&&!freed.has(o)){freed.add(o);o.dispose()}}
  root.traverse(node=>{
    if(node.isInstancedMesh)dispose(node)
    dispose(node.geometry)
    for(const m of Array.isArray(node.material)?node.material:[node.material]){
      if(!m)continue
      for(const p of Object.values(m))if(p?.isTexture)dispose(p)
      dispose(m)
    }
  })
  root.removeFromParent()
}
