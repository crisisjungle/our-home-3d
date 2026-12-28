// Hand traces in the local Fákafell frame. Broad changes in surface type
// are measured on the aerial. Narrow wet edges, gravel and wear are
// inferred. No reservoir or open channel is inferred from a dark trace.
import * as T from 'three'
import {paddockUV} from './saebol-track.js'

// Hardstandings, swept gravel, excavated banks and the greener strip
// running across the two entrances. The lanes themselves use paved faces.
const gravel=[
  [[-114,-15],[-111,-4],[-107,6],[-88,9],[-72,10],[-73,-15]],
  [[-73,-15],[-73,8],[-7,10],[8,8],[7,-17]],
  [[-96,10],[-89,21],[-52,21],[-22,20],[-3,24],[10,37],[27,31],[41,25],
   [51,32],[74,37],[102,35],[136,48],[158,45],[155,37],[108,31],[66,29],
   [64,8],[69,0],[51,-6],[32,-12],[22,-14],[3,-22],[-7,10],[-77,9]],
  [[-111,-36],[-107,-22],[-81,-20],[-68,-25],[-6,-23],[-5,-35],[-20,-49],[-73,-51],[-81,-47],[-80,-37]],
  [[-76,-35],[-54,-30],[-51,-53],[-75,-54],[-82,-47]],
  [[-12,26],[-10,43],[2,44],[5,27]],
  [[-2,-16],[10,-9],[0,-39],[-8,-30]],
  [[53,18],[63,36],[115,38],[126,29],[125,4],[111,0],[89,1],[62,3]],
  [[-126,72],[-35,71],[-17,73],[20,67],[25,75],[-2,83],[-112,85]]
]
const pads=[
  [-110,-80,-17,6],[-72,-48,-15,7],[-46,-24,-15,8],[-22,1,-15,8],
  [-109,-83,-38,-23],[-59,-36,-50,-26],[-34,-11,-49,-24],
  [71,88,20,31],[73,122,4,19]
]
// Keep the broad original verge for the tuft and stone sampler. Subdividing
// its segments would change the seeded sequence in all subsequent drains.
export const hallFoot=[[42,35],[46,41],[58,46],[73,47],[89,43],[102,48],[119,50],[130,48],[151,53]]
// The narrow dark seam below the riding hall in the 2025 GRU aerial.
// v increases downhill. Use this finer trace for both soil and relief.
const hallSeam=[[42,35],[46,41],[58,46],[69,47.1],[74,46.4],[81,46.1],[85,44.9],
  [89,44.1],[93,44.3],[102,47.6],[110,49.6],[119,49.3],[127,47.9],[134,50.2],[151,53]]
function hallOffset(u,v){
  for(let i=1;i<hallSeam.length;i++){
    const [x,z]=hallSeam[i]
    if(u>x)continue
    const [a,b]=hallSeam[i-1]
    return v-b-(z-b)*(u-a)/(x-a)
  }
  return v-hallSeam.at(-1)[1]
}
// Seven registered 2 m strips show a higher gravel lip and a lower seam.
// Limit the adjustment to the common reach, short of the pads and roads.
// There is no evidence for the water depth or the exact cross-section.
export function hallRill(e,n){
  if(e<1550||e>1650||n< -550||n> -478)return 0
  const [u,v]=paddockUV(e,n)
  if(u<=54||u>=133)return 0
  const d=hallOffset(u,v)
  if(d<=-11||d>=6)return 0
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const blend=smooth((u-54)/15)*smooth((133-u)/12)
  const lip=.17*smooth((d+11)/5)*smooth(-d/5)
  const depth=.16+.119*smooth((u-88)/17)
  return blend*(lip-depth*smooth((d+2.8)/3.4)*smooth((6-d)/5.4))
}
export const drains=[
  [[-147,39],[-138,37],[-129,30],[-106,36],[-66,37],[-32,37],[-24,42],[-21,49]],
  [[-150,22],[-122,19],[-105,17],[-95,21]],
  [[-151,-24],[-140,-31],[-105,-52],[-73,-73],[-56,-82],[-40,-96]],
  [[23,-92],[23,-80],[30,-74],[42,-65],[45,-52],[39,-35],[41,-25],[50,-18],[52,-7],[70,-8],[96,-3],[113,4],[132,5],[149,12]],
  [[32,28],[44,25],[48,17],[58,12],[62,2],[64,-7]],
  hallFoot,
  [[94,-5],[100,-22],[110,-43],[108,-65],[103,-86]],
  [[-121,-10],[-112,-8],[-114,-26],[-116,-43],[-113,-54]]
]
function distance(u,v,path,closed){
  let best=6400,inside=false
  for(let i=closed?0:1,j=path.length-1;i<path.length;j=i++){
    const [a,b]=path[closed?j:i-1],[x,z]=path[i],dx=x-a,dz=z-b
    const k=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,(u-a-k*dx)**2+(v-b-k*dz)**2)
    if(closed&&(b>v)!==(z>v)&&u<a+dx*(v-b)/dz)inside=!inside
  }
  return (inside?-1:1)*Math.sqrt(best)
}

export function paddockSurface(u,v){
  let grit=32,flag=32,ditch=32
  for(const p of gravel)grit=Math.min(grit,distance(u,v,p,true))
  for(const line of drains)ditch=Math.min(ditch,distance(u,v,line,false))
  for(const [x,X,z,Z] of pads)flag=Math.min(flag,Math.max(x-u,u-X,z-v,v-Z))
  const lawn=Math.min(
    Math.max(Math.abs(v-30)-6.4,Math.abs(u+62)-46),
    Math.max(Math.abs(u+44)-11,Math.abs(v+63)-12),
    Math.max(Math.abs(u+13)-22,Math.abs(v+54)-12))
  return [grit,flag,ditch,lawn]
}

export function ridingMask(geo,positions){
  const data=new Int8Array(positions.length/3*4)
  for(let i=0,k=0;i<positions.length;i+=3,k+=4){
    const [u,v]=paddockUV(-positions[i],positions[i+2])
    if(u< -173||u>173||v< -113||v>103){data.fill(127,k,k+4);continue}
    const values=paddockSurface(u,v)
    for(let j=0;j<4;j++)data[k+j]=Math.max(-127,Math.min(127,Math.round(23*values[j])))
    // No lawn on the eastern slope. Use its spare byte for signed metres
    // across the cut so even a narrow seam can cross a 2 m grid triangle.
    if(u>42)data[k+3]=Math.max(-127,Math.min(127,Math.round(9*hallOffset(u,v))))
  }
  geo.setAttribute('aprons',new T.BufferAttribute(data,4))
}

const finish=`
  if(en.y< -422.&&en.x>1361.&&en.x<1679.){
    vec2 w=en-vec2(1530.,-590.);
    vec2 p=mat2(.933405,-.358839,.358839,.933405)*w;
    vec4 d=yardEdges/23.;
    float close=smoothstep(1362.,1376.,en.x)*(1.-smoothstep(1663.,1679.,en.x));
    close*=smoothstep(-699.,-681.,en.y)*(1.-smoothstep(79.,101.,p.y));
    close*=smoothstep(-110.,-84.,p.y)*(1.-smoothstep(135.,170.,abs(p.x)));
    float broad=noise(vec2(.133,.094)*p+.273*grain);
    float rivulet=.73*(clumps-.51)+.462*(joint-.48)+.103*grain;
    float fissure=smoothstep(.27,2.36,d.z+.62*grain+1.46*rivulet);
    float moist=1.-fissure;
    float hard=1.-smoothstep(-.391,.314,d.y+.09*grit+.184*rivulet);
    float yard=1.-smoothstep(-.83,.693,d.x+.38*grit+1.2*rivulet);
    float pasture=p.x<32. ? 1.-smoothstep(-.3,2.47,d.w+rivulet*3.) : 0.;
    float seed=noise(ground*49.);
    float fibre=clamp(.87*grassShade+.2*grain+.15*grit+.326*shingle,-.427,.438);
    vec3 field=mix(vec3(.297,.318,.175),vec3(.44,.398,.292),smoothstep(.15,.79,broad+.52*rivulet));
    field=mix(field,vec3(.232,.325,.126)*(.69+.562*broad),pasture);
    field*=1.+fibre+.35*rivulet;
    vec3 wash=mix(vec3(.26,.248,.236),vec3(.53,.496,.439),clamp(.13+.71*joint+.21*broad,.0,1.));
    float chip=.48*grain+.68*grit+.49*shingle+.72*(seed-.45);
    wash*=clamp(.93+.82*chip+.166*rivulet,.481,1.53);
    vec3 soil=mix(field,wash,yard);
    vec3 flags=vec3(.412,.399,.396)*(1.+.44*chip+.13*(broad-.5));
    float wear=abs(fract(.241*p.x+.007*p.y)-.5);
    flags*=1.-.122*(1.-smoothstep(.002,.018,wear))*smoothstep(1.9,7.,d.z);
    soil=mix(soil,flags,hard);
    vec3 mud=mix(vec3(.136,.129,.112),vec3(.232,.217,.172),broad+.22*joint);
    soil=mix(soil,mud*(1.+.66*chip),moist*(1.-hard)*.759);
    float portion=max(max(yard,hard),moist);
    if(p.x>52.&&p.x<139.&&p.y>28.&&p.y<58.){
      float extent=smoothstep(52.,70.,p.x)*(1.-smoothstep(124.,139.,p.x));
      // The darker reach widens below the join of the two sheds, then
      // breaks up in pale gravel and sod towards the eastern gable.
      float pool=1.-smoothstep(.9,6.2,abs(p.x-93.5));
      float patchiness=noise(p*vec2(.58,1.13)+vec2(broad,rivulet))-.5;
      float r=yardEdges.w/9.+1.5*rivulet+.18*grain+.49*patchiness;
      float dampWidth=clamp(.91+.62*pool+.82*patchiness+.62*rivulet,.34,1.64);
      float hollow=1.-smoothstep(.056,dampWidth,abs(r));
      float stoneBand=smoothstep(-7.1,-3.6,r)*(1.-smoothstep(1.,4.6,r));
      float roadbed=smoothstep(-13.1,-10.9,r)*(1.-smoothstep(-7.4,-5.9,r));
      // Broken basalt, shadowed damp soil, then the gravel access along
      // the upper lip. The lane follows the grade without a second mesh.
      vec3 scree=vec3(.284,.268,.245)*clamp(.99+1.24*chip+.31*rivulet,.38,1.94);
      vec3 cut=mix(field*.88,scree,smoothstep(.13,.51,.73*broad+chip*.65));
      float mossCover=smoothstep(.05,.52,patchiness+1.37*rivulet+.45*shingle);
      vec3 tufts=vec3(.214,.256,.101)*(1.+fibre+.36*chip);
      cut=mix(cut,tufts,.76*mossCover);
      hollow*=clamp(.73+.35*pool-.86*mossCover+.59*patchiness,.09,.94);
      cut=mix(cut,vec3(.158,.144,.118)*(1.+.76*chip+.31*grain),hollow);
      soil=mix(soil,cut,extent*stoneBand);
      soil=mix(soil,wash*1.08,extent*roadbed);
      moist=mix(moist,hollow,extent*stoneBand);
      portion=max(portion,extent*max(stoneBand,roadbed));
    }
    albedo=mix(albedo,soil,close*(.43+.47*portion+.08*pasture));
    float bumps=mix(.079*fibre,.071*chip+.046*(joint-.5),max(portion,hard));
    h=mix(h,bumps-.068*moist,close*(.613+.26*portion));
    rockHeight*=1.-.86*portion*close;
  }
`

export function ridingGround(mat){
  if(!mat?.isShaderMaterial)return mat
  const head='varying vec4 yardEdges;\n'
  const anchor='vec3 n=brokenNormal(norm,pos,h+rockHeight'
  const vertexShader=head+'attribute vec4 aprons;\n'+mat.vertexShader.replace('p=position;','yardEdges=aprons;p=position;')
  const fragmentShader=head+mat.fragmentShader.replace(anchor,finish+anchor)
  return new T.ShaderMaterial({vertexShader,fragmentShader,defines:mat.defines,uniforms:mat.uniforms})
}
