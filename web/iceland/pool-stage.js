// Heights relative to the ordinary-flow channel survey. #32 shows a
// broad dry gravel tongue. #99/100 show only the tips of the stones,
// while #135 and #137 cover both the tongue and the lower shelf. There
// is no simultaneous gauge. Preserve both ordinary-flow gradients
// and ease the inferred backwater out downstream of the shallow bars.
import {MathUtils} from 'three'

const upper=[-.023,0,.123],lower=[0,0,.38]
export const poolRise=(stage,downstream=false)=>(downstream?lower:upper)[stage]??0
export const plungeLevel=(stage,downstream=false)=>(downstream?2.29:10.86)+poolRise(stage,downstream)
// At a walking eye the old ribbon stopped in mid-air between the
// boulders on the upper pool's south bank. Carry its outer rows into
// the rising ground. Leave the measured upstream gravel bar undisturbed.
export function upperBank(e,north){
  const {smoothstep:s}=MathUtils
  return north?1.51*s(e,26.8,28.7)*(1-s(e,33.6,35.7))
    :3.42*s(e,14.8,17.29)*(1-s(e,35.7,38.2))
}
// #137 places the line of white water on the triangular rock near
// H2.63. Keep the mean a little lower for the moving layer of foam.
// A 12 cm backwater over 6.2 m still falls towards the river mouth.
const shingleHead=.12
// The stony drawdown zone in #32 and #99 continues into the wet bed.
// Evaluate it in the same coordinates on the ground and in the shallows.
export const inletGrit=`
// The tan patch north of the foreground block in #137 continues under
// the last few centimetres of water. The shoreline is not a lithology
// boundary. Both shaders use this narrow strip in metric coordinates.
float washFootprint(vec2 en){
  return smoothstep(77.88,78.36,en.x)*(1.-smoothstep(80.19,80.91,en.x))*
    smoothstep(8.48,9.09,en.y)*(1.-smoothstep(11.21,11.83,en.y));
}
vec3 washSoil(vec2 en,vec3 ray){
  float peat=noise(3.8*en);
  float grit=noise(41.4*en+.4*peat);
  // Eroded streaks and small hollows continue across the waterline.
  // Keep the drying crests rough and the hollows dark and reflective.
  vec2 bed=vec2(en.x+.21*en.y,en.y-.21*en.x);
  float braid=noise(bed*vec2(2.2,13.4)+.52*peat);
  float grooves=noise(bed*vec2(5.6,36.8)+.96*braid);
  float glaze=smoothstep(.41,.78,.68*braid+.32*grooves+.33*(peat-.5));
  float light=(.64+.73*peat+.51*(grit-.5)+.53*(grooves-.5))*(1.-.32*glaze);
  vec3 dirt=incidentLight(p,.74,.57)*mix(vec3(.094,.062,.037),vec3(.072,.057,.047),braid)*light;
  vec3 sheen=mist(vec3(ray.x,-ray.y,ray.z));
  float fresnel=pow(1.-min(1.,abs(ray.y)),4.);
  return dirt+sheen*(.026+.106*fresnel)*(.42+.61*grit+1.38*glaze);
}
float beachWidth(vec2 en){
  return smoothstep(14.7,17.4,en.x)*(1.-smoothstep(33.,38.2,en.x))
    *smoothstep(-23.1,-21.,en.y)*(1.-smoothstep(-11.9,-8.7,en.y));
}
vec2 shoalVein(vec2 en){
  return vec2(noise(en*.92),noise(en*.87+81.7));
}
vec3 gravelLight(sampler2D stones,sampler2D rockMap,vec2 en,vec3 ray,float wet){
  vec2 vein=shoalVein(en);
  vec4 grit=texture2D(stones,en/7.2+.047*vein);
  vec2 tangent=grit.rg*2.-1.;
  vec3 bedN=vec3(tangent.x,sqrt(max(.02,1.-dot(tangent,tangent))),tangent.y);
  float pebbles=(.66+.74*max(.0,dot(bedN,sunDir)))*grit.b*grit.b;
  vec3 mineral=mix(vec3(.81,.86,.89),vec3(1.14,.91,.69),grit.w);
  vec3 gravel=texture2D(rockMap,en*.261+.019*vein).rgb;
  float chips=noise(en*64.2+.62*vein.x);
  vec3 stone=pebbles*mineral*(.47+1.39*gravel+.26*vein.x)*(.84+.32*chips);
  vec3 sun=incidentLight(p,.68,.69);
  vec3 filmN=normalize(mix(vec3(.0,1.,.0),bedN,.28));
  float glint=pow(1.-clamp(dot(filmN,-ray),.0,1.),4.);
  vec3 sky=mist(reflect(ray,filmN))*(.021+.089*glint)*(.71+.58*chips);
  return stone*sun*mix(vec3(1.59),vec3(.726,.79,.84),wet)+sky*wet;
}
`
function roll(e,n){
  const {smoothstep:s}=MathUtils
  return shingleHead*MathUtils.clamp((e-72)/6.2,0,1)*s(n,3.9,8.18)*(1-s(n,10.7,16.9))
}
// Nominal waterlines in the two strips exposed to the footpaths.
// Include the measured channel gradient as well as the stage offset.
// The moving capillary fringe is shaded on both the bank and its stones.
export const bankDatum=`
float shingleLevel(vec2 en,float flow){
  float e=en.x,n=en.y;
  float slope=smoothstep(65.,72.,e);
  float r=clamp((e-72.)/8.,0.,1.);
  float base=2.29-.19*slope-.5*r-.14857143*max(0.,e-80.);
  if(flow<1.5)return base;
  float shoal=${shingleHead}*clamp((e-72.)/6.2,0.,1.)*smoothstep(3.9,8.18,n)*(1.-smoothstep(10.7,16.9,n));
  float head=${lower[2]}+.143*slope+.323*r+shoal;
  float crossSlope=1.-.88*smoothstep(10.,26.,n)*smoothstep(63.,72.,e);
  return base+head*(1.-smoothstep(80.,93.4,e))*crossSlope;
}
float inletLevel(float e,float flow){
  float base=mix(10.85,10.6,clamp((e-17.)/6.,0.,1.));
  base-=.18*clamp((e-23.)/8.,0.,1.)+.32*clamp((e-31.)/8.,0.,1.);
  float rise=flow<.5?${upper[0]}:flow>1.5?${upper[2]}:0.;
  float tail=flow<.5?-.084:flow>1.5?.123:0.;
  return (e<17.?10.86:base)+rise*(1.-smoothstep(18.6,30.4,e))+tail*smoothstep(26.84,32.3,e);
}
`
// Extra reach measured from the outer row of the survey ribbon. Bury
// the edge under the bank even where water overtops a gravel bar. The
// upstream notch on the south side is open even at ordinary flow.
export function bankExtension(e,stage,north){
  const {smoothstep:s}=MathUtils
  if(north)return stage===2?2.36*s(e,65,68.4)*(1-s(e,90,96)):0
  const inlet=s(e,62.3,64.6)*(1-s(e,68.4,71))
  if(stage!==2)return 1.7*inlet
  return 3.35*inlet+3.11*s(e,72,75)*(1-s(e,78.7,81.3))
}
export function reachRise(e,stage,downstream,n=0){
  const {smoothstep}=MathUtils
  if(downstream){
    if(stage!==2)return poolRise(stage,true)
    // On the downstream view (#137) only the crest of the large
    // oblique block near E76 is exposed, with water behind it. Flatten
    // the flood profile across the long bed slope (E65–80), leaving a
    // small drop towards the outlet. The central jet is upstream of it.
    const r=MathUtils.clamp((e-72)/8,0,1)
    const tail=.143*smoothstep(e,65,72)+.323*r+roll(e,n)
    // The outlet curves NE. A single level across an E/W station
    // left the water suspended over the broad gravel bank to the north.
    const cross=1-.88*smoothstep(n,10,26)*smoothstep(e,63,72)
    return (poolRise(stage,true)+tail)*(1-smoothstep(e,80,93.4))*cross
  }
  return poolRise(stage)*(1-smoothstep(e,18.6,30.4))
}
