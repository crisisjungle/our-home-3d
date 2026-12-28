import * as T from 'three'
import {west,westStreet,westWalk,westCrown,westObstacle,maskWest,westMaps} from '../../../../web/europe/prague/mala/west/index.js'
import {main,bays,top,behind,face,turrets} from '../../../../web/europe/prague/mala/west/profile.js'
import {masonry} from '../../../../web/europe/prague/vitus/mesh.js'
const keys=['sandgold','stucco','limestone','sash','plaster','ashlar','vault','timber','iron','oxide','tile','opal','gold','pantiles',...Object.keys(westMaps)]
const mats=Object.fromEntries(keys.map(k=>[k,new T.MeshBasicMaterial({side:T.DoubleSide})]))
const group=new T.Group(),b=masonry(group,mats)
west(b)
b.finish()
let tris=0,vertices=0
const texels=Object.values(westMaps).reduce((n,url)=>{
  const header=Buffer.from(url.split(',')[1].slice(0,64),'base64')
  if(header.toString('ascii',12,16)!=='VP8 ')throw Error('Unexpected WebP format')
  return n+header.readUInt16LE(26)*header.readUInt16LE(28)
},0)
const sizes={}
for(const m of group.children){
  const g=m.geometry
  const count=g.index.count/3
  sizes[m.name]=count
  tris+=count
  vertices+=g.attributes.position.count
  for(const attr of Object.values(g.attributes))if(!attr.array.every(Number.isFinite))throw Error(m.name+' invalid')
  if(g.index.array.some(id=>id>=g.attributes.position.count))throw Error(m.name+' bad indices')
  if(/smir|westParts/.test(m.name)&&!g.attributes.uv.array.every(t=>t>=0&&t<=1))throw Error(m.name+' UV')
}
console.log({tris,vertices,texels,sizes})
import {decode} from '../../../../web/europe/prague/survey.js'
import {sternWalk,sternberg,maskStern} from '../../../../web/europe/prague/mala/sternberg.js'
import fs from 'node:fs'
const {header,meshes}=decode(fs.readFileSync(projectRoot+'/web/europe/prague/data/city.bin'))
maskWest(meshes,header)
const masked={}
for(const [key,m] of Object.entries(meshes)){
  if(!m.superseded)continue
  for(let i=0;i<m.owners.length;i++)if(m.superseded[i]){
    const owner=header.features[m.owners[i]][0]
    const id=key+' #'+owner
    masked[id]=(masked[id]||0)+1
    if(owner!=='75106'&&owner!=='75003')throw Error('Unexpected West owner '+owner)
  }
}
console.log({masked})
maskStern(meshes,header)
const corridor=[]
for(const [key,m] of Object.entries(meshes)){
  if(!key.startsWith('wall')&&key!=='terrain')continue
  const g=new T.BufferGeometry()
  const indices=[]
  for(let t=0;t<m.indices.length;t+=3){
    if(m.superseded?.[t/3])continue
    const ids=m.indices.subarray(t,t+3)
    if(ids.every(i=>m.position[3*i]<-568)||ids.every(i=>m.position[3*i]>-492)
        ||ids.every(i=>m.position[3*i+2]<-242)||ids.every(i=>m.position[3*i+2]>-229))continue
    indices.push(...ids)
  }
  g.setAttribute('position',m.geometry.attributes.position)
  g.setIndex(indices)
  const mesh=new T.Mesh(g,mats.vault)
  mesh.name='IPR '+key
  corridor.push(mesh)
}
const ray=new T.Raycaster(),soil=corridor.find(m=>m.name==='IPR terrain')
function terrain(x,z){
  ray.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0))
  ray.far=55
  const hit=ray.intersectObject(soil,false)[0]
  if(!hit)throw Error('Missing terrain at '+[x,z])
  return hit.point.y
}
const east=new T.Group()
const kit=masonry(east,{...mats,stern:mats.sash,floor:mats.vault})
sternberg(kit,terrain)
kit.finish()
corridor.push(...group.children,...east.children)
const rounds=s=>Math.round(s*1e4)/1e4
const travel=(x,z)=>westWalk(x,z,terrain)??sternWalk(x,z,terrain)
let stations=0,step=0,lowest=Infinity,crossings=0,closed=0,unpaved=0,barriers=0
let details=0
function warn(...message){
  if(details++<12)console.warn(...message)
}
function track(points){
  let previous
  for(const [j,[x,z]] of points.entries()){
    const walk=travel(x,z)
    if(walk==null){
      warn('Closed',x,z)
      closed++
      continue
    }
    const eye=new T.Vector3(x,walk+1.6,z)
    if(previous){
      step=Math.max(step,Math.abs(eye.y-previous.y))
      ray.far=previous.distanceTo(eye)
      ray.set(previous,eye.clone().sub(previous).normalize())
      const hit=ray.intersectObjects(corridor,false)[0]
      if(hit){warn('Barrier',hit.object.name,hit.point.toArray().map(rounds));barriers++}
    }
    if(j%5===0){
      ray.far=11
      ray.set(eye,new T.Vector3(0,1,0))
      const hit=ray.intersectObjects(corridor,false)[0]
      if(hit)lowest=Math.min(lowest,hit.point.y-walk)
      if(x<-517.45&&x> -562.11&&z<face(x,0)[2]-1.22){
        ray.set(eye,new T.Vector3(0,-1,0))
        const paving=ray.intersectObjects(corridor,false)[0]
        if(!paving||Math.abs(paving.point.y-walk)>.0008){
          warn('Floor',x,z,paving?.object.name,paving?.point.y-walk)
          unpaved++
        }
      }
    }
    previous=eye
    stations++
  }
}
for(const d of [1.469,2.203,2.727]){
  const p=[]
  for(let x=-562.06;x<=-515.99;x+=.09)p.push([x,behind(x)+d])
  track(p)
}
for(const {left,right} of bays){
  const x=(left[0]+right[0])*.5,z=(left[1]+right[1])*.5
  const p=[]
  for(let v=z+.227;v>behind(x)+.74;v-=.081)p.push([x,v])
  track(p)
}
let seam=0
for(let d=-4.169;d<=-2.357;d+=.069){
  const [x,z]=main.plan(0,d)
  const a=westWalk(x,z,terrain),c=sternWalk(x,z,terrain)
  if(a===null||c===null)throw Error('Shared passage not open at '+d)
  seam=Math.max(seam,Math.abs(a-c))
  track(Array.from({length:19},(_,j)=>main.plan(-.565+.071*j,d)))
  crossings++
}
console.log({stations,crossings,lowest:rounds(lowest),step:rounds(step),seam,closed,unpaved,barriers})
import views from './views.json'
const room=views.find(p=>p.key==='smir29')
for(const {eye:[x,y,z]} of [room,room.fly]){
  const floor=westWalk(x,z,terrain)
  if(floor==null||westObstacle(x,z)||y-floor<1.44||y-floor>1.85)throw Error('S29 obstruction or height')
  console.log('S29 clearance',rounds(y-floor))
}

if(closed||barriers||unpaved||!Number.isFinite(lowest)||lowest<2.45||step>.03||seam>.0008){
  throw Error('The walking surface is discontinuous or blocked')
}
for(const [x,z] of [[-535.514,-231.476],[-532.578,-231.332],[-526.5,-231.676],[-563.96,-234.52]]){
  if(!westObstacle(x,z)||westWalk(x,z,terrain)!==null)throw Error('Footing or traffic guard is passable')
}
for(const [x,z] of turrets){
  if(westCrown(x,z)<40.376)throw Error('Missing finial height')
}

// Surface bins must decode without WebGL and without altering any of
// the existing pavement materials or their coordinates.
const road=new T.Group()
for(const key of ['lane','checker','kerb','kerbFace','pale']){
  const m=new T.Mesh(new T.BufferGeometry(),mats.sash)
  m.name='Malá Strana · '+key
  road.add(m)
}
westStreet(road)
let pavingTriangles=0
for(const mesh of road.children.slice(5)){
  const {position,uv}=mesh.geometry.attributes
  if(position.count%3||!uv.array.every(Number.isFinite)||!position.array.every(Number.isFinite)){
    throw Error('Invalid west pavement geometry')
  }
  for(let i=0;i<position.count;i++){
    if(position.getX(i)>-524.5||position.getZ(i)>-222.399)throw Error('Entered the adjoining pavement plan')
  }
  pavingTriangles+=position.count/3
}
if(!pavingTriangles||tris+pavingTriangles>60000||texels>4900000)throw Error('Invalid west geometry or material budget')
console.log({pavingTriangles,total:tris+pavingTriangles})

// A flat bottom face in IPR #75003 used to poke through the checker at
// this exact point. Include the unmodified roof batch in the test.
const checker=road.getObjectByName('Malá Strana · west · checker')
const roof=meshes.roofs
const roofIds=[]
for(let i=0;i<roof.owners.length;i++){
  if(roof.superseded[i]||header.features[roof.owners[i]][0]!=='75003')continue
  roofIds.push(...roof.indices.subarray(3*i,3*i+3))
}
const geo=new T.BufferGeometry()
geo.setAttribute('position',roof.geometry.attributes.position)
geo.setIndex(roofIds)
const rawRoof=new T.Mesh(geo,mats.vault)
for(const [x,z] of [[-525.351,-230.304],[-525.606,-230.128],[-525.019,-230.569],[-525.474,-230.01]]){
  ray.set(new T.Vector3(x,13,z),new T.Vector3(0,-1,0))
  ray.far=2.7
  if(ray.intersectObjects([rawRoof,checker])[0]?.object!==checker)throw Error('Uncovered kerb')
}

// Hand-picked landmarks at the full 960 px width. This is a fit check
// on selected details, independent of the floor walk. It does not score
// overall visual likeness, silhouette areas or unobserved surfaces.
import outer from '../letenska_views.json'
const perspective=(key,xyz)=>{
  const frame=[...views,...outer].find(p=>p.key===key)
  const {frame:[w,h],up,eye,target,fov,shift=0}=frame
  const cam=new T.PerspectiveCamera(fov,w/h,.052,2800)
  cam.up.fromArray(up)
  cam.position.fromArray(eye)
  cam.lookAt(...target)
  cam.projectionMatrix.elements[9]=-shift
  cam.updateMatrixWorld()
  const p=new T.Vector3(...xyz).project(cam)
  return [(1+p.x)*w/2,(1-p.y)*h/2]
}
function measure(label,xyz,controls,old){
 // Verify against an actual model vertex, including the roof trim and
 // the surveyed offsets. A detached analytic reference is insufficient.
 const intended=new T.Vector3(...xyz)
 let best=Infinity,nearest
 for(const obj of group.children){
   const pos=obj.geometry.attributes.position
   const v=new T.Vector3()
   for(let i=0;i<pos.count;i++){
     v.fromBufferAttribute(pos,i)
     const delta=v.distanceTo(intended)
     if(delta<best){best=delta;nearest=v.toArray()}
   }
 }
 if(best>.055)throw Error('Missing measured vertex '+label)
 xyz=nearest
 const distance=(k,p,q)=>Math.hypot(...perspective(k,p).map((v,i)=>v-q[i]))
 const errors=Object.entries(controls).map(([k,q])=>distance(k,xyz,q))
 const rms=m=>rounds(Math.sqrt(m.reduce((a,v)=>a+v*v,0)/m.length))
 const initial=old&&rms(Object.entries(controls).map(([k,q])=>distance(k,old,q)))
 console.log(label,{pixels:Object.fromEntries(Object.keys(controls).map((k,i)=>[k,rounds(errors[i])])),
   rms:rms(errors),...(old?{surveyRms:initial}:{})})
 if(old&&rms(errors)>=initial)throw Error('Reprojection regression on '+label)
}
const peak=top(4.486,31.191,.407)
measure('Bašta gable',peak,{stern0:[218,169],stern14:[106,229],stern16:[164,127],tom43:[129,369]},[-520.9,29.95,-235.7])
measure('Lantern tip',[-526.1,40.376,-231.4],{stern14:[29,70],tom43:[95,295]},[-526.1,37.8,-231.4])
measure('West arch',[-523.158,15.951,-232.014],{stern0:[98,541],stern14:[67,448],tom43:[125,527]})
measure('East arch',[-519.001,15.916,-231.784],{stern0:[205,539],stern14:[135,447],stern16:[153,557],tom43:[166,512]})
measure('Cellar stone',[-537.062,14.671,-236.977],{smir29:[389,621]})
measure('Cellar lintel',[-537.062,15.101,-237.136],{smir29:[369,566]})
measure('Window apex',[-539.4125,16.316,behind(-539.4125)+.144],{smir29:[191,321]})
