// Loaded only by the offline browser check in inspection-mostecka.js.
import * as T from 'three'
import {frame} from '../../../web/europe/prague/vitus/mesh.js'
import {along} from '../../../web/europe/prague/kinsky/mapping.js'

export function inspectPalace(city){
  const model=city.group.getObjectByName('Praha · Kinský Palace · 78900')
  const stats=model.userData.kinsky
  if(stats.rear!==3||stats.wallCount!==13||stats.facets!==16||stats.replaced!==280||stats.court!==4)throw Error('Re-register Kinský roof against current IPR archive')
  const maps=new Set()
  for(const mesh of model.children){
    const {geometry:g,material:m}=mesh
    if(mesh.userData.municipalId!=='78900'||!g.index)throw Error('Kinský attachment lost its host')
    for(const attr of Object.values(g.attributes)){
      if(!attr.array.every(Number.isFinite))throw Error('Nonfinite Kinský vertex '+mesh.name)
    }
    if(!g.index.array.every(i=>i<g.attributes.position.count))throw Error('Out-of-range Kinský index')
    if(m.map)maps.add(m.map)
  }
  const check=(u,d)=>{
    const [x,,z]=along(u,0,d)
    const hit=city.lookup(x,z)
    if(hit.id!=='78900'||hit.layer!=='building'||!hit.url||!Number.isFinite(hit.y)){
      throw Error('Missing 78900 lookup at '+[u,d,x,z,hit.id])
    }
    return hit.y
  }
  // Survey heights are the peak in the local neighbourhood, not the
  // height of an arbitrary opening through the carved drapery.
  const peaks=[]
  for(const [u,d,target] of [[4.45,-.79,27.40],[11.71,-.96,28.09],[16.28,-1.07,27.64],[19.14,-1.11,27.71],
    [21.62,-1.11,27.59],[24.29,-1.08,27.69],[29.05,-1.30,28.00],[36.24,-1.02,27.34]]){
    let h=0
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)h=Math.max(h,check(u+j*.09,d+i*.09))
    peaks.push(+h.toFixed(3))
    if(Math.abs(h-target)>.22)throw Error('Kinský roof peak '+[u,h,target])
  }
  // The dark rectangles on the chimney caps are recessed flues. A
  // vertical ray at their centres must fall below the rim. Test the
  // actual indexed survey used by the city, including its feature ID.
  const feature=(x,z,y,tolerance=.022)=>{
    const hit=city.lookup(x,z)
    if(hit.id!=='78900'||Math.abs(hit.y-y)>tolerance||!Number.isFinite(hit.y)){
      throw Error('Recheck Kinský roof at '+[x,z,y,hit.y,hit.id])
    }
  }
  let throats=0
  for(const [x,y,z,a,w,d,n] of [[727.911,33.45,-174.582,-12.53,3.172,1.414,4],
    [730.927,33.21,-164.158,80.54,1.96,1.23,2],[731.934,33.15,-160.861,72.90,2.406,1.229,3],
    [735.072,33,-150.504,-18.44,2.252,1.442,3]]){
    const angle=a*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
    for(let j=0;j<n;j++){
      const u=(w-.228)*((j+.5)/n-.5)
      feature(x+u*c,z+u*s,y-.252)
      throats++
    }
    feature(x-(d*.5-.063)*s,z+(d*.5-.063)*c,y+.006)
  }
  const ridge=frame([726.95,-172.72],[732.62,-152.64])
  const windows=[[2.75,4.92,30.04],[11.27,5.217,30.05],[19.615,5.139,30.01],
    [2.571,-5.412,29.89],[10.981,-5.445,29.83],[19.535,-5.49,29.92]]
  for(const [u,d,y] of windows){
    const [x,z]=ridge.plan(u,d-Math.sign(d)*.28)
    feature(x,z,y+.134,.089)
  }
  const east=frame([767,-209.8],[782.45,-171.85])
  const caps=[[4.77,-.14,30.02],[8.54,-.10,30.02],[11.71,-.10,30.08],[15.79,-.05,29.94],[19.19,-.13,30.01],
    [26.15,-.16,30.05],[30.06,-.17,30.04],[31.84,-.18,30.04],[34.04,-.20,29.95],[38.19,-.27,30.05]]
  const lights=[[12.37,7.09,25.93],[19.79,7.01,25.87],[26.43,6.87,25.92],[31.17,6.91,25.82],
    [5.,-7.08,25.90],[15.30,-7.14,25.89],[26.35,-7.14,25.97],[35.78,-7.12,25.93]]
  for(const [u,d,y]of caps)feature(...east.plan(u,d),y)
  for(const [u,d,y]of lights)feature(...east.plan(u,d-.411*Math.sign(d)),y,.029)
  const walk=(u,d)=>{
    const [x,,z]=along(u,0,d)
    return new T.Vector3(x,city.walk(x,z)+1.62,z)
  }
  const ray=new T.Raycaster()
  const hit=(a,b)=>{
    ray.far=a.distanceTo(b)
    ray.set(a,b.sub(a).normalize())
    return ray.intersectObjects(model.children,false)[0]
  }
  for(const u of [11.7,29.02]){
    const gate=hit(walk(u,3.66),walk(u,-1.75))
    if(!gate||gate.object.name!=='Kinský · ornament')throw Error('Check portal '+[u,gate?.object.name])
  }
  const barrier=hit(walk(.23,2.95),walk(40.54,2.95))
  if(barrier)throw Error('Obstruction along front '+barrier.object.name)
  let crossings=0
  for(const original of [false,true]){
    city.setOriginal(original)
    for(let i=0;i<=172;i++){
      const u=.538+i*.231
      check(u,-.92)
      crossings++
    }
  }
  city.setOriginal(false)
  return {...stats,peaks,crossings,throats,dormers:windows.length+lights.length,courtStacks:caps.length,texels:[...maps].reduce((n,m)=>n+m.image.width*m.image.height,0)}
}
