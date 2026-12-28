// Closed leaves, actual bearing of both feet, visible returns and stone
// assignments. Also report the original and fitted corners in Strebewek 10.
// terrace-figures-check.mjs covers the full connected components and links.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {volumeOf} from './west-contacts.mjs'
import {CARVE,WEATHER,Stone} from '../../../web/europe/milan/stone.js'
import {locations,spires} from '../../../web/europe/milan/spires.js'
import {bracketFigure} from '../../../web/europe/milan/terrace-figures.js'
import {bearing,seat,reach} from '../../../web/europe/milan/terrace-needles.js'
import {carvedLeaf,consoleContours,leafRuns,plinths} from '../../../web/europe/milan/terrace-console.js'

const photo=JSON.parse(readFileSync(new URL('./terrace-fit.json',import.meta.url)))
const camera=new T.PerspectiveCamera(photo.fov,3840/3008,.08,200)
camera.position.fromArray(photo.eye)
camera.up.fromArray(photo.up)
camera.lookAt(...photo.target)
camera.setViewOffset(3840,3008,0,1504*photo.shift,3840,3008)
camera.updateMatrixWorld()
const sides=[-1,1],oct=Math.PI/4
const point=(a,y,d,x=0)=>new T.Vector3(d*Math.sin(a)+x*Math.cos(a),y,d*Math.cos(a)-x*Math.sin(a))
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const ray=new T.Raycaster()
const mesh=g=>new T.Mesh(g,material)
function first(g,start,end){
  ray.set(start,end.clone().sub(start).normalize())
  return ray.intersectObject(g,false)[0]
}

// The apertures run through the relief only. The pier behind can be
// visible through them. Test the carved pieces in isolation first.
let pieces=0,clear=0
for(const [name,form] of Object.entries(consoleContours))for(const sign of sides){
  for(const bevel of name==='floret'?[false]:[true,false]){
    const b=new Stone(2)
    carvedLeaf(b,form,0,0,0,sign,1,1,.082,0xffffff,bevel)
    volumeOf(b,true,name)
    pieces++
    const leaf=mesh(b.geometry())
    for(const loop of form.loops.slice(1)){
      const centre=loop.reduce((sum,v)=>sum.add(v),new T.Vector2()).multiplyScalar(.001/loop.length)
      const tip=new T.Vector3(sign*centre.x,centre.y,.14),tail=tip.clone().setZ(-.05)
      assert(!first(leaf,tip,tail)&&!first(leaf,tail,tip),'Filled cut in '+name)
      clear++
    }
  }
}

const sites=locations().filter(t=>t.id>=60&&t.id<=63)
const cropped={
  61:{corners:[[332,649],[370,661],[390,647]],centre:[356,646],second:[658,655],joint:[[423,333],[505,357]]},
  62:{corners:[[328,631],[360,653],[409,634]],centre:[368,630],second:[86,627],joint:[[217,343],[289,314]]}
}
const prior=[0,0,0,.215,.218]
const rms=errors=>Math.sqrt(errors.reduce((sum,v)=>sum+v*v,0)/errors.length)
function project(site,geometry){
  const {id,x,z}=site,side=id===61?-1:1
  const a=bearing(id)+side*oct/2,origin=new T.Vector3(x,0,z)
  const ref=cropped[id],offset=id===61?3096:0
  const pixel=v=>{
    const p=v.clone().add(origin).project(camera)
    return [1920*(p.x+1)-offset,1504*(1-p.y)-625]
  }
  const project=(plate,s,t)=>{
    const [dx,dz,angle,w,l]=plate
    const corner=point(angle*Math.PI/180,0,t*l/2,s*w/2)
    return pixel(point(a,seat,reach+dz+corner.z,dx+corner.x))
  }
  const error=([u,v],[x,y])=>Math.hypot(u-x,v-y)
  const sequence=[[-1,-1],[-1,1],[1,1],[1,-1]].slice(id===61?1:0,id===61?4:3)
  const measure=plate=>({
    corners:rms(sequence.map(([s,t],j)=>error(project(plate,s,t),ref.corners[j]))),
    centre:error(project(plate,0,0),ref.centre)
  })
  const previous=measure(prior),current=measure(plinths[id])
  const other=error(pixel(point(a-side*oct,seat,reach)),ref.second)
  assert(current.corners<.61*previous.corners&&current.centre<=previous.centre)
  // Approximate endpoints on the stem, just under the lip. The
  // oblique face on G62 is ambiguous. Do not move the tower to match it.
  const geom=geometry.get(id),P=geom.attributes.position
  const forward=point(a,0,1),tangent=point(a,0,0,1)
  const joint=sides.map((s,j)=>{
    const prev=pixel(point(a,45.4135,.8925,.122*s))
    let top=null
    for(let k=0;k<P.count;k++){
      if(geom.attributes.milanUv.getY(k)!==1)continue
      const p=new T.Vector3().fromBufferAttribute(P,k)
      if(Math.abs(tangent.dot(p)-s*.122)>.00001||Math.abs(forward.dot(p)-.8925)>.00001)continue
      if(top===null||top.y<p.y)top=p
    }
    assert(top&&top.y>45.49)
    const current=pixel(top)
    return {old:error(prev,ref.joint[j]),now:error(current,ref.joint[j]),dx:current[0]-ref.joint[j][0]}
  })
  const seam={previous:rms(joint.map(p=>p.old)),current:rms(joint.map(p=>p.now)),dx:joint.map(p=>p.dx)}
  assert(seam.current<seam.previous)
  return {id,previous,current,other,seam}
}

// Keep 4 mm clear in the detailed mesh and 3 mm in the coarser loft.
// Test all sole samples, beyond the bounding centre used by the other test.
function support(id,side,lod){
  const b=new Stone(lod)
  bracketFigure(b,id,side)
  const [x,z,angle,w,l]=plinths[id]
  const F=new T.Matrix4().makeRotationY(angle*Math.PI/180).setPosition(x,0,z).invert()
  const margin=[]
  for(let k=0;k<b.p.length;k+=3){
    if(b.p[k+1]>=.005)continue
    const p=new T.Vector3().fromArray(b.p,k).applyMatrix4(F)
    margin.push(w/2-Math.abs(p.x),l/2-Math.abs(p.z))
  }
  assert(margin.length&&Math.min(...margin)>=(lod===2?.004:.003),'Sole over edge of '+id)
  return Math.min(...margin)
}

const levels=[],detailed=new Map()
for(const lod of [0,1,2]){
  const table=new Map()
  spires(new Stone(lod,table),sites)
  for(const [key,{geometry:g}] of table){
    const id=Number(key.match(/^南露台 (61|62) 尖塔$/)?.[1]),tag=g.attributes.milanUv
    const marked=new Set()
    for(let k=0;k<tag.count;k++){
      if(tag.getX(k)!==-61&&tag.getX(k)!==-62)continue
      assert(id&&-tag.getX(k)===id&&[WEATHER,CARVE].includes(tag.getZ(k)))
      marked.add(tag.getY(k))
    }
    if(!lod||!id){assert(!marked.size);continue}
    assert.deepEqual([...marked].sort(),[1,2,3,4,5,6])
    const side=id===61?-1:1,a=bearing(id)+side*oct/2,stone=mesh(g)
    const clearance=support(id,side,lod)
    let rays=0
    if(lod===2){
      detailed.set(id,g)
      assert.equal(leafRuns[id].length,4)
      for(const [k,[y,w,h]] of leafRuns[id].entries())for(const sign of sides){
        // Probe both turns of all four rows from front and side.
        const dx=sign*((id===61&&k?.027:.004)+.051*w)
        const target=point(a,y+.033*h,1.105,dx)
        for(const turn of [-.46,0,.46]){
          const from=point(a+turn,y+.03,2.26)
          const hit=first(stone,from,target)
          assert(hit&&hit.distance<from.distanceTo(target)+.1)
          assert.equal(tag.getY(hit.face.a),1,'Obstructed bracket')
          assert(hit.point.dot(point(a,0,1))>1.098,'Missing relief')
          rays++
        }
      }
    }
    levels.push({id,lod,clearance,rays})
  }
}
const measures=sites.filter(p=>plinths[p.id]).map(p=>project(p,detailed))
const centres=key=>rms(measures.flatMap(m=>[m[key].centre,m.other]))
const result={pieces,clear,levels,measures,centres:[centres('previous'),centres('current')]}
if(process.argv.includes('--json'))console.log(JSON.stringify(result))
else console.dir(result,{depth:5})
