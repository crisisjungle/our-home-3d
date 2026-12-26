import * as T from 'three'

// A single return fold is rounded on the inside, with a looser top layer
// and a stitched edge. The bottom stays flat so folded pieces can be stacked.
export function foldShape(o,add,mat,trim,cover,spread){
  const [w,d]=o.foldSize||(spread?[1.05,.75]:cover?[.522,.37]:[.31,.257])
  const h=spread?.043:cover?.132:.074
  const layers=spread?1:cover?2:3
  const phase=o.userData.id*2.39
  const {sin,cos,PI,abs}=Math
  const out=[]
  for(let layer=0;layer<layers;layer++){
    const r=h/layers*.46
    const side=layer%2?1:-1
    const p=phase+layer*.8
    function shape(u,t,v){
      // Roll each side of the sheet into a soft edge. Keep seams continuous on the cap.
      const a=PI*t
      const b=sin(a)
      const x=u*(w*.48+r*(b-.5)*abs(u)**7)+.006*sin(p+2*v)+.003*v*side
      const z=v*(d*.486+r*(b-.5)*abs(v)**6)+.007*sin(p+u*3)-.004*side
      const q=layer+.5-.5*cos(a)
      const sag=.12*(sin(8*u+v*2+phase)+.5*cos(7*v-u*3))
      const tuck=.11*cos(4*v+u*3+p)*b
      const rise=.16*(1-u**4)*(1-v**4)
      const crease=.12*(1-Math.exp(-60*(v*.3+u-.22)**2))*q/layers
      const y=h/layers*(q+(rise+crease+sag)*Math.min(1,q)+tuck)
      return new T.Vector3(x,y,z)
    }
    const geom=new T.BoxGeometry(2,1,2,28,8,20)
    const pos=geom.attributes.position
    for(let i=0;i<pos.count;i++){
      const pt=shape(pos.getX(i),pos.getY(i)+.5,pos.getZ(i))
      pos.setXYZ(i,pt.x,pt.y,pt.z)
    }
    geom.computeVertexNormals()
    out.push(add(geom,mat))
    const top=layer===layers-1
    function seam(fn,width){
      const points=Array.from({length:41},(_,j)=>fn(j/20-1))
      const path=new T.CatmullRomCurve3(points)
      out.push(add(new T.TubeGeometry(path,44,width,6),trim))
    }
    if(top){
      for(const sign of [-1,1]){
        seam(u=>shape(u*.96,1,sign*.846),cover?.0027:.0015)
        if(cover)seam(u=>shape(u*.96,1,sign*.785),.0012)
      }
    }
    for(const sign of [-1,1])seam(v=>shape(sign,.55,v*.975),cover?.0028:.0013)
  }
  // Clamp to the dimensions shared by the collision and shelf code.
  const box=new T.Box3()
  for(const m of out){m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox)}
  const s=box.getSize(new T.Vector3())
  for(const m of out)m.geometry.scale(w/s.x,h/s.y,d/s.z)
}

// Damped hem motion. These few thousand vertices are touched only on the
// hanging item in the player's hands. Both grip points remain pinned.
export function makeSwing(variant){
  const {group,grips,extent}=variant
  const top=Math.min(grips[0].y,grips[1].y)-.017
  const parts=group.children.map(m=>{
    const geo=m.geometry
    if(m.quaternion.w!==1){
      geo.applyQuaternion(m.quaternion)
      m.quaternion.identity()
    }
    const pos=geo.attributes.position
    pos.setUsage(T.DynamicDrawUsage)
    const weight=new Float32Array(pos.count)
    for(let i=0;i<pos.count;i++){
      const drop=T.MathUtils.clamp((top-pos.getY(i)-m.position.y)/extent.y,0,1)
      weight[i]=drop**1.46
    }
    geo.computeBoundingSphere()
    geo.boundingSphere.radius+=.13
    return {pos,weight,base:pos.array.slice(),geo}
  })
  let last=-1,dx=0,dz=0,vx=0,vz=0
  const previous=new T.Vector3(),local=new T.Vector3(),q=new T.Quaternion()
  return (o,t)=>{
    const dt=T.MathUtils.clamp(t-last,.001,.055)
    const cut=last<0||t<=last||t-last>.24||o.position.distanceToSquared(previous)>.17
    local.copy(o.position).sub(previous).applyQuaternion(q.copy(o.quaternion).invert())
    previous.copy(o.position)
    last=t
    if(cut)dx=dz=vx=vz=0
    const goalX=cut?0:T.MathUtils.clamp(-local.x*.046/dt,-.092,.092)
    const goalZ=cut?0:T.MathUtils.clamp(-local.z*.026/dt,-.061,.023)
    const drag=Math.exp(-7*dt)
    vx=(vx+62*dt*(goalX-dx))*drag
    vz=(vz+62*dt*(goalZ-dz))*drag
    dx+=vx*dt;dz+=vz*dt
    const sweep=dx+.0025*Math.sin(2*t)
    const drift=Math.min(.027,dz)+.0021*Math.cos(2*t)
    const lift=(sweep*sweep+drift*drift)*.69
    for(const {base,pos,weight,geo} of parts){
      for(let i=0;i<weight.length;i++){
        const w=weight[i],j=i*3
        pos.setXYZ(i,base[j]+sweep*w,base[j+1]+lift*w,
          base[j+2]+w*(drift+base[j]*sweep*.54))
      }
      pos.needsUpdate=true
      geo.computeVertexNormals()
    }
  }
}
