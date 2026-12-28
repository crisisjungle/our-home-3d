// 352690805, 640x360 public player. No original file or sampled surface
// is needed. Dfilm fixes the eye. The 14.292 s pose uses two old marks,
// while 11.35 s uses a transfer on stationary masonry outside the shrine.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {elements} from '../../../web/europe/milan/church.js'
import {Stone} from '../../../web/europe/milan/stone.js'
import {atticPoint,atticDrop,atticBase} from '../../../web/europe/milan/attic-frame.js'
import {guardCanopy} from '../../../web/europe/milan/guard-canopy.js'
import {volumeOf,connected} from './west-contacts.mjs'

const poses=JSON.parse(readFileSync(new URL('./close.json',import.meta.url)))
const eye=atticPoint(poses.find(v=>v[0]==='Dfilm')[1])
// Nominal f, held constant. Sensitivity is also reported for the extreme
// leave-one-frame-out focal estimates obtained by roof-evidence.py.
const f=1795
const name='飞扶壁龛盖 watch',station=name+' · Dfilm'
const rms=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)
const px=x=>+x.toFixed(2)

// SIFT inliers on wall, arch, joints and pier. One distinct coordinate
// pair per occupied 60 x 55 bin. No features from the central carving,
// overlay, controls or watermark are used. Columns u,v then u',v'.
const staticPairs=[
  [42.7,107.6,33.9,17.1],[24.8,148.7,16.1,57.8],[28.2,170.8,19.5,80.4],
  [45.7,223.1,37.3,132],[62,103.4,53.3,13],[61.4,116,52.7,25.8],
  [63.1,166.1,54.6,75.4],[60.2,241,52.4,150.5],[129,125.4,120.4,35],
  [131,215.4,122.9,125.6],[134,222.8,126,132.8],[196.7,217.4,188.5,127.4],
  [185.3,230.2,177,140.4],[401.4,98.6,394,9.8],[401.5,213.8,393.5,124.8],
  [420.5,98.5,412.6,9.4],[421.7,131.7,414.1,43.5],[533.6,100.5,526.9,12],
  [482,123.7,474.7,35],[506.9,219.1,498.9,130.7],[504,225.8,495.8,137.3],
  [547.1,97.4,540.8,8.1],[540.3,117,533.3,28.6],[545.1,218.6,537,129.7],
  [553,233.8,544.7,145.1],[553.8,277.9,545.2,189],[609.9,223.7,601.3,135.3],
  [602.6,295.5,593.4,206.9]
]
// Manual lower envelope on visible stone. Deliberately keep the left
// notch. Avoid the centre where the helmet crosses the back of the bed.
const marks=[
  [[235,225],[240,225],[245,222],[250,218],[255,209],[260,223],[265,235],
    [270,254],[275,266],[335,280],[345,280],[350,280],[355,270],[360,223],
    [365,218],[370,220],[375,220]],
  [[225,136],[231,136],[236,134],[241,129],[246,121],[251,132],[257,146],
    [262,165],[267,177],[327,191],[337,191],[342,191],[347,181],[352,134],
    [357,130],[362,131],[367,131]]
]

function cameras(focal){
  const make=(a,b)=>{
    const c=new T.PerspectiveCamera(360/Math.PI*Math.atan(180/focal),640/360,.1,500)
    c.position.fromArray(eye)
    const d=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b))
    c.lookAt(c.position.clone().add(d))
    c.updateMatrixWorld()
    return c
  }
  // Iterated pan and tilt only. No roll, translation, sensor shift or
  // re-fit to the measured lower outline.
  function solve(rows){
    let a=-.05,b=.58
    const errors=(c)=>rows.flatMap(([p,x,y])=>{
      const q=p.clone().project(c)
      return [320+320*q.x-x,180-180*q.y-y]
    })
    for(let j=0;j<6;j++){
      const r=errors(make(a,b)),u=errors(make(a+1e-6,b)),v=errors(make(a,b+1e-6))
      let xx=0,xy=0,yy=0,tx=0,ty=0
      for(let k=0;k<r.length;k++){
        const x=(u[k]-r[k])*1e6,y=(v[k]-r[k])*1e6
        xx+=x*x;xy+=x*y;yy+=y*y;tx+=x*r[k];ty+=y*r[k]
      }
      const det=xx*yy-xy*xy
      a-=(yy*tx-xy*ty)/det
      b-=(xx*ty-xy*tx)/det
    }
    const c=make(a,b)
    c.error=Math.SQRT2*rms(errors(c))
    return c
  }
  // calibrate-guard.py MARKS[8:10]. World axis and height are assumptions,
  // identical for the old and revised tabernacles.
  const front=solve([[1.227,.180,301,170],[1.55,.179,303,67]].map(([y,z,u,v])=>
    [new T.Vector3(49.014-1.34*z,37.112-atticDrop+1.34*y,17.503),u,v]))
  const other=solve(staticPairs.map(([x,y,u,v])=>[
    new T.Vector3(x/320-1,1-y/180,0).unproject(front),u,v]))
  return [front,other]
}

// Split only the new solid masonry into vertex-welded pieces. Check each
// shell, then actual triangle contact, not just enclosing rectangles.
function solids(lod,placement,wall,figure){
  const b=new Stone(lod)
  guardCanopy(b)
  const vertex=i=>b.p.slice(i*3,i*3+3)
  const key=i=>vertex(i).map(x=>Math.round(x*1e6)).join('/')
  const owners=new Map(),groups=[]
  for(let i=0;i<b.i.length;i+=3){
    const inds=b.i.slice(i,i+3)
    const parts=[...new Set(inds.map(key).map(k=>owners.get(k)).filter(Boolean))]
    let part=parts[0]
    if(!part){part={keys:new Set(),i:[]};groups.push(part)}
    for(const q of parts.slice(1)){
      part.i.push(...q.i)
      for(const k of q.keys){owners.set(k,part);part.keys.add(k)}
      q.i=[];q.keys.clear()
    }
    part.i.push(...inds)
    for(const k of inds.map(key)){owners.set(k,part);part.keys.add(k)}
  }
  const pieces=groups.filter(p=>p.i.length).map(({i},j)=>
    volumeOf({p:i.flatMap(vertex),i:i.map((_,t)=>t)},true,'Dfilm '+j))
  const seen=new Set([0])
  for(const i of seen)for(const [j,part] of pieces.entries())
    if(!seen.has(j)&&connected(pieces[i],part))seen.add(j)
  assert.equal(seen.size,pieces.length)
  assert.equal(pieces.length,lod===1?9:119)
  // Intersect the rear tenon with the actual gallery, in common coordinates.
  const local=placement.clone().invert().multiply(wall.matrixWorld)
  const g=wall.geometry.clone().applyMatrix4(local)
  const pier=volumeOf({p:g.attributes.position.array,i:g.index.array},false,'pier')
  assert(connected(pieces[0],pier),'Tenon clear of its bearing')
  // The lowest part of the tenon projects behind the helmet. Use a box
  // around every individual triangle of both carvings for a conservative
  // clearance bound. Subtracting global Y extrema would ignore that offset.
  const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  const box=new T.Box3(),axes=['x','y','z']
  const panels=pieces.flatMap(p=>p.faces.map(f=>f.box)).sort((a,b)=>a.min.y-b.min.y)
  let clearance=Infinity
  for(let i=0;i<figure.index.count;i+=3){
    for(let k=0;k<3;k++)
      points[k].fromBufferAttribute(figure.attributes.position,figure.index.array[i+k])
    box.setFromPoints(points)
    for(const a of panels){
      if(a.min.y-box.max.y>=clearance)break
      const d=axes.map(t=>Math.max(0,a.min[t]-box.max[t],box.min[t]-a.max[t]))
      clearance=Math.min(clearance,Math.hypot(...d))
    }
  }
  clearance*=placement.getMaxScaleOnAxis()
  assert(Number.isFinite(clearance)&&clearance>.03,'Canopy too close to helmet')
  return {closed:seen.size,triangles:b.i.length/3,clearanceMmAtLeast:px(1000*clearance)}
}

const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const ray=new T.Raycaster()
function mesh(g,m){
  const q=new T.Mesh(g,material)
  if(!g.boundingBox)g.computeBoundingBox()
  if(m)q.matrixWorld.copy(m)
  q.bounds=g.boundingBox.clone().applyMatrix4(q.matrixWorld)
  return q
}
function snapshot(lod){
  const {templates,chunks}=elements(lod)
  assert.equal(templates.get(name).matrices.length,15)
  assert.equal(templates.get(station).matrices.length,1)
  assert.equal(templates.get('飞扶壁龛盖 mantle').matrices.length,16)
  const template=templates.get(station),m=template.matrices[0]
  const revised=mesh(template.geometry,m),old=mesh(templates.get(name).geometry,m)
  const origin=new T.Vector3().setFromMatrixPosition(m)
  assert(origin.distanceTo(new T.Vector3(49.014,37.112-atticDrop,17.503))<1e-6)
  // Use the identical placement and all other meshes for both versions.
  const others=[...chunks.values()].map(g=>mesh(g))
  let wall,guard
  for(const [id,t] of templates)if(id!==station)for(const mat of t.matrices){
    const q=mesh(t.geometry,mat),p=new T.Vector3().setFromMatrixPosition(mat)
    if(id==='上层飞扶壁与穿廊'&&p.distanceTo(new T.Vector3(49.6,atticBase,19.24))<1e-5)wall=q
    if(id==='雕像 soldier watch'&&p.distanceTo(origin)<.03)guard=q
    others.push(q)
  }
  assert(wall&&guard)
  const local=guard.geometry.clone().applyMatrix4(m.clone().invert().multiply(guard.matrixWorld))
  console.log('LOD',lod,solids(lod,m,wall,local))
  return {old,revised,others}
}

// Intersect the projected mesh edges with a vertical screen line. Then
// walk up from the lowest crossing until the stone is actually visible.
// This excludes parts buried in the wall and hidden behind the figure.
function envelopes(q,cam,xs){
  const g=q.geometry,p=g.attributes.position
  const m=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    .multiply(q.matrixWorld)
  const uv=Array.from({length:p.count},(_,i)=>{
    if(p.getY(i)<1||p.getY(i)>1.7)return null
    const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m)
    return [320+320*v.x,180-180*v.y]
  })
  const limits=xs.map(()=>-Infinity)
  for(let j=0;j<g.index.count;j+=3)for(let k=0;k<3;k++){
    const a=uv[g.index.array[j+k]],b=uv[g.index.array[j+(k+1)%3]]
    if(!a||!b)continue
    for(let i=0;i<xs.length;i++){
      const x=xs[i]
      if((x<a[0])===(x<b[0]))continue
      const t=(x-a[0])/(b[0]-a[0])
      limits[i]=Math.max(limits[i],(1-t)*a[1]+t*b[1])
    }
  }
  return limits
}
function visible(q,others,camera,x,limit){
  // The former middle-distance model has no pendants. A cut may miss
  // its footprint entirely. Count the miss instead of inventing a pixel.
  if(!Number.isFinite(limit))return null
  for(let v=limit-.125;v>limit-50;v-=.25){
    ray.setFromCamera({x:x/320-1,y:1-v/180},camera)
    ray.far=10
    const hit=ray.intersectObject(q,false)[0]
    if(!hit)continue
    ray.far=hit.distance-1e-6
    if(!others.some(m=>ray.ray.intersectsBox(m.bounds)&&ray.intersectObject(m,false).length))
      return v+.125
  }
  assert.fail('Lost silhouette at '+x)
}

const posesByF=[1768.95,f,1851.35].map(cameras)
console.log('Registration RMS px (two old marks, 28 transferred points)',
  posesByF[1].map(cam=>px(cam.error)))
assert(posesByF[1][1].error<.65)
for(const lod of [1,2]){
  const {old,revised,others}=snapshot(lod)
  for(const [frame,points] of marks.entries()){
    const xs=points.map(([x])=>x)
    const raw=[old,revised].map(q=>posesByF.map(cams=>envelopes(q,cams[frame],xs)))
    const rows=[old,revised].map((q,j)=>{
      const clipped=raw[j][1].map((v,i)=>visible(q,others,posesByF[1][frame],xs[i],v))
      const delta=clipped.flatMap((v,i)=>Number.isFinite(raw[0][1][i])?[v-points[i][1]]:[])
      const range=raw[j].map((vals,h)=>px(rms(vals.flatMap((v,i)=>
        Number.isFinite(raw[0][h][i])?[v-points[i][1]]:[]))))
      // Exclude the rear and the left notch as a separate sensitivity test.
      // The six outermost points stay clear of the helmet and the dark return.
      const ends=lod===2?[0,1,2,14,15,16].map(i=>clipped[i]-points[i][1]):null
      return {visibleRms:px(rms(delta)),outerRms:ends&&px(rms(ends)),
        max:px(Math.max(...delta.map(Math.abs))),
        rawRms:range,visibleY:clipped.map(v=>v===null?null:px(v))}
    })
    console.log('LOD',lod,frame?'11.35 s':'14.292 s','old, new',JSON.stringify(rows))
    assert(rows[1].visibleY.every(Number.isFinite))
    if(lod===2){
      assert(rows[0].visibleY.every(Number.isFinite))
      assert(rows[1].outerRms<3&&rows[1].visibleRms<5)
      assert(rows[1].rawRms.every((r,i)=>r<rows[0].rawRms[i]))
    }
    assert(rows[1].visibleRms<rows[0].visibleRms)
  }
}
