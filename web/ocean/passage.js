import {MathUtils,Vector3} from 'three'
import {crossings} from './pass-view.js'
import {guide,maxDepth,moorings,seafloor,transect,transitAt,transitDepth} from './shelf.js'

const {abs,max,min,ceil,floor,sqrt}=Math
const {clamp,lerp,smoothstep:smooth}=MathUtils
const V=Vector3

// Short acceleration and braking ramps around a long constant-speed cruise.
// This single continuous path runs on the same bathymetry as free swimming.
function coast(u){
  const r=.168
  if(u<r)return .5*u*u/(r*(1-r))
  if(u>1-r)return 1-.5*(1-u)*(1-u)/(r*(1-r))
  return (u-r*.5)/(1-r)
}
function coordinates(p){
  return transitAt(clamp(-p.y,0,maxDepth))
}

// Long stretches between reefs run much faster than a pass through a
// shoal. Integrate the *overlap* with each depth band, not the number of
// frames that happen to land there. This also works on the reverse route.
function emphasis(a,b){
  let weight=0
  for(const [lo,hi,k] of crossings)
    weight+=k*abs(smooth(a,lo,hi)-smooth(b,lo,hi))
  return weight
}
function makePath(start,end,along,clearance,ground,tour){
  // Plan from the shallow end. A return voyage can traverse exactly the
  // same relief in reverse, independent of the frequency of display frames.
  const reverse=start.y<end.y
  const from=reverse?end:start,goal=reverse?start:end
  const a=coordinates(from),b=coordinates(goal)
  const offsetA=new V().subVectors(from,transect(-from.y))
  const offsetB=new V().subVectors(goal,transect(-goal.y))
  const dist=from.distanceTo(goal)
  const n=clamp(ceil(dist**.82*3.7),20,5800)
  const samples=new Float64Array((n+1)*3)
  const arc=new Float64Array(n+1),limit=new Float64Array(n+1),timing=new Float64Array(n+1)
  const p=new V(),last=from.clone()
  for(let i=0;i<=n;i++){
    const k=i/n
    if(along&&abs(a-b)>.0001){
      const d=transitDepth(lerp(a,b,k))
      transect(d,p)
      if(tour&&d>7986&&d<8056){
        const c=(1-smooth(abs(d-8021),0,35))*smooth(min(k,1-k),0,.015)
        p.x-=2.42*c;p.z+=2.05*c
      }
      p.addScaledVector(offsetA,1-smooth(k,0,.48)).addScaledVector(offsetB,smooth(k,.52,1))
      if(from.y>0)p.y+=from.y*(1-smooth(k,0,.19))
      if(goal.y>0)p.y+=goal.y*smooth(k,.81,1)
    }else p.lerpVectors(from,goal,k)
    if(i===0)p.copy(from)
    if(i===n)p.copy(goal)
    p.toArray(samples,i*3)
    arc[i]=(i?arc[i-1]:0)+p.distanceTo(last)
    last.copy(p)
  }
  // Measure slope and anticipate ledges. In the shallows the path checks
  // the real rock tops. Clear the seafloor with a larger buffer at speed.
  const length=arc[n]
  for(let i=0;i<=n;i++){
    const j=i*3,x=samples[j],y=samples[j+1],z=samples[j+2]
    const depth=-y,deep=smooth(depth,22,124)
    const gap=min(arc[i],length-arc[i])
    const run=smooth(gap,0,5+deep*21)
    const bed=seafloor(x,z)
    const top=(bed+4>y&&(depth<120||gap<14))?ground(x,z):bed
    const rise=(.22+deep*13.4)*run
    limit[i]=max(top+clearance+.085*run,min(from.y,bed+clearance+rise))
    if(!i||i===n)limit[i]=y
  }
  // Dilate each high spot into a smooth arc instead of following every
  // undulation with the bow. Later samples can only raise a previous arc.
  const lift=new Float32Array(n+1)
  for(let i=1;i<n;i++){
    const y=samples[3*i+1],bump=limit[i]-y
    if(bump<=0||bump<lift[i]*.84)continue
    const r=min(146,3.6+2.77*bump+min(50,abs(y)*.019))
    for(let j=i;j>0&&arc[i]-arc[j]<r;j--)
      lift[j]=max(lift[j],min(limit[i]-samples[3*j+1],bump*(1-smooth(arc[i]-arc[j],0,r))))
    for(let j=i+1;j<n&&arc[j]-arc[i]<r;j++)
      lift[j]=max(lift[j],min(limit[i]-samples[3*j+1],bump*(1-smooth(arc[j]-arc[i],0,r))))
  }
  for(let i=n-1;i>0;i--){
    const j=i*3+1
    samples[j]=max(limit[i],samples[j+3],samples[j]+lift[i])
  }
  // Protect both endpoints. Where a nearby coral head is above the launch
  // depth allow a gentle rise, rather than teleporting onto its crest.
  const high=samples[1]
  for(let i=1;i<n;i++){
    const j=i*3+1,d=arc[i]
    samples[j]=max(limit[i],min(samples[j],high+smooth(d,0,5)*max(0,samples[j]-high)))
  }
  for(let i=n-1;i>0;i--){
    const j=i*3+1,d=arc[n]-arc[i]
    samples[j]=max(limit[i],min(samples[j],goal.y+d*1.54))
  }
  // Reparameterise by travelled distance as well as pressure. A broad
  // abyssal plain otherwise flashes by in a fraction of a second.
  last.copy(from)
  for(let i=1;i<=n;i++){
    p.fromArray(samples,i*3)
    timing[i]=timing[i-1]+p.distanceTo(last)+11700*abs(b-a)/n+(tour?emphasis(-last.y,-p.y):0)
    last.copy(p)
  }
  return (u,out)=>{
    const k=(reverse?1-u:u)*timing[n]
    let l=0,r=n
    while(r-l>1){
      const m=(l+r)>>1
      if(timing[m]<k)l=m
      else r=m
    }
    const t=clamp((k-timing[l])/max(.00000001,timing[r]-timing[l]),0,1)
    return out.fromArray(samples,l*3).lerp(p.fromArray(samples,r*3),t)
  }
}
// The shelf already blocks a straight descent. Pressing down alone near
// the sand channel follows its contour while the key is held. Find the
// closest point in space, so resuming after a detour never resets the dive.
// This is a velocity command, separate from any chart destination.
export function shelfCurrent(world){
  let course,u=0,joining=false,glancing=false,active=false
  let length=0,ease=0
  const lastMiss=new V(Infinity,0,0)
  const position=new V(),offset=new V(),point=new V(),start=new V()
  const end=moorings.at(-1).point
  function join(p,space){
    if(p.y> -2.65||p.y<=-maxDepth+.02||p.z>2||p.z<end.z-7)return false
    const gap=p.y-world.floor(p.x,p.z)-space
    if(gap>1.91+min(39,-p.y*.18))return false
    const depth=-p.y
    const range=3.8+smooth(depth,5,26)*14+smooth(depth,62,450)*39
    if(p.distanceToSquared(transect(depth,point))>(range*3)**2)return false
    if(lastMiss.distanceToSquared(p)<range*range*.063)return false
    course??=makePath(moorings[0].point,end,true,space,world.floor,true)
    // A depth search alone loses the broad, nearly level abysses. Project
    // onto the closest part of the channel, then refine locally.
    let best=range*range,hit=-1
    const near=f=>{
      const d=course(f,point).distanceToSquared(p)
      if(d<best){best=d;hit=f}
    }
    for(let i=0;i<=3072;i++)near(i/3072)
    if(hit<0||hit>=1){lastMiss.copy(p);return false}
    for(let k=1/6144;k>.00000002;k*=.5){
      near(max(0,hit-k));near(min(1,hit+k))
    }
    u=hit
    course(u,point)
    offset.subVectors(p,point)
    length=max(5,offset.length()*3.2)
    ease=0;active=joining=true
    return true
  }
  function advance(p,space,dt,fast){
    if(!active&&!join(p,space))return false
    const d=-p.y
    start.copy(p)
    const rate=(fast?4.9:1)*lerp(.245,1,smooth(d,5,59))/76
    // Brake in the final approach, even if C is still held.
    const step=rate*dt*min(1,sqrt((1-u)*54))
    u=min(1,u+step)
    course(u,position)
    if(joining){
      ease+=position.distanceTo(point)
      point.copy(position)
      position.addScaledVector(offset,1-smooth(ease,0,length))
      if(ease>=length)joining=false
    }
    position.y=max(-maxDepth,min(start.y,position.y),world.floor(position.x,position.z)+space)
    p.copy(position)
    return true
  }
  return {advance,look(){glancing=true},stop(){active=glancing=false;lastMiss.x=Infinity},
    get active(){return active},get follow(){return !glancing},get end(){return end},get progress(){return u}}
}

// Pressure commands and chart clicks only issue steering orders. No
// scene swaps, station-local coordinates or time resets occur along the way.
export function passage(pilot,world){
  const p=pilot.position,goal=new V(),before=new V(),v=new V()
  let active=false,paused=false,elapsed=0,duration=1,mark=null,run=null,slow=false
  let follow=true,direction=1
  function stop(){
    active=paused=false;mark=null
    pilot.release()
  }
  function start(destination,{track=null,tour=false,vertical=false,quick=false,cruise=false}={}){
    mark=track
    goal.copy(destination)
    goal.y=clamp(goal.y,max(-maxDepth,world.floor(goal.x,goal.z)+pilot.clearance),155)
    elapsed=0;paused=false;active=true
    direction=goal.y>p.y?-1:1
    slow=tour
    const units=abs(coordinates(p)-coordinates(goal))
    const dist=goal.distanceTo(p)
    const along=!vertical&&abs(goal.y-p.y)>8&&abs(goal.z-p.z)>23
    run=makePath(p,goal,along,pilot.clearance,world.floor,tour)
    const range=sqrt(dist)
    const regular=clamp(.39+units*10.6+.156*range,dist<.3?.18:.68,18.2)
    duration=tour?max(3.2,127*units,range*.85):quick?clamp(.34+.018*range,.36,1.65):
      cruise?clamp(regular*1.11,1.53,5.2):regular
    follow=true
    pilot.release()
    return goal
  }
  function dive(d,slow=false){
    const depth=clamp(d,-1.1,maxDepth)
    const free=world.floor(p.x,p.z)+pilot.clearance
    const local=Math.abs(depth+p.y)<11
    // Dive directly under the keel in open water, including a return dive
    // after surfacing over the trench. Large ascents retrace the contour,
    // except when a surface order explicitly keeps the same coordinates.
    const vertical=depth<=0||!slow&&free<=-depth&&(local||depth>-p.y)
    let end=vertical?new V(p.x,-depth,p.z):guide(depth)
    if(!vertical&&world.floor(end.x,end.z)+pilot.clearance>end.y){
      for(let i=0;i<100&&world.floor(end.x,end.z)+pilot.clearance>end.y;i++)end.z-=.62
    }
    return start(end,{tour:slow,vertical})
  }
  function plot(id,quick=false,cruise=false){
    const track=moorings[id-1]
    if(track)start(track.point,{track,quick,cruise})
  }
  function tick(dt){
    if(!active||paused||!dt)return false
    elapsed=min(duration,elapsed+dt)
    before.copy(p)
    const u=elapsed/duration
    run(coast(u),p)
    p.y=max(p.y,world.floor(p.x,p.z)+pilot.clearance)
    v.subVectors(p,before).divideScalar(dt)
    pilot.steer(v,u,follow,dt,mark,direction,goal,slow)
    if(u>=1){
      active=false
      pilot.release()
      return true
    }
    return false
  }
  return {start,dive,plot,stop,tick,goal,
    look(){follow=false},pause(value){paused=active&&value},
    get active(){return active},get paused(){return paused},get following(){return follow},
    get target(){return -goal.y},get mark(){return mark},get slow(){return slow},
    get progress(){return elapsed/duration},get duration(){return duration}}
}


