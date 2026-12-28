import {embankment,stairHeight,stairCut} from './parkStair.js'
import field from './parkField.json'
import {mix} from '../vitus/mesh.js'
import {courtPoint,streetLip} from './court.js'
import {groundField} from './parkPath.js'

const {x:X,z:Z,cols,rows,pitch,change}=field
const offset=(i,j)=>j*cols+i
const saturate=u=>Math.max(0,Math.min(1,u))
const apron=[-110,-319,-95,-258],junction=[-95,-294,-78,-258]
const west=[-78,-292,-48,-251],east=[-48,-319,-13,-251]
const recess=[-44,-337,-13,-319],beach=[-45,-251,-13,-225]
const bounds=[apron,junction,west,east,recess,beach]
const seam=(x)=>-257.652942+(x+103.864269)*(.29264/10.610966)
const patchEnd=x=>seam(Math.max(-109.,Math.min(x,-78.)))
let mm=0
const grid=Float32Array.from(change,h=>(mm+=h)*.001)
const refined=grid.slice(),end=new Float32Array(65)
const inside=(x,z)=>x>=-110&&x<=-13&&z>=Z&&z<=-225&&
  (z< -319?x>=-44:z> -251?x>=-45:x<=-78?z<=patchEnd(x)&&(x<=-95||z>=-294):(x>=-48||z>=-292))
const row=(x,z)=>(x-X)/pitch+cols*((z-Z)/pitch)
const lipEdges=streetLip().filter(([p,q])=>q[0]-p[0]>.00001)
const spanLip=[]
const begin=lipEdges[0][0],stop=lipEdges.at(-1)[1]
const atX=(x,p,q)=>mix(p[1],q[1],saturate((x-p[0])/(q[0]-p[0])))
const south=x=>{
  const u=(x-X)/pitch
  const i=Math.min(63,Math.floor(u)),n=offset(i,(-258-Z)/pitch)
  return mix(refined[n],refined[n+1],u-i)
}
export const parkCut=()=>`
  if(P.x<=-13. && ((P.x>=-44. && P.y>=-337. && P.y< -319.) || (P.x>=-45. && P.y> -251. && P.y<=-225.)))discard;
  if (P.x>=-110. && P.x<=-13. && P.y>=-319. && P.y<=-251.) {
    float e=-257.652942+(max(-109.,P.x)+103.864269)*(.29264/10.610966);
    if(P.x<=-78. ? (P.y<e && (P.x<=-95. || P.y>=-294.)) : (P.x>=-48. || P.y>=-292.))discard;
  }
`

// Same diagonal split as masonry.grid. Use the current street-kerb
// height at the seam. The last row spans less than a metre there.
function value(a,c,d,e,u,v){
  return v<=u?a+(c-a)*u+(e-c)*v:a+(e-d)*u+(d-a)*v
}
export function lawnHeight(x,z){
  if(!inside(x,z))return
  const tread=stairHeight(x,z)
  if(tread!=null)return tread
  const u=(x-X)/pitch,v=(z-Z)/pitch
  const i=Math.min(Math.floor(u),cols-2),j=Math.min(Math.floor(v),rows-2)
  if(x<=-78&&z>=-258){
    const p=spanLip.find(t=>x<=t.x1+.0000004)
    if(!p)return
    const u=saturate((x-p.x)/(p.x1-p.x))
    const z1=mix(p.z,p.z1,u)
    if(z+258<=u*(p.z1+258)){
      return mix(p.a,p.b,u)+(p.d-p.b)*(z+258)/(p.z1+258)
    }
    return mix(p.c,p.d,u)+(p.a-p.c)*(z1-z)/(p.z+258)
  }
  const n=offset(i,j)
  return value(refined[n],refined[n+1],refined[n+cols],refined[n+cols+1],u-i,v-j)
}

function segment(x,z){
  const {u,v,green}=groundField(x,z)
  // The unbound paths and tree beds extend up to the bronze covers.
  // Keep the path UVs in metres along the bend.
  const a=Math.max(0,Math.min(1,(green+2)*.25))
  return [[u,v],[1,a,1]]
}

export function parkPaving(b,base){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=offset(i,j),x=X+i*pitch,z=Z+j*pitch
    if(!inside(x,z))continue
    const h=grid[k],g=base(x,z)
    const south=Math.min(-225-z,Math.hypot(Math.max(0,x+45),Math.max(0,-251-z)))
    const north=Math.min(z-Z,Math.hypot(Math.max(0,x+44),Math.max(0,z+319)))
    const frame=Math.min(x-X,-13-x,north,south)
    const gravel=x> -45&&z> -273.9&&z< -225.?saturate((z+273.9)*.65)*saturate((x+45)*.55):0
    const river=Math.max(gravel,saturate((h-2.18)*1.225))
    let scale=saturate(frame*.55)*river
    if(x< -78&&z> -259.9&&x< -103.9)scale*=saturate((patchEnd(x)-z)*.59)
    if(x> -95&&x< -48)scale*=saturate((z-(x<=-78?-294:-292))*.68)
    if(x>=-96&&x<=-94.99&&z< -294)scale*=saturate((-95-x))
    if(x>=-48&&x<=-46&&z< -292)scale*=saturate((x+48)*.64)
    refined[k]=embankment(x,z,mix(g,h,scale))
  }
  for(let j=0;j<end.length;j++){
    const x=X+j*pitch,z=patchEnd(x)
    end[j]=courtPoint(x,z+.00006)??base(x,z)
    if(x>stop[0])end[j]=mix(stop[1],end[j],saturate((x-stop[0])*.713))
    if(x<begin[0])end[j]=mix(begin[1],end[j],saturate((begin[0]-x)*.651))
  }
  function strip(x,z,n,m){
    let coord
    b.grid('parkPaving',n,m,(s,t,i,j)=>{
      const px=x+i*pitch,pz=z+j*pitch
      const h=refined[row(px,pz)]
      coord=segment(px,pz)
      return [px,h,pz]
    },()=>coord[0],()=>coord[1])
  }
  for(const [x,z,a,c]of bounds)strip(x,z,(a-x)/pitch,(c-z)/pitch)
  spanLip.length=0
  const gridX=Array.from(end,(_,j)=>X+j*pitch)
  const outside=x=>{
    const i=Math.min(63,Math.floor((x-X)/pitch))
    if(Math.abs(x-begin[0])<.0001)return begin[1]
    if(Math.abs(x-stop[0])<.0001)return stop[1]
    return mix(end[i],end[i+1],(x-gridX[i])/pitch)
  }
  const cuts=gridX.concat(lipEdges.flatMap(([p,q])=>[p[0],q[0]])).sort((x,y)=>x-y)
  let previous
  for(let j=1;j<cuts.length;j++){
    const x=cuts[j-1],x1=cuts[j]
    if(x1-x<.00001)continue
    const e=lipEdges.find(([p,q])=>p[0]<=(x+x1)/2&&q[0]>=(x+x1)/2)
    const z=patchEnd(x),z1=patchEnd(x1),a=south(x),a1=south(x1)
    const c=e?atX(x,...e):outside(x),d=e?atX(x1,...e):outside(x1)
    spanLip.push({x,x1,z,z1,a,b:a1,c,d})
    if(previous!=null&&Math.abs(previous-c)>.0001)
      b.face('solid',[x,a,-258],[x,c,z],[x,previous,z],null,[.24,.206,.162])
    previous=d
    let coord
    b.grid('parkPaving',1,1,(s,t)=>{
      const px=s?x1:x,py=t?(s?d:c):(s?a1:a),pz=t?(s?z1:z):-258
      coord=segment(px,pz)
      return [px,py,pz]
    },()=>coord[0],()=>coord[1])
  }
}

// Three calibrated rectangles from TaK 14 and 23. Colour and the
// small chips are separate from the polygon and bevel channels.
export const joints=`
vec3 graniteBed(vec2 uv,float band,vec2 p){
  vec2 drift=vec2(grain(p*6.17),grain(p*9.2))-.5;
  vec2 st=(uv+.00543*drift);
  vec2 at=vec2(st.x,(band+.009+fract(st.y)*.982)/3.);
  vec2 scale=vec2(1.,.3333);
  vec3 sampleStone=textureGrad(promenade,at,dFdx(uv)*scale,dFdy(uv)*scale).rgb;
  float rough=grain(p*69.3);
  float spotted=.52*grain(p*171.8)+.48*rough;
  float aggregate=1.+(spotted-.5)*1.262+.314*(grain(p*31.23)-.5);
  vec3 cobble=mix(vec3(.127,.118,.106),vec3(.36,.348,.317),sampleStone.x);
  float warm=grain(p*.934);
  cobble*=mix(vec3(.886,.93,1.06),vec3(1.12,1.,.873),warm);
  vec3 crushed=vec3(.062,.052,.039)*(.513+.873*rough);
  vec3 tile=cobble*aggregate*(.478+sampleStone.z*1.067);
  return mix(crushed,tile,smoothstep(.0,.77,sampleStone.y));
}
`
export const parkShade=`
  vec2 p=quay.xz;
  ${stairCut}
  float u=vQuayUv.x,d=vQuayUv.y;
  float grass=source.g*4.-2.;
  float edgeAA=clamp(length(fwidth(vQuayUv)),.001,.137);
  float grain1=grain(p*1.3), grain2=grain(p*27.47);
  float brush=.89+.273*grain1+.284*(grain2-.5);
  vec3 crop=mix(vec3(.051,.088,.013),vec3(.167,.224,.041),grain(.64*p));
  crop*=.681+.55*grain(p*17.)+.323*(grain(p*61.)-.5);
  vec3 fill=mix(vec3(.234,.192,.139),vec3(.362,.338,.268),grain(.91*p));
  vec3 sand=fill*brush;
  vec2 street=vec2(-p.y-.42*p.x,p.x-.42*p.y);
  vec2 trace=(street*144.-vec2(682.,415.))/vec2(830.,438.);
  vec3 joints=texture2D(streetGrid,trace).rgb;
  float spacing=max(.002,length(fwidth(p)));
  float polish=1.-smoothstep(.04,.137,spacing);
  float gap=1.-smoothstep(.006,.204,joints.y);
  vec3 grey=mix(vec3(.192,.161,.129),vec3(.339,.325,.295),joints.r);
  grey*=mix(.234,.74+.38*joints.z,1.-gap*polish);
  vec3 surface=sand;
  if(p.x< -77.15){
    surface=grey;
    float v1=abs(dot(p-vec2(-94.251,-293.564),vec2(-.86962,.49378)));
    float v2=abs(dot(p-vec2(-94.251,-293.564),vec2(-.95847,.28503)));
    float v3=abs(dot(p-vec2(-103.049,-256.064),vec2(.99706,-.07657)));
    float s=p.y< -293.56?v2:v1;
    if(p.y> -273.25)s=23.;
    if(p.y> -269.3&&p.x< -99.1)s=min(s,v3);
    if(s<1.142){
      vec3 seam=bed(vec2(s,p.y+.45*p.x),vec2(.093,.094),.5);
      surface=vec3(.232,.217,.192)*(.77+.465*seam.y);
      if(s>1.)surface*=1.154;
      surface*=1.-.44*(1.-smoothstep(.001,.006,seam.x))*polish;
    }
    if(p.x> -80.)surface=mix(grey,sand,smoothstep(-80.,-77.15,p.x));
  }
  if (d>-.19 && u>8.5 && u<118.2){
    vec2 map=vec2(u,d);
    if(d<0.){
      vec3 kerb=bed(map,vec2(.916,.157),0.);
      surface=vec3(.414,.39,.353)*(.72+.39*kerb.y)*(.785+.245*smoothstep(.0001,.008,kerb.x));
    }else if(d<2.537){
      float white=1.-smoothstep(.036-edgeAA*.38,.047+edgeAA*.38,abs(d-1.267));
      float stripe=1.-smoothstep(.408,.433,abs(mod(u-1.43,2.964)-1.482));
      surface=vec3(.069,.065,.062)*(.721+grain1*.17+.441*grain2);
      // White opposing bicycle symbols and chevrons on the two straight
      // stretches. The two directions are rotated together in road UVs.
      float mid=u>91.?103.474:78.058;
      float sgn=d>1.267?1.:-1.;
      float x=(u-mid)*sgn+.092,y=(d-1.267)*sgn-.633;
      float symbol=2.;
      if(abs(x)<1.97){
        vec2 pedal=vec2(x-.619,y);
        float tyre=length(vec2(pedal.x,abs(y)-.314))-.174;
        float head=length(vec2(pedal.x-.869,y))-.073;
        float back=length(vec2(pedal.x-.444,1.43*(y+.076)))-.115;
        float rider=min(max(abs(pedal.x-.353)-.083,abs(y)-.225),
          max(abs(pedal.x-.564)-.214,abs(y+.193)-.072));
        rider=min(rider,max(abs(pedal.x-.678)-.077,abs(y-.017)-.207));
        float slope=x+1.051-1.362*(.356-abs(y));
        float arrow=max(abs(y)-.369,min(abs(slope),abs(slope-.494))-.107);
        symbol=min(min(tyre,head),min(min(back,rider),arrow));
      }
      float paint=1.-smoothstep(-edgeAA*.541,edgeAA*.541,symbol);
      float dash=abs(u-mid)<2.397?0.:stripe;
      surface=mix(surface,vec3(.619,.597,.563),max(white*dash,paint)*(.826+grain2*.158));
    }else if(d<3.194){
      float v=d-2.537;
      vec3 seam=bed(vec2(u,v),vec2(.0771,.0754),0.);
      vec3 edging=bed(vec2(u,v),vec2(1.026,.203),.003);
      surface=v>.451?vec3(.29,.267,.245)*(.85+.26*edging.y):vec3(.669,.643,.598)*(.87+.228*seam.y);
      float line=v>.451?edging.x:seam.x;
      surface*=1.-.421*(1.-smoothstep(.001,.0062,line))*polish;
    }else if(d<4.91||(u>49.78&&u<79.22&&d<5.649)||(u>90.23&&u<97.82&&d<5.817)){
      float inlay=d<3.873?1.:0.;
      vec2 big=(vec2(u,d)-vec2(93.462,5.067));
      big.x-=.09*big.y;
      vec2 small=vec2(u,d)-vec2(91.83,3.103);
      vec2 uvStone=inlay>.5?small/vec2(3.594,.771):big/vec2(2.085,.823);
      surface=graniteBed(uvStone,inlay,p);
      float line=1.-smoothstep(.001,.007,abs(d-3.873));
      surface*=1.-.59*line*polish;
    }else if(d<7.125)surface=vec3(.114,.053,.021)*(.548+.9*grain(p*27.));
    else surface=grey*.89;
  }
  if(((u>76.84||p.y< -285.16)&&d<0.&&p.x> -48.1&&p.y> -321.7)||p.x< -48.1&&p.x> -76.7&&p.y< -274.1){
    // Axes in the rectified entrance image. A single draining course
    // separates two rotations of fan paving near lamp 107245.
    vec2 q=vec2(-p.y-288.22,p.x+46.33)-vec2(.528,.364);
    vec2 fan=vec2((30.*q.x+278.*q.y)/251116.,(842.*q.x-568.*q.y)/251116.)*250.;
    surface=graniteBed(fan,2.,p);
    vec2 delta=p-vec2(-43.68,-289.38);
    vec2 gutter=vec2(dot(delta,vec2(.57796,-.81607)),dot(delta,vec2(.81607,.57796)));
    float along=gutter.x;
    if(along>0.&&along<5.412&&abs(gutter.y)<.082){
      float grout=bed(gutter,vec2(1.102,.17),0.).x;
      surface=vec3(.215,.205,.192)*(.814+.26*grain2)*(.678+.358*smoothstep(.0,.006,grout));
    }
    if(max(abs(along-3.73),abs(gutter.y))<.164||max(abs(along-.084),abs(gutter.y))<.102){
      float lip=max(min(abs(along-3.73),abs(along-.084)),abs(gutter.y));
      surface=vec3(.149,.155,.148)*(.694+grain2*.461)*(.77+smoothstep(.105,.123,lip)*.622);
    }
    if(abs(grass+.103)<.117&&p.y< -282.7&&p.x< -30.){
      float g=bed(vec2(-p.x*.92+p.y*.39,grass+.22),vec2(.951,.239),0.).x;
      surface=vec3(.271,.264,.249)*(.831+.267*grain2)*(.63+.416*smoothstep(.0,.008,g));
    }
  }
  if (grass>-.08&&p.x> -73.){
    float th=clamp(length(fwidth(vec2(grass,p.x)))*.5,.006,.14);
    surface=mix(surface,crop,smoothstep(-th,th,grass));
  }
  if(d>-.07&&d<2.7&&u<68.3&&u>18.04&&p.y> -277.3)surface=mix(surface,grey,.731);
  if(p.y> -254.16&&p.x> -45.4){
    float pebbles=.818+.415*grain(p*74.7)+.313*(grain(p*31.6)-.5);
    vec3 blonde=vec3(.326,.313,.294)*pebbles;
    vec3 shoreBed=vec3(.152,.106,.078)*pebbles;
    vec3 sandbar=mix(shoreBed,blonde,smoothstep(.12,.623,quay.y));
    float vegetation=1.-smoothstep(.16,.55,quay.y);
    sandbar=mix(sandbar,vec3(.074,.091,.022),vegetation*.46*grain(p*3.8));
    surface=mix(surface,sandbar,smoothstep(-254.16,-252.8,p.y));
  }
  if(arcGap<3.38 && rStep>22.612 && rStep<33.294){
    vec2 st=vec2(turn*rStep,rStep);
    float edgeMoist=smoothstep(26.86,30.,rStep);
    vec2 joints=st*vec2(.71,1.);
    vec2 perturb=vec2(grain(st*2.017),grain(st*3.04))*.137;
    vec3 rock=bed(joints+perturb,vec2(.267,.282),.43);
    vec3 riprap=mix(vec3(.124,.119,.097),vec3(.41,.387,.347),rock.y)*(.432+.758*grain2);
    riprap*=.44+.56*smoothstep(.001,.028,rock.x);
    vec3 shale=mix(vec3(.073,.054,.038),vec3(.191,.156,.12),grain(p*16.81));
    shale*=.49+grain(p*68.);
    vec3 slope=mix(riprap,shale,edgeMoist+.446*step(28.262,rStep)*(1.-edgeMoist));
    vec2 grit=mat2(.87,.493,-.493,.87)*p;
    vec3 gravel=bed(grit+(grain(grit*16.)-.5)*.073,vec2(.067,.056),.45);
    vec3 chips=mix(vec3(.055,.039,.029),vec3(.28,.267,.232),pow(gravel.y,3.2))*(.38+1.14*grain(grit*25.));
    chips*=.831+.37*smoothstep(.0,.015,gravel.x);
    chips*=.58+.5*smoothstep(.036,.282,quay.y);
    slope=mix(slope,chips,smoothstep(28.295,28.91,rStep));
    surface=mix(surface,slope,(1.-smoothstep(2.17,3.36,arcGap))*smoothstep(22.613,23.17,rStep));
  }
  vec2 treeShadow=texture2D(underTable,(p+vec2(116.,340.))/116.).rg;
  float canopy=mix(treeShadow.y,1.,winterPark?.701:.069);
  surface*=treeShadow.x*canopy*(1.+(grain(p*3.716)-.5)*(1.-canopy)*.807);
  day=surface*nearTexture(p)*(.693+1.21*sunlight);
  lit=surface*(vec3(.076,.071,.064)+.02*grain1);
`
