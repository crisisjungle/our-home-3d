// Overcast light and low, broken cloud seen on 5 May 2023 (#135/137).
// The photographs constrain the visible contrast, not actual visibility,
// wind or ceiling. Both the main and reflected eyes sample the same air.
// West, up, north. NOAA solar ephemeris at 64.925 N, 23.31 W on
// 5 May at 14:03 UTC, assuming the camera clock shows local time.
export const maySun=[.139,.653,-.744]
export const springAir=`
// Wet basalt absorbs more light on the banks below the exposed rim.
// Share the same material response between the wall and its splats.
float springBasalt(vec3 at,vec3 normal){
  float rim=mix(19.6,9.05,smoothstep(32.,48.,-at.x));
  float reach=smoothstep(1.,7.,rim-at.y);
  float face=1.-smoothstep(.09,.92,normal.y);
  return 1.-spring*(.16+.35*reach)*(.47+.53*face);
}
vec3 springHorizon(vec3 ray){
  float forward=pow(max(0.,dot(ray,sunDir)),4.);
  return vec3(.826,.805,.794)+vec3(.167,.141,.124)*forward;
}
vec3 acrossMist(vec3 col,vec3 ray,float dist){
  if(spring<.001)return col;
  // Integrate a shallow coastal layer and a denser layer on the slopes.
  // Intersect along the ray, not at the endpoint. Looking along a ridge
  // or passing under it therefore gives a different extinction distance.
  vec3 stepRay=ray*min(dist,13000.);
  vec3 centre=cameraPosition+stepRay*.5;
  vec2 weather=centre.xz-vec2(4.9,-1.27)*seconds;
  float grain0=noise(weather*.00128);
  float grain1=noise(weather*.00493+vec2(.83,1.17)*grain0);
  float relief=96.*(grain0-.5)+55.*(grain1-.5);
  float mean=0.;
  for(int i=0;i<3;i++){
    float z=centre.y+stepRay.y*((float(i)-1.)*.3333333)+relief;
    mean+=smoothstep(61.,345.,z);
  }
  float optical=dist*(.000176+.000176*mean)*(.74+.41*grain0+.11*grain1);
  float fog=1.-exp(-optical);
  vec3 haze=springHorizon(ray)*mix(vec3(.884,.881,.874),vec3(.969,.969,.973),smoothstep(2600.,5600.,dist));
  return mix(col,haze,spring*fog);
}
`
export const springSky=`
vec3 overcast(vec3 ray){
  // Project both scales over the actual north-facing landscape. Their
  // different velocities keep the cloud edges changing in flight.
  vec2 eye=cameraPosition.xz;
  float base=max(60.,2320.-cameraPosition.y);
  float lift=max(.0,ray.y);
  vec2 wind=vec2(675.*sin(seconds*.0073),-475.*sin(seconds*.0054));
  vec2 hit=ray.xz*base+(eye-wind)*lift;
  vec3 upper=skymap(marineSky,normalize(vec3(hit.x,2320.*lift,hit.y)),.371);
  float light=dot(upper,vec3(.266,.636,.098))/7.;
  vec2 dir=ray.xz/sqrt(ray.y*ray.y+.013);
  vec2 front=(eye+dir*base-vec2(4.9,-1.27)*seconds)*.00036;
  float broad=fbm(front*vec2(1.24,2.39));
  float gauze=fbm(4.87*front+1.68*broad);
  float shade=smoothstep(.19,.85,.61*broad+.39*gauze);
  float lightness=.267+1.08*light+.56*(.51-shade);
  vec3 clouds=vec3(.979,.971,1.014)*lightness;
  float sun=pow(max(0.,dot(sunDir,ray)),8.);
  clouds+=vec3(.48,.392,.312)*sun*(1.-.81*shade);
  return mix(springHorizon(ray),clouds,smoothstep(-.006,.114,ray.y));
}
`
