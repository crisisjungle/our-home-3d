import * as T from 'three'
import {organLights,sideLights} from '../organ/lights.js'
import {mounts,bulb} from './canopies.js'

// Photographs at the foot of the apse show a small blue-white corona
// around each fixture. Depth test every fragment at the lamp plane.
// All the luminous flares share a single program and draw.
export function corona(parent){
  const xyz=[],uv=[],idx=[],type=[]
  const centres=[-1,1].flatMap(s=>mounts.map(n=>bulb(s,n)))
  for(const light of [...centres,...organLights,...sideLights]){
    const base=xyz.length/3
    for(const [u,v]of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      xyz.push(...light)
      uv.push(u,v)
      type.push(sideLights.includes(light)?2:organLights.includes(light)?1:0)
    }
    idx.push(base,base+1,base+2,base+1,base+3,base+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('fixture',new T.Float32BufferAttribute(type,1))
  g.setIndex(idx)
  g.computeBoundingSphere()
  g.boundingSphere.radius+=2.83
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float fixture;
      varying float lamp;
      varying vec2 st;
      void main(){
        st=uv;
        lamp=fixture;
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=uv*(fixture>1.5?.91:fixture>.5?2.81:1.96);
        p.z+=.188;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float lamp;
      varying vec2 st;
      void main(){
        float r=dot(st,st);
        if(r>1.)discard;
        float a=.162*exp(-5.91*r)+.787*exp(-84.*r)+3.8*exp(-371.*r);
        if(lamp>.5)a+=.076*exp(-4.831*r)+.14*exp(-17.1*r);
        vec3 tint=lamp>.5?vec3(1.,.934,.791):vec3(.652,.792,1.);
        gl_FragColor=vec4(tint*a,1.);
      }`
  })
  const lamps=new T.Mesh(g,m)
  lamps.name='东窗和南管风琴上方的投光灯'
  parent.add(lamps)
}
