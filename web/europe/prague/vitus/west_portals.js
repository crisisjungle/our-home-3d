// St Vitus, western elevation. Coordinates run from north to south along
// the west front. Positive depth is west, i.e. out into the courtyard.
import {westButtress} from './west_buttress.js'
import {bronzeDetails} from './bronze.js'
import {frame,mix} from './mesh.js'
import plates from './portal/projection.json'

const clip=x=>Math.min(1,Math.max(0,x))
const eased=(a,c,x)=>clip((x-a)/(c-a))
const dot=(p,a)=>p[0]*a[0]+p[1]*a[1]+p[2]*a[2]
const station=(u,y,d)=>[-d,y,u]
const wall='westStone',doors='bronzeDoors'
const floor=72.24,cornice=89.325
const axis=-.073
const main=frame([0,0],[0,1])

function projection(p,key){
  const q=plates[key]
  const v=p.map((x,j)=>x-q.eye[j]),d=dot(v,q.f)
  return [960*d+dot(v,q.r)*q.lens,q.cy*d+dot(v,q.d)*q.lens,d]
}
function registered(u,v,p){
  const [x,y,d]=projection(p,'d80')
  return [clip(x/d/1920),clip((y/d-1176)/1148)]
}

export function westFace(x,y,z){
  const [a,b,d]=projection([x,y,z],'d55')
  const r=Math.abs(z+.1)
  const outer=eased(18.31,16.38,r)*eased(-1.47,-3.38,x)
  // The rose also has a closer registered exposure in the survey atlas.
  // Use the wide west photograph in the two lancets, balconies and gable.
  const rose=Math.hypot(z+.083,y-97.083)
  const inside=.941+.059*eased(5.31,6.57,rose)
  return [a/1920,(b-60*d)/900,d,outer*inside*eased(135.2,130.2,y)]
}

// D162 records strong illumination on the rose and the shaft above it,
// with the portico and the recessed doors several stops darker.
export function nightWest(shader,upper=false){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(pragueNight>.001){
      float s=abs(dot(praguePosition.xz+vec2(832.24,467.56),vec2(.35230,.93589)));
      float h=praguePosition.y;
      float central=1.-smoothstep(3.8,9.2,s);
      float above=smoothstep(76.4,92.2,h);
      float zone=(1.-smoothstep(16.,20.,s))*smoothstep(73.5,82.,h);
      float crossLight=.018+.653*central+.346*above;
      float ambient=.086+.58*central+.135*above;
      outgoingLight*=mix(1.,ambient,pragueNight);
      float beam=(.017+crossLight*zone)*(1.-smoothstep(117.,145.,h));
      beam*=${upper?'1.58*vtPanel.w':'1.'};
      outgoingLight+=pragueNight*beam*vec3(1.,.495,.136)*
        (.95*diffuseColor.rgb+.026*sqrt(max(diffuseColor.rgb,vec3(0.))));
      outgoingLight*=mix(vec3(1.),vec3(1.,.756,.274),pragueNight);
    }
    if(pragueNight>.03){
      float dark=1.-smoothstep(.026,.245,dot(outgoingLight,vec3(.47,.42,.11)));
      outgoingLight*=mix(1.,1.-.342*dark,pragueNight);
    }
    #include <opaque_fragment>`)
}

function interpolate(table,x){
  if(x<=table[0][0])return table[0][1]
  for(let i=1;i<table.length;i++)if(x<table[i][0]){
    const [a,b]=table[i-1],[c,d]=table[i]
    return mix(b,d,(x-a)/(c-a))
  }
  return table.at(-1)[1]
}
function knots(a,c,n,more=[]){
  const q=Array.from({length:n+1},(_,i)=>mix(a,c,i/n))
  return q.concat(more.filter(v=>v>a&&v<c)).sort((x,y)=>x-y)
    .filter((x,i,a)=>i===0||x-a[i-1]>.002)
}
function relief(b,key,us,ys,depth,uv=registered,gain=1){
  b.grid(key,us.length-1,ys.length-1,(u,v,i,j)=>station(us[i],ys[j],depth(us[i],ys[j])),uv,gain)
}
const arch=(s,y,k)=>Math.hypot(s+k,Math.max(0,y))-k
const profile=[
  [0,3.645],[1.89,3.645],[2.015,3.67],[2.08,3.779],[2.136,3.839],
  [2.245,3.822],[2.338,3.959],[2.409,4.069],[2.482,4.068],[2.55,4.172],
  [2.704,4.367],[2.755,4.404],[2.843,4.338],[2.962,4.63],[3.05,4.799],
  [3.124,4.948],[3.215,4.967],[3.304,4.91],[3.404,5.076],[3.6,5.289],
  [3.749,5.32],[3.829,5.437],[3.936,5.417],[4.105,5.52],[4.2,5.59],
]

// The central opening is constrained by the same IPR cross-section as
// details.approach() and vitus.py.threshold(). U31 records both closed
// bronze leaves and the tympanum without the vehicle visible in D80.
function entrance(b){
  const us=knots(-4.19,4.033,83,[...profile.flatMap(([r])=>[axis-r,axis+r]),
    -.58,-.44,-.3,.17,.27,.42,-2.02,1.92])
  const ys=knots(73.192,85.007,98,[73.336,73.93,74.19,74.301,74.42,75.08,75.16,75.35,75.5,
    75.885,76.214,76.431,76.66,78.283,78.421,78.66,78.81,79.072,79.131,79.34,80.286,80.35])
  const depth=(z,y)=>{
    const x=Math.abs(z-axis)
    const r=arch(x,y-78.456,2.731)
    let d=interpolate(profile,r)
    if(y<79.41){
      const jamb=interpolate([[-.61,3.645],[-.44,3.656],[-.3,4.08],[.17,4.08],[.27,3.648],[.48,3.645]],z)
      if(x<.56)d=Math.max(d,jamb)
      if(y<74.492&&d>3.79)d+=.104*eased(74.492,74.18,y)
    }
    // Three carved stringcourses separate the historical relief scenes.
    if(y>78.32&&r<2.151){
      d+=.084*eased(78.31,78.58,y)
      for(const h of [78.58,79.113,80.306])d+=.071*Math.exp(-Math.pow((y-h)*15,2))
    }
    return d
  }
  function uv(u,v,p){
    const y=p[1],x=p[2]-axis
    const px=386.47+91.12*x-.234*(y-78.4)
    const py=interpolate([[73.188,1068],[73.336,1064],[78.456,605],[82.474,246.5],[85.01,22]],y)
    return [clip(px/775),clip(py/1071)]
  }
  relief(b,doors,us,ys,depth,uv,(u,v,p)=>{
    const shade=.492+.094*eased(2.2,3.77,Math.abs(p[2]-axis))
    return [shade*1.002,shade*.912,shade*.785]
  })
  bronzeDetails(b)
}

const aisle=[
  [0,3.706],[.718,3.706],[.894,3.815],[.967,3.967],[1.04,4.012],[1.115,3.974],
  [1.212,4.155],[1.366,4.342],[1.502,4.376],[1.56,4.31],[1.793,4.69],
  [1.852,4.816],[1.924,4.782],[2.039,5.034],[2.243,5.373],[2.412,5.571],
]
function sideDoor(b,center,left,right){
  const us=knots(left,right,53,aisle.flatMap(([s])=>[center-s,center+s]))
  const depth=(u,y)=>{
    const r=arch(Math.abs(u-center),y-78.426,2.448)
    let d=interpolate(aisle,r)
    if(y<74.34&&r>.87)d+=.121*eased(74.34,74.213,y)
    if(r<1.06&&y>78.337)d+=.091
    const edge=Math.abs(u-center)+.46*(y-86.13)
    d+=.166*Math.exp(-Math.pow(edge*8,2))
    return d
  }
  // J0 and W0 each give an independent rectified elevation. Stop above
  // the foreground and use the closed leaves in the wider D80 view below.
  const north=center<0
  const upper=north?85.445:86.41,lower=north?76.39:76.073
  const key=north?'northDoor':'southDoor'
  const edge=knots(floor,upper,65,[73.123,73.294,74.055,74.211,74.316,78.26,78.44,
    78.546,78.61,78.71,79.029,79.123,79.243,83.992,84.741,85.58])
  relief(b,key,us,edge,depth,(u,v,p)=>{
    const y=p[1]
    const t=y>=lower?(upper-y)/(upper-lower):.968+.019*Math.cos((lower-y)*2.3)
    return [clip((p[2]-center)/5.3+.5),clip(t)]
  },(u,v,p)=>{
    const y=p[1]
    const mid=.204+.155*eased(74.3,82.4,y)
    return north?[1.07*mid,mid,.919*mid]:[mid,.982*mid,1.074*mid]
  })
  const up=78.34,lo=73.061
  const outline=[-.827,-.719,-.35,.35,.723,.848].map(x=>x+center)
  relief(b,'sideLeaves',outline,[lo,lo+.33,74.13,75.471,76.84,77.11,77.32,up],
    (u,y)=>depth(u,y)+.082,(u,v,p)=>{
      const a=clip((p[2]-center+.827)/1.675)
      return [(north?.084+.404*a:.511+.47*a),clip((up-p[1])/4.415)*.992]
    },north?1.58:1.37)
  flatBand(b,left,right,upper-.007,cornice)
  for(let i=0;i<3;i++){
    const w=1.894-i*.19,h=72.826+i*.145
    const d=5.755-i*.398
    const row=(i+7)*64
    b.grid('courtTread',8,2,(u,v)=>station(mix(center-w,center+w,u),h,mix(3.418,d,v)),
      (u,v)=>[u,(row+36+24*v)/768],.554)
    b.grid('courtTread',8,1,(u,v)=>station(mix(center-w,center+w,u),h-.247+.247*v,d),
      (u,v)=>[u,(row+29-24*v)/768],.577)
    for(const sign of [-1,1])b.prism('westTrim',main,center+sign*w-.012,center+sign*w+.012,
      h-.251,h,3.42,d,.66)
  }
}

function stoneUV(u,v,p){
  // Position of the capstone in J2. The inner return uses the other
  // independently corrected strip, without reflecting any ornament.
  const y=p[1]
  const t=.095+.404*clip((89.34-y)/17.08)
  return [.018+.487*u,t]
}

function flatBand(b,a,c,lo,hi,d=5.586){
  const us=knots(a,c,Math.max(6,Math.ceil((c-a)*5)))
  const ys=knots(lo,hi,Math.ceil((hi-lo)*2.78),[74.328,74.418,88.076,88.328,88.675,89.176])
  function depth(u,y){
    const edge=Math.abs(u-axis)+.501*(y-89.51)
    const hood=.111*Math.exp(-Math.pow(edge*7,2))*(y>83?1:0)
    return d+hood+(y>88.154?.104:0)+(y<74.393?.11:0)
  }
  if(lo===floor){
    // The bottom of D80 is obstructed here by a van and by visitors.
    relief(b,'westPier',us,knots(lo,77.09,9),depth,stoneUV,.199)
    relief(b,wall,us,knots(77.09,hi,36),depth,registered,.794)
  }else relief(b,wall,us,ys,depth,registered,.916)
}

export function westPortals(b){
  entrance(b)
  flatBand(b,-4.19,4.033,85.003,cornice)
  sideDoor(b,-10.843,-13.531,-8.177)
  sideDoor(b,10.704,8.096,13.27)
  for(const [a,c] of [[-6.33,-4.186],[4.029,6.103]])flatBand(b,a,c,floor,cornice)

  for(const [index,[m,r,d]] of [[-14.608,1.222,7.013],[-7.234,1.122,7.206],
    [7.011,1.139,7.412],[14.446,1.226,7.367]].entries())westButtress(b,m,r,d,index,registered)
  // Return into the retained survey at its base. No silhouette changes
  // above the gallery or near the rose, roofs and open spires.
  b.prism('westTrim',main,-18.47,18.65,89.293,89.381,1.24,5.711,.063)
}
