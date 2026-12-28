import {finishBuild} from './assembly.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from '../outside-art.js'
import reach from './river.json'
import shores from '../../scripts/iceland/reconstruction/river-edge.json'
import {headwaterFloor,headwaterSurface,approach,shapeCurrent} from './headwaters.js'
import {gravelFloor} from './foreground.js'
import {banks,spillFace} from './falls-rock.js'
import {bankSod,sodFloor} from './sod.js'
import {notch,followFlutes} from './island.js'
import {upper,brinkFloor} from './brink.js'
import {stepped,upperPoint,upperLip,outletRim,outletHead} from './upper-outlet.js'
import {southWeight,shiftSouth,chuteHead,chuteFlow,summerSlots,summerThread} from './south-chute.js'
import {pierFloor,rapidFloor} from './piers.js'
import {spillStart,spillEnd,spillSetback,spillFloor} from './spillway.js'
import {bridgeHorizon} from './bridge-water.js'
import {landingFloor} from './landing.js'
import {bankFloor} from './bridge-bank.js'
import {coveHeight} from './cove.js'
import {southSpill} from './south-plume.js'
import {airborne,fallingMist} from './fall-spray.js'
import {registerPools} from './fjord.js'
import {bankExtension,plungeLevel,reachRise,upperBank} from './pool-stage.js'
import {currentTexture} from './water-crest.js'
import {waveField,cobbleField,riverbed,poolVertex,poolFragment,jetVertex,jetFragment,tongueClock,ledgeOffset} from './falls-water.js'

const {lerp,clamp}=T.MathUtils
const lower=n=>57-.43*(n-6)
const lowerRim=n=>lower(n)+ledgeOffset(n)
// Approximate transverse section of the second drop, triangulated
// in deSousa's two downstream views and Strehl's 2025 photograph.
// The bench rolls over near E62 N-2, then bends back under the centre.
const rise=T.MathUtils.smoothstep
const sillStart=-2.09,sillEnd=5.91
const shelf=n=>lerp(61.86-.286*n-.052*n*n,60.67+.91*rise(n,3.32,5.97),rise(n,2.05,3.36))
  +.053*Math.sin(4.31*n)
const shelfLevel=n=>5.59-.148*n+.046*Math.cos(n*3.02)+.052*Math.sin(n*1.21)
  +.17*rise(n,.91,2.1)
// The secondary stream peels off the edge of the fan and turns
// around the south end of the crown. Keep the inlet below the main
// sheet and bring the narrow film out over the exposed shoulder.
const filmHead=n=>8.637+.038*Math.sin(n*5.31)+.021*Math.sin(n*13.79)
const spur=n=>59.338+.267*(n-7.12)-.621*Math.min(0,n-7.12)**2
const northernGroove=8.065
function runnelBend(t,u,e0,n0,h0,top){
  if(n0>northernGroove){
    // The smaller finger is fed from the far side of the rock. It
    // follows the open diagonal notch and turns back over the brow.
    const r=u+.078*Math.sin(Math.PI*u)
    const e=lerp(e0,spur(n0),r)
    const slot=8.351+.2625*(n0-8.2)+.257*rise(e,56.61,58.08)
    const h=h0-.017*rise(r,.04,.66)
    const drop=.938-.033*rise(h0,8.935,9.116)
    return [e,lerp(slot,n0,rise(r,.873,1)),lerp(h,top,rise(r,drop,1))]
  }
  const a=6.18+.51*t,b=6.24+.32*t
  const n=lerp(a,b,rise(u,0,.58))+(n0-b)*rise(u,.63,1)
  return [spur(n)-(spur(a)-e0)*(1-u)**1.83,n,lerp(h0,top,rise(u,.69,1))]
}
const threadStart=6.59,threadEnd=8.32
const armStart=4.06,armEnd=4.68,fanStart=5.02,fanEnd=6.56
// The ortho sees the top of the overhang. Its toe lies up to 5 m
// farther north. Carry the same water mesh back beneath the rock.
const poolBack=e=>17.53+4.81*T.MathUtils.smoothstep(e,58.2,62.3)

// The high-stage crossflow in 135 / 137 clears the raised plates
// between the flutes. Trace the flood lip along the overhang at H 19.5;
// the ledge is recessed at both slots. Heights and exits are estimates.
function islandSpill(n){
  const groove=(x,w)=>Math.exp(-(((n-x)/w)**2))
  const lip=1.53+.51*rise(n,-.99,-.46)+.81*rise(n,-.36,.31)+.96*rise(n,1.14,2.13)
    +.66*rise(n,2.58,3.37)-.57*rise(n,4.23,5.16)
    +.052*Math.cos(6.7*n)-.078*groove(.71,.19)
  const top=20.056+.034*Math.sin(5.7*n)-.085*groove(.68,.29)
    -.113*groove(1.98,.24)-.09*groove(3.35,.27)-.106*rise(-n,.1,.71)-.19*rise(n,4.34,5.18)
  // Bend around the two exposed boulders in the receiving pool.
  const exit=4.72+2.36*rise(n,-.93,1.34)+.92*rise(n,1.96,3.71)
    -.58*rise(n,4.31,5.22)+.127*Math.sin(6.61*n)
  const spread=-.32+.59*rise(n,-.72,2.26)-.41*rise(n,3.82,5.33)
  const exitE=exit+2.29*rise(n,-.71,.35)*(1-rise(n,.51,1.94))
  const fan=spread-1.13*rise(n,-.83,.16)*(1-rise(n,.38,1.48))
  const shelf=.145-.114*groove(.66,.27)-.116*groove(1.98,.31)
  return {lip,top,run:exitE-lip,fan,shelf}
}

// The left branch drops onto a sloping intermediate pool before the
// second fall. Invert its streamlines to find the water level under each
// arrival. A fixed horizontal impact datum leaves spray above the slope.
const shelfStart=n=>lerp(60.39-.253*n-.043*n*n,58.88+.81*rise(n,3.7,5.91),rise(n,2.17,3.77))
const shelfHead=n=>6.18-.147*n
function benchSurface(n,e,up){
  const swell=.167*Math.sin(n*2.62+e*1.3)*Math.sin(up*Math.PI)
  const bank=rise(-n,.63,1.95)+rise(n,3.36,5.62)
  const tuck=(.43+.57*bank)*(1-T.MathUtils.smoothstep(up,.0,.33))
  // All landings are north of N -2.27. Roll the outer skirt and its
  // basalt cap down into the dry bank beyond the receiving area.
  const outer=rise(1.35*(1-up)-n,2.422,2.807)
  return lerp(shelfHead(n),shelfLevel(n),up)+swell-tuck-.564*outer
}
// Two shallow rollers form across the receiving water. Use this rise
// both for the jet contact height and for the surface under the spray.
function benchRoller(e,n){
  const narrow=Math.exp(-(((e-60.09)/.36)**2+((n-2.38)/.37)**2))
  const wide=Math.exp(-(((e-60.52)/.83)**2+((n-4.59)/.93)**2))
  return Math.min(1,narrow+wide)
}
function benchContact(e,n){
  let lo=0,hi=1
  for(let i=0;i<10;i++){
    const u=(lo+hi)/2,source=n+1.35*(1-u)
    if(lerp(shelfStart(source),shelf(source),u)<e)lo=u
    else hi=u
  }
  const t=(lo+hi)/2
  return benchSurface(n+1.35*(1-t),e,t)+.14*benchRoller(e,n)
}

const southHead=n=>8.96-.198*rise(n,-1.94,-1.26)*(1-rise(n,-1.16,-.84))
  -rise(-n,1.12,1.84)*
  (.191+.071*Math.sin(4.31*n)+.063*Math.cos(8.65*n))
// Retain a few submerged cells after the first contact with the bench.
const southContact=.948

// The south branch first spreads over two short, oblique steps. The far
// edge skims the dividing rock, the near side sweeps back to the shelf.
// Integrate three gravity drops, resetting the vertical velocity at each
// impact. Their intermediate elevations are estimates from views 68/83/84.
function southCourse(n){
  const w=clamp((n-spillStart)/(spillEnd-spillStart),0,1)
  // Turn before the projecting corner. The outer lane used to miss
  // the moving edge of the receiving water, especially at low flow.
  const outer=1-rise(w,.08,.64)
  const e=lowerRim(n),lane=lerp(-1.94,.61,w)+.455*rise(w,.38,1)+.237*outer
  const up=.66-.19*w-.073*outer
  const end=lerp(shelfStart(lane),shelf(lane),up),side=lane-1.35*(1-up)
  const level=benchContact(end,side)
  const head=southHead(n),high=8.09-.151*rise(n,-1.94,-1.26)+.083*Math.sin(4.21*n)+.12*Math.cos(2.3*n)
  const low=7.08+.16*Math.sin(3.18*n)+.074*Math.cos(7.25*n)
  const first=Math.sqrt((head-high)/4.905),second=first+Math.sqrt((high-low)/4.905)
  const duration=second+Math.sqrt((low-level)/4.905)
  const run=end-e,fan=side-n
  function at(age){
    const t=age*duration
    const drop=t<first?t:t<second?t-first:t-second
    // Slow in the two constrictions and speed up on the shallow rock
    // between them. Reparameterise the horizontal streamline only. Its
    // projection is unchanged, vertical time is still ballistic and the
    // two margins meet their original beds and side channel.
    const main=rise(w,.12,.44)*(1-rise(w,.816,.94))
    const delay=(a,b,start,width)=>rise(age,a,b)*(1-rise(age,start,start+width))
    const s=age+main*(
      -.064*delay(.061,.264,.28,.135)+.048*delay(.302,.41,.417,.117)
      -.043*delay(.457,.6,.61,.111)+.037*delay(.618,.717,.731,.124))
    const height=(t<first?head:t<second?high:low)-4.905*drop*drop
    const spread=Math.sin(Math.PI*s)*(2.2-2.07*s)*(1-w)
    // The feeder reaches the lip nearly due east. Ease into the first
    // bend before the outside lane reaches the lowest point of the arc.
    const bend=1-Math.max(0,1-s/.286)**2
    const z=n+(fan*s-1.36*spread)*bend+.174*rise(w,.51,1)*Math.sin(Math.PI*s)**2
      -.214*rise(w,.66,1)*rise(s,0,.234)*(1-rise(s,.28,.61))
    const hit=Math.min(Math.abs(t-first),Math.abs(t-second),Math.abs(t-duration))
    // The two shallow ribs interrupt the film. Use their footprint
    // for the rock below, the local wave damping and the spray above.
    const tooth=(a,b,x,y)=>Math.exp(-(((w-a)/x)**2+((s-b)/y)**2))
    const rib=1.42*tooth(.93,.51,.211,.137)+1.37*tooth(.967,.718,.197,.139)
      +1.13*tooth(.823,.249,.071,.142)+.79*tooth(.538,.36,.084,.069)
      +.91*tooth(.27,.51,.104,.072)
    // Delay the inside lanes over the short rib. This easing and its
    // derivative vanish at both ends, so entry and exit speeds match.
    const bendBack=1.36*rise(w,.54,1)*s*s*(1-s)*(1-rise(s,.67,1))
    return [e+run*(s-bendBack),z,height,t,Math.exp(-((hit/.109)**2)),Math.min(1,rib)]
  }
  return {at,first,second,duration,run,fan}
}

// Use the 2021 drone shoreline that constrains the terrain. The water
// grid continues under the banks and islands, preserving continuous
// derivatives at the edge and at the two ends of the braided channel.
function shore(e,line){
  let i=1
  while(i<line.length-1&&line[i][0]<e)i++
  const [a,x]=line[i-1],[b,y]=line[i]
  return lerp(x,y,clamp((e-a)/(b-a),0,1))
}
function profile(e,section=reach){
  let i=1
  while(i<section.length-1&&e>section[i][0])i++
  const a=section[i-1],b=section[i],k=clamp((e-a[0])/(b[0]-a[0]),0,1)
  const z=lerp(a[3],b[3],k)
  let mid=lerp(a[1],b[1],k),width=lerp(a[2],b[2],k)
  if(section===reach&&e> -30){
    const t=T.MathUtils.smoothstep(e,-30,-17)
    const south=shore(e,shores.south),north=shore(e,shores.north)
    mid=lerp(mid,.5*(north+south),t)
    width=lerp(width,.5*(north-south),t)
  }
  return [mid,width,z]
}

// Conservative floor in the plunge pools, where the bed is below the
// rendered water and displaced foam. Coordinates are east and north.
export function riverHeight(e,n,stage=1){
  let floor=channelFloor(e,n)
  // The fastest spring tongues clear the lip and travel beyond the
  // ordinary bank guard. Enclose their parabolic descent plus flutter.
  if(stage===2&&e>.91&&e<9.2&&n> -1.76&&n<5.39){
    const fall=Math.max(0,e-4.49)/4.57
    floor=Math.max(floor,20.48-9.34*fall*fall)
  }
  // The lower pool rises beyond the old 32 cm allowance. Keep the
  // flight envelope above the wet edge, including the downstream tail.
  if(stage===2&&e>56&&e<96&&n> -11&&n<46){
    const [mid,width,z]=profile(e)
    if(e<67||Math.abs(n-mid)<width+1.78+bankExtension(e,stage,n>mid)){
      const level=e<72?lerp(2.29,2.1,rise(e,65,72)):z
      floor=Math.max(floor,level+reachRise(e,stage,true,n)+.18)
    }
  }
  return Math.max(floor,landingFloor(e,n),rapidFloor(e,n),gravelFloor(e,n),sodFloor(e,n))
}
function channelFloor(e,n){
  if(e< -398||e>107||n< -856||n>65)return 0
  if(n< -25||e< -17)return Math.max(headwaterFloor(e,n),bankFloor(e,n))
  const [mid,width,level]=profile(e)
  const margin=e> -7&&e<9||e>45&&e<67?4.1:1.68+upperBank(e,n>mid)
  const crown=Math.max(brinkFloor(e,n),coveHeight(e,n))
  // At the bend the cove and the exposed blocks share the foreshore.
  if(e>13.18&&e<15.19&&n>5.41&&n<7.49)return Math.max(crown,11.81)
  if(e>14.46&&e<16.27&&n>4.76&&n<6.94)return Math.max(crown,11.61)
  if(crown)return crown
  if(n>14&&n<=16.4&&e>53&&e<=63.32)return e<62.46?9.58:5.72
  if(n>16.4&&n<=16.73&&e>53&&e<=62.46)return 9.58
  if(Math.abs(n-mid)>width+margin)
    return e>57&&e<66&&n>14&&n<=poolBack(e)?2.63:spillFloor(e,n)
  if(e> -6&&e<17){
    if(e<upper(n)+1.9)return 19.86
    if(e>4.26&&e<8.43&&n>-1.21&&n<2.86)return 11.81
    return 11.28
  }
  if(e>47&&e<72){
    const rib=pierFloor(e,n)
    if(rib)return Math.max(9.52,rib)
    if(n>4.1&&n<7.31&&e<64.32)return e<62.45?7.24:5.04
    // Retain clearance over all three steps of the inset south chute.
    const offset=e-lowerRim(n)-spillSetback(n)
    if(offset<2.8)return 9.52
    const level=n<5&&offset<6.4?6.84:offset<5?5.95:2.63
    return Math.max(level,spillFloor(e,n))
  }
  return level+.32
}

// The channel carries a vector velocity and impact energy. On a free jet
// the same attributes carry edge falloff, flight progress and discharge.
function ribbon(w,h,make,jet=false){
  const g=new T.PlaneGeometry(1,1,w,h),{position,uv}=g.attributes
  const flow=new T.BufferAttribute(new Float32Array(position.count*3),3)
  const feed=jet?new T.BufferAttribute(new Float32Array(position.count*4),4):null
  for(let i=0;i<position.count;i++){
    const [e,n,z,u,v,x,y,power,film=0,course=0,width=0]=make(uv.getX(i),uv.getY(i))
    // UV.x on the pool starts with no entrained air. The overfall
    // instead carries the elapsed time of each water parcel. Film
    // values above one mark the fan (1.2), slot (1.28) and clast (1.42).
    position.setXYZ(i,-e,z,n);uv.setXY(i,jet?u:0,v);flow.setXYZ(i,x,y,power)
    if(jet)feed.setXYZW(i,1,course,width,-film)
  }
  g.setAttribute('flow',flow);g.computeVertexNormals()
  if(jet){
    g.setAttribute('inlet',feed)
    g.setAttribute('breaker',new T.Uint8BufferAttribute(new Uint8Array(position.count*2),2,true))
  }
  return g
}

// Carry a continuous packet of water from the last 4.3 m of the river,
// through the bend, to its first impact. The control widths are individual
// chutes, not disjoint planes. Overlapping chutes mix their initial velocities.
const approachLength=4.3
const bankSteps=112
const rimLane=(lip,t)=>lip===upper?lerp(-10.21,8.96,t):lerp(-5.39,15.83,t)
// At E53 the measured island occupies N0..4. Move the upstream end of
// the wet arms north of the rock. The smooth map retains the lane order
// and is shared by the reach and the fourfold denser approach mesh.
function lowerFeed(t){
  const n=rimLane(lower,t)
  return lerp(-5.3,11.35,t)+2.52*rise(n,1.23,4.1)*(1-rise(n,4.45,9.31))
    +1.92*rise(n,5.3,9.11)*(1-rise(n,10.26,15.83))
}
// A thin arm leaves the main reach at E54, skirts the green shoulder,
// then turns south. Both the bed and the water use this same curve.
function armLane(x,u,n,source){
  const slot=n-armStart
  const neck=4.11+.62*slot
  const edge=lerp(neck,3.27+.92*slot,rise(x,56.49,57.78))
  return lerp(lerp(source,n,rise(u,0,1)),edge,rise(u,.36,.63))
}
// The pale streak in the survey runs northeast around the last
// block, then curves back to the lip. Warp both bed and surface by
// the same offset and keep both ends of the approach fixed.
function fanTurn(x,u,n){
  const branch=rise(n,4.69,5.02)*(1-rise(n,6.56,8.71))
  return .91*branch*rise(x,53.69,56.43)*(1-rise(x,56.88,58.32))*rise(u,0,.19)
}
const armRim=n=>57.97+.21*(n-armStart)+.027*Math.sin(9.3*n)
const fanRim=n=>58.36+.56*rise(n,5.31,6.71)

// A small stream skirts the south face of the first island. The
// measurements constrain the first step; later flow disappears behind
// the rapid. Let it turn over the ledge and rejoin the near arm.
// The .786 m drop takes .4003 s under gravity. E55.24 to E56.05
// includes the wet crest and the forward edge of the impact fan.
// Reprojection and three water levels: reconstruction/slot33.
function sideSlot(e){
  const up=rise(e,53.06,55.24),t=clamp((e-55.24)/.81,0,1)
  const turn=rise(e,55.99,56.71)
  const peel=.052*Math.sin(3.92*e)*rise(e,53.82,54.72)*(1-rise(e,55.03,55.24))
  const clear=.112*rise(e,53.69,54.24)*(1-rise(e,54.56,54.93))
  const n=-2.31+2.201*up-.162*t+.019*turn-.205*rise(e,56.53,57.72)+peel+clear
  const z=9.103-.561*up-.786*t*t-.073*rise(e,56.07,56.85)-.068*rise(e,56.75,57.86)
  const step=rise(e,56.03,56.61)*(1-rise(e,56.51,56.89))
  const width=.278-.125*up+.13*t-.037*turn-.153*rise(e,56.52,57.49)
    +step*(.074+.047*Math.sin(5.2*e))
  const time=(Math.min(e,55.24)-55.24)/2.04+.4003*t+Math.max(0,e-56.05)/2.52
  const strike=1-rise(Math.abs(e-56.05),.03,.36)
  const spread=.123*rise(e,54.76,55.18)*(1-rise(e,56.38,57.21))
  return [n,z,width+spread,time,strike,spread]
}

// Give the highest stage room to pass without cutting across the
// surveyed face of the pier. Only the inferred bed strips use this.
function slotCut(e,n,y){
  if(e<52.96||e>57.85||n>1)return y
  const [center,level,w]=sideSlot(e)
  const margin=Math.abs(n-center)-w
  const cut=(1-rise(margin,.014,.47))*rise(e,52.98,53.4)*(1-rise(e,57.53,57.85))
  return y-cut*Math.max(0,y-level+.19)
}

function slotBed(patch,joints,soil){
  patch(112,54,(u,v)=>{
    const e=52.89+5.03*u,d=v*2-1
    const [center,level,w]=sideSlot(e)
    const north=.87+.15*Math.sin(3.1*e)+.102*Math.cos(7.73*e)-.63*rise(e,54.61,56.24)
    const n=center+d*(w+.495)+Math.max(0,d)**2*north
    const [gap,tone]=joints(e*2.57+n*.31,n*3.01-e*.62)
    const lip=Math.abs(n-center)-w
    const seam=.13*(tone-.47)+.069*Math.cos(5.21*e+9.41*n)-.123*(1-rise(gap,.01,.16))
    const shoulder=rise(lip,.075,.32)
    const toe=rise(e,55.23,55.37)*(1-rise(e,55.58,56.064))
    const ribs=.066*Math.sin(9.7*n+1.67*e)+.087*Math.cos(5.7*n-.71*e)
    const flank=rise(d,.16,.64)
    const joint=1-rise(gap,.013,.08),bare=rise(e,56.5,57.1)
    const cut=rise(lip,.012,.197)*bare
    const chip=(.24*Math.sin(6.57*n-1.83*e)+.15*Math.cos(4.69*n+3.46*e)-.17*joint)*cut
    const jointFace=rise(lip,.069,.38)*flank
    const rift=rise(e,53.09,54.01)*rise(d,.21,.81)
    const slab=(.15+.076*flank+.39*seam)*shoulder
      -.177*flank*rise(e,56.01,57.24)+chip-.17*jointFace*bare
      +(.35*seam+.18*ribs-.46)*rift-.27*jointFace*(1-bare)
    const crest=level-.128+.12*seam+slab+.83*seam*shoulder-.46*toe*(1-shoulder)
    const blend=rise(1-v,.0,.25)*rise(v,.0,.18)*rise(u,.0,.081)*(1-rise(u,.889,1))
    const y=lerp(Math.min(soil(e,n)-.14,level-.21),crest,blend)
    const growth=flank*(.21+.32*chip)+.15*shoulder+.43*tone-.134+.39*ribs-.261*joint*bare
    return [e,n,y,y-level+.24*flank,growth]
  })
}

function slotStream(stage){
  return ribbon(122,21,(t,v)=>{
    const e=53.08+4.63*t,d=2*v-1
    const [center,level,w,time,hit,spread]=sideSlot(e)
    const split=rise(e,56.03,56.27)*(1-rise(e,56.82,57.21))
    const width=(w-spread)*(.502+.197*stage+.063*hit+.114*split)+.396*stage*spread
    const n=center+d*width
    // Both ends stay submerged as the neighbouring meshes ripple.
    const y=level+.038*stage-.019*d*d+.045*hit-.058*(1-rise(t,0,.044))
      -.064*rise(e,57.514,57.71)-.038*stage*rise(e,57.32,57.66)
    return [e,n,y,time,.37*d,d,t,.59+.14*stage,1.28,hit,width]
  },true)
}

// A fixed basalt bed below the last wet reaches. At the edge of each
// inlet the channels are shallow and the coarse terrain can be metres
// below the reconstructed overhang. Close those gaps on both sides at
// every discharge, including when parts of a shelf are exposed.
function spillBeds(patch,soil,joints){
  const strips=[
    [spillEnd-.77,spillEnd,.39,.91],
    [armStart,armEnd,.33,.39],
    [fanStart,fanEnd,.41,.38],
    [8.92,14.49,.64,.62]
  ]
  for(const [lo,hi,left,right] of strips){
    const arm=lo===armStart,wide=lo===fanStart,main=lo>8
    const nominal=main?8.42:arm?8.35:wide?8.43:8.91
    patch(main?112:68,Math.ceil((hi-lo+left+right)*18),(s,v)=>{
      const station=lerp(lo-left,hi+right,v)
      const n=clamp(station,lo,hi),rim=arm?armRim(n):wide?fanRim(n):lowerRim(n)
      const u=Math.min(1,s/.87),down=rise(s,.87,1)
      const start=lower(n)-approachLength
      const crest=arm?lowerRim(n):rim
      const x=lerp(start,crest,u)+(arm?clamp((u-39/58)/(19/58),0,1)*(rim-crest):0)
      const source=lowerFeed((n+5.39)/21.22)
      const side=station-n
      const entire=Math.abs(side)/(side<0?left:right)
      const bank=rise(entire,.0,.72)
      const along=arm?armLane(x,u,n,source):lerp(source,n,rise(u,0,1))
      const z=along+fanTurn(x,u,n)+side*(.89+.11*rise(u,.0,.39))
      const [gap,tone]=joints(x*2.33+.34*z,2.67*z-.41*x)
      const joint=1-rise(gap,.014,.157)
      const texture=.104*(tone-.48)-.055*joint+.034*Math.sin(z*5.68+1.17*x)
      // Roll the two skirts back into the pier rather than hanging
      // them in the path of the thin film issuing from the wet rib.
      let recess=.17*bank
      if(main&&side<0)recess+=1.32*rise(entire,.0,.74)
      if(main&&side>0)recess+=3.86*rise(entire,.07,.75)
      if(wide&&side>0)recess+=.47*rise(entire,.0,.5)
      const e=x-.11-.98*down-recess+(.076+.23*down)*texture
      const near=rise(u,.1,.63)
      const high=lerp(9.12,nominal,u)
      const shoulder=bank*(.39+.193*near)
      let level=high-(arm?.102:.217)-.38*(1-near)+texture+shoulder
      if(wide){
        // Raise the sloping outside of the bed up to the lateral film.
        // Its wet shoulder disappears back into the covered flank below.
        const ledge=rise(entire,.04,.57)*(1-rise(entire,.67,.99))
        const lift=.245-.09*rise(x,56.25,56.89)
        const cover=rise(x,53.62,55.46)*(1-rise(u,.89,1))
        level+=lift*ledge*cover*(.81+.16*Math.sin(5.61*x-z*3.17))
      }
      if(arm)level+=.083*rise(x,57.67,57.91)*(1-rise(n,4.27,4.62))*(1-bank)
      if(main)level+=.08*Math.sin(3.47*z+.69*x)-.122*rise(n,11.18,13.92)
      if(hi===spillEnd)level-=(side<0?1.08:.543)*bank
      const foot=soil(e,z)
      const end=rise(s,.0,.12)*(1-rise(entire,.64,1))
      level-=down*(arm?1.39:.93)
      const y=lerp(Math.min(foot-.15,level-.23),level,end)
      return [e,z,hi===spillEnd?slotCut(e,z,y):y,y-nominal,.087+.25*bank+.11*tone]
    })
  }
}
// Follow the measured bend, then shed small groups of spray from it.
// Both velocity and time are in world units. Only the two transverse
// impulses and the size distribution of the breakup are inferred.
function scatterNotch(drops,p,uv,root,sample,main,pool){
  const groups=main?47:12
  for(let i=0;i<groups;i++){
    const a=root+7+Math.floor(7*sample())
    const dt=uv.getX(a+1)-uv.getX(a-1)
    const east=(p.getX(a-1)-p.getX(a+1))/dt
    const north=(p.getZ(a+1)-p.getZ(a-1))/dt
    const lift=(p.getY(a+1)-p.getY(a-1))/dt
    const x=p.getX(a),z=p.getZ(a),h=p.getY(a)
    const side=sample()>.57?1:-1
    const spread=side*(.46+1.16*sample())+.33*(uv.getY(a)+10.546)/.12
    const push=main?.04+1.08*sample():.27*(sample()-.1)
    const phase=sample(),size=sample()**1.52
    for(let k=0;k<(main?6:4);k++){
      const w=north+(main?.52+spread:.33*side)+.48*(sample()-.5)
      // The projecting rock south of the notch redirects the outer
      // spray across the pool. Keep the entire arc outside that wall.
      const outward=main?Math.max(w,-1.061+3.94*Math.max(0,-z-10.97)):w
      const speed=Math.max(.43+.36*clamp(.46-w,0,3),east+push+.36*(sample()-.5))
      const vertical=lift-.29+.86*sample()
      const radius=(.003+.018*size)*(.66+.55*sample())*(main?1:.51)
      // A negative final component denotes inherited downwards velocity.
      // The ordinary sheet spray has nonnegative lateral drift there.
      drops.push([x,h,z,-speed,h-pool,outward,phase+.056*sample(),sample(),0,radius,vertical])
    }
  }
  // Short-lived fans break off the returning edge of the first stream
  // and lower down on the twin. The outer fan decelerates and opens
  // toward the rock. Limit its lifetime before it reaches the bank.
  for(let i=0;i<(main?86:53);i++){
    const a=root+(main?10:17)+Math.floor((main?8:4)*sample())
    const x=p.getX(a),z=p.getZ(a),h=p.getY(a)
    const phase=sample(),radius=.0041+(main?.022:.018)*sample()**1.32
    const east=main?-1.44+1.29*sample():-.78+1.76*sample()
    const north=main?-1.39+1.64*sample():-1.54+2.19*sample()
    const down=main?.99+2.16*sample():1.38+2.71*sample()
    const w=Math.max(0,-z-10.97)
    for(let j=0;j<5;j++){
      const ve=east+.41*(sample()-.5)
      const vn=north+.37*(sample()-.5)
      const lift=-down+.61*(sample()-.5)
      drops.push([x,h,z,-Math.max(-1.046+2.86*Math.max(.0,w-.1),ve),h-pool,
        Math.max(-1.8+6.72*w,vn),phase+.019*sample(),sample(),0,radius*(.57+.58*sample()),lift])
    }
  }
}

function overfall(inlet,lip,branches,bed,droplets,plumes,landings,ground,stage){
  const bench=lip===shelf,small=lip===spur,channel=lip===upper||lip===lower
  const low=stage===0,high=stage===2
  // Resolve the 40–70 cm slot between the surveyed southern walls.
  const base=lip===upper?6:4
  // Resolve the narrow channels on the upper south bank without
  // resampling a single vertex where the north bank joins the river.
  const extra=lip===upper&&low?2*42*base:0
  const slices=(bench?151:small?81:bankSteps*base)+extra
  const lead=bench?39:small?27:58,air=bench?31:48,columns=lead+air+1
  const turnRow=Math.round(.67*lead)
  const g=new T.BufferGeometry(),count=columns*(slices+1)
  const position=new T.BufferAttribute(new Float32Array(count*3),3)
  const uv=new T.BufferAttribute(new Float32Array(count*2),2)
  const flow=new T.BufferAttribute(new Float32Array(count*3),3)
  const feed=new T.BufferAttribute(new Float32Array(count*4),4)
  const breaker=new T.BufferAttribute(new Uint8Array(count*2),2,true)
  const indices=[],wet=new Uint8Array(slices+1)
  const spans=[]
  for(const b of branches){
    let band=spans.at(-1)
    // Exposed basalt splits the last two slits even at their source.
    const gap=lip===upper&&low&&b.to< -9.53?.021:.18
    if(!band||b.from>band[1]+gap)spans.push([b.from,b.to])
    else band[1]=Math.max(band[1],b.to)
  }
  const smooth=T.MathUtils.smoothstep
  const splash=random(lip===upper?93541:716554)
  const scatter=random(bench?8741:small?1927:lip===upper?18873:129873)
  const fine=random(259173)
  const release=random(503712)
  const rebound=random(93631),split=random(146603),impactSpray=random(217411)
  const spacing0=(bench?sillEnd-sillStart:small?threadEnd-threadStart:rimLane(lip,1)-rimLane(lip,0))/(slices-extra)
  for(let i=0;i<=slices;i++){
    // Match PlaneGeometry's Float32 UVs before evaluating the profile, so
    // both position and wave displacement match exactly at the seam.
    const fineCell=i<1.5*extra
    const spacing=spacing0*(fineCell?1/3:1)
    const t=Math.fround((fineCell?i/3:i-extra)/(slices-extra))
    const [e0,start,h0,,,vx,vy,rapid]=inlet(t)
    const n0=lip===upper?shiftSouth(rimLane(lip,t)):channel?rimLane(lip,t):start
    const laneWeight=lip===upper?southWeight(n0):0
    // Upstream rock shoulders support the surface a little farther
    // downstream than the main lip. Keep these lanes on the approach
    // until they clear the crest, then start their own flight clock.
    const tip=lip===upper&&n0< -9.4
    // The small fork rounds the grassy shoulder before it drops.
    // Its original river station is retained for the material clock.
    const shoulder=lip===lower&&n0>=armStart&&n0<=armEnd
    const wide=lip===lower&&n0>=fanStart&&n0<=fanEnd
    const wash=lip===upper&&high&&n0>=-.92&&n0<=5.03?islandSpill(n0):null
    const step=lip===upper&&!wash?stepped(n0):0
    const flute=lip===upper&&!high&&n0>1.55&&n0<2.62
    const crest=wash?wash.lip:lip===lower?wide?fanRim(n0):lowerRim(n0):
      lip===upper?lerp(upperLip(n0,lip(n0)),outletRim(n0),step):lip(n0)
    const rim=shoulder?armRim(n0):crest
    const turn=shoulder?3.27+.92*(n0-armStart)-n0:0
    const band=spans.find(([lo,hi])=>n0>=lo&&n0<=hi)
    let distance=0,lateral=0,volume=0,weight=0
    const splitRock=lip===lower?Math.exp(-(((n0-(low?12.33:11.83))/(low?.218:.17))**2)):0
    // Lower heads at low flow expose the horizontal band of basalt on
    // the north rim. The approach starts on the *same* upstream section.
    const headShift=lip===upper?(low?-.31-.137*smooth(n0,4.15,5.38):high?.265:0):
      lip===lower&&n0>3.96?(low?n0>8.91?-.453:-.287:high?.235:0):0
    let top=headShift+(lip===upper?19.49+.24*Math.exp(-(((n0+1.37)/1.66)**2))
      -.24*smooth(-n0,6.84,9.98)+.077*Math.sin(3.09*n0+.58):bench?shelfLevel(n0):
      small?filmHead(n0):
      southHead(n0)-.093*splitRock-(shoulder?.261:wide?.194:0))
    if(step)top=lerp(top,outletHead(n0,stage),step)
    if(flute)top=19.63+.041*Math.sin(7.56*n0)
    if(wash)top=wash.top
    if(laneWeight)top=chuteHead(n0,stage,top)
    for(const b of branches){
      const u=(n0-b.from)/(b.to-b.from)
      if(u<-.14||u>1.14)continue
      const w=b.strength*(1-smooth(Math.abs(2*u-1),.45,1.28))
      distance+=w*b.run(n0);lateral+=w*b.fan(n0)
      volume+=w*b.strength
      weight+=w
    }
    const active=weight>.009&&band
    const fissure=lip===lower&&low&&!active&&n0>12.137&&n0<12.512
    // Spread the drawdown across a few dry lanes instead of exposing a
    // vertical strip of water where the stream turns around each stone.
    let drawdown=1,retreat=0
    if(lip===lower&&!active){
      const dry=Math.min(...spans.map(([lo,hi])=>Math.min(Math.abs(lo-n0),Math.abs(hi-n0))))
      drawdown=.17+.83*smooth(dry,0,.32)
      // The dry shoulder of the middle pillar runs obliquely behind
      // its face. Tuck the submerged edge into the rock on that side.
      if(n0>spillEnd&&n0<armStart)retreat=1.61*smooth(dry,0,.17)
      if(n0>fanEnd){
        // The small dry fissure is narrower than the wet banks.
        // Round its end over the measured basalt and keep the approach
        // in one piece until the last few decimetres.
        retreat=fissure?.37*smooth(dry,0,.093):1.07*smooth(dry,0,.22)
        if(fissure)drawdown=.031+.183*smooth(dry,0,.152)
      }
    }
    if(lip===upper&&!active){
      // Keep the terminal edge of each shallow reach inside the rock.
      // A straight cut at the nominal lip exposes a white line between
      // the vertical arms, most obviously to an eye deep in the pool.
      const dry=Math.min(...spans.map(([lo,hi])=>Math.min(Math.abs(lo-n0),Math.abs(hi-n0))))
      const cover=smooth(dry,.016,.24)
      drawdown=.12+.94*cover
      retreat=(n0>-.92&&n0<4.5?1.08:.56)*cover
      // The island recedes around N=-1.4. At low discharge the
      // approach must disappear behind that shoulder before it drops.
      if(low&&n0> -2.7&&n0<-.9)retreat+=.65*cover
      if(n0< -7.39&&n0> -9.7)retreat+=.19*cover
      if(laneWeight){
        const sill=smooth(-n0,4.35,4.69)
        const tuck=low?.206:high?.822:.43
        const amount=lerp(.084+.53*cover,tuck+.275*cover,sill)
        drawdown=lerp(drawdown,amount,laneWeight)
        retreat=lerp(retreat,.052+.31*cover+.113*sill,laneWeight)
        if(tip&&low){
          const near=smooth(n0,-10.25,-10.046)*(1-smooth(n0,-9.61,-9.51))
          retreat-=.062*near*(1-smooth(dry,.024,.085))
        }
      }
    }
    let run=active?distance/weight:3.13
    const width=active?2*(n0-band[0])/(band[1]-band[0])-1:0
    let fan=active?lateral/weight:0
    if(wash&&active){
      run=wash.run
      fan=wash.fan
    }else if(active&&lip===upper){
      // Water turning around the tooth is directed back into the
      // channel as each shoulder clears the projecting ledge.
      fan+=.65*Math.exp(-(((n0+9.62)/.34)**2))
          -.63*Math.exp(-(((n0+7.41)/.48)**2))
      // The south edge turns outwards around the toe. At the other
      // extreme the narrow slots hold their water against the face.
      fan-=.54*smooth(-n0,9.68,10.21)
      if(tip){
        // The narrow trickle initially slips along the end of the
        // mossy wall before it spreads into the adjacent curtain.
        const seam=smooth(n0,-10.34,-9.98)
        run=low?1.02+.21*seam:2.22+.56*seam
        fan=low?.33+.45*seam:1.09+.31*seam
      }
      if(n0> -1.67&&n0<4.84)fan=fan*.36-.09
      // The exposed southern slab separates two plunge zones.
      // Leave its slanted top visible behind the foot of the near sheet.
      if(n0> -4.97&&n0< -1.66){
        if(low){
          const lobe=smooth(n0,-3.58,-2.76)
          run=lerp(run,3.814-rim+.034*Math.sin(11*n0),lobe)
          fan+=.66*lobe
        }else{
          const inside=smooth(n0,high?-4.19:-4.94,-3.17)
          const exit=(high?3.725:3.42)+.062*Math.sin(7*n0)
          run=lerp(run,exit-rim,inside)
          const lane=-3.53+.045*Math.sin(n0*7)+1.83*smooth(n0,-2.84,-1.64)
          fan=lerp(fan,lane-n0,smooth(n0,-3.58,-2.83))
        }
      }
      if(low&&n0> -7.59&&n0< -3.47){
        // Two fine strands glide down the dark flutes. The third
        // rolls from the higher ledge and opens into a faster fan.
        const thin=smooth(n0,-7.18,-6.67)
        const tongue=smooth(n0,-5.84,-5.55)
        const core=smooth(n0,-5.58,-4.91)
        run=lerp(1.18-.04*thin,.92+3.54*core,tongue)+.086*Math.sin(9.7*n0)
        fan=lerp(-.102+.26*thin,2.69-1.59*core,tongue)+.063*Math.cos(6.28*n0)
      }
      // The inner lanes sweep through slots between the slab,
      // the smaller stones and the central tooth.
      if(high&&n0>= -1.66&&n0< -.79){
        run=3.79+.89*smooth(n0,-1.69,-.92)-rim
        fan=-1.05-.59*n0
      }
      if(n0>0&&n0<1.5)fan=-.51-.61*n0
      if(flute){
        run=1.57+.13*Math.sin(7.63*n0)
        fan=.82+.21*(n0-1.95)
      }
      if(step){
        const tail=.062*Math.cos(11.31*n0)
        const core=smooth(n0,5.41,6.79)
        run=(low?2.026+2.41*core:high?3.24+2.72*core:1.64+4.24*core)+tail
        fan=(low?.41:.75)*(n0-6.1)+.077*Math.sin(6.21*n0)+.058
      }
    }
    const spurArc=lip===upper&&!low?southSpill(n0,run):null
    const wing=spurArc?.strength??0
    if(spurArc){
      if(active)run=spurArc.run
      else retreat+=spurArc.tuck
    }
    const fork=active&&(wide||shoulder)
    const inside=wide?1-smooth(n0,5.14,6.39):0
    // The near edge leaves the shoulder faster, then slows as the
    // thin outer sheet entrains air. Keep the same total travel.
    const drag=.48*inside
    if(fork){
      // Follow the two sides of the tooth to distinct points on the
      // sloping bench. The thinner stream hugs the southern shoulder.
      // The broader stream breaks upstream of it and fans over the sill.
      const down=.044*inside
      const tuck=low?1-smooth(n0,5.81,6.69):0
      const flare=low?.054*smooth(n0,5.72,6.49):0
      const lane=shoulder?2.48+.855*(n0-armStart):3.918+.998*(n0-fanStart)-1.35*down+.186*tuck+flare
      const extra=.043*tuck
      const u=shoulder?.61+.078*(n0-armStart):.662+.151*smooth(n0,5.21,6.39)+down+extra
      fan=lane-1.35*(1-u)-n0-turn
      run=lerp(shelfStart(lane),shelf(lane),u)-rim
    }
    const south=active&&lip===lower&&n0<0?southCourse(n0):null
    if(south){
      run=south.run
      fan=south.fan
    }
    // A little of the fast stream spills down the near edge of
    // the wet rib, while two weaker grooves drain its outer face.
    const spill=small?1-smooth(n0,6.76,7.19):0
    if(small){
      fan=-.063-.148*spill+.082*smooth(n0,7.02,7.91)+.351*smooth(n0,7.91,8.32)
      run=.46+.14*Math.sin(6.7*n0)+1.21*spill+.75*smooth(n0,7.86,8.15)
    }
    if(bench){
      // The stone nose sends white water east past the boulder, then
      // across the foot of the wet wall as it enters the plunge pool.
      const outer=smooth(n0,2.41,5.84)
      fan+=.23*smooth(n0,-2.05,1.74)+.069*Math.cos(n0*5.68)+.23*outer
      if(low){
        // A small tongue carries water from the dark groove into
        // the near side of the main impact, leaving a gap behind it.
        const tongue=smooth(n0,1.31,2.9)*(1-smooth(n0,3.19,4.94))
        fan=.21*fan-.039+.084*outer+.27*smooth(n0,2,3.84)+.41*tongue+.159*smooth(n0,4.78,5.86)
      }
      run+=.063+.34*smooth(n0,4.77,5.74)+.18*outer
      // The southernmost runnel clears a shallow stone before
      // entering the pool. Its visible crest stays in place.
      run+=.172*Math.exp(-(((n0+.284)/.29)**2))
    }
    if(splitRock>.01)run-=.28*splitRock
    const landsOnShelf=lip===lower&&n0<fanEnd
    const bottom=landsOnShelf?benchContact(rim+run,n0+turn+fan):plungeLevel(stage,lip!==upper)
    const height=active?top-bottom:5
    // Most of the wet rib is a clear film. Two grooves feed wider fingers
    // and a narrow one peels away on the north edge. Carry this discharge
    // through to the bubbles at the toe rather than whitening the whole rib.
    const groove=small?.083+.21*spill+1.05*Math.exp(-(((n0-7.15)/.17)**2))
      +.28*Math.exp(-(((n0-7.45)/.19)**2))+.76*Math.exp(-(((n0-7.96)/.148)**2)):1
    const power=active?volume/weight*(1-.61*splitRock)*groove:.41
    // The north curtain leaves a nearly straight lip. The exposed fringe
    // turns farther downwind as it breaks up. A lateral force increasing
    // with time gives a cubic drift. Keep gravity and the lip unchanged.
    // These are visual estimates from the three downstream views.
    const mainJet=active&&lip===lower&&n0>8.78
    const floodTurn=mainJet&&high?1-smooth(n0,8.94,13.28):0
    if(mainJet){
      if(n0<10.4)run=Math.max(2.07,run)
      // A narrow parting in the low curtain stays open all the way
      // down. Retain the order of its lanes on both sides of the split.
      if(low)fan=.248+.052*Math.sin(4.18*n0)+.197*width
      // The deep channel passes north of the rounded pillar. In spate
      // it overtops the shoulder first, then converges towards the core.
      if(high){
        fan+=2.18*floodTurn-.39*smooth(n0,12.21,14.41)
        run+=.42*floodTurn
      }
    }
    const drift=mainJet?(low?.071+.047*width*width:.573+.233*width*width-.55*floodTurn):0
    const span=south?south.duration/southContact:Math.sqrt((height+.37)/4.905)
    const travel=spurArc?spurArc.east:s=>run*s*(1+drag*(1-s))
    const exitSpeed=south?run/south.duration:spurArc?spurArc.speed/span:run*(1+drag)/span
    // A thin wet film starts with very little horizontal momentum.
    // Follow gravity down the rib and constrain only the normal motion
    // on a protruding shelf. It peels away where the stone falls back.
    let slide
    if(small){
      slide=[[rim,n0]]
      let east=rim,v=exitSpeed
      for(let j=1;j<=air;j++){
        const s=j/air,n=n0+fan*s+.052*s*Math.sin(11.4*n0+3.1*s)
        const y=top-(height+.37)*s*s+.042*Math.sin(5.5*n0)*s
        const face=spillFace(n,y)+.106+.033*smooth(s,.19,.75)
        const next=east+v*span/air
        if(next<face){
          v=clamp((face-east)*air/span*.39,.09,.96)
          // The wet rib throws a little spray where the flowing
          // film encounters a projecting step. Faster lanes clear it.
          const count=y<7.47?spacing*power*258:0
          for(let k=0;k<count;k++){
            const eastward=v+.28+1.47*impactSpray()
            const side=fan/span+2.29*(impactSpray()-.46)
            const lift=.12+.89*impactSpray()**1.48
            // Below the pool this becomes transported air. Consume the
            // same samples to keep later, exposed bands deterministic.
            const seed=impactSpray(),size=impactSpray(),radius=.004+.026*impactSpray()**1.76
            if(y>bottom)droplets.push([-face,y,n,-eastward,-lift,side,seed,size,0,radius])
          }
        }
        east=Math.max(next,face)
        slide.push([east,n])
      }
      // Carry a little momentum over the corner. The projected
      // face turns abruptly at both lips. A finite forward speed
      // makes the film bend before each bevel, without cutting it.
      for(let j=air-1;j>0;j--)slide[j][0]=Math.max(slide[j][0],slide[j+1][0]-4.12*span/air)
      run=east-rim
    }
    const speed=lip===upper?(n0>1?2.76:2.19):bench?2.78:2.21
    // The rapid divides only over the last few decimetres. Integrating
    // separate speeds farther upstream would shear the whole surface into
    // stripes even in deep water where the flow is nearly uniform.
    const path=Math.hypot(rim-e0,bench?1.35:0)
    // Pressure head v²/2g bounds the standing rise in front of the stones.
    const head=Math.min(.217,exitSpeed*exitSpeed/19.62)
    wet[i]=active?1:0
    if(active){
      // Feed spray from the blended flow only once, including where the
      // control widths overlap. The jet goes below water, spray starts at
      // the first contact with its surface, a little before the last row.
      const startDrop=droplets.length
      const impact=south?southContact:Math.sqrt(height/(height+.37))
      const aeration=small?.57+.14*groove:lip===upper?.24+.8*power:fork?1.12:1
      // Western threads break into drops before reaching the surface.
      // The sheltered water below them has very little foam or mist.
      const load=!bench||high?1:low?smooth(n0,1.79,3.41):smooth(n0,-1.13,.39)
      const arrival=bench?.035+.965*load:small?.67:1
      const energy=Math.min(1,Math.sqrt(height/8.63))*aeration*
        (mainJet&&low?1.129:step?1.18:Math.sqrt(arrival))
      const point=south?south.at(1):slide&&slide[Math.round(air*impact)]
      const strike=drift*impact**3
      const cross=point?point[1]-n0:spurArc?spurArc.north(impact,fan):fan*impact+strike
      const north=spurArc?spurArc.velocity(impact,fan,span):(fan+3*drift*impact**2)/span
      const x=point?point[0]:rim+travel(impact),z=n0+turn+cross
      if(!landsOnShelf){
        const vx=spurArc?spurArc.impactSpeed(impact,span):exitSpeed
        landings.push([x,z,vx,north,power*spacing*arrival,wing])
        // Shear peels small clumps off either rim, fastest near the
        // edges. The same launch time and channel velocity are retained.
        const fringe=smooth(Math.abs(width),.52,.94)
        const load=lip===upper?energy*(step?3.94:tip?2.11:n0< -5.43?1.67:1.185):small?.094+.29*spill:
          drift?1.19:low?.139+.71*smooth(n0,2.06,3.76):.61+.33*smooth(n0,2.11,4.27)
        for(let k=0;k<spacing*(84+477*fringe)*load;k++){
          const offset=(split()-(drift?.21:.38))*(.39+.21*fringe)*(step?2.07:1)
          const side=(split()-.5)*.69+width*.48*fringe*split()
          const seed=split()
          for(let spray=0;spray<(fringe>.28?3:drift?2:1);spray++){
            const radius=(.005+.026*split()**1.61)*(lip===upper?step?.59:.84:drift?.81:.59)
            droplets.push([-rim,top,n0,-run*impact-offset+.14*(split()-.5),
              height,cross+side+.19*(split()-.5),seed+.011*split(),split(),0,radius,strike])
          }
        }
        // The southern fringe is made of small, detached beads.
        // Let them follow the actual lane rather than the main jet.
        if(low&&lip===upper&&n0> -3.6&&n0< -2.71){
          const shed=smooth(n0,-3.6,-2.94)
          for(let k=0;k<spacing*2570*shed;k++){
            const jump=.074+.58*fine()
            const spread=.39*(fine()-.47)+.21*jump
            droplets.push([-rim,top,n0,-travel(impact)-jump,height,cross+spread,fine(),fine(),0,0])
          }
        }
        // A small part of the vertical kinetic energy leaves the
        // impact again as low ballistic drops, with lateral scatter.
        for(let k=0;k<spacing*167*load*arrival;k++){
          const lift=(.85+2.39*rebound()**1.49)*(lip===upper?1:Math.sqrt(energy))
          const f=exitSpeed*(.18+.41*rebound())+.67*(rebound()-.39)
          const side=north*.71+3.46*(rebound()-.5)
          droplets.push([-x-.47*rebound(),bottom+.059,z+.49*(rebound()-.5),
            -f,-lift,side,rebound(),.26+.74*rebound()])
        }
      }else if(south){
        // A short rebound follows each local tangent. A single release
        // from the top would cut across the inside of this turning flow.
        for(const time of [south.first,south.second,south.duration]){
          const t=time/south.duration,[e,n,y]=south.at(t),next=south.at(t+.02)
          const speed=.32/(.02*south.duration)
          for(let k=0;k<spacing*265*power;k++){
            const east=(next[0]-e)*speed+1.46*(impactSpray()-.5)
            const side=(next[1]-n)*speed+1.87*(impactSpray()-.5)
            const lift=.48+1.84*impactSpray()**1.42
            droplets.push([-e,y+.059,n,-east,-lift,side,impactSpray(),impactSpray()])
          }
        }
      }else if(fork){
        // Break air into the wide arm as it leaves the shoulder. Use the
        // release velocity of each lane and the same ballistic clock.
        for(let k=0;k<spacing*power*(shoulder?238:1763);k++){
          const radius=.004+(shoulder?.022:.049)*impactSpray()**1.79
          const across=(impactSpray()-.46)*(shoulder?.39:1.08)+width*(shoulder?.16:.53)
          const front=.07+(shoulder?.27:.66)*impactSpray()
          droplets.push([-rim,top,n0+turn,-travel(impact)-front,height,cross+across,
            impactSpray(),impactSpray(),0,radius])
        }
        // A low splash follows each landing across the intermediate
        // bench. The water is close underneath, limiting the airtime.
        for(let k=0;k<spacing*642*power;k++){
          const lift=.54+2.15*impactSpray()**1.53
          const east=.27*run*(1+drag*(1-2*impact))/span+1.64*(impactSpray()-.42)
          const side=.31*north+2.74*(impactSpray()-.5)
          droplets.push([-x-.15*impactSpray(),benchContact(x,z)+.059,z+.23*(impactSpray()-.5),
            -east,-lift,side,impactSpray(),.38+.62*impactSpray()])
        }
      }
      const sprayLoad=step?2.77:small?.37:bench?.083+.917*load:1
      for(let k=0;!south&&k<spacing*(lip===upper?307:242)*sprayLoad;k++){
        const runout=travel(impact)+(small?.061:.18)+scatter()*(small||shoulder?.21:.81)
        const sideways=cross+(scatter()-.5)*(small||shoulder?.55:1.26)
        const seed=scatter(),diameter=scatter()
        const torn=bench&&load>.51&&seed<.49?.007+.048*diameter**1.46:0
        droplets.push([-rim,top,n0+turn,-runout,height,sideways,seed,diameter,0,torn,strike])
      }
      // The narrow spill uses its own measured outlets and wind.
      // Preserve the noise sequence of the other branches.
      if(wing>.92)droplets.length=startDrop
      for(let k=0;k<spacing*(landsOnShelf?51:small?32:96)*arrival;k++){
        const e=x+scatter()*(landsOnShelf?.18:step?1.35:.58)
        const n=z+(landsOnShelf?.21:step?1.24:.66)*(rebound()-.5)
        const y=landsOnShelf?benchContact(e,n):bottom
        const fog=wing>.92?1.81:lip===upper?(1.-smooth(Math.abs(n0+3.13),.15,1.47)):0
        // This is a shallow impact on a bench, not a plunge pool.
        const mist=south?(low?.326:high?.597:.487):1+.13*fog
        plumes.push([-e,y+.038,n,scatter(),scatter(),scatter(),energy*mist])
      }
    }
    // Measure the bent approach along the actual streamlines. A
    // straight-line clock makes the foam jump across the blind turn.
    const pathToRim=small?Array.from({length:lead+1},(_,j)=>runnelBend(t,j/lead,e0,n0,h0,top)):null
    const arc=(wide||small)&&active?new Float32Array(lead+1):null
    if(arc){
      let x=crest,z=n0
      for(let j=lead-1;j>=0;j--){
        const u=j/lead,e=small?pathToRim[j][0]:lerp(e0,crest,u)
        const n=small?pathToRim[j][1]:lerp(start,n0,smooth(u,0,1))+fanTurn(e,u,n0)
        const drop=small?pathToRim[j+1][2]-pathToRim[j][2]:0
        arc[j]=arc[j+1]+Math.hypot(x-e,z-n,drop)
        x=e;z=n
      }
    }
    for(let j=0;j<columns;j++){
      const id=i*columns+j
      const raw=Math.min(1,j/lead),s=Math.max(0,(j-lead)/air)
      // The approach steepens in the final 20 cm of the narrow arms.
      // Resolve this bend without changing the water or clocks upstream.
      const densify=tip&&low?.82*(1-smooth(n0,-9.661,-9.402)):0
      const up=raw+densify*(1-raw)*smooth(raw,.702,1)
      const ledge=shoulder?(rim-crest)*clamp((j-turnRow)/(lead-turnRow),0,1):0
      const ahead=shoulder&&j<lead?rim-lerp(e0,crest,up)-ledge:(1-up)*path
      const remaining=arc&&j<lead?arc[j]:Math.hypot(ahead,(1-smooth(up,0,1))*(n0-start))
      const bend=smooth(s,0,.21)
      const ripple=s*(fork?.26:1)*(.083*Math.sin(n0*7+s*9)+.052*s*Math.sin(n0*17+s*5))
      // A thin wing slides down the north face of the grassy tooth.
      // Start it toward the rock and let it turn along the tapering
      // face before meeting the same sloping shelf as the deeper core.
      const skirt=fork&&!shoulder?2.17*s*s*(1-s)*(1-smooth(s,.84,.966)):0
      const edge=low?.52+1.33*s:1
      const open=(low?.29*skirt:0)+skirt*edge*(.25*smooth(width,-.46,.98)-.336*smooth(-width,-.73,.96))
      // The short discharge spreads rapidly at the rim and has lost
      // most of its cross-current by the time it reaches the pool.
      const flare=bench&&low?.58*s*(1-s)*smooth(n0,1.72,3.81):0
      const curl=tip&&low?n0< -10?-2.17*s*(1-s)*(.77+.97*s):-.81*s*(1-s)**2:0
      const bow=lip===upper&&low&&n0< -4.59&&n0> -5.86?
        -s*(1.-s)*(2.73-1.33*smooth(n0,-5.56,-4.83)):0
      const shift=fan*s*(tip?.09+.91*s*s:.58+.42*bend)+drift*s**3+open+curl+bow+flare
      const parcel=south&&j>lead?south.at(s/southContact):null
      const point=parcel||(slide&&j>lead?slide[j-lead]:null)
      const tuck=bench&&!active?.49*smooth(up,.778,.949):0
      const burial=tip&&low?lerp(smooth(up,.62,1),1-smooth(ahead,.016,.249),smooth(n0,-10.24,-10.04)*(1-smooth(n0,-9.61,-9.47))):smooth(up,.62,1)
      let e=point?point[0]:lerp(e0,crest,up)+ledge+travel(s)-retreat*burial-tuck
      const bendWidth=bench?1.35:0
      let lane=lerp(start,n0,smooth(up,0,1))
      if(shoulder)lane=armLane(e,up,n0,start)
      const n=point?point[1]:lane+shift+ripple-bendWidth*(1-up)
      const datum=bench?benchSurface(n0,e,up):lerp(h0,top,up)
      // The projected depth map averages across the overhang. Follow
      // terrain elevation on the crown, burying both edges of the film.
      let y=parcel?parcel[2]:datum-(height+.37)*s*s+.042*Math.sin(5.5*n0)*s
      let flowN=n
      if(small&&j<lead)[e,flowN,y]=pathToRim[j]
      if(tip&&active&&low&&n0< -9.53&&s>0){
        const [east,north]=summerThread(n0,s)
        e+=east
        flowN+=north
      }
      if(lip===lower&&j<lead)flowN+=fanTurn(e,up,n0)
      // The dry season still leaves a film across the surveyed rock
      // at E57. Retain a few centimetres until it clears that high
      // point, then draw down to the same launch and flight curve.
      if(shoulder&&low&&j<lead)y+=.191*smooth(e,53.82,55.96)*(1-smooth(e,57.03,57.89))
      if(laneWeight&&up<1){
        const away=smooth(ahead,.048,1.09)
        const t=laneWeight*smooth(up,.008,.45)
        y=lerp(y,chuteFlow(n0,e,stage,top,ahead),t)
        flowN-=.357*t*away*smooth(n0,-7.47,-4.47)
        if(n0< -10.29){
          // The grass turns sharply south before the last low notch.
          // Carry the edge into the bend, keeping the upstream seam and
          // the launch position fixed. Submerge the bank-side seam.
          const bend=t*smooth(ahead,.05,.92)*Math.exp(-(((e+.081)/.761)**2))
          flowN-=.904*bend*smooth(-n0,low?10.642:10.29,10.88)
          y-=(high?.67:low?.22:.39)*bend*smooth(-n0,10.696,10.88)
        }
      }
      if(spurArc){
        if(j<=lead)flowN-=spurArc.seat*smooth(up,.69,1)
        else flowN=n0+spurArc.north(s,fan)+(1-.917*wing)*ripple
      }
      if(wash&&j<lead){
        // Backwater rises before the ridge, with less pressure over
        // the flutes. Match the upstream seam and each free launch.
        y+=wash.shelf*smooth(up,.04,.43)*(1-smooth(up,.91,1))
      }
      if(step&&j<=lead){
        const [north,level,amount]=upperPoint(n0,e,up,stage)
        flowN=lerp(n,north,amount)
        y=lerp(y,level,amount)
      }
      // At summer low water the two shallow slots across the pale
      // slab dry out. Keep the upstream joins outside the drawdown.
      if(lip===upper&&j<=lead&&n0> -1.13&&n0<4.87){
        const cover=smooth(n0,-1.13,.07)*(1-smooth(n0,4.08,4.87))
        flowN+=followFlutes(e,n0,up)
        if(low)y-=.46*cover*smooth(up,.006,.16)
        // At high water the branch on the south side is fed by a shallow
        // rise around the low spot in the ridge, upstream of the lip.
        if(high){
          const pool=Math.exp(-(((e-1.61)/.693)**2+((flowN+.236)/.42)**2))
          y+=.117*pool*smooth(up,.21,.53)*(1-smooth(up,.895,1))
        }
      }
      // Integrate dt/dx across the last few metres. Its value at the edge
      // is exactly 1/exitSpeed, continuous with the airborne stream.
      const slip=(1/exitSpeed-1/speed)*Math.exp(-remaining/.49)
      // A film creeps over a shallow lip before accelerating. Integrate
      // the slowdown rather than multiplying its local derivative by the
      // entire approach distance, which folds its texture back upstream.
      const approach=remaining*(1+.38*(1-up))/speed
      const decay=shoulder?.66:.19
      const delay=(small||shoulder)?decay*(1/exitSpeed-1/speed)*(1-Math.exp(-remaining/decay)):remaining*slip
      const time=s*span-approach-delay
      let rise=0
      if(channel&&j>0&&j<=lead){
        // The wide ridge upstream of an emerging tooth is dark and smooth.
        // Shallow flanks and crossed wakes are where the whitecaps break.
        const step=(x,z)=>1-smooth(y-bed.elevation(x,z),-.17,.84)
        const near=step(e,flowN),left=step(e-.09,flowN-.39),right=step(e-.09,flowN+.39)
        const obstruction=.61*step(e+.38,flowN)+.39*step(e+.77,flowN)
        const wake=.59*step(e-.38,flowN)+.41*step(e-.96,flowN)
        const pressure=obstruction*(1-.58*near)*smooth(up,.08,.38)
        const shear=Math.abs(left-right)
        let boil=Math.min(1,.73*shear+.37*near+.51*wake)
        if(lip===upper){
          // The drone image resolves two short, aerated tongues across
          // the rock apron. The deeper southern lanes remain dark green.
          const jet=Math.exp(-(((n+3.76-.14*remaining)/1.37)**2))
                   +Math.exp(-(((n-6.14+.18*remaining)/1.06)**2))
          boil=clamp(.57*boil+.65*jet*(.86+.18*wake),0,1)
        }
        rise=shoulder?0:head*pressure*smooth(remaining,.04,.67)
        if(laneWeight){
          const clear=laneWeight*(low?.84:high?.17:.48)*smooth(up,.0,.31)
          rise*=1-.84*clear
          boil*=1.-.73*clear
        }
        breaker.setXY(id,pressure,boil)
        // Eject small groups on the downstream side of each breaking
        // wave. Their birth elevation follows the wave at launch time.
        if(active&&!shoulder&&up>.36&&boil>.43&&near<.92&&splash()<.23*boil){
          const east=speed*(.48+.55*splash()),north=.51*(left-right)+1.06*(splash()-.5)
          const lift=.64+1.53*splash()**1.42
          droplets.push([-e,y+rise,flowN,-east,0,north,splash(),splash(),lift,time])
        }
      }else if(channel&&s>0&&time<.44){
        const at=i*columns+lead
        const trail=1-smooth(time,0,.44)
        breaker.setXY(id,breaker.getX(at)*trail,breaker.getY(at)*trail)
      }
      if(bench){
        // The narrow wake enters the sill farther downstream. Offset
        // the two rollers and let their tails meet as they spill over.
        const wash=.44+.34*Math.exp(-(((n0+.36)/1.24)**2))+.59*smooth(n0,.51,3.19)
        const surge=benchRoller(e,n)*(1-smooth(s,.0,.23))
        rise+=.14*surge
        breaker.setXY(id,.0,Math.min(1,wash*(1-smooth(s,.16,.76))+.46*surge))
      }
      if(parcel)breaker.setXY(id,parcel[5],parcel[4])
      const underRock=lip===lower?smooth(n0,14.46,15.21)*smooth(up,.055,.49):0
      let bury=active?0:.79*drawdown*smooth(up,.68,1)+underRock
      if(tip&&!active&&low){
        // Most of the approach remains a single shallow stream. Pull
        // the inactive lanes under the rock only in the final handspan.
        const seal=smooth(n0,-10.96,-10.58)*(1-smooth(n0,-9.64,-9.47))
        bury=lerp(bury,.565*drawdown*(1-smooth(ahead,.0,.134)),seal)
      }
      if(lip===lower&&!active&&n0<armStart){
        const distance=n0<spillStart?spillStart-n0:Math.min(n0-spillEnd,armStart-n0)
        const slack=n0>spillEnd?.193*smooth(e,54.17,55.6)*(1-smooth(e,56.03,58.1)):0
        const edge=smooth(distance,0,.32+slack)*smooth(up,.0,.14)
        bury+=edge*Math.max(0,y+rise-bury-ground.elevation(e,n)+.52)
        if(n0<spillStart)bury+=.94*edge
      }
      if(bench&&!active){
        // The incoming rapid still needs a wet landing even when the
        // outside edge of the bench is dry. Roll it under the raised rim
        // only after the most downstream point on the receiving shelf.
        bury=.67*smooth(up,.781,.934)
      }
      if(lip===lower&&!active&&n0>fanEnd){
        const distance=Math.min(...spans.map(([a,b])=>Math.min(Math.abs(a-n0),Math.abs(b-n0))))
        // On the north approach a parallel row of dry lanes used
        // to pull a vertical wall out of the middle of the pool.
        // Let the surface sink just inside the observed line of rock.
        const shore=smooth(n0,7.81,8.74)*(1-smooth(n0,10.45,10.97))
        const edge=lerp(smooth(up,.23,.64),smooth(up,.461,.668),shore)
        if(fissure)bury*=1-smooth(remaining,0,.94)
        else bury+=.77*edge*smooth(distance,.01,.51)
      }
      position.setXYZ(id,-e,y-bury+rise,flowN)
      // A continuous high-water span includes several arms. Retain
      // only a thin margin of torn water at the first of those arms.
      const rimWidth=spurArc?spurArc.width(up,width):width
      flow.setXYZ(id,rimWidth,s,power)
      uv.setXY(id,time,n0)
      // Mark the film over the high crown for a translucent pass.
      const skin=shoulder&&j>=turnRow&&j<=lead
      feed.setXYZW(id,channel?smooth(up,.08,.67):1,vx,vy,small?-.26:skin?-.08:parcel?2:rapid)
    }
    if(tip&&active&&low&&n0< -9.53)
      scatterNotch(droplets,position,uv,i*columns+lead,release,n0< -10.3,plungeLevel(stage))
  }
  for(let i=0;i<slices;i++){
    const a=i*columns,b=a+columns
    // Only the exact same coarse end vertices are used at the junction.
    // A fan then introduces the finer rows across the rapids.
    const refinement=i<1.5*extra?base*3:base
    const offset=i%refinement,l=a-offset*columns,r=l+columns*refinement
    // Above the lip the two grooves are separated by dry basalt.
    if(small&&uv.getY(a)<northernGroove&&uv.getY(b)>northernGroove){
      for(let j=lead;j<columns-1;j++){
        const q=a+j,d=b+j
        indices.push(q,q+1,d,d,q+1,d+1)
      }
      continue
    }
    if(!channel)indices.push(a,a+1,b,b,a+1,b+1)
    else{
      if(offset===refinement/2)indices.push(l,a+1,r)
      indices.push(offset<refinement/2?l:r,a+1,b+1)
    }
    // Only the narrow wetted arm follows the turn over the shoulder.
    // End its dry neighbours inside the crest, before the stream bends.
    const gap=lip===lower&&uv.getY(a)>armStart-.15&&uv.getY(a)<armEnd+.28
    // The approaches to the south chute end within the long dividing
    // rock. Drawing their dry sides all the way to the rim leaves a
    // wedge visible edge-on as a false vertical jet.
    const divider=lip===lower&&uv.getY(a)>spillEnd-spacing0&&uv.getY(a)<armStart
    const hidden=lip===lower&&uv.getY(a)>fanEnd-spacing0
    // At the north return the water runs against the sloping top
    // of a long ledge. Carry its skirts to the buried ends of their
    // lanes. Stopping at turnRow exposed an edge three metres early.
    const bank=hidden&&uv.getY(a)>8.53
    const end=wet[i]&&wet[i+1]?columns-1:bank?lead:gap||divider||hidden?turnRow:lead
    for(let j=1;j<end;j++){
      const q=a+j,d=b+j
      indices.push(q,q+1,d,d,q+1,d+1)
    }
  }
  g.setAttribute('position',position);g.setAttribute('uv',uv)
  g.setAttribute('flow',flow);g.setAttribute('inlet',feed)
  g.setAttribute('breaker',breaker)
  g.setIndex(indices);g.computeVertexNormals()
  // Follow the *combined* streamlines on the underside too. Independent
  // rear faces for overlapping tributaries cast stray strips across a
  // side view. The thickness now follows the same launch clock and falls
  // with speed as the stream stretches. Reuse every other sample below.
  const layers=[g]
  if(small)return layers // The stone is the rear surface of the thin film.
  for(let i=0;i<=slices;i++){
    if(!wet[i])continue
    const first=i
    while(i<slices&&wet[i+1])i++
    const rows=i-first
    if(!rows)continue
    // The three short runs have a stepped rock bed, like the wet rib.
    if(lip===lower&&uv.getY(first*columns)<0)continue
    layers.push(ribbon(air,Math.ceil(rows/2),(s,t)=>{
      const start=(first+Math.round(rows*t))*columns+lead
      const k=start+Math.round(s*air)
      const n=uv.getY(k),time=uv.getX(k),power=flow.getZ(k)
      const east=(position.getX(start)-position.getX(start+air))/uv.getX(start+air)
      const down=9.81*time,speed=Math.hypot(east,down)
      // Taper the thin sides of the lower tongues to the front surface.
      // A constant gap reveals a second hanging sheet when seen obliquely.
      const margin=1-.96*smooth(Math.abs(flow.getX(k)),.42,.98)
      // At high water the back of the south sheet lies against the
      // basalt tooth. Taper the hidden layer until it clears the face.
      const tooth=lip===upper&&high?smooth(n,-9.19,-8.83)*(1-smooth(n,-7.94,-7.58))*(1-smooth(s,.34,.61)):0
      const slot=lip===upper?smooth(n,-1.86,-1.52)*(1-smooth(n,-1.26,-.95)):0
      const thin=lip===upper&&n< -3.37?(low?.26:high?.59:.47):1.-slot*(high?.24:.63)
      const film=lip===upper&&low&&n< -9.53?.46+.37*smooth(s,.16,.359):1
      const spill=lip===upper&&high&&n>=-.92&&n<=5.03?.27+.58*smooth(s,.14,.54):1
      const depth=spill*film*thin*(1-.65*tooth)*margin*(.23+.19*power+.076*Math.cos(n*3.7))
      // Along a slow launch the lower envelope must stay below the
      // local radius of curvature. Otherwise its normal flips upstream
      // and the rear face can swing back through the projecting bed.
      const short=bench||(lip===lower&&n<6.57)||(lip===upper&&stage===1&&n>.31&&n<1.19)
      const limit=short?Math.min(.154,.46*east*east/9.81):
        lip===lower&&n>8.8?.61*east*east/9.81:Infinity
      const thickness=Math.min(depth,limit)*Math.sqrt(east/speed)
      const e=-position.getX(k)-thickness*down/speed
      const y=position.getY(k)-thickness*east/speed
      return [e,position.getZ(k),y,time,n,flow.getX(k),s,power*.81,0,-1]
    },true))
  }
  return layers
}

// Water leaving the bottom of the northern jet has much less speed
// than the aerated top. In an oblique view the thin, broken veil behind
// the main arc shows the face of the rock between the falling fingers.
function undercurrent(stage){
  return ribbon(53,61,(s,v)=>{
    const lane=lerp(5.54,6.84,v)
    const head=outletHead(lane,stage)-.133
    const descent=head-10.71
    const duration=Math.sqrt((descent+.005)/4.905)
    const water=.57+.46*v+.22*stage+.086*Math.sin(9.13*v)
    const pull=s*(.096+1.86*v+.19*Math.sin(14.63*v))
    const e=outletRim(lane)+.007+pull+.197*s*s*stage
    const n=lane+s*(.49*(v-.5)+.086*Math.sin(23.*v))
    return [e,n,head-descent*s*s,s*duration,lane,2*v-1,s,water,.193]
  },true)
}

// Only a thin film crosses the crest between the two faster arms.
// The geometry follows sections of the projecting tooth, including its
// overhang. Detach parcels when the stone falls away beneath them.
function weep(sections,drops,stage,rain){
  const lead=31,air=61,pool=plungeLevel(stage),g=9.81
  const rand=random(761934)
  const paths=sections.map(({north,face,shelf},k)=>{
    const [x,n,top]=face.at(-1),across=k/(sections.length-1)
    const side=2*across-1,rate=.36+.51*across+.089*Math.sin(13.51*north)
    const head=.022+.029*rate
    const path=[]
    for(let j=lead;j>0;j--){
      const [e,v,y]=shelf[j]
      const t=j/lead
      const height=y+head*.48-.19*T.MathUtils.smoothstep(t,.56,1)
      path.push([e,v,height,-Math.hypot(x-e,n-v)/1.38,north,side,0,rate,.16])
    }
    const lift=.31,duration=(Math.sqrt(lift*lift+2*g*(top+head-pool+.22))-lift)/g
    let wall=face.length-2,e=x,ve=.53+.54*rate
    for(let j=0;j<=air;j++){
      const step=j/air,t=step*duration,z=top+head-lift*t-.5*g*t*t
      while(wall>0&&face[wall][2]>z)wall--
      const a=face[wall],b=face[wall+1]
      const ratio=clamp((z-a[2])/Math.max(.002,b[2]-a[2]),0,1)
      const front=lerp(a[0],b[0],ratio)+.042
      if(j)e+=ve*duration/air
      if(e<front){
        ve=Math.min(1.49,ve+.26*(front-e)*air/duration)
        e=front
      }
      const v=n+(.18*side+.027*Math.cos(7.21*north))*t
      path.push([e,v,z,t,north,side,step,rate,.16])
    }
    // The strands hit the water before the submerged final row.
    // Keep the wetting flux separate from the bulk flow. As a thin
    // film disintegrates it disturbs the surface but not the deep eddy.
    const [end,v]=path.at(-1)
    const hit=(Math.sqrt(lift*lift+2*g*(top+head-pool))-lift)/g
    const row=lead+hit*air/duration
    const a=path[Math.floor(row)],b=path[Math.ceil(row)]
    const slip=row%1
    const early=1-T.MathUtils.smoothstep(north,-9.48,-9.27)
    const trickle=1-T.MathUtils.smoothstep(Math.abs(north+9.376),.043,.101)
    const load=stage===0?.34*early+.43*trickle:stage===1?.93:1.27
    const mass=load*rate/(sections.length-1)
    if(mass)rain.push([lerp(a[0],b[0],slip),lerp(a[1],b[1],slip),mass])
    const count=stage===0?(across<.27?5:0):stage===1?11:16
    for(let i=0;i<count;i++)drops.push([-x,top+head,n,x-end-.43*(rand()-.39),top+head-pool,
      v-n+.46*(rand()-.5),rand(),rand(),0,.004+.017*rand()])
    return path
  })
  return ribbon(lead+air,paths.length-1,(u,v)=>paths[Math.round(v*(paths.length-1))][Math.round(u*(lead+air))],true)
}

// The narrow outlet can dry up while the adjacent clasts are still
// wet from the main boil. At low flow only the north shoulders wash.
function washApron(surface,surfaces,plumes,stage){
  const randomDrop=random(728341)
  const contacts=[11,40,69][stage]
  for(let i=0;i<contacts;i++){
    const e=8.09+1.11*randomDrop(),n=4.55+1.18*(e-8.1)+.41*(randomDrop()-.5)
    const y=surface(e,n)
    if(y>10.91&&y<11.21)plumes.push([-e,y+.021,n,randomDrop(),randomDrop(),randomDrop(),.51])
  }
  // Sample strikeSurface at exact lattice sites. A bilinear blend
  // between a sloping face and the pool can pull water inside a ledge.
  const rows=[52,68,74][stage],head=[147,148,150][stage]
  surfaces.push(ribbon(rows,88,(s,t)=>{
    const lane=Math.round(t*88)
    const e=4.14+(174+lane)/48,n=1.73+(head+lane-Math.round(s*rows))/48
    const time=.88+rows*s/(48*(1.58+.41*stage))
    return [e,n,surface(e,n)+.028,time,e,2*t-1,s,.54,1.42]
  },true))
}


// The thin thread meets an exposed block above the pool. Trace the first
// contact against the basalt triangles. Most of the flow carries its
// momentum over the south face. Only thin films escape past either rim.
function thread(surface,surfaces,droplets,plumes,stage){
  const g=9.81,water=plungeLevel(stage),randomDrop=random(16939)
  const count=24
  const lanes=Array.from({length:count+1},(_,i)=>{
    const side=2*i/count-1
    const [e,n,z]=notch(1,side)
    const vx=.89+.057*Math.sin(n*3.2),vn=.516-.066*side
    const path=t=>[e+vx*t,n+vn*t,z-.47*t-g*.5*t*t]
    const struck=t=>{
      const [x,y,h]=path(t)
      return h<surface(x,y)+.025
    }
    let at=.13
    while(at<1.37&&!struck(at))at+=.018
    let before=at-.018
    for(let j=0;j<8;j++){
      const mid=(at+before)*.5
      if(struck(mid))at=mid
      else before=mid
    }
    return {path,at,hit:path(at),side,n}
  })
  // Resolve the last few decimetres before the rock. At 12 m/s the
  // normal mesh interval would skip the entire change of direction.
  const approach=76,free=44,fine=3,fall=free+4*fine
  surfaces.push(ribbon(approach+fall,count,(s,t)=>{
    const lane=lanes[Math.round(t*count)]
    const j=Math.round(s*(approach+fall))-approach
    const along=1+j*1.47/approach
    const flight=(j<free?j:free+.25*(j-free))/(free+fine)
    const tau=j<0?(along-1)*2.36:(lane.at+.014)*flight
    let [e,n,z]=j<0?notch(along,lane.side):lane.path(tau)
    if(along<0)z-=.39*(along/.47)**4
    const phase=Math.max(0,tau/lane.at)
    const contact=T.MathUtils.smoothstep(phase,.76,1)
    return [e,n,z,tau,lane.n,lane.side*(1-.18*contact),phase,.75,.42+.41*contact]
  },true))
  for(let i=0;i<334;i++){
    const lane=lanes[Math.floor(randomDrop()*lanes.length)]
    const [x,y,z]=lane.path(0),[a,b,h]=lane.hit
    if(i<93)droplets.push([-x,z,y,x-a-randomDrop()*.31,z-h,b-y+.62*(randomDrop()-.5),randomDrop(),randomDrop(),-.47])
    else{
      // A negative jet.y encodes the upward speed after impact. The
      // incoming speed is about 11 m/s. The losing collision gives only
      // a small part of it back to spray travelling mostly downstream.
      const speed=1.4+2.74*randomDrop()
      const yaw=(randomDrop()-.65)*2.47
      const vy=.46+2.66*randomDrop()**1.78
      droplets.push([-a,h+.04,b,-speed*Math.cos(yaw),-vy,speed*Math.sin(yaw),randomDrop(),randomDrop()])
    }
    if(i<161)plumes.push([-a,h+.02,b,randomDrop(),randomDrop(),randomDrop(),.464])
  }
  // Partition the incoming width once. East and north are the residual
  // velocities after the collision. The weak outside fingers drain the
  // rock intermittently, without a fixed fan of prescribed landing points.
  // At ordinary flow the south face sheds a thin, diverging tongue,
  // visible even in the short exposure #76 and in #99/100. Leave the
  // incoming partition, discharge and number of spray samples alone.
  // The last three fields are the lateral velocity gradients and the
  // minimum downstream speed. Do not drag the outer tip back to the east.
  const south=stage===1?[-1,-.86,1.02,-1.32,.27,13,.83,.43,.19]:[-1,-.86,.81,-1.07,.27,13]
  const runs=[[-.86,.59,1.52,-.34,1,37],[.59,1,1.01,.68,.51,19],south]
  const length=64,dt=1/64
  for(const [course,[a,b,east,north,rate,width,de=.19,dn=.12+.39*rate,minEast=.61]] of runs.entries()){
    const track=[]
    for(let k=0;k<=width;k++){
      const t=k/width,side=2*t-1
      const phase=(1+lerp(a,b,t))*count*.5
      const l=Math.min(count-1,Math.floor(phase)),f=phase-l
      const lane=lanes[l],next=lanes[l+1]
      const [x,n,h]=lane.hit.map((v,i)=>lerp(v,next.hit[i],f))
      const across=lerp(lane.n,next.n,f)
      const baseE=east+de*side+.088*Math.cos(across*11.2)
      const baseN=north+dn*side
      const thickness=.019+.045*rate*(1-.53*side*side)
      let e=x,v=n,y=h+thickness,ve=baseE,vn=baseN,vy=.43*rate
      const age=lerp(lane.at,next.at,f)
      const strip=[]
      for(let i=0;i<=166;i++){
        const elapsed=dt*i,span=Math.min(1,elapsed)
        const gap=Math.max(0,y-surface(e,v)-thickness)
        strip.push([e,v,y,age+elapsed,across+side*span*.21,side,span,rate,.95,course+1,
          .019+span*.086+.22*Math.min(.52,gap)])
        if(y<=water-.16){
          for(let j=0;j<3*rate;j++)plumes.push([-e,water+.052,v,randomDrop(),randomDrop(),randomDrop(),.54])
          break
        }
        e+=ve*dt;v+=vn*dt
        y+=(vy-.5*dt*g)*dt;vy-=g*dt
        const floor=surface(e,v)
        if(floor<=water+.002||y>floor+thickness)continue
        // Project onto the local tangent of the wet rock. Bound the impulse
        // at vertical steps and damp lateral velocity to keep viscous films
        // together. Once clear of a step gravity acts without constraint.
        const gx=clamp((surface(e+.13,v)-surface(e-.13,v))/.26,-.9,.9)
        const gn=clamp((surface(e,v+.13)-surface(e,v-.13))/.26,-.9,.9)
        const slope=ve*gx+vn*gn
        const impulse=clamp((slope-vy)/(1+gx*gx+gn*gn),0,.54)
        ve=Math.max(minEast,lerp(ve-.43*gx*impulse,baseE,.065))
        vn=lerp(vn-.45*gn*impulse,baseN,.069)
        vy=clamp(slope,-2.1,.26);y=floor+thickness
      }
      track.push(strip)
      if(k%3===1){
        const [e0,v0,y0]=strip[Math.floor(strip.length*.58)]
        const [end,v1]=strip.at(-1)
        for(let j=0;j<8*rate;j++)droplets.push([-e0,y0,v0,e0-end-.29*randomDrop(),Math.max(.13,y0-water),
          v1-v0+.34*(randomDrop()-.5),randomDrop(),randomDrop()*.67])
      }
    }
    // Interpolate neighbouring samples at equal elapsed time. Rescaling
    // lanes individually to end at the waterline would turn every chip
    // in the rock into a stretched triangular fold across the entire jet.
    const end=Math.max(...track.map(line=>line.length))-1
    const field=track.map(line=>Array.from({length:length+1},(_,j)=>{
      const p=j*end/length,last=line.length-1
      const i=Math.min(last-1,Math.floor(p)),f=Math.min(1,p-i)
      const point=line[i].map((v,key)=>lerp(v,line[i+1][key],f))
      point[3]+=dt*Math.max(0,p-last)
      return point
    }))
    surfaces.push(ribbon(length,width,(s,t)=>{
      const k=Math.round(t*width),index=Math.round(s*length)
      const point=field[k][index].slice()
      if(!index)return point
      const bend=[0,0,0]
      for(let j=-3;j<=3;j++){
        const q=field[clamp(k+j,0,width)][index],w=(4-Math.abs(j))/16
        for(let i=0;i<3;i++)bend[i]+=q[i]*w
      }
      for(let i=0;i<3;i++)point[i]=lerp(point[i],bend[i],.94)
      return point
    },true))
  }
  // Keep the 40 samples and 34 emitted plumes of the earlier clast
  // out of the random stream used by the following impact ring.
  for(let i=0;i<40*2+34*3;i++)randomDrop()
  // The incoming sheet stops on the crown. Part of the flow spreads
  // to either side before it drains into the three grooves. Short
  // arcs rise out of this ring, then fall back onto its shoulders.
  const center=lanes[count/2]
  const [originE,originN]=center.hit
  for(let i=0;i<146;i++){
    const angle=randomDrop()*2*Math.PI,speed=1.21+2.01*randomDrop()
    const dx=Math.cos(angle),dn=Math.sin(angle)
    const e=originE+.091*dx,n=originN+.127*dn
    const lift=.38+1.16*randomDrop()
    droplets.push([-e,surface(e,n)+.124,n,-dx*speed-.56,-lift,dn*speed-.24,
      randomDrop(),randomDrop(),0,.003+.013*randomDrop()**1.5])
  }
  const spokes=54
  const fan=Array.from({length:spokes+1},(_,i)=>{
    const angle=i*2*Math.PI/spokes,dx=Math.cos(angle),dn=Math.sin(angle)
    const speed=2.57+.81*dx-.54*dn+.36*Math.sin(3*angle)
    const east=dx*speed,north=dn*(speed+.84)
    // The pressure-driven film ends as the crown rolls away. The
    // separate trajectories above carry runoff down the steeper faces.
    let end=0
    for(let t=.006;t<.182;t+=.006){
      if(surface(originE+east*t,originN+north*t)<center.hit[2]-.32)break
      end=t
    }
    return {east,north,end,dx}
  })
  surfaces.push(ribbon(15,spokes,(s,t)=>{
    const {east,north,end,dx}=fan[Math.round(t*spokes)]
    const travel=lerp(.003,end,s)
    const e=originE+east*travel,n=originN+north*travel
    const height=.021+.101*(1-s)**2+.055*Math.sin(Math.PI*s)
    return [e,n,surface(e,n)+height,center.at+travel,n,dx,s,.75,1.2]
  },true))
}


// Air entrained on hitting the pool is carried downstream until the
// bubbles escape. Solve steady advection / loss on the actual (curved,
// nonuniform) water grid, once at creation. UV.x holds the mean
// concentration. Surface foam can roll back over the outflow.
function entrain(pool,bed,landings,lowerPool=false,rain=[],stage=1){
  const {position:p,flow,uv,normal}=pool.attributes
  // The animated normal is reconstructed per fragment. As for the
  // horizon above the bridge, reuse its three slots here to carry
  // the displacement from the wet impact line and its local strength.
  if(lowerPool)normal.array.fill(0)
  const stride=pool.parameters.widthSegments+1
  const size=p.count
  const concentration=new Float32Array(size)
  const path=[]
  const smooth=T.MathUtils.smoothstep
  // One-metre strips limit the Gaussian sum to the nearby landings.
  const start=lowerPool?-6:-16,west=lowerPool?53:0
  const strips=Array.from({length:28},(_,i)=>landings.filter(([,n])=>
    Math.abs(i+start+.5-n)<(!lowerPool&&(n>4.1||n< -10.41)?4.11:2.37)))
  // In the upper eddy the surfacing bubbles rotate with the whole
  // column. Under the lower falls the surface return rides over the
  // outflow. Keep that motion out of the deep transport solve.
  for(let k=stride+1;k<size-stride-1;k++){
    const x=-p.getX(k),n=p.getZ(k)
    if(x>west+32||x<west||n<start||n>=start+28||k%stride===0||k%stride===stride-1)continue
    const depth=p.getY(k)-bed.elevation(x,n)
    if(depth<-.03)continue
    const qx=x-12.68,qn=n-1.32
    const eddy=lowerPool?0:.18*Math.exp(-.037*(qx*qx+qn*qn))
    const wet=smooth(depth,-.12,.52)
    // Carry the spread of the southern splash independently of the
    // momentum transported into the deep eddy. Only the lower eddy
    // uses a positive normal.y for a surface return.
    let hit=0,dx=0,dn=0
    let rate=0,momentum=0,side=0,along=0,across=0,returning=0
    if(x<west+15){
      // Integrate the known discharge and horizontal momentum across
      // every entering streamline. The impact is elongated downrange.
      for(const [e,z,east,north,flux,wing] of strips[Math.floor(n)-start]){
        const dz=n-z
        const narrow=!lowerPool&&z>4.1
        if(Math.abs(dz)>(wing||narrow?3.55:1.86))continue
        const d=x-e
        if(wing){
          const a=flux*wing*Math.exp(-.835*d*d-.89*dz*dz)
          hit+=a
          dx+=a*d
          dn+=a*dz
        }
        // The faster outer lanes of the isolated northern fall carry
        // their air downrange into the recirculation east of the spray.
        const reach=narrow?smooth(east,.6,3.4)*smooth(d,-.4,1.46):0
        // After striking the pool the fan spreads south around the
        // outcrop as well as downrange. Only the upper arm widens.
        const drift=dz-reach*(.17*north-.21)*d
        const r=lowerPool?d*d*.57+dz*dz*1.52:narrow?
          d*d*lerp(.46,.062,reach)+drift*drift*lerp(.88,.337,reach):d*d*.71+dz*dz*1.97
        if(lowerPool){
          // A low, fast tongue on the short shelf carries its air
          // farther out. The steeper jet boils up near the cliff.
          const spreading=d<0?1.15:.209+.119*smooth(z,6.38,8.76)
          const air=flux*Math.exp(-spreading*d*d-1.41*dz*dz)
          along+=air*d
          across+=air*dz
          returning+=air
        }
        if(r>6.7)continue
        const weight=flux*Math.exp(-r)
        rate+=weight
        momentum+=east*weight
        side+=north*weight
      }
    }
    let east=flow.getX(k),north=flow.getY(k)
    if(rate>.0001){
      // The large vertical component splashes upward. Part of the
      // horizontal component carries through, before joining the bend.
      const through=wet*rate/(.54+rate)
      east=lerp(east,.81*momentum/rate,through)
      north=lerp(north,.81*side/rate,through)
      // Broad fans reach the edge of the pool. Give their scattered
      // landings a local crown and a wake, even outside the main boil.
      const crown=wet*smooth(rate,.036,.43)
      const depthScale=!lowerPool?.85+.39*smooth(n,3.63,5.):.85
      flow.setXYZ(k,east,north,Math.max(flow.getZ(k),depthScale*crown))
    }
    if(!lowerPool&&x<9&&n< -6){
      // A tiny secondary jet can disappear in the main discharge.
      // Keep its actual contact on the wet face visible in the foam.
      normal.setXYZ(k,0,0,0)
      if(n> -10.8&&n< -6.25&&x>2.37&&x<6.33){
        for(const [e,z,flux] of rain){
          const a=.268*flux*Math.exp(-9.19*(x-e)**2-11.61*(n-z)**2)
          hit+=a
          dx+=a*(x-e)
          dn+=a*(n-z)
        }
      }
    }
    if(hit>1e-6&&x>1.1&&x<8.7&&n< -6.11){
      dx/=hit
      const dz=dn/hit
      const boil=wet*(1-Math.exp(-13.4*hit))
      normal.setXYZ(k,dx,-boil,dz)
      const out=1.32*boil/Math.sqrt(.18+dx*dx+dz*dz)
      east+=out*dx
      north+=out*dz
      flow.setXYZ(k,east,north,Math.max(flow.getZ(k),.44*boil))
    }
    if(lowerPool&&stage===2&&x>62&&x<77){
      // The broad southern apron carries bubbles much farther into
      // the basin than the steep northern jet in #137. Accelerate
      // the outflow in both the deep transport and the visible drift.
      // The outer fork feeds a smaller current past the dark headland.
      // Shear turns it towards the north gravel bar before it decays.
      const reach=smooth(x,62,67)*(1-smooth(x,71.5,77))
      const spine=5.52+.059*(x-67)**2
      const corridor=.83*Math.exp(-(((n-spine)/4.41)**2))
        +.242*Math.exp(-(((n-10.9)/3.16)**2))
      const push=wet*reach*corridor
      const outer=12.58+.196*(x-63)
      const branch=wet*reach*.62*Math.exp(-(((n-outer)/2.56)**2))
      east+=push+branch
      north+=.078*(x-67)*push+.33*branch
    }
    const vx=(east+qn*eddy)*wet,vn=(north-qx*eddy)*wet
    if(returning>.0001){
      const dx=along/returning,dz=across/returning
      const boil=wet*(1-smooth(x,66.85,68))*(1-Math.exp(-1.76*returning))
      normal.setXYZ(k,dx,boil,dz)
      // The surface current diverges from the impact, then carries
      // the air towards the centre of the recirculating pool.
      const spread=1.23*boil/Math.sqrt(.24+dx*dx+dz*dz)
      east+=dx*spread
      north+=1.34*dz*spread
      const low=Math.sqrt(boil)*(1-smooth(n,5.74,7.33))
      north+=1.93*smooth(dx,1.99,2.99)*low
      east+=.71*smooth(dx,1.41,3.06)*low
      north-=1.78*boil*smooth(dx,.25,1.13)*smooth(n,10.11,11.18)
      east-=.82*boil*smooth(dx,.31,1.11)*smooth(n,10.21,11.27)
    }
    if(lowerPool){
      // The thin sheet by the spur bends back towards the short jet.
      const lee=smooth(n,6.69,8.12)*(1-smooth(n,9.61,11.16))*Math.exp(-(((x-62.72)/1.99)**2))*wet
      north-=1.53*lee
      east-=.37*lee
      // The outside of the wake turns back along the east shore.
      const returnFlow=smooth(x,65.02,66.9)*(1-smooth(x,68.1,71))
      north+=.49*wet*returnFlow*smooth(n,9.71,11.57)*(1-smooth(n,12.37,14.98))
      flow.setXY(k,east,north)
    }
    const a=.5*(p.getX(k-1)-p.getX(k+1)), b=.5*(p.getZ(k+1)-p.getZ(k-1))
    const c=.5*(p.getX(k-stride)-p.getX(k+stride)), d=.5*(p.getZ(k+stride)-p.getZ(k-stride))
    const det=a*d-b*c
    if(Math.abs(det)<1e-5)continue
    const u=(d*vx-c*vn)/det,v=(a*vn-b*vx)/det
    // Time scale in seconds. Faster collapse at the wet perimeter
    // keeps bubbles out of the sheltered back side of a rock.
    const release=(lowerPool?.168:.158)+.94*(1-wet)+.27*smooth(x-west,19,32)
    const source=rate*(lowerPool?4.37:3.7)*wet
    const sum=1/(Math.abs(u)+Math.abs(v)+release+source)
    path.push([k,k-Math.sign(u),k-stride*Math.sign(v),Math.abs(u)*sum,Math.abs(v)*sum,source*sum])
  }
  // Alternate sweep direction so backflows converge along with the
  // main current. Dry vertices remain a zero-concentration boundary.
  for(let pass=0;pass<8;pass++){
    for(let i=0;i<path.length;i++){
      const [k,a,b,wa,wb,source]=path[pass%2?path.length-1-i:i]
      concentration[k]=source+wa*concentration[a]+wb*concentration[b]
    }
  }
  for(const [k] of path)uv.setX(k,concentration[k])
}


// Refine twice around the boulder at the upper pool. One split
// resolves the broader rollers at the lower impacts. Split common
// edges in the adjoining faces too, preserving a closed surface.
function resolveImpact(pool,lower=false){
  const {position:p}=pool.attributes
  const near=[],points=[],faces=[],edges=new Map()
  for(let i=0;i<p.count;i++){
    const hit=lower?p.getX(i)< -60&&pool.attributes.normal.getY(i)>.082:
      p.getY(i)<11&&(Math.abs(p.getX(i)+7.63)<3.37&&Math.abs(p.getZ(i)-5.34)<3.37||
        p.getY(i)>9&&p.getX(i)<-1.6&&p.getX(i)>-7.66&&p.getZ(i)<-6&&p.getZ(i)>-16&&
        (pool.attributes.normal.getY(i)<-.022||p.getZ(i)>-9.86))
    near.push(hit)
  }
  function midpoint(a,b){
    const key=Math.min(a,b)+','+Math.max(a,b)
    if(!edges.has(key)){
      edges.set(key,near.length)
      near.push(true)
      points.push([a,b])
    }
    return edges.get(key)
  }
  function refine(a,b,c,depth){
    if(!depth||near[a]+near[b]+near[c]<2){
      faces.push(a,b,c)
      return
    }
    // Inside the patch, split all three edges. At its perimeter only
    // bisect the shared edge, leaving the outer coarse grid intact.
    if(!near[a])[a,b,c]=[b,c,a]
    else if(!near[b])[a,b,c]=[c,a,b]
    const x=midpoint(a,b)
    if(!near[c]){
      refine(a,x,c,depth-1)
      refine(x,b,c,depth-1)
      return
    }
    const y=midpoint(b,c),z=midpoint(c,a)
    refine(a,x,z,depth-1)
    refine(x,b,y,depth-1)
    refine(z,y,c,depth-1)
    refine(x,y,z,depth-1)
  }
  const indices=pool.index.array
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(near[a]+near[b]+near[c]<2)continue
    refine(a,b,c,lower?1:2)
    // Keep one child in its parent's slot, append all other triangles.
    indices[i+2]=faces.pop()
    indices[i+1]=faces.pop()
    indices[i]=faces.pop()
  }
  const dense=new Uint32Array(indices.length+faces.length)
  dense.set(indices)
  dense.set(faces,indices.length)
  pool.setIndex(new T.BufferAttribute(dense,1))
  for(const [name,attr] of Object.entries(pool.attributes)){
    const {itemSize:size,array}=attr
    const data=new Float32Array(near.length*size)
    data.set(array)
    let i=array.length
    for(const [a,b] of points)for(let k=0;k<size;k++)data[i++]=.5*(data[a*size+k]+data[b*size+k])
    pool.setAttribute(name,new T.BufferAttribute(data,size))
  }
}

function streambed(bed,pour,ground,low,high,rain,bursts){
  const stage=low?0:high?2:1
  const change=low?-.084:high?.123:0
  const surfaces=headwaterSurface(ribbon,ground,bankSteps)
  const landings=[],plunges=[]
  const smooth=T.MathUtils.smoothstep
  const bell=(a,r)=>Math.exp(-((a/r)**2))
  // The near side of the upper peninsula steers the current. A mesh can
  // extend beneath a bank, but submerged grid lanes do not add discharge.
  const island=shores.inside[0]
  const nearBank=island.slice(0,island.findIndex((v,i)=>i>0&&v[0]<island[i-1][0]))
  function passage(e){
    const side=shore(e,shores.south),upper=shore(e,shores.north)
    const bend=smooth(e,13,20.4)*(1-smooth(e,38.7,44.9))
    const edge=lerp(upper,shore(e,nearBank),bend)
    return [.5*(edge+side),.5*(edge-side)]
  }
  // Back currents turn behind the small gravel bars, off the middle
  // island and in the sheltered lower pool. Radii are in local metres.
  const eddies=[[10.97,-7.83,2.72,1.53,.67],[16.81,-8.11,2.87,1.76,-.84],
    [30.29,-8.56,2.68,1.24,.76],[37.73,-5.93,2.38,1.85,-.66],
    [46.3,.29,2.89,2.3,.68],[67.8,16.4,3.26,2.65,-.29],[72.64,4.9,4.26,1.81,.17]]
  // Oblique steps at the aerated ribs visible in the aerial survey.
  // The last columns give the cross-stream slope, width and relative rise.
  const ribs=[[19.91,-8.33,-.54,1.31,.15],[25.87,-10.16,.39,1.76,.21],
    [36.31,-5.62,-.68,1.45,.27],[40.9,-2.56,.59,1.29,.44],
    [41.46,-.47,-.51,1.36,.51],[43.92,.89,.54,1.64,.57],
    [49.67,-2.14,-.44,2.14,.25],[53.21,-3.01,-.92,1.39,.31],
    [54.33,9.97,.45,1.66,.57]]
  function shallows(e,n,z,side,speed,lateral,rapid){
    // A reduced, steady shallow-water approximation. Sample the bed just
    // ahead and on either side to split around shoals and emerging stones.
    const t=1/Math.hypot(lateral,1)
    const h=z-bed.elevation(e,n)
    const right=z-bed.elevation(e+(.41-.57*lateral)*t,n+(.41*lateral+.57)*t)
    const left=z-bed.elevation(e+(.41+.57*lateral)*t,n+(.41*lateral-.57)*t)
    const ahead=z-bed.elevation(e+.72*t,n+.72*lateral*t)
    const wet=smooth(h,-.21,.42)
    const incline=clamp(h-ahead,-.85,.86)
    const deflect=clamp(right-left,-1,1)*(.16+.56*(1-smooth(ahead,.31,1.28)))
    const pinch=1-smooth(Math.max(h,.0),.23,1.39)
    const rate=speed*(.52+wet*.48)*(1+wet*pinch*.46)
    let east=t*rate*(1-deflect*lateral),north=t*rate*(lateral+deflect)
    if(e>9&&e<81){
      for(const [x,y,rx,ry,spin] of eddies){
        const a=(e-x)/rx,b=(n-y)/ry,r2=a*a+b*b
        if(r2>5.61)continue
        const twist=Math.exp(-r2)*wet
        east-=rx*b*spin*twist
        north+=ry*a*spin*twist
        rapid+=(e<55?.26:.038)*twist*smooth(r2,.01,.54)
      }
    }
    // Froude number estimates how readily a local rise in the bed forms
    // a standing wave. Keep the backflows darker than the steep riffles.
    const fast=Math.hypot(east,north)
    const froude=fast/Math.sqrt(9.81*Math.max(.18,h))
    const crest=wet*smooth(froude,.39,1.04)
    const uphill=smooth(incline,.05,.67)
    rapid=Math.min(1.07,rapid+(.26+.23*uphill)*crest+.14*wet*pinch*uphill*smooth(fast,.42,1.18))
    if(e>13&&e<49){
      // Between the gravel tongue and the rapids the water accelerates
      // over a deep bed. Only the isolated rising ledges break its surface.
      const smoothReach=smooth(e,13,17)*(1-smooth(e,36,45))
      rapid*=.78-.31*smoothReach
    }
    const apron=e<23?smooth(e,7.3,11.9)*(1-smooth(e,17.2,23.))*(1-smooth(n,-8.17,-4.89)):0
    z+=wet*(.074+.073*crest)*incline*(1.-.72*apron)
    if(e>15&&e<57&&wet>.01){
      let breaking=0
      for(const [x,y,lean,width,power] of ribs){
        if(Math.abs(e-x)>4||Math.abs(n-y)>2.6*width)continue
        const across=n-y,from=e-x-across*lean+.12*Math.cos(n*3.75)
        breaking+=power*bell(across,width)*bell(from,from>0?1.03:.52)
      }
      const wave=wet*breaking*(.46+.26*crest+.22*pinch+.19*uphill)
      z+=.34*wave
      rapid=Math.min(1.07,rapid+wave)
    }
    return [e,n,z,e,side,east,north,rapid]
  }
  for(let piece=0;piece<3;piece++){
    // The last reach is built after the curtains. Keep the broader
    // underlying boil centred on the discharge-weighted plunge.
    let jetE=0,jetN=0,volume=0
    if(piece===2){
      for(const [e,n,,,amount] of plunges){
        if(n<8)continue
        jetE+=e*amount;jetN+=n*amount;volume+=amount
      }
      if(volume){jetE/=volume;jetN/=volume}
    }
    const sample=(s,t,under=0)=>{
      // Bias vertices toward the standing waves upstream of each lip.
      if(piece<2)s=.34*s+.66*(1-(1-s)**1.78)
      else s=.42*s+.58*s**1.65 // Short waves in the lower basin.
      const side=t*2-1
      const start=piece===0?-63.7-side*10.45:piece===1?upper(lerp(-18.3,14.84,t)):lower(6+side*12)
      const end=piece===0?upper(rimLane(upper,t)):piece===1?lower(rimLane(lower,t)):107
      const e=lerp(start,end-(piece===2?0:approachLength),s)-under
      let [n,width,z]=profile(e)
      n+=side*(width+1.35)
      let rapid=0
      if(piece===0){
        const cross=smooth(s,0,.44)
        n=lerp(-25+s*(37+18*side),n,cross)
        n=lerp(n,lerp(-9.52,8.05,t),smooth(s,.91,1))
        z=lerp(21.17-s*1.75,z,cross)
        if(e< -17)[n,z]=approach(e,t,n,z)
        if(e>-6)z=lerp(19.78,19.49,clamp((e+6)/(end+6),0,1))
        const step=smooth(e,-12.8,-5.1)*(1-smooth(e,-3.67,-2.51))
        z+=step*(.209+.271*smooth(n,-6.11,-3.68))*(1.-smooth(n,-2.97,-.36))
        if(low){
          const island=smooth(n,-1.07,.0)*(1.-smooth(n,3.86,4.63))
          z-=.42*island*smooth(e,-2.96,-1.21)
        }
        const tongue=bell(n+3.82,2.65)+.97*bell(n-6.13,1.78)
        const channel=bell(n+4.28-.17*(e+6),1.47)+.86*bell(n-1.17-.32*(e+6),1.83)
        rapid=.39*bell(e-end-.38,5.47)*tongue+.27*bell(e+4.42,5.54)*channel
      }else if(piece===1){
        n=lerp(lerp(-18.3,14.84,t),n,smooth(s,0,.16))
        n=lerp(n,lowerFeed(t),smooth(s,.88,1))
        n+=Math.sign(side)*upperBank(e,side>0)*smooth(Math.abs(side),.64,1)
        if(e<17)z=10.86
        z+=reachRise(e,stage,false)
        // At ordinary discharge the south tongue splits a thin film
        // across the bar (#99, #100). Let the water lap between the
        // stone tips. Keep these grains in place when changing stage.
        if(!low&&!high&&e>7.4&&e<17.8&&n< -7.9){
          const wash=smooth(e,7.4,10.08)*(1-smooth(e,14.8,17.8))
          const pocket=smooth(n,-16.7,-13.9)*(1-smooth(n,-10.23,-7.9))
          z+=wash*pocket*(.022+.006*Math.sin(3.65*n+1.34*e)+.003*Math.sin(5.83*e-2.16*n))
        }
        if(e>47)z=lerp(9.5,8.96,clamp((e-47)/(end-47),0,1))
        // The dry island is nearly six metres long. Submerge the
        // crossing under its highest ridge, before either face becomes
        // visible downstream. The approach shares this same last row.
        // The same rock and grass shelf alternately emerges and
        // floods. Ease both changes to zero before either plunge pool.
        z+=change*smooth(e,26.84,32.3)*(1-smooth(e,48.9,50.95))
        const inner=n-.63*smooth(e,53.84,55.83)
        const island=smooth(inner,-1.98,-1.12)*(1-smooth(n,2.58,3.53))
        z-=2.42*island*smooth(e,49.63,52.37)
        const strike=.93*bell(n+4.11,3.42)+.89*bell(n-6.22,2.17)
        const tongue=bell(n-.96,4.41)+bell(n-12.46,3.7)
        const impact=lerp(3.25,3.84,smooth(n,.2,6.2))
        rapid=bell(e-upper(n)-impact,2.27)*strike+.43*bell(e-end-.62,4.81)*tongue
        // Follow the bend around the long central island and divide again
        // at the low second bench. The narrow tongues reach both lips.
        const bend=-11.67+.071*(e-27)+.022*(e-27)**2
        rapid+=.032*bell(e-26.4,11.91)*bell(n-bend,2.46)
        rapid+=.19*bell(e-46.9,7.31)*bell(n-3.86-.73*(e-46),2.2)
        rapid+=.11*bell(e-47.4,8.42)*bell(n+2.32-.11*(e-46),2.28)
      }else{
        n=lerp(6+side*12,n,smooth(s,0,.16))
        if(side>0&&e>56&&e<66){
          const extra=Math.max(.0,poolBack(e)-shore(e,shores.north)-1.35)
          n+=extra*side*side*smooth(e,56,58)*(1.-smooth(e,65,66))
        }
        if(e<72)z=lerp(2.29,2.1,smooth(e,65,72))
        n+=Math.sign(side)*bankExtension(e,stage,side>0)*smooth(Math.abs(side),.64,1)
        z+=reachRise(e,stage,true,n)
        // Impact zones overlap on the near side of the rock spur.
        // Spread air from the actual landings rather than extending a
        // constant-height white strip across the southern shallows.
        const bench=bell(e-63.03+2.2*smooth(n,-1.15,4.75),1.64)*bell(n-1.44,2.93)
        const center=bell(e-61.42,1.51)*bell(n-5.62,1.68)
        const main=volume?bell(e-jetE-.49,2.67)*bell(n-jetN-.26,3.02):0
        rapid=.74*bench+.54*center+.87*main
      }
      const bank=piece===1?passage:profile
      const h1=bank(e-3.2),h2=bank(e+3.2)
      const [center,radius]=bank(e)
      const lane=clamp((n-center)/Math.max(.5,radius),-1,1)
      let lateral=(h2[0]-h1[0]+lane*(h2[1]-h1[1])*.61)/6.4
      let base=.91
      if(piece===1){
        // Estimate the mean through-speed from the effective width.
        // Limit local acceleration until the water reaches the lip.
        base=clamp(5.4/radius,.38,1.54)
        // The narrower surface outflow keeps momentum across the
        // broad pool, between the shoals and the upstream bar. The
        // cross-section average alone would reverse this throat.
        const throat=bell(n+5.31+.47*Math.max(0,e-8),2.93)
          *smooth(e,3.9,8.25)*(1-smooth(e,15.19,22.3))
        base+=1.29*throat+.42*smooth(e,37,44)
        base*=1+change*smooth(e,26.84,32.3)*(1-smooth(e,48.9,50.95))
        lateral=lerp(lateral,-.13-.47*smooth(e,6,15),throat)
        const split=smooth(e,41,49)
        lateral=lerp(lateral,lerp(.18,.78,smooth(n,-2,3.5)),split)
      }else if(piece===2){
        base=.36+.34*smooth(e,72,89)
        lateral*=smooth(e,64,74)
      }
      const speed=(base+1.62*rapid+.48*bell(e-end,4.3))*(1.-.48*lane**4)
      if((piece===0&&e> -17)||(piece===1&&e>10)||(piece===2&&e>65&&e<83))
        return shallows(e,n,z,side,speed,lateral,rapid)
      const east=speed/Math.hypot(lateral,1)
      return [e,n,z,e,side,east,lateral*east,rapid]
    }
    // At the upper pool the measured rim overhangs its foot by up to
    // 1.6 m. Carry all lanes west beneath the cliff, sharing the same
    // vertices, velocities and wave field at the old boundary. Retain
    // the downstream grid (including the two impact zones) exactly.
    const rows=[185,191,177][piece],extra=piece===1?8:0
    const reach=ribbon(rows+extra,piece===2?115:bankSteps,extra?(s,t)=>{
      const row=Math.round(s*(rows+extra))-extra
      return row<0?sample(0,t,-row*.28):sample(Math.fround(row/rows),t)
    }:sample)
    if(piece===0){
      shapeCurrent(reach,ground)
      bridgeHorizon(reach,ground)
    }
    if(piece>0)entrain(reach,bed,piece===1?landings:plunges,piece===2,rain,stage)
    if(piece===2)resolveImpact(reach,true)
    surfaces.push(reach)
    if(piece<2)pour(piece?lower:upper,t=>sample(1,t),piece?plunges:landings)
  }
  for(const [x,z,,,flux,wing] of landings){
    if(wing>.75)bursts.push([x,z,flux*wing])
  }
  const pools=mergeGeometries(surfaces)
  // Rows up to this point retain their river ordering. The two impact
  // patches append interpolated vertices in triangle traversal order.
  pools.userData.channelVertices=pools.attributes.position.count
  resolveImpact(pools)
  for(const g of surfaces)g.dispose()
  return pools
}

// Rebuild only the moving water on a change of discharge. Both mirrors,
// all materials, the rock survey and the pilot's coordinates stay alive.
function buildFlow({bed,ground,rockTop,tooth},stage){
  const surfaces=[]
  const chutes=new Map([[upper,[]],[lower,[]],[shelf,[]],[spur,[]]])
  const plumes=[],droplets=[]
  function fall(lip,from,to,power,sideflow=0,strength=1){
    const center=(from+to)/2,spread=to-from
    const drift=n=>.163*Math.sin(n*2.7)+.083*Math.cos(n*6.87)+.046*Math.cos(n*13.)
    const run=n=>power+1.3*drift(n)+.31*Math.sin(n*1.37)
    const fan=n=>sideflow+(n-center)/spread*(.35+Math.min(.85,spread*.21))
    chutes.get(lip).push({from,to,run,fan,strength})
  }
  // Thin end streams and water pouring around two basalt teeth interrupt
  // the fast central jet. The northern arm runs free of the wet face.
  // The 2021 ortho locates the plunge plumes. The long exposure from
  // the south also shows the faster part of the northern arm fanning
  // beyond the rock. Ease the inner lanes into the shorter return flow.
  // Launch around the southern tooth sends the two
  // shoulders back together below it. They leave a dry crown above.
  const low=stage===0,high=stage===2
  if(low){
    for(const slot of summerSlots)fall(upper,...slot)
    fall(upper,5.37,6.11,2.1,.04,.83)
    fall(upper,5.86,6.62,3.1,.24,.95)
    fall(upper,6.13,7.01,3.7,.43,.78)
  }else if(high){
    fall(upper,-10.793,-7.62,2.61,-.38,.96)
    fall(upper,-8.14,-5.66,4.54,-.12,.94)
    fall(upper,-6.81,-3.66,4.66,-.24,1.07)
    fall(upper,-4.77,-1.71,5.31,-.42,1.09)
    fall(upper,-2.11,-.92,4.72,-.36,1.01)
    // Grade the discharge between the flutes. Over the basalt plates
    // islandSpill supplies the path instead of the weighted mean.
    fall(upper,-1.02,.61,2.83,-.39,.51)
    fall(upper,.37,1.08,2.06,-.21,.78)
    fall(upper,.94,1.83,2.24,.08,.44)
    fall(upper,1.66,2.43,2.11,.57,.79)
    fall(upper,2.14,3.29,2.45,.22,.48)
    fall(upper,3.08,3.71,2.72,.01,.82)
    fall(upper,3.58,5.03,3.02,-.13,.59)
    fall(upper,5.32,5.97,4.35,.23,.94)
    fall(upper,5.44,6.81,5.62,.47,1.04)
    fall(upper,6.27,7.29,6.21,.64,.98)
  }else{
    fall(upper,-10.798,-9.79,1.53,-.27,.81)
    fall(upper,-9.87,-9.48,1.91,.21,.87)
    fall(upper,-7.42,-5.94,3.91,-.27,.84)
    fall(upper,-6.81,-3.66,3.63,-.32,.94)
    fall(upper,-4.77,-2.29,4.21,-.61,.96)
    fall(upper,-2.41,-1.76,3.19,-.46,.65)
    // Shallow runnels in the exposed summit of the central rock.
    fall(upper,-1.53,-1.19,1.62,-.21,.44)
    // The two short runnels in #99 / #100 have continuous cores
    // beneath the broken lip. Keep their impact on either side of
    // the in-pool blocks. The high and summer discharges are separate.
    fall(upper,.462,.912,1.65,.02,.66)
    // The north opening widens towards the basin. A short inner
    // tongue follows the ledge and a faster outer one fans past it.
    fall(upper,1.704,2.218,1.63,.77,.59)
    fall(upper,5.43,5.97,3.95,.21,.92)
    fall(upper,5.44,6.81,5.46,.47,.96)
    fall(upper,6.27,7.13,6.14,.64,.95)
  }
  const films=[]
  if(!low)thread(rockTop,films,droplets,plumes,stage)
  washApron(rockTop,films,plumes,stage)
  // At low water the southern run crosses its own apron obliquely.
  // It and the middle fork both hit the intermediate bench. The next
  // fall only starts after the currents have turned and spread.
  fall(lower,spillStart,-3.31,1.34,1.79,.83)
  fall(lower,-3.89,-2.04,1.49,2.23,.97)
  fall(lower,-2.24,spillEnd,1.42,2.18,.79)
  const landing=t=>{
    const n=lerp(sillStart,sillEnd,t)
    return [shelfStart(n),n,shelfHead(n),0,0,2.76,1.38,1.]
  }
  if(low){
    fall(shelf,-.32,1.23,.81,.27,.18)
    fall(shelf,1.02,2.21,.97,.34,.29)
    fall(shelf,2.14,3.1,1.05,.52,.39)
    fall(shelf,2.91,4.22,1.24,.53,.85)
    fall(shelf,3.82,sillEnd,1.29,.31,.72)
    fall(lower,4.18,armEnd,1.91,.06,.46)
    fall(lower,5.39,fanEnd,2.21,-.93,.75)
  }else{
    fall(shelf,sillStart,-.74,.89,.53,.72)
    fall(shelf,-1.26,.61,1.15,.58,.78)
    fall(shelf,.24,2.67,1.51,1.01,.99)
    fall(shelf,1.77,3.62,1.57,.94,.93)
    fall(shelf,3.27,4.82,1.51,.66,.99)
    fall(shelf,4.29,sillEnd,1.41,.57,.87)
    fall(lower,armStart,armEnd,1.91,.06,.55)
    fall(lower,fanStart,fanEnd,2.21,-.93,.99)
    fall(lower,5.44,6.53,1.94,-1.28,.86)
  }
  const runnel=t=>{
    const n=lerp(threadStart,threadEnd,t)
    if(n>northernGroove)return [56.252,n,low?8.932:high?9.117:9.018,0,0,1.91,.42,.62]
    // The lowest troughs in the main sheet expose a flat seam.
    // Immerse its outer edge while leaving the bed below it.
    const taper=1-rise(n,7.115,7.982)
    const h=(low?8.714:high?8.948:8.832)-(low?.062:high?.019:.032)*taper
    return [56.55-.17*t,n,h,0,0,1.91,.42,.62]
  }
  fall(spur,threadStart,7.09,.72,-.14,.51)
  fall(spur,6.98,7.65,1.13,-.23,.67)
  fall(spur,7.53,8.16,.84,.11,.41)
  fall(spur,7.92,threadEnd,.66,.32,.59)
  if(low){
    fall(lower,10.47,11.48,1.83,.39,.87)
    fall(lower,10.87,12.137,2.13,.42,.96)
    fall(lower,12.512,13.69,1.94,.05,.92)
  }else{
    fall(lower,high?8.92:9.84,10.67,1.89,-.08,.83)
    fall(lower,10.18,12.04,2.31,.04,.96)
    fall(lower,11.61,13.31,2.16,-.21,.91)
    fall(lower,13.02,high?14.49:13.93,2.29,-.51,.77)
  }
  function pour(lip,inlet,landings){
    const sheets=overfall(inlet,lip,chutes.get(lip),bed,droplets,plumes,landings,ground,stage)
    if(lip===spur)films.push(...sheets)
    else surfaces.push(...sheets)
    if(lip===lower){
      pour(shelf,landing,landings)
      pour(spur,runnel,landings)
    }
  }
  const rain=[],splashes=[]
  const film=weep(tooth,splashes,stage,rain)
  const bursts=[]
  const pools=streambed(bed,pour,ground,low,high,rain,bursts)
  droplets.push(...splashes)
  films.push(film)
  films.push(undercurrent(stage))
  films.push(slotStream(stage))
  const sheets=mergeGeometries(surfaces),threads=mergeGeometries(films)
  for(const g of surfaces)g.dispose()
  for(const g of films)g.dispose()
  // The postprocessing target has no multisampling. Alpha-to-coverage
  // alone leaves a hard cutout at each exposed edge. Reuse the same
  // airborne vertices for the translucent drops outside the dense core.
  const fringe=new T.BufferGeometry()
  const {index,attributes}=sheets
  const edgeIndices=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    const crown=attributes.inlet.getW(a)<0||attributes.inlet.getW(b)<0||attributes.inlet.getW(c)<0
    // The threads at the end of the south shelf already begin to
    // transmit the underlying stone just before they leave the lip.
    const film=attributes.position.getX(a)>-8&&attributes.uv.getY(a)<(low?-9.28:-10.413)&&
      Math.max(attributes.uv.getX(a),attributes.uv.getX(b),attributes.uv.getX(c))>-.47
    if(film||crown||attributes.position.getY(a)<7||attributes.flow.getY(a)+attributes.flow.getY(b)+attributes.flow.getY(c)>0)
      edgeIndices.push(a,b,c)
  }
  for(const [name,a] of Object.entries(attributes))fringe.setAttribute(name,a)
  fringe.setIndex(edgeIndices)
  fringe.boundingSphere=new T.Sphere(new T.Vector3(-32,11,3),39)
  const drops=new T.BufferGeometry()
  drops.setAttribute('position',new T.Float32BufferAttribute(droplets.flatMap(d=>d.slice(0,3)),3))
  drops.setAttribute('jet',new T.Float32BufferAttribute(droplets.flatMap(d=>d.slice(3,6)),3))
  drops.setAttribute('seed',new T.Float32BufferAttribute(droplets.flatMap(d=>d.slice(6,8)),2))
  drops.setAttribute('launch',new T.Float32BufferAttribute(droplets.flatMap(d=>[d[8]??0,d[9]??0,d[10]??0]),3))
  drops.boundingSphere=new T.Sphere(new T.Vector3(-30,11,2),58)
  const spray=new T.BufferGeometry()
  spray.setAttribute('position',new T.Float32BufferAttribute(plumes.flatMap(v=>v.slice(0,3)),3))
  spray.setAttribute('launch',new T.Float32BufferAttribute(plumes.flatMap(v=>[v[3],v[4],v[5],v[6]??1]),4))
  return {pools,sheets,fringe,threads,drops,spray,cloud:airborne(sheets,stage,rain,bursts,threads)}
}

export const stages=['枯水','常水','丰水']

export function makeFalls(scene,common,ground){
  return finishBuild(buildFalls(scene,common,ground))
}
export function* buildFalls(scene,common,ground,status){
  const bed=riverbed(ground)
  const current=currentTexture()
  const uniforms={...common,stage:common.riverStage??{value:1},riverVelocity:{value:current.texture},waves:{value:waveField()},bedMap:{value:bed.tex},upperFoot:{value:bed.toe},cobbles:{value:cobbleField()}}
  if(status)yield status('还原瀑布两岸…')
  const {rockTop,tooth}=banks(scene,uniforms,ground,bed,{
    upper,lower,lowerRim,shelf,profile,spillBeds,slotBed,slotCut,
    south:t=>southCourse(lerp(spillStart,spillEnd,t)).at,
    north:e=>shore(e,shores.north),
    bench:(v,t)=>{
      const lane=lerp(sillStart,sillEnd,v),e=lerp(shelfStart(lane),shelf(lane),t)
      return [e,lane-1.35*(1-t),benchSurface(lane,e,t)]
    }
  })
  if(status)yield status('铺设岩檐和草丘…')
  bankSod(scene,uniforms,ground,southCourse(spillStart).at)
  bed.shadeFoot()
  const state={bed,ground,rockTop,tooth}
  if(status)yield status('连接水帘和水潭…')
  const initial=buildFlow(state,1)
  const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:poolVertex,fragmentShader:poolFragment})
  const stream=new T.Mesh(initial.pools,mat)
  mat.uniforms={...uniforms,...registerPools(scene,stream)}
  mat.addEventListener('dispose',()=>{
    bed.tex.dispose()
    bed.toe.dispose()
    current.texture.dispose()
    uniforms.waves.value.dispose()
    uniforms.cobbles.value.dispose()
  })
  stream.name='Kirkjufellsá · 回流和水潭'
  scene.add(stream)
  const river=new T.Mesh(initial.sheets,new T.ShaderMaterial({
    uniforms:{...uniforms,fringePass:{value:false}},side:T.DoubleSide,alphaToCoverage:true,
    vertexShader:jetVertex,fragmentShader:jetFragment
  }))
  river.name='Kirkjufellsfoss · 两级溪瀑'
  scene.add(river)
  const mistEdge=new T.Mesh(initial.fringe,new T.ShaderMaterial({
    uniforms:{...uniforms,fringePass:{value:true}},side:T.DoubleSide,transparent:true,
    depthWrite:false,forceSinglePass:true,vertexShader:jetVertex,fragmentShader:jetFragment
  }))
  mistEdge.name='双瀑 · 水帘边缘'
  mistEdge.renderOrder=-2
  scene.add(mistEdge)
  // The thin broken runnels transmit the colour of the rocks behind them.
  const trickle=new T.Mesh(initial.threads,new T.ShaderMaterial({
    uniforms:{...uniforms,fringePass:{value:false}},side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:jetVertex,fragmentShader:jetFragment
  }))
  trickle.name='岩槽 · 贴石径流'
  trickle.renderOrder=-1
  scene.add(trickle)
  const beads=new T.Points(initial.drops,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float seconds,screenHeight,stage;
      uniform sampler2D waves,grain;
      ${tongueClock}
      attribute vec3 jet;
      attribute vec2 seed;
      attribute vec3 launch;
      varying float alpha;
      varying vec3 streak;
      varying vec2 breakup;
      void main(){
        // Gravity acts on both the falling spray and the rebound off
        // the boulder. Start the next drop with a different launch angle.
        bool rebound=jet.y<0.;
        bool cap=launch.x>0.;
        bool clump=launch.y>0.;
        bool peel=launch.z<0.;
        bool torn=!peel&&clump&&jet.y>6.5&&position.x> -15.;
        float lift=peel?launch.z:rebound?-jet.y:launch.x;
        float level=position.x< -48.?(stage>1.5?${plungeLevel(2,true)}:2.29):
          (stage>1.5?${plungeLevel(2)}:stage<.5?${plungeLevel(0)}:10.86);
        // Splashes on the bench fall back onto it. Clumps torn off
        // the wet face continue all the way down to the plunge pool.
        if(rebound&&!clump&&position.x< -48.&&position.y>4.)level=position.y-.059;
        if(rebound&&clump&&position.x> -15.)level=position.y-.11;
        float fall=rebound?max(0.,position.y-level):jet.y;
        float duration=(lift+sqrt(lift*lift+19.62*fall))/9.81;
        float cycle=seed.x+seconds/duration;
        float s=fract(cycle),age=duration*s;
        float jitter=sin(61.35*seed.y+floor(cycle)*2.44);
        vec2 horizontal=(peel||rebound||cap)?jet.xz:jet.xz/duration;
        horizontal+=(peel?vec2(.037,-.058):vec2(.19,-.28))*jitter;
        vec3 velocity=vec3(horizontal.x,lift-9.81*age,horizontal.y);
        vec3 d=velocity*age;
        d.y+=4.905*age*age;
        // jet.z includes the full drift. Bend both motion and exposure
        // streaks along the release trajectory of the parent sheet.
        d.z+=max(.0,launch.z)*s*(s*s-1.);
        velocity.z+=max(.0,launch.z)*(3.*s*s-1.)/duration;
        // Sample the release surge once. It stays fixed during this
        // particle's flight, including across the arcing wave crest.
        float discharge=1.;
        if(peel){
          // Evaluate the parent sheet's slowed froth clock at release,
          // once for each flight. The bead itself stays in free fall.
          float fromRim=sqrt(max(.0,(19.06-position.y)/4.905));
          float travel=1.083*fromRim+.34*(1.-exp(-fromRim/.48));
          vec2 parcel=vec2(travel+age-seconds,position.z);
          float pulse=texture2D(waves,parcel*vec2(.86,.241)).a;
          float shower=texture2D(waves,parcel*vec2(3.7,.93)).b;
          float life=jet.x>0.?.142+.067*seed.y:.164+.113*seed.y;
          discharge=(.34+.98*smoothstep(.29,.68,.57*pulse+.43*shower))*
            (1.-smoothstep(.096,life,age));
        }else if(cap){
          vec2 q=vec2(launch.y+age-seconds,position.z);
          vec4 ripple=texture2D(waves,q*vec2(.86,.241));
          vec4 lobe=texture2D(waves,q*vec2(.42,.49)+.034*ripple.zw);
          float strength=.52*ripple.a+.48*lobe.b;
          d.y+=.072+.23*(ripple.a-.5)+.181*(lobe.b-.5);
          discharge=smoothstep(.32,.69,strength);
        }else if(clump){
          vec2 released=vec2(age-seconds,position.z);
          float pulse=texture2D(waves,released*vec2(.51,.18)).a;
          discharge=smoothstep(.29,.72,pulse+.21*(seed.y-.5))*
              smoothstep(.14,.49,s)*(1.-smoothstep(.79,1.,s));
          if(torn){
            // Use the parent tongue's release and flight clocks. Beads
            // remain visible for a short time after the tongue separates.
            vec2 cluster=tongueUV(released,s);
            float wake=texture2D(grain,(cluster-vec2(.0,.46))/256.).r;
            discharge=smoothstep(.17,.73,wake+.32*(pulse-.47))*smoothstep(.07,.31,s);
          }
        }else if(launch.x<0.){
          discharge=.32+.83*texture2D(waves,vec2((age-seconds)*.49,.34)).a;
        }
        vec4 view=modelViewMatrix*vec4(position+d,1.);
        gl_Position=projectionMatrix*view;
        // Approximate the short exposure streak in screen pixels. Width
        // and integrated brightness shrink as a bead moves farther away.
        float depth=max(.32,-view.z);
        vec3 vel=mat3(modelViewMatrix)*velocity;
        float scale=.5*projectionMatrix[1][1]*screenHeight/depth;
        float shutter=peel?.0021+.0042*seed.x:clump?.004+.008*seed.x:.0047;
        vec2 span=vec2(1.,-1.)*(vel.xy+view.xy*vel.z/depth)*scale*shutter;
        float width=clump?launch.y*scale:(.0028+.008*seed.y)*scale*(cap?.67:1.);
        float farSpray=smoothstep(6.,24.,depth);
        if(torn)width*=mix(.57,.99,farSpray);
        // The fork at the footpath is also visible just a few metres
        // away. Wide clumps shed narrow strands around a diffuse core.
        float resolved=smoothstep(1.33,4.44,width);
        if(!peel)width*=1.-.24*resolved;
        // A few fine beads escape the wet shelf where rock is visible
        // between the two tongues of ordinary and high water.
        float clear=stage>=1.&&position.x< -58.&&position.y<6.34&&clump&&!rebound?
            1.-smoothstep(-.73,.72,position.z):.0;
        width*=1.-.53*clear;
        float len=length(span);
        gl_PointSize=clamp(1.53*width+len,1.35,peel?32.:clump?23.:13.);
        streak=vec3(len>.01?span/len:vec2(0.,1.),gl_PointSize/max(1.13,1.64*width));
        breakup=vec2(seed.y+.63*floor(cycle),peel?smoothstep(1.28,4.93,width):resolved);
        alpha=(.19+.32*seed.y)*smoothstep(.03,.65,width)*smoothstep(.01,peel?.063:rebound?.1:.23,s);
        alpha*=(1.-smoothstep(.91,.995,s))*discharge*(peel?1.83:torn?mix(.51,1.34,farSpray):clump?.81:1.);
        if(position.x< -48.&&clump&&rebound)alpha*=.54;
        alpha*=1.-.68*clear;
        alpha=min(alpha,1.);
      }`,
    fragmentShader:`
      uniform vec3 lightMix;
      varying float alpha;
      varying vec3 streak;
      varying vec2 breakup;
      uniform sampler2D grain;
      void main(){
        vec2 p=gl_PointCoord-.5;
        vec2 q=vec2(dot(p,streak.xy),dot(p,vec2(streak.y,-streak.x))*streak.z);
        vec3 c=vec3(.66,.72,.75)*lightMix.x+vec3(.34,.26,.23)*lightMix.y+vec3(.052,.083,.107)*lightMix.z;
        float breakupAlpha=1.;
        if(breakup.y>.0){
          // The large nearby fragments tumble into two irregular
          // lobes. Smaller unresolved beads retain a single streak.
          float turn=breakup.x*17.47;
          float bend=sin(q.x*10.71+turn);
          q.y+=breakup.y*(.071*bend+.036*sin(6.1*q.x-turn));
          q.x+=breakup.y*.023*sin(8.1*q.y+turn);
          c*=1.+breakup.y*(.19*bend-.1);
          vec2 uv=turn*vec2(7.19,13.66)+q*vec2(4.72,11.32);
          float part=texture2D(grain,uv/256.).r;
          breakupAlpha=mix(1.,.19+1.03*smoothstep(.29,.77,part),breakup.y);
        }
        // A nearby drop can outgrow its capped point sprite. Fade
        // only the clipped rim, keeping the shutter and core intact.
        float bead=1.-smoothstep(.009,.25,dot(q,q));
        float rim=1.-smoothstep(.143,.25,dot(p,p));
        gl_FragColor=vec4(c,alpha*min(bead,rim)*breakupAlpha);
        #include <colorspace_fragment>
      }`
  }))
  beads.name='落水 · 飞沫'
  scene.add(beads)
  const mist=new T.Points(initial.spray,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float seconds,screenHeight,stage;
      uniform sampler2D waves;
      attribute vec4 launch;
      varying float opacity;
      varying vec3 swirl;
      void main(){
        // Velocity at impact depends on the true height of the fall.
        // Parcels with a common launch time share a burst of fine spray.
        float high=launch.y*launch.y;
        float rock=1.-step(.49,launch.w);
        float height=(.123+1.10*high)*launch.w*launch.w;
        float basin=1.-step(-48.,position.x);
        float flood=basin*smoothstep(.71,1.94,stage);
        float shallow=basin*(1.-smoothstep(.0,.87,stage));
        height*=1.+1.52*flood-.39*shallow;
        // The north impact throws a low broken rim just above the
        // surface. Reuse part of the existing mist budget, preserving
        // the true release points, separate from the airborne haze.
        bool rim=position.x< -56.&&position.y<3.&&position.z>9.56&&launch.z>.49;
        if(rim)height=(.194+.467*high)*(.97+.44*flood);
        bool wing=stage>.5&&position.x> -6.1&&position.y>10.5&&position.z< -10.04;
        if(wing)height=.178+.32*high;
        float duration=sqrt(8.*height/9.81)+(rim?.0:.15);
        float phase=launch.x+seconds/duration;
        float time=fract(phase);
        float slip=sin(launch.y*47.+floor(phase)*2.4);
        float release=seconds-time*duration;
        vec2 source=vec2(.31*position.z+.19*position.x,.53*release);
        float pulse=smoothstep(.18,.8,texture2D(waves,source).a);
        float drift=sin(floor(phase)*1.82+launch.x*39.8);
        float spray=4.*time*(1.-time);
        float runout=(.81+1.87*launch.z+.34*drift)*time;
        vec3 off=vec3(-runout*launch.w,spray*height*(.68+.55*pulse),
                      (1.54*slip+.65*drift+launch.x-.5)*time*launch.w);
        // A little atomized water rises over the impact. The rest is
        // entrained in a low wake that follows the asymmetric runoff.
        vec3 plume=vec3(-(.43+1.1*launch.z+.25*drift)*time,
          (.056+.31*high)*spray-.37*time*time,(-.53+.69*slip+.28*drift)*time);
        off.xz*=1.+.42*flood+.13*shallow;
        off.z-=flood*(1.97+.51*drift)*time;
        if(rim){
          off=vec3(-(.42+1.87*launch.z+.39*drift)*time*duration,spray*height,
                   (.87*slip+.33*drift-.23)*time*duration);
        }
        if(wing){
          off=vec3(-(.31+1.03*launch.z+.49*drift)*time*duration,
             spray*height*(.71+.47*pulse),(.19+1.37*slip+.62*drift)*time*duration);
        }
        vec3 centre=position+mix(off,plume,rock);
        vec4 v=modelViewMatrix*vec4(centre,1.);
        gl_Position=projectionMatrix*v;
        float size=mix(.29+(1.73+.54*high+.33*drift)*time,.55+(.87+.48*drift)*time,rock);
        size*=1.+flood*(.46+.17*drift)-shallow*(.14+.11*high);
        if(rim)size=(.178+.446*launch.x*launch.x+.064*slip)*(.61+.77*spray);
        if(wing)size=(.37+.61*launch.x+.161*slip)*(.66+.67*spray);
        gl_PointSize=clamp(.5*projectionMatrix[1][1]*size*screenHeight*launch.w/max(.4,-v.z),1.,116.);
        swirl=vec3(launch.xz*183.+time*vec2(1.37,2.2),slip);
        float opacityScale=mix(.28,.161,rock)*(.41+.95*pulse);
        // The south block shelters the downstream edge of the pool.
        // Keep the dense mist against the falling curtain and let the
        // finer wash on the stone show through on its lee side.
        if(centre.x> -9.&&centre.z<0.&&centre.y<14.){
          vec2 gap=(centre.xz+vec2(5.16,3.11))/vec2(1.89,1.39);
          float lee=1.-smoothstep(.36,2.04,dot(gap,gap));
          opacityScale*=1.-lee*(.91-.24*smoothstep(1.,2.,stage))*(.97-.16*pulse);
        }
        if(position.x< -48.){
          opacityScale*=position.y>4.?.51:.73;
          opacityScale*=1.+flood*(.21+.51*pulse)+shallow*(.58-.24*high);
        }
        if(rim)opacityScale=(.39+.72*pulse+.21*slip)*(1.03+.54*time);
        if(wing)opacityScale=.19+.34*pulse;
        opacity=smoothstep(.0,.11,time)*(1.-time)*opacityScale*(1.-.68*high)*(1.-smoothstep(59.,180.,-v.z));
      }`,
    fragmentShader:`
      uniform vec3 lightMix;
      uniform sampler2D waves;
      varying float opacity;
      varying vec3 swirl;
      void main(){
        vec2 p=gl_PointCoord-.5;
        vec2 q=vec2(p.x-.56*p.y*swirl.z,1.29*p.y);
        vec4 breakup=texture2D(waves,swirl.xy*.061+q*.72);
        vec4 fleck=texture2D(waves,swirl.yx*.19+q*2.66+.041*breakup.ba);
        float cloud=.26+.61*breakup.b*breakup.b+.74*breakup.a+.48*(fleck.a-.43);
        float f=(1.-smoothstep(.10,.25,dot(p,p)))*exp(-dot(q,q)*10.)*opacity*max(.0,cloud);
        gl_FragColor=vec4(lightMix.x*vec3(.78,.83,.85)+lightMix.y*vec3(.24,.19,.21)+lightMix.z*vec3(.07,.115,.14),f);
        #include <colorspace_fragment>
      }`
  }))
  mist.name='水雾'
  for(const item of [stream,river,mistEdge,trickle])item.userData.riverReceiver=true
  const cloud=fallingMist(initial.cloud,uniforms)
  scene.add(mist,cloud)
  const parts={pools:stream,sheets:river,fringe:mistEdge,threads:trickle,drops:beads,spray:mist,cloud}
  // On larger devices the loading pass can prepare the other two
  // discharges while the driver compiles shaders. Until the renderer
  // warms them up the inactive geometries only retain CPU arrays.
  const prepared=new Map()
  let resident=false
  function prepareStage(stage){
    if(!Number.isInteger(stage)||!stages[stage])return
    if(!prepared.size)prepared.set(uniforms.stage.value,
      Object.fromEntries(Object.entries(parts).map(([key,node])=>[key,node.geometry])))
    if(!prepared.has(stage))prepared.set(stage,buildFlow(state,stage))
  }
  function uploadStages(scene,render){
    // A zero-count draw registers the attribute and index buffers without
    // rasterising any vertices or changing the live flow, collision mesh
    // or uniforms. Restore the borrowed draw ranges even on context loss.
    const borrowed=[]
    try{
      for(const [stage,group] of prepared)for(const [key,g] of Object.entries(group)){
        if(stage===uniforms.stage.value)continue
        const node=parts[key],copy=node.isPoints?new T.Points(g,node.material):new T.Mesh(g,node.material)
        copy.frustumCulled=false
        borrowed.push([copy,g.drawRange.start,g.drawRange.count])
        g.setDrawRange(0,0)
        scene.add(copy)
      }
      render()
      resident=prepared.size===stages.length
    }finally{
      for(const [copy,start,count] of borrowed){
        scene.remove(copy)
        copy.geometry.setDrawRange(start,count)
      }
    }
  }
  mat.addEventListener('dispose',()=>{
    // The live scene disposes the visible stage. Inactive buffers may
    // have been registered even if the first render was interrupted.
    for(const [stage,group] of prepared)if(stage!==uniforms.stage.value)
      for(const geometry of Object.values(group))geometry.dispose()
    prepared.clear()
  })
  function setStage(stage){
    if(!Number.isInteger(stage)||!stages[stage]||stage===uniforms.stage.value)return
    const next=prepared.get(stage)??buildFlow(state,stage)
    for(const [name,node] of Object.entries(parts)){
      if(!resident)node.geometry.dispose()
      node.geometry=next[name]
    }
    current.set(stage)
    uniforms.stage.value=stage
  }
  return {setStage,prepareStage,uploadStages,riverStones:uniforms.cobbles,get stage(){return uniforms.stage.value}}
}
