// Meter the opening above the actual ridgeline. The reflected view and
// the direct view share a single exposure. No framebuffer readbacks.
export function skyFraction(eye,ground){
  const m=eye.matrixWorld.elements,p=eye.projectionMatrix.elements
  const {x,y,z}=eye.position
  const count=27
  if(m[9]>.85)return 0
  if(m[9]<-.85)return 1
  let area=0
  for(let i=0;i<count;i++){
    const t=((2*i+1)/count-1+p[8])/p[0]
    const dx=t*m[0]-m[8],dz=t*m[2]-m[10]
    const inverse=1/Math.hypot(dx,dz)
    const a=dx*inverse,b=dz*inverse
    let slope=-Math.max(0,y)/18000
    for(let d=3;d<14800;d+=d<218?Math.max(3,d*.21):d<1800?32:.138*d){
      const level=ground.elevation(-x-d*a,z+d*b)
      slope=Math.max(slope,(level-y)/d)
    }
    const front=-(a*m[8]+slope*m[9]+b*m[10])
    const vertical=p[5]*(a*m[4]+slope*m[5]+b*m[6])/Math.max(.01,front)-p[9]
    area+=Math.max(0,Math.min(1,.5-.5*vertical))
  }
  return area/count
}
