import * as T from 'three'
import {terraceSky,terraceLight} from './milan/terrace-light.js'
import {bankSky,eveningAir} from './prague/cihelna/sky.js'
import {plateSky,plateSun} from './prague/cupola/air.js'
import {squareLight} from './prague/cupola/calendar.js'
import radiance from './prague/roofline/daylight.bin'
import julyLight from './prague/roofline/summer16.bin'
import augustLight from './prague/roofline/summer19.bin'
import day from '../iceland/day.webp'
import dusk from '../iceland/dusk.webp'
import twilight from '../iceland/night.webp'

// RGB stores log radiance, as in the apartment's northern coast scene.
// The camera is free to turn through 360 degrees without a panorama seam.
const frag=`
uniform sampler2D air,evening,clouds,westSky;
uniform vec3 weights,mist,sunDir;
uniform float clock;
uniform vec3 ridgeWeather;
uniform vec4 plateLight,marbleSky;
uniform vec2 bankLight;
uniform float terraceExposure,courtLight,streetDusk,highCloud;
uniform vec3 bankTints[4];
varying vec3 ray;
vec3 panorama(sampler2D tex,vec3 v,float shift){
  vec2 p=vec2(atan(v.x,v.z)*.159154943+shift,asin(clamp(v.y,0.,1.))*.63661977);
  vec2 a=dFdx(p),b=dFdy(p);
  a.x-=floor(a.x+.5);b.x-=floor(b.x+.5);
  return exp2(textureGrad(tex,p,a,b).rgb*3.75)-1.;
}
void main(){
  vec3 v=normalize(ray);
  vec3 blue=panorama(air,v,.746+.000026*clock)*vec3(.40,.472,.555);
  blue=pow(max(blue,vec3(.001)),vec3(1.29,1.215,1.08));
  vec3 sunset=panorama(evening,v,.84+.000013*clock)*vec3(.685,.445,.413);
  vec3 shade=panorama(clouds,v,.67+.000022*clock);
  vec3 night=mix(vec3(.021,.061,.151),vec3(.001,.004,.022),pow(smoothstep(.0,.53,v.y),.5));
  night+=vec3(.007,.008,.009)*clamp(shade-.92,0.,1.2);
  float sun=max(0.,dot(v,sunDir));
  vec3 horizon=mist+vec3(.8,.45,.2)*pow(sun,14.)*(.15*weights.x+weights.y);
  vec3 col=weights.x*blue+weights.y*sunset+weights.z*night;
  col=mix(horizon,col,smoothstep(-.012,.105,v.y));
  col+=vec3(1.,.79,.45)*(.4*weights.x+weights.y)*(.22*pow(sun,36.)+.88*pow(sun,430.)+.92*pow(sun,3500.));
  // Western telephoto views. A cloudy horizon on V38 and the
  // late-afternoon blue of V43. Keep dusk and night interactive.
  float clear=smoothstep(-.024,.087,v.y);
  vec3 cloud=vec3(dot(col,vec3(.23,.56,.21)));
  vec3 veil=mix(vec3(.87,.74,.675),vec3(.511,.58,.69),clear);
  col=mix(col,mix(veil,cloud,.17),ridgeWeather.x);
  vec3 haze=mix(vec3(.421,.511,.494),vec3(.048,.347,.462),smoothstep(-.025,.061,v.y));
  col=mix(col,mix(haze,col,.093),ridgeWeather.y);
  col=mix(col,mix(vec3(.611,.637,.69),col,.24),ridgeWeather.z);
  ${plateSky}
  ${eveningAir}
  ${terraceSky}
  if(highCloud>0.){
    float high=smoothstep(.023,.334,v.y);
    vec3 vapour=mix(vec3(1.57,1.48,1.33),vec3(.885,.984,1.095),high);
    col=mix(col,vapour+.24*col,highCloud);
  }
  if(cameraPosition.z>1600.){
    // The southern reference was filmed under an overcast sky.
    vec3 view=normalize(vec3(v.x*3.2+1.19,(v.y+.033)*7.68,v.z));
    vec3 wet=panorama(air,view,.728+clock*.00007);
    float grey=dot(wet,vec3(.37,.39,.24));
    vec3 m=mix(vec3(.361,.43,.482),vec3(1.,.963,.884),smoothstep(.22,1.98,grey));
    m=mix(m,vec3(.76,.763,.722),1.-smoothstep(.011,.071,v.y));
    col=mix(col,m*1.172,weights.x);
  }
  vec3 shoreSky=mix(vec3(.821,1.07,1.324),vec3(.421,.796,1.209),smoothstep(.05,.44,v.y));
  col=mix(col,shoreSky+.161*col,.858*terraceExposure);
  if(courtLight>0.){
    float ceiling=smoothstep(.262,.949,v.y);
    vec3 haze=mix(vec3(1.277,1.226,1.136),vec3(.287,.592,.876),ceiling);
    vec3 duskBlue=mix(vec3(.009,.054,.206),vec3(.0046,.017,.066),ceiling);
    vec3 yard=mix(haze+.137*blue,duskBlue+(shade-.5)*.012,weights.z);
    col=mix(col,yard,courtLight);
  }
  if(streetDusk>0.){
    vec3 north=mix(vec3(.513,.627,.794),vec3(.229,.39,.831),smoothstep(.006,.244,v.y));
    north+=.012*(shade-.5);
    col=mix(col,north,streetDusk);
  }
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`
const triple=(x,y,z)=>new T.Vector3(x,y,z)
const solar=[triple(-.646,.757,.398),triple(-.9,.305,.325),triple(-.6,.58,-.6)].map(v=>v.normalize())
// November, Old Town Square. The projected heads and feet of shadows
// near the garden (Elekes 1, 8–12s) give a median horizontal vector of
// about 2.28 m east, 3.65 m south per assumed 1.71 m of person height.
// This is specific to the two documentary views, not the city default.
const lowSun=triple(2.28,1.71,3.65).normalize()
// scripts/europe/prague/cupola/shadow_fit.py. V43 uses the
// displacement of shadows cast by the northern vents. V156 uses
// the image record with local summer time assumed.
const september=triple(-1,.133762,-.039632).normalize()
const may=triple(-.943445,.328043,-.047943).normalize()
const matchedSun={
  prof1:triple(-.633592,.668220,.389927),
  prof30:triple(-.633592,.668220,.389927),
  prof2:triple(.044973,.744886,.665674),
  trinity149:triple(.691178,.685781,.227986),
  precinct132:triple(.125156,.308475,.942962),
  trinity133:triple(.121175,.308819,.943370),
  guest111:triple(.553924,.748805,.363950),
  guest112:triple(.548830,.751172,.366779),
  guest134:triple(.101060,.310710,.945117),
  prof24:triple(-.784645,.483014,.388626)
}
const keys=[triple(1,0,0),triple(0,1,0),triple(0,0,1)]
const colors=c=>c.map(x=>new T.Color(x))
const fogs=colors([0xd3e1ea,0xf9bc96,0x2c4771])
const direct=colors([0xffefd9,0xffb675,0x8aaff5])
const sky=colors([0xfffaff,0xffebed,0x94bafa])
const below=colors([0xad9f95,0xbba39e,0x5d6589])
const mix=(target,[a,b,c],v)=>target.copy(a).multiplyScalar(v.x).addScaledVector(b,v.y).addScaledVector(c,v.z)
const blend=(target,[a,b,c],{x,y,z})=>target.setRGB(a.r*x+b.r*y+c.r*z,a.g*x+b.g*y+c.g*z,a.b*x+b.b*y+c.b*z)
export async function atmosphere(scene,renderer,low){
  const lightMix=triple(1,0,0),sunDir=solar[0].clone(),clock={value:0}
  const loader=new T.TextureLoader()
  const [air,evening,clouds]=await Promise.all([day,dusk,twilight].map(async url=>{
    const tex=await loader.loadAsync(url);tex.wrapS=T.RepeatWrapping;return {value:tex}
  }))
  scene.fog=new T.FogExp2(0xd3e1ea,.000634)
  // A field in world azimuth and elevation, in linear light. Alpha
  // records the confidence of the sky measurement in each direction.
  const field=(array,w,h)=>{
    const texture=new T.DataTexture(array,w,h,T.RGBAFormat)
    texture.minFilter=texture.magFilter=T.LinearFilter
    texture.needsUpdate=true
    return texture
  }
  const bank=bankSky(),highCloud={value:0},streetDusk={value:0},courtLight={value:0},terraceExposure={value:0},softBlue=new T.Color(.882,.938,1.)
  const skies=[field(radiance,480,96),field(augustLight,250,158),field(julyLight,522,182)]
  const westSky={value:skies[0]},marbleSky=new T.Vector4(0,0,0,0)
  const weather=triple(0,0,0),plate=new T.Vector4(0,0,0,0)
  const s=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
    uniforms:{...bank.uniforms,marbleSky:{value:marbleSky},courtLight,streetDusk,highCloud,terraceExposure,air,evening,clouds,clock,westSky,plateLight:{value:plate},ridgeWeather:{value:weather},weights:{value:lightMix},sunDir:{value:sunDir},mist:{value:scene.fog.color}},
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.)).xyww;}`,
    fragmentShader:frag,side:T.BackSide,depthWrite:false
  }))
  s.name='伏尔塔瓦河上空';s.frustumCulled=false;s.renderOrder=20
  const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight()
  scene.add(s,sun,sun.target,ambient)
  sun.castShadow=true
  const mapSize=low?1024:2048
  sun.shadow.mapSize.set(mapSize,mapSize)
  sun.shadow.bias=-.000092;sun.shadow.normalBias=.129;sun.shadow.radius=1.54
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  // The geometry does not move. Keep the sun's shadow projection anchored
  // until a change of position, light or buildings actually requires it.
  const mark=triple(0,0,0),axis=triple(0,0,0),p=triple(0,0,0)
  // Direction of the lamp shadow in the brickworks courtyard. Heights
  // come from the lantern proportions. The camera can leave this block.
  const courtWest=triple(-.844,.28,-.599).normalize()
  const morning=triple(2.803,4.06,1.863).normalize()
  // The operator's tour shows sunlight across the wall and door
  // reveals. Use the tree and bracket shadows as a separate bearing.
  const terrace=triple(3.488,3.971,2.734).normalize()
  const spring=triple(-.675,4.06,4.137).normalize()
  const lateSummer=triple(-.955,4.06,5.228).normalize()
  // FMc, 26 March 2018 at 13:24:07 UTC. Apparent bearing 218.94°,
  // elevation 40.00°, with grid convergence and cathedral yaw applied.
  // The studio's local origin is translated once when assembling the city.
  const juneLight=triple(.7,.7,.144).normalize()
  const northRoof=triple(64,31,-25),marchSun=triple(-.47683361,.64285088,.59947682).normalize()
  const white=new T.Color(0xffffff),bounce=new T.Color(0x9aaccb)
  let zone=0,dirty=true
  function update(dt,time,camera,index,cut=false){
    clock.value=time
    if(cut)lightMix.copy(keys[index])
    else lightMix.lerp(keys[index],1-Math.exp(-dt*2.35))
    if(lightMix.distanceToSquared(keys[index])<.00004)lightMix.copy(keys[index])
    const {x:d,y:e,z:n}=lightMix
    camera.userData.courtDusk=e
    bank.update(camera,n)
    const autumn=camera.userData.november?d:0
    mix(sunDir,solar,lightMix).lerp(lowSun,autumn).normalize()
    const influence=squareLight(camera.userData.ridge,camera.position)
    const ref=influence>0?camera.userData.ridge:null
    const overcast=ref==='ridge38'||ref==='trinity133'||ref==='precinct132'||ref==='guest134'||ref==='guest111'||ref==='guest112'?d*influence:0,late=ref==='ridge43'?d:0,warm=ref==='ridge156'?d:0
    weather.set(overcast,late,warm)
    camera.userData.ridgeLight=weather
    sunDir.lerp(september,late).lerp(may,warm).normalize()
    if(matchedSun[ref])sunDir.lerp(matchedSun[ref],d*influence).normalize()
    plateSun(camera,d,sunDir,plate)
    const trip=camera.userData.calendar
    // Case's June sequence. The camera reports no time zone. Use
    // the stone returns and the direction of the reflected light.
    const june=trip==='DC54'||trip==='DC196'||trip==='plate2'||trip==='plate1'
    const cove=june?1.-T.MathUtils.smoothstep(camera.position.distanceTo(northRoof),19,33):0
    highCloud.value=cove*d
    if(cove)sunDir.lerp(juneLight,cove*d).normalize()
    const roof=trip==='FMc'||trip==='northWalk'
    const arc=roof?1.-T.MathUtils.smoothstep(camera.position.distanceTo(northRoof),16,27):0
    if(arc)sunDir.lerp(marchSun,arc*d).normalize()
    const bySwan=trip==='brickSwan'||trip==='brickSwanDay'
    streetDusk.value=bySwan?e*(1.-T.MathUtils.smoothstep(Math.hypot(camera.position.x+102,camera.position.z+220),25,56)):0
    const bankSun=trip==='brickTour'?terrace:trip==='brickApril'?spring:trip==='brickAugust'?lateSummer:(trip==='brickWorks'||trip==='brickGallery')?morning:null
    const quay=(bankSun||trip==='brickDusk')?1.-T.MathUtils.smoothstep(Math.hypot(camera.position.x+75,camera.position.y-8,camera.position.z+166),56,102):0
    if(quay&&bankSun)sunDir.lerp(bankSun,quay*d).normalize()
    if(quay&&trip==='brickDusk')sunDir.lerp(courtWest,quay*e).normalize()
    westSky.value=skies[plate.x-8]||skies[0]
    blend(ambient.color,sky,lightMix);blend(ambient.groundColor,below,lightMix)
    blend(sun.color,direct,lightMix);blend(scene.fog.color,fogs,lightMix)
    sun.intensity=2.73*d+2.85*e+.29*n+autumn*.71
    ambient.intensity=1.68*d+1.18*e+.42*n-.31*autumn
    sun.intensity+=late*2.03+warm*1.31-overcast*1.94
    courtLight.value=trip==='brickDusk'?quay*(n+e):trip==='brickGallery'?quay*d*.694:0
    camera.userData.terraceExposure=terraceExposure.value=trip==='brickTour'?quay*d:0
    if(trip==='brickTour'){
      sun.intensity+=quay*d*2.316
      ambient.intensity+=quay*d*.555
      ambient.color.lerp(softBlue,quay*d)
    }
    if(bySwan){
      const here=1.-T.MathUtils.smoothstep(Math.hypot(camera.position.x+102,camera.position.z+220),25,56)
      sun.intensity*=1.-.89*here*d
      ambient.intensity+=here*(d*.416+e*.244)
      ambient.color.lerp(softBlue,.49*here)
    }
    ambient.intensity+=overcast*.71-late*.37-warm*.16
    scene.fog.density=.000638*d+.00076*e+.000906*n
    if(camera.position.z>1600)scene.fog.density=.000055
    else if(camera.userData.clearRiver)scene.fog.density=.00028
    scene.fog.density=T.MathUtils.lerp(scene.fog.density,.000103,bank.light.x)
    if(ref)scene.fog.density-=late*.00035+overcast*.00030+warm*.00026
    if(arc){
      sun.color.lerp(white,arc*d*.87)
      ambient.groundColor.lerp(bounce,arc*d*.87)
      sun.intensity+=arc*d*(7.79-2.73)
      ambient.intensity+=arc*d*(.441-1.68)
      ambient.color.lerp(softBlue,arc*d*.84)
    }
    if(cove){
      sun.color.lerp(white,cove*d*.714)
      ambient.groundColor.lerp(bounce,cove*d*.775)
      sun.intensity+=cove*d*(3.23-2.73)
      ambient.intensity+=cove*d*(1.98-1.68)
    }
    const roofPlate=terraceLight(camera,d,northRoof,sunDir,sun,ambient,marbleSky,cove)
    sun.intensity+=plate.z
    ambient.intensity+=plate.w
    if(plate.x===7)scene.fog.density-=.000439*plate.y
    if(plate.x===8)scene.fog.density-=.00047*plate.y
    if(plate.x===9)scene.fog.density-=.000509*plate.y
    if(plate.x===10)scene.fog.density-=.00041*plate.y
    const tower=plate.x>=8&&plate.x<=10&&plate.y>.94
    const close=(plate.x===1||plate.x===2||plate.x===4)&&plate.y>.94
    const high=camera.position.y>144
    const fixed=ref&&influence>.94
    const street=arc>.7||quay>.6||plate.x===2&&close||plate.x>10&&plate.y>.94
    sun.shadow.normalBias=quay>.87?.022:street?.045:.129
    sun.shadow.bias=quay>.87?-.000014:street?-.000021:-.000092
    sun.shadow.radius=street?.912:1.54
    // A grazing view down the lower passage looks through as many
    // as seven portals. The 36 m close-up frustum would leave their
    // distant floor in full sun. Keep both ends under one shadow map.
    camera.getWorldDirection(p)
    const passage=arc>.7&&Math.abs(p.x)>.69&&Math.abs(p.y)<.29&&
      camera.position.z<northRoof.z-2.12&&camera.position.y<northRoof.y-.9
    const size=roofPlate?roofPlate.span:cove>.7?35:passage?44:arc>.7?18:quay>.87?29:tower?135:street?43:close?57:fixed?86:high?356:camera.position.y>51?221:124
    p.multiplyScalar(size*.42).add(camera.position);p.y=T.MathUtils.clamp(p.y*.5,25,82)
    // The square is 200–380 m from the camera and would fall
    // outside the ordinary shadow map centered under the observer.
    if(quay>.87)p.y=9
    if(arc>.7){
      p.copy(northRoof)
      sun.shadow.bias=-.000008
      if(passage)p.x-=24
      sun.shadow.normalBias=passage?.038:.018
      sun.shadow.radius=passage?1.21:low?1.23:2.672
    }
    if(cove>.7){
      p.copy(northRoof)
      p.x-=22;p.y+=2.1;p.z+=3
      sun.shadow.normalBias=.026
      sun.shadow.bias=-.000009
      sun.shadow.radius=low?1.11:2.196
    }
    if(roofPlate){
      const [x,y,z]=roofPlate.anchor
      p.set(x-64,y-31,z+25).add(northRoof)
      sun.shadow.normalBias=.026
      sun.shadow.bias=-.000012
      sun.shadow.radius=low?1.05:1.76
    }
    if(tower)p.set(-417,32,-119)
    else if(close)p.set(-569,45,-151)
    else if(fixed)p.set(-591,45,-185)
    if(zone!==size||p.distanceTo(mark)>size*.39||dirty||sunDir.distanceTo(axis)>.044||cut){
      mark.copy(p);zone=size;axis.copy(sunDir)
      sun.target.position.copy(mark)
      sun.position.copy(mark).addScaledVector(axis,820)
      Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:20,far:1650})
      sun.shadow.camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate=true
      dirty=false
    }
    return n+e*.15
  }
  return {northRoof,terraceExposure,bankLight:bank.light,lightMix,sunDir,update,refresh(){dirty=true}}
}
