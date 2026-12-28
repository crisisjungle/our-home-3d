// Local one metre relief and cover derived from the 1978, 1983
// and 1993 stereo surveys. Both sides of E=-200 share boundary samples
// with the parent DEM, including its collision surface.
import * as T from 'three'
import {inflateMap} from './decode.js'
import source from './swales.json'
import {surveyedRoads} from './field-lane.js'

const {smoothstep,clamp}=T.MathUtils
function preserveTracks({e,n,nx,ny}){
  const keep=new Float32Array(nx*ny).fill(1)
  for(const [,width,line] of surveyedRoads)for(let k=1;k<line.length;k++){
    const [x,y]=line[k-1],[u,v]=line[k]
    const a=u-x,b=v-y,d=a*a+b*b
    const rim=.5*width+3.2,pad=rim+4
    const x0=Math.max(0,Math.floor(Math.min(x,u)-pad-e))
    const y0=Math.max(0,Math.floor(n-Math.max(y,v)-pad))
    const x1=Math.min(nx-1,Math.ceil(Math.max(x,u)+pad-e))
    const y1=Math.min(ny-1,Math.ceil(n-Math.min(y,v)+pad))
    if(x1<x0||y1<y0||!d)continue
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const dx=e+i-x,dy=n-j-y,t=clamp((dx*a+dy*b)/d,0,1)
      const z=i+j*nx
      keep[z]=Math.min(keep[z],smoothstep(Math.hypot(dx-t*a,dy-t*b),rim,pad))
    }
  }
  return keep
}

export function foothills(peninsula,summit,lattice){
  return source.tiles.map(tile=>{
    const {e,n,nx,ny,data}=tile,size=nx*ny
    const planes=inflateMap(data)
    if(planes.length!==size*5)throw Error('Invalid west field survey')
    const offset=new Int8Array(planes.buffer,planes.byteOffset,size)
    const grade=preserveTracks(tile)
    const heights=new Float32Array(size),stand=new Float32Array(size)
    const sward=new Uint8Array(size*2),cover=new Uint8Array(size*2),bare=new Uint8Array(size)
    for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
      const x=e+i,y=n-j,base=summit.contains(x,y)?summit:peninsula
      const h=base.sample(x,y),use=grade[k]
      heights[k]=h+use*offset[k]*.01
      const cut=planes[size+k]/255,field=planes[2*size+k]/255,soil=planes[3*size+k]/255
      sward[2*k]=Math.round(planes[size+k]*use)
      sward[2*k+1]=Math.round(planes[2*size+k]*use)
      cover[2*k]=Math.round(planes[3*size+k]*use)
      cover[2*k+1]=Math.round(planes[4*size+k]*use)
      bare[k]=Math.max(sward[2*k],.79*cover[2*k])
      const edge=Math.min(i,j,nx-1-i,ny-1-j)
      const mask=use*smoothstep(edge,0,6)*smoothstep(h,5.9,9)*(1-smoothstep(h,92,123))
      stand[k]=mask*(.312+.262*field)*(1-smoothstep(cut,.025,.54))*(1-smoothstep(soil,.15,.72))
    }
    const pasture=lattice(e,n,nx,ny,1,heights)
    pasture.sward=sward
    pasture.cover=cover
    const grass=lattice(e,n,nx,ny,1,stand).sample
    const gap=lattice(e,n,nx,ny,1,bare).sample
    // Interpolate the exclusion after sampling too, so a favourable
    // neighbouring vertex cannot seed the open part of a cut.
    pasture.vegetation=(x,y)=>grass(x,y)*(1-smoothstep(gap(x,y),94,138))
    pasture.age=(x,y)=>{
      const k=Math.round(x-e)+nx*Math.round(n-y)
      return .45-.25*sward[k*2+1]/255+.56*Math.max(0,cover[k*2+1]/255-.32)
    }
    return pasture
  })
}

// Only the field tiles need the survey channels and two extra texture
// lookups. The waterfall, slopes and village keep the original program.
export function fieldMaterial(mat){
  if(!mat?.isShaderMaterial)return mat
  return new T.ShaderMaterial({defines:{...mat.defines,HAYFIELD:1},uniforms:mat.uniforms,
    vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader})
}

// Coarsen open pasture to 2 or 4 m cells. Keep one metre vertices in
// drainage cuts and around every tile. Subdivide the side of a coarse
// cell when it meets the denser lattice, with a fan to the cell centre.
function gradedIndex(w,h,step,wet,soil){
  const cols=(w-1)/step,rows=(h-1)/step
  if(!Number.isInteger(cols)||!Number.isInteger(rows))throw Error('Unaligned pasture')
  const fine=new Uint8Array(cols*rows)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(wet[2*(x+w*y)]<59&&soil[2*(x+w*y)]<228)continue
    const left=Math.max(0,Math.floor((x-1)/step)),right=Math.min(cols-1,Math.floor(x/step))
    const first=Math.max(0,Math.floor((y-1)/step)),last=Math.min(rows-1,Math.floor(y/step))
    for(let j=first;j<=last;j++)for(let i=left;i<=right;i++)fine[i+j*cols]=1
  }
  const indices=new Uint16Array((w-1)*(h-1)*6)
  let count=0
  function face(a,b,c){indices[count++]=a;indices[count++]=b;indices[count++]=c}
  function quad(a,b,c,d){face(a,b,d);face(d,b,c)}
  function side(a,delta,centre,split){
    const inc=split?1:step
    for(let i=0;i<step;i+=inc)face(a+i*delta,a+(i+inc)*delta,centre)
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=i+j*cols,a=step*(i+w*j),b=a+w*step,c=b+step,d=a+step
    if(fine[k]){
      for(let y=0;y<step;y++)for(let x=0;x<step;x++){
        const v=a+x+w*y
        quad(v,v+w,v+w+1,v+1)
      }
      continue
    }
    const l=!i||fine[k-1],s=j===rows-1||fine[k+cols],r=i===cols-1||fine[k+1],t=!j||fine[k-cols]
    if(!l&&!s&&!r&&!t){
      quad(a,b,c,d)
      continue
    }
    const mid=(a+c)/2
    side(a,w,mid,l);side(b,1,mid,s);side(c,-w,mid,r);side(d,-1,mid,t)
  }
  return new T.BufferAttribute(indices.slice(0,count),1)
}

export function fieldLOD(mesh,w,h){
  const lod=new T.LOD()
  const g=mesh.geometry
  g.setAttribute('contact',contacts(g.attributes.position,w,h))
  g.computeBoundingSphere()
  lod.position.copy(g.boundingSphere.center)
  mesh.position.copy(lod.position).multiplyScalar(-1)
  lod.addLevel(mesh,0)
  for(const [step,distance] of [[2,235],[4,560]]){
    const coarse=new T.BufferGeometry()
    for(const [name,attr] of Object.entries(g.attributes))coarse.setAttribute(name,attr)
    coarse.setIndex(gradedIndex(w,h,step,g.attributes.uv1.array,g.attributes.uv.array))
    coarse.boundingSphere=g.boundingSphere.clone()
    const patch=new T.Mesh(coarse,mesh.material)
    patch.position.copy(mesh.position)
    patch.name=mesh.name+' · '+step+' m'
    lod.addLevel(patch,distance,.1)
  }
  // Switch on projected spacing. A high-resolution display sees
  // finer features at a greater distance. Zoom already participates
  // in Three's LOD distance, so account for it exactly once.
  const update=lod.update
  lod.update=function(camera){
    const height=mesh.material?.uniforms?.screenHeight?.value||900
    const pixels=height*camera.projectionMatrix.elements[5]/(2*camera.zoom)
    const scale=clamp(pixels/870,.76,4)
    this.levels[1].distance=235*scale
    this.levels[2].distance=560*scale
    update.call(this,camera)
  }
  return lod
}

const {count,data,west,north,scale}=source.stones
const fragments=inflateMap(data)
if(fragments.length!==20*count)throw Error('Invalid west field fragments')
function outcrop(k){
  const byte=j=>fragments[k+j*count]
  const x=-west-(byte(0)+byte(1)*256)/scale
  const z=north-(byte(2)+byte(3)*256)/scale
  return {x,z,r:byte(4)/255,byte}
}

// Short offsets from the nearest rock, in the same coordinates as the
// vertex shader. The last channel keeps neighbouring projections apart.
// Open ground needs no extra texture lookup or transparent decal.
function contacts(positions,w,h){
  const x0=positions.getX(0),z0=positions.getZ(0)
  const bytes=new Uint8Array(w*h*4)
  for(let k=0;k<w*h;k++)bytes[4*k+3]=255
  for(let k=0;k<count;k++){
    const {x,z,r}=outcrop(k)
    const i0=Math.max(0,Math.ceil(x0-x-3)),i1=Math.min(w-1,Math.floor(x0-x+3))
    const j0=Math.max(0,Math.ceil(z0-z-3)),j1=Math.min(h-1,Math.floor(z0-z+3))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const a=4*(i+j*w),dx=x0-i-x,dz=z0-j-z
      const dist=Math.round(85*Math.hypot(dx,dz))
      if(dist>=bytes[a+3])continue
      bytes[a]=Math.round(127.5+42.5*dx)
      bytes[a+1]=Math.round(127.5+42.5*dz)
      bytes[a+2]=Math.round(r*255)
      bytes[a+3]=dist
    }
  }
  return new T.BufferAttribute(bytes,4,true)
}

// Compact outcrops visible on the 1978, 1983 and 1993 flights. Film gives
// the plan outline at twelve bearings. The profile above the hillside is
// uncertain. Keep a shallow crown, with the entire lower ring buried.
// Reuse the local basalt material, including its sub-pixel fade.
export function fieldStones(ground,material){
  const h=ground.elevation
  const pos=[],anchor=[],tilt=[],deposit=[],index=[]
  const bounds=new T.Box3()
  for(let k=0;k<count;k++){
    const {x,z:n,r,byte}=outcrop(k)
    const e=-x,axis=Math.PI*byte(6)/255
    const a=(h(e-r,n)-h(e+r,n))/(2*r),b=(h(e,n+r)-h(e,n-r))/(2*r)
    const slope=.84/Math.max(1,Math.hypot(a,b))
    const roundness=byte(5)/255,shade=byte(7)/255
    const rise=.84+.47*roundness+1.3*(shade-.147)
    const z=h(e,n)-.151*r-.015,start=pos.length/3
    const sine=Math.sin(axis),cosine=Math.cos(axis)
    bounds.expandByPoint(new T.Vector3(-e,z,n))
    function vertex(x,y,w){
      pos.push(x,y,w)
      anchor.push(-e,z,n,r)
      tilt.push(cosine,sine,1,rise)
      deposit.push(a*slope,b*slope,shade)
    }
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6-axis
      const u=-Math.cos(angle),v=-Math.sin(angle)
      const extent=byte(8+j)/255
      const radius=.30+.925*extent
      // Shorter sides tend to end abruptly. Use the actual plan
      // asymmetry to break the crown, keeping the unseen shape shallow.
      const opposite=byte(8+(j+6)%12)/255
      const taper=extent-opposite
      const edge=.143+.195*extent-.29*taper
      vertex(u*radius*.797,-.52,v*radius*.797)
      vertex(u*radius*.884,edge,v*radius*.884)
      const crown=.432+.208*extent-.31*taper
      vertex(u*radius*crown,.32+.179*extent-.26*taper,v*radius*crown)
      const m=start+3*j,p=start+3*((j+1)%12)
      index.push(m,m+1,p,m+1,p+1,p,m+1,m+2,p+1,m+2,p+2,p+1,start+36,p+2,m+2)
    }
    vertex(.031,.477+.051*roundness,.044)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('fragment',new T.Float32BufferAttribute(anchor,4))
  g.setAttribute('lean',new T.Float32BufferAttribute(tilt,4))
  g.setAttribute('deposit',new T.Float32BufferAttribute(deposit,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.boundingSphere=bounds.expandByScalar(2).getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(g,material)
  mesh.name='教会山 · 牧场裸石'
  return mesh
}
