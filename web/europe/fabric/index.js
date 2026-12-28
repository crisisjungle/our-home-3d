import {rectifiedRoofs} from './skyline.js'
import {ridgeCaps,ridgeFinish} from './ridges.js'
import * as T from 'three'
import {roads} from './streets.js'
import {addPalace,tileBand} from './palace.js'
import {relief} from './relief.js'
import elevations from './attics.webp'
import ridges from './prejz.webp'

// Weld adjacent triangles into nearly coplanar patches before measuring
// distance along the eaves and up the pitch. Direct projection onto the
// horizontal map would compress courses on steep slopes.
function unwrap(entry){
  const {indices:id,position:p,geometry:g,owners}=entry
  const count=id.length/3,n=p.length/3
  const normals=new Float32Array(3*count),areas=new Float32Array(count)
  const parent=new Int32Array(count),adjacent=new Map()
  function root(i){
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i
  }
  let candidates=0
  for(let i=0;i<count;i++){
    parent[i]=i
    const j=3*i,a=3*id[j],b=3*id[j+1],c=3*id[j+2]
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
    const r=p[c]-p[a],s=p[c+1]-p[a+1],t=p[c+2]-p[a+2]
    const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r
    const len=Math.sqrt(x*x+y*y+z*z)
    if(len<.001||Math.abs(y)<.172*len||Math.abs(y)>.967*len)continue
    const mult=y<0?-1/len:1/len
    normals[j]=x*mult;normals[j+1]=y*mult;normals[j+2]=z*mult
    areas[i]=len
    candidates++
    for(let side=0;side<3;side++){
      const m=id[j+side],k=id[j+(side+1)%3]
      const key=Math.min(k,m)*n+Math.max(k,m)
      const other=adjacent.get(key)
      if(other===undefined){adjacent.set(key,i);continue}
      if(owners&&owners[i]!==owners[other])continue
      const o=other*3
      if(normals[j]*normals[o]+normals[j+1]*normals[o+1]+normals[j+2]*normals[o+2]<.993)continue
      const ca=root(i),cb=root(other)
      if(ca!==cb)parent[cb]=ca
    }
  }
  if(!candidates)return
  const average=new Float32Array(3*count)
  for(let i=0;i<count;i++)if(areas[i]){
    const r=root(i)*3
    for(let j=0;j<3;j++)average[r+j]+=normals[3*i+j]*areas[i]
  }
  // Only duplicate vertices shared by different planes. Survey ownership
  // and triangle order stay unchanged for picking and the original-city switch.
  const split=new Map(),assigned=new Int32Array(n).fill(-2),idx=new Uint32Array(id.length)
  const first=new Int32Array(id.length+n)
  for(let i=0;i<n;i++)first[i]=i
  const fabric=new Float32Array(3*(n+id.length))
  let vertices=n,planar=0
  for(let f=0;f<count;f++){
    const plane=areas[f]?root(f):-1,i=3*f
    const j=3*plane
    const h=plane<0?0:Math.hypot(average[j],average[j+2]),l=plane<0?0:Math.hypot(h,average[j+1])
    const dx=h?average[j]/h:0,dz=h?average[j+2]/h:0
    const tilt=l?average[j+1]/l:0,slope=l?h/l:0
    if(f===plane)planar++
    for(let k=i;k<i+3;k++){
      const a=id[k]
      let b=a
      if(assigned[a]===-2)assigned[a]=plane
      if(assigned[a]!==plane){
        const hash=(plane+1)*n+a
        b=split.get(hash)
        if(b===undefined){b=vertices++;split.set(hash,b);first[b]=a}
      }
      idx[k]=b
      if(plane===-1)continue
      const x=p[a*3],y=p[a*3+1],z=p[a*3+2]
      fabric[3*b]=(x*dz-z*dx)/(9*.201)
      fabric[3*b+1]=((x*dx+z*dz)*tilt-y*slope)/(5*.314)
      fabric[3*b+2]=Math.min(1,(slope-.236)*12,(tilt-.171)*7.5)
    }
  }
  if(vertices>n){
    for(const [key,a] of Object.entries(g.attributes)){
      const size=a.itemSize,old=a.array,copy=new old.constructor(vertices*size)
      copy.set(old)
      for(let i=n;i<vertices;i++)for(let k=0;k<size;k++)copy[size*i+k]=old[size*first[i]+k]
      g.setAttribute(key,new T.BufferAttribute(copy,size,a.normalized))
    }
    entry.position=g.attributes.position.array
    entry.indices=idx
    g.setIndex(new T.BufferAttribute(idx,1))
  }
  g.setAttribute('roofUV',new T.BufferAttribute(fabric.slice(0,3*vertices),3))
  g.userData.courses={facets:candidates,patches:planar}
}
export function prepareSlopes(meshes,header){
  meshes.clayRidge=ridgeCaps(meshes.roofs,header)
  meshes.surveyRelief=relief(header)
  addPalace(meshes,header)
  for(const [key,mesh] of Object.entries(meshes))
    if(key==='roofs'||/^(survey|wall)(?:Relief|\d+)/.test(key))unwrap(mesh)
}
const glaze=`
  // Keep the photographs' own roof colour, stains, vents and repairs.
  // The detail layer contributes local luminance, never a replacement tint.
  vec3 measured = diffuseColor.rgb;
  float redTile=smoothstep(.13,.42,(measured.r-measured.g)/max(.08,measured.r));
  redTile*=smoothstep(.65,1.24,(measured.g+.01)/(measured.b+.01));
  float nearFactor=1.-smoothstep(27.,92.,distance(cameraPosition,praguePosition));
  float coverage=clamp(roofCoords.z*redTile*nearFactor,0.,1.);
  vec2 du=dFdx(roofCoords.xy),dv=dFdy(roofCoords.xy);
  if(coverage>.001){
    vec3 sampleTile=textureGrad(prejz,roofCoords.xy,du,dv).rgb;
    float slopeShade=dot(sampleTile.gb-.502,vec2(.55,-.46));
    float amount=clamp(1.+(sampleTile.r-.502)*2.77+slopeShade,.23,1.65);
    diffuseColor.rgb*=mix(1.,amount,coverage);
  }
`
export async function roofing(prague){
  ridgeFinish(prague.group)
  const skyline=rectifiedRoofs(prague)
  const band=Promise.all([tileBand(prague),roads(prague)])
  const loader=new T.TextureLoader()
  const [map,attics]=await Promise.all([loader.loadAsync(ridges),loader.loadAsync(elevations)])
  attics.flipY=false;attics.anisotropy=8;attics.colorSpace=T.SRGBColorSpace
  prague.group.getObjectByName('Praha · surveyRelief').material.map=attics
  map.flipY=false;map.anisotropy=12
  map.wrapS=map.wrapT=T.RepeatWrapping
  for(const mesh of prague.group.children){
    if(!mesh.geometry?.hasAttribute('roofUV'))continue
    const mat=mesh.material,before=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-roof'
    mat.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer)
      shader.uniforms.prejz={value:map}
      shader.vertexShader='attribute vec3 roofUV; varying vec3 roofCoords;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroofCoords=roofUV;')
      shader.fragmentShader='varying vec3 roofCoords; uniform sampler2D prejz;\n'+shader.fragmentShader.replace('#include <color_fragment>',glaze+'\n#include <color_fragment>')
    }
  }
  const palace=(await band)[0]
  return camera=>{skyline(camera);palace(camera)}
}
