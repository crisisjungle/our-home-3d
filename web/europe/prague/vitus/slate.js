// Additional grain on the existing roof atlas, registered to the measured
// lozenges. These three small materials are bound only to surfaces on 70215.
import * as T from 'three'
import {westFace,nightWest} from './west_portals.js'
import {cathedralCut} from './cathedral_cut.js'

const length=Math.hypot(20.4,7.68), ux=20.4/length, uz=-7.68/length
export const naveToWorld=new T.Matrix4().set(
  ux,0,-uz,-832.24,
  0,1,0,0,
  uz,0,ux,-467.56,
  0,0,0,1)

function projectBelfry(x,y,z) {
  // Camera W14, left half. Carry the homogeneous UV divisor through
  // interpolation instead of approximating perspective over large faces.
  const dx=x-29.9901294,dy=y-130.983245,dz=z-21.8275712
  const u= .52602562*dx +.02055224*dy -.85022035*dz
  const v=-.00944783*dx -.99950506*dy -.03000619*dz
  const d=-.85041624*dx +.02381677*dy -.52557110*dz
  const px=(u*1828.484908+798*d)/1590,py=(v*1828.484908+256.022864*d)/1556
  const rz=z-(z>0?10.72:-10.94),rx=x+.16
  const side=(z>0?.94:.68)*rx+(z>0?.342:.732)*rz
  const facing=T.MathUtils.smoothstep(side/Math.max(.1,Math.hypot(rx,rz)),-.04,.43)
  // The registered IPR ridge sits below the one that occludes the last
  // north window in W14. Extend only the reveal immediately behind it.
  const overlap=z<0?Math.max(0,py-.336*d):0
  return [px,py-.55*overlap,d,facing]
}
function slateUV(x,y,z,east) {
  const s=z>0?1:-1,k=east?2.427:2.364
  const intercept=s>0?124.22+.012*Math.min(x,40):124.25-.007*Math.min(x,40)
  const t=(s*z+(intercept-y)*k)/Math.sqrt(1+k*k)
  const v=east?t/3.012:t/4.15
  const u=east?x/3.456:x/4.716
  const across=Math.abs(intercept-y-k*s*z)
  return [u,v,1,1-T.MathUtils.smoothstep(across,.21,.55)]
}

function patch(group,source,map,faces,key) {
  if(!faces.xyz.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(faces.xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(faces.uv,2))
  g.setAttribute('registered',new T.Float32BufferAttribute(faces.extra,4))
  g.setIndex(faces.index)
  g.computeVertexNormals()
  const m=source.clone(),tower=key==='westBelfry',front=key==='westTracery'
  m.polygonOffset=true
  m.polygonOffsetFactor=-.75
  m.polygonOffsetUnits=-1
  m.depthWrite=false
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-'+key
  m.onBeforeCompile=shader=>{
    source.onBeforeCompile(shader)
    shader.uniforms.plate={value:map}
    shader.vertexShader='attribute vec4 registered; varying vec4 vtPanel;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvtPanel=registered;')
    const detail=front?`
      vec2 xy=vtPanel.xy/vtPanel.z;
      vec4 image=texture2D(plate,xy);
      float strength=image.a*vtPanel.w;
      diffuseColor.rgb=mix(diffuseColor.rgb,image.rgb*vec3(1.046,1.010,.968),strength);
    `:tower?`
      vec2 xy=vtPanel.xy/vtPanel.z;
      vec4 recorded=texture2D(plate,xy);
      float weight=recorded.a*vtPanel.w*.954;
      diffuseColor.rgb=mix(diffuseColor.rgb,recorded.rgb*vec3(.54,.57,.61),weight);
    `:`
      // The filtered residual goes to neutral when the overlaps become
      // smaller than one pixel. The survey still defines all large shapes.
      float height=texture2D(plate,vtPanel.xy).r*1.9921875;
      float reach=1.-smoothstep(39.,145.,distance(cameraPosition,praguePosition));
      vec3 base=textureLod(map,vMapUv,2.15).rgb;
      vec3 crisp=diffuseColor.rgb+.46*(diffuseColor.rgb-base);
      crisp*=1.+(height-1.)*1.37;
      diffuseColor.rgb=mix(diffuseColor.rgb,max(crisp,vec3(.008)),reach*vtPanel.w);
    `
    shader.fragmentShader='uniform sampler2D plate; varying vec4 vtPanel;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>','#include <map_fragment>\n'+detail)
    if(front)nightWest(shader,true)
  }
  const mesh=new T.Mesh(g,m)
  mesh.name='Vitus · '+key+' · '+source.name
  mesh.receiveShadow=true
  mesh.renderOrder=1
  group.add(mesh)
}

// Remove only the imaged, filled-in portions of the open spires, the
// disconnected tip of the east cross, and the lump above the south vane.
// Preserve the unmodified municipal face order and the bridge slots when
// the host toggles original geometry or selects individual bridge figures.
function hideCaps(record,hidden) {
  if(!hidden.size)return
  const {geometry,position,toggle}=record,n=position.length/3
  if(!toggle)geometry.setIndex(new T.BufferAttribute(geometry.index.array.slice(),1))
  function refresh() {
    const array=geometry.index.array
    const count=Math.min(geometry.drawRange.count,array.length)
    let t=0
    for(let i=0;i<count;i+=3){
      const a=array[i],b=array[i+1],c=array[i+2]
      if(hidden.has((a*n+b)*n+c))continue
      array[t++]=a
      array[t++]=b
      array[t++]=c
    }
    geometry.setDrawRange(0,t)
    geometry.index.needsUpdate=true
  }
  if(toggle)record.toggle=active=>{toggle(active);refresh()}
  refresh()
}

export function surveyRoof(parent,group,meshes,owner,maps) {
  for(const key of ['naveSlate','choirSlate']){
    const m=maps[key]
    m.colorSpace=T.NoColorSpace
    m.wrapS=m.wrapT=T.RepeatWrapping
    m.anisotropy=8
  }
  for(const [name,record]of Object.entries(meshes)){
    const survey=/^survey\d+$/.test(name)
    if((!survey&&!(name==='roofs'||/^wall\d+$/.test(name)))||!record.owners?.includes(owner))continue
    const source=parent.getObjectByName('Praha · '+name)?.material
    if(!source)continue
    const {indices:id,position:p,owners,geometry}=record
    const n=p.length/3,uv=geometry.attributes.uv
    const tables={},hidden=new Set(),splice=cathedralCut(group,source,name,record)
    // Panels with movable bridge sculptures have a separate draw-index
    // path in the city. Reapply the clipping skirt on those panels on
    // every switch, as we do for the open spires.
    if(record.slots&&record.superseded){
      for(let j=0;j<record.superseded.length;j++)if(record.superseded[j]){
        const k=3*j
        hidden.add((id[k]*n+id[k+1])*n+id[k+2])
      }
    }
    for(const k of ['westBelfry','westTracery','naveSlate','choirSlate'])
      tables[k]={xyz:[],uv:[],extra:[],index:[],assigned:new Map()}
    for(let i=0;i<id.length;i+=3){
      if(owners[i/3]!==owner)continue
      const a=id[i]*3,b=id[i+1]*3,c=id[i+2]*3
      const y=(p[a+1]+p[b+1]+p[c+1])/3
      if(maps.southAshlar&&splice.clip(i)){
        hidden.add((id[i]*n+id[i+1])*n+id[i+2])
        continue
      }
      if(!survey||y<89.31)continue
      const dx=(p[a]+p[b]+p[c])/3+832.24,dz=(p[a+2]+p[b+2]+p[c+2])/3+467.56
      const x=ux*dx+uz*dz,z=ux*dz-uz*dx
      const zone=(Math.abs(x+.16)<6.9&&Math.abs(Math.abs(z)-10.82)<5.92)
      if((zone&&y>135.24&&Math.hypot(x+.16,z-(z>0?10.72:-10.94))<4.12)||
         (y>124.42&&Math.abs(x-52.33)<.93&&Math.abs(z-22.46)<.84)||
         (y>124.25&&Math.abs(x-95.46)<.8&&Math.abs(z-.12)<.61)){
        hidden.add((id[i]*n+id[i+1])*n+id[i+2])
        continue
      }
      const east=x>57,s=z>0?1:-1,k=east?2.427:2.364
      const intercept=s>0?124.22+.012*Math.min(x,40):124.25-.007*Math.min(x,40)
      const terrace=y>108.8&&Math.abs(z)<7.25&&Math.abs(intercept-y-k*s*z)<.47
        &&x>-2.7&&x<95.75&&(x<45.9||x>58.4)
      const front=y<=135.38&&x< -1.412&&Math.abs(z)<18.5
      if(!front&&!terrace&&(!zone||y>135.59||x< -4.97))continue
      const tab=front?tables.westTracery:terrace?(east?tables.choirSlate:tables.naveSlate):tables.westBelfry
      for(let j=i;j<i+3;j++){
        const h=id[j]
        if(!tab.assigned.has(h)){
          const u=p[h*3],v=p[h*3+1],w=p[h*3+2],dx=u+832.24,dz=w+467.56
          const sx=ux*dx+uz*dz,sz=ux*dz-uz*dx
          tab.assigned.set(h,tab.xyz.length/3)
          tab.xyz.push(u,v,w)
          tab.uv.push(uv.getX(h),uv.getY(h))
          tab.extra.push(...(front?westFace(sx,v,sz):terrace?slateUV(sx,v,sz,east):projectBelfry(sx,v,sz)))
        }
        tab.index.push(tab.assigned.get(h))
      }
    }
    splice.finish()
    hideCaps(record,hidden)
    for(const [key,faces]of Object.entries(tables))patch(group,source,maps[key],faces,key)
  }
}
