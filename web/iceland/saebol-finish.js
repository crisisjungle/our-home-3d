// Metre-scale exterior finishes for the low shore houses. The roof UVs
// follow each individual pitch. Suppress ribbing and seams at subpixel size.
export const streetFinish=`
  float kind=-style.z-800.;
  vec2 uv=style.xy;
  float nearDetail=1.-smoothstep(22.,84.,dist);
  float grit=texture2D(grain,.34*uv+.005*p.xz,-.42).r;
  float worn=noise(uv*vec2(.85,.43)+.132*p.xz);
  if(kind<1.5){
    float mask=1.-smoothstep(.021,.071,fwidth(uv.x));
    float metal=6.2831853*uv.x/.081;
    float rib=sin(metal)*mask;
    float fastener=seam(uv.y*1.068,.012)*seam(uv.x*4.12,.085);
    float fold=seam(uv.x/1.052,.023);
    float exposure=.914+.162*grit+.142*(worn-.51);
    float stain=texture2D(streetMap,uv*vec2(.375,.166)).b-.645;
    c*=(exposure+1.89*stain)*(1.+.129*rib-.143*fold-.38*fastener);
    vec3 normal=normalize(n+vec3(.13,.02,.081)*rib);
    vec3 bounce=reflect(ray,normal);
    float sheen=.093+.28*pow(1.-clamp(abs(dot(ray,normal)),.0,1.),3.);
    shine=mist(bounce)*(.24+.42*max(bounce.y,0.))*sheen;
    shine+=lightMix.x*sunlight(p)*vec3(.47,.43,.41)*pow(max(0.,dot(sunDir,bounce)),39.);
  }else if(kind<3.5){
    float timber=1.-step(2.5,kind);
    float board=seam(uv.x/.151,.043);
    float grainDir=noise(uv*vec2(64.8,2.74));
    float rib=.23*board+.19*(grainDir-.38)+.102*(noise(vec2(floor(uv.x/.151),.3))-.46);
    float base=1.-smoothstep(-.035,.24,uv.y);
    float overhead=smoothstep(2.02,2.84,mod(uv.y,3.06));
    float patina=(.55+.45*worn)*(base+.52*overhead);
    c*=1.-.49*patina+nearDetail*(.16*(grit-.53)-timber*rib+.059*(worn-.5));
    float lime=texture2D(streetMap,uv*.5+.023*p.xz,-.17).b-.645;
    c*=1.+mix(2.08,1.13,timber)*lime*(.39+.61*nearDetail);
    c*=1.-.094*step(2.5,kind)*seam(uv.x/1.26,.007);
  }else if(kind<4.5){
    // A thin recess under the lintel and the sill is visible behind
    // the woodwork. The reflected sky changes with the player.
    vec3 rayOut=reflect(ray,n);
    float room=floor(.5*uv.x);
    uv.x-=2.*room;
    float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    float seal=smoothstep(.009,.037,edge);
    float horizon=smoothstep(-.132,.128,rayOut.y+.043*noise(rayOut.xz*25.));
    vec3 reflection=dist<103.?reflectedSky(rayOut,true):mist(rayOut);
    float facing=clamp(abs(dot(n,ray)),.0,1.);
    float fresnel=.133+.41*pow(1.-facing,3.);
    float lit=hash(vec2(room,.41));
    float parallax=uv.x+.14*dot(ray.xz,vec2(n.z,-n.x))/max(.32,facing);
    float hem=uv.y-.085*ray.y/max(.37,facing);
    float veil=1.-smoothstep(.066,.101,min(parallax,1.-parallax)-.27*(lit-.29));
    float blind=lit>.21?veil:smoothstep(.31,.35,hem);
    float fold=.68+.18*cos(parallax*49.)+.096*sin(parallax*76.);
    float edgeShade=smoothstep(.015,.112,min(.98-hem,parallax));
    float inner=(.047+.092*lit+.683*blind*fold)*edgeShade;
    float glint=pow(max(0.,dot(rayOut,sunDir)),79.)*sunlight(p);
    shine=seal*(mix(reflection*.59,reflection,horizon)*fresnel+lightMix.x*vec3(.571,.511,.425)*glint);
    sparkle=seal*(lightMix.z+.27*lightMix.y)*step(.476,lit)*(.407+.5*lit)*(.78-.46*blind*fold)*(.61+.39*edgeShade);
    c=mix(vec3(.008,.011,.012),vec3(.181,.172,.141)*inner,seal)*(.89+.24*grit);
  }else if(kind<5.5){
    c*=.89+.15*grit-.32*seam(uv.y/.259,.035)-.114*seam(uv.x/.601,.016);
    c*=.71+.29*smoothstep(0.,.24,uv.y);
  }else if(kind<6.5){
    c*=.74+.27*grit+.19*worn-.095*seam(uv.x/1.45,.014);
    c*=.762+.47*texture2D(streetMap,uv*.241).g;
    c*=.67+.33*smoothstep(-.02,.18,uv.y);
  }else if(kind<7.5){
    float seamWood=seam(uv.x/.132,.043);
    c*=.84+.27*grit+.15*noise(uv*vec2(51.,1.3))-.47*seamWood;
  }else if(kind>10.5){
    // Project across the hedge, keeping a metre on the side faces a
    // metre even on the oblique sea lane. A fixed skew parallel to
    // the hedge made the woody centre look like a stack of planks.
    vec2 q=vec2(dot(p.xz,normalize(vec2(n.z,-n.x)+vec2(.007,.003))),p.y);
    if(abs(n.y)>.78)q=p.xz;
    float knots=noise(q*5.14);
    float spikes=noise(q*18.97+knots);
    float spray=noise(mat2(27.,22.,-22.,27.)*q);
    float cover=.36*knots+.37*spikes+.27*spray;
    c*=.193+1.218*cover;
    n=normalize(n*.29+vec3(spikes-.5,.72,knots-.5));
  }else{
    float spots=noise(uv*1.72);
    float flecks=mix(noise(uv*27.),farmSample(uv*.183,.5),.56);
    c*=.69+.25*worn+.11*spots+.18*grit+.42*nearDetail*(flecks-.47);
    if(kind<8.5){
      c*=1.-.216*max(seam(uv.x/2.3,.007),seam(uv.y/2.3,.007));
      c*=.33+1.24*texture2D(streetMap,uv/4.04,-.28).g;
    }else if(kind<9.5)c*=bitumen(uv,nearDetail)*(1.-.151*smoothstep(.66,.82,spots+.33*(flecks-.39)));
    else c*=.65+.68*farmSample(uv*.18,.5);
    c*=yardFactor(p);
  }
`
