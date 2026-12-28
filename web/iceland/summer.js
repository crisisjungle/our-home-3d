// The ground mesh, loose rock chips and Gaussian layer share the same
// directional visibility and diffuse response to low summer sunlight.
export const summerVisibility=`
// Samples are north-up in game coordinates. The low-pass channel and the
// four adjacent binary samples share the noise map already bound above.
float julySample(ivec2 cell){
  ivec2 tc=cell/ivec2(3,4);
  ivec2 ij=cell-tc*ivec2(3,4);
  ivec2 pair=ivec2(texelFetch(grain,tc,0).ba*255.+.5);
  int mask=pair.x+(pair.y<<8);
  return float((mask>>(ij.x+3*ij.y))&1);
}
float julyVisibility(vec2 at){
  vec2 grid=at*vec2(768.,1024.)-.5;
  ivec2 p0=ivec2(floor(grid));
  vec2 f=fract(grid);
  float a=mix(julySample(p0),julySample(p0+ivec2(1,0)),f.x);
  float b=mix(julySample(p0+ivec2(0,1)),julySample(p0+ivec2(1,1)),f.x);
  // Filter the upper nibble with the hardware bilinear sampler. The
  // centred four low bits contribute at most 1/32 of the low-pass term.
  float farVis=clamp((texture2D(grain,at).a*255.-7.5)/240.,.0,1.);
  return mix(mix(a,b,f.y),farVis,.148+.793*smoothstep(.72,3.5,length(fwidth(grid))));
}
`

export const summerSurface=`
  if(july>.001){
    float shoot=smoothstep(.009,.067,min(albedo.g,albedo.r)-albedo.b);
    float meadow=shoot*smoothstep(.21,.74,norm.y);
    float cliff=smoothstep(149.,296.,p.y);
    float bench=smoothstep(38.,92.,p.y)*(1.-smoothstep(224.,313.,p.y));
    float rock=1.-smoothstep(.28,.77,norm.y);
    float bounce=(.047+.17*meadow+.089*rock)*(1.-.69*direct);
    float low=smoothstep(132.,251.,p.z)*(1.-smoothstep(30.,89.,p.y));
    float indirect=.426*(1.-smoothstep(.045,.396,direct))*(1.-cliff);
    float y=dot(albedo,vec3(.277,.593,.13));
    vec3 dry=mix(albedo,y*vec3(1.16,1.08,.794),(.072+.136*shoot+.13*meadow));
    dry*=1.+meadow*(vec3(.023,.014,-.041)+low*vec3(.109,.042,-.116));
    // A short grass blade and an exposed ledge have different responses
    // to low direct sun. The grazing contrast follows the local normal.
    dry*=1.-bench*meadow*.269;
    float halfLight=smoothstep(.18,.63,direct);
    float crest=smoothstep(184.,290.,p.y);
    dry*=1.+(.33*halfLight-.135)*rock*crest;
    dry*=mix(vec3(1.),vec3(1.028,.997,.961),.5*meadow+.5*crest);
    dry*=1.+.083*low*meadow;
    dry*=1.-.14*crest*meadow;
    dry*=1.-.23*smoothstep(.056,.226,-norm.x)*crest*(1.-halfLight);
    // A sharply foreshortened joint gets a smaller fraction of skylight.
    float bluff=smoothstep(169.,242.,p.y)*(1.-.42*meadow);
    vec3 tone=dry*irradiance;
    float level=dot(tone,vec3(.267,.593,.14));
    float stepEdge=smoothstep(.34,.69,-norm.z);
    float rim=1.-smoothstep(.07,.281,direct);
    dry*=1.+bluff*(.206*clamp((level-.151)*6.,-1.,1.)-.218*rim*stepEdge);
    dry*=1.-.176*smoothstep(273.,383.,p.y)*rock;
    float wall=smoothstep(126.,182.,p.y)*(1.-smoothstep(269.,330.,p.y));
    dry*=1.+wall*(rock*(.124+.259*halfLight)-.084*meadow);
    dry*=1.+wall*vec3(.041,-.016,-.031)*meadow;
    albedo=mix(albedo,dry,july);
    irradiance+=july*vec3(1.08,1.,.926)*(bounce+indirect);
  }
`

export const summerTurf=`
      if(july>.001){
        // Sample the same turf detail at the point and towards the sun.
        // Dark, worn soil has no standing shoots.
        vec2 offset=vec2(-sunDir.x,sunDir.z)*.076;
        float curl=texture2D(turf,(en+offset)*.48,-.41).g;
        float tuft=texture2D(turf,en*.48,-.41).g;
        float tips=clamp(1.+.72*(tuft-curl)+.31*loose+.32*scatter,.544,1.39);
        albedo*=mix(1.,tips,july*lift*(1.-worn));
      }
`

export const summerSky=`
const vec3 volumeLower=vec3(0.0160,1.1850,-7.1000);
const vec3 volumeUpper=vec3(6.7120,3.1630,4.1100);
// Optical extinction and direct + diffuse source function preintegrated
// from one western bank. A reflected camera travels in the same volume.
uniform highp sampler3D cloudVolume,cloudNoise;
vec3 julyColumn(vec3 sky,vec3 ray,float facing){
  vec3 origin=.001*cameraPosition;
  origin.xz+=julyWind();
  vec3 safe=vec3(greaterThanEqual(ray,vec3(0.)))*2.-1.;
  vec3 inv=safe/max(vec3(.00001),abs(ray));
  vec3 t0=(volumeLower-origin)*inv,t1=(volumeUpper-origin)*inv;
  vec3 low=min(t0,t1),hi=max(t0,t1);
  float start=max(.0,max(low.x,max(low.y,low.z)));
  float end=min(hi.x,min(hi.y,hi.z));
  if(end<=start)return sky;
  float dt=(end-start)/26.;
  vec3 delta=1./(volumeUpper-volumeLower);
  vec3 samplePoint=(origin+ray*(start+dt*.5)-volumeLower)*delta;
  vec3 stepRay=(dt*delta)*ray;
  vec3 drift=vec3(.0004,-.0003,.0003)*seconds;
  // Vary the edge and source term in metres rather than in screen space.
  float layer=clamp((1.824-origin.y)/max(ray.y,.03),start+.225*(end-start),start+.712*(end-start));
  vec3 pivot=origin+ray*layer;
  vec4 grainA=textureLod(cloudNoise,pivot*.384+drift,0.)-.5;
  vec4 grainB=textureLod(cloudNoise,pivot*1.173-.31*drift,0.)-.5;
  float scatter=smoothstep(.048,.226,ray.y);
  vec3 erosion=mix(.25,1.,scatter)*(.047*grainA.xyz+.026*grainB.xyz);
  samplePoint+=delta*erosion;
  float transmission=1.,src=0.;
  for(int j=0;j<26;j++){
    vec2 f=textureLod(cloudVolume,samplePoint,0.).rg;
    if(f.r>.0001){
      float density=f.r*4.47*(1.+.421*grainA.w+.153*grainB.w);
      float amount=1.-exp(-dt*density);
      src+=transmission*amount*clamp(f.g/max(.0001,f.r),0.,1.05);
      transmission*=1.-amount;
      if(transmission<.005)break;
    }
    samplePoint+=stepRay;
  }
  vec3 color=src*vec3(.955,.971,.98)+(1.-transmission)*vec3(.012,.047,.113);
  color+=vec3(.006,.007,.009)*(1.-transmission)*pow(facing,19.);
  color+=(1.-transmission)*(.061*grainA.w+.021*grainB.w)*scatter;
  float rim=pow(facing,16.)*sqrt(max(0.,transmission*(1.-transmission)));
  color+=vec3(.073,.068,.049)*rim;
  // A narrow forward lobe survives only behind thin cloud.
  float optical=smoothstep(.004,.088,transmission);
  sky*=1.-.78*(1.-optical)*pow(facing,533.);
  return sky*transmission+color;
}
vec3 julyWisps(vec3 sky,vec3 ray){
  // A light streak of broken cloud over the offshore side of the summit.
  if(ray.y<.093)return sky;
  vec2 hit=.001*cameraPosition.xz+(.001*(1920.-cameraPosition.y)/ray.y)*ray.xz+julyWind()*.59;
  vec2 p=hit-vec2(.409,6.323);
  vec2 a=vec2(.82*p.x+.47*p.y,-.47*p.x+.82*p.y)/vec2(1.117,.524);
  float d=dot(a,a);
  if(d>4.)return sky;
  float broad=fbm(.0049*seconds+hit*3.31);
  float w=fbm(hit*14.91+vec2(.004,-.003)*seconds);
  float frac=fbm(hit*34.91+.52*w);
  float power=.668*broad+.361*w+.197*frac-.16*d;
  float mask=smoothstep(.426,.879,power);
  return mix(sky,vec3(.618,.803,1.)+.32*(w-.55),.483*mask);
}
vec3 julyHorizon(vec3 sky,vec3 ray){
  float h=ray.y+cameraPosition.y*.000037;
  float gain=smoothstep(.012,.076,h)*(1.-smoothstep(.098,.162,h));
  if(gain<.001)return sky;
  vec2 dir=ray.xz+cameraPosition.xz*.000046+julyWind()*.034;
  float a=dot(dir,vec2(.71,-.653));
  float b=dot(dir,vec2(.73,.553));
  float ripple=.0064*(fbm(vec2(a*10.,b*13.))-.5);
  float line=h+ripple+.009*dir.x;
  float wave=fbm(vec2(a*8.31+b*3.89,line*153.+b*1.91));
  float stripe=fbm(vec2(26.*b+wave,286.*h+17.*ripple));
  float shelf=smoothstep(.026,.048,line)*(1.-smoothstep(.105,.129,line));
  float w=smoothstep(.036,.536,ray.z)*(1.-smoothstep(.567,.919,ray.x));
  float cover=clamp(.906*shelf+.56*(wave-.49)+.275*(stripe-.5),0.,1.);
  float thread=smoothstep(.573,.744,.68*wave+.32*stripe);
  vec3 glint=vec3(.843,.957,1.056)+.193*(stripe-.49)+.106*(wave-.5);
  float depth=cover*gain*(.075+.684*w);
  sky=mix(sky,glint,depth*smoothstep(-.26,.284,ray.x));
  vec3 underside=vec3(.268,.355,.536)+.22*(stripe-.49);
  sky=mix(sky,underside,gain*thread*(.292+.538*w));
  float shreds=fbm(vec2(a*29.,line*95.));
  float height=.116+.0073*a+.0081*(shreds-.5);
  float strip=smoothstep(.002,.007,height-line)*(1.-smoothstep(.012,.027,height-line));
  sky=mix(sky,vec3(.934,1.,1.033),strip*w*.458*smoothstep(-.326,.306,ray.x));
  float cloudlet=fbm(vec2(a*11.+4.*b,line*73.));
  float contact=smoothstep(.041,.088,h)*(1.-smoothstep(.11,.148,h));
  float size=smoothstep(.637,.833,cloudlet+.292*(wave-.42));
  vec3 stratified=mix(vec3(.309,.354,.458),vec3(.968,1.,1.),smoothstep(.063,.133,h));
  sky=mix(sky,stratified,contact*size);
  // Isolated roll over the lowest saddle out to the north-west.
  vec3 fetch=vec3(.886,.073,.467)-.000062*cameraPosition;
  fetch.xz-=.062*julyWind();
  vec2 at=vec2(dot(ray-normalize(fetch),vec3(-.422,.0,.906)),ray.y-normalize(fetch).y);
  float turbulence=fbm(at*vec2(67.,148.)+vec2(.008,-.002)*seconds)-.5;
  vec2 q=vec2(at.x/.042,(at.y-at.x*.198)/.009);
  q.y+=.58*turbulence;
  float mass=1.-smoothstep(.27,1.48,dot(q,q)-2.54*turbulence);
  vec3 lenticular=mix(vec3(.245,.347,.48),vec3(.886,.951,1.),smoothstep(-.596,.84,q.y+.51*turbulence));
  return mix(sky,lenticular,.627*mass);
}
vec3 julySky(vec3 ray){
  float height=max(.0,ray.y);
  vec3 cloud=julyRay(cameraPosition,ray);
  vec3 flux=skymap(harvestSky,cloud,julyAzimuth);
  float facing=max(.0,dot(ray,sunDir));
  vec3 clear=vec3(.017,.063,.351)+vec3(.557,.804,.739)*exp(-vec3(5.28,4.22,1.97)*height);
  clear+=vec3(.001,.043,.141)*exp(-sq((height-.197)*6.4));
  float west=smoothstep(.175,.787,ray.x);
  vec3 seaBlue=vec3(.005,.015,.145)+vec3(.414,.665,.722)*exp(-vec3(10.3,5.70,3.391)*height);
  seaBlue+=vec3(.0,.026,.122)*exp(-sq((height-.216)*7.));
  float seaSide=smoothstep(.546,.882,ray.x);
  float diffuse=smoothstep(.109,.289,height);
  seaBlue*=mix(vec3(1.086,1.103,1.182),vec3(.788,.787,.984),seaSide*(.74+.26*diffuse));
  clear=mix(clear,seaBlue,west);
  float westLow=smoothstep(.64,.99,ray.x)*(1.-smoothstep(.14,.279,height));
  clear*=1.-westLow*vec3(.156,.121,.082);
  float altitude=smoothstep(.617,.965,height);
  clear+=vec3(.002,.004,.018)*(1.-altitude);
  clear*=1.-vec3(.077,.095,.008)*smoothstep(.12,.249,height)*smoothstep(-.182,.229,ray.x);
  clear+=vec3(.012,.042,.082)*(1.-smoothstep(.094,.203,height))*smoothstep(.12,.75,ray.z);
  float cloudWhite=clamp((flux.r/(.028+flux.b)-.455)*2.38,.0,1.);
  float cover=cloudWhite*smoothstep(.152,.746,flux.g)*(1.-smoothstep(1.13,2.87,flux.g));
  vec2 wind=vec2(-.0038,.0021)*seconds;
  vec2 uv=cloud.xz/(.126+cloud.y);
  float fringe=fbm(uv*vec2(15.,26.)+wind);
  float detail=fbm(uv*vec2(44.,66.)-.31*wind);
  cover*=clamp(.48+.73*fringe+.41*detail,.48,1.26);
  float body=.374+.394*min(1.26,flux.g)+.141*(fringe-.5);
  vec3 white=body*vec3(.836,.967,1.204);
  vec3 sky=mix(clear,white,mix(.761,.191,west)*(1.-.371*altitude)*cover);
  // The high, thin layer moves slower than the lower broken cumulus.
  vec2 curl=vec2(fbm(uv*3.6-.51*wind),fbm(uv*2.87+.36*wind))-.5;
  vec2 cirrus=uv*vec2(17.51,21.18)+.30*wind+curl*1.96;
  float veil=fbm(cirrus)+.43*fbm(cirrus*2.73)-.195;
  float cap=.019+.28*smoothstep(.418,.753,fbm(uv*2.18+.24*wind));
  float high=smoothstep(.15,.32,height)*(1.-smoothstep(.69,.91,height));
  vec3 ice=vec3(.47,.621,.949)+.179*(detail-.485);
  sky=mix(sky,max(sky,ice),high*cap*(1.-.80*west)*smoothstep(.413,.787,veil));
  sky=julyWisps(sky,ray);
  sky=julyHorizon(sky,ray);
  sky+=vec3(.008,.017,.029)*pow(facing,11.);
  float visible=1.-.71*cover;
  sky+=visible*vec3(.197,.179,.139)*(pow(facing,327.)+1.39*pow(facing,1148.));
  sky+=visible*vec3(3.34,2.98,2.11)*smoothstep(.99997,.999991,facing);
  sky=julyColumn(sky,ray,facing);
  return mix(mist(ray),sky,smoothstep(.002,.053,height));
}
`
