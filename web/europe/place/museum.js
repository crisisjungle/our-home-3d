import * as T from 'three'
import {workshop} from '../inside/stone.js'
import site from './returns.json'
import roof from './museum.json'
import image from './museum.webp'

const [dx,dz]=site.offset['74591']
const world=([x,y,z],h=0)=>[x+dx,y+h,z+dz]
const marker=([x,y,z])=>[x,y,z].map(v=>Math.round(v*100)).join('/')
const chart=new Map(roof.vertices.map(p=>[marker(p),p.slice(3)]))
const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t)

export async function summerRoof(){
  const map=await new T.TextureLoader().loadAsync(image)
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=12
  return map
}

// Reproject only the measured upper facets. The 2009 model and its
// lower rear wing keep their native texture in the Prague-only view.
export function museumMaterial(native,g,atlas,owners){
  const p=g.attributes.position,uv=new Float32Array(p.count*2)
  let mapped=0
  for(let i=0;i<p.count;i+=3){
    if(owners[i/3]!==roof.owner)continue
    const points=[i,i+1,i+2].map(j=>chart.get(marker([p.getX(j),p.getY(j),p.getZ(j)])))
    if(!points.every(Boolean))continue
    uv.set(points.flat(),i*2)
    mapped++
  }
  if(mapped!==87)throw new Error('Check museum reference faces: '+mapped)
  g.setAttribute('museumUv',new T.BufferAttribute(uv,2))
  const material=native.clone()
  material.customProgramCacheKey=()=>native.customProgramCacheKey()+'-museum'
  material.onBeforeCompile=(shader,renderer)=>{
    native.onBeforeCompile(shader,renderer)
    shader.uniforms.summerMuseum={value:atlas}
    shader.vertexShader='attribute vec2 museumUv; varying vec2 museumPoint;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmuseumPoint=museumUv;')
    const hook='diffuseColor.rgb *= c;'
    if(!shader.fragmentShader.includes(hook))throw new Error('Check the Prague roof shader')
    shader.fragmentShader='uniform sampler2D summerMuseum; varying vec2 museumPoint;\n'+
      shader.fragmentShader.replace(hook,`
        vec2 duMuseum=dFdx(museumPoint),dvMuseum=dFdy(museumPoint);
        if(museumPoint.x>0.) c=textureGrad(summerMuseum,museumPoint,duMuseum,dvMuseum).rgb;
        ${hook}
      `)
  }
  return material
}

export function museumDetail(parent,paving,mats,atlas){
  const name='Uměleckoprůmyslové museum'
  const photo=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide})
  const k=workshop({metal:mats.stone,glass:photo},name)
  // Three separately readable sections in each light, preserving
  // even the differences in exposure across the two wings.
  for(const [a,b,c,d]of roof.lights){
    const pos=(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)
    k.grid('glass',1,3,(u,v)=>{
      const p=pos(u,v)
      return [...world(p,.076),p[3],p[4]]
    })
    for(const u of [0,1]){
      const p=pos(u,0),q=pos(u,1)
      k.quad('metal',world(p,-.032),world(q,-.032),world(q,.083),world(p,.083),0x535953)
      k.rib('metal',[world(p,.086),world(q,.086)],.032,0x838780,5)
    }
    for(const v of [0,.333,.666,1]){
      const p=pos(0,v),q=pos(1,v)
      if(v===0||v===1)k.quad('metal',world(p,-.032),world(q,-.032),world(q,.083),world(p,.083),0x575a58)
      k.rib('metal',[world(p,.088),world(q,.088)],.031,0x7c837d,5)
    }
  }
  for(const s of roof.seams)k.rib('metal',s.map(p=>world(p,.014)),.019,0x727975,5)
  const az=Math.atan2(.9666143,-.2562358)
  // The number of dark apertures is legible in the summer plate.
  // Projection, cap thickness and height are estimates.
  for(const [u,h,v,w,r,count,depth=.731]of roof.stacks){
    const [x,,z]=world([u,h,v])
    // A zero rise means the surveyed 2023 side walls are still present.
    if(r>0)k.box('metal',x,h-.33,z,w-.092,r+.269,.63,0x797568,az)
    k.box('metal',x,h+r-.061,z,w,.088,depth,0xaaa794,az)
    for(let j=0;j<count;j++){
      const s=w*((j+.5)/count-.5)
      k.box('metal',x-.246*s,h+r+.027,z+.969*s,.305,.016,.292,0x393835,az)
    }
  }
  k.finish(parent)
  for(const key of ['glass','metal']){
    const g=parent.getObjectByName(name+' / '+key).geometry
    paving.registerRoof({position:g.attributes.position.array,indices:g.index.array,
      owners:new Uint16Array(g.index.count/3).fill(roof.owner)})
  }
}

// The aerial foliage samples have no trunks. Connect the measured tips
// to the graded surface using the estimated axes in the small garden.
// Keep the original foliage, rather than placing extra crowns.
export function museumGarden(parent,prague,mats){
  const k=workshop(mats,'17. listopadu · koruny')
  const roots=[]
  for(const {root:[x,z],stem,tips}of roof.branches){
    const y=prague.ground(x,z)
    const base=[x,y-.19,z],height=stem[1]-y
    const width=Math.min(.497,height*.0171)
    const middle=mix([x,y,z],stem,.403)
    const crown=mix([x,y,z],stem,.734)
    const low=mix(base,middle,.064)
    const profile=[base,low,middle,crown,stem]
    k.rib('trunk',profile,[width*1.59,width,width*.79,width*.465,.067],0xbba38e,8)
    for(const [j,p]of tips.entries()){
      const join=mix(middle,crown,(j+.3)/tips.length)
      const elbow=mix(join,p,.506)
      elbow[1]+=.071*height
      k.rib('trunk',[join,elbow,p],[width*.46,width*.285,.045],0xb19981,6)
    }
    roots.push([x,z,y+height,width+.107])
  }
  k.finish(parent)
  return (x,z)=>{
    if(x<334||x>428||z< -409||z> -322)return -Infinity
    for(const [u,v,h,r]of roots)if((x-u)**2+(z-v)**2<r*r)return h
    return -Infinity
  }
}
