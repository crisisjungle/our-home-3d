// Offline checks only. Traverse the same survey heights and the same
// passage and seat geometry that are used by walkers in the city.
import * as T from 'three'
import {frames} from '../../../web/europe/prague/hill/mask.js'
import {hillObstacle} from '../../../web/europe/prague/hill/garden.js'
import {vitusObstacle} from '../../../web/europe/prague/vitus/exterior.js'
import garden from '../../../web/europe/prague/hill/garden.json'
import checks from './hill_checks.json'

const points=[
  [-714.21,-393.779],[-723.2672,-389.3933],[-709.377,-400.74851],
  [-715.089,-386.145],[-727.3185,-397.4918],[-707.8136,-411.077],
  [-717.8363,-397.79],frames.S6.plan(1.264,2.739),frames.S6.plan(3.64,.852),
  ...checks.filter(p=>p.key.startsWith('hG')).map(p=>[p.eye[0],p.eye[2]])
]
const centers=[
  ...garden.palms,...garden.vases,...garden.bins,garden.stem,
  ...garden.seats.map(([a,b])=>a.map((v,i)=>(v+b[i])*.5))
].map(q=>frames.H0.plan(...q))
centers.push(...[[.14,.161],[2.24,1.106],[4.255,.16]].map(q=>frames.S6.plan(...q)))

function walking(query){
  const blocked=(x,z)=>hillObstacle(x,z)||vitusObstacle(x,z)||query.lookup(x,z).y-query.walk(x,z)>1.09
  for(const [x,z]of centers)if(!hillObstacle(x,z))throw Error('Unprotected tub, post or seat at '+[x,z])
  for(const p of points)if(blocked(...p))throw Error('Inaccessible eye position '+p)
  const step=.2,x=-747,z=-432,w=287,h=294
  const cell=([a,c])=>Math.round((c-z)/step)*w+Math.round((a-x)/step)
  const q=new Uint32Array(w*h)
  const heights=new Float32Array(w*h)
  const state=new Uint8Array(w*h)
  const start=cell(points[0])
  let end=1,first=0,peak=0
  q[0]=start
  state[start]=1
  heights[start]=query.walk(x+step*(start%w),z+step*Math.floor(start/w))
  while(first<end){
    const i=q[first++]
    for(const j of [i-1,i+1,i-w,i+w]){
      if(j<0||j>=w*h||state[j]||Math.abs(j%w-i%w)>1)continue
      const a=x+step*(j%w),c=z+step*Math.floor(j/w)
      if(blocked(a,c)){state[j]=2;continue}
      heights[j]=query.walk(a,c)
      const dy=Math.abs(heights[i]-heights[j])
      if(dy>.24)continue
      peak=Math.max(peak,dy)
      state[j]=1
      q[end++]=j
    }
  }
  for(const p of points)if(state[cell(p)]!==1)throw Error('No path to '+p)
  return {step,reachable:end,checks:points.length,maxRise:+peak.toFixed(4),objects:centers.length}
}
function flight(circuit,t0,query,caps){
  const ray=new T.Raycaster()
  const up=new T.Vector3(0,-1,0)
  let base=Infinity,newWork=Infinity,count=0,hits=0
  for(let i=-350;i<=200;i++){
    const {eye:[x,y,z]}=circuit.sample(t0+i*.1)
    base=Math.min(base,y-query.height(x,z))
    count++
    if(x< -951||x> -574||z< -513||z> -308)continue
    ray.set(new T.Vector3(x,256,z),up)
    const item=ray.intersectObject(caps,true)[0]
    if(!item)continue
    hits++
    newWork=Math.min(newWork,y-item.point.y)
  }
  if(!(base>0&&newWork>0))throw Error('Castle circuit clipping '+[base,newWork])
  return {count,hits,surveyGap:+base.toFixed(3),palaceGap:+newWork.toFixed(3)}
}
export function verifyHill(circuit,t0,query,caps){
  const stats=[]
  for(const original of [false,true]){
    query.setOriginal(original)
    stats.push({original,walk:walking(query),fly:flight(circuit,t0,query,caps)})
  }
  query.setOriginal(false)
  return stats
}
