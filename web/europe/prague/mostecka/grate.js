// V0 [896,2648]–[905,2658] at source size. Projected to the IPR
// surface in mostecka_stones19.py. Three dark slots are visible.
// The section of the cast bars, including the bevel, is inferred.
import * as T from 'three'
import {masonry,mix} from '../vitus/mesh.js'

const corners=[
  [-402.38187,7.61386,-97.50753],[-402.34401,7.61349,-97.70042],
  [-401.87575,7.59799,-97.58776],[-401.90917,7.59832,-97.41755]
]
function point(u,v,h){
  const [a,b,c,d]=corners
  return a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v)+(i===1?h:0))
}

export function grate(group){
  const material=new T.MeshStandardMaterial({
    side:T.DoubleSide,vertexColors:true,roughness:.79,metalness:.21,
    polygonOffset:true,polygonOffsetFactor:-.55,polygonOffsetUnits:-7
  })
  const b=masonry(group,{iron:material})
  const plate=(u,v,r,s,h,colour)=>b.grid('iron',1,1,
    (t,f)=>point(mix(u,r,f),mix(v,s,t),h),null,colour)
  const edge=.068
  plate(0,0,1,1,.002,[.004,.003,.005])
  for(const v of [0,1-edge])plate(0,v,1,v+edge,.010,[.061,.055,.054])
  for(let i=0;i<4;i++){
    const u=.288*i
    const x=[0,.016,.121,.136],y=[.003,.011,.011,.003]
    b.grid('iron',1,3,(v,t,k,j)=>point(u+x[j],mix(edge,1-edge,v),y[j]),
      null,(v,t,k,j)=>j===0||j===3?[.039,.034,.038]:[.133,.122,.118])
  }
  b.finish()
  const mesh=group.children.at(-1)
  mesh.name='Praha · Mostecká · 2019 · kanál'
  mesh.receiveShadow=true
  return mesh
}
