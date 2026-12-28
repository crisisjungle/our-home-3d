// Two high warm floods over the balcony and greenish return light in
// the porch are visible in Dennis G. Jarvis's and Dezidor's night views.
const common=`varying vec3 svLocal;
uniform float svDusk;
`
const coordinates=`#include <begin_vertex>
  #ifdef USE_INSTANCING
    svLocal=(instanceMatrix*vec4(position,1.)).xyz;
  #else
    svLocal=position;
  #endif
`
const illuminate=`
  vec3 p=svLocal;
  float y=p.y;
  vec3 albedo=diffuseColor.rgb;
  vec3 N=inverseTransformDirection(normal,viewMatrix);
  float west=max(0.,-.9999*N.x-.0129*N.z);
  float down=max(0.,-N.y);
  float recess=(1.-smoothstep(2.0,3.92,p.z))*(1.-smoothstep(16.8,18.36,y));
  float tomb=smoothstep(11.,16.72,y);
  if (p.z>-.6) {
    outgoingLight*=mix(1.,.658-.18*tomb,recess);
    outgoingLight+=(1.-svDusk)*albedo*vec3(.114,.098,.066)*(.38+.62*west);
    if (svDusk>.001) {
      vec3 gold=vec3(1.,.715,.373);
      vec3 amber=vec3(1.,.603,.295);
      float edge=abs(p.x);
      float beam=exp(-.018*edge*edge-.046*(y-24.51)*(y-24.51));
      float lower=.35+.65*exp(-.011*(y-13.)*(y-13.));
      float light=1.-smoothstep(1.63,4.25,p.z);
      float wash=.36+.64*west+.351*down;
      float balustrade=smoothstep(17.3,20.02,y);
      float upper=smoothstep(18.84,21.73,y);
      float peak=smoothstep(24.,29.,y);
      vec3 high=vec3(1.,.84,.613)*(.966*beam+.236+.105*peak);
      vec3 illum=amber*(.599-.254*balustrade)*lower;
      illum+=light*upper*high;
      illum+=.112*gold*balustrade;
      float inner=clamp(1.-abs(edge-5.59)/1.84,0.,1.);
      illum+=recess*vec3(.014,.382,.22)*inner*exp(-.128*(y-10.2)*(y-10.2));
      illum*=1.-recess*(.317+.367*tomb);
      vec3 localWash=wash*albedo*illum;
      float strength=max(localWash.r,localWash.g);
      localWash/=1.+max(0.,strength-.544)*1.18;
      outgoingLight+=svDusk*localWash;
    }
  }else{
    outgoingLight+=svDusk*albedo*vec3(.08,.114,.163);
  }
  #include <opaque_fragment>
`
export function lighting(materials){
  const phase={value:0}
  for(const m of Object.values(materials)){
    m.customProgramCacheKey=()=> 'salvator-west'
    m.onBeforeCompile=shader=>{
      shader.uniforms.svDusk=phase
      shader.vertexShader=common+shader.vertexShader.replace('#include <begin_vertex>',coordinates)
      shader.fragmentShader=common+shader.fragmentShader.replace('#include <opaque_fragment>',illuminate)
    }
  }
  return phase
}
