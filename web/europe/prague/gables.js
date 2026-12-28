// The old cadastral block was continuous across the Italian sites. A party
// wall appears only when its actual neighbour is excluded. Keep the same
// solid face and measured portions of its UV map in both modes.
import * as T from 'three'
import correction from './streets/gable.json'

export function gableCoordinates(meshes,header,hidden){
  const [width,height]=correction.size
  let applied=0
  for(const [key,rows] of Object.entries(correction.faces)){
    const {geometry,owners,indices}=meshes[key]
    const uv=geometry.getAttribute('uv')
    const array=new Uint16Array(uv.count*2)
    const byOwner=new Map()
    for(const row of rows){
      const [owner,neighbour]=row
      if(hidden[owner]||!hidden[neighbour])continue
      if(!byOwner.has(owner))byOwner.set(owner,[])
      byOwner.get(owner).push(row)
    }
    const h=header.atlas.wallPages[Number(key.slice(4))]
    const touched=new Set()
    if(byOwner.size)for(let i=0;i<owners.length;i++){
      const choices=byOwner.get(owners[i])
      if(!choices)continue
      const first=indices[i*3]
      const u=uv.getX(first)*4096,v=uv.getY(first)*h
      // 16-bit UV quantization is at most .0313 texel at 4096.
      const row=choices.find(r=>u>=r[2]-.032&&v>=r[3]-.032&&u<=r[4]+.032&&v<=r[5]+.032)
      if(!row)continue
      const [,,x,y,right,bottom,a,b,w,d]=row
      for(let j=3*i;j<3*i+3;j++){
        const k=indices[j]
        const s=(uv.getX(k)*4096-x)/(right-x),t=(uv.getY(k)*h-y)/(bottom-y)
        array[k*2]=Math.round((a+w*s)*65535/width)
        array[k*2+1]=Math.round((b+d*t)*65535/height)
      }
      touched.add(row)
    }
    geometry.setAttribute('gableUv',new T.BufferAttribute(array,2,true))
    applied+=touched.size
  }
  return applied
}

export function gableSurface(shader,texture){
  shader.uniforms.pragueGables={value:texture}
  shader.vertexShader='attribute vec2 gableUv; varying vec2 gablePoint;\n'+
    shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gablePoint=gableUv;')
  shader.fragmentShader='uniform sampler2D pragueGables; varying vec2 gablePoint;\n'+
    shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 gdx=dFdx(gablePoint), gdy=dFdy(gablePoint);
      if(!pragueOriginal && gablePoint.x>0.){
        vec4 wall=textureGrad(pragueGables,gablePoint,gdx,gdy);
        diffuseColor.rgb=mix(diffuseColor.rgb,wall.rgb,wall.a);
      }
    `)
}
