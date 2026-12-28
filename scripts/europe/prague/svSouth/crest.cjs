// node scripts/europe/prague/svSouth/crest.cjs
const assert=require('node:assert/strict')
const fs=require('node:fs')
const T=require('three')
const {load,root}=require('./model.cjs')
const refs=require('./crest.json')
const api=load()
const bin=fs.readFileSync(root+'/web/europe/prague/data/city.bin')
const {header,meshes}=api.decode(bin)
api.westBase(meshes,header)
const dome=api.cupola(meshes,header)
const wall=api.maskSvSouth(meshes,header)
assert.deepEqual(wall.westReport,{survey1:[265,36],survey2:[911,69],survey3:[5,0]})
const q=api.survey({...meshes,nicholasCrown:dome.survey,nicholasAttic:wall.survey},header,[],{pavingMask:false})
const group=wall.gable
group.updateMatrixWorld(true)
const triangle=new T.Triangle(),ray=new T.Raycaster()
let triangles=0,rays=0,voids=0
for(const {geometry:g,material:m} of group.children){
  const v=g.attributes.position,ix=g.index.array
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
  if(m.name==='crest')assert(g.attributes.uv.array.every(x=>x>=0&&x<=1))
  for(let j=0;j<ix.length;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2]
    assert(Math.max(a,b,c)<v.count)
    triangle.setFromAttributeAndIndices(v,a,b,c)
    assert(triangle.getArea()>1e-8,m.name+' '+j/3)
    triangles++
  }
}
assert.equal(triangles,104610)
function at(u,h,d){
  const [x,z]=api.world(u,d)
  return new T.Vector3(x,h+api.y0,z)
}
const normal=at(0,0,0).sub(at(0,0,1))
function depth(u,h,material){
  ray.set(at(u,h,4),normal)
  const hit=ray.intersectObjects(group.children,false)[0]
  assert(hit,'Missing '+[u,h])
  if(material)assert.equal(hit.object.material.name,material,'Surface at '+[u,h])
  rays++
  return 4-hit.distance
}
for(const sign of [1,-1]){
  for(const [a,b,s]of [[7.917,10.68,false],[10.68,13.48,true]]){
    const list=api.spindles(a,b,s)
    assert.equal(list.length,6)
    for(let i=0;i<6;i++){
      const x=list[i]
      assert(depth(sign*x,24.168,'trim')>api.railD(x)+.091)
      if(!i)continue
      const mid=(x+list[i-1])*.5
      assert(depth(sign*mid,24.168)<api.railD(mid)-.36,'Closed rail '+[sign,mid])
      voids++
    }
  }
  assert(depth(sign*10.68,24.168)>.816)
  for(const [x,,tip,d]of api.urns){
    const {id,y}=q.lookup(...api.world(sign*x,d))
    assert.equal(id,'76469')
    assert(Math.abs(y-tip-api.y0)<.12,'Wrong finial '+[x,y])
  }
}
for(let i=0;i<12;i++){
  const j=(i%3)+1,t=2*Math.PI*(Math.floor(i/3)/4+j/16)
  const [,y,d]=api.cross
  const z=depth(.453*Math.cos(t),y+.453*Math.sin(t),'gilding')
  assert(z>d-.085&&z<d+.086)
}
const [x,y,d]=api.cross
assert(Math.abs(q.lookup(...api.world(x,d)).y-api.y0-y-.816)<.001)
for(const u of [-.722,-.08,.08,.722])assert(depth(u,y,'gilding')>d)
for(const h of api.westTransoms)assert(depth(.313,h,'trim')>-.102)
for(const u of [0,.796,-.796])assert(depth(u,17.68,'trim')>-.092)
for(const [u,h]of [[-.73,33.492],[.34,33.485],[-.4,33.502],[0,34.104]])depth(u,h,'gilding')
for(const [u,h]of [[.055,30.687],[0,29.72],[-.132,29.178],[.116,28.33],[.21,22.911],
 [.308,31.56],[.318,27.64],[.173,26.539]])depth(u,h,'crest')

// Independent pixel readings, in the two 6016x4016 originals and the
// 960x711 V88 frontal return. Compare physical control points. The V88
// camera was not refined on this wall. Report its raw residual separately.
const old=[
 [0,39.26,.023],[0,38.432,.023],[-.892,38.432,.023],[.892,38.432,.023],[0,36.124,.023],
 [0,35.492,.136],[0,33.221,.549],[0,30.68,.224],[0,28.088,.224],
 [-4,36.2,-.52],[4,36.2,-.52],[-5.24,35.124,-.52],[5.24,35.124,-.52]
]
const now=[
 [x,y+.816,d],[x,y,d],[x-.826,y,d],[x+.826,y,d],[x,37.035,d],
 [0,api.crown(0),.315],[0,33.521,.264],[0,30.974,-.119],[0,28,-.119],
 ...api.urns.flatMap(([u,,h,z])=>[[-u,h,z],[u,h,z]])
]
const pixels={
 38:[[3989,2123],[3991,2185],[3935,2187],[4046,2184],[3990,2342],[4014,2472],
   [4012,2601],[4002,2785],[3995,2999],[3733,2381],[4293,2364],[3634,2435],[4372,2418]],
 43:[[5101,2596],[5101,2674],[5031,2676],[5173,2674],[5100,2879],[5129,3044],
   [5125,3205],[5109,3448],[5095,3723],[4767,2928],[5490,2908],[4636,2995],[5590,2977]],
 88:[[329,332.6],[329.4,340],[322,340],[337,340],[330.2,360],[325.4,378],[326.8,395.4],
   [328,420.4],[328,448.4],[289.6,364.8],[365.2,369.6],[277.8,376],[377.8,374]]
}
function residual(key){
  const {size,pose:p}=refs[key],{w,h}=p
  const c=new T.PerspectiveCamera(p.fov,w/h,.1,3000)
  c.up.set(...p.up);c.position.set(...p.eye);c.lookAt(...p.target)
  c.setViewOffset(w,h,w*p.hShift/2,h*p.shift/2,w,h)
  c.updateProjectionMatrix();c.updateMatrixWorld(true)
  const f=key===88?0:.5
  function rms(points){
    const offsets=points.map((pt,i)=>{
      const v=at(...pt).project(c)
      const [u,y]=pixels[key][i]
      return [(v.x+1)*w/2-w*(u+f)/size[0],(1-v.y)*h/2-h*(y+f)/size[1]]
    })
    const mean=i=>offsets.reduce((s,t)=>s+t[i],0)/points.length
    const score=(u,v)=>+Math.sqrt(offsets.reduce((s,[x,y])=>s+(x-u)**2+(y-v)**2,0)/points.length).toFixed(3)
    return {raw:score(0,0),centred:score(mean(0),mean(1))}
  }
  return [rms(old),rms(now)]
}
const reprojection=Object.fromEntries([38,43,88].map(k=>[k,residual(k)]))
console.log(JSON.stringify({triangles,clipped:wall.westReport,rays,voids,reprojection}))
for(const k of [38,43]){
  const [prev,next]=reprojection[k]
  assert(next.raw<1.7&&next.raw<prev.raw*.282,'Source pose mismatch '+k)
}
