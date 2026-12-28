// node scripts/europe/prague/svSouth/check.cjs
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const T=require('three')
const camera=require('./faith.json')
const {load,make,root}=require('./model.cjs')
const api=load()
const {header,meshes}=api.decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
// In the composite city westBase edits the original west wall before
// the cupola and southern elevation masks. Test this order explicitly.
api.westBase(meshes,header)
const dome=api.cupola(meshes,header)
const state={}
for(const [name,m] of Object.entries(meshes))state[name]={
  position:m.position,indices:m.indices,owners:m.owners,retired:m.retired,prior:m.superseded?.slice()
}
function heights(attic){
 const all={...meshes,nicholasCrown:dome.survey,...(attic?{nicholasAttic:attic}:{})}
 const q=api.survey(all,header,[],{pavingMask:false})
 const values=[]
 for(let i=0;i<=220;i++)for(const d of [-1.41,-.25,.63,1.17,1.81,2.54,3.17,4.18,6.51,8.42]){
   const [x,,z]=api.point(api.width*i/220,12,d)
   const {id,y}=q.lookup(x,z)
   values.push([id,y,q.walk(x,z),q.height(x,z)])
 }
 const eyes=[camera.eye,[-573,0,-141],[-611,0,-141],[-635,0,-153],[-640,0,-142],[-594,0,-139]]
 for(const [x,,z] of eyes)for(let j=0;j<24;j++){
   const a=j*Math.PI/12,X=x+.31*Math.cos(a),Z=z+.31*Math.sin(a)
   assert(q.height(X,Z)-q.walk(X,Z)<1.09,'Inaccessible viewpoint '+[x,z,X,Z])
 }
 const [X,H,Z]=camera.eye
 assert(Math.abs(H-q.walk(X,Z)-1.63)<.12,'V25 at wrong height')
 const south=api.landings.at(-1)
 for(let i=0;i<south.n;i++){
   const r=api.step(south,i)
   const g=api.doorstep(...api.world(south.x,r.d-.03))
   assert(Math.abs(g-(18.55+r.y))<.001,'Lost west landing '+i)
 }
 return {q,values}
}
const before=heights()
const mask=api.maskSvSouth(meshes,header)
assert.equal(api.maskSvSouth(meshes,header),mask)
for(const [key,m]of Object.entries(meshes)){
 const prev=state[key]
 for(const k of ['indices','owners','position'])assert.equal(m[k],prev[k])
 if(!m.superseded)continue
 for(let j=0;j<m.superseded.length;j++){
   if(m.superseded[j]===(prev.prior?.[j]??0))continue
   assert.equal(m.superseded[j],1)
   assert.equal(header.features[m.owners[j]][0],'76469','Wrong church on '+key)
 }
}
assert.deepEqual(mask.report,{wall0:[3,5],survey1:[2262,104],survey2:[2184,5],survey3:[91,0]})
const after=heights(mask.survey)
for(const [i,v] of after.values.entries()){
 const prev=before.values[i]
 assert.equal(v[2],prev[2],'Changed walking surface '+i)
 if(i%10>=3)assert.deepEqual(v,prev,'Changed outside church '+i)
}
const group=make(api)
const lights=api.reliefLighting(group,before.q.walk)
assert.equal(lights.sources,12)
group.updateMatrixWorld(true)
let triangles=0,returns=0
const tri=new T.Triangle()
for(const {geometry:g,key,material} of [...group.children,...mask.parts]){
 const name=key||material.name
 const v=g.attributes.position
 for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),name)
 if(name==='photo')assert(g.attributes.uv.array.every(n=>n>=0&&n<=1),'Bad UV')
 if(!key)assert(g.attributes.lamplight.array.every(k=>k>=0&&k<=1),'Bad lighting')
 const idx=g.index?.array
 const count=idx?.length??v.count
 for(let i=0;i<count;i+=3){
    const a=idx?.[i]??i,b=idx?.[i+1]??i+1,c=idx?.[i+2]??i+2
    assert(Math.max(a,b,c)<v.count,name)
    tri.setFromAttributeAndIndices(v,a,b,c)
    assert(tri.getArea()>1e-8,name+' degenerate triangle '+i/3+' '+JSON.stringify(tri))
    if(key)returns++
    else triangles++
 }
 if(!key){
   g.computeBoundingBox()
   const {min,max}=g.boundingBox
   assert(min.x>=-627.01&&max.x<=-569.7789&&min.y>=11.81&&max.y<=46.431,name+' '+JSON.stringify({min,max}))
 }
}
assert(group.children.length===2&&triangles<78000)
const ray=new T.Raycaster()
let hits=0
function first(x,y,lo,hi){
 const origin=new T.Vector3(...api.point(x,y,1.4))
 ray.set(origin,new T.Vector3(0,0,-1))
 const hit=ray.intersectObjects(group.children,false)[0]
 assert(hit,'Hole at '+[x,y])
 const d=1.4-hit.distance
 assert(d>=lo&&d<=hi,'Bad surface at '+[x,y,d,lo,hi])
 hits++
}
for(let j=0;j<8;j++){
 for(const upper of [true,false]){
   if(!upper&&j===6)continue
   const [a,c,y,s]=api.bounds(j,upper)
   for(const r of [.248,.563,.837])first(a+(c-a)*r,y+(s-y)*.835,-1.008,-.728)
 }
 const low=j<5?16.357:15.83
 first(api.plinth[j]+.118,low,-.41,-.166)
}
for(const x of [1.853,8.567,12.347,16.942,24.074,31.955,38.796,47.649,52.384]){
 for(const y of [15.447,16.419,17.525])first(x,y,-.108,-.101)
}
const c=new T.PerspectiveCamera(camera.fov,camera.w/camera.h,.092,3200)
c.position.set(...camera.eye)
c.up.set(...camera.up)
c.lookAt(...camera.target)
c.setViewOffset(camera.w,camera.h,0,camera.shift*camera.h/2,camera.w,camera.h)
c.updateProjectionMatrix()
c.updateMatrixWorld(true)
// Actual rays must strike separate textured surfaces at the source
// coordinates of the eyes, chalice, foot, putti and gilded cross.
let samples=0,worst=0
for(const [x,y]of [[470,533],[339,555],[425,898],[331,986],[629,938],
 [568,458],[556,604],[573,668],[473,757],[462,1131],[181,850],[468,365]]){
 const uv=new T.Vector2(2*x/camera.w-1,1-2*y/camera.h)
 const expected=new T.Vector3(...api.faithPoint(x,y,-.3)).project(c)
 assert(Math.hypot(uv.x-expected.x,uv.y-expected.y)<1e-5,'Stale V25 calibration')
 ray.setFromCamera(uv,c)
 const h=ray.intersectObjects(group.children,false)[0]
 assert.equal(h?.object.material.name,'photo','Obscured detail at '+[x,y])
 const err=Math.hypot(h.uv.x*1536-x,h.uv.y*1536-y)
 assert(err<3.4,'Misregistered '+[x,y,err])
 worst=Math.max(worst,err)
 samples++
}
let railSpindles=0,railVoids=0,slots=0
for(const [a,b,...spindles] of api.rails){
  for(const [j,p]of spindles.entries()){
    const u=api.along(p),h=43.572-.00429*u-.568
    first(u,h,-.61,-.413)
    railSpindles++
    if(j===0)continue
    const x=api.along((p+spindles[j-1])*.5)
    ray.set(new T.Vector3(...api.point(x,h,1.4)),new T.Vector3(0,0,-1))
    assert(!ray.intersectObjects(group.children,false).length,'Blocked rail interval '+[a,b,x])
    railVoids++
  }
}
for(const [p,r,c]of api.vents){
 const u=api.along(p)
 const last=u>api.width
 first(last?api.width-.065:u,last?40.403:48-.02*c-.23,-1.56,-1.557)
 slots++
}
let casts=0
for(const u of [2.836,5.35,9.86,14.12,18,22,31,33.2,37.525,42.1,45.18,49.89,50.035,55.4]){
 for(const d of [-.665,-.521,.051]){
   const [x,,z]=api.point(u,59,d)
   ray.set(new T.Vector3(x,59,z),new T.Vector3(0,-1,0))
   const h=ray.intersectObjects(group.children,false)[0]
   assert(h,'Missing roof '+[u,d])
   const v=after.q.lookup(x,z)
   assert.equal(v.id,'76469')
   assert(Math.abs(v.y-h.point.y)<.012,'Height '+[x,z,v.y,h.point.y])
   casts++
 }
}
console.log(JSON.stringify({casts,railSpindles,railVoids,slots,coverage:mask.report,triangles,returns,lights,heightSamples:before.values.length,
 westTreads:api.landings.at(-1).n,facade:hits,photoChecks:samples,worstUV:+worst.toFixed(3)}))
dome.dispose()
