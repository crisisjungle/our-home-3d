// Project actual sash reveals, not the bounding box. V0 (camera roof19)
// supplies the east elevation fit. U0 and E2 supply the front. The joint
// street calibration in square.py includes visible sash observations.
import assert from 'node:assert/strict'
import * as T from 'three'
import {axis,eastExit} from '../../../../web/europe/prague/mostecka/passage.js'
import {tiers,octagon,corner} from '../../../../web/europe/prague/mostecka/oriel.js'
import {masonry} from '../../../../web/europe/prague/vitus/mesh.js'
import street from '../arcadeCameras.json' with {type:'json'}
import views from './angles.json' with {type:'json'}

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
const portal=({u,d0,d1,spring,crown})=>{
 const marks=[[944,1806],[918,1781],[890,1806]]
 return run([[d0,spring],[(d0+d1)/2,crown],[d1,spring]].map(([d,y],i)=>{
   const [x,v]=P(at(u,d,y))
   return Math.hypot(marks[i][0]-x,marks[i][1]-v)
 }))
}
const prior=portal({u:-1.865,d0:2.204,d1:5.272,spring:13.147,crown:14.165})
const after=portal(eastExit)
const errors={}
for(const [key,first,w,h,marks] of [
 ['roof19',0,1920,2888,[
   [[961,1700,1737],[981,1700,1738],[1000,1699,1737]],
   [[961,1621,1656],[981,1621,1656],[1000,1621,1656]],
   [[961,1544,1578],[981,1545,1579],[1000,1545,1579]]]],
 ['u0',3,1920,1440,[
   [[375,842,949],[438,843,953]],
   [[390,627,720],[452,629,724]],
   [[405,430,515],[464,432,517]]]],
 ['e2',3,3840,2560,[
   [[1668,1205,1389],[1771,1203,1386]],
   [[1674,837,992],[1771,828,989]],
   [[1679,497,639],[1775,484,633]]]],
]){
 const shot=key==='roof19'?P:project(street.find(s=>s.key===key),w,h)
 const series=[]
 for(const [i,[low,high]] of tiers.entries())for(const [k,[u,t,b]] of marks[i].entries()){
   for(const [height,Y] of [[low,b],[high,t]]){
     const a=new T.Vector3(...octagon(first+k,height))
     const m=a.lerp(new T.Vector3(...octagon(first+k+1,height)),.5)
     const [x,y]=shot(m.toArray())
     series.push(Math.hypot(x-u,y-Y)*1200/w)
   }
 }
 errors[key]=run(series)
}
const group=new T.Group()
const b=masonry(group,new Proxy({},{get:()=>new T.MeshBasicMaterial({side:T.DoubleSide})}))
corner(b)
b.finish()
let faces=0
for(const {geometry:g} of group.children){
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
 faces+=g.index.count/3
}
const ray=new T.Raycaster()
function test(start,end){
 const a=new T.Vector3(...start),b=new T.Vector3(...end)
 ray.far=b.distanceTo(a)
 ray.set(a,b.sub(a).normalize())
 return ray.intersectObjects(group.children)[0]
}
let clear=0
for(let i=0;i<=26;i++)for(let j=0;j<=10;j++){
 const y=9.986+.21*j,d=3.031+.064*i
 assert.ok(!test(at(-2.54,d,y),at(.34,d,y)))
 clear++
}
let enclosed=0
for(let i=0;i<=33;i++)for(let j=0;j<=48;j++){
 const d=3.031+1.704*i/33,u=-1.795+j*.036
 const hit=test(at(u,d,12.6),at(u,d,15.48))
 assert.ok(hit,'transverse barrel hole '+[d,u])
 enclosed++
}
console.log(JSON.stringify({prior,after,errors,faces,clear,enclosed}))
assert.ok(after.rms<3&&after.rms<prior.rms*.23)
