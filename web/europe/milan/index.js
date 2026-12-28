// Local coordinates in metres. +X is liturgical east, +Z south, y=0 is
// the entrance sill. The piazza is a metre lower. No external loaders.
import * as T from 'three'
import {ROOF,STONE,CARVE} from './stone.js'
import {base as northBase} from './north-frame.js'
import {wireScreen} from './ridge-end.js'
import {eaveHeight} from './nave-frame.js'
import {elements} from './church.js'
import {milanMaterial} from './material.js'
import bake from './occlusion.json'
import {fingerprint} from './fingerprint.js'

async function ambientData(){
  if(typeof DecompressionStream==='undefined')return null
  const src=atob(bake.packed)
  const bytes=new Uint8Array(src.length)
  for(let i=0;i<src.length;i++)bytes[i]=src.charCodeAt(i)
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

function shade(g,buffer){
  if(!buffer)return
  const start=bake.map[fingerprint(g)]
  if(start==null)return
  const {array}=g.attributes.color,surface=g.attributes.milanUv.array
  for(let j=start,k=0;k<array.length;j++,k+=3){
    const t=buffer[j]/bake.levels
    const weight=surface[k+2]>33.5?.29:surface[k+2]===ROOF?.365:surface[k+2]===STONE?.538:surface[k+2]===CARVE?.65:.768
    const w=1-weight*t
    for(let c=0;c<3;c++)array[k+c]=Math.round(array[k+c]*w)
  }
}

// Rasterise the low-detail envelope once. Narrow items (slender spires and
// metal points) still occupy a sample. Slopes use their actual y, since
// taking their bounding boxes would flatten the roof into a single block.
function skyline(){
  const unit=3, width=187*unit, depth=96*unit
  const map=new Float32Array(width*depth).fill(-1)
  const xCoord=x=>(x+31)*unit
  const zCoord=z=>(z+48)*unit
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  function add(g,m){
    const pos=g.attributes.position,idx=g.index.array
    for(let j=0;j<idx.length;j+=3){
      a.fromBufferAttribute(pos,idx[j]);b.fromBufferAttribute(pos,idx[j+1]);c.fromBufferAttribute(pos,idx[j+2])
      if(m){a.applyMatrix4(m);b.applyMatrix4(m);c.applyMatrix4(m)}
      const top=Math.max(a.y,b.y,c.y)
      if(top<=-1)continue
      const x0=Math.floor(xCoord(Math.min(a.x,b.x,c.x))),x1=Math.floor(xCoord(Math.max(a.x,b.x,c.x)))
      const z0=Math.floor(zCoord(Math.min(a.z,b.z,c.z))),z1=Math.floor(zCoord(Math.max(a.z,b.z,c.z)))
      const u=b.x-a.x,v=b.z-a.z,r=c.x-a.x,s=c.z-a.z,det=u*s-v*r
      const slope=Math.abs(det)>.09&&(x1-x0>4||z1-z0>4)
      for(let l=z0;l<=z1;l++)for(let k=x0;k<=x1;k++){
        const n=l*width+k
        if(map[n]>=top)continue
        if(!slope){
          map[n]=top
          continue
        }
        const x=(k+.5)/unit-31-a.x,z=(l+.5)/unit-48-a.z
        const f=(x*s-z*r)/det,h=(z*u-x*v)/det
        if(f>=-.001&&h>=-.001&&f+h<=1.001)
          map[n]=Math.max(map[n],a.y+f*(b.y-a.y)+h*(c.y-a.y))
      }
    }
  }
  function height(x,z){
    const k=Math.floor(xCoord(x)),l=Math.floor(zCoord(z))
    return k<0||k>=width||l<0||l>=depth?-1:map[l*width+k]
  }
  return {add,height}
}

function buildLevel(root,level,material,grid,ambient){
  const {templates,chunks}=elements(level)
  const shells=[]
  for(const [key,g] of chunks){
    const shell=new T.Mesh(g,material)
    if(level)shade(g,ambient)
    shell.name='米兰大教堂 · '+key+' '+level
    shell.receiveShadow=shell.castShadow=true
    shell.matrixAutoUpdate=false
    root.add(shell)
    shells.push(shell)
    if(!level)grid.add(g)
  }
  const batches=[]
  for(const [key,{geometry,matrices}] of templates){
    if(level)shade(geometry,ambient)
    const mesh=new T.InstancedMesh(geometry,material,matrices.length)
    mesh.name=key+' '+level
    mesh.receiveShadow=true
    // The mid-distance bay already contains the open silhouettes down
    // to each pierced ring. The sun map cannot resolve its small grooves.
    const shadowProxy=key.includes('飞扶壁')||key.includes('石栏')||key==='侧廊上窗'
    mesh.castShadow=shadowProxy?level!==2:!key.startsWith('雕像')||level===2||key.includes('mary')
    mesh.matrixAutoUpdate=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    geometry.computeBoundingBox()
    const bounds=matrices.map((m,i)=>{
      mesh.setMatrixAt(i,m)
      if(!level)grid.add(geometry,m)
      return {sphere:geometry.boundingSphere.clone().applyMatrix4(m),box:geometry.boundingBox.clone().applyMatrix4(m),low:level===0}
    })
    mesh.computeBoundingSphere()
    root.add(mesh)
    const active=new Uint8Array(bounds.length).fill(1)
    const range=key.startsWith('雕像')||key==='飞扶壁卷叶'?11.4:
      key.includes('飞扶壁')||key.includes('石栏')||key.includes('垂叶')?12:key.includes('尖塔')?17:key.includes('阁窗')||key==='中殿高窗'||key.includes('登顶梯')?13:23
    batches.push({bounds,mesh,matrices,active,key,range,shadowProxy})
  }
  return {shells,batches,level}
}

// Switch an entire bay (e.g. cusp + drip + tracery + corbels) at once. The
// long nave and the apse can be over 150 m apart in the same roof view.
// The same key must select the same tier even if details change its bounds.
function matchBounds(tiers){
  const stable=new Map()
  for(const {batches,level} of tiers.slice().reverse())for(const {bounds,matrices,key} of batches){
    for(let i=0;i<bounds.length;i++){
      const m=matrices[i].elements
      const id=[key,m[12],m[13],m[14],m[0],m[2],m[5]].join('/')
      const paired=stable.get(id)
      if(paired){
        bounds[i]=paired
        if(!level)paired.low=true
      }
      else stable.set(id,bounds[i])
    }
  }
}
function select(mesh,visible){
  if(mesh.visible!==visible)mesh.visible=visible
}
// Return true only when the rays to every corner of this detail have to
// cross a solid wall. The three prisms lie strictly inside the nave boxes
// in church.js, well below their roofs and clear of the west steps.
const solids=[
  [1.735,78.03,1,northBase-.28,-29.2,29.42],
  [1.735,78.03,24.55,32.45,-19.015,19.015],
  [1.735,134.32,25.74,eaveHeight-.42,-9.36,9.36]
]
function hidden(box,eye){
  const a=box.min,b=box.max
  for(const [x0,x1,y0,y1,z0,z1] of solids){
    // At a separating plane the extrema of each perspective projection
    // occur on two of the eight corners. Either side of the church can
    // face the viewer as they fly around it.
    const plane=eye.z>z1&&b.z<z1?z1:eye.z<z0&&a.z>z0?z0:null
    if(plane===null)continue
    const u=(plane-eye.z)/(a.z-eye.z),v=(plane-eye.z)/(b.z-eye.z)
    const xa=a.x-eye.x,xb=b.x-eye.x,ya=a.y-eye.y,yb=b.y-eye.y
    if(eye.x+Math.min(u*xa,v*xa)>x0&&eye.x+Math.max(u*xb,v*xb)<x1&&
       eye.y+Math.min(u*ya,v*ya)>y0&&eye.y+Math.max(u*yb,v*yb)<y1)return true
  }
  return false
}
function refresh(batch,level,local,frustum,stamp,telephoto){
  const {mesh,bounds,matrices,active}=batch
  // A narrow field of view can fill the frame with a single detail even
  // at the far end of the piazza. Apply the same projection scale to the
  // masonry and its ornaments, otherwise windows and gables disappear.
  const ratio=telephoto
  let front=0,rest=0,proxies=0,changed=false
  for(let i=0;i<bounds.length;i++){
    const state=bounds[i]
    if(state.stamp!==stamp){
      const d=state.sphere.distanceToPoint(local)*ratio
      state.stamp=stamp
      state.visible=!frustum||frustum.intersectsBox(state.box)&&!hidden(state.box,local)
      const near=state.visible?batch.range:Math.min(6,batch.range)
      const far=state.visible||!state.low?150:52
      state.tier=d<near?2:d<far?1:0
    }
    const caster=batch.shadowProxy&&state.tier===2&&level===1
    const status=caster?3:state.tier!==level?0:state.visible?1:2
    if(active[i]!==status){
      changed=true
      active[i]=status
    }
    if(status===1)front++
    if(status===2)rest++
    if(status===3)proxies++
  }
  // The first part of the matrix buffer is for the main view. The rest
  // preserves the silhouette in the river, the map and the sun pass.
  // Sorting the three runs on changes avoids uploading matrices per frame.
  if(changed){
    let cursor=0,tail=front,extra=front+rest
    for(let i=0;i<active.length;i++){
      if(active[i])mesh.setMatrixAt(active[i]===1?cursor++:active[i]===2?tail++:extra++,matrices[i])
    }
    if(front+rest+proxies)mesh.instanceMatrix.needsUpdate=true
  }
  batch.front=mesh.count=front
  batch.full=front+rest
  batch.sun=batch.full+proxies
  select(mesh,batch.sun!==0)
}
export async function createMilan(){
  const [{material,night,eye,marbleAtlas},ambient]=await Promise.all([milanMaterial(),ambientData()])
  const group=new T.Group()
  group.name='米兰圣母诞生主教座堂'
  const grid=skyline()
  const tiers=[0,1,2].map(l=>buildLevel(group,l,material,grid,ambient))
  matchBounds(tiers)
  const meshScreen=wireScreen()
  group.add(meshScreen)
  const local=new T.Vector3(),last=new T.Vector3(Infinity,Infinity,Infinity)
  const boxes=tiers[2].shells.map(s=>s.geometry.boundingBox)
  const frustum=new T.Frustum(),clip=new T.Matrix4(),lastClip=new T.Matrix4()
  let mainCamera=null,stamp=0
  for(const {batches} of tiers)for(const batch of batches){
    const {mesh}=batch
    const shadow=()=>{mesh.count=batch.sun}
    const front=()=>{mesh.count=batch.front}
    mesh.onBeforeShadow=shadow
    mesh.onAfterRender=mesh.onAfterShadow=front
    mesh.onBeforeRender=(renderer,scene,camera)=>{mesh.count=camera===mainCamera?batch.front:batch.full}
  }
  function update(time,ambient,camera){
    night.value=ambient
    if(!camera)return
    if(camera.isCamera)camera.getWorldPosition(local)
    else local.copy(camera.position||camera)
    group.worldToLocal(local)
    eye.copy(local)
    const perspective=camera.isPerspectiveCamera
    if(perspective){
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld)
      if(camera===mainCamera&&lastClip.equals(clip))return
      lastClip.copy(clip)
      frustum.setFromProjectionMatrix(clip)
      // Never cull a grazing detail solely on floating point round-off.
      for(const plane of frustum.planes)plane.constant+=.045
    }else if(camera===mainCamera&&local.distanceToSquared(last)<.1225)return
    mainCamera=camera
    last.copy(local)
    stamp++
    const telephoto=perspective?Math.min(1,2/camera.projectionMatrix.elements[5]):1
    for(const {shells,batches,level} of tiers){
      for(let j=0;j<shells.length;j++){
        const d=boxes[j].distanceToPoint(local)*telephoto
        select(shells[j],level===(d<41?2:d<186?1:0))
      }
      for(const batch of batches)refresh(batch,level,local,perspective?frustum:null,stamp,telephoto)
    }
  }
  function dispose(){
    group.traverse(child=>{
      if(child.isInstancedMesh)child.dispose()
      child.geometry?.dispose()
    })
    meshScreen.material.map.dispose()
    meshScreen.material.dispose()
    material.dispose()
    group.clear()
  }
  update(0,0,new T.Vector3(-120,20,0))
  return {group,height:grid.height,update,dispose,marbleAtlas}
}
