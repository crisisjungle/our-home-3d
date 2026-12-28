// Native image-space check for the two west-aisle pinnacles, all three LODs.
// Optional argument: camera JSON from west-needles-fit.py --views FILE.
import assert from 'node:assert/strict'
import wide from './flank/wide.json' with {type:'json'}
import {registered} from './flank/wide-view.mjs'
import {readFileSync} from 'node:fs'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {Stone} from '../../../web/europe/milan/stone.js'
import {locations,spires} from '../../../web/europe/milan/spires.js'
import {elements} from '../../../web/europe/milan/church.js'
import {volumeOf,connected} from './west-contacts.mjs'

const pair=locations().filter(q=>q.id===59||q.id===86)
assert.equal(pair.length,2)
const height={59:1.62,86:1.40}

function validate(lod){
  const templates=new Map()
  spires(new Stone(lod,templates),pair)
  assert.equal(templates.size,3)
  const bases=templates.get('北廊柱基').matrices
  assert.equal(bases.length,1)
  assert.deepEqual(bases[0].elements.slice(12,15),[11.2,0,-18.804])
  for(const {id,x,base,z,tip} of pair){
    assert.deepEqual([x,base,z,tip],[11.2,30.214,id===59?18.804:-18.804,48.438])
    const {geometry:g,matrices}=templates.get('西侧首跨尖塔 '+id)
    assert.equal(matrices.length,1)
    assert.deepEqual(matrices[0].elements.slice(12,15),[x,base,z])
    const xyz=g.attributes.position
    const floor=tip-base-height[id]
    const body=[],slab=[],levels=[]
    let top=0
    let count=0
    for(let j=0;j<g.index.count;j+=3){
      const a=g.index.array.subarray(j,j+3)
      const yr=Array.from(a,i=>xyz.getY(i))
      const lo=Math.min(...yr),hi=Math.max(...yr)
      top=Math.max(hi,top)
      if(lo>=floor-.13&&hi<=floor+.002&&a.every(i=>Math.abs(Math.abs(xyz.getX(i))-.2035)<.0001))slab.push(...a)
      else if(lo>=floor-.034)body.push(...a)
      // Every section from the first octagonal collar to the slab must
      // meet the next. Check actual triangle intersections at the feet.
      if(hi>9.93&&lo<floor)levels.push([lo,hi])
      if(hi>floor+.5&&lo<floor+height[id]*.84){
        for(const i of a)if(xyz.getZ(i)>.27)count++
      }
    }
    assert.equal(count>0,id===59,'South-only extended arm')
    assert(Math.abs(top-tip+base)<1e-5)
    let last=9.96
    for(const [lo,hi] of levels.sort((a,b)=>a[0]-b[0])){
      assert(lo<last+1e-4,'Break in shaft')
      last=Math.max(last,hi)
    }
    assert(last>=floor)
    const mesh=indices=>volumeOf({p:indices.flatMap(i=>[xyz.getX(i),xyz.getY(i),xyz.getZ(i)]),
      i:indices.map((_,i)=>i)},0,'first '+id)
    const feet=mesh(body)
    assert(connected(feet,mesh(slab)),'Foot misses top step '+id)
    assert(Math.abs(feet.bounds.min.y-floor)<.023)
    const faces=g.index.count/3
    assert(faces<=[336,1720,22300][lod])
    console.log('LOD',lod,'G'+id,faces,'faces, bottom',feet.bounds.min.y.toFixed(4),
      'top',(base+top).toFixed(4),'raised arm samples',count)
  }
}
for(let lod=0;lod<3;lod++)validate(lod)

// Binary geometry masks at pixel centres, independent of colour grading.
// This is the two-spire / west-screen overlap, not the whole scene. The
// eleven camera rays in west-gables-occlusion.mjs include all neighbours.
function projection(view){
  const [key,eye,target,fov,,up,dx,dy]=view
  const h={Sk19:1280,Ob6:1440,Pe5:1440,Pa8:2560}[key]
  const camera=new PerspectiveCamera(fov,1920/h,.1,350)
  if(dx||dy)camera.setViewOffset(1920,h,960*dx,h*.5*dy,1920,h)
  camera.position.set(...eye)
  camera.up.set(...up)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const clip=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
  return ([geometry,matrix])=>{
    const pos=geometry.attributes.position
    const m=clip.clone().multiply(matrix)
    const pts=Array.from({length:pos.count},(_,i)=>{
      const p=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(m)
      return [(1+p.x)*960,(1-p.y)*h*.5,p.z]
    })
    return {pts,indices:geometry.index.array}
  }
}

function mask(list,x,y){return raster(list,x-15,y-42,31,134)}

function raster(list,x0,y0,w,h){
  const d=new Float64Array(w*h).fill(Infinity)
  for(const {pts,indices} of list)for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=pts[indices[i]],[e,f,g]=pts[indices[i+1]],[p,q,r]=pts[indices[i+2]]
    const l=Math.max(0,Math.ceil(Math.min(a,e,p)-x0-.5))
    const u=Math.min(w-1,Math.floor(Math.max(a,e,p)-x0-.5))
    if(l>u)continue
    const t=Math.max(0,Math.ceil(Math.min(b,f,q)-y0-.5))
    const v=Math.min(h-1,Math.floor(Math.max(b,f,q)-y0-.5))
    const area=(e-a)*(q-b)-(p-a)*(f-b)
    if(t>v||Math.abs(area)<1e-12)continue
    for(let j=t;j<=v;j++)for(let k=l;k<=u;k++){
      const dx=x0+k+.5-a,dy=y0+j+.5-b
      const m=(dx*(q-b)-dy*(p-a))/area
      const n=(dy*(e-a)-dx*(f-b))/area
      if(m<0||n<0||m+n>1)continue
      const i=j*w+k
      d[i]=Math.min(d[i],c*(1-m-n)+g*m+r*n)
    }
  }
  return d
}
function aperture(list,c,y0,height){
  // Sample the isolated tower, not the colour of the environment behind
  // it. Keep only pixels between the two outer stones of each row.
  const mid=72,w=mid*2+1
  const d=raster(list,c-mid,y0,w,height)
  const counts=[[0,0],[0,0]]
  for(let j=0;j<height;j++){
    const row=d.subarray(j*w,(j+1)*w)
    const first=row.findIndex(Number.isFinite),last=row.findLastIndex(Number.isFinite)
    assert(first>0&&last<w-1&&first<mid&&last>mid)
    for(let x=first;x<last;x++)if(!isFinite(row[x]))
      counts[Number(x>mid)][Number(j>=height/2)]++
  }
  return counts
}

function leading(data){
  for(let i=0;i<data.length;i+=31)if(data.subarray(i,i+31).filter(Number.isFinite).length>=4)return i/31
  return 134
}

function report(views){
  const {templates}=elements(2)
  const part=name=>templates.get(name).geometry
  const screen=templates.get('西面山花')
  const counts={old:0,now:0},held={old:0,now:0}
  for(const [key,id,u,v,x,y] of [
    ['Sk19',86,603,335],['Sk19',59,1214,337],['Ob6',59,1392,983],
    ['Pe5',59,1372,772,1333,780],['Pa8',86,385,640,416,718],['Pa8',59,1578,641,1614,718]
  ]){
    const project=projection(registered(views.find(r=>r[0]===key)))
    const {a,base,z,scale}=pair.find(q=>q.id===id)
    const matrix=(offset,sx,sy)=>new Matrix4().makeRotationY(a)
      .scale(new Vector3(sx,sy,sx)).setPosition(11.2,offset,19.25*Math.sign(z))
    const current=templates.get('西侧首跨尖塔 '+id)
    // Evaluate the original shared templates at their original transforms.
    // Neither reference geometry is inserted into the scene.
    const original=[
      [part('尖塔'),matrix(base,scale,(53.24-base-2.22)/16)],
      [part(id===59?'雕像 reader book':'雕像 robe hand'),matrix(53.24-2.22,2.22,2.22)]
    ]
    const sets={old:original,now:[[current.geometry,current.matrices[0]]]}
    const gable=x?mask(screen.matrices.map(m=>project([screen.geometry,m])),x,y):null
    let previous
    for(const [name,parts] of Object.entries(sets)){
      const data=parts.map(project)
      const pts=data.flatMap(o=>o.pts)
      const top=pts.reduce((y,p)=>Math.min(y,p[1]),Infinity)
      const apex=pts.filter(p=>p[1]<=top+1).map(p=>p[0])
      const mid=(Math.max(...apex)+Math.min(...apex))*.5
      const e=(mid-u)**2+(top-v)**2
      counts[name]+=e
      if(key==='Pa8')held[name]+=e
      console.log(key,'G'+id,name,'stone tip',mid.toFixed(2),top.toFixed(2),'error',Math.sqrt(e).toFixed(2))
      if(!x)continue
      const d=mask(data,x,y)
      const visible=d.filter((a,j)=>a<gable[j]).length
      const common=d.filter((a,j)=>isFinite(a)&&isFinite(gable[j])).length
      const above=d.filter((a,j)=>isFinite(a)&&j<31*leading(gable)).length
      // Pe5 and the north Pa8 crop separate completely on the current
      // cameras. Only G59 enters the southern window on Pa8.
      assert(leading(gable)<134)
      if(key==='Pa8'&&id===59){
        assert(visible>0&&common>0)
        if(name==='old')previous=[visible,above]
        else assert(visible<previous[0]&&above<previous[1]&&above<=75)
      }else assert.equal(visible+common+above,0)
      const start=leading(d.map((a,j)=>Math.min(a,gable[j])))
      console.log('  31x134 pixels, visible spire',visible,'both masks',common,'above gable',above,
        'top y with / without spire',y-42+start,y-42+leading(gable))
    }
  }
  for(const ver of ['old','now'])console.log('stone tips RMS',ver,Math.sqrt(counts[ver]/6).toFixed(2),
    'Pa8 only',Math.sqrt(held[ver]/2).toFixed(2))
  assert(held.now<held.old&&Math.sqrt(held.now/2)<8.7)
  assert(counts.now<counts.old&&Math.sqrt(counts.now/6)<15.1)
  if(process.argv[3])separation(templates,views,JSON.parse(readFileSync(process.argv[3],'utf8')))
}

// Optional second camera set from west-aisle-fit.py. Hold all meshes fixed,
// including both front towers. Count which tower is in front of the other
// and how much of the projected terminal gable is covered by either one.
function separation(templates,original,full){
  const pieces=key=>{
    const p=templates.get(key)
    return p.matrices.map(m=>[p.geometry,m])
  }
  for(const [key,north,south,y0,h] of [
    ['Pa8',318,1709,540,46],['Sk19',563,1260,313,24]
  ]){
    const camera=full.find(p=>p[0]==='full'+key)
    const project=projection(registered(camera))
    for(const [id,x] of [[12,north],[17,south]]){
      const data=aperture(pieces('西面侧塔 '+id).map(project),x,y0+(id===17?4:0),h)
      const inner=Number(id===12)
      assert(data[inner][0]>data[inner][1]&&data[inner][0]>data[1-inner][0])
      console.log('registered '+key,'G'+id,'left and right slots [upper, lower]',data)
    }
  }
  for(const [id,tower,head,x,y] of [
    ['Pe5',59,17,1333,780],['Pa8',86,12,416,718],['Pa8',59,17,1614,718]
  ]){
    for(const list of [original,full,wide]){
      const key=list===full?'full'+id:list===wide?'registered '+id:id
      const camera=list===wide?registered([id]):list.find(p=>p[0]===key)
      const project=projection([id,...camera.slice(1)])
      const screen=mask(pieces('西面山花').map(project),x,y)
      const rear=mask(pieces('西侧首跨尖塔 '+tower).map(project),x,y)
      const front=mask(pieces('西面侧塔 '+head).map(project),x,y)
      const visible=rear.filter((d,j)=>d<screen[j]&&d<front[j]).length
      const lost=rear.filter((d,j)=>isFinite(d)&&d<screen[j]&&d>=front[j]).length
      const behind=rear.filter((d,j)=>isFinite(d)&&d>=screen[j]).length
      const obscured=screen.filter((d,j)=>isFinite(d)&&d>Math.min(front[j],rear[j])).length
      if(list===wide)assert.equal(obscured,0)
      console.log(key,'G'+tower,'visible',visible,'behind G'+head,lost,
        'behind gable',behind,'gable masked',obscured)
    }
  }
}

if(process.argv[2])report(JSON.parse(readFileSync(process.argv[2],'utf8')))
