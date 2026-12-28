// The map way includes both approaches. The bridge register specifies
// 54-12-1 Kirkjufellsá, 1986, SSS/P (reinforced concrete slab), 8 m long,
// 6 m carriageway. Use the present road centreline throughout.
// https://www.vegagerdin.is/media/2023/06/bruaskra_a_-tjodvegum.pdf#page=19
// https://www.vegagerdin.is/media/2025/04/bruaskra-skyringar.pdf
// The 2021 NÁTT orthophoto ends west of the opening. The flare of the
// wing walls and the dark armour revetment are visible in NÁTT negatives
// 3374/3375 (1993). Tide, grades and individual boulders are estimates.
import * as T from 'three'
import survey from './map.json'
import {random} from '../outside-art.js'
import {rock,shared,surfaceVertex} from './light.js'
import {bridgeTransition} from './road-profile.js'

const way=id=>survey.roads.find(r=>r[0]===id)[2]
const [[west,north],[east,south]]=way(372165161)
export const length=Math.hypot(east-west,south-north)
export const ux=(east-west)/length,uz=(south-north)/length
export const ce=(east+west)*.5,cn=(north+south)*.5
export const position=(u,r)=>[ce+ux*u-uz*r,cn+uz*u+ux*r]
export function axis(e,n){
  return [(e-west)*ux+(n-north)*uz,-(e-west)*uz+(n-north)*ux]
}
const line=[...way(543486428).slice(-5),...way(372165162).slice(0,3)].map(([e,n])=>{
  const [t,r]=axis(e,n)
  return [t-length*.5,r]
})
function sample(points,x){
  for(let i=1;i<points.length;i++){
    if(points[i][0]<x)continue
    const [a,v]=points[i-1],[b,w]=points[i]
    return v+(w-v)*Math.max(0,(x-a)/(b-a))
  }
  return points[points.length-1][1]
}
// The three map ways meet at the ends of a 25 m survey line, well
// outside the 8 m slab. Round each tangent break within 7.5 m of the
// joint. This integrated linear change of slope is C1 at both ends.
const half=length*.5
const slope=([a,h],[b,k])=>(k-h)/(b-a)
const westSlope=slope(line[3],line[4]),eastSlope=slope(line[5],line[6])
function rounding(d,reach=bridgeTransition){
  return Math.max(0,reach-Math.abs(d))**2/(4*reach)
}
function shift(u){
  return (u<0?-westSlope:eastSlope)*rounding(Math.abs(u)-half)
}
export const median=u=>sample(line,u)+shift(u)
// Use the same surveyed tangents in the road paint and the offset mesh.
// The outer bank and tide still follow the original way.
export function approachMedian(u){
  const d=`(abs(${u})-${half.toFixed(9)})`
  return `(${u}<0.?-${westSlope.toFixed(10)}:${eastSlope.toFixed(10)})*
    (max(0.,${d})+sq(max(0.,${bridgeTransition.toFixed(2)}-abs(${d})))/${(4*bridgeTransition).toFixed(2)})`
}
const fade=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const mix=T.MathUtils.lerp
const roadLevels=[[-155,3.46],[-119,3.09],[-87,3.06],[-52,3.01],[-31,3.03],
  [-13,3.155],[13,2.991],[29,3.068],[61,3.33],[87,3.57],[116,4.06]]
const northToe=[[-152,35.1],[-121,23.4],[-85,16.1],[-53,11.7],[-26,9.53],[-11,8.64],
  [8,8.61],[16,8.93],[24,15.4],[38,29.7],[54,56.5]]
const southToe=[[-146,14.3],[-108,12.9],[-84,12.2],[-51,10.4],[-23,9.31],[-8,8.72],
  [7.5,8.63],[11,15.6],[16,26.42],[19.8,27.49],[24,17.31],[35,12.6],[62,16.28],[94,28.5]]
const deckGrade=slope(roadLevels[5],roadLevels[6])
const gradeWest=deckGrade-slope(roadLevels[4],roadLevels[5])
const gradeEast=slope(roadLevels[6],roadLevels[7])-deckGrade
const lift=u=>(u<0?gradeWest:gradeEast)*rounding(Math.abs(u)-13,4.5)
export const level=u=>sample(roadLevels,u)+lift(u)
export const roadWidth=u=>3+.6*fade(Math.abs(u),5,18)
export const crest=(u,d)=>level(u)-.016*d
export const wallR=3.54,span=4,flare=.735
export function tideGrade(e,n,y){
  const u=(e-ce)*ux+(n-cn)*uz,r=-(e-ce)*uz+(n-cn)*ux-sample(line,u)
  const a=Math.abs(u),d=Math.abs(r)
  if(a>214||d>46)return y
  const q=fade(u,-214,-174)*(1-fade(u,51,99))
  const shoulder=roadWidth(u)+.88+.24*fade(a,11,39)
  const up=sample(roadLevels,u)-.016*d
  // The two remote shorelines are asymmetric. Retain the short spit on
  // the lagoon side of the southern abutment instead of mirroring the sea.
  const toe=sample(r>0?northToe:southToe,u)
  const outer=Math.min(toe,24.7)
  const westBeach=r>0?fade(-u,67,108):0
  const side=fade(d,shoulder-.34,shoulder+.81)
  const v=.37*Math.sin(u*.63+d*.31)+.24*Math.sin(u*.24-r*.97)+
          .15*Math.cos(u*3.43+r*2.3)+.08*Math.sin(r*7.1-u*5.7)
  const frac=(d-shoulder+side*v*.61)/(outer-shoulder)
  const slope=up-(up-.18)*Math.max(0,frac)-.19*fade(frac,.73,1.12)
  const shingle=up-1.64*fade(d,shoulder,11.53)-1.7*fade(d,10.23,outer+1.64)
  const shore=mix(slope,shingle,westBeach)+side*(.155*v+.145*Math.sin(frac*5.65))
  const gravel=shore+fade(d,outer-3,outer)*.15*v
  const ground=gravel-(.74+.18*v)*fade(frac,1.,1.39)
  let h=Math.max(-1.43,ground)
  if(r<0&&u>6&&u<33&&d>9){
    const tongue=fade(u,6,15)*(1-fade(u,18,33))*fade(d,9,16)
    const shelf=1.97-.065*(d-12)+v*.41-Math.max(0,d-toe+2)*.39
    h=mix(h,Math.max(h,Math.min(1.66,shelf)),tongue)
  }
  // Wall faces keep nearly vertical banks inside the concrete. Each
  // end splays out into the riprap. No ground spans the tidal opening.
  const angle=span+flare*Math.max(0,d-wallR)
  if(a<19&&d<14){
    const top=up-.042-.39*Math.max(0,d-wallR)
    const cut=a-angle
    const bottom=-1.62+.23*v+.28*fade(d,6,12)
    const fill=mix(bottom,Math.min(h,top+.09),fade(cut,-.03,.86))
    h=mix(fill,h,fade(a,12,19)+fade(d,9.3,14)*(1-fade(a,12,19)))
  }
  // The white gravel shoulder and the soil below the name board rise
  // behind the flared walls. Only add dry material beyond the asphalt.
  if(a>4.72&&a<16&&d>3.1&&d<5.8&&h>1.96){
    const bank=sample(roadLevels,u)+(r>0?.217:.047)-.048*Math.max(0,d-3.64)+.045*v
    const crest=fade(d,roadWidth(u)+.472,roadWidth(u)+.89)*(1-fade(d,4.6,5.8))
    const inside=fade(a-angle,.6,1.31)*fade(a,4.72,5.9)*(1-fade(a,10,16))
    h=mix(h,Math.max(h,bank),crest*inside*fade(h,1.96,2.65))
  }
  // The horizontal and vertical curves apply only to the dry carriageway.
  // Keep the wing walls, loose stone, submerged slopes and waterline fixed.
  if(d<2.64&&h>2.4)h+=(lift(u)+.016*(d-Math.abs(r-shift(u))))*(1-fade(d,2.06,2.64))
  const margin=(r>0?fade(u,20,39):fade(u,24,53))
  const reach=mix(Math.min(40,toe+5),7.9,margin)
  const apron=1.-(1.-fade(e,318,334))*fade(d,19,23)
  const effect=q*apron*(1-fade(d,reach,reach+6.4))
  return mix(y,h,effect)
}

// Reuse the game's lighting and displaced basalt textures. Meter-space
// coordinates match the deck, the tide shader and the CPU elevation grid.
export const tidalAxes=`
uniform sampler2D tidalDepth;
const vec2 crossing=vec2(${ce.toFixed(6)},${cn.toFixed(6)});
const vec2 roadDirection=vec2(${ux.toFixed(9)},${uz.toFixed(9)});
vec2 onRoad(vec2 a){
  return vec2(dot(a,roadDirection),dot(a,vec2(-roadDirection.y,roadDirection.x)));
}
vec2 tideUV(vec2 en){return (onRoad(en-crossing)+vec2(216.,56.))/vec2(316.,112.);}
float jointShadow(vec2 en,float h){
  vec2 uv=tideUV(en);
  vec2 angle=onRoad(vec2(-sunDir.x,sunDir.z))/max(.24,sunDir.y)/vec2(316.,112.);
  float a=texture2D(tidalDepth,uv+angle*.17).b*6.375-2.;
  float b=texture2D(tidalDepth,uv+angle*.46).b*6.375-2.;
  return smoothstep(.0,.22,max(a-h-.18,b-h-.49))*(lightMix.x+lightMix.y);
}
vec2 nearRoute(vec2 en){
  vec2 q=onRoad(en-crossing);
  q.y-=.01971*min(0.,q.x+12.479)+.04913*max(0.,q.x-12.479)
      +.03254*min(0.,q.x+84.483)+.1327*min(0.,q.x+120.575)
      +.04812*min(0.,q.x+162.054);
  return q;
}
float seawallShade(vec2 q,float h){
  vec2 s=onRoad(vec2(-sunDir.x,sunDir.z));
  vec2 c=abs(q+s*max(0.,3.18-h)/max(.12,sunDir.y));
  float sun=(1.-smoothstep(4.16,4.76,c.x))*(1.-smoothstep(3.5,4.18,c.y));
  return sun*(lightMix.x+lightMix.y)*smoothstep(.0,.08,sunDir.y);
}
`
export function causewayMaterial(mat){
  if(!mat?.isShaderMaterial)return mat
  return new T.ShaderMaterial({uniforms:mat.uniforms,vertexShader:surfaceVertex,fragmentShader:rock+tidalAxes+`
  void main(){
    if(cameraPosition.y<0.&&p.y<0.)discard;
    vec3 ray=p-cameraPosition;float dist=length(ray);ray/=dist;
    vec3 normal=normalize(N);
    vec2 en=vec2(-p.x,p.z),q=nearRoute(en);
    float a=abs(q.x),d=abs(q.y);
    vec2 boundary=min(en-vec2(256.,-96.),vec2(500.,168.)-en);
    float amt=smoothstep(.25,9.,min(boundary.x,boundary.y));
    float reach=mix(13.7,8.5,smoothstep(21.,42.,q.x));
    if(q.y<0.)reach+=11.2*smoothstep(7.,16.,q.x)*(1.-smoothstep(19.,37.,q.x));
    float mask=amt*(1.-smoothstep(reach-2.,reach+1.4,d));
    float shingle=amt*smoothstep(67.,103.,-q.x)*smoothstep(5.3,8.1,q.y)*(1.-smoothstep(13.6,22.,q.y));
    vec3 c=atmoRock(p,normal,dist);
    if(mask+shingle>.002){
      vec2 uf=vec2(q.x+.23*q.y,q.y+.41*p.y);
      float grain=texture2D(grass,uf*.32).r;
      vec3 stone=texture2D(basalt,uf*.174).rgb;
      float flake=texture2D(crags,uf*.62).r;
      float wet=1.-smoothstep(.013,.71,p.y+grain*.21-.125);
      float ridge=smoothstep(4.08,5.81,d+grain*.3);
      float mineral=fbm(uf*.55);
      vec3 gravel=mix(vec3(.134,.114,.086),vec3(.076,.075,.068),ridge);
      gravel*=.41+.76*mineral+.24*flake+.4*(grain-.3);
      gravel*=.51+1.41*stone.r;
      gravel*=1.-.51*wet;
      vec4 contacts=texture2D(tidalDepth,tideUV(en));
      float shade=max(seawallShade(q,p.y),jointShadow(en,p.y)*.81);
      float ao=1.-.45*smoothstep(2.64,3.64,d)*(1.-smoothstep(3.71,4.43,d))*(1.-smoothstep(5.,12.,a));
      ao*=1.-.67*contacts.g;
      gravel*=.82+.18*noise(uf*.21);
      // Finer fragments near the road edge, interspersed between
      // individual blocks. Vary apparent scale with local armouring.
      float fines=noise(uf*14.2);
      float aggregate=noise(uf*28.73);
      float chip=smoothstep(.36,.78,.5*fines+.59*aggregate);
      gravel*=.64+.33*chip+.46*fines;
      gravel+=vec3(.043,.032,.017)*smoothstep(.54,.88,chip*grain+.26*flake);
      float verge=abs(d-3.6)+smoothstep(3.,4.,p.y);
      ao*=1.-.48*(1.-smoothstep(.16,.51,verge))*(1.-smoothstep(10.,18.,a));
      gravel=mix(gravel,vec3(.193,.162,.114)*(.66+.52*grain+.38*flake),shingle);
      // Sparse, wind-scoured banks of moss and bent grass in pockets of
      // the upper rubble. Below the head of the bank keep bare basalt.
      float clump=.71*mineral+.21*flake+.19*grain+.17*noise(uf*2.37);
      float grassEdge=smoothstep(3.71,4.51,d+.33*grain);
      float turf=smoothstep(.51,.72,clump)*grassEdge*smoothstep(1.96,2.93,p.y);
      vec3 moss=pastureTint(mix(vec3(.062,.071,.018),vec3(.175,.184,.048),grain));
      gravel=mix(gravel,moss*(.58+.48*aggregate+.39*fines),.91*turf);
      float height=stone.r*.23+grain*.063+.068*flake+.032*chip;
      vec3 n=brokenNormal(normal,p,height);
      vec3 bc=surface(gravel,n,1.-shade)*ao*(.96-.32*shade);
      vec3 sky=mist(reflect(ray,n));
      bc+=sky*wet*.047;
      c=mix(c,bc,max(mask,shingle)*.97);
    }
    gl_FragColor=vec4(air(c,ray,dist),1.);
    #include <colorspace_fragment>
  }`})
}

const bridgeVertex=`
attribute vec3 tint,pattern;
varying vec3 p,N,albedo;
varying float type;
varying vec2 panel;
void main(){
  p=position;N=normal;albedo=tint;type=pattern.z;panel=pattern.xy;
  if(type>3.5&&type<4.5){
    float limit=pattern.x>1.5?140.:pattern.x>.5?355.:795.;
    float buried=smoothstep(limit*.72,limit,distance(cameraPosition,p));
    p.y-=buried*1.55;
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`
const bridgeFragment=shared+tidalAxes+`
uniform sampler2D basalt,farm,signPaint;
varying vec3 albedo;
varying float type;
varying vec2 panel;
void main(){
  if(cameraPosition.y<0.&&p.y<0.)discard;
  vec3 ray=p-cameraPosition;float dist=length(ray);ray/=dist;
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  vec2 q=nearRoute(vec2(-p.x,p.z));
  vec2 tangent=onRoad(vec2(-n.x,n.z));
  vec2 wall=vec2(dot(q,vec2(-tangent.y,tangent.x)),p.y);
  vec2 rockUV=p.xz+p.y*vec2(.61,-.72);
  vec2 uv=mix(wall,rockUV,smoothstep(.39,.73,abs(n.y)));
  float rain=noise(uv*vec2(12.5,.97));
  float grit=noise(uv*32.8);
  float wet=1.-smoothstep(.015,.64,p.y+.095*rain-.069);
  float shade=seawallShade(q,p.y);
  vec3 c=albedo,shine=vec3(0.);
  float ao=1.;
  if(type>4.5){
    c=texture2D(signPaint,panel,-.3).rgb*(1.11+.11*rain+.13*grit);
    shine=.018*mist(reflect(ray,n));
    // The red and yellow films of the two yield signs catch the
    // remaining skylight, especially when viewed nearly head-on.
    float foil=step(.642,panel.x)*step(panel.x,.774)*step(panel.y,.248*384./896.);
    shine+=c*foil*(.029*lightMix.x+.039*autumn)*pow(abs(dot(ray,n)),1.73);
  }else if(type>3.5){
    vec3 plane=normalize(cross(dFdx(p),dFdy(p)));
    n=normalize(mix(n,plane,.625));
    uv=rockUV;
    vec3 basaltFace=texture2D(basalt,uv*.41).rgb;
    float patina=texture2D(farm,uv*vec2(.57,.285)).r;
    float fractures=noise(uv*6.25);
    float chip=basaltFace.g+.141*(grit-.5);
    float fleck=smoothstep(.53,.67,chip+.19*fractures);
    c*=.23+.57*patina+.88*basaltFace.r+.57*fractures+.24*grit;
    c+=vec3(.039,.034,.021)*fleck;
    c*=.77+.33*fractures+.38*(grit-.5);
    shade=max(shade,.82*jointShadow(vec2(-p.x,p.z),p.y));
    float algae=1.-smoothstep(.04,.53,p.y+.22*(grit+patina-.67));
    c=mix(c,c*vec3(.61,.82,.43),algae*.74);
    n=normalize(n+vec3(.31*(grit-.55),.12*(chip-.4),.27*(patina-.46)));
    ao*=.63+.37*smoothstep(-.36,.41,n.y);
  }else if(type<1.5){
    float patches=texture2D(basalt,uv*.262).r;
    float worn=texture2D(farm,uv*vec2(.69,.345)).r;
    float seams=abs(fract(uv.x*.62)-.5);
    float horizontal=abs(fract(p.y*1.17+.11)-.5);
    float slot=1.-smoothstep(.003,.012,seams);
    float band=smoothstep(.48,.69,rain+.46*patches);
    float drip=1.-smoothstep(.05,.84,2.85-p.y);
    float dark=1.-smoothstep(.0,.11,p.y+.018*grit);
    c*=.55+.21*grit+.51*worn+.58*patches-.047*slot;
    c*=1.-.29*band*(.35+.65*drip);
    float course=1.-smoothstep(.002,.012+fwidth(p.y),horizontal);
    float marks=noise(uv*vec2(.77,13.3));
    float streak=smoothstep(.22,.76,rain+.13*grit+.16*marks);
    c*=.71+.34*streak+.21*marks-.052*course;
    c+=vec3(.074,.066,.049)*streak*(1.-smoothstep(.0,.063,abs(p.y-.387+.069*rain)));
    c*=mix(vec3(1.),vec3(.38,.51,.31),wet);
    c*=.68+.32*smoothstep(.0,.72,abs(q.y)-3.12);
    c*=1.-.46*dark;
    ao*=.4+.6*smoothstep(-.85,.1,n.y);
    ao*=1.-.46*(1.-smoothstep(3.36,4.65,abs(q.y)))*(1.-smoothstep(2.34,2.78,p.y));
  }else{
    float metallic=smoothstep(.66,.98,abs(n.y));
    float spots=noise(p.xz*2.79+.32*p.y);
    c*=.61+.33*grit+.19*rain+.34*spots+.17*metallic;
    float salt=smoothstep(.58,.92,.73*rain+.42*grit+.08*spots);
    c+=vec3(.044,.027,.011)*salt;
    if(type>2.5)c*=1.38+.14*rain;
    // Thin galvanized W-section, with roll marks along its length.
    // Use the sky on top of each rib and a dark diffuse fill below.
    float brush=noise(vec2(q.x*1.72,p.y*64.));
    float bloom=texture2D(farm,vec2(q.x*.456,p.y*.81)).r;
    float face=smoothstep(-.73,.73,n.y);
    if(type<2.5)c*=(.464+.292*face)*(.62+.56*bloom+.25*brush+.29*spots);
    float glint=(.009+.038*pow(1.-abs(dot(n,ray)),3.))*(.41+.87*face);
    shine=mist(reflect(ray,n))*glint*(1.-smoothstep(2.2,2.9,type));
  }
  c*=1.-.53*wet;
  shine+=mist(reflect(ray,n))*wet*.044*(1.-smoothstep(2.2,2.9,type));
  vec3 lit=surface(c,n,1.-shade)*ao*(1.-shade*.28)+shine*(1.-.57*shade);
  gl_FragColor=vec4(air(lit,ray,dist),1.);
  #include <colorspace_fragment>
}`

// Jumbled angular rock-armour stones. Orient each contact plane on the
// measured slope, then bury its foot so even the reverse side can be seen.
function riprap(b,ground,obstacle,stamp){
  const rand=random(7611)
  const colors=[0x574f47,0x5f5546,0x554e43,0x827263,0x666157,0x756d5a,0x4a4743,0x847973]
  const row=new Map()
  for(let j=0;j<7390;j++){
    // The crest of the armour was visible above the shoulder on both
    // sides of the 2019 drive, particularly at the penultimate post.
    const fill=j>=6920,ridge=j>=6430&&!fill
    let u
    if(fill)u=9.08+7.27*rand()
    else if(j>=6840)u=9.3+(j-6840+rand())*.344
    else if(ridge)u=-165+(j-6430+rand())*.381
    else if(j>=5570)u=-188+rand()*54
    else u=rand()<.61?-134+rand()*179:-24+rand()*46
    const side=(fill||rand()<.5)?-1:1
    const toe=sample(side>0?northToe:southToe,u)
    const aux=rand(),high=roadWidth(u)+.82
    let d=high+Math.min(17,toe-high+.43)*(.043+.956*aux)
    if(fill)d=9.41+15.35*rand()
    else if(ridge)d=high+.14+.69*rand()
    else if(side<0&&u>12&&u<26&&rand()>.52)d=toe+1.-rand()*6.
    if(Math.abs(u)<Math.min(9.15,span+.61+flare*Math.max(0,d-wallR)))continue
    const r=sample(line,u)+side*d,[e,n]=position(u,r)
    let y=ground.elevation(e,n)
    // Angular fill on the landward side of the low return. The buried
    // base meets the existing tongue without displacing the tide grid.
    if(fill){
      const baseY=.32+.147*(u-8.7)-.021*(d-13)
      if(y>baseY-.06)continue
      y=Math.max(.27,baseY-.103)
    }
    if(y<-.48||y>3.3||e<264||e>494||n>154||n< -91)continue
    let dim
    if(fill)dim=.481+.41*rand()
    else if(ridge)dim=.43+.52*rand()
    else dim=mix(.27,.93,Math.min(1,aux*2.21))*(.2+1.04*rand()**1.05)
    const height=dim*(ridge?.324+.316*rand():.18+.447*rand())
    if(y+height<-.112)continue
    const dx=fill?-.103:Math.max(-.78,Math.min(.78,(ground.elevation(e-.31,n)-ground.elevation(e+.31,n))/.62))
    const dz=fill?-.118:Math.max(-.78,Math.min(.78,(ground.elevation(e,n+.31)-ground.elevation(e,n-.31))/.62))
    const rad=rand()*6.28,c=Math.cos(rad),s=Math.sin(rad)
    const k=dim*(.46+rand()*.43),l=dim*(.28+.37*rand()),a=rand()*.32-.16

    const base=[],rim=[],head=[],count=5+(rand()<.51?1:0)
    const tint=colors[Math.floor(rand()*(ridge?3:colors.length))]
    for(let i=0;i<count;i++){
      const alpha=(i+.35*(rand()-.5))*2*Math.PI/count
      const X=k*Math.cos(alpha),Z=l*Math.sin(alpha)
      const x=c*X-s*Z,z=s*X+c*Z
      const foot=.76+rand()*.25,cap=.32+rand()*.51
      const point=(f,h)=>[-e+f*x,y+.69*f*(dx*x+dz*z)+h,n+f*z]
      const root=point(foot,-height-.18)
      if(fill)root[1]=Math.min(.20,root[1])
      base.push(root)
      rim.push(point(.93+.17*rand(),height*(.13+.52*rand())))
      const summit=point(cap,height*(.68+.33*rand())+a*x)
      summit[0]+=k*.18*c;summit[2]+=k*.18*s
      head.push(summit)
    }
    // Independent of the receding tide, no head may emerge through
    // the concrete. Test the rotated vertices against the outer face.
    let zMax=-Infinity,blocks=false
    for(const ring of [base,rim,head])for(const v of ring){
      const along=(-v[0]-ce)*ux+(v[2]-cn)*uz,across=(v[0]+ce)*uz+(v[2]-cn)*ux
      const du=Math.abs(along),dr=Math.abs(across)
      if(fill&&(du<8.64||dr>25.09||dr>22.7&&du<9.22))blocks=true
      if(ridge&&Math.abs(across-sample(line,along))<Math.max(3.92,roadWidth(du)+.24))blocks=true
      if(dr<wallR+5.68&&du<span+flare*Math.max(0,dr-wallR)+.805)blocks=true
      zMax=Math.max(zMax,v[1])
    }
    // Do not pierce the two returns on the inside of the lagoon.
    if(!fill&&r< -8.8&&u>6&&u<10.1)blocks=true
    if(!fill&&r< -24.2&&r> -26.9&&u>8&&u<19.5)blocks=true
    if(blocks)continue
    stamp(u,r,zMax,dim*.74)
    b.rock(base,rim,head,tint,dim)
    if(zMax>0){
      const i=Math.floor(u/4),j=Math.floor(r/3),id=i*256+j
      const previous=row.get(id),h=zMax+.044
      if(!previous||previous.h<h)row.set(id,{i,j,h})
    }
  }
  for(const {i,j,h} of row.values()){
    const [e,n]=position(i*4+2,j*3+1.5)
    obstacle(e,n,3.61,4.58,h,-uz,ux)
  }
}

// One RGBA texel per 25 cm. R contains ground height. The G/B channels
// hold stone contacts and crown height, A local waterline disturbance.
// All are in bridge axes; a zero elevation encodes as 80.
function tideTable(ground){
  const w=1264,h=448,data=new Uint8Array(w*h*4)
  const encode=y=>Math.max(0,Math.min(255,Math.round((y+2)*40)))
  for(let j=0,i=0;j<h;j++)for(let a=0;a<w;a++,i+=4){
    const u=(a+.5)*.25-216,r=(j+.5)*.25-56
    const y=ground.elevation(ce+ux*u-uz*r,cn+uz*u+ux*r)
    data[i]=data[i+2]=encode(y)
  }
  function stamp(u,r,top,radius){
    const x=(u+216)*4-.5,y=(r+56)*4-.5
    const size=radius*6.33+.42
    for(let j=Math.ceil(y-size);j<=y+size;j++)for(let i=Math.ceil(x-size);i<=x+size;i++){
      const q=((i-x)**2+(j-y)**2)/(size*size),k=4*(i+j*w)
      if(q>1||k<0||k>=data.length)continue
      data[k+1]=Math.max(data[k+1],Math.round(255*(1-q)**1.7))
      const z=encode(top)
      if(z>data[k+2])data[k+2]=mix(data[k+2],z,1-fade(q,.08,.69))
      if(top<.76)data[k+3]=Math.max(data[k+3],255*(1-q))
    }
  }
  function texture(){
    const t=new T.DataTexture(data,w,h,T.RGBAFormat)
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true;t.needsUpdate=true
    return t
  }
  return {stamp,texture}
}

// Share the rock vertices. Keep large blocks in the first index range so
// that distant cameras and both water reflections can skip smaller stones.
function stoneMesh(material){
  const pos=[],tint=[],pattern=[],indices=[[],[],[]]
  function rock(base,rim,head,tone,size){
    const start=pos.length/3,n=base.length
    const id=size>.52?0:size>.26?1:2,faces=indices[id]
    const color=new T.Color(tone)
    for(const [j,ring] of [base,rim,head].entries()){
      const light=[.44,.87,1.09][j]
      for(const p of ring){
        pos.push(...p);pattern.push(id,0,4)
        tint.push(Math.round(255*color.r*light),Math.round(255*color.g*light),Math.round(255*color.b*light))
      }
    }
    for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n
      faces.push(a,b,b+n,b+n,a+n,a,a+n,b+n,b+2*n,b+2*n,a+2*n,a+n)
      if(j>0&&j<n-1)faces.push(start+2*n,a+2*n,b+2*n)
    }
  }
  function mesh(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('tint',new T.Uint8BufferAttribute(tint,3,true))
    geo.setAttribute('pattern',new T.Uint8BufferAttribute(pattern,3))
    geo.setIndex([].concat(...indices));geo.computeVertexNormals()
    const stones=new T.Mesh(geo,material)
    const large=indices[0].length,middle=large+indices[1].length
    const bounds=new T.Box3().setFromBufferAttribute(geo.attributes.position)
    stones.onBeforeRender=(_,scene,camera)=>{
      const d=bounds.distanceToPoint(camera.position)
      geo.setDrawRange(0,d>798?0:d>357?large:d>141?middle:geo.index.count)
    }
    return stones
  }
  return {rock,mesh}
}

export function shoreArmour(uniforms){
  return stoneMesh(new T.ShaderMaterial({uniforms,vertexShader:bridgeVertex,fragmentShader:bridgeFragment,side:T.DoubleSide}))
}

export function installBridge(b,ground,scene,uniforms,obstacle){
  const table=tideTable(ground)
  const material=new T.ShaderMaterial({
    uniforms,vertexShader:bridgeVertex,fragmentShader:bridgeFragment,side:T.DoubleSide
  })
  material.addEventListener('dispose',()=>uniforms.signPaint.value?.dispose())
  const geo=b.geometry()
  geo.computeVertexNormals()
  const deck=new T.Mesh(geo,material)
  deck.name='Kirkjufellsá · 54 号公路桥'
  scene.add(deck)
  const bank=stoneMesh(material)
  riprap(bank,ground,obstacle,table.stamp)
  const stones=bank.mesh()
  stones.name='54 号公路 · 抛石护坡'
  scene.add(stones)
  uniforms.tidalDepth={value:table.texture()}
}
