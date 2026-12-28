// Local bronze floodlight response. Juandev's winter dusk photograph
// shows the cloak lit much more strongly than the recessed faculties.
// The eight in-ground lenses are visible on the tower photograph.
// Keeping the light field local avoids eight scene-wide shadow passes.
const profile = `
  varying vec3 casting;
  uniform float lampPhase;
`
const projection = `
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    casting = (instanceMatrix * vec4(position, 1.)).xyz;
  #else
    casting = position;
  #endif
`
const response = `
  float y = casting.y;
  vec2 p = casting.xz;
  float r = length(p);
  vec3 objNormal = inverseTransformDirection(normal, viewMatrix);
  vec3 N = vec3(.97672*objNormal.x+.21452*objNormal.z,
                objNormal.y,.97672*objNormal.z-.21452*objNormal.x);
  vec3 albedo = diffuseColor.rgb;
  float Y = dot(albedo,vec3(.24,.675,.085));
  float bronze = smoothstep(1.,1.058,y);
  vec3 sky = vec3(.068,.104,.154);
  vec3 warm = vec3(1.,.799,.555);
  vec3 wash = vec3(0.);
  if (lampPhase>.001) {
    // Overlap the four primary and four corner beams. They graze
    // the bevel of the step and leave the undersides of the seats dark.
    float bright = 0.;
    float stone = 0.;
    for (int i=0; i<8; i++) {
      float a = float(i)*.7853981634;
      vec2 source = vec2(sin(a),cos(a)) * (2.914 + .229*mod(float(i),2.));
      vec3 toLamp = vec3(source.x-p.x,.212-y,source.y-p.y);
      float d2 = max(dot(toLamp,toLamp),.004);
      vec3 dir = toLamp*inversesqrt(d2);
      float front = max(dot(N,dir),0.);
      float spot = dot(dir,normalize(vec3(source.x,-6.76,source.y)));
      float beam = smoothstep(.86,.987,spot);
      bright += front * beam;
      if(y<1.12) stone += (.042+.386*front)/(.19+d2);
    }
    float king = smoothstep(5.46,6.27,y);
    float gold = smoothstep(.045,.29,albedo.r-albedo.b);
    float facing = .24+.76*max(0.,N.z*.79-.61*N.y);
    float fold = .45+.55*smoothstep(-.4,.16,p.y);
    float engraving = smoothstep(4.39,4.71,y)*(1.-smoothstep(5.14,5.31,y));
    vec3 pale = mix(albedo,vec3(Y),.79);
    vec3 base = mix(sky*1.35,vec3(.18,.159,.121),smoothstep(3.62,4.26,y));
    wash += bronze * (base*albedo+mix(vec3(.177,.238,.314),warm,engraving)*albedo*bright*.57);
    wash += king * fold * warm * pale * (bright*.911+1.672*facing);
    wash += engraving * (warm*.335+gold*.548) * albedo;
    wash += (1.-bronze) * albedo * (vec3(.202,.214,.266) + warm*stone*.581);
    if(r>3.1 && y>.478) wash *= .39;
    wash /= 1.+max(0.,max(wash.r,wash.g)-.536)*1.093;
  }
  // Retain the shadows recorded on the original bronze, lifting only
  // the blue skylight in the niches and the bevels facing a lens.
  vec3 skyFill = bronze * (1.-lampPhase) * albedo * vec3(.101,.145,.173);
  outgoingLight += lampPhase*wash + skyFill;
  #include <opaque_fragment>
`
const street = `
  vec2 corner = abs(casting.xz);
  float edge = max(max(corner.x,corner.y)-3.65552,(corner.x+corner.y-5.53935)*.70710678);
  diffuseColor.a *= 1.-smoothstep(.073,1.013,edge);
  outgoingLight = .544*outgoingLight + mix(vec3(.42,.466,.502),vec3(.046,.07,.116),lampPhase)*diffuseColor.rgb;
  #include <opaque_fragment>
`

export function lighting(materials){
  const night={value:0}
  for(const [key,m] of Object.entries(materials)){
    if(key==='light')continue
    m.customProgramCacheKey=()=>key==='street'?'charles-paving':'charles-casting'
    m.onBeforeCompile=shader=>{
      shader.uniforms.lampPhase=night
      shader.vertexShader=profile+shader.vertexShader.replace('#include <begin_vertex>',projection)
      shader.fragmentShader=profile+shader.fragmentShader.replace('#include <opaque_fragment>',key==='street'?street:response)
    }
  }
  return night
}
