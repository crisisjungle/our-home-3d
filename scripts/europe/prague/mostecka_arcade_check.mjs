// Run with Node 22+. Uses both registered photo poses without a camera refit.
// The image residuals are calibration checks, not independent survey accuracy.
import assert from 'node:assert/strict'
import * as T from 'three'
import poses from './arcadeCameras.json' with {type:'json'}
import {masonry} from '../../../web/europe/prague/vitus/mesh.js'
import fit from '../../../web/europe/prague/mostecka/square.json' with {type:'json'}
import {faceAxis as axis,arcades,arcadeBack as back,depth} from '../../../web/europe/prague/mostecka/passage.js'
import {openings,shopfronts,signs,shopBadge} from '../../../web/europe/prague/mostecka/arcade.js'

const frontBefore=[[.53,5.666,13.352,15.168],[7.497,12.899,13.41,15.187],[14.088,18.785,13.542,15.223]]
const shopsBefore=[[2.09,1.72],[10.842,1.79],[16.568,2.771]]
const observations={
  // Coordinates within each crop, TL offset and scale to original pixels.
  // Each triple is spring, crown and spring of the same intrados.
  u0:{crop:[310,962,1],h:1440,
    front:[[145,196],[286,109],[412,195],[494,198],[635,101],[796,194],[902,192],[1047,88],[1200,187]],
    // Only the horizontal position of the jamb is comparable with the
    // former rectangular panel. Its old head had no spring.
    jamb:[[374,296,-1],[739,266,-1],[1070,253,-1]],
    plates:[[846,152],[551,212],[1042,302]]},
  e2:{crop:[1550,1290,2290/1250],h:2560,
    front:[[157,242],[254,157],[352,243],[439,240],[575,127],[710,224],[822,222],[993,98],[1170,202]],
    jamb:[[531,337,1],[895,290,1],[1104,281,-1]],
    plates:[[763,177],[474,251],[1077,350]]},
}
const rms=list=>Math.sqrt(list.reduce((s,x)=>s+x*x,0)/list.length)
const rounded=v=>+v.toFixed(2)
const at=(u,h,d)=>new T.Vector3(...axis(u,h,-d))
const points=fit.plates
for(const [key,{crop,h,front,jamb,plates}] of Object.entries(observations)){
  const q=poses.find(c=>c.key===key),w=q.size
  const camera=new T.PerspectiveCamera(q.fov,w/h,.01,2000)
  camera.position.fromArray(q.eye)
  camera.up.fromArray(q.up)
  camera.lookAt(...q.target)
  camera.setViewOffset(w,h,(q.hShift||0)*w/2,(q.shift||0)*h/2,w,h)
  camera.updateMatrixWorld()
  const delta=(sample,location,onlyX=false)=>{
    const p=at(...location).project(camera)
    const x=(1+p.x)*w/2-crop[0]-sample[0]*crop[2]
    const y=(1-p.y)*h/2-crop[1]-sample[1]*crop[2]
    return Math.hypot(x,onlyX?0:y)*1200/w
  }
  const archErrors=spans=>spans.flatMap(([a,c,y,h],i)=>[[a,y],[(a+c)/2,h],[c,y]]
    .map(([u,v],k)=>delta(front[3*i+k],[u,v,-.168])))
  const a=archErrors(frontBefore),c=archErrors(arcades[0].arches)
  const j=jamb.map(([x,y,side],i)=>{
    const [u,width]=shopsBefore[i],[l,r,t]=openings[0][i]
    return [delta([x,y],[u+side*width/2,t,back-.156],true),delta([x,y],[side<0?l:r,t,back],true)]
  })
  const f=[rms(a),rms(c)],rear=[0,1].map(k=>rms(j.map(p=>p[k])))
  const platesNow=plates.map((p,i)=>delta(p,points[i]))
  console.log(key,'1200px RMS before / after',JSON.stringify({
    arch:f.map(rounded),arches:[0,3,6].map(i=>[a,c].map(e=>rounded(rms(e.slice(i,i+3))))),
    jambX:rear.map(rounded),jambs:j.map(row=>row.map(rounded)),plates:platesNow.map(rounded)}))
  assert.ok(f[1]<f[0]&&rear[1]<rear[0])
}
const group=new T.Group()
const fallback=new T.MeshBasicMaterial({side:T.DoubleSide})
const b=masonry(group,new Proxy({},{get:()=>fallback}))
const ground=()=>10.2
shopfronts(b,ground)
signs(b,ground)
shopBadge(b)
b.finish()
group.updateMatrixWorld()
for(const {geometry:g} of group.children){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
}
const ray=(a,c)=>{
  const dir=c.clone().sub(a)
  return new T.Raycaster(a,dir.clone().normalize(),.001,dir.length()).intersectObjects(group.children,false)
}
for(const d of [2.05,3.13,4.24])assert.equal(ray(at(.35,11.8,d),at(49.4,11.8,d)).length,0)
for(const {arches} of arcades)for(const [a,c] of arches){
  const u=(a+c)/2
  assert.equal(ray(at(u,11.9,-1),at(u,11.9,4.63)).length,0)
}
const reveals=openings.flat().map(([l,r])=>{
  const u=l+.367*(r-l),intersections=ray(at(u,11.931,4.6),at(u,11.931,6.2))
  assert.ok(intersections.length,'missing glass or door')
  const {x,z}=intersections[0].point,d=depth(x,z)
  assert.ok(d>back+.13,'recess occluded')
  return rounded(d-back)
})
console.log('Door or glazing recession, metres',reveals.join(', '))
