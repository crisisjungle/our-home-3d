import * as T from 'three'
import {workshop} from '../inside/stone.js'
import sourceAtlas from './returns.webp'
import survey from './returns.json'
import {avenue} from './avenue.js'
import {rooftopPlant} from './plant.js'
import {summerRoof,museumDetail,museumMaterial,museumGarden} from './museum.js'

// The two small corners belonging to 84772 and 86328 each grazed the
// Roman parcel by under 0.16 m². Keep their original outlines apart from
// the crossing tips. Other cuts follow the actual gaps between courtyards
// and retain only wings east of the road. Keep the museum and its small
// wing rigid. Their complete outlines move together on the composite.
// Coordinates in Prague metres.
const planes=survey.planes
const [width,height]=survey.size

function clip(input,[a,b,c],segments){
  const result=[],hits=[]
  const side=p=>p[0]*a+p[2]*b-c
  for(let i=0;i<input.length;i++){
    const u=input[i],v=input[(i+1)%input.length],j=side(u),k=side(v)
    if(j>=0)result.push(u)
    if((j<0)===(k<0))continue
    const t=j/(j-k)
    const point=u.map((n,m)=>n+(v[m]-n)*t)
    if(segments)hits.push(point.slice(0,3))
    result.push(point)
  }
  if(hits.length===2)segments.push(hits)
  return result
}

function closeSection(b,segments,[a,c],paving){
  // Reconstruct the true roof section along the cutting plane. Choose
  // the highest line at each interval, skip voids such as courtyards,
  // and drop a weathered party wall to the actual graded ground.
  const length=Math.hypot(a,c),at=p=>(a*p[2]-c*p[0])/length
  const stations=[]
  for(const s of segments){
    if(at(s[0])>at(s[1]))s.reverse()
    stations.push(at(s[0]),at(s[1]))
  }
  stations.sort((x,z)=>x-z)
  const [left,upper,w,h]=survey.blank
  const fold=u=>Math.abs((u%2+2)%2-1)
  for(let i=1;i<stations.length;i++){
    const lo=stations[i-1],hi=stations[i],mid=(lo+hi)/2
    if(hi-lo<.0002)continue
    let ridge,top=-Infinity
    for(const [x,z]of segments){
      const start=at(x),span=at(z)-start
      if(start>mid||at(z)<mid||span<.0001)continue
      const p=t=>x.map((v,j)=>v+(z[j]-v)*(t-start)/span)
      const y=p(mid)[1]
      if(y>top){ridge=p;top=y}
    }
    if(!ridge)continue
    const sample=ridge(mid)
    if(top<paving.base(sample[0],sample[2])-.08)continue
    b.grid('cut',Math.ceil((hi-lo)/.753),Math.max(1,Math.ceil(top/1.238)),(u,v)=>{
      const t=lo+(hi-lo)*u
      const [x,y,z]=ridge(t)
      const bottom=Math.min(y-.096,paving.base(x,z)-.196)
      const Y=bottom+(y-bottom)*v
      return [x,Y,z,(left+w*fold(t/(w*.104)))/width,
        (upper+h*fold(Y/(h*.104)))/height,.61+.37*Math.min(1,(Y-bottom)/4.2)]
    })
  }
}

// The same source positions may have become exposed after the adjacent
// building was removed. Never cover registered windows with blank material.
function mapGable(line,owner,list,mapHeight,attrs){
  if(!list)return
  let offset=0
  const indices={}
  for(const [name,attr]of attrs){indices[name]=offset;offset+=attr.itemSize}
  const i=indices.uv,k=indices.gableUv
  if(i==null||k==null)return
  const u=line[0][i]*4096,v=line[0][i+1]*mapHeight
  const box=list.find(([o,x,y,r,t])=>o===owner&&u>=x-.04&&u<=r+.04&&v>=y-.04&&v<=t+.04)
  if(!box)return
  const [,x,y,r,t,l,a,w,h]=box
  for(const p of line){
    p[k]=(l+w*(p[i]*4096-x)/(r-x))/width
    p[k+1]=(a+h*(p[i+1]*mapHeight-y)/(t-y))/height
  }
}

function foot(b,paving,a,d){
  const span=Math.hypot(a[0]-d[0],a[2]-d[2])
  if(a[1]>11.76||d[1]>11.76||span<.1)return
  // The adjoining Roman paving is lower than the former street.
  b.grid('slab',Math.ceil(span/.744),1,(u,v)=>{
    const x=a[0]+(d[0]-a[0])*u,z=a[2]+(d[2]-a[2])*u
    const y=a[1]+(d[1]-a[1])*u
    const base=Math.min(y-.014,paving.base(x,z)-.146)
    return [x,v?y:base,z,u*span/2.87,(v?y:base)/2.28,v?1:.624]
  },0xa1988d)
}

// One spatial index for the whole retained sector, including the old
// attics, projecting walls, seams, vent caps and surveyed ridge geometry.
function mergedRoofs(parts){
  const position=new Float32Array(parts.reduce((n,p)=>n+p.position.length,0))
  const indices=new Uint32Array(parts.reduce((n,p)=>n+p.indices.length,0))
  const owners=new Uint16Array(indices.length/3)
  let vertex=0,triangle=0
  for(const part of parts){
    position.set(part.position,vertex*3)
    owners.set(part.owners,triangle)
    for(let j=0;j<part.indices.length;j++)indices[triangle*3+j]=vertex+part.indices[j]
    vertex+=part.position.length/3
    triangle+=part.owners.length
  }
  return {position,indices,owners}
}

export async function frontages(parent,prague,materials){
  const sourcePaving=prague?.replacementStone?.paving
  if(!sourcePaving?.portions)return
  const parts=[]
  const paving={...sourcePaving,registerRoof:mesh=>parts.push(mesh)}
  rooftopPlant(parent,paving,materials,prague)
  const [atlas,museum]=await Promise.all([new T.TextureLoader().loadAsync(sourceAtlas),summerRoof(),avenue(parent,prague)])
  atlas.flipY=false;atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=9
  const cut=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide})
  const surfaces=new Map(),sections=new Map()
  const kit=workshop({cut,slab:materials.slab},'Praha · exposed stone')
  paving.portions(Object.keys(planes),(key,source,index,owner,id)=>{
    const shift=survey.offset[id]
    const batch=key+(shift?' · 17. listopadu':'')
    if(!surfaces.has(batch)){
      const attrs=Object.entries(source.geometry.attributes)
      const native=prague.group.getObjectByName('Praha · '+key).material
      if(attrs[0][0]!=='position')throw Error('Unexpected IPR geometry layout')
      surfaces.set(batch,{key,shift,attrs,native,buffer:attrs.map(()=>[]),owners:[],count:0})
    }
    const mesh=surfaces.get(batch)
    const line=j=>{
      const v=source.indices[index*3+j],values=[]
      for(const [,attribute]of mesh.attrs){
        for(let k=0;k<attribute.itemSize;k++)values.push(attribute.getComponent(v,k))
      }
      return values
    }
    const wall=key.startsWith('wall'),vertices=[line(0),line(1),line(2)]
    if(wall)mapGable(vertices,owner,survey.faces[key],mesh.native.map.image.height,mesh.attrs)
    if(!sections.has(id))sections.set(id,[])
    const data=clip(vertices,planes[id],key==='roofs'?sections.get(id):null)
    if(data.length<3)return
    for(let j=2;j<data.length;j++){
      for(const p of [data[0],data[j-1],data[j]]){
        let k=0
        for(const [i,[,attr]]of mesh.attrs.entries()){
          for(let n=0;n<attr.itemSize;n++)mesh.buffer[i].push(p[k++])
        }
      }
      mesh.owners.push(owner);mesh.count+=3
    }
    if(wall){
      const pts=shift?data.map(([x,y,z])=>[x+shift[0],y,z+shift[1]]):data
      for(let j=0;j<pts.length;j++)foot(kit,paving,pts[j],pts[(j+1)%pts.length])
    }
  })
  for(const [id,pts]of sections)closeSection(kit,pts,planes[id],paving)
  kit.finish(parent)
  for(const [batch,{key,shift,attrs,native,buffer,owners,count}]of surfaces){
    if(!count)continue
    const g=new T.BufferGeometry()
    for(const [i,[name,attr]]of attrs.entries())g.setAttribute(name,new T.Float32BufferAttribute(buffer[i],attr.itemSize))
    g.computeBoundingSphere()
    let material=native
    if(shift&&key==='roofs')material=museumMaterial(native,g,museum,owners)
    if(key.startsWith('wall')){
      material=native.clone()
      material.customProgramCacheKey=()=>native.customProgramCacheKey()+'-adjoining'
      material.onBeforeCompile=(shader,renderer)=>{
        native.onBeforeCompile(shader,renderer)
        shader.uniforms.pragueGables={value:atlas}
      }
    }
    const mesh=new T.Mesh(g,material)
    mesh.name='Praha · corner / '+batch
    // Keep the local coordinates for the original orthophotographic
    // roof projection. Picking and ground tests use world coordinates.
    if(shift)mesh.position.set(shift[0],0,shift[1])
    parent.add(mesh)
    const p=g.attributes.position.array
    const delta=mesh.position.toArray()
    const position=shift?p.map((v,i)=>v+delta[i%3]):p
    paving.registerRoof({position,indices:Uint32Array.from({length:count},(_,i)=>i),
      owners:Uint16Array.from(owners)})
  }
  museumDetail(parent,paving,materials,museum)
  sourcePaving.registerRoof(mergedRoofs(parts))
  return museumGarden(parent,prague,materials)
}
