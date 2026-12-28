import {wellShader} from './metro.js'
import {pit} from '../domes/pit.js'

// Ray crossing uses exactly the same polygon for the excavated surface and
// the walking limit. Keep the source TIN intact for the Prague toggle.
export function excavation(prague,plazas,site,milan){
  const active={value:true}
  const contour=pit.map(([u,v])=>[u+site.x,v+site.z])
  const edges=contour.map(([a,b],i)=>{
    const [c,d]=contour[(i+1)%contour.length]
    return [a,b,d,(c-a)/(d-b)]
  }).filter(([,b,d])=>b!==d)
  const [l,r,n,s]=[0,1].flatMap(i=>[Math.min(...contour.map(p=>p[i])),Math.max(...contour.map(p=>p[i]))])
  function contains(x,z){
    if(x<l||x>r||z<n||z>s||!active.value)return false
    let inside=false
    for(const [a,b,d,f] of edges)if((b>z)!==(d>z)&&x<a+f*(z-b))inside=!inside
    return inside
  }
  const body=edges.map(q=>{
    const [a,b,d,f]=q.map(x=>x.toFixed(6))
    return 'if ( (p.y < '+b+') != (p.y < '+d+') && p.x < '+a+' + ('+f+') * (p.y - '+b+')) inside = !inside;'
  }).join('\n')
  const call=`
    if (excavated && courtAt.x>=${l.toFixed(4)} && courtAt.x<=${r.toFixed(4)} && courtAt.y>=${n.toFixed(4)} && courtAt.y<=${s.toFixed(4)}) {
      vec2 p = courtAt;
      bool inside = false;
      ${body}
      if(inside) discard;
    }
  `
  for(const mesh of [prague.group.getObjectByName('Praha · terrain'),plazas.group.getObjectByName('教堂广场 · 石面 / rome'),
      plazas.group.getObjectByName('教堂广场 · 石面 / granite'),
      plazas.group.getObjectByName('教堂广场 · 石面 / intarsia')]){
    const holes=(mesh.material.name==='rome'?'':wellShader(milan))+(['intarsia','granite'].includes(mesh.material.name)?'':call)
    const material=mesh.material
    const before=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-forum'
    material.onBeforeCompile=(shader,r)=>{
      before(shader,r)
      shader.uniforms.excavated=active
      shader.vertexShader='varying vec2 courtAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourtAt=position.xz;')
      shader.fragmentShader='varying vec2 courtAt; uniform bool excavated;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+holes)
    }
  }
  return {contains,active}
}
