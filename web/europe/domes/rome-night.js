// Approximate photometric falloff, local to each church. d2_4 shows cool
// cross-light on the square tower and the lower drum of Loreto. The light
// on Nome is warmer at street level. The three night aerials of Navona
// show pools along the giant order and the drum under a much darker cap.
// They establish placement and relative warmth, not calibrated illuminance.
const falloff=`
float pool(float t) {
  float s = 1.0 / (1.0 + t * t);
  return s * s;
}
float rangeLight(float y, float start, float end, float edge) {
  return smoothstep(start - edge, start, y) * (1.0 - smoothstep(end, end + edge, y));
}
`

export const navonaWash=falloff+`
vec3 facadeWash(vec3 p, vec3 f) {
  float x=p.x, y=p.y, z=abs(p.z);
  float front=1.0-smoothstep(1.3, 8.2, x);
  float angle=.58+.42*f.x;
  float columns=.75+.71*pool((z-4.5)*.31)+.61*pool((z-12.4)*.3)+.37*pool((z-18.7)*.4);
  float portico=front*angle*columns*rangeLight(y, 2.4, 19.4, 5.1);
  float towers=pool((z-17.47)*.173)*rangeLight(y,24.4,40.5,5.)*pool((x-1.6)*.128);
  float ring=pool((length(vec2(x-16.02,z))-12.)*.264)*rangeLight(y,24.6,35.,4.5);
  float cap=pool((length(vec2(x-16.02,z))-2.42)*.34)*rangeLight(y,55.1,59.6,2.45);
  float vault=.26*pool((x-10.)*.147)*pool((z-6.4)*.19)*rangeLight(y,39.,48.,4.);
  return vec3(.06,.046,.03)+vec3(1.,.668,.292) *
    (1.054*portico+.376*towers+.591*ring+.843*cap+.761*vault)*(.47+.53*(1.-f.y));
}
`

export const loretoWash=falloff+`
vec3 facadeWash(vec3 p, vec3 f) {
  float x=p.x, y=p.y, z=p.z;
  float side=1.-smoothstep(-9.65,-6.2,z);
  float front=1.-smoothstep(1.7,5.4,x);
  float wall=rangeLight(y,2.6,18.5,5.)*(.31+.66*side+.47*front);
  float aisle=pool((x-15.74)*.185)+.91*pool((x-3.46)*.166);
  float belfry=pool((x-21.43)*.214)*rangeLight(y,14.,21.7,3.);
  float lantern=rangeLight(y,30.6,37.8,2.9);
  float metal=rangeLight(y,21.8,28.3,3.);
  vec3 plaster=vec3(.731,.682,.853)*(wall*(.76+.53*aisle)+.71*belfry);
  vec3 roof=vec3(.508,.531,.647)*(.42*metal+.777*lantern);
  return vec3(.091,.074,.065)+(plaster+roof)*(.36+.64*(1.-f.y));
}
`

export const nomeWash=falloff+`
vec3 facadeWash(vec3 p, vec3 f) {
  float x=p.x, y=p.y, z=p.z;
  float side=1.-smoothstep(-9.55,-4.66,z);
  float front=1.-smoothstep(1.2,8.117,x);
  float foot=pool((y-4.06)*.109)*(.52+.81*side+.91*front);
  float corner=pool((x-3.34)*.26)*pool((z+9.07)*.282)*pool((y-3.26)*.141);
  float drum=rangeLight(y,15.4,23.1,4.4)*(.33+.39*side+.38*front);
  float arch=rangeLight(y,40.4,45.9,2.6);
  return vec3(.068,.055,.044)+(.47+.53*(1.-f.y))*
    (vec3(1.,.602,.248)*(foot+2.79*corner)+vec3(.9,.824,.751)*(.65*drum+.34*arch));
}
`
