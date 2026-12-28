// Runs in the offline page, not against a substitute height field.
module.exports=function walkVia(){
  const {flight:f,world:w}=europe
  f.view('milan',139)
  const m=w.byId.milan,eye=w.camera.position,start=eye.clone()
  if(w.camera.userData.calendar!=='doorway')throw Error('Unknown San Raffaele entrance')
  const rises=[],fall=[],errors=[]
  function hold(key,n,steps){
    f.input.keys.add(key)
    let previous=w.land(eye.x,eye.z)
    for(let j=0;j<n;j++){
      f.tick(1/40)
      const y=w.land(eye.x,eye.z)
      if(y==null||Math.abs(eye.y-y-1.63)>.05||f.state.mode!=='walk'||w.indoor){
        errors.push({key,j,y,position:eye.toArray()})
        break
      }
      if(Math.abs(y-previous)>.11)steps.push(Math.round(1000*(y-previous)))
      previous=y
    }
    f.resetMove()
  }
  hold('KeyW',573,rises)
  const distance=+start.distanceTo(eye).toFixed(2)
  hold('KeyS',527,fall)
  const outside=eye.x<start.x
  const lane=w.people.routes.find(a=>a.district==='raffaele')
  const walkers=w.people.actors.filter(a=>a.line===lane.line)
  let closest=Infinity,samples=0,blocked=0
  // A full circuit plus the rounding of both corners.
  for(let j=0;j<=2300;j++){
    const t=j*.1,points=[]
    for(const a of walkers){
      const {x,z}=a.line.sample(a.base+t*a.rate+a.amplitude*Math.sin(.26*t+a.offset),a.side)
      for(const b of points)closest=Math.min(closest,(b.x-x)**2+(b.z-z)**2)
      points.push({x,z})
      if(w.land(x,z)==null)blocked++
      samples++
    }
  }
  const landed=w.land(start.x,start.z)-m.y
  f.view('milan',0)
  return {distance,outside,rises,fall,errors,walkers:walkers.length,blocked,samples,
    closest:+Math.sqrt(closest).toFixed(3),landed:+landed.toFixed(3)}
}
