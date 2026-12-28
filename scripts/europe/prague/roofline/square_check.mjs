// Horizontal tangencies of the round bay, physical balustrade gaps,
// structural register of the four fronts, and triangulated finial.
// All comparison coordinates are original image pixels. Report per-view
// residuals at a common 1200-pixel width. Keep V0 in its own source scale.
import assert from 'node:assert/strict'
import * as T from 'three'
import {masonry} from '../../../../web/europe/prague/vitus/mesh.js'
import {frame as segment} from '../../../../web/europe/prague/vitus/mesh.js'
import {axis,faceAxis,station,depth} from '../../../../web/europe/prague/mostecka/passage.js'
import {upper,petEnd,landing,bankWalk,cornerLines} from '../../../../web/europe/prague/mostecka/square.js'
import {dormers,spindle,stacks,courses} from '../../../../web/europe/prague/mostecka/gables.js'
import {roundBay} from '../../../../web/europe/prague/mostecka/roundBay.js'
import {corner} from '../../../../web/europe/prague/mostecka/oriel.js'
import controls from '../../../../web/europe/prague/mostecka/square.json' with {type:'json'}
import views from './angles.json' with {type:'json'}
import street from '../arcadeCameras.json' with {type:'json'}
const fit=views.find(s=>s.key==='roof19')
function project(source,w,h){
  const c=new T.PerspectiveCamera(source.fov,w/h,.01,1240)
  c.position.fromArray(source.eye)
  c.up.fromArray(source.up)
  c.lookAt(...source.target)
  c.setViewOffset(w,h,(source.hShift??0)*w/2,(source.shift??0)*h/2,w,h)
  c.updateMatrixWorld()
  return p=>{
    const v=new T.Vector3(...p).project(c)
    return [(1+v.x)*w/2,(1-v.y)*h/2]
  }
}
const P=project(fit,1920,2888)
function run(errors){
 const max=Math.max(...errors),rms=Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length)
 return {n:errors.length,rms:+rms.toFixed(3),max:+max.toFixed(3)}
}
const at=(u,d,y)=>axis(u,y,-d)

function make(fn){
  const group=new T.Group()
  const standIn=new T.MeshBasicMaterial({side:T.DoubleSide})
  const b=masonry(group,new Proxy({},{get:()=>standIn}))
  fn(b)
  b.finish()
  group.updateMatrixWorld()
  for(const {geometry:g} of group.children){
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index.array.every(v=>v<g.attributes.position.count))
  }
  return group
}
function probe(g,a,b){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  return new T.Raycaster(start,end.clone().sub(start).normalize(),.0001,start.distanceTo(end))
    .intersectObjects(g.children)[0]
}
const bay=make(roundBay),roof=make(corner)
const [cx,cz]=controls.origin
const frame=(a,r,y)=>[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r]
let clear=0,supports=0
for(const a of [2.756-1.086,2.756,2.756+1.086]){
  for(let i=0;i<=6;i++){
    const az=a+1.086*(i/6-.5)
    const contact=t=>probe(bay,frame(t,1.6,19.422),frame(t,1.123,19.422))
    assert.ok(contact(az),'missing baluster')
    supports++
    if(i===6)continue
    for(const frac of i===0?[.542,.567,.59]:i===5?[.409,.433,.456]:[.419,.516,.581]){
      assert.ok(!contact(az+1.086*frac/6),'closed balustrade')
      clear++
    }
  }
}

const fronts=[
  [[670,239],[897,188],[1076,151],[1362,91]],
  [[674,317],[901,268],[1081,227],[1365,176]],
]
const marks={
 u0:{h:1440,finial:[[454,276],[461,211],[465,147]],drum:[[130,1035],[126,1012],[148,755],[173,721],[173,648],[174,465],[196,407],[189,337],[171,297],[221,142]]},
 e2:{h:2560,finial:[[1759,224],[1761,107],[1759,0]],drum:[[978,1559],[969,1512],[999,1088],[1022,1029],[1019,912],[1003,577],[1035,488],[1023,374],[1003,315],[1057,35]]}
}
const actual=bay.children.find(c=>c.name.endsWith('bankOriel')).geometry.attributes.position
const rims=controls.drum.map(([y,r])=>{
 const a=[]
 for(let i=0;i<actual.count;i++){
   const x=actual.getX(i),z=actual.getZ(i)
   if(Math.abs(y-actual.getY(i))<.00007&&Math.abs(Math.hypot(x-cx,z-cz)-r)<.00008)a.push([x,y,z])
 }
 assert.ok(a.length>=50,'ring absent '+y)
 return a
})
const results={clear,supports}
function finial(q,marks,view,scale=1){
 const [u,d,...h]=q
 return run(h.map((y,i)=>{
   const [a,b]=marks[i],p=view(at(u,d,y))
   return Math.hypot(a-p[0],b===0?Math.max(0,p[1]):b-p[1])*scale
 }))
}
const before=[-1.438,.905,30.184,31.189,31.526]
const refs=[[984,1473.3],[983.9,1445.6],[984.8,1417.8]]
results.v0=[before,spindle].map(s=>finial(s,refs,P))
for(const [k,{h,finial:hv,drum}]of Object.entries(marks)){
 const source=street.find(c=>c.key===k),w=source.size
 const view=project(source,w,h)
 const r=results[k]={vane:[before,spindle].map(s=>finial(s,hv,view,1200/w))}
 r.bands=run(rims.map((ring,i)=>{
   const [x,y]=ring.map(view).sort((a,b)=>b[0]-a[0])[0]
   return Math.hypot(x-drum[i][0],y-drum[i][1])*1200/w
 }))
 if(k==='u0')r.pediments=run(dormers.map(([u,d,h],i)=>{
   const [x,y]=view(at(u,d-.171,h-.026))
   return Math.hypot(x-fronts[0][i][0],y-fronts[0][i][1])*1200/w
 }))
 assert.ok(r.vane[0].rms>r.vane[1].rms&&r.vane[1].rms<5)
 assert.ok(r.bands.rms<6)
}
for(const [u,d,y,w] of dormers){
  const hit=probe(roof,at(u,d+.51,y+.8),at(u,d+.51,y-.178))
  assert.ok(hit&&Math.abs(hit.point.y-y)<.03)
}
// Rasterise the actual tile faces into the local survey grid. Discard
// timber, covers and stacks by testing their atlas coordinates first.
const step=.051,cols=Math.ceil(19.7/step),n=Math.ceil(11.23/step)
const surface=new Float32Array(n*cols)
const g=make(courses).children.find(m=>m.name.endsWith('squareRoof')).geometry
const {uv,position:pos}=g.attributes
const vertices=Array.from({length:pos.count},(_,i)=>{
  const x=pos.getX(i),z=pos.getZ(i)
  return [station(x,z)/step,depth(x,z)/step,pos.getY(i),uv.getX(i)*1920,1440*(1-uv.getY(i))]
})
for(let i=0;i<g.index.count;i+=3){
 const tri=[0,1,2].map(j=>vertices[g.index.array[i+j]])
 if(!tri.every(([u,v,y,x,t])=>x>1184&&x<1298&&t>=180&&t<=226))continue
 const [[a,b,c],[d,e,f],[h,j,k]]=tri
 const den=(e-j)*(a-h)+(h-d)*(b-j)
 if(Math.abs(den)<1e-9)continue
 for(let col=Math.max(0,Math.floor(Math.min(a,d,h)));col<=Math.max(a,d,h);col++){
   for(let row=Math.max(0,Math.floor(Math.min(b,e,j)));row<=Math.max(b,e,j);row++){
     const u=col+.5-h,v=row+.5-j
     const s=((e-j)*u+(h-d)*v)/den,t=((j-b)*u+(a-h)*v)/den
     if(s< -1e-6||t< -1e-6||s+t>1.000001)continue
     const key=col+cols*row
     surface[key]=Math.max(surface[key],s*c+t*f+(1-s-t)*k)
   }
 }
}
let roofSamples=0,holes=0,min=Infinity,max=-Infinity
for(let i=0;i<cols;i++)for(let j=0;j<n;j++){
  const u=(i+.5)*step,d=(j+.5)*step
  if(u>=19.63||d>=10.98||u<Math.max(.018,-.765+(d-1.391)*.598))continue
  roofSamples++
  if(!surface[j*cols+i]){holes++;continue}
  const rise=surface[j*cols+i]-(27.949+.00145*u+(.6626+.000486*u)*d)
  min=Math.min(min,rise);max=Math.max(max,rise)
}
results.plane={holes,min,max}
assert.equal(holes,0)
assert.ok(min>.032&&max<.139)
results.stackRecesses=stacks.reduce((s,a)=>s+a[6].length,0)
results.samples=roofSamples
let seam=0,folds=0
for(let u=0;u<=1000;u+=2){
  const [x,y,z]=upper(axis,u,petEnd,.114)
  seam=Math.max(seam,Math.hypot(...faceAxis(u*.019676,15.972,.114).map((v,i)=>v-[x,y,z][i])))
  let up=Infinity
  for(let v=0;v<=petEnd;v+=2){
    const p=upper(axis,u,v,.114)
    if(p[1]>=up)folds++
    up=p[1]
  }
}
let openSteps=0,blockedSteps=0
for(const k of ['corner','house28','house26']){
  const line=cornerLines[k]
  const edge=k==='corner'?landing:segment(line.slice(0,2),line.slice(2))
  const limit=k==='corner'?.612:.361
  for(let u=.384;u<edge.w-.384;u+=.039){
    const [x,z]=edge.plan(u,limit-.019)
    assert.equal(bankWalk(x,z,()=>9),null)
    blockedSteps++
    const [xx,zz]=edge.plan(u,limit+.033)
    if(bankWalk(xx,zz,()=>9)===9)openSteps++
  }
}
results.walk={blockedSteps,openSteps}
assert.ok(openSteps>900&&blockedSteps>900)
results.seam=seam
results.folds=folds
console.log(JSON.stringify(results))
assert.ok(seam<.000035&&folds===0)
