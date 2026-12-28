// Compare the thin arris between the outer roll and the hollow.
// The old profile and the real rendered vertices use identical lenses.
// Marks are distances to projected segments. They do not measure depth,
// occlusion by foreground spires, or whole-image correspondence.
import assert from 'node:assert/strict'
import * as T from 'three'
import f from './terrace-fit.json' with {type:'json'}
import {offset,fromBay,lowerView} from '../../../web/europe/milan/north-frame.js'
import gallery from './lowerGallery.json' with {type:'json'}
import {Stone,CUSP,curve} from '../../../web/europe/milan/stone.js'
import {balustrade,flyer} from '../../../web/europe/milan/terraces.js'

// Strebewek 10 at 3840 x 3007, cropped at (2396,1896) and (234,1896).
// Only the right two arcs and the north view were used to choose the
// common profile. The left two are a same-frame cross-check, not a
// separate photograph. All four traces run from foot to upper return.
const right=[
  [[92,251],[99,196],[106,159],[119,116],[137,91],[151,76],[166,68],[179,69],[195,76],[214,99],[230,130]],
  [[217,577],[229,505],[243,428],[264,354],[284,314],[308,285],[335,266],[359,259],
    [387,261],[409,272],[434,286],[459,309],[491,346],[515,382],[542,431],[562,471]]
]
const left=[
  [[1064,260],[1056,186],[1044,135],[1029,93],[1013,67],[996,63],[982,65],[961,80],[943,104],[929,139]],
  [[966,552],[952,481],[934,401],[913,333],[892,291],[864,259],[840,241],
    [815,236],[788,238],[765,248],[739,267],[714,290],[682,329],[656,370],[633,415]]
]
// Moser c, right-hand arch in the full 1440 x 1080 comparison frame.
const north=[[[1114,795],[1120,747],[1133,689],[1146,630],[1165,570],[1183,527],
  [1204,487],[1237,449],[1278,412],[1327,378],[1375,359]]]
const ax=3.71119,mid=7.69536
function previous(){
  return [[ax,mid-.532],[mid+.532,11.574]].map(([a,c])=>{
    const path=curve([.011,0],[.011,.735],[.35,.981],[.993,.931],22).map(([t,h])=>{
      const u=a+t*(c-a),sill=3.06508+.65725*(u-ax)
      return [u,sill+h*(7.05856+.77033*(u-ax)-.308-sill)]
    })
    return path.map(([u,h],i)=>{
      const p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)]
      const x=q[0]-p[0],y=q[1]-p[1],t=.023/Math.hypot(x,y)
      return [u+y*t,h-x*t,.318]
    })
  })
}
function actual(level,face=0){
  const b=new Stone(level)
  flyer(b,11.95,7.793,false,face,face!==0)
  const dz=face*offset
  const g=b.geometry(),p=g.attributes.position,uv=g.attributes.milanUv
  const strips=[]
  for(let i=0;i<p.count;i++){
    if(uv.getZ(i)!==CUSP||Math.abs(p.getZ(i)-dz-.22)>.00001)continue
    if(Math.abs(uv.getY(i)*.73-p.getZ(i)+dz+.023)>.00001)continue
    if(Math.abs(uv.getX(i)-.29)<.00001)strips.push([])
    strips.at(-1).push([p.getX(i),p.getY(i),p.getZ(i)-dz])
  }
  // The two physical bands meet at the same line on each arch.
  assert.equal(strips.length,4)
  assert.deepEqual(strips[0],strips[1])
  assert.deepEqual(strips[2],strips[3])
  return [strips[0],strips[2]]
}
function lens(w,h,eye,target,fov,up,shift){
  const camera=new T.PerspectiveCamera(fov,w/h,.15,4930)
  camera.position.fromArray(eye)
  camera.up.fromArray(up)
  camera.lookAt(...target)
  camera.setViewOffset(w,h,w*shift[0],h*shift[1],w,h)
  camera.updateMatrixWorld()
  return (x,y,z)=>{
    const q=new T.Vector3(x,y,z).project(camera)
    return new T.Vector2((q.x+1)*w/2,(1-q.y)*h/2)
  }
}
const south=lens(960,752,f.eye,f.target,f.fov,f.up,[0,f.shift*.5])
const [,eye,target,fov,,up,shift]=lowerView(gallery.find(q=>q[0]==='FMc'))
const project=lens(1440,1080,eye,target,fov,up,shift)
const opposite=(x,y,z)=>project(...fromBay([x,y,z],64))
// The historical curve belongs to the earlier close mesh. The old
// middle mesh used one solid arch band and had no matching outer arris.
const before=previous(),after=actual(2),middle=actual(1)
function check(name,traces,view,mark,full=after,near=middle){
  const score=profiles=>{
    const errors=traces.flatMap((samples,i)=>{
      const path=profiles[i].map(view)
      return samples.map(coord=>{
        const point=mark(...coord)
        return Math.min(...path.slice(1).map((q,j)=>{
          const p=path[j],line=q.clone().sub(p)
          const t=point.clone().sub(p).dot(line)/line.lengthSq()
          return point.distanceToSquared(line.multiplyScalar(T.MathUtils.clamp(t,0,1)).add(p))
        }))
      })
    })
    return Math.sqrt(errors.reduce((s,v)=>s+v,0)/errors.length)
  }
  const old=score(before),now=score(full),overview=score(near)
  console.log(name,traces.flat().length,'marks, close RMS',old.toFixed(3),'->',now.toFixed(3),
    'px, medium',overview.toFixed(3),'px')
  assert(now<old,name+' contour')
  if(full!==after)assert(now<3&&overview<3,'Registered north arris')
  assert(Math.abs(overview-now)<.5,name+' medium/close disagreement')
}
check('South right',right,([u,h,d])=>south(30.4+d,25.36+h,31.18-u),
  (x,y)=>new T.Vector2((2396+x)/4,(1896+y)/4))
check('South left (held trace)',left,([u,h,d])=>south(40-d,25.36+h,31.18-u),
  (x,y)=>new T.Vector2((234+x)/4,(1896+y)/4))
check('North FMc',north,([u,h,d])=>opposite(68.8-d,25.36+h,u-31.18),
  (x,y)=>new T.Vector2(x,y),actual(2,1),actual(1,1))

// South apron in the (823,2483) crop. These are the fitted cap joints,
// a check of the nine physical blocks, not independent camera controls.
const apron=new Stone(2)
balustrade(apron,35.2,33.251,19.339,9.6)
const rim=apron.geometry().attributes.position
const blocks=new Set()
for(let i=0;i<rim.count;i++){
  if(Math.abs(rim.getY(i)-34.4605)>.00001||Math.abs(rim.getZ(i)-19.3825)>.00001)continue
  blocks.add(rim.getX(i))
}
const xs=[...blocks].sort((a,b)=>b-a)
assert.equal(xs.length,18)
for(const [j,u] of [570,657,729,829,1086,1344,1430,1514].entries()){
  const l=xs[2*j+1],r=xs[2*j+2]
  assert(Math.abs(l-r-.005)<.00001)
  const centre=south((l+r)/2,34.4605,19.223)
  assert(Math.abs(centre.x*4-823-u)<.35)
}
console.log('South apron, nine cover stones, eight recorded joints')

// Visible edges of the two recesses. The marks are readings on a
// 640 px wide inspection of [3070:4038,879:2518] of the full plate.
// They also informed the shape. The back of the arch is inferred.
const nearLine=[[104,971],[112,931],[125,854],[145,778],[162,723],[177,676],[194,629],
  [206,592],[218,564],[228,548],[242,541],[254,539],[266,542],[278,553],[292,575],
  [302,601],[300,557],[304,496],[311,444],[317,403],[328,370],[338,347],[349,326],
  [362,310],[377,297],[395,289],[409,287],[424,290],[434,296],[448,312],
  [462,272],[477,247],[499,224],[521,209],[549,195],[587,182],[605,177]]
const recess=[[133,995],[144,890],[150,821],[164,768],[175,751],[188,748],[207,753],
  [220,762],[231,782],[255,681],[276,632],[295,605],[313,605],[341,614],[353,659],
  [366,714],[367,618],[370,524],[377,463],[391,413],[412,366],[438,343],[459,333],
  [476,335],[494,344],[510,361],[525,391],[530,358],[543,331],[555,318],[570,308],[601,306]]
function traceRms(path,marks){
  const distance=([x,y])=>{
    const p=new T.Vector2(3070+x*968/640,879+y*968/640).multiplyScalar(1440/4128)
    return Math.min(...path.slice(1).map((b,i)=>{
      const a=path[i],v=b.clone().sub(a)
      const t=p.clone().sub(a).dot(v)/v.lengthSq()
      return p.distanceToSquared(v.multiplyScalar(T.MathUtils.clamp(t,0,1)).add(a))
    }))
  }
  return Math.sqrt(marks.map(distance).reduce((a,b)=>a+b,0)/marks.length)
}
const bezels=[
  [[3195,2301],[3260,2333],[3228,2382],[3161,2352]],
  [[3513,2359],[3528,2336],[3576,2383],[3556,2404]],
  [[386,2177],[443,2164],[457,2215],[394,2228]],
  [[136,2156],[158,2175],[117,2219],[93,2196]]
]
for(const level of [1,2])for(const sign of [1,-1]){
  const b=new Stone(level)
  flyer(b,11.95,7.793,false,sign,true)
  const {position:p,milanUv:uv}=b.geometry().attributes
  const front=[],inner=[],glass=new Map()
  const at=i=>opposite(64+sign*(4.8+offset)-p.getZ(i),25.36+p.getY(i),p.getX(i)-31.18)
  const point=i=>new T.Vector3().fromBufferAttribute(p,i)
  for(let i=0;i<p.count;i++){
    if(uv.getZ(i)===CUSP&&Math.abs(uv.getY(i)+1.21)<1e-6&&Math.abs(p.getZ(i)-offset-.175)<1e-6){
      front.push(at(i))
      inner.push(at(i+(level===1?2:5)))
    }
    if(!i||uv.getZ(i)!==5||uv.getZ(i-1)!==5)continue
    const d=point(i-1).distanceTo(point(i))
    if(Math.abs(d-.21272)<1e-5||Math.abs(d-.16278)<1e-5){
      for(const j of [i-1,i])glass.set(point(j).toArray().join(),at(j).multiplyScalar(4128/1440))
    }
  }
  if(sign>0){
    const a=traceRms(front,nearLine),c=traceRms(inner,recess)
    console.log('North arch L'+level,nearLine.length,recess.length,'edge marks @1440 px, RMS',a.toFixed(2),c.toFixed(2))
    assert(front.length>20&&a<2.4&&c<4.1)
  }
  assert.equal(glass.size,8)
  for(const plate of (sign>0?bezels.slice(0,2):bezels.slice(2))){
    let sum=0
    for(const [x,y] of plate){
      const dot=new T.Vector2(x,y)
      let best=Infinity,key
      for(const [k,p] of glass){
        const d=dot.distanceToSquared(p)
        if(d<best){key=k;best=d}
      }
      glass.delete(key)
      sum+=best
    }
    const rms=Math.sqrt(sum/4)
    console.log('Lamp L'+level,sign,'full plate corner RMS',rms.toFixed(2))
    assert(rms<3.3)
  }
}
