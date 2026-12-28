import {restoreFoot} from './approach.js'
import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {width,west,base,mason} from './stone.js'
import {x0,attic} from './attic.js'
import {front} from './wall.js'
import {devotion} from './faith.js'
import {entrance} from './entrance.js'
import {reliefLighting,light,emitters} from './light.js'
import ornament from './ornament.webp'
import {westPrepared,section} from '../../westgate/grade.js'
import {buildCrest} from '../../westgate/crest.js'
import crestMap from './crest.webp'

// Only the south elevation of 76469 is changed. A few triangles run past
// the arris of the independent municipal belfry or onto a roof. Clip
// them, retaining their original texture coordinates on the outside.
const masks=new WeakMap()
const cuts=[
 q=>q[0]-west-.001,
 q=>west+width-q[0],
 q=>q[1]-11.92,
 q=>39.27-q[1],
 q=>q[2]-base(q[0]-west)+1.73,
 q=>base(q[0]-west)+1.43-q[2],
]
function clip(poly,cut){
 const inside=[],outside=[]
 for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length]
   const delta=cut(a),next=cut(b)
   if(delta>=0)inside.push(a)
   if(delta<=0)outside.push(a)
   if(delta*next<0){
     const t=delta/(delta-next)
     const x=a.map((v,i)=>v+t*(b[i]-v))
     inside.push(x);outside.push(x)
   }
 }
 return [inside,outside]
}

// The wing above the main cornice steps back to the line of the red
// roof. Preserve the western sculptural group, belfry and tiled slope.
const atticCuts=[
 q=>q[0]-west-x0,
 q=>west+width-q[0],
 q=>q[1]-39.27,
 q=>46.463-q[1],
 q=>q[2]-base(q[0]-west)+2.28,
 q=>base(q[0]-west)+1.43-q[2],
]
// Only the western upper front already folded by westBase. Clip the
// residual survey *after* cupola, which keeps the sculpted gable clear
// of the new pitched roof. Don't cut a standalone unfitted west wall.
const gableCuts=[
  q=>q[1]-39.276,
  q=>14.429-section(q[0],q[2])[0],
  q=>section(q[0],q[2])[0]+14.429,
  q=>section(q[0],q[2])[1]+2.215
]
function subtract(poly,volume){
 if(volume.some(plane=>poly.every(q=>plane(q)<=0)))return null
 const fragments=[]
 for(const plane of volume){
   if(poly.every(q=>plane(q)>=0))continue
   const [inside,outside]=clip(poly,plane)
   if(outside.length>=3)fragments.push(outside)
   poly=inside
   if(poly.length<3)return null
 }
 return fragments
}

export const trimSouthAttic=poly=>subtract(poly,atticCuts)

function emit(poly,v,st){
 // A sliver at the cut may collapse in the final Float32 attributes.
 poly=poly.map(p=>p.map(Math.fround))
 for(let j=1;j+1<poly.length;j++){
   const a=poly[0],b=poly[j],c=poly[j+1]
   const u=new T.Vector3().fromArray(a).sub(new T.Vector3().fromArray(b))
   const w=new T.Vector3().fromArray(c).sub(new T.Vector3().fromArray(b))
   if(u.cross(w).lengthSq()<2e-12)continue
   for(const p of [a,b,c]){v.push(p[0],p[1],p[2]);st.push(p[3],p[4])}
 }
}

// The old IPR mesh spans the spaces in the rail and the seam against
// the clay slope. Reindex the same cut pieces and replacement vertices
// used by the renderer. Near-vertical faces cannot affect top queries.
function topSurvey(facade,parts,owner){
 const list=[...facade.children,...parts]
 const sum=list.reduce((n,{geometry:g})=>n+g.attributes.position.count,0)
 const position=new Float32Array(sum*3),faces=[]
 let off=0
 for(const {geometry:g}of list){
   const p=g.attributes.position
   position.set(p.array,off*3)
   const ix=g.index?.array
   for(let j=0;j<(ix?.length??p.count);j+=3){
     const a=ix?.[j]??j,b=ix?.[j+1]??j+1,c=ix?.[j+2]??j+2
     const area=(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-
       (p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))
     if(Math.abs(area)>=1e-5)faces.push(a+off,b+off,c+off)
   }
   off+=p.count
 }
 const box=new T.Box3().setFromArray(position)
 const size=.431,x=box.min.x-size,z=box.min.z-size
 const cols=Math.ceil((box.max.x-x)/size)+1,rows=Math.ceil((box.max.z-z)/size)+1
 const indices=new Uint32Array(faces)
 const owners=new Uint16Array(indices.length/3).fill(owner)
 const geometry=new T.BufferGeometry()
 geometry.userData.attachment=true
 geometry.setIndex(new T.BufferAttribute(indices,1))
 facade.addEventListener('removed',()=>geometry.dispose())
 return {position,indices,owners,geometry,cells:{x,z,size,cols,rows}}
}

export function maskSvSouth(meshes,header){
 if(masks.has(header))return masks.get(header)
 const owner=header.features.findIndex(f=>f[0]==='76469')
 if(owner<0)throw Error('Missing St Nicholas church')
 restoreFoot(meshes.terrain)
 const gable=westPrepared(header)?buildCrest():null
 const parts=[],report={},westReport={}
 for(const key of ['wall0','survey1','survey2','survey3']){
   const m=meshes[key],p=m.position,idx=m.indices,st=m.geometry.getAttribute('uv')
   const pos=[],uv=[]
   let count=0,clipped=0,westPieces=0
   for(let i=0;i<m.owners.length;i++){
     if(m.owners[i]!==owner||m.superseded?.[i]||m.retired?.[i])continue
     const poly=[0,1,2].map(k=>{
       const id=idx[3*i+k],n=id*3
       return [p[n],p[n+1],p[n+2],st?.getX(id)??0,st?.getY(id)??0]
     })
     if(key==='wall0'&&poly.some(q=>q[2]<-148.01))continue
     const lower=subtract(poly,cuts)
     let covered=lower!==null
     const fragments=[]
     for(const piece of lower??[poly]){
       const upper=key==='wall0'?null:subtract(piece,atticCuts)
       if(upper)covered=true
       fragments.push(...(upper??[piece]))
     }
     if(!covered){
       if(!gable||key==='wall0')continue
       const pieces=subtract(poly,gableCuts)
       if(!pieces)continue
       const prior=pos.length
       for(const f of pieces)emit(f,pos,uv)
       westPieces+=(pos.length-prior)/9
       clipped++
     }else{
       for(const f of fragments)emit(f,pos,uv)
       count++
     }
     m.superseded??=new Uint8Array(m.owners.length)
     m.superseded[i]=1
     if(poly.some(p=>p[1]>=39.27)&&key!=='wall0'){
       m.retired??=new Uint8Array(m.owners.length)
       m.retired[i]=1
     }
   }
   if(count)report[key]=[count,pos.length/9-westPieces]
   if(clipped)westReport[key]=[clipped,westPieces]
   if(pos.length){
     const geometry=new T.BufferGeometry()
     geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     geometry.computeVertexNormals()
     parts.push({key,geometry})
   }
 }
 if(report.wall0?.[0]!==3)throw Error('Check the southern survey '+JSON.stringify(report))
 const facade=buildSouth({photo:new T.MeshBasicMaterial({name:'photo'}),stone:new T.MeshBasicMaterial({name:'stone'})})
 const survey=topSurvey(facade,[...parts,...(gable?.children??[])],owner)
 masks.set(header,{parts,report,facade,survey,gable,westReport})
 return masks.get(header)
}

function finish(key,map,state){
 const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 material.name=key
 material.customProgramCacheKey=()=>'StNicholas.south.'+key
 material.onBeforeCompile=s=>{
   s.uniforms.southNight=state.night
   s.uniforms.plateLight=state.plateLight
   s.vertexShader='attribute float lamplight;varying float vPool;varying vec3 vWall;\n'+s.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nvWall = position;vPool = lamplight;')
   s.fragmentShader='varying float vPool;varying vec3 vWall;uniform float southNight;uniform vec4 plateLight;\n'+
     s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 w=vWall;
     float east=smoothstep(-592.,-568.,w.x);
     float crown=smoothstep(26.,42.,w.y);
     float lower=smoothstep(18.,25.,w.y);
     vec3 flood=vec3(.743,.526,.234)+east*vec3(.21,.16,.085)+crown*vec3(.207,.114,.052);
     vec3 sun=.552*outgoingLight+.479*diffuseColor.rgb;
     // Balance the evening colour of V43 against the neutral overcast
     // W79 background. Preserve the stained glass and the gilded work.
     ${key==='crest'||key==='trim'?'sun*=mix(vec3(1.),vec3(.806,.919,1.115),smoothstep(39.2,40.1,w.y));':''}
     if(plateLight.x==2.){
       vec3 august=.304*diffuseColor.rgb+reflectedLight.directDiffuse*vec3(1.586,1.518,1.516);
       august*=mix(vec3(.43,.404,.37),vec3(1.),smoothstep(17.04,17.65,w.y));
       sun=mix(sun,august,plateLight.y);
     }
     vec3 dusk=(.22+.75*lower)*flood*diffuseColor.rgb+.24*outgoingLight;
     dusk+=vPool*vec3(.316,.211,.103)*(.101+.894*sqrt(max(vec3(0.),diffuseColor.rgb)));
     outgoingLight=mix(sun,dusk,southNight);
     #include <opaque_fragment>`)
 }
 return material
}

export function buildSouth(materials){
 const group=new T.Group()
 group.name='sv. Mikuláš · jižní průčelí'
 const b=masonry(group,materials),w=mason(b)
 front(w)
 devotion(w)
 attic(w)
 b.finish()
 for(const mesh of group.children){
   mesh.name=mesh.name.replace('Vitus','Mikuláš · jižní průčelí')
   mesh.castShadow=mesh.receiveShadow=true
 }
 return group
}
export async function svSouth(group,meshes,header,state,query){
 const mask=masks.get(header)
 if(!mask)throw Error('Call maskSvSouth before adding the facade')
 const loader=new T.TextureLoader()
 const [map,crest]=await Promise.all([loader.loadAsync(ornament),mask.gable&&loader.loadAsync(crestMap)])
 map.flipY=false
 map.anisotropy=12
 map.colorSpace=T.SRGBColorSpace
 const photo=finish('photo',map,state)
 photo.addEventListener('dispose',()=>map.dispose())
 const {facade}=mask
 const stone=finish('stone',null,state)
 for(const mesh of facade.children){
   const key=mesh.material.name
   mesh.material.dispose()
   mesh.material=key==='photo'?photo:stone
 }
 facade.userData.lighting=reliefLighting(facade,query.walk)
 for(const {key,geometry} of mask.parts){
   const m=new T.Mesh(geometry,group.getObjectByName('Praha · '+key).material)
   m.name='Mikuláš · south return · '+key
   m.castShadow=m.receiveShadow=true
   facade.add(m)
 }
 facade.userData.clip=mask.report
 const western=entrance({photo,stone})
 const sources=emitters(query.walk)
 for(const {geometry:g} of western.children){
   const p=g.attributes.position
   const field=Float32Array.from({length:p.count},(_,i)=>light(p.getX(i),p.getY(i),p.getZ(i),sources))
   g.setAttribute('lamplight',new T.BufferAttribute(field,1))
 }
 group.add(facade,western)
 if(mask.gable){
   crest.flipY=false
   crest.anisotropy=10
   crest.colorSpace=T.SRGBColorSpace
   const crestPhoto=finish('crest',crest,state)
   crestPhoto.addEventListener('dispose',()=>crest.dispose())
   const gilt=finish('gilding',null,state)
   gilt.emissive.set(0x67440c)
   const materials={crest:crestPhoto,trim:finish('trim',null,state),gilding:gilt}
   for(const mesh of mask.gable.children){
     const name=mesh.material.name
     mesh.material.dispose()
     mesh.material=materials[name]
     const n=mesh.geometry.attributes.position.count
     mesh.geometry.setAttribute('lamplight',new T.BufferAttribute(new Float32Array(n),1))
   }
   mask.gable.userData.clip=mask.westReport
   group.add(mask.gable)
 }
}
