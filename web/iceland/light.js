import {distantSky,sideLight} from './headland.js'
import {stratus} from './stratus.js'
import {springAir,springSky} from './spring.js'
import {southResponse} from './bench.js'
import {summerVisibility,summerSurface,summerTurf,summerSky} from './summer.js'
import {gravelSurface} from './foreground.js'
import {bankDatum,inletGrit} from './pool-stage.js'
import {halsabolLight} from './halsabol.js'
import {yardLight} from './yard.js'
import {vergeTurf} from './saebol-turf.js'
import {summitLight,summitSurface} from './crown-grain.js'
import {easternBench} from './eastern-bench.js'
import {footTint,footLight,footDusk,footDrive} from './rill.js'
import {facingRock} from './strata.js'
import {cloudShadow} from './craft-light.js'
import {shadeSource} from './cascade-shadow.js'
import {shoulder} from './terrace-material.js'

// All passes operate in the same north-facing, metre-scale space, including
// the virtual camera reflected below the fjord. Output is scene-linear.
export const shared=`
uniform float seconds;
uniform vec3 lightMix; // daylight, sunset, polar night
uniform float autumn;
uniform float duskEV;
uniform vec3 sunDir;
uniform sampler2D grain;
uniform sampler2D nightSky;
uniform sampler2D daySky;
uniform sampler2D duskSky;
uniform float phase;
#ifdef SOUTH_DUSK
varying vec3 bedSignal;
#endif
varying vec3 p;
varying vec3 N;
const float PI=3.14159265;
float sq(float a){return a*a;}
vec2 bankUV(vec2 en){
  return (en+vec2(112.,144.))/256.;
}
// The two halves of the sediment atlas overlap by four metres. Always
// sample both sides so mip derivatives are continuous across the join.
vec4 sandbar(sampler2D source,vec2 en){
  vec2 uv=clamp(en-vec2(64.,0.),vec2(1.),vec2(255.,63.))/512.;
  vec2 alt=clamp(en-vec2(64.,60.),vec2(1.),vec2(255.,63.))/512.;
  return mix(texture2D(source,uv,-.44),texture2D(source,alt+vec2(.5,0.),-.44),smoothstep(61.,63.,en.y));
}
float intertidal(vec2 en){
  vec2 edge=abs(en-vec2(192.,62.));
  return (1.-smoothstep(102.,124.,edge.x))*(1.-smoothstep(43.,57.,edge.y))*smoothstep(83.,115.,en.x);
}
float noise(vec2 q){return texture2D(grain,q/256.).r;}
float fbm(vec2 q){
  mat2 R=mat2(1.62,1.26,-1.26,1.62);
  return .55*noise(q)+.26*noise(R*q)+.13*noise(R*R*q)+.06*noise(R*R*R*q);
}
float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
${cloudShadow}
${springAir}
vec3 mist(vec3 ray){
  float w=pow(max(0.,dot(sunDir,ray)),5.);
  vec3 haze=lightMix.x*(vec3(.626,.754,.866)+.35*w)
      +lightMix.y*(vec3(.55,.269,.227)+w*vec3(.75,.329,.087))
      +lightMix.z*(vec3(.021,.055,.078)+vec3(.064,.033,.014)*pow(max(0.,-ray.x),8.));
  haze=mix(haze,vec3(.478,.687,.996)+w*vec3(.536,.316,.123),july);
  haze=mix(haze,springHorizon(ray),spring);
  return mix(haze,vec3(.091,.147,.225)+w*vec3(.642,.311,.105),autumn);
}
#ifdef BANK_PIXEL
${shadeSource}
#endif
// A cool bank of low cloud over the open water. Travel through it is
// continuous across the headland. The reflected eye uses the same field.
float offshoreCloud(vec3 eye){
  return lightMix.x*(1.-autumn)*(1.-harvest)*(1.-july)*smoothstep(1090.,3080.,eye.z);
}
// The ocean horizon sinks as the house climbs. Carry the same distant
// swells and cloud base across the edge of the finite reflection plane.
// Two horizontal axes avoid an azimuth seam on a complete turn.
vec3 horizonLight(vec3 ray){
  vec3 veil=mist(ray);
  float height=abs(cameraPosition.y);
  float mixIn=lightMix.x*(1.-autumn)*(1.-harvest*.73)*smoothstep(9.,153.,height);
  if(mixIn<.001||abs(ray.y)>.16)return veil;
  float t=seconds;
  float angle=ray.y+sqrt(height/3185500.);
  vec2 offset=ray.xz+.000043*cameraPosition.xz;
  float x=dot(offset,vec2(.86,.51));
  float z=dot(offset,vec2(-.51,.86));
  vec2 uv=vec2(x*18.4+.0091*t,angle*93.+z*.52);
  float front=fbm(uv*vec2(.76,.817));
  vec2 h=vec2(z*39.+front-.013*t,angle*159.+.55*front+.37*x);
  float wisps=fbm(h);
  float depth=mix(front,wisps,.396);
  float low=smoothstep(.251,.754,depth);
  float silver=exp(-sq((angle-.012+(wisps-.47)*.017)*67.));
  vec3 sky=mix(vec3(.232,.294,.387),vec3(.735,.836,.936),low);
  sky+=vec3(.125,.119,.112)*silver;
  vec3 water=mix(vec3(.106,.218,.324),vec3(.361,.497,.603),low);
  float sea=smoothstep(-.0037,.0043,angle+.0023*(wisps-.43));
  vec3 fringe=mix(water,sky,sea);
  vec3 bright=mix(vec3(.06,.14,.218),vec3(.618,.761,.921),sea);
  if(july>.001){
    float remote=smoothstep(-.124,.009,angle);
    vec3 ocean=mix(vec3(.055,.135,.215),vec3(.283,.439,.617),remote);
    ocean*=.84+.28*depth+.115*(front-.52);
    bright=mix(ocean,vec3(.507,.694,.896),sea);
  }
  fringe=mix(fringe,bright,.932*july);
  float range=abs(ray.y)*(1.-.467*july*step(ray.y,.0));
  return mix(veil,fringe,mixIn*(1.-smoothstep(.086,.158,range)));
}
vec3 mistBank(vec3 inputLight,vec3 ray,float distance,float marine){
  // Integrate through a shallow, torn layer just above the inland ridge.
  // Both sky and solid surfaces cross these same two slabs. Clipping each
  // sample by range prevents fog behind the mountain from washing over it.
  if(marine<.001 || distance<1030.)return inputLight;
  for(int i=1;i>=0;i--){
    float range=3750.+float(i)*2900.;
    vec3 at=cameraPosition+ray*range;
    vec2 uv=vec2(.00223*at.x+.0012*at.z,.0044*at.y+.00063*at.z)+seconds*vec2(.009,-.001);
    float bulk=fbm(uv);
    float veil=fbm(uv*3.4+vec2(.18,.81)*bulk);
    float depth=.66*bulk+.34*veil;
    float h=at.y+249.*(depth-.42);
    float cover=smoothstep(193.,576.,h)*(1.-smoothstep(768.,1427.,h));
    cover*=smoothstep(range-1750.,range+650.,distance)*smoothstep(.32,.729,depth);
    vec3 cloud=mix(vec3(.331,.412,.521),vec3(.744,.823,.954),smoothstep(.33,.86,depth));
    inputLight=mix(inputLight,cloud,marine*cover*(.545+.318*float(i)));
  }
  return inputLight;
}
vec3 duskMeter(vec3 radiance){
  float y=dot(radiance,vec3(.2126,.7152,.0722));
  float response=mix(1.,.237,smoothstep(.057,.465,y));
  return radiance*exp2(autumn*duskEV*response);
}
vec3 air(vec3 col,vec3 ray,float dist){
  float falloff=mix(.000018,.000064,smoothstep(720.,5400.,dist));
  falloff*=1.-lightMix.x*(.53-.39*smoothstep(3700.,7900.,dist));
  float clear=lightMix.x*(1.-smoothstep(3810.,8210.,dist));
  float attenuation=dist*mix(falloff,.000115,lightMix.z)*(1.-.61*autumn)*(1.-.72*clear);
  float veil=1.-exp(-attenuation*(.93+.26*max(0.,ray.y)));
  vec3 fog=dist<5100.?mist(ray):mix(mist(ray),horizonLight(ray),smoothstep(5100.,12700.,dist));
  vec3 haze=fog*mix(vec3(1.),vec3(.34,.51,.89),clear);
  float marine=offshoreCloud(cameraPosition);
  if(marine>.001){
    float remote=smoothstep(3520.,7890.,dist);
    float level=cameraPosition.y+ray.y*dist;
    float shroud=smoothstep(236.,676.,level);
    float layer=noise((cameraPosition.xz+ray.xz*dist)*.0026+seconds*vec2(-.0024,.0007));
    float drift=marine*(.074+.405*remote+.045*shroud)*smoothstep(630.,4470.,dist);
    drift*=.81+.41*layer;
    vec3 over=mix(vec3(.098,.15,.255),vec3(.226,.291,.423),remote*.54+shroud*.46);
    col=mix(col,over,clamp(drift,0.,.91));
    haze=mix(haze,vec3(.192,.266,.381),marine*(1.-smoothstep(6730.,16600.,dist)));
    veil*=1.-.355*marine*(1.-smoothstep(4520.,7380.,dist));
  }
  // The south face receives mostly skylight at the end of the day.
  // Balance the shelf in shade and the upper exposed beds together,
  // including the loose talus and splats that sit above the ground mesh.
  if(autumn>.001){
    vec3 here=cameraPosition+ray*dist;
    float h=here.y;
    float side=smoothstep(-698.,-382.,here.x)*(1.-smoothstep(76.,298.,here.x));
    side*=smoothstep(444.,719.,here.z)*(1.-smoothstep(1524.,2070.,here.z));
    float shelf=smoothstep(104.,198.,h)*(1.-smoothstep(247.,334.,h));
    float high=smoothstep(246.,334.,h);
    // Close enough to see the ledge geometry, favour its own creases
    // and moving shadows over contrast measured across entire terraces.
    float resolved=(1.-smoothstep(104.,712.,dist))*smoothstep(73.,125.,h);
    float soft=.129+.328*shelf+.036*high;
    vec3 extra=mix(vec3(.0113,.0055,.00435),vec3(.0154,.00782,.00635),shelf);
    extra=mix(extra,vec3(.01294,.00437,.0041),high);
    vec3 ambient=col*(1.-soft)+extra;
    vec3 level=mix(vec3(.044,.018,.009),vec3(.029,.013,.007),max(shelf,high));
    ambient+=resolved*soft*.84*(col-level);
    col=mix(col,max(.18*col,ambient),autumn*side*smoothstep(21.,68.,h));
    ${southResponse}
  }
  vec3 airLight=mistBank(mix(col,haze,max(veil,smoothstep(13000.,20800.,dist))),ray,dist,marine);
  return duskMeter(acrossMist(airLight,ray,dist));
}
${summerVisibility}
uniform sampler2D exposure;
// A nearby cliff can block the sun and a fraction of the sky. The large
// terrain atlas supplies visibility outside the detailed survey patch.
vec4 hillCover(vec3 pos,vec2 broad){
  vec2 uv=(vec2(-pos.x,pos.z)-vec2(-320.,480.))/vec2(1152.,1792.);
  vec2 edge=abs(uv-.5);
  float area=1.-smoothstep(.397,.494,max(edge.x,edge.y));
  float influence=smoothstep(50.,98.,pos.y)*area;
  vec4 closeup=texture2D(exposure,uv,-.28);
  vec2 vis=mix(broad,closeup.rb,influence*.91);
  if(july>.001&&area>.001){
    vec2 at=(vec2(-pos.x,pos.z)-vec2(-160.,624.))/vec2(864.,1536.);
    vec2 margin=abs(at-.5);
    float mask=1.-smoothstep(.459,.49,max(margin.x,margin.y));
    if(mask>.001)vis.x=mix(vis.x,julyVisibility(at),july*mask);
  }
  float local=clamp((closeup.g-.573)*1.51,-.57,.48);
  // The cavity channel contains the large-scale shading of the joint
  // faces as well. At the crown retain the smaller occlusion at a crack
  // without darkening a whole bed twice under a low stratus ceiling.
  float ledge=smoothstep(183.,284.,pos.y)*smoothstep(819.,1088.,pos.z)
      *(1.-smoothstep(1679.,1961.,pos.z));
  local*=1.-ledge*lightMix.x*(1.-autumn)*(.25-.13*harvest);
  return vec4(vis,1.+influence*local,area*(closeup.a-.62)*2.766);
}
vec3 hillside(vec3 pos,vec2 broad){
  return hillCover(pos,broad).xyz;
}
vec3 surface(vec3 albedo,vec3 norm,float shadow){
  float L=max(0.,dot(sunDir,norm));
  float sky=sunlight(p);
  #ifdef BANK_PIXEL
  float cut=lightMix.x*(1.-autumn);
  float occlusion=bankOcclusion(p,norm)*cut;
  shadow*=1.-.967*occlusion;
  albedo*=1.-occlusion*(.24+.19*harvest);
  #endif
  // Broken cloud over the western shore. Strong diffuse skylight on the
  // sea-facing side keeps a steep east slope legible in the morning.
  float east=smoothstep(244.,376.,-p.x)*(1.-smoothstep(714.,1040.,-p.x));
  float peninsula=smoothstep(663.,1031.,p.z)*(1.-smoothstep(1913.,2226.,p.z));
  float slope=peninsula*smoothstep(15.,88.,p.y);
  float shade=1.-smoothstep(46.,245.,-p.x);
  float upper=smoothstep(153.,345.,p.y);
  float diffuse=lightMix.x*(1.-july)*slope*(1.-autumn)*(1.-.66*harvest);
  // In the 24 and 58 mm exposures there is a broad sunbreak below the
  // first continuous basalt. Project the opening along the moving light
  // ray. Every illuminated object samples this world-space layer.
  float south=lightMix.x*(1.-july)*(1.-autumn)*(1.-harvest)*smoothstep(203.,575.,p.z)*
      (1.-smoothstep(1150.,1610.,p.z))*(1.-smoothstep(265.,610.,abs(p.x+213.)));
  if(south>.001){
    vec2 travel=vec2(483.*sin(.0052*seconds),97.*sin(.009*seconds));
    vec2 sheet=p.xz-sunDir.xz*p.y/max(.27,sunDir.y)-travel;
    float edge=noise(sheet*.0076)+.42*noise(sheet*.0185)-.71;
    // Broaden the moving gap towards the field and dilute direct sun
    // below the dark cap. Keep the high ridge on its existing exposure.
    float apron=1.-smoothstep(218.,287.,p.y);
    vec2 delta=sheet-mix(vec2(-161.,921.),vec2(-86.,822.),apron);
    delta.y+=.32*delta.x;
    vec2 width=mix(vec2(278.,301.),vec2(349.,358.),apron);
    float beam=1.-smoothstep(.42,1.44,length(delta/width)+.41*edge);
    float bright=.091+.128*edge+.957*beam;
    float thin=.175+.297*edge+.438*beam;
    sky=mix(sky,clamp(mix(bright,thin,apron),.067,1.),south*(.615+.118*apron));
    vec2 gap=sheet-vec2(-8.,504.);
    gap.x+=.438*gap.y;
    float low=1.-smoothstep(.37,1.31,length(gap/vec2(126.,211.))+.37*edge);
    sky=mix(sky,.874+edge*.16,south*low);
  }
  vec3 irradiance=incidentLight(p,sky*(1.-.61*shade*diffuse),L*shadow);
  float fill=.079+.145*east+.085*upper;
  irradiance+=diffuse*vec3(.97,1.,.953)*fill*(1.-.78*L*shadow)*(1.-.83*shade);
  // North-facing walls receive skylight below a drifting stratus deck.
  // The rain-darkened turf and the 3D Gaussians share the same response.
  float seaward=lightMix.x*(1.-july)*(1.-autumn)*(1.-harvest)*smoothstep(1430.,1940.,p.z);
  float wet=smoothstep(.008,.092,albedo.g-albedo.b)*seaward;
  albedo*=mix(vec3(1.),vec3(.737,.992,1.087),wet);
  vec3 light=vec3(.277,.386,.498)+vec3(.267,.252,.214)*sky*L*shadow;
  if(seaward>.001){
    // A gap passes through the low bank of cloud. Project the same
    // moving patch onto the turf, outcrops and splats using the sun ray.
    vec2 sheet=p.xz-sunDir.xz*p.y/max(.21,sunDir.y);
    vec2 wind=vec2(562.*sin(.0075*seconds),201.*sin(.006*seconds));
    vec2 q=sheet-vec2(-420.,2380.)-wind;
    q.y+=.27*q.x;
    float windward=noise(.009*q)+.32*noise(.031*q)-.65;
    float band=length(q/vec2(314.,112.))+.44*windward;
    float beam=1.-smoothstep(.17,1.021,band);
    light+=beam*vec3(1.404,1.148,.66)*(.61+.45*sky)*L*shadow;
    light+=vec3(.106,.079,.025)*max(0.,.74-windward)*beam;
  }
  irradiance=mix(irradiance,light,seaward*.91);
  float straw=lightMix.x*(1.-.73*july)*(1.-harvest)*(1.-autumn)*smoothstep(22.,84.,p.y)*
    smoothstep(374.,716.,p.z)*(1.-smoothstep(1310.,1713.,p.z))*(1.-smoothstep(216.,490.,abs(p.x+225.)));
  float weeds=smoothstep(.01,.092,albedo.g-albedo.b);
  albedo*=mix(vec3(1.),mix(vec3(1.014,.989,.976),vec3(1.113,.977,.878),weeds),straw);
  irradiance*=1.+.114*south*(1.-smoothstep(105.,163.,p.y));
  float dome=diffuse*smoothstep(149.,267.,p.y)*(1.-smoothstep(1445.,1813.,p.z));
  float slopeUp=max(0.,norm.y);
  // The broad cloud deck also lights a face that cannot see the solar
  // disc. A small warm contribution comes back off the meadows below.
  float direct=sky*L*shadow;
  float openSky=1.-.72*direct;
  irradiance+=dome*openSky*(vec3(.297,.344,.318)+vec3(.078,.066,.04)*(1.-slopeUp));
  // Cloud-filtered light reaches the lower grass from the whole sky.
  // Keep the directional response on the exposed rock in the same pass.
  float bankDay=lightMix.x*(1.-july)*(1.-autumn)*(1.-harvest)*
       smoothstep(105.,349.,p.z)*(1.-smoothstep(1083.,1355.,p.z))*
       (1.-smoothstep(248.,379.,abs(p.x+215.)));
  if(bankDay>.001 && p.y>2. && p.y<303.){
    float leaf=smoothstep(.009,.078,min(albedo.g,albedo.r)-albedo.b);
    leaf*=smoothstep(.162,.713,norm.y);
    float apron=1.-smoothstep(42.,113.,p.y);
    float middle=smoothstep(172.,250.,p.y)*(1.-smoothstep(267.,303.,p.y));
    float field=apron*leaf*smoothstep(2.,14.,p.y);
    float moss=(.095+.905*leaf)*middle;
    float nearHay=1.-smoothstep(281.,651.,p.z);
    albedo*=1.+bankDay*((vec3(.091,.041,-.194)+nearHay*vec3(.151,.002,-.383))*field+
              vec3(.076,-.104,.064)*moss);
    float turf=smoothstep(21.,71.,p.y)*(1.-smoothstep(163.,224.,p.y));
    float hem=.036+.197*(1.-smoothstep(.09,.63,direct));
    float fillLow=.582*turf*(.49+.51*leaf)*(1.-smoothstep(.0,.54,direct))+
                  field*hem+.164*field*nearHay*(1.-direct);
    float knoll=(1.-smoothstep(69.,206.,-p.x))*smoothstep(281.,517.,p.z);
    fillLow+=knoll*(.162*field+.174*turf)*(1.-.66*direct);
    // Straw and bare clay are less saturated than living shoots.
    float bleached=knoll*leaf*(1.-smoothstep(35.,96.,p.y));
    float y=dot(albedo,vec3(.271,.584,.145));
    albedo=mix(albedo,y*vec3(1.,.983,.915),.221*bleached*bankDay);
    fillLow+=.137*turf*(1.-leaf);
    float grazing=1.-smoothstep(.126,.721,norm.y);
    fillLow+=.117*middle*grazing*(1.-leaf);
    irradiance+=bankDay*vec3(1.,.948,.794)*fillLow;
    irradiance*=1.-bankDay*(moss*(.288+.093*direct)+.254*turf*leaf*direct);
  }
  ${summitLight}
${summerSurface}
  return albedo*irradiance*(.67+.33*slopeUp+.12*dome*(1.-slopeUp));
}
// Linear albedo of the cured grass. Keep neutral basalt, buildings and
// river spray separate. Apply the same transformation to the splats.
vec3 pastureTint(vec3 color){
  float green=smoothstep(.01,.082,min(color.r,color.g)-color.b);
  float leaf=smoothstep(.27,.65,color.g/max(.004,color.r));
  float wheat=green*leaf;
  float v=dot(color,vec3(.35,.58,.07));
  float strawTone=fbm(p.xz*.0093+vec2(.061,.37))-.5;
  vec3 straw=(vec3(1.113,.655,.297)+vec3(.084,-.31,-.152)*strawTone)*v;
  // Against an overcast sky the vertical shelves receive a broad cold
  // fill. Do not crush the blue basalt or colour every lichen patch red.
  float high=smoothstep(187.,351.,p.y);
  vec3 basalt=mix(color*vec3(1.,.84,.765),color*vec3(1.,.85,.915),high);
  vec3 dry=mix(basalt,straw,wheat*(.946-.073*high));
  dry=mix(dry,vec3(.148,.108,.088),high*(.47-.273*wheat));
  vec3 hay=(vec3(2.04,1.332,.739)+vec3(.23,.09,-.184)*strawTone)*v;
  hay*=1.-.34*smoothstep(41.,219.,p.y);
  vec3 clearDay=mix(color*vec3(1.06,1.,.971),hay,wheat*(1.-.18*high));
  return mix(mix(color,dry,autumn),clearDay,harvest);
}
// Orientation, bottom stair and contact of the parked house. The shadow
// follows the terrain, including the grass and puddles. A round balloon
// shadow alone leaves a visible gap under each of the four foot plates.
uniform vec4 settled;
float houseBox(vec2 p,vec2 halfSize,float feather){
  vec2 edge=abs(p)-halfSize;
  float d=length(max(vec2(0.),edge))+min(0.,max(edge.x,edge.y));
  return 1.-smoothstep(-feather,feather,d);
}
float shipShadow(vec3 pos,vec3 ship,float activeFlight){
  vec2 delta=pos.xz-ship.xz+sunDir.xz*(ship.y-pos.y)/max(.18,sunDir.y);
  float soft=6.+max(0.,ship.y-pos.y)*.043;
  float flyingShade=1.-activeFlight*(1.-lightMix.z)*.56*exp(-dot(delta,delta)/(soft*soft));
  if(settled.w<.001)return flyingShade;
  vec2 offset=pos.xz-ship.xz;
  mat2 local=mat2(settled.x,settled.y,-settled.y,settled.x);
  vec2 q=local*offset;
  float ao=.0;
  if(dot(offset,offset)<225.){
    float cabin=houseBox(q,vec2(3.66,5.81),2.43);
    vec2 shoe=abs(q)-vec2(3.15,5.15);
    float legs=houseBox(shoe,vec2(.556,.61),.399);
    float contact=houseBox(shoe,vec2(.437,.49),.089);
    float stair=houseBox(q+vec2(1.484,.5*(settled.z+6.4)),vec2(.96,.5*(settled.z-6.4)),.48);
    float deck=houseBox(q+vec2(1.71,6.65),vec2(2.18,1.),1.03);
    vec2 toe=abs(q+vec2(1.484,settled.z-.073))-vec2(.868,0.);
    float landing=houseBox(toe,vec2(.15,.16),.144);
    ao=max(.76*legs+.096*contact,max(.563*cabin,max(.405*deck,.49*stair)));
    ao=max(.817*landing,ao)+.066*exp(-.024*dot(q,q));
  }
  float shadow=0.;
  if(lightMix.z<.997){
    vec2 drift=local*sunDir.xz/max(.148,sunDir.y);
    float drop=ship.y-pos.y;
    float blur=.32+.54*(1.-july);
    float base=houseBox(q+drift*(drop-.61),vec2(3.53,5.81),.31);
    float eaves=houseBox(q+drift*(drop+3.83),vec2(3.91,6.08),blur);
    float mid=houseBox(q+drift*(drop+1.61),vec2(3.63,5.81),blur);
    float roof=houseBox(q+drift*(drop+5.58),vec2(2.15,6.06),blur);
    float ridge=houseBox(q+drift*(drop+7.1),vec2(.34,6.),blur);
    shadow=max(max(max(base,eaves),mid),max(roof,ridge))*smoothstep(-6.,.06,drop);
    vec2 balloon=offset+sunDir.xz*(drop+20.)/max(.148,sunDir.y);
    shadow=max(shadow,.64*(1.-smoothstep(4.,11.1,length(balloon))));
  }
  float castLight=1.-(.404+.19*july)*(1.-lightMix.z)*shadow;
  return mix(flyingShade,(1.-ao)*castLight,settled.w);
}
// The river and the fjord must agree at the last metre of the sloping
// bed. The channel flares at the two gravel returns and crosses the bar.
vec3 estuary(vec3 pos,vec3 ray){
  vec2 en=vec2(-pos.x,pos.z);
  float dist=length(pos-cameraPosition);
  float pixel=max(.002,length(dFdx(ray))*dist);
  float footprint=pixel/sqrt(max(.029,-ray.y));
  float t=seconds;
  float pulse=noise(.58*en-vec2(.29,.18)*t)-.5;
  float band=noise(vec2(.364*en.x,1.226*en.y-.57*en.x)-vec2(.23,.051)*t)-.5;
  float longWave=noise(vec2(en.x+.336*en.y,en.y-.42*en.x)*vec2(2.3,4.42)-t*vec2(1.76,.09))-.5;
  float crossWave=noise(vec2(en.x-.564*en.y,en.y+.65*en.x)*vec2(5.1,2.17)-t*vec2(2.02,1.14))-.5;
  vec2 p0=en-.044*vec2(longWave,pulse);
  // The current quickens over the bar below the pool. Its short
  // transverse waves stretch across the river, with dark troughs in lee.
  vec2 along=vec2(.942,.336);
  float head=1.-smoothstep(82.9,89.3,en.x+.63*band);
  float train=noise(vec2(10.16*dot(p0,along),2.36*dot(p0,vec2(-along.y,along.x)))
    -vec2(5.26,.32)*t)-.5;
  float small=noise(p0*vec2(13.54,6.22)-vec2(3.67,2.16)*t)-.5;
  float caps=noise(p0*vec2(22.,16.)-vec2(4.31,3.43)*t)-.5;
  float filterA=1.-smoothstep(.048,.152,footprint);
  float filterB=1.-smoothstep(.026,.116,footprint);
  // Along the shallow sightline from the upper deck a pixel can span
  // several 20 cm ripples. Filter the normal AND the horizon test, or
  // the unresolved ripples still flash between full sky and dark bank.
  float filterC=1.-smoothstep(.075,.251,footprint);
  float chop=1.-smoothstep(.129,.438,footprint);
  float ripple=1.-smoothstep(.168,.651,footprint);
  // Longer bands of crestlets follow each bend. Surface wind moves
  // across them, so the narrow ripples do not harden into stripes.
  float shear=noise(vec2(en.x-.32*en.y,en.y+.47*en.x)*vec2(.38,1.97)-t*vec2(.12,.67))-.5;
  shear*=chop;
  band*=ripple;
  pulse*=1.-smoothstep(.276,.964,footprint);
  float streak=noise((en+vec2(.14*shear,.06*longWave))*vec2(13.32,5.17)-t*vec2(2.01,2.13))-.5;
  vec2 slope=.118*vec2(.61*crossWave+longWave,longWave-.64*crossWave)*filterC;
  slope+=.128*filterA*vec2(.51*small,small)+.169*filterB*vec2(caps,-.68*caps);
  slope+=vec2(.064,.032)*shear+.093*vec2(streak,small)*filterA;
  slope+=vec2(.167,-.059)*train*filterA;
  slope*=.927+.49*pulse+.247*shear+.151*head;
  vec3 normal=normalize(vec3(slope.x,1.,slope.y));
  vec3 ref=reflect(ray,normal);
  // The low, dark wall across the channel comes between the ripples
  // and the sky. The two exposed crowns cast short broken reflections.
  float south=18.86+.491*(en.x-84.)+.43*sin(.319*en.x);
  float side=1.-smoothstep(.43,6.6,en.y-south);
  float bank=side*(1.-smoothstep(101.,122.,en.x));
  vec2 toward=normalize(vec2(-ref.x,ref.z)+vec2(.0001));
  vec2 u=vec2(84.15,18.82)-en,v=vec2(103.64,29.45)-en;
  vec2 crossline=vec2(-toward.y,toward.x);
  float x=dot(u,toward),y=dot(v,toward);
  float hit=smoothstep(-.27,.26,x)*(1.-smoothstep(.47,.92,abs(dot(u,crossline))))
    *(1.-smoothstep(.36,.97,x*max(.093,ref.y)));
  hit+=smoothstep(-.17,.23,y)*(1.-smoothstep(.29,.61,abs(dot(v,crossline))))
    *(1.-smoothstep(.21,.57,y*max(.117,ref.y)));
  float shade=1.-smoothstep(.32,1.29,min(length(u*vec2(1.2,.91)),length(v)*1.29));
  float nearBank=max(bank,1.-smoothstep(1.,8.7,en.y-21.74-.43*(en.x-92.)));
  float lee=(1.-head)*(1.-smoothstep(96.,114.,en.x));
  float retreat=head*smoothstep(.23,.92,ref.x);
  float wall=.062-.003*nearBank+.144*shear+.132*pulse+.205*band-.105*retreat+.111*lee;
  float roughSky=.165*(1.-filterC)+.083*(1.-chop);
  float horizon=smoothstep(-.039-roughSky,.243+roughSky,ref.y-wall+.159*longWave*filterC+.118*train*filterA);
  float grazing=pow(max(0.,1.+min(0.,dot(ray,normal))),3.2);
  float fresnel=.039+.831*grazing;
  vec3 lit=surface(vec3(.046,.057,.046),normal,.65);
  vec3 mistLight=mist(ref);
  // Integrate broken sky over the dark troughs at subpixel scale.
  float reflected=mix(.113+.73*horizon,.044+(2.08+.696*head)*horizon,.66*filterC+.34*chop);
  vec3 sky=mistLight*vec3(.797,.842,.984)*reflected;
  float glitter=.214*filterB*smoothstep(.137,.43,.82*streak-.47*caps)*horizon;
  vec3 water=mix(lit,sky,fresnel)*(.903+.64*pulse+.36*shear+.177*longWave*filterC-.392*band)+glitter*mistLight;
  float rim=min(length(u*vec2(1.22,.92))-.652,length(v*vec2(.99,1.14))-.551);
  float fringe=1.-smoothstep(.01,.104,abs(rim+.024*streak+.08*small));
  float glint=filterA*fringe*smoothstep(.11,.52,.7*small+.49*crossWave);
  return water*(1.-.68*shade)*(1.-.72*min(1.,hit))+.131*glint*mistLight;
}
vec3 inletLight(sampler2D src,vec2 en,vec3 color,vec3 sky,vec3 norm,float fresnel,float ripple){
  vec4 shore=sandbar(src,en);
  float edge=smoothstep(.366,.632,shore.a+.051*ripple);
  float fan=smoothstep(152.,245.,en.x);
  float low=1.-smoothstep(.18,.78,normalize(cameraPosition-p).y);
  float water=fresnel*(.67+.23*edge+.21*low);
  float pulse=noise(en*vec2(.65,1.61)+vec2(-.32,-.14)*seconds)-.5;
  float braid=noise(en*vec2(.225,.95)+vec2(-.11,-.04)*seconds)-.5;
  float throat=47.+.222*(en.x-204.)+.187*max(en.x-217.,0.)
    +.446*max(en.x-229.,0.)-.793*max(en.x-246.,0.);
  float stream=(1.-smoothstep(1.2,7.1,abs(en.y-throat+braid)))*smoothstep(204.,224.,en.x);
  float shoal=fan*smoothstep(206.,247.,en.x);
  float shallows=.39+.32*edge+.354*fan+.134*braid-.213*stream;
  vec3 mud=pow(shore.rgb,vec3(2.17))*vec3(.996,.454,.234);
  mud=mix(mud,vec3(.346,.181,.089)*(.456+.947*shore.g),fan*.776);
  mud*=1.+.109*pulse+.147*braid-.145*edge;
  mud=mix(mud,mud*vec3(1.07,.94,.81),shoal);
  vec3 floorColor=surface(mud,norm,.89);
  float delta=intertidal(en)*smoothstep(98.,121.,en.x);
  float sediment=delta*shallows*(1.-.58*low);
  vec3 result=mix(color,mix(floorColor,sky,water),min(.96,sediment));
  // A small standing ripple crosses the channel above the pale gravel.
  vec2 riff=en-vec2(146.86,35.43);
  riff.x+=.377*riff.y+.203*cos(3.33*riff.y)+.113*pulse;
  float fold=1.-smoothstep(.14,1.,dot(riff*riff,vec2(4.67,.6)));
  fold*=1.-smoothstep(49.,99.,length(p-cameraPosition));
  float bubbles=noise(en*10.7-seconds*vec2(5.44,1.56));
  float lace=smoothstep(.294,.84,bubbles+.36*pulse+.27*ripple);
  return mix(result,sky+.3*mist(vec3(.2,.94,.1)),fold*lace*.561);
}

`

export const surfaceVertex=`
attribute vec3 bedTint;
varying vec3 bedSignal;
#ifdef KIRKJUFELL_FOOT
attribute vec4 rills;
attribute vec3 drive;
varying vec4 rillBand;
varying vec3 rillLane;
#endif
#ifndef USE_UV1
attribute vec4 uv1;
#endif
#ifdef HAYFIELD
attribute vec4 contact;
varying vec4 hayfield;
varying vec4 stoneContact;
#endif
varying vec3 p;
varying vec3 N;
varying vec2 scarp;
varying vec2 eastRock;
varying vec4 lowerFilm;
varying vec2 snowTrace;
#ifdef MYRARHYRNA
varying vec2 westField;
#endif
void main(){
 p=position;N=normal;
 bedSignal=bedTint;
 #ifdef KIRKJUFELL_FOOT
 rillBand=(rills-vec4(128.,0.,0.,128.))/vec4(15.,31.,127.,16.);
 rillLane=.01*drive;
 #endif
 // uv1 defaults to zero off the measured footprint. The hayfield already
 // owns it, so it explicitly opts out of the eastern ground observations.
 bool southwest=position.z<235.&&position.x>118.&&position.y>102.;
 snowTrace=southwest?uv1.xy:vec2(0.);
 lowerFilm=vec4(0.);
 lowerFilm.xy=southwest?vec2(0.):uv1.xy*vec2(127./179.,127./284.);
 #ifndef USE_UV1
 // WebGL fills a missing fourth component with 1. No valid sample
 // reaches that value. Two-channel attributes are otherwise unchanged.
 if(uv1.w<.99)lowerFilm.zw=uv1.zw*vec2(127./312.,127./92.);
 #endif
 #ifdef MYRARHYRNA
 westField=uv;
 #endif
 // The south toe mesh uses both UV components as measured coverage.
 // Other terrain has no UVs, and water and yard meshes lie outside.
 scarp=position.z>408.&&position.z<1040.?uv:vec2(0.);
 eastRock=position.z>1112.&&position.z<1960.?uv:vec2(0.);
 #ifdef HAYFIELD
 lowerFilm=vec4(0.);
 hayfield=vec4(uv1.xy,uv);
 stoneContact=contact*vec4(6.,6.,1.,3.)-vec4(3.,3.,0.,0.);
 scarp=vec2(0.);
 eastRock=vec2(0.);
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export const skyVertex=`
varying vec3 p;
varying vec3 N;
void main(){
  p=position;
  N=normal;
  gl_Position=(projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.)).xyww;
}
`

export const skyFragment=shared+distantSky+`
float stars(vec2 q,float id){
  vec2 a=floor(q);
  float bright=hash(a+id);
  vec2 c=vec2(hash(a+17.5),hash(a-13.1))*.74+.13;
  float d=length(fract(q)-c);
  return smoothstep(.975,1.,bright)*exp(-d*d*164.)*(.27+1.5*pow(bright,115.));
}
// Curtains are parameterised by azimuth and elevation. Circular coordinates
// keep the folds continuous at south and prevent stripes bending sideways
// when the observer turns toward the sea or looks out of another window.
vec3 curtain(vec3 ray,float t,float shift){
  float az=atan(ray.x,ray.z)+shift*1.39;
  float lift=ray.y;
  // North-facing oblique arc with a drifting fold. Rays fan out toward
  // the magnetic zenith. The diffuse afterglow extends past the bright edge.
  float f=az+lift*(.052+.17*sin(az*2.-t*.27))-.13*lift*lift;
  vec2 along=vec2(sin(f),cos(f));
  float mass=fbm(2.76*along+vec2(t*.11,.41+shift));
  float sweep=sin(f*2.+.51*sin(f*3.+.218*t)-t*.235+.84);
  float curl=sin(f*4.+t*.297+1.74*mass+.82*sin(f*2.+.21*t));
  float wave=fbm(4.11*along+vec2(t*.13,9.3-shift));
  float ripple=sin(f*9.-.48*t+3.3*wave);
  float knot=smoothstep(.41,1.,.52+.48*cos(f*3.+.14*t-1.36));
  float base=.213+.109*sweep+.046*curl+.271*(mass-.38)
          +(.018+.025*knot)*ripple+shift*.155;
  float h=lift-base;
  float edge=.018+.016*mass+.018*wave;
  float sheet=exp(-sq(min(0.,h)/edge)-max(h,0.)*(9.55-3.7*knot));
  float haze=exp(-sq(min(0.,h)/(.076+edge))-max(h,0.)*4.75);
  float strand=f+.066*mass+.028*curl+.054*h*sin(3.*f+t*.24);
  vec2 rays=vec2(sin(strand),cos(strand));
  float silk=noise(rays*128.+t*.58);
  float thread=noise(rays*491.+t*.42);
  float textureAlong=noise(rays*22.+t*.21);
  float pulse=.045+1.22*smoothstep(.327,.696,wave+.15*(knot-.37)+.074*curl);
  float opacity=(.38+.78*textureAlong+.27*silk+.12*thread)*pulse;
  float tint=smoothstep(-.6,1.,curl-.65*mass+.08*sweep);
  vec3 green=mix(vec3(.102,.776,.233),vec3(.025,.564,.324),tint);
  vec3 tip=mix(green,vec3(.316,.11,.336),smoothstep(.146,.422,h))*.89;
  vec3 aura=green*vec3(.42,.32,.72)*haze*(.26+.59*pulse);
  float prominence=exp(-sq(h/(.016+.009*mass)))*(.25+.23*knot);
  float taper=smoothstep(.027,.161,lift)*(1.-smoothstep(.73,.96,lift));
  return taper*(tip*(.78*sheet+.199*haze)*opacity+
    aura+mix(green,vec3(.25,.89,.322),.39)*prominence*pulse);
}
vec3 skymap(sampler2D tex,vec3 ray,float shift){
  vec2 uv=vec2(atan(ray.x,ray.z)*(.5/PI)+shift,asin(clamp(ray.y,0.,1.))*(2./PI));
  // atan wraps at due south. REPEAT fixes lookup coordinates but the
  // implicit LOD still sees a jump of one panorama across a fragment quad.
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);
  dy.x-=floor(dy.x+.5);
  vec3 hdr=exp2(textureGrad(tex,uv,dx,dy).rgb*(255./68.))-1.;
  return hdr;
}
vec3 aurora(vec3 dir){
  float t=seconds*.205+phase;
  vec3 glow=curtain(dir,t,0.)+curtain(dir,t*.78,1.)*.391;
  float h=max(.0,dir.y);
  float band=exp(-sq(dot(dir,normalize(vec3(.53,.41,-.7)))*5.));
  vec2 uv=dir.xz/(.75+h);
  float dust=fbm(uv*18.);
  float star=1.81*stars(uv*141.,8.)+.64*stars(uv*287.,-11.);
  vec3 sky=mix(mist(dir),vec3(.0022,.0054,.016),1.-exp(-7.*h));
  sky+=vec3(.019,.023,.036)*band*dust*dust+vec3(.77,.84,1.)*star*smoothstep(.04,.27,h);
  sky+=glow*(.26+.67*max(0.,dir.z))*(.71+.41*dust);
  sky+=vec3(.011,.068,.052)*smoothstep(-.4,.87,dir.z)*exp(-sq((h-.34)/.33))*(.23+.71*dust);
  // Low, westerly stratus partly obscures both stars and green emissions.
  vec2 c=dir.xz/(h+.11)*vec2(.94,2.11)+vec2(seconds*.012,.63);
  float layer=skymap(nightSky,dir,.76+seconds*.00041).g;
  float clouds=fbm(c)+.23*fbm(c*4.8)+.115*clamp(layer-.88,0.,1.);
  clouds+=.078*noise(c*8.7);
  float over=smoothstep(.549,.814,clouds)*(1.-smoothstep(.16,.61,h))*.943;
  vec3 low=mix(vec3(.006,.018,.036),vec3(.023,.056,.087),clouds)+glow*.073;
  low+=vec3(.038,.016,.009)*max(0.,-dir.x)*(1.-smoothstep(.025,.35,h));
  sky=mix(sky,low,over);
  return sky;
}
vec3 autumnSky(vec3 ray){
  float h=max(ray.y,0.);
  vec2 wind=seconds*vec2(.0047,-.00146);
  // A low cloud deck seen from the drone. Track it in world space so
  // flying hundreds of metres changes the opening above the crest.
  vec3 eye=vec3(cameraPosition.x,abs(cameraPosition.y),cameraPosition.z);
  vec2 q=ray.xz/(h+.128)*(1.-eye.y*.00036)+eye.xz*.00029+wind;
  float swells=fbm(q*vec2(1.36,1.91));
  float details=fbm(5.4*q+vec2(.012*seconds,.0));
  float torn=fbm(q*14.3+.53*vec2(swells,details));
  vec3 ray1=normalize(vec3(ray.x,1.87*h+.081*(swells-.5),ray.z));
  vec3 clouds=skymap(nightSky,ray1,.946+seconds*.000069);
  float cloud=smoothstep(.719,1.416,clouds.g);
  float fringe=clamp((clouds.r-.67*clouds.b)*3.84,.0,1.);
  float density=.57*swells+.26*details+.17*cloud;
  float edge=h+.000051*(eye.y-90.)-.204*(density-.5)-.048*(details-.5)-.032*(torn-.5);
  edge-=.014*smoothstep(.082,.187,h);
  vec3 clear=mix(vec3(.429,.663,.779),vec3(.066,.281,.393),smoothstep(.236,.77,h));
  vec3 stratus=mix(vec3(.058,.077,.125),vec3(.185,.272,.406),
                   smoothstep(.069,.277,edge)*(.46+density));
  stratus+=vec3(.071,.109,.131)*(details-.515)+vec3(.031,.053,.065)*(torn-.5);
  float rim=smoothstep(.02,.117,edge)*(1.-smoothstep(.168,.266,edge));
  float base=smoothstep(.021,.075,edge)*(1.-smoothstep(.16,.26,edge+.051*(swells-.5)));
  float wisps=smoothstep(.47,.75,density+.26*(torn-.5))*(1.-smoothstep(.248,.52,h));
  vec3 sky=mix(clear,stratus,max(base,wisps)*(.941+.092*(density-.5)));
  float bottom=1.-smoothstep(.045,.101,edge);
  sky=mix(sky,vec3(.082,.139,.213)*(.49+.89*details),bottom);
  float west=pow(max(.0,dot(ray,sunDir)),12.);
  float gap=smoothstep(.001,.68,-ray.x)*(1.-smoothstep(.211,.403,h));
  sky+=vec3(.154,.16,.149)*gap*(.26+.91*swells+.24*torn);
  float scorch=smoothstep(.455,.91,.34*swells+.46*cloud+.21*fringe+.29*details);
  float glow=exp(-sq((edge-.199)*28.))*(.104+.61*west+.68*scorch);
  sky+=vec3(.272,.113,.027)*glow+vec3(.88,.412,.137)*west*(.58-.31*base);
  sky+=vec3(.074,.008,.0)*rim*(.38+scorch);
  sky+=vec3(.478,.293,.063)*exp(-sq((h-.018)*98.))*(.25+swells);
  return sky*(.841+.329*density+.12*(torn-.5));
}
uniform sampler2D harvestSky;
uniform sampler2D marineSky;
${springSky}
vec3 stratusSky(vec3 ray,vec3 clearSky){
  float north=offshoreCloud(cameraPosition);
  vec3 eye=cameraPosition-vec3(-160.,0.,1630.);
  float lift=max(.0,ray.y);
  vec2 shift=vec2(-715.*sin(seconds*.004),460.*sin(seconds*.0037));
  vec2 hit=ray.xz*(1650.-eye.y)+(eye.xz+shift)*lift;
  vec3 dir=normalize(vec3(hit.x,1650.*lift,hit.y));
  vec3 over=skymap(marineSky,dir,.371)/7.;
  float luma=dot(over,vec3(.31,.56,.13));
  vec3 storm=over*mix(vec3(.551,.686,.857),vec3(1.23,1.15,1.05),smoothstep(.338,.73,luma));
  // Keep a few openings in the cloud. The lower deck moves past the
  // bright upper sky without a camera-facing image plane.
  float amount=mix(.29+.34*smoothstep(.02,.83,ray.z),.76,north);
  float blend=clamp(amount+.18*(.48-luma),.0,.94);
  vec3 background=clearSky*mix(vec3(1.),vec3(.628,.712,.876),north);
  vec3 bank=mix(background,storm,blend);
  float cover=(1.-north)*smoothstep(-.35,.8,ray.z);
  float height=smoothstep(.032,.17,lift)*(1.-smoothstep(.44,.78,lift));
  float edge=fbm(3.2*dir.xz/(.086+lift)+seconds*vec2(.016,-.003));
  bank*=1.+cover*height*clamp(1.25*(luma-.46)+.61*(edge-.57),-.49,.53);
  bank*=1.+.19*north*(1.-smoothstep(.048,.45,lift));
  // Low cumulus seen through a thinner part of the overcast. Reproject
  // each ray into the drifting layer, including the reflected camera.
  float nearDeck=(1.-north)*(.10+.90*smoothstep(-.47,.792,ray.z));
  nearDeck*=1.-smoothstep(104.,397.,abs(cameraPosition.y));
  float below=smoothstep(.014,.047,lift)*(1.-smoothstep(.19,.365,lift));
  if(nearDeck*below>.001){
    vec2 fetch=ray.xz*(1880.-cameraPosition.y)+(cameraPosition.xz*.91+shift)*lift;
    vec3 scudRay=normalize(vec3(fetch.x,2613.*lift+.035*length(fetch),fetch.y));
    vec2 st=vec2(atan(scudRay.x,scudRay.z)*(.5/PI)+.168,asin(min(1.,scudRay.y))*(2./PI));
    // The low deck magnifies a short rectangular stitch in the source
    // panorama. Broaden that sample in panorama space and vary the
    // boundary with the adjacent cloud, so reflections follow the sky.
    vec2 texel=vec2(fract(st.x),1.-st.y)*vec2(4096.,1024.);
    vec2 offset=(texel-vec2(1037.,923.))/vec2(92.,46.);
    float stitch=1.-smoothstep(.095,1.,dot(offset,offset));
    st+=stitch*vec2(.0033*sin(texel.y*.105+texel.x*.024),
                    .0062*sin(texel.x*.079+texel.y*.04));
    vec3 vapour=exp2(textureLod(harvestSky,st,1.89+2.24*stitch).rgb*(255./68.))-1.;
    vec3 nearby=exp2(textureLod(harvestSky,st,6.).rgb*(255./68.))-1.;
    float wc=clamp(vapour.r-.5*vapour.b,-.08,.38);
    float flank=wc-clamp(nearby.r-.5*nearby.b,-.08,.38);
    float body=smoothstep(-.115,.28,wc)-.57+.34*smoothstep(.108,.287,scudRay.y);
    float thin=log((.33+clamp(vapour.g,.04,1.))/(.33+clamp(nearby.g,.04,1.)));
    float density=clamp(.954+.792*body+1.226*flank+.786*thin+2.19*(luma-.393)+.13*(edge-.51),.316,1.811);
    vec3 lining=bank*density+vec3(.014,.015,.044)+vec3(.013,.013,.046)*(1.-min(1.,density));
    bank=mix(bank,lining,nearDeck*below);
  }
  bank=mix(bank,vec3(.431,.515,.642),nearDeck*.478*smoothstep(.228,.478,lift));
  return mistBank(bank,ray,15200.,north);
}
${summerSky}
${stratus}
vec3 autumnDay(vec3 ray){
  float h=max(.0,ray.y);
  float facing=max(.0,dot(ray,sunDir));
  vec3 direction=cloudRay(cameraPosition,ray);
  vec3 flux=skymap(harvestSky,direction,clearAzimuth);
  // Tone map the cloud radiance. Keep the solar disc fixed in the world
  // while the foreground clouds move across it.
  float g=flux.g;
  vec3 sky=flux*vec3(1.386,1.547,1.374)/(1.+.842*g);
  sky+=vec3(.086,.161,.218)*(.48+.52*(1.-smoothstep(.06,.6,h)));
  float visible=1.-.79*smoothstep(.32,1.1,g);
  sky+=visible*vec3(1.27,1.094,.869)*(pow(facing,33.)+.62*pow(facing,280.));
  sky+=visible*vec3(6.5,5.7,3.82)*smoothstep(.999928,.999991,facing);
  return mix(vec3(.648,.764,.864),sky,smoothstep(.003,.112,h));
}
void main(){
 vec3 ray=normalize(p);
 vec3 col=vec3(0.);
 if(lightMix.z>.001) col+=pow(lightMix.z,1.87)*aurora(ray);
 if(lightMix.x>.001&&july<1.){
   vec3 sky=skymap(daySky,ray,.263+seconds*.000028)*vec3(.452,.504,.527);
   // Cloud undersides retain blue skylight. A wash of light over the
   // horizon merges distant water and sky as the eye descends to sea level.
   vec2 stratus=ray.xz/(.111+max(.0,ray.y))+seconds*vec2(.0027,-.0015);
   float lobe=fbm(stratus*vec2(1.46,2.7));
   float base=smoothstep(.47,.79,lobe)*(1.-smoothstep(.18,.65,sky.g));
   sky*=.99+(.16-.44*base)+.31*(lobe-.54);
   float strip=smoothstep(-.01,.031,ray.y)*(1.-smoothstep(.047,.26,ray.y));
   float flecks=fbm(stratus*vec2(2.94,2.87)+lobe*.72);
   float scatter=smoothstep(.28,.71,.64*lobe+.56*flecks);
   sky=mix(sky,mix(vec3(.928,.97,1.019),vec3(.403,.56,.718),scatter),strip*.42);
   float glow=exp(-sq((ray.y-.043-.048*(flecks-.5))*24.));
   sky+=vec3(.316,.355,.33)*glow*(.46+.52*flecks+.38*lobe);
   vec3 front=pow(max(.001*vec3(1.),sky),vec3(1.24,1.21,1.17));
   col+=lightMix.x*stratusSky(ray,front);
 }
 if(lightMix.y>.001) col+=lightMix.y*(1.-.58*smoothstep(.12,.75,lightMix.z))*skymap(duskSky,ray,.46)*vec3(.62,.422,.412);
 if(autumn>.001) col=mix(col,autumnColumn(autumnSky(ray),ray),autumn);
 if(harvest>.001) col=mix(col,autumnDay(ray),harvest);
 if(july>.001) col=mix(col,julySky(ray),july);
 float high=lightMix.x*(1.-autumn)*(1.-harvest)*smoothstep(8.,193.,abs(cameraPosition.y));
 float rise=.089-.078*autumn-.064*lightMix.x*(1.-autumn)+.042*high;
 col=mix(horizonLight(ray),col,smoothstep(-.008,rise,ray.y));
 col=lightBreak(col,ray);
 if(spring>.001) col=mix(col,overcast(ray),spring);
 gl_FragColor=vec4(duskMeter(col),1.);
 #include <colorspace_fragment>
}`

export const rock=shared+`
#ifdef BANK_GRID
uniform float riverStage;
uniform sampler2D riverStones;
${bankDatum}
${inletGrit}
#endif
${facingRock}
#ifdef HAYFIELD
varying vec4 hayfield;
varying vec4 stoneContact;
#endif
varying vec2 scarp;
varying vec2 eastRock;
varying vec4 lowerFilm;
varying vec2 snowTrace;
#ifdef KIRKJUFELL_FOOT
varying vec4 rillBand;
varying vec3 rillLane;
#endif
#ifdef MYRARHYRNA
varying vec2 westField;
#endif
uniform sampler2D cover;
uniform sampler2D crags;
uniform sampler2D grass;
uniform sampler2D basalt;
uniform sampler2D lichen;
uniform sampler2D reliefShade;
uniform sampler2D slopePhoto;
uniform sampler2D bankPhoto;
#if defined(KIRKJUFELL_WEST) || defined(KIRKJUFELL_EAST) || defined(KIRKJUFELL_PEAK)
#define SUMMIT_DETAIL
uniform sampler2D crownPhoto;
#endif
#ifdef KIRKJUFELL_NORTH
uniform sampler2D northPhoto;
#endif
uniform sampler2D turf;
uniform sampler2D joints;
${shoulder(false)}
uniform vec3 craft;
uniform float flying;
// Blend planar, longitudinal and transverse detail. The broad bands in the
// survey are kept at their actual coordinates. The small detail uses physical
// scale on *vertical* faces too, so it will not stretch down the cliffs.
vec3 strata(sampler2D detail,vec3 pos,vec3 weight){
  vec3 x=texture2D(detail,pos.zy,-.5).rgb;
  vec3 y=texture2D(detail,pos.xz,-.5).rgb;
  vec3 z=texture2D(detail,pos.xy,-.5).rgb;
  return x*weight.x+y*weight.y+z*weight.z;
}
// Randomly translate the scanned grass in three overlapping cells. Explicit
// gradients keep the sampling footprint continuous across every triangle.
vec2 grassSample(vec2 uv){
  vec2 coord=uv*.82;
  vec2 cell=floor(coord),f=fract(coord);
  vec2 stepDir=f.x+f.y<1.?vec2(1.):vec2(-1.);
  if(stepDir.x<0.){cell+=1.;f=1.-f;}
  vec2 a=cell+vec2(stepDir.x,0.),b=cell+vec2(0.,stepDir.y);
  vec3 w=vec3(1.-f.x-f.y,f);
  w=w*w*(3.-2.*w);w/=w.x+w.y+w.z;
  vec2 dx=dFdx(uv)*.78,dy=dFdy(uv)*.78;
  vec2 x=textureGrad(turf,uv+vec2(hash(cell),hash(cell+5.)),dx,dy).rg;
  vec2 y=textureGrad(turf,uv+vec2(hash(a),hash(a+5.)),dx,dy).rg;
  vec2 z=textureGrad(turf,uv+vec2(hash(b),hash(b+5.)),dx,dy).rg;
  return (x*w.x+y*w.y+z*w.z-.5)*inversesqrt(dot(w,w));
}
vec3 brokenNormal(vec3 normal,vec3 pos,float h){
  vec3 dx=dFdx(pos),dy=dFdy(pos);
  vec3 a=cross(dy,normal),b=cross(normal,dx);
  float det=dot(dx,a);
  vec3 slope=(dFdx(h)*a+dFdy(h)*b)*sign(det);
  return normalize(normal-slope/max(.00001,abs(det)+length(slope)*.93));
}
// Grids use pixel centres in projected metres. Fading before the outer
// border prevents the last row from being stretched onto the opposite bay.
float filmWeight(vec2 uv){
  vec2 u=abs(uv-.5);
  return 1.-smoothstep(.415,.495,max(u.x,u.y));
}
// Herbaceous cover above the wet line. Two continuous scales keep the
// fine texture from vanishing into the long axis of a grazing footprint.
// The plant centres and small hollows stay in metre coordinates on turns.
vec3 lowPasture(vec3 pos,vec3 base,vec2 grassData,float weight,float dist){
  vec2 warp=pos.xz+vec2(.54,.61)*pos.y;
  vec2 knit=mat2(.93,.35,-.35,.93)*warp;
  vec2 a=dFdx(knit),b=dFdy(knit);
  float narrow=max(.00022,min(length(a),length(b)));
  a*=min(1.,3.7*narrow/max(.0001,length(a)));
  b*=min(1.,3.7*narrow/max(.0001,length(b)));
  if(weight<.003)return base;
  float small=1.-smoothstep(18.,62.,dist);
  float far=1.-smoothstep(186.,608.,dist);
  vec2 spike=textureGrad(turf,knit*.387,a*.311,b*.311).gr-.5;
  vec2 stem=textureGrad(turf,knit*.0781,a*.045,b*.045).gr-.5;
  vec2 thatch=textureGrad(turf,knit*.0179,a*.011,b*.011).gr-.5;
  vec2 seed=mix(mix(thatch,stem,far),spike,small);
  float relief=dot(seed,vec2(.66,.52))+.38*dot(thatch,vec2(.51,.37));
  float shade=noise(knit*.62)*.408+noise(knit*2.85)*.33+noise(knit*.171)*.262-.5;
  float depth=noise(knit*1.07+.51*shade)-.5;
  float clump=.35*shade+.25*depth+.17*thatch.x+.14*(grassData.y-.51)+.15*seed.y;
  float windrow=smoothstep(.026,.23,clump);
  float straw=smoothstep(-.03,.28,seed.y+.52*seed.x+.12*shade);
  vec3 tussock=base*vec3(1.001,.946,.968)*(.99+.59*shade+.126*depth);
  tussock+=vec3(.382,.413,.254)*relief;
  tussock+=windrow*(.43+.71*straw)*vec3(.251,.194,.114);
  return mix(base,tussock,weight);
}
float fellLane(vec2 p,vec2 a,vec2 b){
  vec2 q=p-a,d=b-a;
  return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));
}
vec3 atmoRock(vec3 pos,vec3 norm,float dist){
  vec2 ground=pos.xz;
  vec2 tc=vec2(.5-ground.x*.0001,(ground.y+3000.)/9000.);
  float inside=1.-smoothstep(.43,.50,max(abs(tc.x-.5),abs(tc.y-.5)));
  vec3 sat=mix(vec3(.263,.275,.201),texture2D(cover,tc,-.64).rgb,inside);
  float oldField=dot(sat-textureLod(cover,tc,3.39).rgb,vec3(.31,.55,.14))*inside;
  #if defined(SOUTH_VALLEY) || defined(MYRARHYRNA)
  // The 10 m satellite field streaks across the steep southwest wall.
  // Replace its high frequencies only where finer observations exist.
  vec2 basinUV=vec2((2000.-pos.x)/3600.,(600.-pos.z)/3600.);
  float valleyArea=1.-smoothstep(.453,.5,max(abs(basinUV.x-.5),abs(basinUV.y-.5)));
  valleyArea*=smoothstep(156.,326.,-pos.z)*smoothstep(198.,386.,length(pos.xz));
  valleyArea*=1.-smoothstep(1120.,1200.,abs(pos.x))*(1.-smoothstep(330.,487.,-pos.z));
  #ifdef MYRARHYRNA
  float bedObs=texture2D(crags,basinUV,-.43).r-128./255.;
  #else
  float bedObs=texture2D(slopePhoto,basinUV,-.43).r-128./255.;
  #endif
  oldField*=1.-.88*valleyArea;
  #endif
  vec2 uv=vec2((700.-ground.x)/1800.,(ground.y+200.)/2600.);
  float detail=1.-smoothstep(.443,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
  float survey=(texture2D(crags,uv,-.58).r-.50)*detail*smoothstep(2.,14.,pos.y);
  survey*=.16+.84*smoothstep(.44,.88,norm.y);
  vec3 w=pow(abs(norm),vec3(3.));
  w/=max(.001,w.x+w.y+w.z);
  float slope=1.-max(0.,norm.y);
  float fieldScale=fbm(ground*.012);
  // Flow banding follows the exposed shelves; vertical fissures divide
  // those bands into blocks. Project jointing according to cliff aspect.
  float joint=noise(ground*.18+noise(ground*.046)*.51);
  vec2 slopeDir=normalize(norm.xz+vec2(.0001));
  float steps=noise(vec2(ground.x*.122+ground.y*.097,pos.y*.47+.37*joint));
  float jointsNear=noise((ground+.11*pos.y*slopeDir)*.68);
  float distanceMask=1.-smoothstep(315.,763.,dist);
  float bedding=pos.y-.047*pos.x-.018*pos.z+.8*cos(-pos.x*.066+pos.z*.025);
  float bed=noise(vec2(.67*bedding+joint*.46,ground.y*.029+ground.x*.055));
  float strataMask=smoothstep(.072,.28,slope)*smoothstep(28.,110.,pos.y);
  float jointEdge=1.-smoothstep(.0,.091+clamp(fwidth(joint),0.,.14),abs(joint-.46));
  float flow=fbm(vec2(pos.x+.69*pos.z,pos.y)*vec2(.058,.08));
  vec3 st=pos+vec3(flow*4.1,fieldScale*4.9,flow*3.2);
  st.y+=.055*st.x+.018*st.z;
  vec3 outcrop=strata(lichen,st*.0127,w);
  vec3 rock=strata(basalt,(pos+vec3(.12,.37,.19)*flow)*.087,w);
  vec3 gravel=strata(grass,vec3(.808*pos.x-.59*pos.z,pos.y,.59*pos.x+.808*pos.z)*.031,w);
  vec3 pebbles=texture2D(lichen,(pos.xz+vec2(.39,.21)*pos.y)*.19,-.5).rgb;
  float grain=outcrop.g*.94+outcrop.r*.43+gravel.r*.92-.90;
  float fracture=(rock.r+rock.g+rock.b)*.55-.39;
  float up=clamp(norm.y,0.,1.);
  float beddingFault=(bed-.5)*.137+.044*jointEdge+.14*(steps-.53);
  float oxide=smoothstep(.28,.75,fbm((ground+vec2(.21,.38)*pos.y)*.033));
  float crag=smoothstep(.14,.331,slope+grain*.26+.157*(flow-.5)-.146*survey+strataMask*beddingFault);
  float coarse=1.-smoothstep(95.,296.,dist);
  float grit=(pebbles.g-.303)*coarse;
  float proximity=1.-smoothstep(95.,195.,length(pos.xz));
  float stream=proximity*(1.-smoothstep(22.,32.,pos.y));
  // A smaller detail scale around the waterfall. Spray favours patches
  // of moss in shaded basalt joints, with dark wet rock just above the pool.
  vec2 closeUV=vec2(pos.x-.62*pos.z,pos.y+.26*pos.x+.53*pos.z);
  float wetLayer=stream*coarse;
  vec3 chips=texture2D(basalt,closeUV*.76+vec2(.18,.063)*flow,-.32).rgb;
  float mineral=(chips.g-.31)*wetLayer;
  vec2 chute=vec2(-pos.x-5.7-.42*pos.z,-pos.x-59.5+.43*(pos.z-6.));
  float seep=exp(-sq(chute.x/4.65)-sq(pos.z/14.))+exp(-sq(chute.y/5.19)-sq((pos.z-6.)/17.));
  float runnel=noise(vec2(2.66*(pos.z+.54*pos.x),.28*pos.y)+vec2(.26*joint,.87*flow));
  float splash=clamp(seep*wetLayer,0.,1.);
  // Skylight is occluded on the small ledges between the jets. The upper
  // faces here are damp rock too, not the sunlit turf above the lip.
  float bank=smoothstep(.014,.36,max(
    exp(-sq(chute.x/5.6)-sq(pos.z/12.))*(1.-smoothstep(18.4,19.83,pos.y)),
    exp(-sq(chute.y/5.9)-sq((pos.z-6.)/11.))*(1.-smoothstep(7.68,9.24,pos.y))))*stream;
  float damp=1.-smoothstep(.52,3.4,pos.y+.85*grain);
  float stone=clamp(.295+.29*fracture+.37*grain+.13*grit,.106,.61);
  stone*=1.+strataMask*(.286*(bed-.5)-.22*jointEdge+.19*(joint-.44));
  vec3 weathered=mix(vec3(.94,.961,.989),vec3(1.092,.982,.832),oxide)*stone;
  weathered*=1.+strataMask*(.318*(steps-.54)+distanceMask*.264*(jointsNear-.48));
  weathered=mix(weathered,rock*.97,.33*coarse);
  weathered*=.89+.15*fieldScale+.13*(flow-.44);
  // Clumps of moss survive on wet ledges, particularly alongside the falls.
  float lip=smoothstep(.31,.93,abs(norm.y))*.55+.44*grain+.34*joint;
  float lichenMask=smoothstep(.52,.83,lip)*stream*(1.-damp);
  float tendril=smoothstep(.39,.84,runnel*.69+joint*.73+.77*mineral+.17*norm.y);
  lichenMask=max(lichenMask,splash*tendril*.72);
  lichenMask*=1.-.46*bank;
  weathered=mix(weathered,vec3(.309,.351,.151)+.23*grain+.253*mineral,lichenMask);
  weathered*=1.+.85*mineral-.15*splash*(1.-tendril);
  float golden=smoothstep(.21,.78,fieldScale+.063*grain);
  vec3 grassBase=mix(vec3(.298,.34,.186),vec3(.462,.425,.244),golden);
  vec3 satColor=clamp(sat*1.54,vec3(.228,.23,.115),vec3(.545,.519,.39));
  float hasBlue=smoothstep(.0,.114,sat.b-sat.r);
  float brightness=dot(satColor,vec3(.34,.52,.14));
  vec3 coverHue=mix(satColor,vec3(.94,1.,.693)*brightness,hasBlue);
  vec3 moss=mix(grassBase,coverHue,.52);
  moss+=vec3(.78,.86,.36)*(.092*grain+.13*grit+.042*(flow-.54));
  moss=mix(moss,vec3(.30,.369,.162)+outcrop*.24+.18*grain,stream*.66);
  moss+=wetLayer*(.39*mineral+vec3(.36,.24,.17)*(flow-.47)*.42);
  crag=max(crag,wetLayer*(1.-smoothstep(10.5,13.,pos.y))*(.61-.28*tendril));
  crag=max(crag,bank*(.96-.12*tendril));
  // Turf survives even on top of the last lava bed.
  crag=max(crag,smoothstep(402.,489.,pos.y+grain*42.)*.41*smoothstep(.09,.39,slope));
  crag=max(crag,damp*.96);
  vec3 albedo=mix(moss,weathered,crag);
  float wild=smoothstep(5.,51.,pos.y)*(1.-smoothstep(.29,.72,slope));
  float weathering=mix(.11,.156,crag)*(.56+.57*fieldScale);
  albedo+=wild*clamp(1.43*oldField+weathering*(flow-.47)+.143*(grain-.012),-.151,.149);
  float seam=clamp(1.+survey*.78,.73,1.27);
  albedo*=seam*(1.-.29*damp);
  // Metric lithology and cover detail from measured film. Fall back to
  // triplanar rock at grazing incidence and on the cliff overhang meshes.
  vec2 en=vec2(-ground.x,ground.y);
  vec2 mountain=(en-vec2(-480.,320.))/vec2(1536.,2048.);
  vec2 waterfall=(en-vec2(-112.,-112.))/vec2(256.,224.);
  float a=filmWeight(mountain),b=filmWeight(waterfall);
  float amount=max(a,b)*smoothstep(.66,4.9,pos.y);
  float coverage=amount*(.33+.67*smoothstep(.09,.52,norm.y))*(1.-bank*.89);
  #if defined(KIRKJUFELL_WEST) || defined(KIRKJUFELL_EAST)
  vec4 bankMap=vec4(0.);
  #else
  vec4 bankMap=texture2D(bankPhoto,bankUV(en),-.35);
  // The 2021 mosaic has two dark discs on the strip now occupied by
  // stair rubble. Use the .45–.70 m annulus just on the dark samples.
  // Keep the original coverage, height, light and present-day shadows.
  if(abs(en.x-20.4)<.92&&abs(en.y+34.52)<1.04){
    vec2 a0=en-vec2(20.056,-35.026),a1=en-vec2(20.753,-34.017);
    float d0=dot(a0,a0),d1=dot(a1,a1);
    float fill=1.-smoothstep(.15,.46,sqrt(min(d0,d1)));
    fill*=1.-smoothstep(.25,.40,dot(bankMap.rgb,vec3(.26,.55,.19)));
    vec3 turfColor=mix(vec3(125.,107.,61.),vec3(131.,119.,72.),step(d1,d0))/255.;
    bankMap.rgb=mix(bankMap.rgb,turfColor,fill);
  }
  #endif
  float mapped=b*clamp((bankMap.a-.247)*1.328,0.,1.)*smoothstep(.23,.71,norm.y);
  float flown=mapped*smoothstep(.18,.84,pos.y);
  coverage=max(coverage,flown*(1.-bank*.62));
  #ifdef MYRARHYRNA
  // Same saturated turf mask as the clamped corner of the peninsula map.
  vec3 surveyColor=vec3(.51,.494,.247);
  vec3 face=vec3(0.);
  #elif defined(BANK_GRID)
  // These six tiles have full weight in the river flight. Reclaim
  // the mountain photo sampler for the daylight depth texture.
  vec3 surveyColor=bankMap.rgb;
  vec3 face=vec3(0.);
  #else
  vec3 surveyColor=mix(texture2D(slopePhoto,mountain,-.44).rgb,bankMap.rgb,b);
  vec3 face=beddingPhoto(pos,norm,dist);
  #endif
  // A low camera can see the vertical face of a bed and miss its flat
  // shelf. Recede to the overhead map when it is seen at a grazing angle.
  float shelf=smoothstep(174.,251.,pos.y)*smoothstep(.56,.92,up);
  face.z*=1.-shelf*.81;
  vec3 faceColor=mix(vec3(.284,.268,.26),vec3(.44,.44,.231),face.x);
  faceColor=mix(faceColor,surveyColor,.32)*(1.+face.y*1.15);
  float cliff=face.z*a;
  surveyColor=mix(surveyColor,faceColor,cliff*.86);
  // Near the crest a vertical survey does not see the sides of the
  // steps. Keep its overall colour there, but reserve some contrast
  // for the local bedding and the weathering of the joints.
  float rockZone=smoothstep(67.,159.,pos.y)*(1.-smoothstep(850.,1600.,dist));
  float openRock=rockZone*(1.-.88*cliff)*smoothstep(.095,.44,slope+.068*crag);
  coverage=max(coverage*(1.-openRock*.52),.95*cliff);
  float mineralMask=smoothstep(.046,.17,surveyColor.g-surveyColor.b);
  float turfMask=mineralMask*smoothstep(.54,.94,up);
  // Two spatial scales prevent repeating photographic clumps in a low pass.
  vec2 grassUV=mat2(.084,.051,-.051,.084)*ground;
  vec2 closeGrass=grassSample(ground*.0193+.009*fieldScale);
  vec2 stalk=texture2D(turf,grassUV+.018*joint,-.55).rg-.5;
  vec2 closeField=texture2D(turf,ground*.48,-.4).gb-.5;
  float hair=closeField.x;
  float meadow=dot(closeGrass,vec2(.38,.68))+dot(stalk,vec2(.51,.55))+.62*hair;
  float relief=dot(surveyColor,vec3(.26,.55,.19))-.363;
  float clumps=fbm(ground*.42+vec2(.8*fieldScale,.29*joint));
  float shingle=texture2D(grass,ground*.067+vec2(.014,.025)*fieldScale,-.63).r-.501;
  float grassShade=.82*meadow+.27*(clumps-.47)+.51*shingle+.064*(noise(ground*2.85)-.5);
  float mid=1.-smoothstep(265.,1150.,dist);
  vec3 observed=surveyColor*(1.+.083*(fieldScale-.5)+.09*grain);
  observed*=1.+(1.06*fracture+.37*grit+.17*(joint-.47))*(1.-turfMask)*(.33+.67*mid);
  observed+=turfMask*(vec3(.43,.4,.224)*grassShade*mid+.113*grit+.041*(jointsNear-.51)*mid);
  observed+=vec3(.29,.262,.181)*turfMask*(flow-.485)*.21;
  observed=mix(observed,weathered,wetLayer*crag*.55);
  // The drone survey already resolves gravel and eroded turf at this
  // range. Only add frequencies above its footprint, weighted by cover.
  vec3 turfDetail=bankMap.rgb*(1.+.42*grit+.61*mineral+.54*shingle*coarse);
  turfDetail+=vec3(.32,.33,.157)*grassShade*coarse*turfMask;
  turfDetail+=vec3(.09,.068,.041)*(tendril-.5)*splash;
  // Bare trail margins in the survey contain both dark humus and paler,
  // wind-scoured chips. Keep the fine grains in metres on the ground.
  float turn=1.-smoothstep(8.,16.,length((en-vec2(84.,3.1))*vec2(.78,1.33)));
  float clay=1.-smoothstep(-.043,.023,bankMap.g-bankMap.r+.036*hair+.047*shingle);
  float soil=turn*flown*(1.-smoothstep(26.,72.,dist))*(.37+.63*clay);
  float fleck=closeField.y+.35*(chips.r-.32)+.18*(jointsNear-.52);
  turfDetail=mix(turfDetail,vec3(.364,.274,.202)+.55*(bankMap.r-.409),soil*clay*.71);
  turfDetail+=soil*vec3(.61,.576,.53)*fleck;
  turfDetail*=1.-.13*turn;
  observed=mix(observed,turfDetail,.91*flown);
  albedo+=vec3(.375,.337,.191)*grassShade*(1.-crag)*mid;
  albedo=mix(albedo,observed,coverage);
  // Beyond the fine orthomosaic carry the same grassy patches out to
  // the edge of the 2021 valley flight. The sparse geometry grows from
  // the same metre-scale field, and tapers off into this understorey.
  vec2 fenUV=(en+vec2(112.,208.))/512.;
  vec3 fen=texture2D(grass,fenUV,-.34).gba;
  float ley=fen.r*filmWeight(fenUV)*smoothstep(.59,.88,up)*smoothstep(.62,1.28,pos.y);
  float bedGreen=smoothstep(.061,.155,albedo.g-albedo.b);
  vec3 layer=mix(vec3(.296,.398,.135),vec3(.472,.413,.194),fen.g);
  layer+=vec3(.371,.36,.269)*(fen.b-.46)+vec3(.373,.351,.186)*grassShade*mid;
  albedo=mix(albedo,layer,ley*(1.-.76*flown)*(.53+.251*bedGreen));
  albedo*=1.-ley*(.073+.121*(1.-smoothstep(21.,73.,dist)));
  #if defined(KIRKJUFELL_WEST) || defined(KIRKJUFELL_EAST)
  vec4 sand=vec4(0.);
  #else
  vec4 sand=sandbar(bankPhoto,en);
  #endif
  float inlet=intertidal(en)*smoothstep(.04,.54,up);
  float mud=1.-smoothstep(.24,1.33,pos.y);
  vec3 fan=sand.rgb*(1.+.42*grit+.46*shingle*coarse);
  fan+=mix(vec3(.21,.22,.11)*grassShade,vec3(.081)*jointsNear-vec3(.037),mud)*mid;
  // A damp narrow margin at the base of the grass on the south shore.
  // Suppress the stretched overhead colour on the steepest triangles.
  float tidalSide=inlet*smoothstep(98.,112.,en.x)*(1.-smoothstep(186.,209.,en.x));
  tidalSide*=1.-smoothstep(34.,44.,en.y-.144*(en.x-135.));
  float scarpEdge=tidalSide*smoothstep(.21,.71,norm.z);
  float wrack=pos.y+.24*grit+.069*grain+.067*shingle;
  float sheenBand=1.-smoothstep(.014,.221,wrack);
  vec3 till=mix(vec3(.317,.251,.186),weathered,.52)+.221*(chips-.34)+.24*grain+.18*grit;
  float bareCut=1.-smoothstep(.136,.631,wrack);
  fan=mix(fan,till,(.38+.36*bareCut)*scarpEdge);
  fan=mix(fan,mix(till,fan,.18),tidalSide*bareCut*.34);
  fan*=1.-tidalSide*.241*sheenBand;

  albedo=mix(albedo,fan*(1.-.237*mud*(1.-smoothstep(-.04,.25,pos.y))),inlet);
  float herb=smoothstep(.051,.157,min(albedo.g,albedo.r)-albedo.b);
  float rooted=max(herb*.79,ley)*smoothstep(.316,2.74,pos.y)*smoothstep(.5,.872,up);
  float plain=(1.-smoothstep(71.,156.,pos.y))*(1.-smoothstep(790.,1480.,dist));
  albedo=lowPasture(pos,albedo,vec2(ley,mix(.5,fen.g,ley)),rooted*plain*(1.-inlet*mud),dist);
  float crossing=0.;
  if(en.y>372.&&en.y<691.&&en.x> -94.&&en.x<218.){
    vec2 lane=mat2(.868,.497,-.497,.868)*(en-vec2(8.,455.))*.999423;
    float limit=(1.-smoothstep(36.,71.,abs(lane.x)))*smoothstep(381.,425.,en.y)*
                (1.-smoothstep(119.,210.,lane.y))*smoothstep(-29.,-15.,en.x);
    float trace=approachTrace(lane,min(length(dFdx(pos)),length(dFdy(pos))));
    float tuft=clamp(.53+.37*(flow-.44)+.67*(fieldScale-.44)+.47*grassShade,.0,1.);
    vec3 head=mix(vec3(.292,.367,.145),vec3(.506,.472,.228),tuft);
    head*=1.+.86*grassShade+.25*shingle+.42*grit+.41*survey+.21*grain;
    head+=vec3(.095,.069,.039)*smoothstep(.42,.69,clumps);
    albedo=mix(albedo,head,limit*(.37+.52*mid));
    vec3 trail=mix(vec3(.227,.181,.094),vec3(.589,.507,.364),clumps);
    trail*=1.+.74*grain+.92*shingle+.68*grit+.26*hair;
    float hollow=noise(lane*vec2(2.3,.94))-.5;
    float hoof=fbm(lane*vec2(2.64,4.27))-.5;
    crossing=smoothstep(.555,1.028,trace+.37*grassShade+.19*shingle+.42*hollow+.52*hoof);
    float moss=1.-smoothstep(.04,.39,abs(trace-.74+.39*hoof+.07*grassShade));
    albedo*=1.-moss*(.247+.169*hoof);
    albedo=mix(albedo,trail,crossing*(.93+.14*hollow));
    // Paolova97's July ground view shows two narrow worn patches in
    // the foreground. Backproject only their visible lengths. They
    // do not redefine the gate path, the vegetation or collision.
    float season=lightMix.x*(1.-autumn)*(1.-harvest);
    float fore=season*(1.-smoothstep(118.,254.,dist));
    if(fore>.002&&en.y>489.&&en.y<604.){
      float scatter=noise(lane*.92+.186*hoof)-.5;
      float loose=.93*hoof+.49*hollow+.28*scatter;
      float tufted=smoothstep(-.31,.32,loose+.72*grassShade);
      float knoll=smoothstep(489.,508.,en.y)*(1.-smoothstep(548.,604.,en.y));
      knoll*=1.-smoothstep(18.,53.,abs(lane.x+11.));
      float lift=knoll*fore*(1.-crossing);
      albedo*=1.+lift*clamp(.331*(tufted-.458)+.344*grassShade+.187*scatter,-.38,.46);
      float t=clamp((en.y-515.)*.05,-.21,1.19);
      float arc=en.x-(26.37+t*(8.39+5.74*t));
      float line=en.y-512.34-.7095*(en.x-26.5);
      float first=smoothstep(514.2,516.7,en.y)*(1.-smoothstep(527.,538.,en.y));
      float second=smoothstep(26.2,28.1,en.x)*(1.-smoothstep(40.,46.,en.x));
      float broken=noise(2.74*lane+vec2(.51*hoof))-.5;
      first*=1.-smoothstep(.073,.362,abs(arc+.349*hoof+.257*scatter)+.28*loose+.152*broken);
      second*=1.-smoothstep(.128,.586,abs(line+.47*hoof+.213*scatter)+.357*loose+.15*broken);
      float worn=max(first,.81*second)*fore*(1.-smoothstep(.02,.397,loose+.312*scatter));
      vec3 soil=vec3(.203,.152,.096)*clamp(1.+1.07*loose+.67*grain+.33*scatter,.52,1.33);
      albedo=mix(albedo,soil*(1.-.671*july),(.81+.19*july)*worn);
${summerTurf}
      crossing=max(crossing,.59*worn);
    }
  }
  // Stagger the roughness at two physical scales. Use all three local
  // planes; never unfold a vertical facet along the overhead photo map.
  vec3 fractureCoord=pos+vec3(.62*flow,-.047*pos.x-.018*pos.z+.35*flow,.84*fieldScale);
  vec3 bedFace=strata(joints,fractureCoord*vec3(.0193,.034,.0164),w)-.5;
  vec3 chipFace=strata(joints,(fractureCoord+vec3(.72,-.48,.29))*vec3(.104,.129,.091),w)-.5;
  float splits=bedFace.g+.43*chipFace.g;
  float jointDetail=.93*bedFace.r+.76*min(0.,splits)+.39*bedFace.b+
        (.61*chipFace.r+.61*chipFace.b+.64*chipFace.g)*mid+.047;
  float uncovered=rockZone*(1.-.73*cliff);
  float stoneDetail=uncovered*smoothstep(.076,.335,slope+.18*(1.-turfMask));
  float lichens=bedFace.b+.34*chipFace.b;
  float jointShade=clamp(1.+jointDetail*.93,.45,1.64);
  albedo*=mix(1.,jointShade,stoneDetail);
  albedo+=stoneDetail*(vec3(.052,.054,.013)*lichens+vec3(.03,.012,-.024)*bedFace.r);
  // Grass is continuous in a shallow hollow. A steep drop exposes the
  // column joints all the way to the toe of the next bench. Keep the
  // original camera signal where the rock faces a registered photograph.
  vec4 vis=hillCover(pos,mix(vec2(1.),texture2D(reliefShade,tc).rg,inside));
  float peninsula=a*smoothstep(616.,930.,pos.z)*(1.-smoothstep(1921.,2215.,pos.z));
  float ridge=peninsula*smoothstep(160.,276.,pos.y);
  float closeBed=ridge*(1.-smoothstep(615.,1390.,dist));
  float footprint=min(length(dFdx(pos)),length(dFdy(pos)));
  float rockHeight=.0;
  // Routing over the measured terrain gives a continuous runout from
  // small gullies to wide fans. Reintroduce the broad field variations
  // near the toe where the telephoto observations resolve little texture.
  float steppe=a*smoothstep(395.,624.,pos.z)*(1.-smoothstep(936.,1174.,pos.z))*
      smoothstep(51.,141.,en.x)*(1.-smoothstep(480.,570.,en.x));
  float foot=max(steppe,peninsula)*smoothstep(3.,31.,pos.y)*(1.-smoothstep(139.,239.,pos.y));
  float focus=smoothstep(192.,451.,en.x)*(1.-smoothstep(693.,872.,en.x));

  // The drainage and relief channels were both estimated from curvature.
  // On the eastern grassy cone they duplicated the same dark stripes.
  // Preserve cast shadows, the bare ribs and recesses between the ledges.
  float coneCover=smoothstep(265.,337.,en.x)*(1.-smoothstep(559.,649.,en.x))*
            smoothstep(696.,872.,en.y)*(1.-smoothstep(1430.,1865.,en.y));
  coneCover*=smoothstep(23.,71.,pos.y)*(1.-smoothstep(189.,226.,pos.y));
  coneCover*=smoothstep(.521,.723,up)*(1.-.87*max(scarp.x,eastRock.x));
  vis.z=mix(vis.z,1.,.965*coneCover);
  vis.w*=1.-.984*coneCover;
  // Short incisions on the east-facing apron are independently
  // constrained by airborne stereo. Avoid duplicating their relief.
  float apronEast=0.,rills=0.;
  if(en.x>282.&&en.x<751.&&en.y>816.&&en.y<1913.&&pos.y>29.&&pos.y<268.){
    apronEast=smoothstep(282.,374.,en.x)*(1.-smoothstep(618.,751.,en.x))*
      smoothstep(816.,1032.,en.y)*(1.-smoothstep(1690.,1913.,en.y));
    apronEast*=smoothstep(29.,82.,pos.y)*(1.-smoothstep(216.,268.,pos.y));
    apronEast*=.727+.273*smoothstep(.019,.448,-norm.x);
    rills=apronEast*smoothstep(.123,.523,up)*smoothstep(53.,93.,pos.y);
    float taper=rills*(1.-.66*eastRock.r);
    vis.z=mix(vis.z,1.,.669*taper);
    vis.w*=1.-.849*taper;
  }
  float runoff=clamp(-vis.w,-.68,1.);
  float scree=smoothstep(.013,.74,runoff+.15*grain+.13*(fieldScale-.5));
  float fallLine=foot*(.18+.42*focus)*(.32+.54*fieldScale+.16*flow);
  float lowGully=fallLine*scree*(.37+.37*flow);
  float grassDepth=focus*foot*(.81-.45*crag)*(1.-.73*cliff);
  vec3 silt=mix(vec3(.284,.31,.142),vec3(.479,.448,.219),golden);
  silt*=.969+.38*grain+.31*jointDetail+.16*shingle+.26*grassShade+.47*survey;
  albedo=mix(albedo,silt,grassDepth*(1.-scree*.29));
  albedo=mix(albedo,weathered*.94,lowGully*.276);
  albedo*=1.-fallLine*runoff*.246;
  albedo+=foot*clamp(.35*oldField+.083*grain+.065*survey+.051*jointDetail,-.052,.057);
  albedo+=focus*foot*vec3(.017,.034,.011)*(1.-.61*scree);
  // The sunlit lower bench is a much lighter mixture of dead grass and
  // weathered basalt than the shaded face immediately above it.
  float southern=steppe*smoothstep(16.,56.,pos.y)*(1.-smoothstep(120.,217.,pos.y));
  float sparse=smoothstep(.53,.86,up+.2*grassShade-.17*scarp.x);
  albedo+=southern*(vec3(.046,.048,.021)*sparse+
      vec3(.29,.283,.17)*(.56*grassShade+.14*shingle+.085*survey)*(.3+.7*mid));
  // Broken faces and loose fans seen both from the oblique aerial and
  // the long lens. Shade them from their local normals on the new mesh.
  float contact=clamp(scarp.x*(1.24-.58*up+.55*grain)+scarp.y*(.18+.57*jointDetail),.0,1.);
  float broken=smoothstep(.14,.89,contact+.12*scarp.y);
  float pile=clastShade(en)*steppe;
  vec3 blocks=mix(vec3(.239,.241,.206),vec3(.491,.474,.413),.22+.45*joint+.25*oxide);
  blocks*=clamp(1.24+1.08*jointDetail+.76*fracture+.63*grit+.72*cliff*face.y,.46,2.03);
  float growth=smoothstep(.37,.81,up*.46+.32*joint+.47*grain+.25*(lichens+.28));
  blocks=mix(blocks,vec3(.44,.47,.214)+.42*grain+.16*grit,growth*.77);
  albedo=mix(albedo,blocks,broken*(.92-.43*cliff*(1.-mid)));
  albedo+=vec3(.223,.205,.163)*scarp.y*max(0.,.73*shingle+.64*jointDetail);
  float higher=smoothstep(96.,218.,pos.y);
  // Retain the high-frequency contrast of the registered meadow. At
  // close grazing angles the triplanar chips resolve better than the
  // source, so limit the extra detail to the measured footprint.
  float farGrass=cliff*smoothstep(210.,814.,dist)*smoothstep(410.,642.,pos.z)*
     (1.-smoothstep(935.,1180.,pos.z))*(1.-higher);
  albedo*=1.+farGrass*clamp(1.07*face.y,-.24,.34);
  if(ridge>.001){
    vec2 breaks=crestSurvey(en,footprint);
    float undercut=clamp(breaks.x+.57*grain+.44*jointDetail+.34*(flow-.5),-1.,1.);
    float ledgeMask=max(.0,undercut);
    float bench=max(.0,-undercut);
    float reliable=abs(breaks.x);
    float fault=.54*sin(.0521*en.x+.034*en.y+.063*pos.y)+1.02*(flow-.51)+.42*grain;
    vec2 stratum=jointedBed(pos,norm,fault,.41*joint+.33*flow+.14*grain,footprint);
    // Vertical joint patterns describe the scarp, not its turf cap. A
    // gently descending ridge can stay inside one elevation band for 80 m.
    float cap=smoothstep(.48,.808,up+.18*(flow-.5)+.115*grain+.14*jointDetail);
    float hide=cap*(.91+.09*smoothstep(372.,435.,pos.y));
    float line=stratum.x*(1.-hide);
    float cracks=stratum.y*(1.-hide);
    // Transfer the measured widths to the actual surfaces, including
    // places where a thin ledge divides or disappears into pasture.
    float faceStart=mix(.5,.19,smoothstep(.18,.62,up));
    float contactGain=smoothstep(faceStart,.95,ledgeMask);
    line=mix(line,contactGain,reliable*.89);
    cracks*=1.-.81*bench;
    if(ledgeMask>.07){
      float offset=.46+.43*sin(.223*pos.y+.71*fieldScale+.28*flow);
      float detail=jointColumns(pos,norm,1.,offset,.21*joint+.37*flow,footprint);
      cracks=mix(cracks,detail,ledgeMask*.42);
    }
    float tilth=up+.28*grain+.17*lichens+.131*(joint-.5)+.116*grassShade+.23*jointDetail;
    float exposed=smoothstep(.19,.688,line+.89*(.431-tilth));
    float plant=smoothstep(.32,.679,tilth+.21*(face.x-.52)*cliff-.138*line);
    float amount=clamp(1.29*min(1.-.81*exposed,plant)-.081,.0,1.);
    float rimLichen=smoothstep(.39,.95,.45*up+1.18*lichens+.57*joint+.44*grit);
    float basaltStrip=1.-(.968-.41*rimLichen)*smoothstep(.23,.825,ledgeMask);
    amount=mix(amount,basaltStrip,
               reliable*(.87+.105*smoothstep(.19,.81,up)));
    float east=smoothstep(242.,357.,-pos.x);
    vec3 turfColor=mix(vec3(.327,.325,.161),vec3(.546,.549,.209),
                      clamp(.24+.63*fieldScale+1.53*grain+.67*lichens,.0,1.));
    turfColor*=mix(vec3(.964,1.006,1.03),vec3(.944,1.18,.827),east);
    turfColor*=1.+.64*grassShade*mid+.231*(flow-.45)+.31*jointDetail+.19*survey+.26*grit;
    turfColor*=mix(vec3(1.),vec3(1.078,1.038,1.18),bench);
    turfColor+=bench*(.19*jointDetail+.23*grit+.131*shingle+.20*grain);
    float fractureTone=clamp(.994+1.32*cracks+.28*grain+.48*jointDetail,.36,1.84);
    vec3 column=mix(vec3(.474,.478,.474),vec3(.428,.427,.389),oxide)*fractureTone;
    column*=1.+.49*cliff*face.y+.51*fracture+.16*grit+
               ledgeMask*(.83*cracks+.78*jointDetail-.234);
    float summit=smoothstep(424.,453.,pos.y)*(1.-smoothstep(1470.,1735.,en.y));
    column*=1.-summit*(.201+.072*joint);
    column+=ledgeMask*vec3(.046,.048,.023)*(lichens+.53*rimLichen);
    vec3 dark=mix(albedo,column,(.39+.54*line)*(.75+.25*mid));
    float keep=clamp(.45+.69*mid-.36*cliff,.25,1.);
    keep=mix(keep,.977,reliable*mid);
    vec3 rocks=mix(dark,turfColor,amount);
    albedo=mix(albedo,rocks,ridge*keep);
    float trail=smoothstep(.17,.92,vis.w+.128*grain)*smoothstep(186.,236.,pos.y);
    trail=mix(trail,.0,mid*min(1.,1.28*reliable));
    trail=max(trail,smoothstep(.046,.583,breaks.y+.095*grain)*mid);
    // The short turn on the lower shelf is pale, even on its steeper
    // section. Keep this colour change inside the measured footpath.
    float landing=smoothstep(.14,.58,breaks.y)*mid*smoothstep(305.,312.,pos.y)*(1.-smoothstep(327.,339.,pos.y));
    float worn=trail*smoothstep(.43-.12*landing,.78-.04*landing,up)*(.57+.38*joint+.18*grain);
    albedo=mix(albedo,vec3(.657,.598,.421)+.33*grain+.26*jointDetail+.067*landing,worn);
    // A small patch of loose basalt interrupts the grass at each
    // surveyed block. Preserve the occlusion under its footprint.
    float gravel=smoothstep(.067,.574,-breaks.y);
    albedo=mix(albedo,vec3(.463,.462,.404)+.195*jointDetail+.26*grain+.18*grit,.51*gravel);
    albedo*=1.+.19*min(.0,breaks.y);
    rockHeight=closeBed*(.26*cracks*line+.091*jointDetail+.038*grassShade-.076*worn);
  }
  // The long eastern view resolves individual, discontinuous ledges
  // below the basalt crown. Both the grass corridors and the exposed
  // ends are tied to the land, including the two low, isolated lips.
  float wall=smoothstep(255.,339.,en.x)*(1.-smoothstep(568.,606.,en.x))*
       smoothstep(1130.,1296.,en.y)*(1.-smoothstep(1894.,1956.,en.y))*
       smoothstep(88.,121.,pos.y)*(1.-smoothstep(415.,451.,pos.y));
  if(wall>.001){
    float fissure=eastRock.g;
    float raw=eastRock.r+.26*grain+.18*jointDetail-.31*smoothstep(.58,.85,up);
    float exposed=smoothstep(.05,.82,raw+.48*(.35-up));
    float high=smoothstep(182.,290.,pos.y);
    float depth=.5+.43*sin(.243*pos.y+.34*flow+.28*grain+.22*jointDetail);
    vec3 at=pos+vec3(.0,.0,1.93*fieldScale+1.4*flow+.39*jointDetail);
    float columns=jointColumns(at,norm,1.,depth,.59*joint+.28*flow,footprint);
    float vein=jointColumns(at*vec3(.67,1.,.67),norm,2.,1.-depth,.31*joint+.47*flow,footprint*.74);
    columns=mix(columns,vein,.33+.31*joint);
    vec3 slate=mix(vec3(.202,.223,.237),vec3(.409,.405,.367),.37+.36*oxide);
    slate*=clamp(.96+1.43*columns+.78*jointDetail+.25*grit+.43*grain+.35*fracture,.34,1.89);
    vec3 bank=mix(vec3(.215,.286,.167),vec3(.378,.395,.212),golden);
    bank*=1.+.23*(fieldScale-.5)+.47*grain+.31*grassShade+.16*grit+.143*jointDetail;
    vec3 hue=mix(bank,slate,exposed);
    hue*=clamp(1.+1.04*cliff*face.y+.31*(flow-.44)+.127*survey,.52,1.47);
    hue*=1.-.17*fissure;
    float retain=smoothstep(.42,.91,up)*(.23+.18*(1.-high));
    albedo=mix(albedo,hue,wall*(.81-retain));
    rockHeight=mix(rockHeight,.51*columns*exposed+.073*jointDetail+.036*grassShade,wall*mid);
    ${easternBench}
  }
  // The northern spur has a tall uninterrupted column face. Its two
  // fans point in different directions at the foot of the cliff. Use
  // their surveyed limits in metres, even when looking sideways.
  #ifndef MYRARHYRNA
  float seaSurvey=0.;
  float seafront=smoothstep(1640.,1750.,en.y)*(1.-smoothstep(2290.,2356.,en.y))*
                smoothstep(42.,88.,en.x)*(1.-smoothstep(436.,485.,en.x));
  if(seafront>.001){
    vec3 strataColor=albedo;
    float trace=northExposure(en,footprint);
    seaSurvey=trace;
    float pebbly=clamp(.26*grain+.36*jointDetail+.15*shingle+.12*(flow-.5),-.23,.23);
    float slide=seafront*smoothstep(.108,.842,max(0.,-trace)*(1.07+pebbly)+.46*pebbly);
    float weathering=clamp(.47+.67*(fieldScale-.5)+.25*shingle-.44*pebbly,.0,1.);
    vec3 fanTint=mix(vec3(.448,.397,.33),vec3(.558,.446,.294),weathering);
    float rubbleShade=.958+clamp(.26*survey+.26*grain-.151*runoff+.43*jointDetail+.63*shingle+
                    .46*grassShade+.54*fracture+.83*grit+.36*face.y,-.39,.6);
    float apron=seafront*smoothstep(4.,31.,pos.y)*(1.-smoothstep(115.,196.,pos.y));
    float erosion=clamp(.39*grassShade+.24*shingle+.147*grain+.27*runoff+.24*survey,-.35,.31);
    vec3 loam=mix(vec3(.268,.318,.16),vec3(.391,.374,.201),weathering);
    albedo=mix(albedo,loam*(1.+erosion-.17*scree),.42*apron);
    albedo=mix(albedo,fanTint*rubbleShade,(.76-.053*mid)*slide);
    float block=seafront*smoothstep(.139,.86,max(.0,trace)*(1.13+pebbly)-.44*pebbly);
    float spire=smoothstep(306.,360.,pos.y)*(1.-smoothstep(392.,435.,pos.y))*
                smoothstep(1784.,1881.,en.y)*(1.-smoothstep(1907.,1948.,en.y));
    vec3 at=pos+vec3(.061*pos.y+.21*(joint-.5),0.,-.028*pos.y);
    float u=fract(.041*(pos.y+.058*en.x-.014*en.y)+.023*(flow-.5));
    float v=fract(.027*(pos.y+.043*en.y)+.083*joint);
    float pillars=jointColumns(at,norm,1.,u,.31*joint+.27*flow,footprint);
    float seams=jointColumns(.614*at,norm,3.,v,.24*joint+.33*flow,footprint*.68);
    float merge=smoothstep(.14,.39,abs(u-.5));
    float faceDepth=mix(pillars,seams,.22+.5*merge);
    float deep=1.-smoothstep(.03,.164,abs(.53-noise(at.xz*.188+.37*noise(at.xz*.041)+.14*flow)));
    vec3 core=mix(vec3(.225,.242,.236),vec3(.466,.438,.41),.43+.34*oxide);
    float striation=.16*bed+.15*flow-.143-.147*jointEdge;
    float veins=dot(chipFace,vec3(.571,.34,.52))+.39*(chips.g-.306);
    float rubble=clamp(.531+.47*jointDetail+.63*fracture+.25*grain+.36*shingle,.21,.86);
    core*=clamp(.977+(.41+.57*rubble)*faceDepth+.53*fracture+.61*jointDetail+
          .42*grain+.33*grit+.56*cliff*face.y-.24*deep+striation+veins*mid,.384,1.61);
    float moss=smoothstep(.481,.91,up+.88*lichens+.113*joint+.314*grain)*.62;
    core=mix(core,core*vec3(.986,1.128,.653),moss);
    float opacity=(.58+.225*mid-.32*cliff*(1.-mid))*block;
    opacity+=spire*block*(1.-opacity)*.65;
    albedo=mix(albedo,core,opacity);
    rockHeight=mix(rockHeight,.13*shingle+.13*fracture+.11*jointDetail,slide*mid);
    rockHeight=mix(rockHeight,.31*faceDepth+.14*jointDetail+.082*veins-.113*deep,block*mid);
    // In the view from the sea, return the local lightness to the
    // registered strata. Otherwise the new close details overwhelm
    // measured chutes, bright ledge ends and the fan's drainage lines.
    vec3 luma=vec3(.26,.598,.142);
    float keep=smoothstep(481.,1702.,dist);
    float ratio=dot(strataColor,luma)/max(.043,dot(albedo,luma));
    albedo*=mix(1.,clamp(ratio,.39,2.5),keep);
  }
  #endif
  #ifdef MYRARHYRNA
  // A fixed, unfolded metric map. Westward folds move the texture
  // coordinate at individual vertices. No image is attached to the eye.
  float edge=min(min(en.x+1840.,-880.-en.x),min(.54*(en.y+840.),.62*(680.-en.y)));
  float oblique=smoothstep(.03,.98,westField.y);
  float seaward=smoothstep(-.44,.11,-norm.x);
  float apron=smoothstep(.32,.81,up)*(1.-smoothstep(203.,311.,pos.y));
  float toe=smoothstep(17.,63.,pos.y)*apron;
  float aerial=.30+.23*seaward+toe*(.346+.067*seaward);
  float westArea=smoothstep(1.5,96.-38.*toe,edge)*mix(aerial,1.,oblique);
  vec2 westUV=vec2((en.x-.72*pos.y-127.5*westField.x+2240.)/1360.,(en.y+840.)/1520.);
  vec3 western=texture2D(slopePhoto,westUV,-.45).rgb;
  float pasture=smoothstep(.05,.177,western.g-western.b);
  float observedRock=1.-pasture;
  vec2 jointsUV=vec2(pos.y+.09*pos.x+.83*flow,pos.z+.35*pos.x+.043*pos.y+1.72*fieldScale);
  vec3 jointSample=texture2D(joints,jointsUV*vec2(.032,.061),-.44).rgb-.5;
  float vertical=.58*jointSample.x+.56*min(0.,jointSample.y)+.41*jointSample.z+.033;
  float variation=mix(.41*fracture+.19*jointDetail+.86*vertical+.14*grain,
                      .36*grassShade+.17*grain,pasture);
  float granularity=.28+.77*(1.-smoothstep(152.,1160.,dist));
  float outwash=toe*(1.-.68*oblique);
  float rubble=(.56*grassShade+.38*shingle+.177*(jointsNear-.46)+.32*fracture)*outwash;
  float supplement=1.+clamp((variation+rubble)*granularity+.37*grit,-.39,.49);
  albedo=mix(albedo,western*supplement,westArea);
  #endif
  #if defined(SOUTH_VALLEY) || defined(MYRARHYRNA)
  // Keep the established oblique survey of Mýrarhyrna. On slopes seen
  // obliquely by the aerial camera, lean on the 3D joint field instead.
  float held=valleyArea;
  #ifdef MYRARHYRNA
  held*=1.-.91*oblique*westArea;
  #endif
  float ridgeRock=smoothstep(.095,.405,slope+.12*(.51-fieldScale)+.049*fracture);
  float steel=clamp(.74*jointDetail+.51*fracture+.34*grain,-.27,.29);
  float airmap=clamp(bedObs*1.92,-.49,.57)*smoothstep(.06,.63,norm.y);
  float ravine=smoothstep(.02,.234,-bedObs+.125*steel);
  vec3 moraine=mix(vec3(.273,.293,.174),vec3(.314,.301,.265),ridgeRock);
  moraine*=1.+.18*(fieldScale-.49)+.65*steel;
  float brokenLedge=smoothstep(21.,148.,pos.y)*smoothstep(.024,.26,slope+.12*ravine);
  albedo=mix(albedo,moraine,held*brokenLedge*(.145+.135*ravine));
  albedo*=1.+held*(airmap+.39*steel*ridgeRock);
  #endif
  float snow=smoothstep(755.,926.,pos.y+125.*fieldScale-327.*slope+72.*grain);
  // Shaded hollows on the far range retain streaks of summer snow.
  // Kirkjufell itself and the near slopes stay below the snow line.
  float distant=smoothstep(2770.,3890.,length(pos.xz))*(1.-harvest)*(1.-autumn);
  float snowfield=distant*smoothstep(398.,479.,pos.y+128.*(fieldScale-.55)+77.*grain-213.*slope);
  // At a distant ridge a single pixel often spans several fractures.
  // Retain drift bands, but prefilter the fine snow threshold to avoid
  // flashing single-pixel white dots through the cabin windows.
  float footprintSnow=max(length(dFdx(pos)),length(dFdy(pos)));
  float farSnow=smoothstep(1.27,5.2,footprintSnow);
  float pockets=.56*joint+.42*fieldScale+.31*grassShade+.16*flow;
  float drifts=.28+.42*fieldScale+.31*grassShade+.16*flow;
  float coverSnow=mix(pockets,drifts,.94*farSnow);
  snow=max(snow,snowfield*smoothstep(.56-.064*farSnow,.68+.068*farSnow,coverSnow)*.82);
  float coverageSnow=clamp(snowTrace.y,.0,1.);
  float snowMap=snowTrace.x/max(.001,coverageSnow);
  float rough=.221*grain+.165*fracture+.139*jointDetail+.089*grit;
  float fold=0.,windRow=0.;
  if(snowTrace.y>.001&&july>.001){
    vec2 spur=mat2(.721,.692,-.692,.721)*pos.xz+vec2(.97,-.66)*pos.y;
    fold=fbm(.049*spur)-.513;
    windRow=fbm(spur*vec2(.157,.048)+.511*fold)-.5;
    rough+=.343*fold+.221*windRow;
  }
  float westernIce=coverageSnow*smoothstep(.367,.519,snowMap+rough-.213*smoothstep(.22,.73,slope));
  snow*=1.-coverageSnow*july;
  albedo=mix(albedo,vec3(.92,.952,.97),snow);
  float h=(.435*survey+grain*.51+fracture*.27+grit*.093)*(.36+.91*crag);
  #if defined(SOUTH_VALLEY) || defined(MYRARHYRNA)
  h+=.437*airmap*held;
  #endif
  h+=mineral*(.077+.15*crag)+.12*splash*(runnel-.5)*crag;
  h+=strataMask*(.52*beddingFault-.10*jointEdge+.134*joint+.14*distanceMask*(jointsNear-.44));
  float filmHeight=.4*relief+.057*cliff*face.y+.07*coarse*grassShade+.096*grain+
      (1.-turfMask)*(.32*fracture+.16*survey+.071*(joint-.4));
  h=mix(h,filmHeight,coverage*(1.-.63*openRock));
  h=mix(h,.313*relief+.018*(jointsNear-.51)+.029*grassShade+.021*mineral,.91*flown);
  h+=.023*soil*fleck;
  h=mix(h,.089*(sand.r-.414)+.042*(pebbles.r-.331)+.018*grassShade,inlet);
  h+=stoneDetail*(.61*bedFace.r+.53*bedFace.g+.25*bedFace.b+
     .121*chipFace.g+.114*chipFace.r+.036*chipFace.b);
  h=mix(h,.112*jointDetail+.018*chipFace.r+.026*grit+.093*bedFace.r,broken);
  #ifdef MYRARHYRNA
  float chipsWest=.21*fracture+.13*jointDetail+.28*vertical+.09*grain;
  float detailWest=mix(.036*grassShade+.07*grit,chipsWest,observedRock);
  float reliefWest=dot(western,vec3(.31,.56,.13))-.41;
  h=mix(h,(detailWest+.18*rubble)*granularity+(.48+.31*outwash)*reliefWest,westArea);
  #endif
  #ifdef HAYFIELD
  // The dark opening and its damp shoulders follow the same cut
  // as the collision terrain. Resolve clods and grass at grazing angles.
  vec3 localLight=vec3(1.);
  // Besides a plan view of grass, the southwest face exposes the ends
  // of matted roots and loose stones. Project this detail into the
  // slope in metres, so a low approach still resolves vertical relief.
  vec2 soilUV=vec2(.795*en.x+.114*en.y,1.19*pos.y+.034*en.y)*.0068;
  vec2 soilU=dFdx(soilUV),soilV=dFdy(soilUV);
  if(dot(hayfield,vec4(1.))>.001){
    vec3 stalkEnd=textureGrad(turf,soilUV,.916*soilU,.916*soilV).rgb-.5;
    mat2 twist=mat2(.688,.724,-.724,.688);
    vec2 slopeUV=twist*soilUV+.011*vec2(flow,joint)+.021*vec2(fieldScale,bed);
    vec3 crust=textureGrad(lichen,slopeUV,twist*soilU,twist*soilV).rgb;
    float clasts=dot(crust-vec3(.38,.312,.152),vec3(.61,.66,.29));
    float torn=.61*dot(stalkEnd,vec3(.37,.59,.54))+.54*clasts;
    float peat=hayfield.r*clamp(1.+.74*grit+.84*grassShade+.38*(flow-.5),.49,1.41);
    float hollow=smoothstep(.16,1.017,peat);
    float ash=hayfield.b*(1.-hollow);
    float swath=hayfield.g*(1.-.86*hollow);
    float chaff=1.46*max(0.,hayfield.a-.32)*(1.-hollow);
    float apron=smoothstep(.0,.34,hayfield.a);
    float brokenGround=apron*(1.-swath)*(1.-hollow);
    float grey=dot(albedo,vec3(.33,.53,.14));
    float foreground=1.-smoothstep(33.,141.,dist);
    float clod=(.46*(jointsNear-.5)+.7*grit+.38*shingle+.41*fracture)*foreground;
    float cap=4.*hollow*(1.-hollow);
    float baseTurf=.408+.021*(fieldScale-.54);
    float facing=1.-smoothstep(.16,.56,dot(norm,normalize(cameraPosition-pos)));
    float slant=facing*smoothstep(39.,184.,dist);
    float stoneDust=brokenGround*smoothstep(17.,48.,pos.y)*slant;
    float ragged=clamp(1.04*torn+.10*jointDetail+.09*(flow-.44),-.35,.33);
    float flake=smoothstep(.14,.396,-ragged+.19*ash);
    albedo+=albedo*clamp(baseTurf/max(.157,grey)-1.,-.37,.46)*brokenGround*(.11+.54*slant);
    albedo*=1.+.232*chaff-(.228+.055*slant)*ash+swath*(.018+.081*grassShade);
    albedo*=1.+stoneDust*(.781*ragged-.354*flake);
    vec3 sod=albedo*vec3(.681,.586,.817)+vec3(.013,.005,.016);
    sod*=1.+1.64*clod;
    albedo=mix(albedo,sod,hollow)+cap*.15*clod;
    h=mix(h,.036*grassShade+.019*grit,(.089+.48*slant)*brokenGround);
    h+=stoneDust*(.12*ragged-.07*flake);
    h+=.057*chaff-.103*ash-.062*peat+.037*swath*grassShade+.128*clod*hollow;
    localLight=mix(vec3(1.),mix(vec3(.944,1.036,.933),vec3(.91,1.021,.952),autumn),swath);
    float senescent=apron*autumn;
    localLight+=mix(vec3(.117,.195,.44),vec3(.348,.44,.835),smoothstep(37.,94.,pos.y))*senescent;
    localLight*=1.-(.092+.262*slant)*smoothstep(.55,.987,ash);
    if(dist<96.&&stoneContact.w<2.25){
      // Short diffuse occlusion beneath the measured outline, extending
      // downslope from the sun. Suppress interpolation across neighbours.
      vec2 delta=stoneContact.xy;
      float r=stoneContact.z;
      vec2 sunOffset=delta+sunDir.xz*.37*r/max(.34,sunDir.y);
      float d=max(length(delta),stoneContact.w-.34);
      float rim=1.-smoothstep(.54*r,1.76*r,d);
      float shade=1.-smoothstep(.49*r,1.61*r,max(length(sunOffset),stoneContact.w-.53));
      localLight*=1.-(.47*rim+.35*shade)*(1.-smoothstep(39.,96.,dist));
    }
  }
  #endif
  #ifdef KIRKJUFELL_WEST
  // Unfold the steep slope once in metres, keeping the drainage, grass
  // and rock joints stationary even at close range and over the crest.
  vec2 fieldUV=vec2((.70*en.x+.72*pos.y+105.)/592.,(en.y-1120.)/928.);
  vec4 flank=texture2D(bankPhoto,fieldUV,-.38);
  float western=smoothstep(.442,.948,flank.a);
  western*=smoothstep(-193.,-156.,en.x)*(1.-smoothstep(166.,209.,en.x));
  western*=smoothstep(1214.,1343.,en.y)*(1.-smoothstep(1964.,2040.,en.y));
  western*=1.-smoothstep(418.,447.,pos.y);
  // The old exposure atlas contains the shadows of three extrapolated
  // ledges. Re-evaluate the diffuse and direct terms on the corrected grid.
  vec2 sunUV=vec2(en.y-1248.+16.,en.x+50.+5.)/vec2(2368.,3712.);
  vec3 sunWest=texture2D(bankPhoto,sunUV,-.28).rgb;
  float lower=western*smoothstep(-49.,-38.,en.x)*(1.-smoothstep(92.,106.,en.x));
  lower*=smoothstep(1252.,1340.,en.y)*(1.-smoothstep(1880.,1932.,en.y));
  lower*=1.-smoothstep(275.,316.,pos.y);
  vis.xy=mix(vis.xy,sunWest.rb,lower*.93*(1.-july));
  vis.z=mix(vis.z,1.+clamp((sunWest.g-.573)*1.51,-.57,.48),lower);
  vec3 fieldNormal=texture2D(bankPhoto,sunUV+vec2(720./2368.,0.),-.28).rgb*2.-1.;
  norm=normalize(mix(norm,fieldNormal,.89*lower));
  broken*=1.-.84*lower;
  h=mix(h,.047*jointDetail+.023*grassShade+.029*grit,lower*.83);
  // Separate measured cover and short-range contrast from diffuse light.
  float westSun=lightMix.y*(1.-autumn);
  float plant=clamp(flank.r,0.,1.);
  float textureBand=flank.g-.5;
  float cleft=flank.b-.5;
  float closeFan=1.-smoothstep(54.,380.,dist);
  vec3 outcropTint=mix(vec3(.296,.288,.259),vec3(.441,.402,.335),
                      clamp(.41+.63*(fieldScale-.5)+.37*oxide+.39*grain,.0,1.));
  vec3 tuftTint=mix(vec3(.363,.389,.17),vec3(.545,.468,.213),
                   clamp(.49+.84*(fieldScale-.5)+.21*grain+.28*survey,.0,1.));
  vec3 deposit=mix(outcropTint,tuftTint,plant);
  // In low west light, the living turf between basalt lips remains
  // green while the exposed fans and dry grass take the colour of the sky.
  float sward=smoothstep(.69,.95,plant)*smoothstep(252.,336.,pos.y);
  deposit*=1.+sward*vec3(-.15-.39*westSun,.085-.046*westSun,-.15-.128*westSun);
  float jointing=clamp(.22*jointDetail+.41*fracture+.18*shingle+.31*grit,-.26,.28);
  float fibrous=clamp(.57*grassShade+.26*shingle+.12*grain,-.24,.26);
  float textureFine=mix(jointing,fibrous,plant);
  float lightness=1.044+mix(1.17,2.44,westSun)*textureBand+mix(.63,.065,westSun)*cleft;
  lightness+=.064*survey+.085*grain;
  // The open lagoon returns a low, warm grazing light to these chutes.
  float sunlit=max(0.,dot(sunDir,norm))*vis.y;
  lightness+=westSun*(.049+.207*sunlit+.14*plant*(.36+.64*sunlit));
  deposit*=1.+vec3(.21,.15,.061)*westSun*sunlit;
  lightness+=textureFine*(.36+.64*closeFan);
  deposit*=clamp(lightness,.36,1.76+.21*westSun);
  albedo=mix(albedo,deposit,.945*western);
  rockHeight=mix(rockHeight,closeFan*(.113*cleft+.055*textureBand+.054*textureFine),western);
  #endif
  #ifdef KIRKJUFELL_NORTH
  // Registered maritime fan. The second axis follows the downhill
  // direction to preserve short incisions up the face of a lava shelf.
  vec2 shoreUV=vec2(en.x+616.8,en.y-.62*pos.y-1646.4)/vec2(1287.9,1296.);
  vec4 shore=texture2D(northPhoto,shoreUV,-.32);
  float apron=smoothstep(1916.,2063.,en.y)*(1.-smoothstep(2890.,2932.,en.y));
  apron*=smoothstep(-599.,-531.,en.x)*(1.-smoothstep(552.,642.,en.x));
  apron*=1.-smoothstep(193.,276.,pos.y);
  float inland=smoothstep(24.,75.,pos.y);
  float hillside=smoothstep(19.,61.,pos.y)*smoothstep(-7.,84.,en.x)*(1.-smoothstep(430.,536.,en.x));
  float dryBed=mix(smoothstep(.164,.886,shore.r),smoothstep(.023,.538,shore.r),hillside);
  dryBed+=.096*hillside*(smoothstep(.111,.63,-seaSurvey)-dryBed);
  float basaltBed=smoothstep(.033,.93,shore.b);
  float strand=clamp((shore.a-.36)/.64,0.,1.);
  float beach=1.-smoothstep(1.31,4.92,pos.y);
  float grooves=shore.g-.5;
  float nearSea=1.-smoothstep(42.,272.,dist);
  float shelving=smoothstep(.08,.47,slope);
  float salt=smoothstep(.03,.92,beach+.59*strand);
  float gritline=clamp(.44*jointDetail+.29*shingle+.13*grain+.184*grit,-.26,.26);
  vec3 winterGrass=mix(vec3(.265,.287,.139),vec3(.396,.36,.197),.44+.52*(fieldScale-.5)+.2*grain);
  vec3 drift=mix(vec3(.423,.319,.227),vec3(.501,.367,.269),.21+.52*oxide+.28*shingle);
  vec3 cobble=mix(vec3(.228,.217,.199),vec3(.396,.376,.351),.54+.36*oxide+.21*fracture);
  vec3 flankColour=mix(winterGrass,drift,dryBed);
  flankColour=mix(flankColour,cobble,basaltBed*.927);
  // The northwestern light-coloured shingle is narrowly constrained by
  // the two summer observations. Northeast foam breaks on dark rocks.
  float wetSand=smoothstep(.0,.96,pos.y+.06*grit+.066*grain);
  vec3 pumice=mix(vec3(.346,.262,.202),vec3(.749,.556,.392),.19+.72*wetSand);
  float seawall=smoothstep(51.,281.,en.x)*smoothstep(2160.,2270.,en.y);
  float shoreRock=clamp(.72*beach+.64*shelving+.14*(.66-oxide),.0,1.);
  vec3 shingleFace=mix(flankColour,cobble*(.64+.22*wetSand),shoreRock);
  flankColour=mix(flankColour,shingleFace,.97*beach+.66*seawall*shelving*(1.-beach));
  flankColour=mix(flankColour,pumice,clamp(strand*(.876+.086*wetSand-.23*shelving),.0,1.));
  float beddingDetail=mix(.22*grassShade+.115*grain+.082*survey,gritline,
                          max(max(salt,basaltBed),.66*dryBed));
  float facing=mix(1.48,2.06,nearSea);
  float intensity=.932+.108*inland+facing*grooves+(.31+.63*nearSea)*beddingDetail;
  intensity+=.13*flow-.074+.086*(fieldScale-.5);
  flankColour*=clamp(intensity,.43,1.72);
  // The northeast lip is broken basalt, darkening in the splash zone.
  float undercut=seawall*(1.-smoothstep(8.,17.,pos.y))*max(.64*beach,smoothstep(.017,.226,slope));
  vec3 tideRock=mix(vec3(.196,.168,.147),vec3(.483,.371,.298),.319+.29*oxide+.19*joint);
  float band=smoothstep(.48,.52,bed)*smoothstep(.08,.18,abs(bed-.5));
  float cracks=.67*fracture+.56*jointDetail+.5*grain+.42*grit+.14*band-.074*jointEdge;
  tideRock*=clamp(.87+.28*wetSand+.27*(flow-.5)+.44*grooves+cracks,.51,1.59);
  flankColour=mix(flankColour,tideRock,undercut);
  float ledge=apron*(.932-.43*basaltBed)*(.998-.41*hillside);
  // Shoreline photos are nearly tangent to the flat bench between
  // the two fans. Keep the earlier value estimate where the aerial
  // high frequencies otherwise overwhelm its broad change of cover.
  float coastalPlain=smoothstep(3.,21.,pos.y)*(1.-smoothstep(24.,39.,pos.y));
  coastalPlain*=smoothstep(-193.,32.,en.x)*(1.-smoothstep(413.,516.,en.x));
  float darkFace=smoothstep(102.,193.,pos.y);
  float farPlain=.74*coastalPlain;
  vec3 seaY=vec3(.28,.592,.128);
  float density=dot(albedo,seaY)/max(.068,dot(flankColour,seaY));
  flankColour*=mix(1.,clamp(density,.52,1.64),farPlain+.34*darkFace);
  albedo=mix(albedo,flankColour,ledge*(1.-.29*coastalPlain));
  float coarseRelief=.122*grooves+.035*beddingDetail;
  h=mix(h,coarseRelief+.041*grassShade+.022*fracture,.71*apron);
  rockHeight=mix(rockHeight,.153*grooves+.107*gritline,apron*(.76-.17*basaltBed));
  rockHeight+=undercut*.22*cracks;
  // Avoid a smooth round lip on the broken northeast tidal ledge.
  // The real triangle normal remains independent of the photo direction.
  vec3 lipNormal=cross(dFdx(pos),dFdy(pos));
  lipNormal*=inversesqrt(max(1.e-16,dot(lipNormal,lipNormal)));
  vec3 shoreContact=mix(norm,lipNormal*sign(dot(norm,lipNormal)),.56);
  float shoreScarp=apron*undercut*(.41+.59*nearSea);
  norm=normalize(mix(norm,shoreContact,shoreScarp));
  albedo*=1.+shoreScarp*clamp(.91*cracks-.31*grooves+.32*(flow-.56),-.32,.36);
  #endif

  // Signed luminance and vegetation residuals from agreeing, independent
  // camera stations. Modulate the local material before applying weather.
  float coverGreen=max(-.081,lowerFilm.y);
  float easternClod=coneCover*(1.-.87*broken);
  float apronGrey=dot(albedo,vec3(.26,.574,.166));
  float guide=clamp(.372+.034*(fieldScale-.5)+.017*(flow-.5)+.045*grain,.304,.445);
  albedo*=1.+.376*easternClod*clamp(guide/max(.07,apronGrey)-1.,-.37,.62);
  albedo*=1.+.814*lowerFilm.x+vec3(-.42,.37,-1.72)*coverGreen;
  // Resolve the rough ground that is below photo resolution only during
  // low approaches. All distances, clumps and fractures use world metres.
  float nearFoot=max(smoothstep(216.,324.,en.x)*smoothstep(681.,841.,en.y),
                     smoothstep(1810.,2012.,en.y));
  nearFoot*=smoothstep(-203.,-91.,en.x)*(1.-smoothstep(711.,806.,en.x));
  nearFoot*=smoothstep(29.,58.,pos.y)*(1.-smoothstep(171.,225.,pos.y));
  nearFoot*=smoothstep(.482,.68,up)*(1.-smoothstep(2209.,2411.,en.y));
  nearFoot=max(nearFoot,.886*rills*smoothstep(.457,.756,up));
  nearFoot*=1.-smoothstep(83.,311.,dist);
  float majorAxis=max(length(dFdx(pos)),length(dFdy(pos)));
  vec2 turfAt=mat2(.812,.583,-.583,.812)*ground+
              vec2(.116,-.169)*pos.y+vec2(.13*joint,.17*fieldScale);
  vec2 sdx=dFdx(turfAt),sdy=dFdy(turfAt);
  if(nearFoot>.001){
    float rush=1.-smoothstep(.066,.273,majorAxis);
    float swardCover=grassShade*.48+(clumps-.5)*.68+shingle*.32;
    float blade=dot(textureGrad(turf,turfAt*.183,.146*sdx,.146*sdy).rg-.5,vec2(.58,.86));
    float small=textureGrad(lichen,turfAt*.59,.516*sdx,.516*sdy).r-.379;
    float soil=clamp(.296*swardCover+(.87*blade+.493*small)*rush+.24*hair,-.32,.36);
    float coal=smoothstep(.125,.586,.65*jointDetail+.71*grain+.196*(joint-.44)-.42*swardCover-2.6*coverGreen);
    float chips=clamp(.934*small+.73*chipFace.g+.52*grit,-.25,.35);
    float matTone=.994+soil-.043*coal;
    vec3 close=albedo*matTone+vec3(.062,.093,-.058)*swardCover;
    vec3 darkRock=vec3(.252,.261,.237)*(1.+.84*chips+.92*small*rush+.71*fracture);
    albedo=mix(albedo,mix(close,darkRock,.416*coal),nearFoot);
    h+=nearFoot*(.125*swardCover+.093*soil+.134*chips*coal+.087*coal);
  }

  // Thin, interrupted lips on the eastern apron are dark in both the
  // rectified panorama and the shore photographs. Their measured breaks
  // and widths stay fixed as the eye moves. Only the rock normal varies.
  float lipSurvey=smoothstep(.14,.38,-lowerFilm.y);
  float contactGrain=smoothstep(.02,.893,lipSurvey+.37*jointDetail+.32*grain+.21*chipFace.r);
  float lipRock=lipSurvey*(.646+.354*contactGrain);
  vec3 eastStone=vec3(.255,.258,.242)*(1.+clamp(.95*jointDetail+
      .49*grain+.63*fracture+.54*grit+.76*bedFace.r,-.471,.664));
  albedo=mix(albedo,eastStone,.648*lipRock);
  rockHeight+=lipRock*(.28+.18*jointDetail+.086*chipFace.r);

  // Aerial film contributes only local residuals corroborated over
  // multiple years. Ochre and green estimates use the ground cameras.
  if(rills>.001){
    float turf=smoothstep(.316,.807,up)*(1.-.61*eastRock.x);
    float cloud=lightMix.x*(1.-july)*(1.-autumn)*(1.-harvest);
    float summer=cloud+july;
    float luminance=dot(albedo,vec3(.246,.626,.128));
    float amount=.483+.229*july+.154*(1.-turf);
    float d=lowerFilm.z;
    float bank=clamp(lowerFilm.w,-.15,.205);
    float filmDetail=clamp(1.+amount*d+.101*grain+.096*grit,.734,1.265);
    float soil=smoothstep(-.067,.293,bank+.32*grain+.191*jointDetail);
    vec3 base=mix(albedo,vec3(luminance),.057+.118*cloud+.247*summer*turf);
    base*=1.+bank*vec3(.066,-.044,.121)+vec3(.044,.016,-.143)*summer*(.397-soil);
    base*=mix(vec3(1.),vec3(.897,.936,1.024),cloud*turf);
    base*=mix(vec3(1.),vec3(1.053,1.017,.993),july*turf);
    albedo=mix(albedo,base*filmDetail,rills);
    rockHeight+=.156*d*rills;
  }
  // Some old bands extend beyond the rock ends identified in both
  // ground views. Keep their existing shape and return scattered turf
  // across the exposed shoulder, short of the confirmed dark contact.
  if(lowerFilm.w>.452){
    float grass=smoothstep(.452,1.08,lowerFilm.w);
    float wet=smoothstep(.027,.672,.39+jointDetail+.72*grain+.63*shingle);
    vec3 soil=mix(vec3(.284,.284,.226),vec3(.377,.397,.224),wet);
    soil*=clamp(.967+.341*grain+.509*grassShade+.49*shingle+.435*grit+.106*survey,.56,1.4);
    albedo=mix(albedo,soil,grass*.767);
    rockHeight*=1.-.48*grass;
  }
  // Disconnected dark contacts are registered in a northing-height
  // chart. Fine block boundaries inherit the existing local basalt.
  if(lowerFilm.w<-.218){
    float measured=smoothstep(.218,.647,-lowerFilm.w);
    float chips=.571*jointDetail+.294*fracture+.211*grain+.247*grit;
    float strip=smoothstep(-.263,1.142,-lowerFilm.w+.604*chips-.136*fieldScale)*measured;
    float mineral=smoothstep(-.114,.239,chipFace.g-.759*jointDetail+.127*grassShade);
    float worn=smoothstep(.109,.61,up)*smoothstep(103.,169.,pos.y);
    vec3 block=mix(vec3(.215,.219,.209),vec3(.284,.271,.254),min(1.,.35*mineral+.73*worn));
    block*=clamp(1.+1.37*chips+.624*chipFace.g+.411*shingle,.47,1.49);
    float ledge=jointColumns(pos,norm,1.6,.52,.39*jointDetail+.27*grain,footprint);
    block*=clamp(.977+.577*ledge+.217*fracture,.71,1.252);
    albedo=mix(albedo,block,.774*strip);
    rockHeight+=strip*(.179*chips+.078*ledge+.046);
  }
  ${summitSurface}
  ${footTint}
  ${vergeTurf}
  vec3 n=brokenNormal(norm,pos,h+rockHeight-.14*fallLine*runoff+crossing*(.042*grit-.106));
  n=normalize(mix(n,normalize(norm+vec3(bedFace.r,chipFace.g,bedFace.b)*.62),broken*.71));
  // Short vegetation scatters grazing light. Use a diffuse leaf normal
  // instead of magnifying screen-space height differences on the bank.
  float leaf=wetLayer*max(1.-smoothstep(.23,.95,crag),
                          lightMix.y*smoothstep(.39,.76,norm.y)*(1.-bank));
  vec3 tilt=vec3(pebbles.g-.36,.0,rock.r-.26)*.32;
  n=normalize(mix(n,normalize(norm+tilt),.91*leaf*(1.-soil*.59)));
  float shadow=dot(lightMix,vec3(vis.xy,1.));
  shadow*=1.-bank*.83;
  float cavity=clamp(.93+.7*survey+.52*grain+.44*fracture,.43,1.25);
  cavity=mix(.47+.53*cavity,clamp(.96+.16*grain+.12*survey+.15*grit,.74,1.1),coverage);
  cavity*=1.-min(.59,pile*.92);
  #ifdef MYRARHYRNA
  cavity=mix(cavity,1.+.18*grain+.16*fracture,westArea);
  #endif
  float rimGrain;
  vec4 rim=landingSurface(pos,norm,rimGrain);
  float topPath=rim.a*smoothstep(.29,.79,norm.y);
  albedo=mix(albedo,rim.rgb,topPath);
  #ifdef BANK_GRID
  ${gravelSurface}
  #endif
  if(en.x>1090.&&en.x<1386.&&en.y< -452.&&en.y> -526.){
    // The two-lane mapped road sits on a low basalt embankment. Its
    // seaward shoulder widens into a broad fan below the orange post.
    float mid=en.x<1219.2? -477.-(en.x-1148.9)*.11522:-485.1+(en.x-1219.2)*.02408;
    mid+=.02616*max(0.,en.x-1289.8);
    float r=en.y-mid;
    float reach=smoothstep(1102.,1175.,en.x)*(1.-smoothstep(1311.,1384.,en.x));
    float scuff=noise(1.83*en)-.51;
    float fleck=noise(8.22*en)-.5;
    float fan=1.-smoothstep(3.2,13.,abs(en.x-1253.+.59*r+1.11*scuff));
    float verge=abs(r)-3.73-.73*scuff-.39*fleck;
    float embank=r>0.?1.88+3.25*fan:.803;
    float bank=reach*(1.-smoothstep(embank-.62,embank+.563,verge));
    float chip=clamp(.58*jointDetail+.54*grit+.39*grain+.39*fracture,-.38,.57);
    float stain=smoothstep(.4,.86,noise(en*.59)+.431*chip);
    // Dark angular fill and a finer, worn gravel band along the asphalt.
    vec2 grainMap=mat2(.818,.575,-.575,.818)*en;
    float cell=.66*noise((grainMap+.018*scuff)*vec2(16.72,18.4));
    cell+=.34*noise(en*39.7+.43*scuff);
    float crisp=1.-smoothstep(28.,143.,dist);
    float gritEdge=smoothstep(.313,.703,cell+.19*fleck+.18*chip);
    float dust=1.-smoothstep(-.166,1.223,verge+.36*scuff);
    vec3 tire=mix(vec3(.312,.297,.264),vec3(.423,.395,.351),dust);
    vec3 c=tire*(.927+.254*(stain-.54)+.495*(gritEdge-.554)*crisp);
    c*=clamp(1.+.624*chip+.392*fleck+.186*scuff,.558,1.492);
    float brash=reach*(1.-smoothstep(5.8,13.,abs(r-7.418)));
    vec3 moss=albedo*mix(vec3(.695,.921,.578),vec3(.783,1.,.874),.28+chip);
    albedo=mix(albedo,moss,brash*july);
    albedo=mix(albedo,c,bank);
    cavity*=1.-.198*bank*smoothstep(.13,.61,abs(fleck+chip));
    n=normalize(mix(n,norm+vec3(.28*fleck,0.,.27*chip),.65*bank));
  }
  // Follow the last bend of way 64526787 on the same triangles as the
  // plateau. The apron, worn wheel tracks and foundations share its slope.
  if(abs(en.x-1111.)<43.&&abs(en.y+550.)<79.){
    vec2 q=mat2(-.95938,-.28212,-.28212,.95938)*(en-vec2(1112.5,-596.1));
    float path=min(min(fellLane(en,vec2(1148.9,-477.),vec2(1141.3,-497.2)),
                       fellLane(en,vec2(1141.3,-497.2),vec2(1117.1,-554.2))),
                   min(fellLane(en,vec2(1117.1,-554.2),vec2(1115.1,-568.7)),
                       fellLane(en,vec2(1115.1,-568.7),vec2(1120.4,-583.8))));
    path=min(path,fellLane(q,vec2(-11.043,9.575),vec2(-11.743,-3.914)));
    float track=1.-smoothstep(.163,.32,abs(path-.876));
    float yard=min(length(max(vec2(0.),abs(q+vec2(10.315,-.998))-vec2(2.391,4.445))),
                   length(max(vec2(0.),abs(q+vec2(7.3,5.81))-vec2(1.817,2.241))));
    float stone=clamp(.53*grit+.437*fracture+.511*jointDetail+.354*grain,-.319,.411);
    float chips=noise(24.812*q)+.274*noise(8.21*q)-.691;
    float apron=smoothstep(-487.,-479.,en.y);
    float gravel=1.-smoothstep(1.28,1.844,min(path-.97*apron,yard+.144)+.33*chips+.36*stone);
    vec3 aggregate=mix(vec3(.327,.334,.343),vec3(.385,.356,.302),
      1.-smoothstep(.071,1.824,yard));
    aggregate*=clamp(.972+stone+.293*chips+.148*track,.418,1.731);
    albedo=mix(albedo,aggregate,gravel);
    n=normalize(mix(n,norm+vec3(.15*chips,0.,.19*stone),.67*gravel));
    float wall=length(max(vec2(0.),abs(q)-vec2(5.71,4.7)));
    wall=min(wall,length(max(vec2(0.),abs(q+vec2(7.724,10.354))-vec2(7.,1.737))));
    wall=min(wall,length(max(vec2(0.),abs(q+vec2(12.062,6.182))-vec2(2.621,2.493))));
    cavity*=.349+.319*smoothstep(.0,.47,wall)+.332*smoothstep(.41,3.39,wall);
  }
${halsabolLight}
  vec3 diffuse=pastureTint(pow(max(albedo,vec3(.018)),vec3(2.17)));
  ${footLight}
  #ifdef HAYFIELD
  diffuse*=localLight;
  #endif
  vec3 lit=surface(diffuse,n,shadow)*cavity;
  if(autumn>.001&&en.y>269.&&en.y<372.&&en.x> -119.&&en.x<10.){
    // Dormant grass between Route 54 and the Hálsaból access lane.
    // Fade from the mapped Route 54 centreline into the low grassy shoulder.
    float route=286.7-.307*(en.x+41.1)+.047*max(0.,-41.1-en.x);
    float shoulder=en.y-route;
    float meadow=smoothstep(4.,11.,shoulder)*(1.-smoothstep(15.,60.,shoulder));
    meadow*=smoothstep(-119.,-21.,en.x)*(1.-smoothstep(-4.,10.,en.x));
    meadow*=1.-smoothstep(331.,372.,en.y);
    float straw=smoothstep(.016,.063,albedo.g-albedo.b)*smoothstep(.67,.94,up);
    float shade=.0085/(.005+max(0.,lit.g));
    shade*=1.-.73*smoothstep(.005,.018,lit.g);
    lit*=1.+vec3(4.11,2.44,3.83)*autumn*meadow*straw*shade*(1.-topPath);
  }
  if(apronEast>.001&&july>.001){
    // Long low summer rays miss the eastern wall. Keep the simulated
    // occlusion, with indirect light from the open bay and tawny scree.
    float window=sunlight(pos);
    float direct=max(0.,dot(n,sunDir))*shadow*window;
    float front=max(0.,dot(n,vec3(-.711,.641,-.25)));
    float opening=(.467+.533*front)*(.863+.137*window);
    float scatter=(1.-.782*direct)*opening*(.659+.341*max(0.,n.y));
    float slope=1.-smoothstep(97.,186.,pos.y);
    float toe=1.-smoothstep(984.,1247.,en.y);
    float high=smoothstep(157.,231.,pos.y);
    float flicker=.049*(fieldScale-.49)+.067*grain;
    scatter*=.911+.163*slope+.129*toe+.173*high+flicker;
    lit+=cavity*diffuse*vec3(1.201,1.043,1.031)*scatter*july*apronEast;
  }
  ${footDusk}
  #ifdef BANK_GRID
  // A narrow rim of silt catches the sky above the moving water.
  // Break up the damp band in metres, continuous across terrain tiles.
  bool basin=en.x>13.5&&en.x<39.&&en.y> -24.&&en.y<8.;
  bool lowerEdge=en.x>73.&&en.x<84.&&en.y>2.5&&en.y<13.;
  if(basin||lowerEdge){
    float row=basin?inletLevel(en.x,riverStage):shingleLevel(en,riverStage);
    float zone=basin?smoothstep(13.5,16.,en.x)*(1.-smoothstep(35.,39.,en.x)):
      smoothstep(73.,75.5,en.x)*(1.-smoothstep(81.,84.,en.x));
    zone*=basin?smoothstep(-24.,-21.,en.y)*(1.-smoothstep(6.,8.,en.y)):
      smoothstep(2.5,4.5,en.y)*(1.-smoothstep(11.3,13.,en.y));
    float dirt=noise(en*5.41+.33*fracture);
    float chips=noise(en*64.2+.62*dirt);
    float band=pos.y-row+.105*(dirt-.49)+.052*(chips-.48);
    float wet=zone*(1.-smoothstep(.016,.158,band));
    float film=zone*(1.-smoothstep(.009,.054,band+.017*sin(seconds*3.24+3.57*en.x+2.91*en.y)));
    vec3 ray=(pos-cameraPosition)/max(dist,.001);
    float sheen=pow(1.-clamp(dot(n,-ray),.0,1.),4.);
    lit=mix(lit,lit*vec3(.41,.434,.484)*(.82+.36*chips),wet);
    if(basin&&en.y< -8.7){
      float bar=beachWidth(en)*(1.-smoothstep(.076,.198,band+.064*(dirt-.53)));
      float sheenWet=max(wet,1.-smoothstep(.033,.102,pos.y-row));
      lit=mix(lit,gravelLight(riverStones,basalt,en,ray,sheenWet),bar);
      film*=1.-bar;
    }
    lit+=mist(reflect(ray,n))*film*(.016+.066*sheen)*(.59+.77*chips);
    if(lowerEdge&&riverStage>1.5){
      float wash=washFootprint(en)*(1.-smoothstep(.033,.118,pos.y-row+.057*(chips-.44)));
      lit=mix(lit,washSoil(en,ray),wash);
    }
  }
  // In summer daylight the turf by the upper pool is as bright as the
  // slope across the stream (#32, #76, #99). Correct the dark patch of
  // mapped grass, tapering above the wet fringe and off the bare track.
  float grassDay=lightMix.x*(1.-autumn)*(1.-harvest)*(1.-july);
  if(grassDay>.001&&abs(en.x-28.9)<6.1&&en.y> -7.65&&en.y< -1.1){
    float east=en.x-28.9;
    vec2 cap=vec2(max(abs(east)-2.85,0.)/3.25,(en.y+4.65-.122*east)/2.75);
    float crown=1.-smoothstep(.22,1.,dot(cap,cap));
    // Inland limit of the raised roots in shore.json. The darker
    // western part meets their shade sooner than the pale east end.
    float rimN=-7.22+.91*smoothstep(26.66,28.8,en.x)+.71*smoothstep(29.5,32.6,en.x)
               +.64*max(en.x-32.53,0.)+.96*(1.-smoothstep(23.5,26.,en.x));
    float inside=en.y-rimN;
    float toe=.06+.53*(1.-smoothstep(26.,30.,en.x));
    float edge=smoothstep(-.41,-.05,inside)*mix(toe,1.,smoothstep(.02,1.4,inside));
    float live=smoothstep(.067,.219,bankMap.g-bankMap.b)*smoothstep(-.043,.017,bankMap.g-bankMap.r);
    float shoots=live*mapped*smoothstep(.68,.954,up)*(1.-.66*smoothstep(.42,.575,bankMap.g));
    float fill=.091/max(.091,dot(lit,vec3(.213,.715,.072)));
    lit*=1.+vec3(1.38,1.07,.09)*grassDay*crown*edge*shoots*fill*smoothstep(10.54,10.79,pos.y);
  }
  // The 0.5 m terrain is exposed between basalt faces only in tiny
  // crevices. Apply the same shelter as on the wet basalt below.
  if(pos.x> -5.4&&pos.x<1.&&pos.z< -8.5&&pos.z> -18.6&&pos.y<16.4){
    float reveal=smoothstep(8.5,11.,-pos.z)*(1.-smoothstep(3.51,5.4,-pos.x));
    reveal*=smoothstep(-1.,1.,-pos.x)*smoothstep(-18.6,-15.85,pos.z);
    float cap=reveal*(1.-smoothstep(11.76,15.38,pos.y+.32*grain));
    lit=mix(lit,lit*vec3(.028,.031,.037)*(.51+.76*bedFace.r),cap);
  }
  #endif
  #ifdef MYRARHYRNA
  // The steep east-facing terraces receive diffuse daylight from the
  // open bay. Reduce the fill when a break in the clouds illuminates them.
  float daylight=lightMix.x*(1.-.84*harvest)*(1.-autumn);
  float direct=sunlight(pos)*max(0.,dot(n,sunDir))*shadow;
  float openBay=.66+.37*max(0.,dot(n,vec3(-.698,.677,.234)));
  float fill=daylight*(1.-smoothstep(.04,.76,direct))*westArea*openBay;
  lit+=cavity*diffuse*vec3(.327,.308,.286)*fill*(.15+.85*oblique);
  #endif
  if(july>.001&&pos.x>483.&&pos.y>13.){
    // On the western wall the diffuse contribution changes most at
    // breaks of slope. Project fine and broad penumbra variation into
    // the same moving sun plane as the cloud and its ground shadow.
    vec2 low=.001*(pos.xz-pos.y*vec2(3.063,.447))+julyWind();
    float drift=noise(4.7*low)-.5;
    float gap=noise(9.78*low+vec2(.843,17.17))-.5;
    float opening=dot(norm,vec3(-.521,.804,.083));
    float edge=low.y+.23*drift+.17*gap;
    float taper=1.-smoothstep(.217,.976,edge);
    float coast=smoothstep(-1.71,-.539,edge+.316*drift);
    float cliff=1.-smoothstep(.715,.958,norm.y);
    float lift=pos.y+68.*drift+37.*gap+52.*cliff;
    float wall=smoothstep(29.,193.,lift)*smoothstep(483.,982.,pos.x);
    wall=mix(wall,smoothstep(36.,138.,lift),smoothstep(873.,1150.,pos.x)*smoothstep(-.468,.03,low.y));
    float spill=smoothstep(79.,502.,pos.y+74.*gap)*(1.-smoothstep(.11,1.19,edge));
    float brokenFront=1.-smoothstep(.581,.966,norm.y);
    wall*=mix(.91+.09*brokenFront,1.,spill);
    float shadowSide=1.-smoothstep(1.03,1.765,low.x+.146*drift);
    float shade=july*wall*taper*mix(.73,1.,coast)*mix(.867,1.,shadowSide);
    shade*=clamp(.956+.097*cliff-.181*(opening-.68)+.123*gap,.805,1.);
    float shoulder=smoothstep(-1.03,-.515,low.y)*(1.-smoothstep(.381,.803,low.y));
    shade*=1.-.098*shoulder*(1.-smoothstep(.27,.793,cliff))*smoothstep(.052,.389,low.x);
    float rear=1.-smoothstep(-1.526,-.568,low.y);
    float saddle=(1.-smoothstep(.012,.427,edge))*smoothstep(-1.447,-.964,edge);
    float litSlope=smoothstep(.14,.57,opening)*smoothstep(.23,.89,norm.y);
    shade*=1.-.752*rear-.074*saddle*litSlope;
    shade*=.808+.161*smoothstep(.29,.92,low.y);
    float gleam=1.-smoothstep(179.,331.,pos.y+47.*drift);
    float valley=smoothstep(-.869,-.365,edge);
    float lowWall=smoothstep(28.,72.,pos.y+24.*drift+8.*gap);
    lowWall*=smoothstep(622.,857.,pos.x)*(1.-smoothstep(1.06,1.82,edge));
    float darkFront=valley*lowWall;
    shade=mix(shade,max(shade,july*(.948+.043*cliff)),darkFront*(.33+.67*gleam));
    float spire=july*smoothstep(549.,830.,pos.x)*(1.-smoothstep(-.979,-.417,edge));
    spire*=smoothstep(67.,164.,pos.y)*(1.-smoothstep(541.,700.,pos.y));
    float apron=smoothstep(-1.49,-.943,edge)*(1.-smoothstep(-.631,-.329,edge));
    shade*=1.-.426*apron*gleam;
    lit*=mix(vec3(1.),vec3(.083,.126,.266),shade);
    lit+=vec3(.009,.013,.021)*spire*(.55+.43*cliff+.39*drift);
  }
  if(july>.001&&pos.z< -360.&&pos.x<1440.){
    // Southern glen, below the broken snowfields. Reduce the bounce
    // on the north-facing grassy slopes while retaining sky scatter.
    float bowl=smoothstep(366.,532.,-pos.z)*(1.-smoothstep(1370.,2490.,-pos.z));
    bowl*=smoothstep(-1498.,-1210.,pos.x)*(1.-smoothstep(649.,1440.,pos.x));
    float grassShadow=bowl*(1.-smoothstep(165.,410.,pos.y));
    float lee=1.-smoothstep(.312,.926,max(.0,dot(norm,sunDir)));
    float fleck=noise(.024*pos.xz+.42*julyWind())-.5;
    float shade=grassShadow*clamp(.76+.18*lee+.153*fleck,.53,1.);
    float openSlope=smoothstep(-1171.,-679.,pos.x+48.*fleck);
    openSlope*=smoothstep(-964.,-592.,pos.z+73.*fleck);
    float gap=smoothstep(-562.,-458.,pos.z+18.*fleck);
    gap*=smoothstep(-1254.,-1026.,pos.x+21.*fleck);
    shade*=1.-.368*openSlope-.183*gap;
    lit*=mix(vec3(1.),vec3(.185,.164,.134),july*shade);
  }
  if(july>.001&&snowTrace.y>.001){
    // White firn keeps its own diffuse response in the shaded gullies.
    float soft=max(.0,dot(n,normalize(vec3(.324,.511,.741))));
    float diffuse=.197+.263*max(.0,norm.y)+.205*soft+.318*max(.0,dot(n,sunDir))*sunlight(pos);
    float wind=fbm(.0064*pos.xz+vec2(.003,.005)*pos.y)-.49;
    diffuse+=.246*wind+.182*fold+.105*windRow;
    float grainSnow=.07*grain+.035*grit+.09*fracture;
    vec3 white=vec3(.914,.969,1.)*max(.14,diffuse+grainSnow);
    float pure=clamp(.91+.108*noise(.157*pos.xz+.19*pos.y)+.12*grainSnow,.73,1.);
    lit=mix(lit,white,july*westernIce*pure);
  }
  float tide=inlet*(1.-smoothstep(.005,.135,pos.y+.019*sin(seconds*.47+pos.x*.63+pos.z)));
  float reflectance=pow(1.-clamp(normalize(cameraPosition-pos).y,.0,1.),3.);
  lit+=mist(reflect(normalize(pos-cameraPosition),n))*tide*(.04+.29*reflectance);
  return lit*shipShadow(pos,craft,flying)*vis.z;
}
`
export const landFragment='#define SOUTH_DUSK\n'+rock+sideLight+`
#if !defined(MYRARHYRNA) && !defined(KIRKJUFELL_NORTH) && !defined(SUMMIT_DETAIL)
${yardLight}
#endif
void main(){
  if(cameraPosition.y<0. && p.y<0.) discard;
  vec3 ray=p-cameraPosition;float dist=length(ray);ray/=dist;
  vec3 col=atmoRock(p,normalize(N),dist);
  #if !defined(MYRARHYRNA) && !defined(KIRKJUFELL_NORTH) && !defined(SUMMIT_DETAIL)
  col=yardSurface(col,p);
  ${footDrive}
  #endif
  gl_FragColor=vec4(eastSunset(air(col,ray,dist),p,dist),1.);
  #include <colorspace_fragment>
}`
