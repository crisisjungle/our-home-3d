import {MathUtils} from 'three'

const {sin,cos,hypot,atan2}=Math
const {clamp,damp,smoothstep}=MathUtils

// Six small sailboats share the lake with the flying house. Keep the course
// in world coordinates. The boats slow and turn away before the bow arrives,
// then roll in the passing waves and rejoin their old heading.
export function sailboats(place,depth,alpine){
  const fleet=Array.from({length:6},()=>({x:0,z:0,y:0,roll:0,pitch:0,side:0,yaw:0}))
  let ready=false
  function tick(t,dt,f,field){
    if(f?.motion?.frozen&&ready)return
    const low=f?.active?1-smoothstep(f.motion?.waterGap??100,6,16):0
    const travel=low&&f.speed<0?-1:1
    const c=low?cos(f.yaw)*travel:1,s=low?sin(f.yaw)*travel:0
    const lead=low?Math.abs(f.speed)*.96:0
    const k=1-Math.exp(-4.7*dt),stretch=alpine?1.32:1.62
    for(let i=0;i<fleet.length;i++){
      const b=fleet[i],angle=t*.034+i*Math.PI/3,r=(19+(i%3)*5)*(alpine?.9:1)
      // The eastern shore is closer in the alpine cove.
      let x=cos(angle)*r-(alpine?36:40),z=sin(angle)*r*stretch-(alpine?17:0)
      const yaw=atan2(-sin(angle),stretch*cos(angle))
      if(!ready){b.x=x;b.z=z;b.yaw=yaw}
      if(low){
        const dx=x-f.x,dz=z-f.z,side=c*dx-s*dz,along=s*dx+c*dz
        const dist=hypot(side,along-clamp(along,0,lead))
        const avoid=(1-smoothstep(dist,10,19))*low
        if(!avoid)b.side=0
        else if(!b.side)b.side=side<0?-1:1
        const edge=b.side*(14.5-Math.min(14.5,Math.abs(side)))*avoid
        x+=c*edge;z-=s*edge
      }else b.side=0
      let nextX=b.x+k*(x-b.x),nextZ=b.z+k*(z-b.z)
      if(low){
        const rx=nextX-f.x,rz=nextZ-f.z,min=11.7*low
        if(rx*rx+rz*rz<min*min){
          const a=atan2(rx,rz)
          // Sweep toward the open side if the bank occupies the closest point.
          for(let j=0;j<17;j++){
            const theta=a+Math.ceil(j*.5)*Math.PI/8*(j%2?1:-1)
            const X=f.x+sin(theta)*min,Z=f.z+cos(theta)*min
            if(depth(X,Z)>0)continue
            nextX=X;nextZ=Z;break
          }
        }
      }
      if(depth(nextX,nextZ)>0){nextX=b.x;nextZ=b.z}
      const vx=nextX-b.x,vz=nextZ-b.z
      const course=hypot(vx,vz)>2.1*dt?atan2(vx,vz):yaw
      b.yaw+=atan2(sin(course-b.yaw),cos(course-b.yaw))*k
      b.x=nextX;b.z=nextZ
      const wx=sin(b.yaw),wz=cos(b.yaw)
      const sample=(u,v)=>field?.sample(b.x+u*wz+v*wx,b.z-u*wx+v*wz)||0
      b.y=damp(b.y,.84*sample(0,0),9,dt)
      b.pitch=damp(b.pitch,clamp((sample(0,-1.6)-sample(0,1.6))*.31,-.27,.27),7,dt)
      b.roll=damp(b.roll,clamp((sample(1,0)-sample(-1,0))*.5,-.34,.34),8,dt)
      place(i,b.x,b.y+.081*sin(i+t*1.71)-.13,b.z,b.yaw,.73,null,b.pitch,b.roll+.036*sin(t*1.26-i))
    }
    ready=true
  }
  return tick
}
