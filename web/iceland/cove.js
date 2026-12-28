import {MathUtils} from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import cove from '../../scripts/iceland/reconstruction/cove.json'
import wall from './cove-wall.json'
import northWalk from './north-walk.json'
import {peatHeight} from './peat.js'

const {lerp,smoothstep}=MathUtils
const east=.525,north=.8511023
const read=s=>inflateMap(s)
const shape=wall
// The old oblique strip is still needed around the bend. Before this
// station, the newly triangulated face in brink.js spans both banks.
const returnStart=5.47
const depth=new Int8Array(read(shape.depth).buffer),support=read(shape.confidence),top=read(shape.cap)
if(depth.length!==shape.width*shape.height||depth.length!==support.length||top.length!==shape.width)
  throw Error('Invalid cove wall')
// The updated outcrop heights share the same datum as the north path.
// Keep the survey footprints and use the same blocks for flight clearance.
const blocks=[...cove.west,...cove.east]
if(northWalk.tops.length!==blocks.length)throw Error('Mismatched north bank outcrops')
for(const [i,[e,n,,...shape]] of blocks.entries())blocks[i]=[e,n,northWalk.tops[i],...shape]
blocks.push(...cove.island)
const clearance=new Map()
const cell=(e,n)=>Math.floor(e)*128+Math.floor(n)
for(const [e,n,top,rx,,rz] of blocks){
  const radius=1.34*Math.hypot(rx,rz)
  for(let x=Math.floor(e-radius);x<=e+radius;x++)for(let z=Math.floor(n-radius);z<=n+radius;z++){
    const i=cell(x,z)
    clearance.set(i,Math.max(top+.27,clearance.get(i)||0))
  }
}
// Read the same profile as the render mesh. Collision must be available
// before any draw, regardless of the order of LOD or scene creation.
for(let i=0;i<shape.width;i+=2){
  const t=shape.origin+i*shape.pitch
  if(t<returnStart)continue
  const z=17+top[i]/72
  const j=MathUtils.clamp(Math.round((shape.upper-z)/shape.pitch),0,shape.height-1)
  const near=depth[i+j*shape.width]/40
  let far=near
  for(let k=j;k<shape.height;k+=5)far=Math.max(far,depth[i+k*shape.width]/40)
  for(let d=near-2.58;d<far+.58;d+=.125){
    const ix=cell(5.1+east*t+north*d,12+north*t-east*d)
    clearance.set(ix,Math.max(clearance.get(ix)||0,z+.41))
  }
}
// Include the near-shore clasts in the static flight envelope even
// before the waterfall is rendered. Outside the apron keep the old bed.
const apron=(e,n)=>n>0&&n<6.72&&e>13.09+.29*n&&e<19.35?12.12:0
export const coveHeight=(e,n)=>e<2||e>36||n< -15||n>28?0:Math.max(apron(e,n),peatHeight(e,n),clearance.get(cell(e,n))||0)

// The 2021 orthomosaic shows several tongues of basalt, with a broad
// scatter inland. A few dry crests are visible in the oblique stereo
// pairs. Below N3.6 the water has changed markedly between visits.
// Use the local bank as the datum for all the unmeasured tops.
export function upperShingle(h,rock,xyz,weather,indices){
  const rnd=random(317531)
  function clast(e,n,r,coat,peak=0){
    const y=h(e,n),wet=10.86
    const wide=r*(.71+.54*rnd()),depth=r*(.67+.59*rnd())
    const rise=peak?Math.min(1.36*r,Math.max(.064,peak-y)):r*(.53+.48*rnd())
    const center=peak?Math.max(y-.048*rise,peak-rise):y-.048*rise
    if(center+rise<wet-.057)return
    rock(e,n,center,wide,rise,depth,-4-coat,r>.19&&rnd()<.46,wet)
  }
  // Plan centres from the 17 August orthophoto, including the pale
  // moss spots set back from the darker, polished stones at the toe.
  for(const mark of [
    [14.18,1.07,.18,.12],[14.04,.91,.174,.31],[14.54,1.16,.206,.4],[15.2,.84,.173,.39],[15.1,1.53,.235,.43],
    [14.6,1.47,.164,.41],[14.79,1.67,.178,.33],
    [16.57,1.92,.23,.39,11.56],[15.14,1.96,.15,.39],[15.76,2.15,.18,.43],
    [14.75,2.5,.12,.19],[14.95,2.62,.14,.32],[16.79,3.27,.13,.25],
    [17.05,3.67,.14,.31],[16.33,3.73,.206,.41],[15.23,3.84,.157,.11],
    [15.69,4.01,.158,.08],[16.57,4.53,.142,.33],[16.77,6.05,.144,.13],
    [14.32,1.43,.19,.17,11.14],[14.36,1.75,.235,.11,11.05],[14.42,2.04,.267,.09,11.09],
    [14.4,2.26,.29,.12,10.97],[14.73,2.15,.19,.17,11.11],[14.6,2.39,.205,.15,11.04],
    [14.69,2.72,.241,.17,11.07],[14.72,3.06,.276,.08,11.04],[14.95,3.19,.194,.12],
    [15.03,3.54,.149,.19,10.99],[15.05,4.07,.216,.13,11.02],[15.12,4.39,.17,.12,10.94],
    [15.22,3.46,.17,.26],[15.42,4.31,.193,.14],[15.52,4.71,.23,.11,11.28],
    [15.96,5.08,.178,.09,11.47],[16.34,5.53,.201,.28,11.57],
    [16.6,5.13,.24,.31,11.68],[16.99,5.93,.19,.24,11.71],
    [14.57,3.31,.21,.13,11.161],[14.75,3.58,.182,.105,11.097],
    [14.34,3.15,.163,.11,10.991],[14.26,3.03,.102,.11,10.925],
    [14.43,2.8,.114,.17,10.974],[14.91,3.74,.18,.15,11.12],
    [14.21,2.12,.16,.19,10.97],[14.05,1.57,.086,.17,10.918],
    [16.98,5.06,.327,.285,11.68],
  ])clast(...mark)
  // Broken outside edge and the inside limit against undisturbed turf.
  // The smaller fragments are seeded, not independently surveyed.
  const edge=[
    [.46,14.08,16.91],[.82,13.91,17.3],[1.34,14.27,16.92],[1.91,14.29,17.51],
    [2.28,14.43,17.43],[2.68,14.58,17.37],[3.17,14.67,17.76],[3.39,15.09,17.71],
    [3.97,15.13,18.05],[4.54,15.31,17.53],[4.84,15.52,17.38],[5.13,15.95,17.59],
    [5.52,16.01,17.54],[6.21,16.12,16.97],
  ]
  for(let i=1;i<edge.length;i++){
    const [z,a,b]=edge[i-1],[v,c,d]=edge[i]
    const count=Math.ceil((v-z)*(b+d-a-c)*28)
    for(let j=0;j<count;j++){
      const t=rnd(),u=rnd()**1.63,n=lerp(z,v,t)
      const e=lerp(lerp(a,c,t),lerp(b,d,t),u)
      const r=.044+.134*rnd()**1.76
      if(e<15.86&&n+r>5.01)continue
      if(n<4.52&&n>.84&&e>15.59+.26*n+.17*rnd())continue
      const growth=(.09+.47*rnd())*smoothstep(h(e,n),10.72,11.43)
        +.14*(1-smoothstep(n,1.47,2.8))
      clast(e,n,r,growth)
    }
  }
  // A short overhanging turf edge. Each cross-section returns to the
  // native ground behind the lip. The foot and both ends are buried.
  const offset=[.045,.002,-.086,-.104,-.073,-.015,.06,.146,.25,.36,.48,.62,.77,.93,1.08,1.2,1.32,1.47,1.62]
  const rise=[-.73,-.15,.14,.42,.65,.79,.91,.97,1.,.94,.88,.8,.72,.63,.51,.37,.19,-.19,-.94]
  const rows=offset.length,steps=99,start=xyz.length/3
  const noise=random(32506719),clumps=[]
  for(let i=0;i<=steps;i++){
    const n=.12+i*5.06/steps
    const rim=15.64+.289*n+.109*Math.sin(n*2.34+.46)+.071*Math.sin(7.71*n)
    const fade=smoothstep(n,.12,1.08)*(1-smoothstep(n,3.67,5.18))
    const undulation=.91+.167*Math.sin(6.4*n)+.088*Math.cos(12.73*n)
    for(let j=0;j<rows;j++){
      const e=rim+offset[j]*(1.10+.133*Math.sin(n*4.13))+(noise()-.5)*.034,z=n+(noise()-.5)*.017
      const r=.269*rise[j]*undulation
      const detail=.027*Math.sin(e*14.81+z*7.18)+.019*Math.cos(e*10.36-z*9.24)+.021*(noise()-.5)
      const toe=smoothstep(n,.12,.4)*(1-smoothstep(n,.66,1.31))
      const back=toe*smoothstep(j,5,9)*(1-smoothstep(j,14,18))
      const y=h(e,z)+Math.max(lerp(-.126,r+detail,fade),-.128+.23*back)
      const cover=smoothstep(j,2.08,5.63),shade=lerp(.413,.99,cover)
      xyz.push(-e,y,z)
      weather.push(shade,fade*(1-smoothstep(j,10,17)),-2-cover,y-10.86)
      if(j>=6&&j<=14&&fade>.41&&noise()<.26)clumps.push([e,z,y-.034,.072+.075*noise()])
      const a=start+i*rows+j,b=a+rows
      if(i<steps&&j+1<rows)indices.push(a,a+1,b,b,a+1,b+1)
    }
  }
  return clumps
}

// The orthomosaic fixes the plan of the broken turf edge. Height and
// depth are estimated from the three views on the opposite bank.
export function ledge(e){
  let i=1
  while(e>cove.scar[i][0]&&i+1<cove.scar.length)i++
  const a=cove.scar[i-1],b=cove.scar[i]
  const t=MathUtils.clamp((e-a[0])/(b[0]-a[0]),0,1)
  return [lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)]
}

// Oblique, chipped slabs with a buried foot. Dimensions vary with each
// surveyed block. Unseen joints and the undersides are modelled.
export function shoreBlocks(xyz,weather,indices,h,level,grass){
  const rnd=random(3198404)
  const cuts=[[-.94,-.79],[-.61,-1],[.62,-.98],[.94,-.74],[1,.48],[.71,.97],[-.54,1],[-.96,.69]]
  const rings=[[0,.81,.35],[.14,.98,.61],[.27,.96,.84],[.58,1.03,.88],[.83,.98,.94],[.95,.89,.96],[1,.67,1]]
  const total=cuts.length*4
  for(const [e,n,top,rx,rise,rz,angle,green] of blocks){
    const start=xyz.length/3
    // Two low outcrops on the edge of the #32 shingle bar. At high
    // water the centre of each crown is only ~65 mm clear of the pool.
    // Keep the surveyed positions, the toe and the random stream intact.
    const rounded=e===18.97&&n===-13.99||e===20.48&&n===-13.48
    const lean=(rnd()-.5)*.62,tilt=(rnd()-.5)*.77
    const slope=(rnd()-.5)*.48,bevel=.053+.107*rnd()
    const b=rnd(),damp=level(e,n)
    const depth=Math.max(rise,top-h(e,n)+.38)
    const c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<total;i++){
      const t=(i%4)*.25
      const k=Math.floor(i/4)
      const a=cuts[k],z=cuts[(k+1)%cuts.length]
      const u=lerp(a[0],z[0],t),v=lerp(a[1],z[1],t)
      const chip=.03*(rnd()-.5)+.048*Math.sin(i*.91+b*5.3)-.104*(rnd()>.86)
      for(let j=0;j<rings.length;j++){
        const [frac,rad,light]=rings[j]
        let width=rad+chip+bevel*(rnd()-.5)+.06*Math.sin(j*1.7+i*.32)
        const phi=i*Math.PI*2/total
        if(rounded&&j>=3)width=rad+.19*(width-rad)+.036*Math.cos(3*phi+angle)+.014*Math.sin(5*phi)
        const along=rx*(width*u+lean*(1-frac)),across=rz*(width*v+tilt*(1-frac))
        const x=e+c*along-s*across,w=n+s*along+c*across
        let rough=.064*(rnd()-.5)+.048*Math.cos(2.33*i+2.44*j)
        if(rounded&&j>=3)rough=.14*rough+.017*Math.cos(3*phi+j*.31)+.008*Math.sin(5*phi+angle)
        const y=top-depth*(1-frac)+Math.min(.8,.84*rise)*(rough+slope*u+.17*v)
        const point=e===cove.island[0][0]&&n===cove.island[0][1]
        const peak=point?top-depth*(1-frac)-.162*(x-e)+.124*(w-n)+.54*rough:y
        const high=j===0?Math.min(peak,h(x,w)-.16):peak
        xyz.push(-x,high,w)
        weather.push(light*(.96+chip+.08*(rnd()-.5)),b,green+(j>4?.09:0)+.057*(rnd()-.5),high-damp)
        const m=start+i*rings.length+j,next=start+(i+1)%total*rings.length+j
        if(j<rings.length-1)indices.push(m,next,m+1,next,next+1,m+1)
        else{
          if(!rounded)indices.push(m,next,start+total*rings.length)
          if(green>.325&&rnd()>.62&&high>damp+.16)grass(x,w,high-.063,.086+.12*rnd())
        }
      }
    }
    xyz.push(-e,top+.011,n)
    weather.push(1,b,green+.17,top-damp)
    if(rounded){
      // Shorten the triangles that meet the water. A single fan from
      // the chipped rim to the centre left long spikes as waves passed.
      // Continue the tilted fracture across a gently convex cap.
      const centre=start+total*rings.length
      weather[4*centre+3]+=.011
      for(let i=0;i<total;i++){
        const rim=start+(i+1)*rings.length-1
        const next=(i+1)%total
        let m=rim,q=start+(next+1)*rings.length-1
        for(let j=0;j<3;j++){
          const t=(3-j)*.25
          const x=lerp(-e,xyz[3*rim],t),z=lerp(n,xyz[3*rim+2],t)
          const y=lerp(top+.011,xyz[3*rim+1],t)+.061*t*(1-t)
          const a=xyz.length/3,d=centre+1+next*3+j
          xyz.push(x,y,z)
          weather.push(lerp(1,weather[4*rim],t),b,lerp(green+.17,weather[4*rim+2],t),y-damp)
          indices.push(m,q,a,q,d,a)
          m=a;q=d
        }
        indices.push(m,q,centre)
      }
    }
  }
}


// The camera is solely a texture projector fixed in ENU space. No screen
// coordinates or current view direction appear in the material lookup.
const lightVector=a=>'vec'+a.length+'('+a.map(v=>v.toFixed(8)).join(',')+')'
const projector=({origin,axes,scale,offset})=>`
  vec3 q=vec3(-p.x,p.z,p.y)-${lightVector(origin)};
  vec3 f=vec3(dot(q,${lightVector(axes[0])}),
              dot(q,${lightVector(axes[1])}),
              dot(q,${lightVector(axes[2])}));
  st=${lightVector(offset)}+${lightVector(scale)}*f.xy/max(1.,f.z);
  camera=normalize(vec3(q.x,-q.z,-q.y));
`
export const coveMaterial=`
uniform sampler2D covePhoto;
vec4 bankFace(vec3 p,vec3 normal){
  // The near island block was registered again after surveying the
  // eroded terrace. Sample its existing camera photograph at that datum.
  bool islandBlock=abs(p.x+16.99)<.78&&abs(p.z-12.57)<.71&&p.y<12.93;
  if(islandBlock)
    p+=vec3(-1.05,-.086,.01);
  const float splitUV=${wall.source.division.toFixed(9)};
  bool spur=-p.x<6.42&&p.z<6.68;
  vec3 camera;
  vec2 st;
  if(spur){
    ${projector(wall.source.spur)}
  }else{
    ${projector(wall.source.bank)}
  }
  float incidence=smoothstep(.07,.49,dot(normal,camera));
  float depth=smoothstep(.0,.025,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  // The wet spur, the north wall and the island are separated by water.
  // Never transfer the colour of the more distant rock to its foreground.
  if(-p.x<11.&&p.z<7.7)depth*=smoothstep(11.04,12.07,p.y);
  if(-p.x>11.&&p.z<.0)depth*=smoothstep(.45,.64,st.y);
  if(-p.x>14.&&p.z>7.1)depth*=1.-smoothstep(.51,.67,st.y);
  st.x=spur?splitUV*st.x:mix(splitUV,1.,st.x);
  vec4 tex=texture2D(covePhoto,vec2(st.x,1.-st.y),-.36);
  if(islandBlock){
    // No green from the hillside beyond the block’s upper silhouette.
    float value=dot(tex.rgb,vec3(.34,.51,.15));
    float edge=smoothstep(.056,.192,tex.g-tex.b);
    vec3 dry=mix(tex.rgb,vec3(1.06,.93,.79)*value,.54+.44*edge);
    return vec4(pow(max(dry,vec3(.046)),vec3(2.13)),depth*incidence*tex.a*(.79-.43*edge));
  }
  return vec4(pow(max(tex.rgb,vec3(.041)),vec3(2.08)),depth*incidence*tex.a);
}
`

// Across the northern return, east alone is no longer a good depth
// coordinate. Use a rotated baseline parallel to the visible sidewall.
export function bankTurn(xyz,weather,indices,h,grass,joints){
  const {width,height,pitch}=shape
  const rand=random(23578932)
  const start=xyz.length/3,face=88,cap=23,rows=face+cap+1
  const first=Math.ceil((returnStart-shape.origin)/pitch)
  for(let i=first;i<width;i++){
    const t=shape.origin+i*pitch
    const fade=smoothstep(Math.min(i-first,width-1-i),0,10.1)
             *smoothstep(t,returnStart,7.51)
    const z=17+top[i]/72+.056*Math.cos(4.19*t)+.05*Math.sin(7.9*t)
    const base=10.02+2.12*smoothstep(t,-1.,2.41)+2.88*smoothstep(t,3.1,11.61)
    let lip=0,back=0
    for(let j=0;j<rows;j++){
      const u=Math.min(j/face,1),a=Math.max(0,(j-face)/cap)
      let y=lerp(base,z,u)
      const v=MathUtils.clamp((shape.upper-y)/pitch,0,height-1.01)
      const k=i+width*Math.floor(v),m=v-Math.floor(v)
      const amount=lerp(support[k],support[k+width],m)/255
      const [seam,b]=joints(t*1.43+y*.106-.119*Math.sin(y*.76),y*.78-.09*t)
      const fold=1-smoothstep(seam,.018,.138)
      const [slit,f]=joints(t*3.84+.29*y,y*3.11+.21*t)
      const chips=.126*(f-.5)-.091*(1-smoothstep(slit,.017,.114))
      const cut=(.22*(b-.5)-.234*fold+.088*Math.cos(t*2.71+y)+chips)
      let d=lerp(depth[k],depth[k+width],m)/40+cut*(1-.78*amount)
      const shelf=smoothstep(t,3.4,6.17)*(1-smoothstep(t,6.82,8.7))
      d-=.37*shelf*(1-smoothstep(y,13.55,15.89))
      d+=.039*(rand()-.5)
      if(j===face){
        lip=d
        back=d-1.61-.53*smoothstep(t,6.5,11.)
      }
      if(j>face){
        d=lerp(lip,back,a)+.034*(rand()-.5)
        y+=.24*cut+.03*Math.sin(t*3.-d*4.)
      }
      const along=t+.052*(rand()-.5)+.048*Math.sin(y*1.65+t*1.32)
      d-=.89*(1-smoothstep(t,returnStart,7.52))
      const e=5.1+east*along+north*d,n=12+north*along-east*d
      const soil=h(e,n)
      const fall=smoothstep(a,.38,1.)
      let level=y+.043*(rand()-.5)
      if(j>face)level=lerp(level,soil-.24,fall)
      if(j===0)level=Math.min(level,soil-.14)
      level=lerp(Math.min(level,soil-.19),level,fade)
      const turf=smoothstep(a,.03,.74)
      const moss=.29+.16*(f-.36)+.49*turf+.09*Math.cos(5.77*t)
      const shade=.88+.114*u-.28*fold-.13*(1-smoothstep(y,12.3,14.3))
      xyz.push(-e,level,n)
      weather.push(shade,b,moss,level-10.86)
      if(i+1<width&&j+1<rows){
        const ix=start+(i-first)*rows+j,other=ix+rows
        indices.push(ix,other,ix+1,ix+1,other,other+1)
      }
      if(j>face&&level>soil+.045&&rand()<.092*turf)grass(e,n,level-.019,.062+.094*rand())
    }
  }
}
