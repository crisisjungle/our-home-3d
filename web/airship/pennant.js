import * as T from 'three'
import {mast} from './lookout.js'

const {clamp}=T.MathUtils
const span=2.39,segments=24,rows=6,step=span/segments
const [x,y,z]=mast
// The swivel seeks the apparent wind. A turn travels from the luff to
// the forked tips; fixed-length links stop the fabric stretching at speed.
export function pennant(material){
  const count=(segments+1)*(rows+1)
  const cloth=new T.BufferGeometry(),index=[]
  const pos=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(3*count),3)
  const direction=new Float32Array(segments)
  const path=Array.from({length:segments+1},()=>new T.Vector3())
  const wind=new T.Vector3(),body=new T.Euler(),attitude=new T.Quaternion()
  for(let j=0;j<=rows;j++){
    const across=j/rows,cut=.245*(1-Math.abs(2*across-1))
    for(let i=0;i<=segments;i++){
      const id=j*(segments+1)+i
      const u=i/segments
      uv.setXYZ(id,u-cut*Math.max(0,(u-.64)/.36),across,0)
      if(i&&j)index.push(id-segments-2,id-1,id,id-segments-2,id,id-segments-1)
    }
  }
  cloth.setIndex(index)
  cloth.setAttribute('position',pos);cloth.setAttribute('color',uv)
  cloth.setAttribute('kind',new T.BufferAttribute(new Float32Array(count).fill(10),1))
  const mesh=new T.Mesh(cloth,material)
  mesh.frustumCulled=false
  mesh.name='双燕尾风旗 · 观星阁'
  let phase,angle,omega,air,lift
  function reset(){
    phase=omega=air=0;angle=-1.84;lift=-.21
    direction.fill(angle)
    bend(0)
  }
  function bend(gust){
    const motion=.074+.101*air+.056*gust
    path[0].set(x,y,z)
    for(let i=0;i<segments;i++){
      const u=(i+.5)/segments
      const a=direction[i]+(.33+.67*u)*motion*(Math.sin(phase-10*u)+.42*Math.sin(phase*1.68-16*u))
      const rise=clamp(lift*(.47+u)+motion*u*.68*Math.cos(phase*.84-12*u),-.405,.114)
      const s=step*Math.sqrt(1-rise*rise)
      const prev=path[i]
      path[i+1].set(prev.x+s*Math.sin(a),prev.y+step*rise,prev.z+s*Math.cos(a))
    }
    for(let id=0;id<count;id++){
      const u=uv.getX(id),index=Math.min(segments-1,Math.floor(segments*u)),t=segments*u-index
      const start=path[index],end=path[index+1],h=(uv.getY(id)-.5)*(.607+.071*u)
      const twist=u*(.45+.31*air)*Math.sin(phase*.95-8*u)
      const d=h*Math.sin(twist),a=direction[index]
      pos.setXYZ(id,start.x+(end.x-start.x)*t+d*Math.cos(a),
        start.y+(end.y-start.y)*t+h*Math.cos(twist),start.z+(end.z-start.z)*t-d*Math.sin(a))
    }
    pos.needsUpdate=true
  }
  function tick(dt,f){
    if(dt<=0||f.motion?.frozen)return
    const m=f.motion||{},yawRate=(f.turn||0)*.81
    wind.set((m.windX??-2.8)-z*yawRate,(m.vertical??f.v??0)*-.63,(m.windZ??-.71)-(f.speed||0)+x*yawRate)
    body.set(m.pitch||0,0,m.roll||0)
    wind.applyQuaternion(attitude.setFromEuler(body).invert())
    const speed=Math.hypot(wind.x,wind.z)
    const target=speed>.2?Math.atan2(wind.x,wind.z):angle
    const up=clamp((wind.y-1.95)/Math.max(6.2,speed),-.35,.088)
    const gust=m.gust||0,pressure=1-Math.exp(-speed*.04)
    const count=Math.ceil(Math.min(.16,dt)*120),h=Math.min(.16,dt)/count
    const k=13+10*pressure,flow=1-Math.exp(-h*(5+.23*speed)/step)
    for(let i=0;i<count;i++){
      const turn=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))
      omega+=(k*k*turn-1.55*k*omega)*h
      angle+=omega*h
      for(let j=segments-1;j>=0;j--)direction[j]+=((j?direction[j-1]:angle)-direction[j])*flow
      air+=(pressure-air)*h*7
      lift+=(up-lift)*h*8
      phase+=h*(4.1+air*13.4+gust*3.2)
    }
    bend(gust)
  }
  reset()
  return {mesh,tick,reset,dispose:()=>cloth.dispose()}
}
