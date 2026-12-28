import {Vector3,MathUtils} from 'three'
import {seabed} from './reef.js'
import {sediment} from './benthos.js'
import {stations} from './chart.js'

const {sin,cos,abs,max,min,hypot,sqrt}=Math
const {smoothstep:smooth,clamp,lerp}=MathUtils
export const maxDepth=8336

// One right-handed survey volume, in metres. X runs east along the coast,
// -Z runs offshore and mean sea level is Y=0. The transect compresses the
// horizontal extent of a shelf, continental slope, rise, plain and trench.
// There are no walls or trigger volumes between the observation coordinates.
const marks=[
  [0,0],[-20,25],[-16,54],[-1,83],[-22,113],[15,56],[22,25],[22,116],[2,245],
  [-16,512],[21,722],[18,782],[-9,863],[8,936],[30,1014],[-5,1160],[-40,1572],
  [25,1875],[-4,2568],[22,4390],[-31,6860],[10,7980],[-5,8970]
]
export const moorings=stations.map(leg=>{
  const {id,depth,bottom}=leg
  const [x,offshore]=marks[id-1],z=-offshore
  const ground=id<=9?seabed(id):bottom?sediment(id):null
  return {leg,x,z,y:-depth,ground,point:new Vector3(x,-depth,z)}
})
const provinces=moorings.filter(m=>m.ground)

// Cubic Hermite interpolation with slope limiting. The chart, the sweep of
// the bathymeter and the seabed share this mapping in *both* directions.
function spline(knots,k=1){
  const n=knots.length-1,x=knots.map(a=>a[0]),y=knots.map(a=>a[k])
  const slope=x.slice(1).map((a,i)=>(y[i+1]-y[i])/(a-x[i]))
  const m=x.map((_,i)=>{
    if(!i)return slope[0]
    if(i===n)return slope[n-1]
    const a=slope[i-1],b=slope[i]
    return a*b<=0?0:2*a*b/(a+b)
  })
  return a=>{
    if(a<=x[0])return y[0]+m[0]*(a-x[0])
    if(a>=x[n])return y[n]+m[n]*(a-x[n])
    let i=0,j=n
    while(j>i+1){
      const mid=(i+j)>>1
      if(x[mid]>a)j=mid
      else i=mid
    }
    const dx=x[j]-x[i],t=(a-x[i])/dx,s=1-t
    return lerp(y[i],y[j],t*t*(1+2*s))+s*t*dx*(s*m[i]-t*m[j])
  }
}
function inverse(curve,lo,hi){
  return v=>{
    let a=lo,b=hi
    for(let i=0;i<28;i++){
      const k=(a+b)*.5
      if(curve(k)<v)a=k
      else b=k
    }
    return (a+b)*.5
  }
}
const route=[
  // depth, offshore distance, east, undisturbed sea floor
  [0,-13,0,2.5],[3,0,0,4.3],[6,25,-20,7.9],[11,54,-16,12.6],
  [12,56,15,13.2],[14,83,-1,15.8],[16,113,-22,21.2],[18,116,22,25.4],
  [40,173,6,48],[78,245,2,80],[125,328,-4,133],[200,433,13,215],
  [300,512,-16,329],[449,614,-10,473],[600,722,21,621],[700,782,18,725],
  [814,863,-9,815.5],[900,936,8,916],[1000,1014,30,1056],[1200,1160,-5,1225],
  [1490,1372,-24,1512],[1800,1572,-40,1822],[2200,1875,25,2241],
  [2491,2130,54,2514],[2947,2568,-4,2950],[3200,2921,-47,3217],
  [3690,3570,16,3712],[4000,4390,22,4001],[4100,5124,-12,4111],
  [4480,5900,11,4492],[5000,6860,-31,5002],[5360,7244,-9,5375],
  [6000,7537,13,6029],[6957,7980,10,6958],[7720,8445,33,7746],
  [8210,8750,4,8224],[8336,8970,-5,8337],[8400,9500,30,8418]
]
const offshoreAt=spline(route),eastAt=spline(route.filter(([d])=>d!==12&&d!==18),2)
const base=spline([[-100,-14],[-55,-4.4],[-34,0],...route.map(([,s,,b])=>[s,b]),
  [9780,8442],[10340,8045],[11500,7180],[13300,6510],[16000,6470],[19100,6700],[20800,6700]])
const axis=spline(route.filter(([d])=>d!==12&&d!==18).map(([,s,x])=>[s,x]))
export const stationDepth=inverse(offshoreAt,0,maxDepth)
export const fraction=spline([[0,0],[3,.043],[10,.098],[20,.154],[50,.222],[100,.277],
  [200,.341],[500,.425],[1000,.513],[2000,.61],[4000,.738],[6000,.849],[maxDepth,1]])
const meterValue=inverse(fraction,0,maxDepth)
export const depthAt=f=>f<=0?0:f>=1?maxDepth:meterValue(f)
// Horizontal exaggeration of the coastal shallows on the section.
export const extent=11600
export const sectionX=spline([[-34,0],[0,.052],[50,.154],[116,.242],[245,.311],
  [433,.361],[890,.391],[1670,.441],[2820,.501],[4400,.624],[6860,.801],
  [7980,.856],[8970,.904],[extent,1]])
export const sectionZ=inverse(sectionX,-34,extent)

export function seafloor(x,z){
  const s=-z
  // Tidal sand flats, a broken limestone rim, gullies that meander with the
  // dip, manganese fields and a second wall beyond the axis of the trench.
  const offshore=smooth(s,92,363),slope=smooth(s,303,670)
  const river=axis(clamp(s,-13,9500))
  const dx=x-river
  const cross=smooth(abs(dx),9,195)
  const shore=1-smooth(s,-24,90)
  const shoreFold=3.4*sin(x*.032)+1.9*cos(x*.111+.019*s)
  const valley=dx-47*sin(.0093*s)-12*cos(.031*s)
  const undulate=sin(x*.015+sin(s*.006))+cos(.008*s-.031*x)
  const fault=.5+.5*sin(.054*valley+.93*cos(s*.013)+.37*sin(x*.114))
  const gully=sin(.047*valley-.016*s)+.53*sin(.075*valley+.019*s)
  const warp=shore*shoreFold+offshore*cross*(17*undulate+19*gully+42*fault*fault)
  const h=base(s+warp)
  const bank=sin(.22*x+sin(.075*s))+cos(.174*s+.068*x)+.41*cos(x*.49-s*.294)
  const detail=sin(.87*s-.31*x)*cos(x*.91+.23*s)+.57*sin(1.46*x+1.19*s)
  const ridge=sin(.59*s+1.8*sin(.133*x)+.76*cos(.288*s+.079*x))
  const flood=smooth(s,-23,36)
  const plain=smooth(s,3580,4310)*(1-smooth(s,7070,7370))
  const rough=1-plain*.78
  let y=-h+(.22+offshore*2.33)*bank*flood*rough+(.041+.217*slope)*detail*rough
    +(.06+.26*offshore)*ridge*rough+(.21*undulate+.37*fault)*flood
  y+=slope*rough*(3.2*sin(s*.071+x*.02)+5.2*undulate+13*cross*gully)
  // The outer face of a submarine canyon. Eroded buttresses rise on
  // the port side only, with an open view to starboard. The plain
  // interrupts the wall, and the trench picks it up again.
  if(s>127&&dx<1&&dx>-315){
    const seam=-dx+2.1*sin(.071*s)+1.36*sin(.27*s+.42*x)+.67*ridge
    const ramp=smooth(seam,3.9,15.4+1.7*bank)*(1-smooth(-dx,83,315))
    const stratum=1.13*sin(.71*s+.43*x+1.2*bank)+.82*detail
    const rise=36+11*cos(.022*s)+3.5*gully+9*undulate+11*bank+stratum
    const buttress=smooth(s,127,290)*(.12+.88*rough)*(.42+.58*smooth(sin(.0143*s),-.94,-.37))
    y+=ramp*buttress*max(12,rise)
  }
  // A second coral headland and a submarine canyon on either side of
  // the main transect. The centerline is only a navigation aid.
  y+=smooth(abs(x),29,112)*flood*(1-offshore)*(2.14*undulate+1.33*bank)
  if(s>278)y-=smooth(s,278,627)*rough*63*Math.exp(-((x-252+68*sin(s*.009))**2)/8000)
  if(s>6630)y+=smooth(s,6630,8990)*min(495,dx*dx*.00047)
  if(s<230)y=min(y,9-9.33*smooth(s,-65,-26))
  if(s<-42)return y
  // Only the fine relief is local. Blend into the same height field before
  // the edge of each survey, even where two areas overlap.
  let weight=1
  for(let i=0;i<provinces.length;i++){
    const m=provinces[i],wide=m.leg.id>=9,r=wide?42:20,dz=z-m.z
    if(abs(dz)>=r||abs(x-m.x)>=r)continue
    const a=x-m.x,d2=a*a+dz*dz
    if(d2>=r*r)continue
    const local=m.y+m.ground(a,dz)
    if(d2<=156.25)return local
    // Normalise overlapping fringes together. On approaching a core its
    // weight tends to infinity, never letting a second fringe cut a step.
    const s0=smooth(sqrt(d2),12.5,r)
    // Avoid perfectly circular, radially uniform cliffs at the edge of
    // the survey. Perturb the slope only, keeping both joins C1 smooth.
    const ledge=.33*sin(x*.84+1.36*sin(z*.53))+.29*cos(z*1.04-x*.55)+.082*detail+.095*ridge
    const t=s0+s0*(1-s0)*ledge
    const w=(1-t)/t
    y+=local*w
    weight+=w
  }
  return y/weight
}

// Thread the sandy opening between the shallow table corals before
// turning west. Blend back onto the shelf before reaching the anemones.
export const channel=spline([[0,0],[1.7,.14],[2.8,.21],[5.8,.02],[7.8,.24],
  [9.8,.81],[10.9,.69],[12.4,-1.3],[14,-4.94],[16,-8.26],[19,-13.4],[21,-16.9],[24,-19.8]])
export function transect(depth,out=new Vector3()){
  const d=clamp(depth,0,maxDepth)
  const s=offshoreAt(d)
  let x=d<78?eastAt(d):axis(s)
  if(s>0&&s<25)x=lerp(channel(s),x,smooth(s,19,25))
  return out.set(x,-depth,-s)
}
export function guide(depth,out=new Vector3()){
  const d=clamp(depth,0,maxDepth)
  transect(depth,out)
  // Keep the commanded pressure depth, even where a sand bar is higher
  // than the guide curve. Travel seaward by the shortest required amount.
  for(let i=0;i<110;i++){
    const margin=seafloor(out.x,out.z)+d+.28
    if(margin<=0)break
    out.z-=clamp(margin*.78,.48,7.5)
  }
  return out
}

export const zoneIndex=d=>d>=6000?4:d>=4000?3:d>=1000?2:d>=200?1:0
export function landform(x,z,y=seafloor(x,z)){
  if(y>-.4)return '潮间带'
  if(y>-27)return z>-12?'浅海礁坪':'大陆架 · 珊瑚礁'
  if(y>-200)return '大陆架'
  if(y>-3000)return x>158&&x<375?'海底峡谷':'大陆坡'
  if(y>-3980)return '大陆隆'
  if(y>-5310)return '深海平原'
  if(z<-9340)return '海沟外壁'
  return y>-8050?'海沟内壁':'海沟谷底'
}

export function nearest(p){
  let best=null,range=Infinity
  for(const m of moorings){
    const q=m.point.distanceToSquared(p)
    if(q<range){best=m;range=q}
  }
  return {mark:best,range:sqrt(range)}
}

// Position by scale. This eased parameter deliberately spends more time in
// the first 200 m than a linear scan of the 8.3 km water column.
export const transitAt=spline([[0,0],[6,.058],[18,.115],[78,.173],[200,.233],[600,.315],
  [1000,.397],[2200,.548],[4000,.697],[6000,.822],[maxDepth,1]])
export const transitDepth=inverse(transitAt,0,maxDepth)

