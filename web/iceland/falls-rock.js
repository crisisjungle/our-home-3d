import * as T from 'three'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import {riverStones} from './headwaters.js'
import {bankMoss,dampMoss} from './bank-moss.js'
import {riverCliff} from './brink.js'
import {notch,notchBed} from './island.js'
import {ledge,shoreBlocks,bankTurn,coveMaterial,upperShingle} from './cove.js'
import {wetShingle} from './shingle.js'
import {foregroundBlock,gravelBar,foregroundSkin,lowerShingle,strikeApron,washStones,poolStones} from './foreground.js'
import {bankDatum} from './pool-stage.js'
import cheek from './spill-face.json'
import {seatBank} from './sod.js'
import {bridgeBank} from './bridge-bank.js'
import {bridgeVerge} from './bridge-verge.js'
import {shoulder} from './terrace-material.js'
import {dryJoint} from './pool-skin.js'
import {pierEast,piers} from './piers.js'
import {outletBed} from './upper-outlet.js'
import {chuteApron,shelfStones,shelfUV} from './south-chute.js'

const stoneVertex=`
attribute vec4 weather;
varying vec3 p,N;
varying vec4 v;
varying float cliff;
varying vec2 jointUV;
void main(){
  p=position;N=normal;v=weather;
  jointUV=uv;
  // Reserve successive 32 m ranges for the measured banks.
  cliff=max(0.,floor((weather.w+8.)/32.));
  v.w-=32.*cliff;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const stoneFragment=shared+coveMaterial+`
uniform sampler2D waves,basalt,lichen,joints,bankPhoto,brink,spillPhoto;
uniform sampler2D turf,elbowPhoto,pierPhoto,nosePhoto;
${bridgeVerge}
${dryJoint}
${shoulder()}
uniform float flying,stage;
${bankDatum}
uniform vec3 craft;
// Repeating 45 cm scan in the padded panel after the aerial imagery.
// Keep the derivatives of the unfolded coordinates across the tile edge.
const vec2 brinkExtent=vec2(4096.,708.);
vec4 flake(vec2 uv){
  const vec2 span=vec2(672.)/brinkExtent;
  vec2 st=vec2(3406.,18.)/brinkExtent+fract(uv)*span;
  return textureGrad(brink,st,span*.74*dFdx(uv),span*.74*dFdy(uv));
}
vec3 cushion(vec2 st){
  vec2 stepUV=vec2(672.)/brinkExtent;
  vec2 atlas=vec2(2378.,18.)/brinkExtent+fract(st)*stepUV;
  return textureGrad(brink,atlas,stepUV*dFdx(st)*.81,stepUV*dFdy(st)*.81).rgb;
}
varying vec4 v;
varying float cliff;
varying vec2 jointUV;
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  vec3 grad=normalize(cross(dFdx(p),dFdy(p)));
  vec3 n=normalize(mix(grad,normalize(N),.61));
${dampMoss}
  vec3 w=n*n;w*=w;w/=dot(w,vec3(1.));
  vec3 q=p+.044*v.y;
  vec2 wall=vec2(q.x*.49-q.z*.86,q.y+.12*p.z);
  vec4 micro=texture2D(waves,wall*.44+.083*q.zx);
  vec4 rough=texture2D(waves,q.xz*.43+vec2(.03,.14)*q.y+.07*micro.ba);
  vec3 rock=w.y*texture2D(basalt,q.xz*.37).rgb
    +w.z*texture2D(basalt,q.xy*.39).rgb+w.x*texture2D(basalt,q.zy*.39).rgb;
  vec2 shelf=wall+.24*q.xz;
  vec3 growth=texture2D(lichen,shelf*.21+.027*rough.ba).rgb;
  vec3 texture2=texture2D(basalt,shelf*.93+.017*rough.ba).rgb;
  float pixels=max(fwidth(p.x),max(fwidth(p.y),fwidth(p.z)));
  float fine=1.-smoothstep(.013,.069,pixels);
  float grit=noise(shelf*27.+.16*micro.zw);
  float dry=smoothstep(.09,2.34,v.w+.58*(rough.a-.5));
  float cavity=mix(.41,1.,smoothstep(.06,.218,rock.g));
  float tone=dot(rock,vec3(.31,.49,.2));
  float grain2=dot(texture2,vec3(.31,.49,.2));
  float mass=(.17+1.37*tone+.77*grain2+.29*rough.b+.42*fine*(grit-.49));
  vec3 ash=mix(vec3(.044,.043,.04),vec3(.127,.109,.086),dry)*(.69+.72*v.y);
  float exposed=smoothstep(14.85,16.34,p.z)*smoothstep(49.,53.,-p.x)*
     (1.-smoothstep(62.,68.,-p.x))*(1.-.77*smoothstep(.23,.91,n.y));
  ash*=1.+dry*exposed*1.65;
  ash*=mass*mass*cavity;
  // The outcrops are cleaved across the bedding. Most of their white
  // mineral streaks and grey lichen grow outside the permanent splash zone.
  float seam=abs(fract(q.y*.684+.13*rough.b+.14*micro.a+.02*wall.x)-.5);
  float chip=smoothstep(.27,.48,grain2)*smoothstep(.51,.74,growth.g+.32*rough.z);
  float speck=smoothstep(.59,.84,micro.a*.32+texture2.r*.56+growth.r*.23+.17*grit*fine);
  float line=smoothstep(.59,.74,micro.b*.56+rough.a*.39+.11*grit);
  ash+=(.34+.51*exposed)*dry*vec3(1.,.99,.94)*(chip+speck*speck+.78*line*line);
  ash*=.66+.34*smoothstep(.0,.029+pixels*.48,seam);
  // Use the same scanned fracture and mineral details as the rock above
  // the gorge. Project along the bedding, not the overhead ground plane.
  vec2 face=vec2(.83*p.z-.53*p.x,p.y+.046*p.x-.021*p.z);
  vec3 cleavage=texture2D(joints,face*vec2(.067,.082)+.014*rough.ba,-.38).rgb-.5;
  float rugged=clamp(1.+1.13*cleavage.r+.76*cleavage.g+.67*cleavage.b,.26,1.73);
  float basaltFace=1.-smoothstep(.52,.96,abs(n.y));
  ash*=mix(1.,rugged,.82*basaltFace);
  ash*=1.+vec3(.45,.31,.18)*dry*exposed;
  if(exposed>.001){
    // Dark fissures continue over the chipped triangles where the cap
    // overhangs the next bed. Dampen the fine mottling inside the clefts.
    float along=.79*p.z-.62*p.x;
    float layer=p.y-5.99+.106*(along-49.)+.081*sin(2.7*along)+.14*(micro.b-.5);
    float offset=.13*sin(3.1*p.y+along)+.29*cos(2.3*along)+.24*(rough.b-.5);
    float crack=along+(layer>0.?.045:-.119)*layer+.11*sin(1.57*along)+offset;
    float slit=abs(sin(1.89*crack));
    float fracture=1.-smoothstep(.028,.122+pixels*.62,slit);
    float cut=min(abs(layer),abs(layer+1.54+.16*cos(.91*along)));
    float ledge=1.-smoothstep(.024,.113+pixels*.46,cut);
    ash*=1.-exposed*max((.21+.52*rough.a)*fracture,.68*ledge);
  }
  float moss=smoothstep(.47,.731,v.z+.162*n.y+.31*(rough.a-.5)+.44*(growth.g-growth.b)+.13*(growth.g-.29)+.15*cleavage.b);
  vec3 patchColor=vec3(.098,.111,.041)*(.29+growth.g*1.61+.61*rough.a+.64*(grit-.5)*fine);
  vec3 color=mix(ash,patchColor,moss);
  // Newly exposed peat below the overhanging grass, and intact turf on top.
  // A separate moisture band follows the front of the eroding island.
  if(v.z>1.4){
    vec3 sod=texture2D(lichen,q.xz*.46+.063*micro.ba).rgb;
    vec2 bladeUV=q.xz+.27*q.y;
    float hairs=texture2D(waves,bladeUV*vec2(.81,.91)+.04*micro.ba).r;
    float colony=clamp(v.z-1.68+.23*(hairs-.5)+.31*(rough.a-.5),0.,1.);
    float roots=1.-smoothstep(.09,.86,colony);
    vec3 peat=vec3(.094,.057,.031)*(.25+rough.b+.73*grit+.36*grain2);
    peat=mix(peat,ash,.19*roots);
    vec3 mat=vec3(.152,.163,.048)*(.31+1.45*sod.g+.59*rough.a+.73*(hairs-.5));
    mat=mix(mat,patchColor,.38*(1.-dry));
    color=mix(peat,mat,smoothstep(.11,.87,colony))*(.79+.48*v.y);
    color*=.51+.49*smoothstep(.04,.47,v.w+.17*(rough.a-.5)+.14*(hairs-.5));
    moss=1.-roots;
  }
  // Use the registered mineral colour on upward-facing dry slabs only.
  // The bank atlas has the bridge and transient spray removed.
  vec2 en=vec2(-p.x,p.z);
  float top=1.-smoothstep(8.,12.,abs(en.x-1.));
  float lower=smoothstep(37.,43.,en.x)*(1.-smoothstep(54.,59.,en.x));
  float survey=top*smoothstep(19.25,19.82,p.y)+lower*smoothstep(8.8,9.61,p.y);
  if(survey>.002){
    vec4 aerial=texture2D(bankPhoto,bankUV(en),-.34);
    vec3 stone=pow(clamp(aerial.rgb,vec3(.083),vec3(.63)),vec3(2.19));
    float coverage=survey*smoothstep(.19,.72,n.y)*smoothstep(.34,.79,aerial.a);
    color=mix(color,stone*(.68+.62*rough.b+.57*fine*(grit-.37)),.69*coverage);
  }
  float evidence=0.;
  if(cliff>7.5){
    // Small wet cushions on the southern rock face. Use only the
    // illuminated faces of the two marked contours in the summer view.
    vec4 imageTap=texture2D(brink,vec2(jointUV.x*(2360./brinkExtent.x),.5*jointUV.y),-.48);
    float side=smoothstep(.18,.72,dot(n,vec3(-.73,.053,-.681)));
    float crown=smoothstep(.23,.89,n.y);
    vec2 plane=vec2(-p.z-.57*p.x,p.y+.43*p.x);
    vec3 pad=cushion(plane*1.89),low=cushion(mat2(.42,.91,-.91,.42)*plane*.69);
    float tip=.57*pad.b+.43*low.b;
    float tuft=smoothstep(.64,.87,v.z+.53*(low.b-.5)+.37*(rough.a-.5));
    float plant=smoothstep(.26,.59,v.z+.16*(rough.a-.39)+.41*(tip-.53)+.085*n.y);
    float plush=clamp(1.+.74*(rough.b-.41)+2.82*(tip-.49)+.83*(micro.a-.5),.22,2.29);
    float splash=smoothstep(18.48,18.94,p.y+.086*(pad.b-.47));
    float lime=smoothstep(10.47,10.78,-p.z);
    vec3 mat=mix(vec3(.118,.124,.013),vec3(.282,.319,.039),.47*crown+.53*side);
    mat=mix(mat,vec3(.481,.599,.044),(.46+.54*tuft)*lime);
    vec3 plantTone=pastureTint(mat)*plush;
    color=mix(jointStone(p,n,1.,.18),plantTone,plant*(.21+.79*splash));
    float fitted=smoothstep(.11,.61,imageTap.a)*side;
    vec3 picked=pastureTint(pow(max(imageTap.rgb,vec3(.022)),vec3(1.965)));
    float keep=smoothstep(.069,.22,imageTap.g-imageTap.b);
    color=mix(color,picked*plush*(1.46+.62*keep),.87*fitted*(.26+.74*keep));
    n=normalize(n+1.26*vec3(pad.rg-.5,low.g-.5));
    moss=plant;
    evidence=1.;
  }else if(cliff>6.5){
    // The dry islets on the 2021 vertical exposure share the control
    // points of the neighbouring rib. Keep its colour on their tops.
    // Steep, wet faces have no aerial support.
    vec2 px=vec2(en.x+3.5342544,en.y+4.9271685)/.016;
    vec2 plate=vec2(3102.,522.)+px;
    vec4 site=texture2D(brink,clamp(plate,vec2(3078.,24.),vec2(3375.,682.))/brinkExtent,-.49);
    float mapped=site.a*smoothstep(.047,.61,n.y)*(1.-smoothstep(3365.,3378.,plate.x));
    vec3 detail=cushion((p.xy+vec2(.21,-.53)*p.z)*.77);
    vec3 chip=jointStone(p,n,.54,.18);
    float crust=smoothstep(.37,.68,v.z+.37*(growth.g-.31)+.39*(rough.b-.51)+.42*(detail.r-.48));
    float chalk=smoothstep(.36,.69,grain2+.46*(tone-.12)+.34*rough.b);
    float wet=1.-smoothstep(19.327,19.678,p.y+.21*micro.b);
    vec3 pale=vec3(.41,.339,.242)*(.56+.74*grain2+.62*(detail.r-.38));
    vec3 rust=vec3(.142,.079,.039)*(.19+1.17*tone+.46*rough.b);
    vec3 ore=mix(chip,rust,.39);
    ore=mix(ore,pale,chalk*(1.-.7*wet));
    vec3 cover=vec3(.25,.271,.036)*clamp(.61+.86*rough.a+1.77*(detail.r-.5)+.56*(grit-.5)*fine,.17,1.94);
    color=mix(ore,pastureTint(cover),crust);
    vec3 source=pastureTint(pow(max(site.rgb,vec3(.041)),vec3(2.07)));
    color=mix(color,source,.95*mapped);
    color*=max(.31,1.07+1.24*(tone-.183)+.57*(detail.r-.49)*fine+.29*(rough.a-.5));
    moss=mix(crust,smoothstep(.047,.204,site.g-site.b),mapped);
    n=normalize(n+.39*moss*vec3(detail.gb-.5,.0));
    evidence=1.;
  }else if(cliff>5.5){
    float flank=smoothstep(-5.61,-3.92,en.y)+1.-smoothstep(-8.25,-7.01,en.y);
    float mat=.05+.19*flank+.13*rough.b+.18*smoothstep(.13,.81,n.y)+.38*v.z;
    vec3 black=jointStone(p,n,.82,mat);
    float fall=smoothstep(10.86,18.,p.y);
    float chip=smoothstep(.27,.71,.32*rough.b+.51*micro.a+.21*grain2+.35*(grit-.51));
    float dark=1.-smoothstep(-10.34,-9.41,en.y);
    float drizzle=smoothstep(.18,.81,rough.a+.31*cleavage.r-.22*micro.a+.34*n.y);
    float growthBand=dark*drizzle*smoothstep(15.69,18.91,p.y)*(.71+.27*grit);
    black=mix(black,vec3(.13,.144,.023)*(.31+.96*rough.b),growthBand);
    color=black*max(.28,.49+.57*fall+.53*cleavage.r+.26*chip+.41*(grit-.5)*fine);
    moss=smoothstep(.034,.11,black.g-black.b);
    evidence=.86;
  }else if(cliff>4.5){
    vec4 site=texture2D(brink,vec2(jointUV.x*(2360./brinkExtent.x),.5*jointUV.y),-.51);
    float cover=smoothstep(.015,.72,v.y)*smoothstep(.026,.82,site.a);
    float grain=clamp(1.08+.64*(rough.b-.48)+.53*cleavage.r+.39*(grit-.47)*fine,.4,1.59);
    vec3 face=jointStone(p,n,.78,v.z);
    vec3 sampleTone=pastureTint(pow(max(vec3(.036),site.rgb),vec3(2.17)));
    color=mix(mix(color,face,.65),sampleTone*grain,cover);
    moss=mix(moss,smoothstep(.06,.22,site.g-site.b),cover);
    evidence=cover;
  }else if(cliff>3.5&&v.z< -5.12&&v.z> -5.48){
    // The vertical wall and its upper face share unused space in the
    // pier chart. Their projections stay in ENU, independent of the eye.
    vec2 yz=vec2(en.y-13.25,9.5-p.y);
    vec2 xy=vec2(en.x-51.,25.75-en.y);
    vec2 panel=vec2(32.,656.)+clamp(yz*40.,vec2(1.),vec2(149.,259.));
    vec2 strip=vec2(232.,672.)+clamp(xy*16.,vec2(1.),vec2(303.,239.));
    vec2 scale=vec2(1./1600.,-1./2240.);
    vec4 wall=texture2D(pierPhoto,vec2(.0,1.)+panel*scale,-.49);
    vec4 shelf=texture2D(pierPhoto,vec2(.0,1.)+strip*scale,-.41);
    float front=smoothstep(.03,.36,-n.x)*smoothstep(13.57,14.,en.y);
    float use=front*smoothstep(.067,.65,wall.a);
    float mask=smoothstep(.06,.46,xy.x);
    float blend=smoothstep(15.36,16.13,en.y);
    float top=smoothstep(8.21-.61*blend,8.69-.61*blend,p.y);
    float up=smoothstep(.047,.63,n.y)*top*mask*smoothstep(.08,.61,shelf.a);
    vec3 blind=jointStone(p,n,1.-dry,.12);
    vec3 face=pow(max(vec3(.046),wall.rgb),vec3(2.17));
    vec3 deck=pow(max(vec3(.046),shelf.rgb),vec3(2.17));
    // Deep joint shadow across the broken transverse course. Mix
    // the registered plate with the same wet mineral as the bed.
    vec3 mineral=mix(.74*blind,face*1.04,use);
    float slit=abs(p.y-6.39+.26*(rough.b-.41)+.14*sin(1.86*en.y));
    mineral*=.43+.57*smoothstep(.024,.143,slit);
    float gritLight=clamp(.98+.84*(rough.b-.5)+.78*fine*(grit-.5)+.73*(grain2-.14),.34,1.74);
    color=mix(mineral,pastureTint(deck)*1.05,up)*gritLight;
    color*=1.+.35*blend*top;
    moss=smoothstep(.021,.103,color.g-color.b);
    evidence=.74+.23*max(use,up);
  }else if(cliff>3.5){
    vec2 uv=vec2((en.y+1.28)/12.8,1.-(10.48-p.y)/8.96);
    vec4 site=texture2D(pierPhoto,vec2(uv.x,.5+.5*uv.y),-.37);
    float face=smoothstep(-.08,.33,-n.x);
    float cover=smoothstep(.045,.74,site.a)*face;
    // This area was clear in the old 1600 x 2240 chart. It now stores
    // the two isolated north return panels, with a gutter on all sides.
    if(uv.x<.36&&uv.y<.44)cover=0.;
    vec3 lobe=pow(max(site.rgb,vec3(.037)),vec3(2.15));
    vec3 blind=jointStone(p,n,1.-dry,.053+.43*v.z);
    color=mix(blind*.49,lobe*(.963+.43*(grain2-.18)+.34*(grit-.49)*fine),cover);
    moss=mix(moss,smoothstep(.016,.19,site.g-site.b),cover);
    vec2 above=(en-vec2(44.,-2.))/vec2(20.,28.);
    vec4 deck=texture2D(pierPhoto,above,-.63);
    float cap=deck.a*smoothstep(.19,.82,n.y)*smoothstep(6.09,8.29,p.y);
    float light=.89+.68*(rough.g-.46)+.38*fine*(grit-.51);
    color=mix(color,pow(deck.rgb,vec3(2.12))*light,cap);
    moss=mix(moss,smoothstep(.043,.21,deck.g-deck.b),cap);
    evidence=.83+.17*cover;
    if(v.z<-.5){
      float wet=1.-smoothstep(.027,.182,v.w+.063*(rough.r-.49)-(.039+.058*(1.-smoothstep(49.,51.,en.x)))*(stage-1.));
      float mossEdge=(-.68-v.z)/.81+.67*(rough.r-.49)+.45*(grit-.53)*fine;
      float growthBand=smoothstep(.5,.783,mossEdge-.13*n.y+.31*cleavage.r+.18*micro.a);
      vec3 chips=jointStone(p,n,.23,.16);
      vec3 slate=vec3(.212,.168,.107)*(.31+.77*grain2+1.41*(tone-.14)+.29*rough.a);
      vec3 turfColor=vec3(.187,.146,.031)*(.42+1.56*growth.g+.57*(rough.r-.42));
      float narrow=min(abs(sin(3.88*en.x-6.44*en.y+1.29*rough.r)),abs(sin(5.6*en.x+2.51*en.y+.61*rough.a)));
      vec3 material=mix(.39*slate+.46*chips,turfColor,growthBand);
      vec4 ground=texture2D(bankPhoto,bankUV(en),-.52);
      float blend=smoothstep(44.,44.37,en.x)*smoothstep(-2.,-1.59,en.y);
      ground=mix(ground,deck,blend*smoothstep(.08,.52,deck.a));
      float cover=smoothstep(.17,.72,n.y)*smoothstep(.34,.72,ground.a);
      material=mix(material,pow(max(ground.rgb,vec3(.053)),vec3(2.19)),.71*cover);
      material*=.48+.52*smoothstep(.04,.18+pixels,narrow);
      material*=clamp(.96+.89*(rough.a-.49)+.61*cleavage.r+.62*fine*(grit-.49),.47,1.78);
      color=material*(1.91-1.12*wet);
      moss=growthBand;
      evidence=.89;
    }
  }else if(cliff>2.5){
    // The open face of the bend upstream is a dark scree bank. Blend
    // the crest into the same aerial grass and seasonal tint as land.
    float coat=smoothstep(.13,.87,v.z+.22*(micro.a-.5)+.43*(rough.b-.5));
    vec3 field=texture2D(bankPhoto,bankUV(en),-.41).rgb;
    vec3 pasture=pastureTint(pow(max(field,vec3(.08)),vec3(2.17)));
    float mineral=.8+1.19*(grain2-.19)+.83*(rough.b-.45)+.36*(grit-.46);
    float bed=abs(fract(.72*p.y-.12*p.x+.23*rough.b+.31*cleavage.g)-.5);
    float layer=.46+.54*smoothstep(.014,.114+pixels*.45,bed);
    vec3 core=vec3(.061,.057,.049)*max(.16,mineral)*max(.21,rugged)*layer;
    core+=min(vec3(.116),ash*.19+vec3(1.,.89,.73)*.23*(speck+chip));
    color=mix(core,pasture*(1.13+.58*(grit-.4)+.35*(rough.a-.47)),coat);
    float shoulder=1.-smoothstep(17.,42.,dist);
    shoulder*=smoothstep(20.13,21.41,p.y)*(1.-smoothstep(28.,40.,p.x));
    bridgeVerge(color,n,coat,.89*shoulder);
    moss=coat;
  }else if(cliff>1.5){
    // Station and elevation within the downstream stereo chart. Its
    // alpha rejects the water and foreground in both source images.
    vec2 uv=vec2((en.y+6.)/4.4,(p.y-2.6)/5.8);
    vec4 site=texture2D(spillPhoto,uv,-.37);
    float face=smoothstep(-.08,.4,-n.x);
    float cover=smoothstep(.014,.81,site.a)*face;
    vec3 strata=pow(site.rgb+vec3(.008,.01,.012),vec3(2.105));
    float black=face*(1.-smoothstep(.34,.78,n.y));
    color=mix(color,ash*.54+.005*rough.r,.8*black);
    color=mix(color,strata*(.98+.24*(grain2-.14)+.21*(grit-.5)*fine),.985*cover);
    evidence=max(cover,.81*black);
    moss*=1.-.71*cover;
  }else if(cliff>.5&&p.y>14.96&&p.y<21.1){
    vec2 st=vec2((p.z+21.)/40.,(p.y-15.)/6.);
    vec4 recovered=texture2D(brink,vec2(st.x*(2360./brinkExtent.x),.5+.5*clamp(st.y,.002,.998)),-.41);
    evidence=smoothstep(.09,.76,recovered.a)*cliff*smoothstep(.02,.54,-n.x);
    vec3 basaltTone=pow(max(recovered.rgb,vec3(.042)),vec3(2.14));
    color=mix(color,basaltTone*(.96+.32*(grain2-.15)+.22*(grit-.5)*fine),.94*evidence);
    moss*=1.-.84*evidence;
  }
  if(v.z< -1.97&&v.z> -3.04){
    vec2 field=vec2(en.x,en.y*.74+p.y*.83);
    vec3 stalk=texture2D(turf,field*.344,-.44).rgb-.5;
    vec3 thatch=texture2D(turf,en*.0827,-.54).grb-.5;
    float grain=1.05*stalk.g+.78*thatch.g+.43*stalk.b+.63*(growth.g-.22)+.34*cleavage.r;
    float depth=smoothstep(.11,.92,-2.-v.z+.29*stalk.g+.19*(grit-.5));
    vec3 sampleTurf=texture2D(bankPhoto,bankUV(en),-.41).rgb;
    vec3 photo=pow(clamp(sampleTurf,vec3(.083),vec3(.63)),vec3(2.19));
    vec3 meadow=vec3(.128,.147,.032);
    vec3 stalks=mix(photo,meadow,.43+.42*v.y);
    vec3 straw=stalks*max(.21,.92+1.34*grain+.73*(grit-.5)*fine);
    vec3 peat=vec3(.041,.025,.014)*max(.26,1.16+.37*grain+.84*cleavage.r);
    moss=1.;
    color=mix(peat,pastureTint(straw),depth);
    n=normalize(n+.35*vec3(stalk.r,thatch.b,stalk.g));
  }else if(v.z< -3.99&&v.z> -4.99){
    // Local apron: the older bank image projects bright foam from the
    // opposite side onto this gravel. Use the rock's own wetness and
    // moss cover instead. weather.z is -4 minus the coverage fraction.
    float coat=-4.-v.z+.24*n.y+.28*(rough.a-.5)+.33*cleavage.g+.15*micro.g;
    moss=smoothstep(.396,.718,coat)*smoothstep(-.026,.45,v.w);
    float chips=.83+.49*(mass-1.)+.76*(grain2-.17)+.61*cleavage.b+.33*(grit-.5)*fine;
    vec3 grey=mix(vec3(.027,.031,.037),vec3(.206,.197,.184),v.y);
    vec3 face=grey*max(.21,chips)*mix(.69,1.,dry)*mix(.61,1.,cavity);
    vec3 lichen=vec3(.176,.169,.038)*(.34+1.18*growth.g+.51*rough.b);
    face*=.78+.46*rugged;
    face+=dry*.38*vec3(.9,.86,.76)*(chip+line*line);
    color=mix(face,lichen*max(.31,chips),moss);
  }else if(cliff<4.5&&en.x>-.6&&en.x<38.7&&abs(en.y-4.)<19.3&&p.y>10.31&&p.y<20.88){
    vec4 south=bankFace(p,n);
    float weight=south.a*(.963-.21*evidence);
    float shade=clamp(1.07+.33*(grit-.52)*fine+.27*(rough.b-.4),.69,1.47);
    float wetFace=smoothstep(11.,13.,p.y)*(1.-smoothstep(6.2,9.,en.y))*(1.-smoothstep(4.3,9.2,en.x));
    color=mix(color,south.rgb*shade*(1.+.45*wetFace),weight);
    evidence=max(evidence,weight);
    moss*=1.-.77*weight;
  }
  float front=cliff>4.5&&cliff<5.5?evidence:0.;
  if(cliff<.5&&en.y>4.36&&en.y<7.74&&en.x>1.89&&en.x<5.11&&p.y>10.66){
    // The lower return is almost vertical below the impact of the
    // short drop. Break up the smooth face into wet basalt and moss.
    float apron=smoothstep(4.38,5.31,en.y)*(1.-smoothstep(7.25,7.73,en.y));
    float growth=.21+.41*smoothstep(13.2,18.,p.y)+.51*(rough.g-.47);
    vec3 face=jointStone(p,n,.79,growth);
    float t=smoothstep(.0,.211,growth-.39+.24*cleavage.r);
    face=mix(face,face*vec3(1.61,1.71,.85),t);
    color=mix(color,face*(.92+1.21*cleavage.r+.57*(grit-.49)),apron*(1.-smoothstep(.45,.83,n.y)));
  }
  bool island=en.x<5.6&&en.x>-.1&&en.y> -3.39&&en.y<5.64&&p.y>11.3&&cliff>.5&&cliff<1.5;
  bool tuft=v.z< -13.&&cliff>.5;
  bool outer=en.x<9.2&&en.x>.8&&en.y>6.16&&en.y<19.21&&p.y>10.6&&cliff>.5&&cliff<1.5;
  if(cliff<4.5&&(island||tuft||outer||(en.x<5.5 && en.x>.2 && en.y< -10.7 && en.y> -20.2 && p.y>11.8))){
    vec2 uv=outer?vec2(jointUV.x,.5+.5*jointUV.y)
      :vec2((tuft?7.+2.*jointUV.x:7.*jointUV.x)/9.,.5*jointUV.y);
    vec4 site;
    if(island||tuft||outer){
      site=texture2D(nosePhoto,uv,-.38);
    }else{
      // Blend two crops of the same measured wall chart by azimuth
      // and coverage, retaining the same geometry at every angle.
      vec2 grid=jointUV*vec2(1755.,1467.)-vec2(0.,43.);
      vec2 extent=vec2(2880.,1424.);
      vec2 mainUV=clamp(grid-vec2(144.,0.),vec2(3.),vec2(1533.,1421.));
      vec2 southUV=clamp(grid+vec2(1312.,0.),vec2(1539.,3.),vec2(2877.,1421.));
      vec4 mainFace=texture2D(elbowPhoto,mainUV/extent,-.46);
      vec4 southFace=texture2D(elbowPhoto,southUV/extent,-.41);
      float flank=smoothstep(.21,.681,ray.z)*(1.-smoothstep(.714,.91,ray.z));
      float gate=flank*(1.-smoothstep(.12,.51,ray.y))*smoothstep(-.13,.88,ray.x);
      float share=mix(.034,.978,gate);
      float y=mainFace.a*(1.-share);
      float z=southFace.a*share;
      float gain=z/max(.0001,y+z);
      site=mix(mainFace,southFace,gain);
      site.a=max(y+z,.82*max(mainFace.a,southFace.a));
      site.rgb*=vec3(1.085,1.09,1.072);
    }
    vec2 edge=min(jointUV,1.-jointUV);
    front=smoothstep(.003,.019,min(edge.x,edge.y))*smoothstep(.043,.87,site.a);
    vec3 mineral=pow(max(vec3(.028),site.rgb),vec3(2.16));
    float grain=1.12+.28*(grain2-.16)+.34*(grit-.5)*fine+.15*cleavage.b;
    if(island||tuft||outer){
      float cracks=.27*rough.b+.13*rough.a+.18*micro.b;
      float coat=.18+.26*moss+cracks*.45;
      vec3 host=jointStone(p,n,.88,coat);
      // The bottom is recessed and mostly in spray. Fade to the
      // surveyed stone only where two views or a dry face support it.
      float shadow=.49+.48*smoothstep(12.,17.84,p.y);
      color=mix(color,host*shadow,.86);
      float near=1.-smoothstep(4.1,11.2,dist);
      grain*=.92+near*(.37*(rough.a-.49)+.43*cleavage.g+.39*cleavage.r+.33*(grit-.47));
      if(outer){
        grain*=1.28+.23*(rough.g-.48);
        // Continue the mineral grain beneath the last visible ledge,
        // without stretching the last texel of the lichen down to the pool.
        float rim=1.-smoothstep(13.,16.1,p.y);
        vec3 flecks=jointStone(p.zyx+vec3(.86,1.2,8.3),n.zyx,.68,coat);
        color=mix(color,(host*.31+.41*flecks)*max(.42,.78+.66*cleavage.r+.54*cleavage.b+.33*rough.a),.76*rim);
      }
      if(tuft){
        float fresh=smoothstep(13.2,17.2,p.y)*smoothstep(.11,.48,coat+.16*n.y);
        color=mix(color,vec3(.078,.081,.025)*(.29+1.46*rough.g),.51*fresh);
        float hair=.34*micro.b+.51*growth.g+.29*(grit-.39);
        grain*=clamp(.89+.89*fine*(hair-.42),.49,1.62);
      }
    }
    color=mix(color,pastureTint(mineral*grain),front*.987);
    evidence=max(evidence,front);
    moss*=1.-.82*front;
  }
  if(cliff>.46&&cliff<4.5&&en.x<5.61&&en.y< -9.8&&en.y> -19.34&&p.y>10.6){
    float cap=smoothstep(18.71,20.49,p.y);
    float spray=(1.-smoothstep(12.38,16.67,p.y))+.51*smoothstep(-13.,-11.,en.y);
    float close=smoothstep(-19.26,-17.45,en.y)*(1.-smoothstep(-10.25,-9.84,en.y));
    float coat=.19+.34*cap+.16*moss+.13*rough.b;
    float side=smoothstep(-13.55,-12.08,en.y)*smoothstep(.11,.61,n.z);
    float dry=1.-smoothstep(.06,.8,front);
    float blind=max(1.-smoothstep(.07,.82,evidence),side);
    vec3 material=jointStone(p,n,min(1.,spray),coat);
    float sideWet=smoothstep(-12.74,-11.97,en.y)*(1.-smoothstep(-11.6,-11.28,en.y))
                 *smoothstep(13.47,15.53,p.y)*(1.-smoothstep(18.22,18.75,p.y));
    color=mix(color,material,close*(.047+.927*dry*blind));
    vec3 sideStone=jointStone(p,n,.95,.29);
    float flankGrowth=smoothstep(-12.846,-12.217,en.y)*(1.-smoothstep(-11.57,-11.31,en.y));
    flankGrowth*=smoothstep(16.11,16.78,p.y)*(1.-smoothstep(17.89,18.47,p.y));
    vec2 strip=vec2(.61*en.x+.72*en.y,p.y);
    vec3 scan=cushion(strip*1.18);
    float track=noise(vec2(18.*strip.x,3.64*strip.y)+.57*scan.gr);
    float leaf=smoothstep(.21,.87,.61*scan.b+.51*track+.26*(growth.g-.31)-.11*front);
    vec3 cover=vec3(.081,.096,.016)*(.41+1.58*growth.g+1.79*(scan.b-.45)+.67*(micro.a-.5));
    vec3 damp=mix(.59*sideStone,pastureTint(max(cover,vec3(.007))),leaf*flankGrowth);
    color=mix(color,damp*(.66+.91*rough.g),max(flankGrowth,sideWet)*(1.-.63*front));
  }
  float depth;
  vec4 soil=landingSurface(p,n,depth);
  if(en.x> -6.92&&en.x<3.31&&en.y> -11.41&&en.y< -2.02&&p.y>11.81){
    // Little soil builds up in the channels. Long, saturated moss
    // strands grow on the edges, while the tops hold pale lichen.
    float side=smoothstep(-11.41,-10.76,en.y)*(1.-smoothstep(-2.93,-2.02,en.y));
    float shelf=smoothstep(11.81,15.48,p.y)*side;
    float shoulder=smoothstep(-9.71,-9.21,p.z)*(1.-smoothstep(-8.,-7.43,p.z));
    float spur=smoothstep(-4.51,-3.61,p.z);
    float seam=.72-.31*shoulder-.31*spur;
    float over=1.-smoothstep(1.74,2.14,19.34-p.y);
    float valley=smoothstep(.08,.83,v.z+.23*micro.b+.33*(rough.a-.5));
    float streak=smoothstep(.0,1.,.42*growth.r+.29*micro.a+.57*rough.g+.31*cleavage.r);
    float edge=1.-smoothstep(.42,.75,streak+.22*grain2);
    vec3 split=jointStone(p,n,.58,.04);
    vec3 slab=mix(vec3(.012,.015,.015),split,.51+.42*rough.g);
    float wet=(1.-smoothstep(.02,.72,v.w))*(1.-.81*moss);
    float ledge=.65*smoothstep(-.06,.78,n.y)+.24*spur+.094*over;
    float cover=smoothstep(seam-.12,seam+.47,.42*valley+.72*streak+.33*ledge+.147*edge);
    float noise=.54*rough.b+.49*micro.a+.16*growth.g+.31*cleavage.g;
    float fold=clamp(1.+.79*(noise-.54)+.67*cleavage.r+.43*(grit-.5)*fine,.28,1.88);
    vec3 plant=mix(vec3(.072,.073,.015),vec3(.221,.234,.056),noise);
    plant*=mix(vec3(1.24,.89,.59),vec3(.91,1.14,.78),max(shoulder,spur));
    vec3 mat=mix(slab*(.69-.34*wet),plant,cover);
    mat+=vec3(.41,.377,.316)*max(.0,ledge)*smoothstep(.61,.947,noise+.26*speck+.19*chip);
    float coat=.74*shelf*(1.-.93*front);
    if(cliff>4.5)coat*=cliff>5.5?.21:.64;
    color=mix(color,mat*fold,coat);
    moss=mix(moss,cover,coat);
    color*=1.+shelf*(.19+.35*shoulder+.32*spur+.68*(fold-1.));
  }
  if(en.x> -2.76&&en.x<4.92&&en.y> -4.17&&en.y<6.21&&p.y>18.92){
    // The two overlapping atlas panels cover the 17 August 2021
    // exposed rock between the falls. Do not project lit water.
    vec2 chip=vec2(en.x+2.76,6.21-en.y)/.015;
    float blend=smoothstep(340.,352.,chip.y);
    vec2 uv0=vec2(820.+chip.x,354.-min(353.,chip.y));
    vec2 uv1=vec2(1352.+chip.x,354.-max(0.,chip.y-338.));
    vec4 site=mix(texture2D(brink,uv0/brinkExtent,-.34),
                  texture2D(brink,uv1/brinkExtent,-.34),blend);
    float face=smoothstep(.36,.74,min(n.y,grad.y+.13))*smoothstep(18.96,19.53,p.y);
    float coat=face*smoothstep(.02,.72,site.a)*(1.-.81*front);
    float fleck=smoothstep(.22,.66,rough.g-.32*micro.a+.23*cleavage.r+.45*(grit-.5));
    float grain=1.09+.57*(grain2-.18)+.57*(grit-.49)*fine+.44*cleavage.g+.31*(fleck-.39);
    vec3 exposed=pow(max(site.rgb,vec3(.036)),vec3(2.14))*grain*vec3(1.18,1.062,.817);
    vec3 cut=jointStone(p,n,.47,.28+.21*rough.b);
    float knee=smoothstep(19.09,19.52,p.y)*(1.-face)*smoothstep(.05,.68,site.a);
    color=mix(color,cut*(.97+.57*fleck+.46*cleavage.r),.68*knee);
    color=mix(color,pastureTint(exposed),coat);
    moss=mix(moss,smoothstep(.072,.21,site.g-site.b),coat);
    evidence=max(evidence,coat);
  }
  if(en.x>.26&&en.x<3.17&&en.y> -10.1&&en.y< -7.31&&p.y>18.71){
    vec2 pixel=vec2(en.x+3.534254,-5.279169-en.y)/.016;
    vec4 site=texture2D(brink,vec2(1894.+pixel.x,354.-pixel.y)/brinkExtent,-.51);
    float mat=smoothstep(18.88,19.3,p.y)*smoothstep(.07,.66,site.a);
    mat*=smoothstep(-.05,.67,n.y)*(1.-.8*front)*(tuft?.34:1.);
    vec3 fern=pow(max(vec3(.037),site.rgb),vec3(2.04));
    float hair=.88+.82*(rough.a-.45)+.53*grain2+.58*cleavage.r+.71*(grit-.5)*fine;
    color=mix(color,pastureTint(fern)*clamp(hair,.51,1.79),mat);
    moss=mix(moss,1.,mat);
    evidence=max(evidence,mat);
  }
  if(tuft){
    // Colour is tied to the dry wall chart and the surveyed green patch on
    // the top. The separate detail normal follows the fold at the brink.
    float arc=v.z+18.;
    vec2 plane=vec2(v.y*7.6,arc);
    float ledge=1.-smoothstep(1.,1.43,abs(7.6*(v.y-.5)));
    vec3 cluster=cushion(mat2(.96,.28,-.28,.96)*plane*1.84);
    vec3 tuft2=cushion(mat2(.74,-.67,.67,.74)*plane*.714);
    float curl=smoothstep(-.173,.389,arc+.09*(rough.g-.5)+.073*(cluster.b-.5));
    float crown=smoothstep(16.87,19.15,p.y);
    float bottom=smoothstep(12.48,15.32,p.y);
    float tip=.49*cluster.b+.47*tuft2.b+.04*micro.a;
    float branch=noise(plane*11.4+.62*tuft2.rg);
    float cell=noise(plane*24.1+1.17*cluster.rg);
    float pad=.29*branch+.23*cell+.39*tuft2.b+.13*micro.b;
    float hue=smoothstep(.36,.64,pad+.11*(rough.r-.48));
    vec3 fresh=mix(vec3(.083,.144,.024),vec3(.211,.233,.063),hue);
    vec2 pix=vec2(en.x+3.534254,-5.279169-en.y)/.016;
    vec4 topSite=texture2D(brink,vec2(1894.+pix.x,354.-pix.y)/brinkExtent,-.48);
    float known=curl*smoothstep(.09,.66,topSite.a);
    fresh=mix(fresh,pow(max(topSite.rgb,vec3(.04)),vec3(2.24))*vec3(.84,.84,.71),known*.73);
    fresh*=.67+.38*crown;
    float weight=mix(.58,.23,front)+.225*curl;
    vec3 slab=jointStone(p,n,.71,.19+.3*pad);
    float colorRunout=1.-smoothstep(.14,.82,ledge+.27*(pad-.41));
    color=mix(color,slab,.72*colorRunout);
    weight*=1.-.81*colorRunout;
    color=mix(color,pastureTint(fresh),weight*bottom);
    vec3 tangent=normalize(vec3(curl,.94-curl,.0)+.067*N);
    vec2 slopes=(cluster.rg-.5)*1.34+(tuft2.rg-.5)*1.12;
    vec3 normal=normalize(.74*N+.26*n+fine*(tangent*slopes.y+vec3(0.,.0,slopes.x)));
    n=normalize(mix(n,normal,.79*bottom));
    float tufts=1.+(2.51*(tip-.5)+.79*(branch-.5)+.65*(cell-.5))*(.64+.52*fine);
    float dew=smoothstep(.18,.74,pad)*ledge*(1.-.79*curl)*bottom;
    vec3 lift=mix(vec3(.89,1.26,.59),vec3(1.31,1.44,.81),hue);
    color*=mix(vec3(1.),lift*(.87+.52*pad),dew*(1.-.87*autumn));
    color*=mix(1.,clamp(tufts,.24,1.98)*(1.13+.21*crown),bottom);
    moss=max(moss,.93*bottom);
    evidence=max(evidence,.87*bottom);
  }
  if(cliff>4.5){
    // The top and both steep sides see a different projection. The
    // survey determines the large shapes. The repeating 3 m scan only
    // supplies small fractures, weathering, and lichen on the substrate.
    vec3 st=p*.392+vec3(.31,.19,.76);
    vec4 a=flake(st.zy),b=flake(st.xz+vec2(.272,.308)),c=flake(st.xy);
    vec4 scanned=a*w.x+b*w.y+c*w.z;
    vec3 db=w.x*vec3(.0,a.b-.5,a.g-.5)
           +w.y*vec3(b.g-.5,.0,b.b-.5)+w.z*vec3(c.g-.5,c.b-.5,.0);
    vec3 st2=1.672*p.zyx+vec3(.2,.39,.14);
    vec4 x=flake(st2.xy),y=flake(st2.xz),z=flake(st2.zy);
    vec4 gritMap=x*w.x+y*w.y+z*w.z;
    vec2 normalTap=gritMap.gb-vec2(.526,.52);
    float granule=gritMap.r-.542;
    vec2 saltUV=vec2(p.x-.59*p.z+.23*p.y,p.y-.37*p.x+.93*p.z);
    float salt=flake(saltUV*4.25).r-.539;
    float softness=smoothstep(.38,.86,moss);
    float small=1.-smoothstep(.022,.12,pixels);
    float crumb=clamp(.96+3.11*(scanned.r-.54)+(3.66*granule+1.79*salt)*small,.103,2.16);
    float veins=.43*scanned.a+.49*gritMap.a+.32*granule+.41*salt+.24*(rough.b-.49);
    float broken=smoothstep(.58,.819,veins);
    float wet=1.-smoothstep(18.69,20.12,p.y+.21*crumb);
    float amount=mix(.73,1.,small)*(1.-.19*softness);
    if(cliff>7.5)amount*=.51;
    float exposed=smoothstep(.01,.39,n.y)+.39*abs(n.z)+.62*abs(n.x);
    float pale=.77*exposed*broken*(1.-.64*wet)*(1.-.71*softness);
    vec3 rime=vec3(.426,.363,.263)*clamp(1.+.67*(grain2-.17)+.94*(scanned.r-.51),.23,1.56);
    color=mix(color*vec3(cliff>7.5?.93:1.19,1.,.94),rime,pale);
    if(cliff<6.5){
      float ink=1.-smoothstep(.26,.49,scanned.r+.68*granule+.27*salt-.219*abs(n.y));
      vec3 core=clamp(vec3(.075,.052,.039)*(.68+grain2+.48*(rough.a-.5)+.27*granule),.001,1.);
      float crust=.12+.33*(1.-softness)*smoothstep(.38,.81,n.y+.32);
      color=mix(color,core,crust);
      color*=1.-.57*ink;
    }
    color*=mix(1.,crumb,amount);
    vec3 facets=vec3(normalTap.xy,-normalTap.y)*small;
    vec3 perturb=2.41*db+2.08*facets;
    n=normalize(n+amount*(perturb-n*dot(perturb,n)));
  }
  if(cliff>5.5&&cliff<6.5&&en.y> -11.095&&en.y< -9.43&&p.y>15.79&&p.y<19.365){
    // Damp stone between the two summer threads, 96 samples per metre.
    // Confidence vanishes on spray, the upper rim and the occluding wing.
    vec2 plate=vec2(en.y+11.095,19.365-p.y)*96.;
    vec4 mark=texture2D(brink,(vec2(646.,349.)+plate*vec2(1.,-1.))/brinkExtent,-.38);
    float side=1.-smoothstep(.42,.76,abs(en.x-1.54));
    float edge=min(min(plate.x,160.-plate.x),min(plate.y,344.-plate.y));
    float seat=side*smoothstep(.24,21.,edge);
    float strength=smoothstep(.023,.786,mark.a)*seat;
    float head=smoothstep(18.22,18.94,p.y);
    float valley=p.z+.058*(rough.a-.5)+.062*(p.y-18.)-.053;
    float line=smoothstep(-10.04,-9.875,valley)*(1.-smoothstep(-9.618,-9.51,valley));
    vec2 uv=vec2(p.z+.26*p.x,p.y-.27*p.x);
    vec3 lush=cushion(uv*1.34);
    vec3 clump=cushion(mat2(.78,.625,-.625,.78)*uv*.713);
    float tuft=.72*lush.b+.28*clump.b;
    strength*=smoothstep(.01,.771,mark.a+.36*(tuft-.5)+.19*(micro.r-.48));
    float dark=smoothstep(.024,.098,mark.g-mark.b+.169*(tuft-.49));
    float grain=clamp(1.17+3.67*(tuft-.5)+1.12*(grit-.49)+.41*cleavage.r,.26,2.39);
    vec3 leaf=pow(max(vec3(.022),mark.rgb),vec3(2.09))*vec3(1.17,1.234,.39);
    vec3 plant=pastureTint(leaf)*(1.42+.44*dark)*grain*mix(vec3(1.),vec3(1.61,1.57,.48),head);
    vec3 rockWet=mix(color,vec3(.012,.023,.038)*(.76+.78*rough.a+.43*cleavage.r),.72);
    float ridge=smoothstep(-10.63,-10.44,p.z)*(1.-smoothstep(-10.18,-9.99,p.z));
    float smoked=smoothstep(16.38,17.11,p.y)*(1.-smoothstep(18.36,18.63,p.y));
    vec3 mineral=mix(rockWet,mark.rgb*mark.rgb,.73);
    mineral*=.91+head*.74-.37*ridge*smoked;
    // A thin film slides down the joints. Slow the ballistic clock
    // for the adherent water. Keep creases fixed and move the highlights.
    float h=sqrt(max(.0,(19.32-p.y)/4.905));
    float fall=h*1.7-seconds;
    float lateral=en.y+.023*cleavage.r+.052*(micro.b-.41)+.019*(rough.a-.47);
    vec2 bed=vec2(5.7*lateral,1.674*fall);
    vec4 film=texture2D(waves,bed+.054*rough.gb);
    float jet=smoothstep(.21,.81,.69*film.a+.43*film.g+.26*cleavage.g+.38*(tuft-.51));
    float streak=noise(vec2(90.4*lateral+.52*film.b,12.44*fall));
    float glint=noise(vec2(63.1*lateral+1.74*film.a,51.*fall+.68*streak));
    float flow=smoothstep(.564,.76,.69*streak+.28*glint+.17*jet);
    float glow=smoothstep(.41,.86,.47*rough.b+.71*flow+.23*(grit-.48));
    color=mix(color,vec3(.009,.013,.003)*grain,smoked*ridge*(.79+.19*glow)*seat);
    color*=1.+(.34+.94*jet)*head*seat;
    color=mix(color,mix(mineral,plant,dark),.91*strength);
    moss=mix(moss,dark,strength);
    float glowTop=smoothstep(17.24,17.63,p.y)*(1.-smoothstep(18.81,19.07,p.y));
    float right=(1.-.91*moss)*line*seat;
    float rivulet=smoothstep(.31,.731,jet*.54+.44*film.g+.23*flow);
    right*=.19+.93*glowTop*rivulet;
    color=mix(color,color*vec3(.52,.74,.47),right);
    color+=vec3(.081,.083,.066)*jet*right*(.12+.45*film.g+.092*glint);
    float polish=(.112+.89*flow)*right;
    color+=vec3(.48,.48,.394)*polish*glow*(.09+.81*glint+.128*head);
    color+=vec3(.36,.397,.364)*flow*flow*flow*right*(.28+.86*glint);
    vec3 tip=vec3(clump.g-.5,lush.rg-.5);
    n=normalize(n+1.41*tip*strength*dark);
  }
  float path=soil.a*smoothstep(.06,.66,n.y)*(1.-evidence);
  color=mix(color,pastureTint(pow(soil.rgb,vec3(2.17))),path);
  n=normalize(n+.26*vec3(micro.x-.5,rough.x-.5,rough.y-.5)+.13*vec3(micro.g-.5,micro.r-.5,rough.a-.5));
  // The narrow black steps above the south tongue are scoured,
  // with just a strip of green along the lip facing away from the flow.
  if(en.x>54.6&&en.x<61.5&&en.y> -5.97&&en.y<.6&&p.y>5.79){
    float scoured=smoothstep(54.6,55.93,en.x)*(1.-smoothstep(60.02,61.5,en.x));
    scoured*=smoothstep(-5.94,-5.16,en.y)*(1.-smoothstep(-.24,.6,en.y));
    scoured*=smoothstep(5.79,6.73,p.y)*(1.-smoothstep(8.33,9.37,p.y));
    float floor=.83+.49*(micro.g-.5)+1.08*(rock.g-.26)+.86*(texture2.r-.34);
    float gap=smoothstep(.37,.65,.27*micro.b+.72*rough.g+.37*texture2.b);
    vec3 stepRock=vec3(.057,.048,.043)*clamp(floor,.14,1.45)*(.55+.66*gap);
    color=mix(color,stepRock,scoured*(1.-.63*moss)*.91);
    moss*=1.-.64*scoured;
  }
  n=landingNormal(p,n,depth*path);
  color*=mix(springBasalt(p,n),1.,clamp(moss,.0,1.));
  float ao=v.x*(.81+.19*dry);
  ao=mix(ao,.96,front*.89);
  if(cliff>3.5&&cliff<4.5&&v.z< -5.12&&v.z> -5.48)ao=mix(ao,.92,.64);
  vec3 col=surface(color,n,mix(.59,.95,dry))*ao;
  col=mix(col,surface(color,vec3(0.,1.,0.),.34),.24*front);
  float shine=pow(1.-max(0.,min(1.,-dot(n,ray))),4.);
  vec3 r=reflect(ray,n);
  float glint=pow(max(0.,dot(sunDir,r)),118.);
  col+=(1.-moss)*(.89-.76*dry)*ao*(.084*shine+.21*glint)*mist(r);
  if(stage>1.&&cliff>4.5&&cliff<7.5&&en.x< -1.36&&p.y>19.29){
    // The top of the large block stays exposed. The next wet caps
    // alternate between a thin glaze and white water.
    float track=smoothstep(-5.94,-4.84,en.x)*(1.-smoothstep(-2.12,-1.4,en.x));
    float wet=track*smoothstep(-9.13,-7.76,en.y)*(1.-smoothstep(-4.13,-2.63,en.y));
    float above=p.y+.119*(rough.a-.46)+.152*(micro.g-.48);
    float flood=wet*smoothstep(19.29,19.61,p.y)*(1.-smoothstep(20.29,20.63,above));
    float clear=clamp(.012+.091*shine+.27*glint+.041*grit,.0,.33);
    col=mix(col,col*vec3(.229,.258,.291)+clear*mist(r),flood);
  }
  // A dark, polished band follows the free surface on the pool cobbles.
  // Break it with rivulets to avoid a uniform rim around the entire bank.
  float soaked=1.-smoothstep(.022,.24,v.w+.14*(micro.b-.5)+.09*(rough.a-.5));
  float film=soaked*(.41+.59*rough.b)*(1.-.61*moss);
  if(cliff>5.5)film*=.16+.44*rough.g;
  col=mix(col,col*.65+mist(r)*(.039+.32*shine+.13*glint),film);
  // Staining and trickles on the sides of the two dividing ribs.
  // Resolve the wet film on the actual exposed faces. Its streaks
  // follow the downslope time and the irregular joint pattern.
  if(p.y>10.8&&p.y<19.83&&p.x> -8.6){
    float left=(1.-smoothstep(.78,1.15,abs(p.z+8.54)))*(1.-smoothstep(1.27,1.91,abs(p.x+1.93)));
    float center=(1.-smoothstep(2.83,3.99,abs(p.z-1.26)))*smoothstep(.53,1.47,-p.x);
    float exposure=(left+center)*(.27+.73*basaltFace)*smoothstep(10.82,11.42,p.y)*(1.-.8*evidence);
    if(exposure>.005){
      float across=.84*p.z-.47*p.x+.11*cleavage.r+.16*(micro.a-.49);
      float drop=sqrt(max(0.,19.55-p.y)/4.905);
      vec2 track=vec2(across*2.46+.19*rough.b,.71*(drop-seconds)+.18*micro.b+.24*rough.z);
      vec4 drops=texture2D(waves,track);
      float green=smoothstep(.36,.81,v.z+.34*growth.g+.26*micro.a+.48*cleavage.r+.38*(rough.b-.5));
      float speckle=smoothstep(.39,.86,.41*micro.a+.24*grain2+.49*rough.b+.32*(grit-.5));
      vec3 mossy=vec3(.167,.165,.039)*(.13+.77*growth.g+.58*grain2+.51*rough.a+.49*(grit-.51));
      vec3 stone=vec3(.077,.063,.047)*(.16+.71*mass+.91*fine*speckle);
      col=mix(col,surface(mix(stone,mossy,green),n,.84)*ao,exposure*(.39+.31*green));
      float wet=.76*drops.a+.28*micro.b+.22*rough.b;
      float run=smoothstep(.71,.98,wet+.15*(drops.b-.5));
      float gloss=smoothstep(.28,.74,drops.b+.27*(micro.a-.5));
      col+=exposure*(.003+.027*run*gloss+.022*shine)*mist(r)*(.31+rough.b);
      col=mix(col,surface(vec3(.65,.71,.73),vec3(.0,1.,.0),.76),
          exposure*left*run*(.022+.071*gloss));
    }
  }
  // The front shoulders of the two lower benches carry wet moss
  // and bright weathering at the surface. Deeper recesses stay dark.
  if(p.x< -52.&&p.x> -69.&&p.z<15.1&&p.y>2.18){
    float edge=smoothstep(52.,56.,-p.x)*(1.-smoothstep(64.,69.,-p.x));
    float dryRock=basaltFace*(1.-smoothstep(13.8,15.1,p.z))*edge;
    float cover=smoothstep(2.2,3.1,p.y)*(1.-smoothstep(9.31,10.3,p.y))*dryRock*(1.-evidence);
    float stain=.23*growth.g+.41*cleavage.b+.37*(rough.a-.5);
    float divisors=smoothstep(-1.,.43,p.z)*(1.-smoothstep(8.93,10.34,p.z));
    float band=abs(sin(1.81*p.y-.29*p.z+.095*p.x+.44*(rough.a-.46)));
    float strataSeam=1.-smoothstep(.02,.25+pixels,band);
    float groove=smoothstep(4.83,5.62,p.z)*(1.-smoothstep(7.24,7.62,p.z));
    float rim=smoothstep(.27,.69,v.z+.22*n.y+stain+.15*micro.a-.21*groove+.086*divisors);
    vec3 lichen=mix(vec3(.185,.147,.107),vec3(.195,.193,.054),rim);
    float light=.27+.47*mass+.51*(rough.a-.48)+.19*fine*(grit-.42);
    vec3 strata=surface(lichen*(.44+.74*rugged)*max(.16,light),n,.73)*ao;
    strata*=1.+.43*divisors*(.22+mass)-.39*strataSeam;
    col=mix(col,strata,cover*(.57+.29*rim));
    float crease=1.-smoothstep(.02,.146,abs(rough.a-.48+.19*cleavage.g));
    col*=1.-.34*crease*cover*(1.-.67*rim);
    // Reflected skylight reaches only the wet tips below the overhang.
    // Keep the return behind the thin threads as dark as the recesses
    // on either side, including the low stone beneath the spur.
    float lee=(1.-smoothstep(1.56,3.46,p.z))*(1.-smoothstep(4.69,6.11,p.y));
    float drip=smoothstep(5.75,7.29,p.z)*(1.-smoothstep(9.51,10.82,p.z));
    float shade=(.74*lee+.32*drip)*edge*(1.-smoothstep(7.63,9.75,p.y));
    col*=1.-shade*(1.06-.23*grit);
  }
  // The dark wet return is occluded by the shelf at 16.5 m.
  // Modulate the crawl of the reflected sky on its lower grooves.
  if(en.y< -8.5&&en.x<5.4&&p.y<16.4&&en.x> -1.&&en.y> -18.6){
    float cap=smoothstep(8.5,11.,-en.y)*(1.-smoothstep(3.51,5.4,en.x));
    cap*=smoothstep(-1.,1.,en.x)*smoothstep(-18.6,-15.85,en.y);
    float shadow=cap*(1.-smoothstep(11.44,14.19,p.y+.25*(rough.a-.49)));
    float stone=cap*(1.-smoothstep(11.2,12.3,p.y));
    col*=1.-shadow*(.78+.13*(rough.a-.54));
    col*=1.-.62*stone;
  }
  vec2 rib=p.xz+vec2(14.37,-6.35);
  if(dot(rib,rib)<4.8){
    vec2 roll=vec2(.56*seconds,.13*seconds);
    float tide=texture2D(waves,rib*.67+roll).a;
    float rim=1.-smoothstep(.0,.041,abs(v.w+.018*(tide-.5)));
    float gleam=smoothstep(.31,.78,tide+.31*(rough.a-.51));
    col=mix(col,mist(r)*(.47+.29*rough.a),rim*gleam*.23);
  }
  if(!tuft){${foregroundSkin}}
  vec2 offset=p.xz-craft.xz+sunDir.xz*(craft.y-p.y)/max(.18,sunDir.y);
  col*=1.-.39*flying*(lightMix.x+.58*lightMix.y)*exp(-dot(offset,offset)/sq(6.+.038*max(.0,craft.y-p.y)));
  gl_FragColor=vec4(air(col,ray,dist),1.);
  #include <colorspace_fragment>
}`

const {lerp,clamp}=T.MathUtils
const tau=Math.PI*2
const shape=x=>Math.sign(x)*Math.abs(x)**.73

// The north half of the lower dividing rib is recessed above a low
// toe. Its stepped profile constrains both the wet surface and the
// threads which detach from it. Easting in metres, evaluated at n, z.
export const spillFace=pierEast

// Orthographic projections into the refraction texture and the denser
// contact patch underneath the independent thread. Both see the actual
// top of every chip and slab even when the nearby water plane hides it.
function projectRock(xyz,indices,{w,h,stride,e,n,write}){
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
    const ax=(-xyz[a]-e)*stride,bx=(-xyz[b]-e)*stride,cx=(-xyz[c]-e)*stride
    if(Math.min(ax,bx,cx)>w-1||Math.max(ax,bx,cx)<0)continue
    const az=(xyz[a+2]-n)*stride,bz=(xyz[b+2]-n)*stride,cz=(xyz[c+2]-n)*stride
    if(Math.min(az,bz,cz)>h-1||Math.max(az,bz,cz)<0)continue
    const denom=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
    if(Math.abs(denom)<1e-6)continue
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.max(ax,bx,cx))
    const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),z1=Math.min(h-1,Math.max(az,bz,cz))
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/denom
      const v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/denom
      if(u>=0&&v>=0&&u+v<=1){
        const y=u*xyz[a+1]+v*xyz[b+1]+(1-u-v)*xyz[c+1]
        write(z*w+x,y,a,b,c,u,v)
      }
    }
  }
}
function strikeSurface(xyz,indices){
  const w=269,h=241,stride=48,patch=new Float32Array(w*h).fill(10.86)
  const west=4.14,south=1.73
  projectRock(xyz,indices,{w,h,stride,e:west,n:south,write:(k,y)=>{patch[k]=Math.max(patch[k],y)}})
  return (e,n)=>{
    const x=clamp((e-west)*stride,0,w-1),z=clamp((n-south)*stride,0,h-1)
    const i=Math.min(w-2,Math.floor(x)),j=Math.min(h-2,Math.floor(z)),k=j*w+i
    return lerp(lerp(patch[k],patch[k+1],x-i),lerp(patch[k+w],patch[k+w+1],x-i),z-j)
  }
}

// Angular blocks are cut into beds along surveyed shoulders. Disconnected
// gravel and rolling stones have a lower, more rounded silhouette.
export function banks(scene,uniforms,ground,bed,{upper,lower,lowerRim,shelf,profile,north,bench,south,spillBeds,slotBed,slotCut}){
  let rng
  const xyz=[],indices=[],weather=[]
  const blades=[],tuft=[],stems=[]
  const tufts=[]
  const h=ground.elevation
  const height=(e,n)=>{
    if(e>-6&&e<17)return e<upper(n)?19.49:10.86
    if(e>47&&e<72&&e<lower(n))return lerp(9.5,8.96,(e-47)/(lower(n)-47))
    if(e>47&&e<72)return lerp(2.29,2.1,clamp((e-lower(n))/(107-lower(n)),0,1))
    return profile(e)[2]
  }
  const bladesRandom=random(129874)
  function grass(e,n,z,r){
    const rnd=bladesRandom,straw=rnd()
    for(let j=0;j<8;j++){
      const start=blades.length/3
      const a=j*2.39+rnd()*.46,dx=Math.cos(a),dz=Math.sin(a)
      const l=r*(.52+.6*rnd()),x=-e+.23*l*dx,y=z-.13*l,v=n+.3*dz*l
      const width=.00084+r*.012
      const bend=.24+.74*rnd(),tip=rnd()*.091
      for(const sign of [-1,1]){
        blades.push(x-sign*width*dz,y,v+sign*width*dx)
        tuft.push(0,straw,tip)
      }
      for(const sign of [-1,1]){
        blades.push(x+l*(dx*bend*.29-.09)-sign*width*.67*dz,y+.53*l,v+l*dz*bend*.29+sign*width*.67*dx)
        tuft.push(.54,straw,tip)
      }
      blades.push(x+l*(dx*bend-.27),y+l*(1.11-.46*bend),v+l*dz*bend)
      tuft.push(1,straw,tip)
      stems.push(start,start+2,start+1,start+1,start+2,start+3,start+2,start+4,start+3)
    }
  }

  // The last two channels carry the per-stone lichen coverage and local
  // water height. Per-vertex occlusion darkens the underside and joints.
  function rock(e,n,z,rx,ry,rz,moss=.13,slab=false,water=height(e,n),scale=1){
    const angle=rng()*tau,cos=Math.cos(angle),sin=Math.sin(angle)
    // A stone seated below the lip is wetted by the pool, not by the
    // water surface eight metres above the projecting basalt shoulder.
    if(e>-.5&&e<7.5&&water>18&&z<17.3)water=10.86
    // At the upper lip a water-level placement can leave a whole
    // boulder above the incised bed. Limit its exposed height by its
    // footprint and tie the bottom ring to actual ground triangles.
    const crest=e> -10&&e<8&&n> -12&&n<10&&z>17.5
    let seat=0
    if(crest){
      // The terrain turns nearly vertical at the revised spill line.
      // Seat the entire footprint before sinking the base ring. A block
      // straddling the lip must not turn into a column several metres long.
      seat=h(e,n)
      const reach=Math.max(rx,rz)
      for(let i=0;i<8;i++){
        const a=2.399*i
        seat=Math.min(seat,h(e+reach*Math.cos(a),n+reach*Math.sin(a)))
      }
      z=Math.min(z,seat+2.36*Math.min(rx,rz)-ry)
      // Low gravel washed into the northern abutment is half buried
      // in the sloped bank. Only its small tops break the shoreline.
      if(e< -3.7&&n>2.53)z=Math.min(z,seat+.93*Math.min(rx,rz)-ry)
      // The old scatter here was based on the uniform river level.
      // Only allow small gravel at grade under the new rock survey.
      if(e> -3.42&&e<1.36&&n> -10.66&&n< -5.58)
        z=Math.min(z,seat+.076-1.36*ry)
    }
    if(e>55&&e<61&&z>7.35&&Math.max(rx,rz)<.81)
      z=Math.min(z,h(e,n)+1.78*Math.min(rx,rz)-ry)
    // Choose the original topology before reducing a gravel clast. This
    // preserves the seeded sequence of every subsequent bank and blade.
    // Keep the old fan of loose gravel under the surface where the
    // southeast view shows open water between the emergent slabs.
    if(e>4.9&&e<9.74&&n>-.95&&n<4.13&&z<11.09)
      z=Math.min(z,10.74-1.44*ry)
    const small=Math.max(rx,rz)<.22
    // Loose fragments followed the old, higher bed of the southern rapid.
    // Seat each one after selecting its topology so no other bank changes.
    const cutFoot=e>61.78&&e<67.3&&n> -6.8&&n< -2.12&&z<6.59&&ry<1.14
    if(cutFoot){
      scale*=Math.min(1,.173/Math.max(rx,ry,rz))
      const a=scale*Math.max(rx,rz)
      const base=Math.min(h(e,n),h(e+a,n),h(e-a,n),h(e,n+a),h(e,n-a))
      z=Math.min(z,base-.08*ry*scale)
    }
    // Beyond the measured toe, the 83 view shows continuous turf.
    // Keep the gravel at its base, rooted under the steep shoulder.
    const ledgeFoot=e>64.55&&e<68.9&&n>20.31&&n<26.46
    if(ledgeFoot){
      scale*=Math.min(1,.086/Math.max(rx,ry,rz))
      const seat=Math.min(h(e,n),h(e+.067,n),h(e-.067,n),h(e,n-.067),h(e,n+.067))
      z=Math.min(z,seat-ry*scale*.744)
    }
    if(e>75.04&&e<85){
      const size=lowerShingle(e,n,Math.max(rx,ry,rz))
      if(size<1){
        scale*=size
        z=Math.min(z,h(e,n)-.17*ry*scale)
      }
      // Pre-existing stochastic clasts remain buried under the resolved
      // gravel fan. Keep every draw and the measured survey centres.
      if(e<79.46&&n>5.07&&n<9.46){
        const limit=e>75.86 ? -1.8*ry*scale-.144 : .067-1.1*ry*scale
        z=Math.min(z,h(e,n)+limit)
      }
    }
    // Only low gravel breaks the turf behind the two mouth blocks.
    // Constrain the old scatter after the topology decision so the RNG
    // and the number of vertices on the other banks stay unchanged.
    if(e>85.3&&e<92.6&&n>15&&n<19.46){
      scale*=Math.min(1,.162/Math.max(rx,ry,rz))
      z=Math.min(z,h(e,n)-.24*ry*scale)
    }
    rx*=scale;ry*=scale;rz*=scale
    const inPool=water<=10.861&&water>9.7&&e>5.4&&e<21.5&&z>=water-ry-.06&&z<water+1.37
    const sides=small?5:(slab?9:7)
    const topography=slab?[[-1,.78,.37],[-.76,1,.70],[.51,1.04,.98],[.89,.89,.97],[.965,.57,1.]]:
        small?[[-.95,.67,.45],[.13,1.05,.88],[.76,.74,.96]]:[[-1,.68,.46],[-.29,1,.61],[.52,.967,.91],[.91,.56,.99]]
    const aspect=.15+.72*rng(),shear=(rng()-.5)*(slab?.23:.45)
    const roll=(rng()-.5)*(slab?.22:.49)
    const layer=(rng()-.5)*.36
    const start=xyz.length/3
    for(let i=0;i<sides;i++){
      const a=(i+(rng()-.5)*.48)*tau/sides
      const w=.79+.4*rng()
      const u=w*shape(Math.cos(a)),v=w*shape(Math.sin(a))
      const x=cos*u-sin*v,y=cos*v+sin*u
      for(let j=0;j<topography.length;j++){
        const [rise,wide,shade]=topography[j]
        const r=wide*(.84+.29*rng())
        const rel=rise+.13*(rng()-.5)+x*shear+y*roll
        let elev=z+ry*rel
        let X=x*r+layer*rel,Z=y*r+.14*shear*rel
        if(crest&&j===0){
          const taper=1-.49*T.MathUtils.smoothstep(elev-seat,.03,.66)
          X*=taper;Z*=taper
          elev=Math.min(elev,seat-.061)
        }
        if(ledgeFoot&&j===0)elev=Math.min(elev,h(e-rx*X,n+rz*Z)-.02)
        if(cutFoot&&j===0)elev=Math.max(z-1.56*ry,Math.min(elev,h(e-rx*X,n+rz*Z)-.027))
        if(inPool&&j===0){
          X*=.81;Z*=.81
          elev=Math.min(elev,h(e-rx*X,n+rz*Z)-.08)
        }
        xyz.push(-e+rx*X,elev,n+rz*Z)
        weather.push(shade*(.81+.25*rng()),aspect,moss,elev-water)
        const a=start+i*topography.length+j,b=start+((i+1)%sides)*topography.length+j
        if(j<topography.length-1)indices.push(a,a+1,b,b,a+1,b+1)
        else indices.push(start+sides*topography.length,b,a)
      }
    }
    xyz.push(-e,z+ry,n)
    weather.push(1,aspect,moss,z+ry-water)
  }

  function scatter(e,n,z,r,count,cover,datum=height(e,n)){
    for(let j=0;j<count;j++){
      const d=Math.sqrt(j/count)*r,a=j*2.399
      const size=r*(.14+.31*rng())*(1-.54*d/r)
      const X=e+d*Math.cos(a),V=n+d*Math.sin(a)
      rock(X,V,z-.23*d+.13*size,size,size*(.53+.64*rng()),size*(.73+.58*rng()),cover*rng(),false,datum)
    }
  }
  // Nearest and second-nearest joints at two scales provide continuous
  // chipped relief and a band of contact shade down each cleft. This avoids
  // the repeating rows of loose boulders on a vertical section of lava.
  function joints(x,y){
    let first=8,second=8,tone=.5
    const ax=Math.floor(x),ay=Math.floor(y)
    for(let i=ax-1;i<=ax+1;i++)for(let j=ay-1;j<=ay+1;j++){
      let code=Math.imul(i+471,87431)^Math.imul(j-27,240071)
      code=Math.imul(code^(code>>>13),139826899)
      const dx=i+.18+((code>>>2)&255)/399-x,dy=j+.18+((code>>>13)&255)/399-y
      const d=dx*dx+dy*dy
      if(d<first){second=first;first=d;tone=(code>>>24)/255}
      else if(d<second)second=d
    }
    return [Math.sqrt(second)-Math.sqrt(first),tone]
  }

  // Easting relative to E61 in centimetres. Rows climb from Z4 to
  // Z9, columns run from N14 to N16.25, both at 25 cm intervals.
  // Stereo controls from 83/84/106/114; the package records which
  // cells have multiple views and which use the support envelope.
  const bankSections=[
    [66,66,71,76,81,85,86,87,88,88],
    [69,69,72,76,80,83,85,87,89,89],
    [63,63,66,69,72,75,80,85,90,90],
    [56,56,59,62,64,67,74,82,90,90],
    [50,50,52,54,56,58,53,80,90,90],
    [44,44,46,47,48,50,43,59,91,91],
    [43,43,45,47,49,51,43,61,95,95],
    [44,44,47,49,55,50,41,62,100,100],
    [44,44,46,52,58,48,43,67,105,105],
    [45,45,49,54,61,55,67,99,110,110],
    [42,42,47,59,57,63,71,103,114,114],
    [33,39,50,62,65,68,80,90,115,115],
    [18,24,34,32,43,59,67,83,117,117],
    [12,15,17,17,26,39,48,76,112,112],
    [8,12,8,9,12,4,34,67,101,101],
    [0,5,-2,-11,-14,-9,13,49,59,59],
    [-17,-12,-6,-7,-15,-20,-29,-26,-18,-18],
    [-47,-45,-28,-22,-24,-28,-40,-52,-63,-63],
    [-100,-82,-61,-54,-48,-46,-53,-64,-85,-85],
    [-131,-106,-83,-71,-66,-62,-76,-87,-104,-104],
    [-151,-151,-137,-124,-110,-96,-120,-144,-168,-168],
  ]
  function bankEdge(n,z){
    const x=clamp((n-14)*4,0,9),y=clamp((z-4)*4,0,20)
    const i=Math.min(Math.floor(x),8),j=Math.min(Math.floor(y),19)
    const along=row=>lerp(row[i],row[i+1],x-i)
    return 61+.01*lerp(along(bankSections[j]),along(bankSections[j+1]),y-j)
  }
  function outcrop(lip,water,coordinates,sample=rng){
    const sill=lip===lowerRim
    const start=xyz.length/3,n0=coordinates[0][0],n1=coordinates.at(-1)[0]
    const columns=Math.ceil((n1-n0)/.146)
    const rows=Math.ceil(Math.max(...coordinates.map(([n,x,b,y])=>y-b))/.143)
    let section=1
    const rubble=[]
    for(let i=0;i<=columns;i++){
      const source=lerp(n0,n1,i/columns)
      while(section<coordinates.length-1&&source>coordinates[section][0])section++
      const [a,x,b,y]=coordinates[section-1],[c,X,B,Y]=coordinates[section]
      const u=(source-a)/(c-a)
      const crest=lerp(y,Y,u),toe=lerp(b,B,u),front=lerp(x,X,u)
      const end=Math.min(i,columns-i)
      const retreat=sill&&source>15?0:end===0?2.8:end===1?.41:0
      const edge=Math.sin(source*4.8)*.092+.18*Math.sin(source*1.57)+.035*(sample()-.5)
      for(let j=0;j<=rows+3;j++){
        const s=clamp(j/rows,0,1)
        const jitter=.062*Math.sin(j*.21+source*.75)+.056*(sample()-.5)
        const n=sill?source+jitter*(1-T.MathUtils.smoothstep(source,16.42,16.72)):source+jitter
        const bank=sill?T.MathUtils.smoothstep(n,13.68,14.14):0
        const z=lerp(toe-.22,crest+edge*(1.-.84*bank),s)
        const x0=n+.091*z+.058*Math.sin(z*3.15+n)+.049*Math.cos(n*2.89+z*1.41)
        const z0=z+.143*n+.14*Math.sin(n*1.36+z*.67)+.047*Math.sin(n*7.5)
        const [large,level]=joints(x0*.73,z0*.46)
        const [fine,salt]=joints(x0*1.95+z0*.37,z0*1.93)
        const gap=1-T.MathUtils.smoothstep(large,.01,.13)
        const split=1-T.MathUtils.smoothstep(fine,.01,.14)
        const chips=.29*(level-.5)+.16*(salt-.5)+.091*(sample()-.5)-.23*gap-.081*split
        const wheel=.22*Math.sin(n*1.7)+.136*Math.sin(z*2.51+n*.68)+.21*Math.cos(z*.8+n*.73)
        const depth=sill?Math.max(1.04,lerp(lip(n),bankEdge(n,z),bank)-51.42):1.04
        const rolloff=j===rows+1?.24:j===rows+2?depth:j===rows+3?depth+1.70:0
        const relief=chips+wheel+.62*(1-s)**2
        const reliefDepth=lip===shelf?.37*relief:relief
        const natural=lip(n)+front+reliefDepth
        const east=bank?lerp(natural,bankEdge(n,z)+.296*chips+.041*wheel,bank):natural
        // Roll into the neighbouring overhang before the buried end
        // column, where the outward normal would otherwise flip.
        const turn=sill?.67*T.MathUtils.smoothstep(source,16.14,16.71):0
        const e=east-rolloff-retreat-turn
        let altitude=z+.064*(sample()-.5)+.115*(salt-.5)
        if(j>rows)altitude+=j===rows+1?.083:j===rows+2?(sill?-.27:.067):-1.01
        const soil=h(e,n)
        if(sill)altitude-=1.03*T.MathUtils.smoothstep(source,16.1,16.71)
        if((end===0&&(!sill||source<15))||j===rows+3||j===0)altitude=Math.min(altitude,soil-.16)
        if(sill)xyz.push(-e,altitude,n)
        else{
          const [east,north,height]=seatBank(e,n,altitude)
          xyz.push(-east,height,north)
        }
        const bleed=.16*(level-.45)+.14*(salt-.5)
        const turf=.226+.29*T.MathUtils.smoothstep(s,.66,1)+.077*Math.cos(x0*2.83+z0*.46)+bleed
        const cavity=(.53+.43*s**.54)*(.96-.49*gap-.26*split+.12*(salt-.5))
        const splash=(n<16?.42:.96)*Math.max(0,altitude-water)
        const washed=lip===shelf?T.MathUtils.smoothstep(n,-3.66,-2.97):0
        if(sill)weather.push(cavity,level,-5.29,128+clamp(altitude-2.29,-3.,7.1))
        else weather.push(cavity,level,turf-.13*washed,splash)
        if(sill&&j===rows+1)continue
        if(i<columns&&j<rows+3){
          const m=start+i*(rows+4)+j,v=m+rows+4
          indices.push(m,v,m+1,m+1,v,v+1)
        }
      }
      if(i%8===3&&sample===rng){
        const reach=lip(source)+front+.45
        rubble.push([reach,source,toe+.25,.75+.8*rng(),13,.31,water])
      }
    }
    if(sill){
      // Close the shelf to the bed in short patches. The long return
      // used to give each narrow triangle a span of over six metres.
      const steps=52
      for(let i=0;i<=columns;i++){
        const a=start+i*(rows+4)+rows+1,b=a+1
        const side=T.MathUtils.smoothstep(Math.min(i,columns-i),0,3)
        let prev=a
        for(let j=1;j<=steps;j++){
          const t=j/steps,v=j===steps?b:xyz.length/3
          if(j<steps){
            const e=-lerp(xyz[3*a],xyz[3*b],t)
            const n=lerp(xyz[3*a+2],xyz[3*b+2],t)
            const [joint,tone]=joints(2.6*e+.47*n,2.31*n-.28*e)
            const cut=1.-T.MathUtils.smoothstep(joint,.009,.134)
            const edge=T.MathUtils.smoothstep(Math.min(t,1-t),0,.094)*side
            const base=lerp(xyz[3*a+1],xyz[3*b+1],t)
            const lip=13.27-1.09*(1.-T.MathUtils.smoothstep(e,54.83,59.82))-1.03*(1.-T.MathUtils.smoothstep(e,51.7,55.74))
            const bank=T.MathUtils.smoothstep(n,lip,lip+1.14)
            const slope=T.MathUtils.smoothstep(n,13.74,14.34)*(1.-T.MathUtils.smoothstep(e,56.74,58.43))
            const crown=8.922+.151*T.MathUtils.smoothstep(n,13.81,15.36)+.298*slope
              +.179*(1.-T.MathUtils.smoothstep(e,54.87,58.49))*(1.-slope)
            const north=T.MathUtils.smoothstep(n,15.61,16.62)
            const warm=crown+.025*north*(1.-T.MathUtils.smoothstep(e,55.3,58.03))
            const surface=h(e,n)
            const z=lerp(base,warm,bank*edge)
            const rim=z+edge*(.151*(tone-.51)+.046*Math.sin(5.33*e-3.07*n)-.089*cut)
            const join=T.MathUtils.smoothstep(n,15.13,16.66)*T.MathUtils.smoothstep(t,.1,.29)
            const buried=Math.max(surface-.34,8.29-.47*T.MathUtils.smoothstep(e,57.3,59.4))
            const y=Math.min(9.529,lerp(rim,buried,join)-.41*edge*T.MathUtils.smoothstep(n,15.23,16.36))
            xyz.push(-e,y,n)
            weather.push(.86-.21*cut*edge,tone,-5.29,128+y-2.29)
          }
          if(i){
            const d=j===1?a-rows-4:prev-steps+1,h=j===steps?b-rows-4:v-steps+1
            indices.push(d,prev,h,h,prev,v)
          }
          prev=v
        }
      }
    }
    for(const bank of rubble)scatter(...bank)
  }

  // North, horizontal distance from the lip, toe, crown. Points are in
  // metres, fitted by eye to the oblique and downstream photographs.
  const elbow={},nose={},shoulder={},outer={}
  const tooth=riverCliff(xyz,weather,indices,h,joints,elbow,nose,shoulder,outer)
  rng=random(2903838014)
  outcrop(lower,2.25,[[-8.,2.7,5.75,8.51],[-5.5,2.33,4.28,7.34],[-3.8,1.12,3.13,6.50]])
  // Front of the south rapid, recovered in the relative downstream
  // frame. Interpolate the 12.5 cm chart vertically, wrap the crown
  // back into the bank and tuck the bottom beneath the plunge pool.
  {
    const start=xyz.length/3,columns=42,rows=48,cap=rows+5
    const rnd=random(84005),smooth=T.MathUtils.smoothstep
    for(let i=0;i<=columns;i++){
      const station=-7.2+.125*i
      const end=Math.min(i,columns-i)
      const top=cheek.top[i]*.01+.072*(rnd()-.5)
      const toe=1.82+2.73*smooth(-station,5.41,7.2)
      for(let j=0;j<=cap;j++){
        const u=Math.min(1,j/rows),turn=Math.max(0,j-rows)
        const n=station+.028*(rnd()-.5)+.023*Math.sin(1.3*station+.28*j)
        const level=lerp(toe,top,u)
        const row=clamp(8*(8.5-level),0,cheek.cm.length-1)
        const k=Math.min(cheek.cm.length-2,Math.floor(row))
        const front=60+.01*lerp(cheek.cm[k][i],cheek.cm[k+1][i],row-k)
        const [joint,tone]=joints(n*2.13+.18*level,level*1.29+.35*station)
        const slit=1-smooth(joint,.021,.126)
        const relief=.069*(tone-.5)+.033*(rnd()-.5)-.065*slit
        const setback=turn*(.11+turn*.067)
        const e=front+relief-setback-(end===0?1.1:end===1?.06:0)
        const bare=level+.033*(rnd()-.5)+.58*relief
        const turf=.21+.37*smooth(u,.81,.99)+.18*(tone-.5)-.17*smooth(n,-3.61,-2.63)
        let y=bare+.06*turn-.019*turn*turn
        if(end===0||j===cap||j===0)y=Math.min(y,h(e,n)-.13)
        const [east,north,height]=seatBank(e,n,y)
        xyz.push(-east,height,north)
        weather.push((.61+.34*u)*(1-.39*slit),tone,turf,64+.53*(height-2.29))
        if(j>=rows&&j<cap-1&&end>1&&n< -3.51&&turf>.47)tufts.push([east,north,height])
        const a=start+i*(cap+1)+j,b=a+cap+1
        if(i<columns&&j<cap)indices.push(a,b,a+1,b,b+1,a+1)
      }
    }
  }
  const piersLayout=piers(xyz,weather,indices,h,joints)
  // The northern wall is now the stereo reconstruction in shelf.js.
  // Give the remaining blocks their own stream so changes in the walls
  // do not move the rock struck by the upper thread.
  rng=random(1460850653)
  outcrop(shelf,2.25,[[-4.4,1.31,1.85,6.38],[-2.37,.03,1.82,5.54],[-1.98,-.21,1.86,5.57],[1.07,-.25,1.81,5.16],[3.76,-.36,1.75,4.68]])

  // Loose blocks above and below the measured rock faces.
  for(const [e,n,z,x,y,r,datum] of [[1.21,-8.05,14.45,.51,2.79,.29,10.86],
      [61.18,-3.08,4.67,.74,1.32,.49,5.32],[61.24,-3.08,3.66,.64,1.65,.49,5.33],
      [63.76,4.26,1.31,.69,.47,.71,2.29]]){
    rock(e,n,z,x,y,r,.34,true,datum)
    scatter(e,n,z+y-.24,Math.min(x,r),9,.69,datum)
  }
  // Maintain a separate deterministic stream for the upstream apron.
  // A smaller block on the lower ledge must not reroll its boulders.
  rng=random(252994960)
  for(const [lip,z,n0,n1] of [[upper,19.49,-10,9.3],[lower,8.96,-4.56,15.74]]){
    for(let i=0;i<112;i++){
      const n=lerp(n0,n1,rng())
      // Upstream of the rock survey. Avoid rolling new stones on top
      // of the observed face or across the narrow approach streams.
      const cut=lip===lower&&n>-.68&&n<9.96
      const e=(lip===lower?lowerRim(n)-.39:lip(n))-.12-2.67*rng()-(cut?6.67:0)
      const r=.12+.46*rng()**2
      // Seat loose blocks beside the new wet slot. Keep the random
      // sequence of both upstream aprons unchanged.
      const slot=lip===lower&&e>53.11&&e<56.2&&n> -1.49&&n< -.63
      const sink=lip===upper&&n< -1.82?1.29:slot?.248:0
      rock(e,n,z-.31-rng()*.23-sink,r*1.27,r*.98,r*.77,.17,false,z)
    }
  }
  for(const [e,n,y,r] of [[-.64,-7.33,19.32,.76],[1.12,-7.27,19.27,.45],[-1.23,-5.26,19.27,.79],
    [1.52,-3.07,19.23,.55],[1.87,-2.21,19.27,.47],[4.02,2.61,19.31,.71],[4.65,4.24,19.27,.34],
    [54.19,12.11,8.69,.54],[53.77,14.29,8.73,.63]]){
    const level=e<20?19.49:8.96
    const sink=e<20&&n< -1.82?1.27:0
    rock(e,n,y-sink,r,.48*r,r*.87,.18,false,level)
    scatter(e,n,y-.11-sink,r*.86,11,.32,level)
  }

  // Low gravel bars in the plunge pool, mossy on top, with scattered
  // boulders sticking out into the lee of the largest island.
  rng=random(3383230057)
  for(const [e,n,rx,rz,crown] of [[18,3.63,2.81,2.39,.72],[20,2.64,2.23,3.42,.54],
    [8.24,2.21,1.73,1.37,-.47],[31.8,-11.67,1.12,.97,-.59],[63,4,.91,.61,-.66]]){
    const datum=height(e,n)
    rock(e,n,datum-.87,rx,1.03+crown*.71,rz,.53,false,datum)
    for(let i=0;i<48;i++){
      const a=i*2.399,r=Math.sqrt(i/48)
      const size=(.24+.47*rng())*(1.21-.69*r)
      const peak=crown*(1-.95*r*r)*(.74+rng()*.53)
      const x=e+rx*r*Math.cos(a),v=n+rz*r*Math.sin(a)
      rock(x,v,datum+peak-size,size*(.86+rng()*.76),size,size*(.57+rng()*.84),.17+.48*rng(),false,datum)
      if(i%2&&peak>.32)grass(x,v,datum+peak-.027,.15+.14*rng())
    }
  }
  // #36, #76, #24 and #135 show open, foaming water under the
  // southern plume. Keep this group of gravel below the surface.
  for(const [e,n,y,r] of [[8.11,2.76,10.37,1.37],[6.,1.3,10.51,1.24],[8.7,-8.9,10.3,.65],
      [14.6,6.5,10.24,1.07],[6.1,-12.2,9.755,1.27],[63.2,-3.1,2.08,1.05],
      [60.7,5.74,1.73,1.07],[58.4,8.25,2.37,1.12],[52.9,17.73,2.12,1.44],
      [63,4,1.31,.99],[75,6,1.31,.95],[22.6,2.49,10.31,.64],[27.8,-15.6,10.19,.55]]){
    scatter(e,n,y,r*1.53,31,.37)
  }
  rng=random(4276129609)
  // Preserve the draws of the old seven-sided block for the next reach.
  const draws=5+7*(2+4*3)
  for(let i=0;i<draws;i++)rng()
  rock(74.45,5.66,1.37,.95,.44,.74,.18,false,2.15)
  rock(74.71,7.17,1.48,.59,.39,.72,.27,false,2.15)

  // The hollow inside of the notch meets the stone rib on both sides.
  // Its outside rolls down and back into the cliff.
  const section=[[-3.58,-1.43],[-3.31,-1.08],[-3.,-.77],[-2.61,-.46],[-2.19,-.23],[-1.94,-.11],[-1.68,.014],[-1.36,.16],
    [-1.07,.082],[-.88,-.12],[-.55,-.176],[.0,-.20],[.53,-.17],[.81,-.09],
    [1.02,.04],[1.24,.13],[1.53,.19],[1.82,.043],[2.02,-.12],[2.27,-.43],[2.46,-.78],[2.61,-1.15]]
  const first=xyz.length/3
  const fissure=random(293514)
  // The two side pieces and their fluted end are one carved surface.
  // Give it a rounded return into the measured spur. The two former
  // long end triangles cast spurious straight slits under the rivulet.
  const finish=59
  for(let j=0;j<=finish;j++)for(let i=0;i<section.length;i++){
    const s=Math.min(1,j/35),[side,tall]=section[i]
    const [e,n,z]=notch(s,side)
    const t=Math.max(0,(j-35)/(finish-35)),f=T.MathUtils.smoothstep(t,.0,.26)
    const end=T.MathUtils.smoothstep(t,.38,1.)
    const rise=.049*Math.sin(s*11+side*4.83+5.47*t)+(.042+.041*f)*(fissure()-.5)
    const face=1.-T.MathUtils.smoothstep(s,.03,.38)
    const seat=T.MathUtils.smoothstep(-side,1.31,3.53)+T.MathUtils.smoothstep(side,1.39,2.6)*.467
    const [line,value]=joints(n*2.7+.15*side,z*.81-1.52*t)
    const joint=1.-T.MathUtils.smoothstep(line,.02,.12)
    const fiss=.11*joint+.086*(.5-value)
    const x=e-.96*seat+rise+.051*f-.54*t-1.38*end-fiss*f-.18*face
    const high=z+tall+rise-.73*face-1.94*t-.59*end-.36*fiss
    const v=n+(.39*t+.076)*Math.sin(side)+.034*(fissure()-.5)
    xyz.push(-x,notchBed(x,v,high),v)
    weather.push(.91+.089*fissure()-.28*joint,.42+.27*fissure(),.27+.14*fissure(),.72+.31*side+.73*end)
    const a=first+j*section.length+i,b=a+section.length
    if(j<finish&&i<section.length-1)indices.push(a,b,a+1,b,b+1,a+1)
  }
  rng=random(3843415414)
  outcrop(lower,2.29,[[14.83,.18,6.48,9.12],[15.26,.59,4.67,9.24],
    [15.87,1.48,2.07,9.01],[16.53,2.36,1.9,8.83]])
  rock(53.24,15.36,8.58,.74,.61,.48,.41,false,8.96)
  for(let i=0;i<draws;i++)rng()
  poolStones(xyz,weather,indices,h)
  scatter(8.43,4.84,10.46,.91,19,.24,10.86)
  strikeApron(xyz,weather,indices,h)
  rock(6.69,-.14,10.39,.51,.58,.52,.22,true,10.86)
  rock(7.96,-.21,10.18,.85,.66,.51,.32,true,10.86)
  rock(3.57,4.23,18.03,.78,1.05,.41,.25,true,10.86)
  // These two vertical columns close the back of the gallery. Keep
  // their toes inside the measured undercut in the lower bank.
  rock(61.54,-3.71,4.94,.71,1.43,.46,.38,true,5.32)
  rock(61.28,-3.03,3.57,.59,1.73,.44,.34,true,5.32)
  // A scalloped cut in the grass terrace north of the upper pool. The
  // outline follows deSousa's two views. Its height is an estimate tied to
  // the local ground, with the lip rolled back down into the hillside.
  const erode=random(18937),uncut=ground.uncutHeight||h
  const scarp=e=>ledge(e)[0]+.068*Math.sin(e*4.113)+.084*Math.cos(e*1.71)
  const bank=[
    // Position across the bench, fraction of scar height, exposure, turf.
    [-.93,-.49,.67,.27],[-.47,-.08,.74,.16],[-.31,.11,.86,.08],
    [-.14,.42,.69,.14],[.023,.64,.38,.05],[.14,.74,.19,.11],
    [.04,.79,.13,.25],[-.12,.765,.21,.47],[-.34,.82,.58,.72],
    [-.39,.91,.83,.91],[-.33,1,.98,.96],[-.064,1.06,1,1],
    [.27,1.125,1,1],[.75,1.149,1,1],[1.38,1.18,1,1],[2.28,1.26,1,1],[3.17,1.32,1,1]
  ]
  const start=xyz.length/3,columns=181
  for(let i=0;i<=columns;i++){
    const u=i/columns,e=lerp(14.56,27.95,u)
    const n=scarp(e),[,cap,foot]=ledge(e)
    const fade=T.MathUtils.smoothstep(Math.min(u,1-u),0,.156)
    const dent=Math.cos(e*5.77)*.047+Math.sin(e*1.92)*.098+.127*(erode()-.5)
    const relief=fade*(cap-foot+.58*dent)
    for(let j=0;j<bank.length;j++){
      const [off,level,shade,green]=bank[j]
      const groove=j>5&&j<11
      const x=e+(erode()-.5)*(groove?.076:.046)
      const v=n+off+(groove?.25:.13)*(erode()-.5)
      const ground=uncut(x,v),t=T.MathUtils.smoothstep(off,.024,.98+.08*Math.sin(2.7*e))
      const bite=groove?.088*Math.sin(e*8.09)+.091*(erode()-.5):0
      const cut=foot+level*relief+bite+.079*(erode()-.5)
      const prior=j===0?Math.min(ground-.11,cut):lerp(ground-.19,cut,fade*(1-t))
      // Continue the old rim only beyond the new stereo terrace.
      const y=lerp(h(x,v)-.43,prior,T.MathUtils.smoothstep(e,23.64,26.34))
      xyz.push(-x,y,v)
      weather.push(shade*(.73+.29*erode()),erode(),1.54+1.15*green,y-10.83)
      const a=start+i*bank.length+j,b=a+bank.length
      if(i<columns&&j<bank.length-1)indices.push(a,b,a+1,b,b+1,a+1)
      if(j>=9&&j<=13&&prior>ground+.01&&erode()<.37)grass(x,v,y-.016,.065+.105*erode())
    }
  }
  // Shattered rock accumulates in small fans below the cut. Buried roots
  // follow the existing bank contour, even as it turns into the side arm.
  for(let i=0;i<2355;i++){
    const e=lerp(11.95,36.27,erode()),n=lerp(1.78,15.29,erode())
    const prior=uncut(e,n),y=h(e,n),z=height(e,n)
    const side=scarp(e)-n
    if(prior<z-.35||side<.46||prior>z+1.91)continue
    const vein=erode()+.29*Math.cos(e*1.38+n*.75)+.31*Math.cos(e*.67-n*.52)
    if(vein<.21)continue
    const slump=.79+.32*Math.sin(n*1.57-e*.6)+.17*Math.cos(n*2.29)
    const r=(.047+.234*erode()**2.24)*slump
    const exposed=prior-z
    rock(e,n,y-.24*r,r*(.62+.72*erode()),r*(.65+.54*erode()),r,.14+.25*erode(),r>.22,z)
    if(exposed>.87&&erode()>.72)grass(e,n,y-.025,.12+.15*erode())
  }
  for(const [e,n,rx,ry,rz] of [[23.76,12.46,.52,.69,.44],[24.05,11.85,.46,.61,.47],
    [24.58,10.11,.56,.47,.41],[21.33,6.89,.46,.51,.37],[25.51,12.18,.42,.63,.49],
    [17.53,9.32,.45,.56,.42],[19.14,5.18,.36,.34,.46],[26.29,4.16,.65,.41,.46]]){
    const y=h(e,n)
    rock(e,n,y-ry*.27,rx,ry,rz,.22+.21*erode(),true)
  }
  shoreBlocks(xyz,weather,indices,h,height,grass)
  bankTurn(xyz,weather,indices,h,grass,joints)
  rng=random(4030679)
  // Reach back into the coarse bed where the shelf projects beyond it.
  // The two higher shoulders close the space beside the active water.
  outcrop(lowerRim,2.29,[[9.7,-.73,1.62,7.87],[10.09,-.68,1.77,7.93],
    [10.61,-.39,1.81,7.94],[10.97,-.21,1.75,8.03],[12.67,-.29,1.66,8.03],
    [13.48,-.27,1.69,8.08],[13.69,-.26,1.71,8.22],[14.04,-.22,1.72,8.63],
    [14.31,-.21,1.75,8.81],[14.54,.08,1.85,8.92],[15.21,.12,1.74,8.82],[15.79,.12,1.74,8.77],
    [16.31,.12,1.74,8.89],[16.72,.12,1.74,8.99]],random(43711))
  // Where the upper channel approaches the brink at an oblique angle,
  // the broad terrain samples are below the crest. Tie the narrow north
  // bank to the 2021 waterline, continuing into the surrounding hillside.
  const ledgeRng=random(50234),smooth=T.MathUtils.smoothstep
  function patch(nx,nz,vertex){
    const start=xyz.length/3
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const [e,n,y,wet,moss]=vertex(i/nx,j/nz)
      xyz.push(-e,y,n)
      weather.push(.74+.23*ledgeRng(),ledgeRng(),moss,wet)
      const a=start+i*(nz+1)+j,b=a+nz+1
      if(i<nx&&j<nz)indices.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const waterline=e=>north(e)+.12*Math.cos(e*2.21)+.091*Math.sin(e*4.29)
  function northFace(e,n){
    const near=waterline(e),u=(e+3.9)/8.58,v=(n-near+.72)/(13.18-near)
    const ground=h(e,n),d=n-near
    const noise=.084*Math.sin(n*4.2+e*2.3)+.059*Math.cos(6.5*e-3.8*n)
    const y=19.52+noise+.33*smooth(d,-.3,.98)+.18*smooth(d,.9,3.12)
    const amt=smooth(u,0,.12)*(1-smooth(u,.868,.966))*smooth(d,-.71,.09)*(1-smooth(v,.72,1))
    const bypass=smooth(e,1.71,3.04)*(1-smooth(n,6.79,7.84))
    return lerp(ground-.12,y,(1.-bypass)*amt)
  }
  patch(84,46,(u,v)=>{
    const e=lerp(-3.9,4.68,u)+.031*(ledgeRng()-.5)
    const near=waterline(e),n=lerp(near-.72,12.46,v)
    const level=northFace(e,n)+.056*(ledgeRng()-.5)
    const moss=.19+.5*smooth(n-near,.11,1.11)+.17*Math.cos(n*4.7+e*2.66)
    // Join the high shelf to the inside of the incised cliff. Its lower
    // skirt darkens at the pool, several metres below the upstream lip.
    const lower=1-smooth(level,15.01,18.81)
    return [e-lower*.51*smooth(e,2.52,4.32),n,level,level-lerp(19.49,10.86,lower),moss]
  })
  // An uneven landing shelf supports the shallow run-up to the second
  // chute. Each side rolls into the existing bed, below the wet surface.
  patch(59,75,(u,v)=>{
    const t=clamp((u-.11)/.78,0,1),lane=clamp((v-.109)/.782,0,1)
    const [x,z,water]=bench(lane,t)
    const edge=6.42*(v-.109-.782*lane)
    const fall=1.-smooth(Math.min(u,1-u),0,.128)
    const bite=.22*Math.sin(z*4.62)+.096*Math.sin(8.9*z)+.11*(ledgeRng()-.5)
    const front=x+.027*(ledgeRng()-.5)-.39*edge-fall*(.64+bite)
    const n=z+edge+.043*(ledgeRng()-.5)+fall*(.17+.27*bite)
    // Slope the exposed edge back into the south wall before it
    // descends. A vertical skirt here shows as a fin in low water.
    const e=front-.63*smooth(n,5.75,6.16)-1.46*smooth(-edge,.02,.58)
    const rim=1.-smooth(Math.min(lane,1-lane),0,.13)
    const weather=.074*Math.sin(6.31*e+2.93*n)+.081*(ledgeRng()-.5)
    const top=water-.38+.27*rim+.15*(1-smooth(t,.0,.15))+weather
    const amount=Math.min(smooth(Math.min(u,1-u),0,.087),smooth(Math.min(v,1-v),0,.098))
    const y=lerp(Math.min(h(e,n)-.19,water-.51),top,amount)
    return [e,n,y,y-lerp(2.29,water,amount**3),.23+.12*rim+.17*(1.-amount)]
  })
  // Fractures crossing the sloping, exposed side of the lower sill.
  patch(22,20,(u,v)=>{
    const e=lerp(60.91,62.69,u)+.08*Math.cos(14.21*v)-1.04*smooth(v,.72,1)
    const n=lerp(-3.53,-2.04,v)+.085*Math.sin(11.53*u)
    const [gap,tone]=joints(3.4*e+.68*n,n*3.06)
    const raised=6.15-.23*gap+.14*(tone-.52)+.089*Math.cos(n*9.53+e*3.47)-.43*v
    const mask=smooth(Math.min(u,v,1-u,1-v),0,.18)
    const y=lerp(Math.min(h(e,n)-.11,5.5),raised,mask)
    // Keep the sill beneath the water. Its former closing triangles
    // crossed the undercut by up to a metre at the foot of the wall.
    const apron=1.04*smooth(e,61.25,62.58)*(1-smooth(y,3.97,5.49))
    return [e-apron,n,y,y-5.82,.25+.21*tone]
  })
  // Low jointed slabs follow the same cross-sections as the first
  // rapid. The submerged bed and the outside bank use the very same
  // row of vertices. Folding them separately leaves a hollow seam.
  const sections=Array.from({length:73},(_,i)=>south(i/72))
  function southSeat(s,e,n,water){
    const rib=.028*Math.sin(7.43*e+2.95*n)+.048*Math.cos(4.96*e-2.73*n)
    const high=water-.173+rib
    return lerp(Math.min(h(e,n)-.16,high-.13),high,smooth(1-s,0,.042))
  }
  // Join the approach beneath the lip. The far side of the chute is
  // visible edge-on when flying upstream just above the landing shelf.
  patch(24,72,(s,w)=>{
    const [x,n,water]=sections[Math.round(w*72)](0)
    const e=x-1.83*(1-s),top=southSeat(0,e,n,water)
    const end=smooth(s,0,.22)*smooth(Math.min(w,1-w)+.076*smooth(s,.87,1),0,.075)
    const y=lerp(Math.min(h(e,n)-.16,top-.19),top,end)
    return [e,n,y,y-water,.119]
  })
  patch(68,72,(s,w)=>{
    const [e,n,water,,strike,rib]=sections[Math.round(w*72)](s)
    const [gap,tone]=joints(2.1*e+.37*n,2.9*n-.48*e)
    const fracture=.12*(tone-.5)-.21*(1-smooth(gap,.02,.15))
    const rim=smooth(1-s,0,.042)
    const slot=smooth(w,.62,.78)*smooth(s,.31,.43)*(1-smooth(s,.54,.68))
    const high=water-.42+.14*strike+(.28-.12*strike)*rib+fracture-.048*slot
    const floor=lerp(Math.min(h(e,n)-.16,high-.13),high,rim)
    const y=lerp(southSeat(s,e,n,water),floor,smooth(Math.min(w,1-w,s),0,.093))
    return [e,n,y,y-water,.12+.13*tone]
  })
  // Carry the stepped bank around the outside of the bend. The normal
  // of the outermost streamline turns east towards the second impact.
  patch(68,21,(s,w)=>{
    const bank=sections[0],d=1-w
    const [x,z,water]=bank(s),[u,v]=bank(s+.01)
    const scale=1.27*d/Math.hypot(u-x,v-z)
    const e=x+(v-z)*scale,n=z-(u-x)*scale
    const [gap,tone]=joints(1.71*e+.28*n,2.13*n-.55*e)
    const rise=.28*(tone-.4)+.089*Math.cos(n*6.81+e*4.97)-.18*(1-smooth(gap,0,.13))
    const green=smooth(d,.05,.48)
    const rim=smooth(Math.min(s,1-s,1-d),0,.069)
    const margin=smooth(d,.0,.164)
    const top=water-.19+green*.093+margin*.115+.59*rise
    const bed=h(e,n)
    const wall=lerp(bed-.19,Math.min(top,bed-.124+1.94*(1-smooth(d,.47,.86))),rim)
    const y=lerp(southSeat(s,e,n,water),wall,margin)
    return [e,n,y,y-water,.13+.32*green+.21*tone]
  })
  // On the inner bend a much shorter, steeper edge joins the small
  // basalt island. Its wet contact narrows towards the landing shelf.
  patch(68,24,(s,d)=>{
    const bank=sections.at(-1)
    const [x,z,water]=bank(s),[u,v]=bank(s+.01)
    const scale=d*(1.044-.68*s)/Math.hypot(u-x,v-z)
    const e=x-(v-z)*scale-.31*d*d,n=z+(u-x)*scale
    const [gap,tone]=joints(3.17*e-.24*n,2.68*n+.37*e)
    const rise=.21*(tone-.42)+.066*Math.cos(n*3.11+e*7.95)-.14*(1-smooth(gap,0,.109))
    const crown=.17+.106*smooth(s,.1,.24)*(1-smooth(s,.36,.81))
    const rim=smooth(Math.min(1-s,1-d),0,.171)
    const top=water-.204+crown*smooth(d,.0,.25)+rise-.64*smooth(d,.04,.86)
    const y=lerp(southSeat(s,e,n,water),lerp(h(e,n)-.19,top,rim),smooth(d,0,.13))
    return [e,n,slotCut(e,n,y),y-water,.067+.18*tone+.31*d]
  })
  // The south rapid grazes the central divide. Its bed must turn with
  // the last wet streamline. Join the inner bank upstream of the fall
  // to the sloping apron visible from the opposite side of the island.
  patch(78,35,(t,d)=>{
    const x=lerp(51.53,56.37,t)
    const bend=smooth(x,55.46,56.27)
    const pivot=lerp(-2.05,-1.16,bend)+.54*smooth(x,53.71,55.78)*(1-bend)+.092*Math.sin(5.17*x)
    const n=pivot+(1.66-.39*bend)*d
    const e=x-.61*smooth(x,55.61,56.82)*d
    const [gap,tone]=joints(e*2.61+.52*n,n*2.84-.37*e)
    const slit=1.-smooth(gap,.008,.18)
    const fold=.18*Math.cos(x*4.62+n*8.71)+.19*(tone-.5)-.163*slit
    const shoulder=smooth(d,.05,.32)
    const bank=smooth(x,53.93,55.14)
    const seat=9.15-.34*bend-.12*smooth(x,51.5,55.81)-.132*bank
    const top=seat+(.273-.086*bank)*shoulder+fold-(1.88-.6*bend)*smooth(d,.23,.93)
    const blend=smooth(Math.min(d,1-d,t),0,.17)*(1-smooth(t,.933,1))
    const y=lerp(h(e,n)-.19,top,blend)
    return [e,n,slotCut(e,n,y),y-8.29,.16+.33*shoulder+.18*tone]
  })
  bridgeBank(patch,h,joints)
  spillBeds(patch,h,joints)
  outletBed(patch,h,joints)
  chuteApron(patch,h,joints)
  const sills=shelfStones(xyz,weather,indices,h)
  rng=random(52027419)
  const clumps=upperShingle(h,rock,xyz,weather,indices)
  const major=indices.length
  rng=random(2135908380)
  // Find the real contour in the same heightfield used by flight. Distribute
  // gravel, scree and sedges over dry shelves instead of tracing a bright rim.
  for(let i=0;i<5900;i++){
    const e=-52+rng()*145
    const [center,width]=profile(e)
    const n=center+(i%2?1:-1)*(width+3.91*rng()-1.92)
    const v=h(e,n),site=ground.scatterHeight(e,n,true)??v,water=height(e,n),clearance=site-water
    const patch=.39+.36*Math.cos(e*1.36-n*1.57)+.25*Math.cos(e*.63+n*1.42)
    if(clearance>1.3||clearance< -1.09)continue
    if(clearance>.09&&clearance<1.27&&patch>.29&&(e<66||n<19)){
      grass(e,n,v,(.12+.21*rng())*(1-.98*wetShingle(e,n)))
      if(rng()<.65)continue
    }
    if(patch<.41&&clearance<.76){
      const r=.043+(e>67&&n>19.5?.13:.52)*rng()**3
      if(site+r*1.3<water-.06||(e>67&&n>19.5&&patch>.17))continue
      const cove=e>11&&e<30&&n>3.7||e> -9&&e< -2&&n>2.7
      // Keep larger rocks on the dry shoulder. Within the wet fan the
      // 2021 centres in shore.json have radii of 32 to 117 millimetres.
      const fan=wetShingle(e,n),scale=lerp(1,Math.min(1,.117/r),fan)
      const seat=cove?.51:.18+.17*fan
      rock(e,n,v-r*scale*seat,r,r*(.57+.71*rng())*(1-.25*fan),r*(.53+.93*rng()),
           (.17+rng()*.39)*(1-.81*fan),false,water,scale)
    }
  }
  // Accumulated cobbles in the cove beyond the north spur.
  for(const [a,b,start,end] of [[53,69,15,26],[67,79,1,15]]){
    for(let j=0;j<1290;j++){
      const e=lerp(a,b,rng()),n=lerp(start,end,rng()),y=h(e,n)
      const datum=height(e,n),prior=ground.apronHeight(e,n)??ground.gravelHeight(e,n)??y
      if(prior<datum-.31||prior>datum+1.29)continue
      const r=.051+(e>67&&n>19.5?.08:.32)*rng()**2.23
      rock(e,n,y-.21*r,r,r*(.51+rng()*.46),r*(.69+.48*rng()),.1+rng()*.33)
    }
  }
  // The narrow stone rib between two fast channels is only a few ground
  // vertices across. Bind the irregular turf cap to the same ground and
  // root the stems on the top faces, tapering into both wet shoulders.
  const chips=random(1961)
  function rooted(far){
    const crest=xyz.length/3,sections=far?99:78,ribs=far?21:26
    const gravel=[]
    for(let i=0;i<=sections;i++){
      const e=far?lerp(-.64,6.31,i/sections):lerp(-2.75,1.86,i/sections)
      const center=far?-.09:-7.29+.099*Math.sin(3.21*e)+.07*Math.cos(6.88*e),peak=h(e,center)
      const taper=T.MathUtils.smoothstep(Math.min(i,sections-i),0,7)
      const cross=.031*Math.sin(e*7.17)+.024*Math.cos(12.38*e)
      const width=(far?.69:.42)+.05*Math.sin(e*5.37)+.041*chips()
      for(let j=0;j<=ribs;j++){
        const side=2*j/ribs-1,bank=Math.abs(side)
        const x=e+.027*(chips()-.5)
        const v=center+cross+side*width
        const soil=h(x,v)
        const fade=taper*(1-T.MathUtils.smoothstep(bank,.71,1))*T.MathUtils.smoothstep(soil,18.49,19.22)
        const fall=.019*Math.sin(e*11.03+side*5.12)-.17*bank**3
        const high=Math.min(soil+(far?.23:.61),Math.max(soil+.071,peak+fall+.096))
        const y=lerp(soil-.15,high+.059*(chips()-.5),fade)
        xyz.push(-x,y,v)
        const green=.91-.53*bank**3+.21*Math.cos(e*5.13+v*4.58)+.16*(chips()-.5)
        const cover=y>19.31?1.57+green:.17+.2*green
        weather.push(.94-.35*bank**3,chips(),cover,y-19.49)
        const a=crest+i*(ribs+1)+j,b=a+ribs+1
        if(i<sections&&j<ribs)indices.push(a,b,a+1,b,b+1,a+1)
        if(y>soil+.041&&y>19.47){
          if(chips()<.38*green)grass(x,v,y-.019,.059+.11*chips())
          else if(bank<.56&&chips()>.922)gravel.push([x,v,y,.034+.058*chips()])
        }
      }
    }
    for(const [e,n,y,r] of gravel)rock(e,n,y-.54*r,r*1.19,r*.87,r,.18+.35*chips(),false,19.49)
  }
  rooted(false);rooted(true)
  for(let j=0;j<24;j++){
    const e=-2.54+.176*j
    const n=-7.48+.027*Math.sin(e*7.4),r=.116+.096*chips()
    const z=h(e,-7.28)
    // As the crest drops away, short interlocking chips follow its
    // surface. Avoid extending a row of vertical slabs over the lip.
    const taper=T.MathUtils.smoothstep(e,-.21,1.42)
    const wet=19.49-1.52*taper
    const rise=.52-.37*taper+.48*r
    rock(e,n,z-.91*rise,r*1.33,rise,r*.87,.29+.34*chips(),true,wet)
  }
  // Drowned ribs in the approach carry the pressure crests. The larger
  // stones break the surface intermittently, just downstream of the bridge
  // and where the current forks around the low second bar.
  for(const [e,n,x,z,clearance] of [[-7.3,-5.77,.86,1.35,.31],[-5.46,-3.82,.68,.98,-.17],
    [-4.27,-7.33,.62,1.03,.09],[-4.22,-1.58,.72,1.17,.24],[-2.87,-1.79,.41,.67,-.13],
    [-3.04,2.12,.85,1.07,-.06],[-1.48,3.08,.68,.92,.31],[-.56,-3.73,.65,1.21,.21],
    [18.94,-6.76,.86,1.32,.26],[19.91,-4.71,.47,.81,.18],[25.27,-10.47,.51,.74,.23],
    [26.94,-10.81,.69,1.1,.13],[35.81,-5.61,.71,.93,.27],[38.04,-4.67,.56,.79,-.08],
    [40.57,-2.14,.85,1.24,.12],[42.14,2.97,.42,.68,.21],[44.17,-4.07,.92,1.03,.24],
    [46.42,4.84,.8,1.25,.23],[47.56,7.22,.76,.95,.16],[48.19,-.28,.69,1.2,.13],
    [50.19,10.94,.63,.97,.16],[54.75,4.29,.64,.89,.13]]){
    const y=height(e,n),r=.62+.34*x
    rock(e,n,y-r-clearance,x,r,z,.13,false,y)
    scatter(e-.23*x,n+.83*z,y-.64,.77*x,5,.17,y)
  }
  // Retain the original submerged roots beneath the two exposed faces.
  rock(14.38,6.44,10.27,.74,.46,.75,.08,false,10.86)
  rock(14.58,6.84,10.39,.44,.31,.52,.11,false,10.86)
  rock(14.09,5.69,10.25,.68,.49,.63,.19,false,10.86)
  rock(14.73,6.47,10.39,.33,.29,.42,.13,false,10.86)
  rock(14.62,5.88,10.37,.28,.32,.37,.17,false,10.86)
  // The wet perimeter is the part most often revealed between breakers.
  // A sloping skirt gives small chips a common root and an irregular edge.
  const skirt=xyz.length/3
  for(let i=0;i<69;i++){
    const a=i*tau/69
    const r=.96+.044*Math.sin(7.3*a)+.072*Math.cos(4*a)+.11*(erode()-.5)
    for(let j=0;j<7;j++){
      const u=j/6,w=r*(.41+.77*u)
      const e=14.29+.89*w*Math.cos(a),n=6.16+1.19*w*Math.sin(a)
      const y=10.742-.094*u-.34*T.MathUtils.smoothstep(u,.59,1)+.063*(erode()-.5)
      xyz.push(-e,y,n)
      weather.push(.84-.19*u,.37+.19*erode(),.12,y-10.86)
      const p=skirt+i*7+j,q=skirt+((i+1)%69)*7+j
      if(j<6)indices.push(p,p+1,q,q,p+1,q+1)
    }
  }
  // Talus gathered at the foot of the exposed ledge on the north bank.
  // Sink fragments in the local slope and keep the middle of the pool free.
  for(let i=0;i<244;i++){
    const u=erode(),e=55.17+9.14*u
    const n=16.89+4.61*u-.87*erode()+.23*Math.cos(8.6*e)
    const y=h(e,n),r=.046+.33*erode()**2.1
    const prior=ground.apronHeight(e,n)??y
    if(prior<2.13-r||prior>5.87)continue
    rock(e,n,y-.13*r,r*1.4,r*.69,r*.92,.12+erode()*.19,r>.235,2.25)
  }
  // Gravel caught in the roughness of the bank, above and below the
  // waterline. Use short isolated beds where the current turns.
  const apron=random(230518)
  for(let i=0;i<330;i++){
    const e=lerp(-2.49,4.15,apron())
    const d=lerp(-.06,2.73,apron()),n=north(e)+d
    const r=.046+.21*apron()**2.42
    const high=northFace(e,n)
    if(h(e,n)>high+.04||Math.sin(e*2.96-n*1.19)+1.92*apron()<.45)continue
    rock(e,n,high-.51*r,1.19*r,r,.91*r,.16+.37*apron(),false,19.49)
    if(d>.63&&apron()<.43)grass(e,n,high-.042,.09+.16*apron())
  }
  // A few wet fragments break the leading edge of the intermediate
  // shelf. Their low tops remain in the pulse of the passing wave.
  for(const [e,n,top,x,y,z] of [
    [61.07,1.54,5.27,.33,.67,.28],
    [60.92,2.13,5.14,.31,.67,.16],[59.84,3.67,4.84,.37,.91,.32],
    [.41,-4.15,19.52,.41,.49,.29],[.21,-4.08,19.47,.33,.58,.22],
    [.48,-2.49,19.47,.57,.67,.29],[3.67,6.95,19.52,.61,.49,.22]]){
    const water=e<10?19.49:5.44-.128*n
    rock(e,n,Math.min(top-y,h(e,n)+.51*y),x,y,z,.13,false,water)
  }
  // The drone image shows grouped basalt teeth at three forks. Station,
  // footprint radii, slope and typical clast radius are approximate.
  // Ground the blocks in the existing bed and leave the chute axes free.
  const clast=random(200817)
  for(const [e,n,rx,rz,lean,size] of [
    [-3.74,-3.85,.94,2.07,-.28,.29],[-2.04,-6.88,1.48,.75,.19,.34],
    [-1.32,1.42,.56,1.42,-.31,.27],[1.83,2.05,1.37,1.65,.22,.46],
    [3.4,3.36,1.07,.57,.32,.28],[2.79,-.89,.74,.34,.49,.39],
    [1.23,6.21,1.54,.35,.46,.28],[4.02,8.23,1.34,.29,.15,.23],
    [41.46,-4.49,1.47,.68,.24,.31],[43.43,-2.43,1.39,.91,.16,.42],
    [45.78,-1.52,1.08,.53,-.04,.48],[47.78,-1.27,1.14,.57,.06,.39],
    [49.74,.16,1.34,.79,.04,.37],[52.95,6.48,1.29,.72,.14,.38],
    [54.9,7.79,1.12,.71,.36,.46],[56.3,8.51,.88,.53,.16,.29],
    [56.77,4.96,1.27,.54,.06,.28],[52.46,-1.37,.77,.46,.11,.29],
    [57.29,12.47,.72,.48,.43,.37]]){
    for(let i=0;i<32;i++){
      const a=6.283*clast(),d=Math.sqrt(clast()),dx=rx*d*Math.cos(a)
      const x=e+dx,z=n+rz*d*Math.sin(a)+dx*lean
      const level=e<10?19.49:height(x,z),ground=h(x,z)
      if(ground>level+1.11||ground<level-2.1)continue
      const r=size*(.32+.91*clast()**1.61)*(1.27-.51*d)
      const high=Math.max(level-.05,ground)+r*(.13+1.08*clast())
      const y=Math.max(.71*r,.67*(high-ground))
      if(y>r*2.43)continue
      rock(x,z,high-y,r*(.88+.72*clast()),y,r*(.74+.57*clast()),.23+.37*clast(),r>.29,level)
    }
  }
  // Stony beds under the quiet water. Clusters follow the existing
  // contours and the smooth section between the two photographed steps.
  const shoals=random(301745)
  for(const [e,n,rx,rz] of [[10.6,-7.8,3.93,2.3],[19.4,-10.2,3.7,3.63],
    [31.6,-10.87,4.6,2.29],[40.7,-2.5,3.25,2.12],[43.68,.45,2.65,1.96],
    [53.57,-3.42,2.7,.83],[52.68,8.42,3.12,.89],[68.21,.01,5.4,2.24],
    [73.85,3.35,3.27,4.43],[67.95,19.78,4.53,2.95],[74.13,19.97,3.67,2.54],
    [80.1,23.74,3.79,2.63]]){
    for(let i=0;i<64;i++){
      const a=6.283*shoals(),d=Math.sqrt(shoals())
      const x=e+Math.cos(a)*rx*d,z=n+Math.sin(a)*rz*d
      const level=height(x,z),bedHeight=h(x,z)
      if(level-bedHeight<.16||level-bedHeight>1.57)continue
      const r=.123+.39*shoals()**2.31
      const up=Math.min(level-bedHeight-.03,.61*r)
      rock(x,z,bedHeight+up-r,1.24*r,r,(.62+.6*shoals())*r,.08,false,level)
    }
  }
  // The split block has its own measured crown and recessed fracture.
  // Smaller stones either side still follow the local bed.
  const cleft=random(442910)
  function shoreBlock(e,n,top,rx,rz,turn){
    const outline=[[1,.22],[.72,.81],[-.16,1],[-.78,.67],[-1,-.27],[-.31,-.96],[.42,-.87],[.97,-.38]]
    const offset=xyz.length/3,count=outline.length
    const cx=Math.cos(turn),cz=Math.sin(turn)
    for(let i=0;i<count;i++){
      const [x,z]=outline[i],drop=(.31-.18*z+.12*cleft())*rz
      for(let j=0;j<3;j++){
        const a=rx*(x*[1.14,1,.63][j]-.11*(2-j))
        const b=rz*(z*[1.21,.94,.61][j]-.29*(2-j))
        const east=e+cx*a-cz*b,north=n+cz*a+cx*b
        const y=j===2?top-drop:j===1?Math.min(2.07,top-.59*rz):h(east,north)-.139
        xyz.push(-east,y,north)
        weather.push(.81+.15*cleft(),.71+.24*cleft(),.15,y-2.19)
      }
      const a=offset+3*i,b=offset+3*((i+1)%count)
      for(let j=0;j<2;j++)indices.push(a+j,b+j,a+j+1,a+j+1,b+j,b+j+1)
      indices.push(a+2,b+2,offset+count*3)
    }
    xyz.push(-e,top,n)
    weather.push(.97,.92,.16,top-2.19)
  }
  foregroundBlock(xyz,weather,indices,h,cleft)
  shoreBlock(76.9,3.42,2.24,.41,.53,.56)
  washStones(xyz,weather,indices,h,cleft)
  // Hang the turf over the crown. The banks above the spray line keep
  // the same seeded grass even when the measured chart changes.
  rng=random(39718)
  for(const [e,n,y] of tufts){
    if(rng()<.73)grass(e,n,y-.011,.062+.084*rng())
  }
  for(const point of clumps)grass(...point)
  gravelBar(xyz,weather,indices,h,random(58423),grass)
  bankMoss(xyz,weather,indices)
  slotBed(patch,joints,h)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geom.setAttribute('weather',new T.Float32BufferAttribute(weather,4))
  // Parameterise the undercut by its sections. A vertical photograph
  // projected into the final camera would miss the base of the block.
  const coords=new Uint16Array(2*xyz.length/3)
  shelfUV(xyz,sills,coords)
  geom.userData.sills=sills
  for(const {start,span,cols,i0,i1,j0,j1} of [elbow,nose,shoulder,outer]){
    for(let i=0;i<=cols;i++)for(let j=0;j<span;j++){
      const k=start+i*span+j
      coords[k*2]=Math.round(T.MathUtils.clamp((i-i0)/(i1-i0),0,1)*65535)
      coords[k*2+1]=Math.round(T.MathUtils.clamp((j-j0)/(j1-j0),0,1)*65535)
    }
  }
  geom.userData.elbow=elbow
  geom.userData.nose=nose
  geom.userData.shoulder=shoulder
  geom.userData.outer=outer
  geom.userData.piers=piersLayout
  geom.setAttribute('uv',new T.BufferAttribute(coords,2,true))
  geom.setIndex(indices);geom.computeVertexNormals()
  const blocks=new T.Mesh(geom,new T.ShaderMaterial({uniforms,vertexShader:stoneVertex,fragmentShader:stoneFragment}))
  blocks.name='河床 · 玄武岩、苔藓与卵石'
  blocks.userData.riverCaster=true
  const center=new T.Vector3(-28,11,1)
  function visible(eye){
    const distance=Math.max(0,eye.position.distanceTo(center)-78)
    return distance<124*eye.projectionMatrix.elements[5]*uniforms.screenHeight.value/960
  }
  blocks.onBeforeRender=(_,__,eye)=>geom.setDrawRange(0,visible(eye)?Infinity:major)
  scene.add(blocks)
  riverStones(scene,blocks.material,ground)

  const margin=new T.BufferGeometry()
  margin.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  margin.setAttribute('blade',new T.Float32BufferAttribute(tuft,3))
  margin.setIndex(stems)
  const reeds=new T.Mesh(margin,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float seconds;
      attribute vec3 blade;
      varying vec3 p,N,tint;
      void main(){
        p=position;tint=blade;N=vec3(0.,1.,0.);
        float gust=sin(seconds*2.84+p.x*.53+p.z*.84)+.57*sin(seconds*4.1+p.x*1.75);
        p.x+=.017*blade.x*gust;
        p.z+=.009*blade.x*gust;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:shared+`
      varying vec3 tint;
      void main(){
        vec3 ray=p-cameraPosition;
        float d=length(ray);ray/=d;
        vec3 green=mix(vec3(.074,.085,.029),vec3(.31,.323,.077),tint.x);
        vec3 straw=mix(vec3(.071,.046,.019),vec3(.43,.344,.142),tint.x);
        vec3 color=mix(green,straw,smoothstep(.63,.94,tint.y))*(.71+2.43*tint.z);
        gl_FragColor=vec4(air(surface(color,N,.73),ray,d),1.);
        #include <colorspace_fragment>
      }`
  }))
  reeds.name='水边 · 莎草'
  reeds.userData.riverReceiver=true
  reeds.onBeforeRender=(_,__,eye)=>margin.setDrawRange(0,visible(eye)?Infinity:0)
  scene.add(reeds)
  projectRock(xyz,indices,bed.target(geom.attributes.normal,geom.attributes.weather))
  return {rockTop:strikeSurface(xyz,indices),tooth}
}
