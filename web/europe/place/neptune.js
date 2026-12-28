// Fontana del Nettuno. All coordinates on site.json are local to Agnese.
// The source views, silhouettes, camera fits and uncertainties are logged
// in scripts/europe/domes/navona_{sources,sections}.json and CREDITS.txt.
import * as T from 'three'
import {PI,TAU,tex,ash} from '../domes/stonework.js'
import pool from './navona/site.json'
import netPool from './navona/pool.webp'
import netSpray from './navona/spray.webp'
import netPortasanta from './navona/portasanta.webp'
import nettuno from './navona/nettuno.bin'
import netNettuno from './navona/nettuno.webp'
import horseSouth from './navona/horseSouth.bin'
import netHorseSouth from './navona/horseSouth.webp'
import horseNorth from './navona/horseNorth.bin'
import netHorseNorth from './navona/horseNorth.webp'
import nereidWest from './navona/nereidWest.bin'
import netNereidWest from './navona/nereidWest.webp'
import nereidEast from './navona/nereidEast.bin'
import netNereidEast from './navona/nereidEast.webp'
import maskSW from './navona/maskSW.bin'
import netMaskSW from './navona/maskSW.webp'
import maskSE from './navona/maskSE.bin'
import netMaskSE from './navona/maskSE.webp'
import fishNE from './navona/fishNE.bin'
import netFishNE from './navona/fishNE.webp'
import fishNW from './navona/fishNW.bin'
import netFishNW from './navona/fishNW.webp'

const groups={nettuno,horseSouth,horseNorth,nereidWest,nereidEast,maskSW,maskSE,fishNE,fishNW}
export const neptuneMaps={netPool,netSpray,netPortasanta,netNettuno,netHorseSouth,netHorseNorth,netNereidWest,netNereidEast,netMaskSW,netMaskSE,netFishNE,netFishNW}
const metal=0x383b40,bronze=0x303331,landmark=pool.objects

// The projected texture is split at UV charts. Preserve the shared
// indices inside a chart and let sculptureNormals weld chart boundaries.
// One batch per distinct photo atlas, no per-frame geometry work.
function sculpture(b,key){
  const bytes=groups[key]
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const n=data.getUint32(0,true),faces=data.getUint32(4,true),index=8+10*n
  const map='net'+key[0].toUpperCase()+key.slice(1)
  if(bytes.byteLength!==index+6*faces||b.batches.has(map+b.level))throw Error('海神喷泉雕塑数据不符 '+key)
  const vertices=new Float32Array(3*n),uvs=new Float32Array(2*n),colors=new Float32Array(3*n).fill(1.03)
  const indices=new Array(3*faces)
  for(let i=0;i<n;i++){
    const p=8+i*10,x=(data.getUint16(p,true)-32768)/4096,z=(data.getUint16(p+4,true)-32768)/4096
    vertices[3*i]=b.ox+x*b.c-z*b.s
    vertices[3*i+1]=(data.getUint16(p+2,true)-32768)/4096
    vertices[3*i+2]=b.oz+x*b.s+z*b.c
    uvs[2*i]=data.getUint16(p+6,true)/65535
    uvs[2*i+1]=data.getUint16(p+8,true)/65535
  }
  for(let i=0;i<indices.length;i++)indices[i]=data.getUint16(index+i*2,true)
  b.batches.set(map+b.level,{map,level:b.level,vertices,uvs,colors,indices})
}

// A falling arc with an initially downward component, reconstructed as a
// tube. Local coordinates carry distance around and down each spout.
function gush(b,p,q,radius,fall=.22,spread=.35){
  const [x,y,z]=p,dx=q[0]-x,dy=q[1]-y,dz=q[2]-z
  const d=Math.hypot(dx,dz)
  const water=tex('netSpray')
  const [u,,v]=q
  b.impact.push([b.ox+u*b.c-v*b.s,b.oz+u*b.s+v*b.c])
  const arc=(s,a)=>{
    const slope=dy*(fall+2*s*(1-fall)),l=Math.hypot(d,slope)
    const r=radius*(1+spread*s*s)*(.991+.069*Math.sin(a*4+s*13))
    const v=r*Math.cos(a),u=r*Math.sin(a)
    return [x+dx*s+(dz*v-dx*slope*u/l)/d,
      y+dy*s*(fall+s*(1-fall))+d*u/l,
      z+dz*s-(dx*v+dz*slope*u/l)/d]
  }
  const segments=radius>.056?18:12,sides=radius>.056?9:5
  for(let j=0;j<segments;j++){
    const s=j/segments,t=(j+1)/segments
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides,c=TAU*(i+1)/sides
      const u=1.46*i/sides,v=1.46*(i+1)/sides
      b.surface([arc(s,a),arc(s,c),arc(t,c),arc(t,a)],water,
        [[u,1.68*s],[v,1.68*s],[v,1.68*t],[u,1.68*t]],1.09)
    }
  }
  b.close(()=>{
    const [u,h,v]=q,width=radius*1.76+.066
    for(let j=0;j<9;j++){
      const angle=j*TAU/9
      const splash=(s,k)=>[u+width*(Math.cos(angle)*s+Math.sin(angle)*k),
        h+.006+width*.46*s*(1-s),v+width*(Math.sin(angle)*s-Math.cos(angle)*k)]
      b.surface([splash(.16,-.22),splash(.22,.21),splash(1,.09),splash(.88,-.12)],
        water,[[0,2],[.36,2],[.36,2.41],[0,2.41]],1.52)
    }
  },2)
}

function central(b){
  // Shaft passes through both grips and forks at the lower end of the
  // trident, at the octopus. The raised end is a plain shaft (n104/n106).
  b.beam([-.266,4.722,-.833],[-.294,3.013,-.078],.035,bronze)
  b.close(()=>{
    for(const side of [-1,0,1]){
      const seat=[-.294,3.063,-.102]
      const joint=[-.295+side*.079,2.992,-.072]
      const spine=[-.302+side*.101,2.795,.014]
      b.beam(seat,joint,.032,bronze)
      b.beam(joint,spine,.022,bronze)
      b.beam(spine,[-.306+side*.122,2.719,.046],.014,bronze)
    }
  })
  gush(b,[-.406,2.344,.303],[-.772,1.044,.998],.102,.615,.84)
  b.close(()=>{
    for(let j=-3;j<=3;j++){
      const u=j/3
      gush(b,[-.398+.069*u,2.33,.305+.045*u],
        [-.761+.177*u,1.044,1.045+.19*u-.15*u*u],.011,.41+.08*u,.83)
    }
  },2)
}

// The nine groups have their own OSM survey points. The coping under
// each of the four mascarons determines the direction of its jet.
function figures(b){
  function mount(key,angle,run){
    const [u,v]=landmark[key].at
    b.frame(u,v,angle,()=>{
      sculpture(b,key)
      if(run)run()
    })
  }
  mount('nettuno',PI/2,()=>central(b))
  for(const [key,angle] of [['horseSouth',PI/2],['horseNorth',-PI/2]]){
    mount(key,angle,()=>{
      // n55 and n56 show fans falling from below each horse's chest.
      for(let j=-3;j<=3;j++){
        const u=j/3
        gush(b,[-.261,1.412,.097*u],[-.605+.073*u*u,1.044,.233*u],.029,.19,.53)
      }
    })
  }
  mount('nereidWest',PI,()=>gush(b,[-.458,1.624,-.404],[-.626,1.044,-.391],.014))
  mount('nereidEast',0,()=>gush(b,[-.397,1.67,.071],[-.681,1.044,.087],.015))
  for(const [key,i,p,q,r] of [
    ['maskSE',18,[-.407,1.328,.022],[-1.093,.137,.015],.022],
    ['maskSW',28,[-.414,1.357,.015],[-1.08,.137,.005],.025],
    ['fishNE',5,[-.377,1.295,-.018],[-1.12,.137,.036],.034],
    ['fishNW',40,[-.462,1.351,.047],[-1.208,.137,.064],.025]
  ]){
    const [u,v]=pool.rim.path[i-1],[x,z]=pool.rim.path[i+1]
    mount(key,Math.atan2(x-u,v-z),()=>gush(b,p,q,r))
  }
}

// The upper basin is not a uniform extrusion. Two independent 45-node
// rings surround the coping. Interpolate only the four round projections,
// preserving the sharp angles and all the corresponding points of the rim.
const coping=tex('netPortasanta')
const section=[
  [1.052,-.019,0],[1.147,-.019,5],[1.171,.11,11],[1.174,.716,27],
  [1.158,.894,34],[1.125,1.011,46],[1.087,1.032,56],[1.064,.984,62],
  [1.047,.838,71],[1.012,.816,83],[.964,.819,91],[.944,.89,99],
  [.919,.89,108],[.907,.823,115],[.665,.823,201],[.647,.882,211],
  [.632,.921,221],[.611,.983,225],[.556,1.021,242],[.508,.988,258],
  [.441,.862,272],[.389,.526,284],[.361,.24,298],[.312,.204,307],
  [.292,.327,319],[.265,.339,323],[.234,.335,338],[.123,.268,340]
]

function basin(b,outline,water){
  const rim=pool.rim.path
  const curved=[[44,47,2],[9,14,1],[21,25,0],[32,36,2]]
  const points=[]
  const take=(ring,i)=>ring[(i+ring.length)%ring.length]
  function arc(ring,i,t,first,last){
    const path=new T.CatmullRomCurve3(Array.from({length:last-first+1},(_,k)=>{
      const [x,z]=take(ring,k+first)
      return new T.Vector3(x,0,z)
    }))
    const p=path.getPoint((i-first+t)/(last-first))
    return [p.x,p.z]
  }
  function stroke(i,t,range){
    const sample=ring=>range?arc(ring,i,t,range[0],range[1]):take(ring,i+t)
    const [x,z]=sample(rim),[u,v]=sample(outline)
    return section.map(([y,w])=>[x+(u-x)*w,y,z+(v-z)*w])
  }
  for(let i=0;i<rim.length;i++){
    const j=i<2?i+rim.length:i
    const range=curved.find(([a,d])=>a<=j&&j<d)
    const [first,last,band]=range||[j,j+1,3]
    const count=range?6:1
    for(let s=0;s<count;s++){
      const p=stroke(j,s/count,range),q=stroke(j,(s+1)/count,range)
      points.push(p[0])
      // In the source view, the camera's right follows the decreasing
      // index of a counter-clockwise rim in the XZ plane.
      const uv=(k,r)=>[(8+1039*(1-(j-first+r/count)/(last-first)))/1056,
        1-(8+band*356+section[k][2])/1424]
      for(let k=1;k<section.length;k++){
        b.surface([p[k-1],q[k-1],q[k],p[k]],coping,
          [uv(k-1,s),uv(k-1,s+1),uv(k,s+1),uv(k,s)],band===3?.966:1)
      }
      b.surface([[p[0][0],.958,p[0][2]],[q[0][0],.958,q[0][2]],q[0],p[0]],ash)
    }
  }
  // Keep the ripples in the same coordinates above and below the rim.
  b.frame(-28.79,111.13,0,()=>water(b,points.map(([x,,z])=>[x+28.79,z-111.13]),1.044,1,'netPool'))
}

// The four arched sections of the iron rail have no intermediate posts
// in the south and north views. Corner positions on way 661995330 are
// used for the posts. The scrollwork follows the n63 and vi1 details.
function railing(b){
  const path=pool.fence.path
  const turns=new Set([0,8,9,10,11,21,22,23,35,36,37,50,51,52])
  const n=path.length
  path.forEach(([x,z],i)=>{
    const [a,c]=path[(i+1)%n]
    b.beam([x,.548,z],[a,.548,c],.025,metal)
    // The measured gap between the two foreground posts in vi1-hi
    // is narrower than the entire rounded section of way 661995330.
    if(!turns.has(i)&&i!==26&&i!==32)return
    if(i===26||i===32){
      const t=i===26?.21:.57
      x+=(a-x)*t;z+=(c-z)*t
    }
    b.lathe(x,z,[[0,.173],[.041,.172],[.583,.164],[.618,.166],[.632,.156],
      [.686,.145],[.744,.112],[.78,.065],[.793,.004]],0x44434a,16)
    b.close(()=>{
      for(const sign of [-1,1]){
        const [u,v]=path[(i+n+sign)%n],d=Math.hypot(u-x,v-z)
        let last
        for(const [l,y] of [[.145,.286],[.297,.363],[.506,.414],[.554,.454],[.56,.501],
          [.529,.535],[.472,.535],[.438,.503],[.443,.468],[.471,.448],[.493,.468]]){
          const p=[x+(u-x)*l/d,y,z+(v-z)*l/d]
          if(last)b.beam(last,p,.013,metal)
          last=p
        }
      }
    },1)
  })
}

// Pixel distances are in the same metre frame as the measured coping.
// Build once on load. Each channel carries a separate contact field. On
// the upper level waves start below the horses, nymphs and octopus; on
// the lower one only the four corner spouts contribute.
function contactField(hits,outline){
  const edges=ring=>ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],a=u-x,c=v-z
    return {x,z,a,c,s:1/Math.max(.0001,a*a+c*c)}
  })
  const inner=edges(pool.rim.path),outer=edges(outline)
  const groups=Object.values(landmark).map(v=>v.at)
  const width=206,bytes=new Uint8Array(4*width*width)
  function nearest(x,z,edges){
    let best=100
    for(let i=0;i<edges.length;i++){
      const e=edges[i],a=x-e.x,c=z-e.z
      const u=Math.max(0,Math.min(1,(a*e.a+c*e.c)*e.s))
      const p=a-u*e.a,q=c-u*e.c
      best=Math.min(best,p*p+q*q)
    }
    return Math.sqrt(best)
  }
  function point(x,z,items){
    let best=25
    for(let i=0;i<items.length;i++){
      const p=x-items[i][0],q=z-items[i][1]
      best=Math.min(best,p*p+q*q)
    }
    return Math.sqrt(best)
  }
  for(let v=0;v<width;v++){
    const z=111.13+20*((v+.5)/width-.5)
    for(let u=0;u<width;u++){
      const x=-28.79+20*((u+.5)/width-.5),k=4*(v*width+u)
      bytes[k]=Math.min(255,Math.round(80*nearest(x,z,inner)))
      bytes[k+1]=Math.min(255,Math.round(175*nearest(x,z,outer)))
      bytes[k+2]=Math.min(255,Math.round(124*point(x,z,hits)))
      bytes[k+3]=Math.min(255,Math.round(135*point(x,z,groups)))
    }
  }
  const field=new T.DataTexture(bytes,width,width,T.RGBAFormat,T.UnsignedByteType)
  field.minFilter=field.magFilter=T.LinearFilter
  field.needsUpdate=true
  return field
}

// Northern and southern pools have different source images and daylight.
// Keep the spray transparent, with the actual water behind it visible,
// and scroll its photographed streaks along the tangent of each stream.
export function neptuneWater(site,hits,outline){
  const field=contactField(hits,outline)
  const seconds={value:0}
  for(const mesh of site.group.children){
    const mat=mesh.material
    const spray=mat.name.endsWith(' · netSpray')
    if(!spray&&!mat.name.endsWith(' · netPool'))continue
    if(spray)mesh.renderOrder=4
    if(mat.userData.flow)continue
    mat.userData.flow=true
    mat.map.wrapS=mat.map.wrapT=T.MirroredRepeatWrapping
    mat.map.needsUpdate=true
    mat.transparent=spray
    if(spray){
      mat.depthWrite=false
      mat.forceSinglePass=true
    }
    const existing=mat.onBeforeCompile
    mat.customProgramCacheKey=()=>spray?'navona-spout':'navona-pool'
    mat.onBeforeCompile=shader=>{
      existing(shader)
      shader.uniforms.netTime=seconds
      if(!spray){
        shader.uniforms.netEdges={value:field}
        shader.vertexShader='varying float netUpper;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nnetUpper=step(.59,position.y);')
        shader.fragmentShader='uniform sampler2D netEdges; varying float netUpper;\n'+shader.fragmentShader
      }
      const fragment=spray?`
        vec2 p=vMapUv;
        float h=p.y-netTime*2.77;
        float u=p.x+.073*sin(20.1*h+8.4*p.x)*p.y;
        vec3 glint=texture2D(map,vec2(u,h)).rgb;
        float rivulet=.5+.5*sin(36.*p.x+2.7*h+1.2*sin(20.*h));
        diffuseColor.rgb*=glint*.79+vec3(.226,.249,.268);
        diffuseColor.a*=.17+.27*rivulet+.33*glint.b;
      `:`
        vec2 p=vMapUv;
        vec2 metres=p/vec2(.185,.323);
        vec4 edges=texture2D(netEdges,.5+metres*.05);
        float dist=edges.b*2.056;
        float wave=sin(33.2*dist-9.8*netTime+.66*sin(6.4*dist-2.1*netTime));
        float height=(.74+.26*wave)*max(0.,1.-dist*.74);
        vec2 q=.017*vec2(cos(8.*p.x+netTime*1.19),sin(12.*p.y-netTime*1.36));
        vec3 ripple=texture2D(map,p*2.05+q+.029*height).rgb;
        vec2 crossuv=mat2(.82,.572,-.572,.82)*p;
        vec3 current=texture2D(map,crossuv*vec2(1.32,2.79)-q*.89).rgb;
        vec3 still=texture2D(map,.5*p-.27*q).rgb;
        float chop=(ripple.g-current.g)*.58+wave*height*.064;
        // The wall shades the contact zone on both levels. The reflection
        // is strongest at shallow angles, as seen from the south walkway.
        float rimShade=.56+.44*smoothstep(.01,.56,edges.r+chop*.63);
        float wallShade=.74+.26*smoothstep(0.,.43,edges.g+chop*.41);
        float slab=mix(wallShade,.59+.41*smoothstep(.09,.57,edges.a+chop*.34),netUpper);
        float reflected=.5+.5*cos(2.*metres.x+2.9*metres.y+11.*chop);
        float grazing=1.-abs(dot(normalize(vViewPosition),normalize(vNormal)));
        vec3 body=(.26*ripple+.36*current+.26*still)*vec3(.658,.809,1.019);
        vec3 sheen=vec3(.039,.057,.092)*(.53+reflected*.75+grazing*.3);
        float foam=smoothstep(.058,.209,chop)*.081+height*height*(.148+.067*wave);
        diffuseColor.rgb*=(body+sheen)*rimShade*slab+vec3(foam);
      `
      shader.fragmentShader='uniform float netTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',fragment)
    }
  }
  return {...site,dispose(){field.dispose();site.dispose()},update(t,night,camera){
    seconds.value=t
    site.update(t,night,camera)
  }}
}

export function neptune(b,outline,water){
  b.impact=[]
  basin(b,outline,water)
  figures(b)
  railing(b)
  return b.impact
}
