import * as T from 'three'
import {inflateMap} from './decode.js'
import chart from './brink-current.json'

// Reuse a single GPU allocation when the water level changes.
export function currentTexture(){
  const {W,H,E,N,s,fields}=chart
  if(W!==256||H!==512||E!==-7.4||N!==-11.7||s!==.05||fields.length!==3)
    throw Error('Invalid upper river extent')
  const texture=new T.DataTexture(new Uint8Array(W*H*4),W,H,T.RGBAFormat)
  texture.minFilter=texture.magFilter=T.LinearFilter
  function set(level){
    const bytes=inflateMap(fields[level])
    if(bytes.length!==texture.image.data.length)throw Error('Invalid upper current')
    texture.image.data.set(bytes)
    texture.needsUpdate=true
  }
  set(1)
  return {texture,set}
}

// When the step below the large tooth drowns, cross-stream breakers
// pass the next two stones. Calibrate the bands in ENU, not on screen.
export const southRoll=`
float southPush(vec2 en){
  float reach=smoothstep(-3.33,-2.43,en.x)*(1.-smoothstep(1.10,1.73,en.x));
  float turn=.34*en.x-.38*smoothstep(-1.68,.23,en.x);
  float b=en.y+turn;
  float gap=smoothstep(-11.29,-9.95,b)*(1.-smoothstep(-5.97,-4.33,b));
  return smoothstep(1.04,2.,stage)*reach*gap*smoothstep(-10.917,-10.47,en.y);
}
float southBreaker(vec2 en){
  float x=en.x;
  float y=en.y+.127*sin(3.1*x+.63*en.y);
  float inside=y+6.54-.29*x+.51*cos(2.17*x);
  float outside=y+9.19+.48*x+.21*sin(2.18*x);
  float first=1.-smoothstep(.13,.77,abs(inside));
  float next=1.-smoothstep(.09,.72,abs(outside));
  return max(first,next);
}
vec2 southDrift(vec2 en){
  float outflow=smoothstep(6.51,8.47,-en.y);
  float back=smoothstep(-2.42,-1.36,en.x);
  float tail=smoothstep(-1.58,-.56,en.x);
  vec2 curl=mix(vec2(.47,-.42),vec2(.78,-1.29),tail);
  return mix(vec2(.83,-.56),mix(vec2(1.34,-1.45),curl,outflow),back);
}
`

// Last metres of the upper river. U.x is the parcel's travel time at
// the lip. Adjacent parcels split around the raised banks at different
// speeds. Across those splits, derivatives of U are a poor proxy for
// capillary slopes. Advect those in metres over the actual bed instead.
export const crownWater=`
uniform sampler2D riverVelocity;
vec4 currentAt(vec2 en){
  return texture2D(riverVelocity,(en+vec2(7.4,11.7))/vec2(12.8,25.6));
}
// Follow each texture backwards halfway through its local clock.
// Re-sample the current at the midpoint so the crest wraps around
// stones instead of stretching a straight line through an eddy.
vec2 crestTrace(vec2 en,vec2 v,float age,vec2 origin,float weight){
  vec4 mid=currentAt(en-.5*age*v);
  vec2 turn=(255.*mid.rg-128.)/32.;
  return en-age*mix(v,turn,.93*weight*mid.a)+origin;
}
float crestClock(vec2 en,vec2 v,float bias,float rate,float phase,out vec2 a,out vec2 b){
  vec2 cycles=vec2(seconds*rate+phase)+vec2(0.,.5);
  vec2 id=2.*floor(cycles)-vec2(0.,1.);
  vec2 f=fract(cycles)-.5;
  const vec2 jump=vec2(.75487767,.56984029);
  a=crestTrace(en,v,f.x/rate,fract(id.x*jump)/.182,bias);
  b=crestTrace(en,v,f.y/rate,fract(id.y*jump)/.182,bias);
  return smoothstep(0.,1.,2.*abs(f.x));
}
vec3 crownWater(vec3 ray,vec3 froth,vec2 breaker,float timeToEdge,float head){
  vec2 en=vec2(-p.x,p.z);
  float mask;
  vec4 bed=riverFloor(en,mask);
  float depth=clamp(p.y+1.-bed.r*(255./9.),.0,2.);
  float shallow=1.-smoothstep(.0,.78,depth);
  float south=1.-smoothstep(-8.39,-6.19,en.y);
  float dLeft=depthAt(en+vec2(.27,.31)),dRight=depthAt(en+vec2(.27,-.31));
  float turn=clamp(dLeft-dRight,-.98,.98);
  float stone=1.-smoothstep(-.14,.59,depthAt(en-vec2(.57,0.)));
  float exitSpeed=1.-smoothstep(.01,.94,-timeToEdge);
  float speed=(1.62+.31*stage+.73*exitSpeed-.34*south)*(1.-.46*shallow);
  vec2 vel=vec2(speed,.13+.37*turn-.21*exp(-sq((en.y+4.4)/1.53)));
  vec4 survey=currentAt(en);
  vec2 path=(255.*survey.rg-128.)/32.;
  vec2 near=(en-vec2(-7.4,-11.7))/vec2(12.8,25.6);
  float reach=step(.0,min(near.x,near.y))*step(max(near.x,near.y),1.);
  float bias=reach*survey.a;
  vel=mix(vel,path,.93*bias);
  float breakerBand=.0;
  if(stage>1.&&en.x> -3.33&&en.x<1.73&&en.y< -3.16&&en.y> -10.92){
    breakerBand=southPush(en);
    vel=mix(vel,southDrift(en),.88*breakerBand);
    bias*=1.-.94*breakerBand;
  }
  float run=length(vel);
  float sheltered=1.-smoothstep(.31,1.45,run);
  float surge=survey.b*bias;
  vec2 a,b;
  float phase=noise(en*.39);
  float w=crestClock(en,vel,bias,1.51,.23*phase,a,b);
  mat2 rot=mat2(.713,.701,-.701,.713);
  vec4 broad=mix(texture2D(waves,a*.226),texture2D(waves,b*.226),w);
  vec4 eddy=mix(texture2D(waves,rot*a*.49+.023*broad.ba),texture2D(waves,rot*b*.49+.023*broad.ba),w);
  vec4 grain=mix(texture2D(waves,a*.98+.041*eddy.ba),texture2D(waves,b*.98+.041*eddy.ba),w);
  vec2 ridge=.031*(broad.ba-.5);
  vec4 wave=mix(texture2D(waves,a*vec2(.277,.479)+ridge),
                 texture2D(waves,b*vec2(.277,.479)+ridge),w);
  float fold=clamp(.42*stone+.67*abs(turn)+.22*breaker.x+.54*breaker.y,.0,1.);
  vec2 slope=(.64+.61*fold)*((broad.rg-.5)+.77*(wave.rg-.5)+.61*(eddy.gr-.5)+.42*(grain.rg-.5));
  // Fine ripples have a phase speed of their own. Use a shorter
  // clock than the local drift so shear cannot align the foam in rows.
  vec2 here,there;
  float choice=crestClock(en,vel,bias,3.27,.42-.17*phase,here,there);
  vec2 biasUV=.027*(wave.ab-.5)+.014*eddy.ba;
  vec2 curl=here+biasUV;
  vec2 other=there+biasUV;
  vec4 ripple=mix(texture2D(waves,rot*curl*.732,-.57),texture2D(waves,rot*other*.732,-.57),choice);
  vec4 wrinkle=mix(texture2D(waves,.953*here+.026*ripple.ba,-.63),
                   texture2D(waves,.953*there+.026*ripple.ba,-.63),choice);
  vec2 current=vec2(.081,.042)*(eddy.ba-.5);
  vec2 trim=vec2(27.,33.);
  float whisk=mix(noise(trim*(curl+current)),noise(trim*(other+current)),choice);
  vec2 bubble=vec2(76.,89.);
  float fizz=mix(noise(bubble*curl+.94*grain.z),noise(bubble*other+.94*grain.z),choice);
  vec2 chop=ripple.gr+.87*wrinkle.rg-vec2(.935);
  slope+=.84*chop+.17*vec2(whisk-.48,fizz-.47);
  slope*=.74+.22*surge-.39*sheltered;
  vec3 bump=normalize(vec3(slope.x,1.,-slope.y));
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  if(face.y<.0)face=-face;
  vec3 n=normalize(bump+.31*face);
  vec3 r=reflect(ray,n);
  float glare=pow(max(.0,1.-abs(dot(ray,n))),2.81);
  float sun=pow(max(.0,dot(sunDir,r)),249.);
  float bank=1.-smoothstep(-.014,.415,r.y+.084*(broad.a-.5));
  vec3 sky=mist(r)*mix(vec3(.74,.69,.62),vec3(.091,.117,.087),bank);
  vec3 under=refract(ray,n,.75019);
  float walk=clamp(depth,.037,.72)/max(.51,-under.y);
  vec2 tex=en+walk*vec2(-under.x,under.z)+.083*slope;
  vec4 gravel=texture2D(cobbles,tex/6.4+.041*texture2D(waves,tex*.174).ba);
  vec3 basal=texture2D(basalt,tex*.43+.011*grain.ba,-.59).rgb;
  vec2 pigment=texture2D(waves,tex*.076).ab;
  vec3 earth=mix(vec3(.064,.046,.032),vec3(.152,.128,.074),pigment.r);
  float material=.37+.78*gravel.b+.46*(gravel.a-.56)+.36*(pigment.y-.45)+.43*(bed.g-.37);
  vec3 rock=mix(earth,basal*vec3(.55,.43,.29),.57)*material;
  vec3 deep=vec3(.026,.036,.032)*(.75+.48*broad.b);
  float see=exp(-1.08*walk);
  vec3 bedLight=mix(deep,rock,.88*see);
  vec3 base=surface(bedLight,n,.61)*(.73+.32*wave.b);
  float flash=smoothstep(.73,.962,.53*grain.g+.36*eddy.r+.33*broad.b+.44*glare);
  float sparks=smoothstep(.59,.94,.46*fizz+.41*ripple.g+.36*grain.r+.19*(broad.b-.54));
  float rimSky=min(.94,.77*glare+.021+.03*wave.r+.21*flash+.131*sparks);
  float shelter=1.-smoothstep(.12,.49,depth);
  float flicker=.41+.42*eddy.b+.32*wrinkle.b+.21*whisk;
  base*=mix(vec3(.86,.98,1.),vec3(1.28,1.08,.79),shallow)*flicker;
  base=mix(base,sky,rimSky)*(.69+.56*grain.b+.34*(eddy.a-.5))+.93*sun*lightMix.x;
  base*=.97-.43*shelter;
  base+=(lightMix.x+.31*lightMix.y)*(.039+.096*glare)*sparks*sparks;
  base+=froth*.23*smoothstep(.52,.86,.41*whisk+.34*fizz+.38*ripple.a+.19*chop.x)*glare;
  // Foam forms along the returning flanks of emerging clasts. The
  // central tongue and the northern chute aerate before they drop.
  float rim=1.-smoothstep(.019,.183,abs(depth-.086+.16*(broad.b-.5)));
  float bankEdge=smoothstep(.19,.88,stone+.31*turn)*smoothstep(.02,.23,depth);
  float spout=.92*exp(-sq((en.y+3.83-.19*en.x)/1.17))
            +.87*exp(-sq((en.y-6.31+.11*en.x)/1.17));
  float push=exitSpeed*(.79*spout+.37*breaker.y+.16*stage+.19*head);
  float shed=.32*bankEdge+.44*abs(turn)+.31*rim+.26*breaker.y;
  float jitter=.165*(eddy.b-.53)+.128*(wave.a-.41);
  float sprayLine=en.y+.29*en.x+jitter*1.4;
  float notch=exp(-sq((sprayLine+5.877)/.49)-sq((en.x+1.438)/.98));
  float cascade=exp(-sq((en.y+6.31-.16*en.x+jitter)/.317)-sq((en.x+.46)/.65));
  float laceRight=exp(-sq((en.y+10.49-.11*en.x+jitter)/.48)-sq((en.x-.57)/1.26));
  float channels=.73*notch+.81*cascade+.47*laceRight;
  float wash=clamp(.74*push+.58*channels+(.79+.174*stage)*shed+.19*spout*exitSpeed+.205*exitSpeed,.0,1.);
  float activation=.46*surge+.17*smoothstep(.79,2.56,run);
  wash=mix(wash,clamp(.46*wash+activation,.0,1.),bias*.93);
  wash=mix(wash,max(wash,.84),breakerBand);
  float grainy=.57*grain.b+.27*wave.r+.29*eddy.a;
  float jet=.49*whisk+.38*wrinkle.b+.33*fizz+.19*chop.y;
  float flow=.42*broad.a+.24*eddy.b+.31*wave.a+.49*(grainy-.56)+.54*(jet-.59);
  float lace=1.-smoothstep(.04,.19,abs(flow-.48+.163*(eddy.r-.46)));
  float hollow=.46*wave.a+.27*ripple.b+.34*eddy.r+.31*(broad.b-.52);
  float edgeFoam=.28*(hollow-.45)+.34*(jet-.57);
  float headwater=smoothstep(.69,1.22,flow+.63*wash+.23*(lace-.57)+edgeFoam);
  float vein=smoothstep(.58,.91,grainy+.24*flow);
  float splash=clamp(.74*headwater+.32*wash*vein+.41*wash*lace+.19*grainy*wash,.0,1.);
  float dense=smoothstep(.33,.87,wash+.38*(grainy-.57)+.29*(jet-.56));
  float bubbles=smoothstep(.57,.93,.59*grain.r+.41*wave.b+.27*eddy.g);
  float knots=smoothstep(.57,.81,jet+.11*(flow-.5)+.14*(wash-.33));
  float wake=(.12*lace*bubbles+.097*wash*knots+.083*knots*knots)*(.91-.81*sheltered);
  wake+=surge*(.21*knots+.19*lace*grainy);
  float gaps=smoothstep(.24,.53,hollow+.54*(fizz-.51)+.29*(broad.b-.57)+.14*wash);
  splash*=.176+.824*gaps;
  vec3 white=froth*(.62+.44*flow+.49*(grainy-.55)+.42*(whisk-.47)+.43*(jet-.53));
  if(breakerBand>.0){
    float ledge=southBreaker(en+.39*(eddy.ba-.5));
    float crest=.44*(broad.a-.5)+.55*(wave.b-.48)+.51*(eddy.b-.51);
    float pocket=en.y+.46*en.x+8.164+.58*(wave.a-.46)+.31*(eddy.b-.52);
    float hollowLine=1.-smoothstep(.09,.82,abs(pocket));
    float downstream=breakerBand*smoothstep(6.43,8.63,-en.y);
    float shelterRoll=(1.-ledge)*(.44+.56*hollowLine);
    float burst=.32*(grain.b-.52)+.14*(ripple.a-.51)+.29*(jet-.54);
    float mantle=smoothstep(.29,.69,.51+crest+.32*ledge+burst+.17*(whisk-.48)-.131*shelterRoll);
    float pool=min(1.,.19+.81*mantle+.036*downstream-.061*shelterRoll);
    splash=mix(splash,pool,breakerBand);
    dense=max(dense,breakerBand*(.69+.31*mantle));
    base*=1.-.157*breakerBand;
    float broadLight=.64*wave.b+.43*grain.b+.61*eddy.b+.61*wave.a;
    float whiteLevel=.756-.060*downstream+.68*(broadLight-1.09)+.24*(jet-.49)+.34*(ripple.b-.48);
    whiteLevel+=.086*smoothstep(20.08,20.27,p.y)-.158*shelterRoll;
    white=mix(white,froth*clamp(whiteLevel,.45,1.27),breakerBand);
  }
  return mix(base,white,clamp(splash*(.15+.85*dense)+wake,.0,1.));
}
`
