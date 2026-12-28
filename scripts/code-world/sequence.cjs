// Executed in the public offline build. Only time and the photographic
// framing are directed here. The normal player, collision solver, flight
// controls, dynamic atmosphere and 3-D code renderer run on every step.
module.exports=async function sequence({width,height,fps,endpoint},capture){
  const {api,voyage,atlas,sim,root,player}=window.home
  const {camera,studio}=api,{f}=voyage,code=studio.code
  await atlas.visitIceland()
  atlas.setSky(1,true)
  window.manualFrames=true
  studio.resolution(width,height)
  const gl=studio.renderer.getContext()
  if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw Error('Unexpected render size')
  const raw=new Uint8Array(width*height*4)
  const step=1/fps
  const ease=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
  function aim(x,y,z,tx,ty,tz,fov){
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
    camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  function key(type,code){window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))}
  const walkIn=14.5,takeOff=22
  // Camera time, simulation time, speed. Cubic Hermite interpolation keeps
  // both speed and position continuous through the slow-motion passages.
  const knots=[[0,0,1],[5,5.65,.95],[7,7.24,.66],[10,9.27,.72],[16,16.7,1.21],
    [18,19,.87],[21.4,20.8,.41],[25,22.94,.97],[29,28.66,1.96],[32.5,35.14,.92],
    [35.5,37.44,1.05],[40,43.1,1.34],[47,51.08,.62]]
  function ramp(t){
    let j=1
    while(j<knots.length-1&&t>knots[j][0])j++
    const [a,x,dx]=knots[j-1],[b,y,dy]=knots[j],k=(t-a)/(b-a)
    return x+(y-x)*k*k*(3-2*k)+(b-a)*k*(k-1)*(dx*(k-1)+dy*k)
  }
  let fluidTime=0,last=-1,clock=0,distance=0,view='wide',state='home'
  const peaks={cloud:0,impact:0,wet:0,count:0}
  function tick(dt){
    clock+=dt
    player(dt,clock)
    voyage.update(dt,clock)
    code.update(dt,f,atlas,root)
  }
  function apartment(t,dt){
    const a=ease(t,-2,12),b=ease(t,10.3,15.1),c=ease(t,8,15)
    if(last<0)root.set(4.24,0,2.93)
    const x=4.24-1.35*b,z=2.93+.54*b
    if(!sim.canStand(x,z))throw Error('Indoor camera walking path blocked at '+t)
    sim.walk(root,x-root.x,z-root.z)
    tick(dt)
    const bob=.013*Math.sin(14*b)*Math.sin(b*Math.PI)
    aim(root.x+.05*(1-a),1.31+.195*a+bob,root.z-.99*(1-a),
      3.62-.23*a+.28*b,1.45+.055*a-.37*c,6.4,50+5*a+10*b)
    if(t>=1.32&&!code.enabled)code.toggle(true)
  }
  function walk(t,dt){
    if(state!=='shore'){
      state='shore'
      atlas.setSky(2)
      if(!voyage.arrive())throw Error('No landing')
      for(let i=0;i<30*fps&&!f.hike;i++)tick(step)
      if(!f.hike)throw Error('Cannot walk ashore')
      for(let i=0;i<fps*.84;i++)tick(step)
      key('keydown','KeyW')
    }
    const p=f.hike
    tick(dt)
    distance=p.travel
    // Look down at the letters dislodged on the steps, then lift the gaze
    // up the actual footpath until the mountain clears the horizon.
    camera.rotation.x-=.24*ease(t,1.4,3.3)*(1-ease(t,3.3,5.6))
    camera.rotation.y-=.143*ease(t,4,7.8)
    camera.updateMatrixWorld()
  }
  function flight(t,cut){
    if(state!=='sky'){
      key('keyup','KeyW')
      voyage.end()
      voyage.crossFalls()
      state='sky'
    }
    const stop=ramp(t)
    const next=cut>=4.46&&cut<7.37?'window':cut>=16.18&&cut<19.59?'pilot':'wide'
    if(next!==view){
      voyage.command(next==='window'||view==='window'?'KeyV':'KeyF')
      view=next
    }
    const count=Math.max(1,Math.ceil((stop-fluidTime)*30-1e-8))
    const dt=(stop-fluidTime)/count
    for(let i=0;i<count;i++){
      tick(dt);fluidTime+=dt
      const contact=code.contact
      for(const k of Object.keys(peaks))peaks[k]=Math.max(peaks[k],contact[k])
    }
    if(view==='window'){
      const a=ease(stop,4.4,7.54)
      aim(4.19-.06*a,1.41+.08*a,3.55+.93*a,3.63+.48*a,2.21+.45*a,15,69-7*a)
    }
  }
  // Three true poses inside a short shutter, with the central exposure
  // weighted twice. Integrate light before re-encoding. A cut always lands
  // between shutters, so no frame can mix the dashboard and the exterior.
  const taps=[0,.15,.30]
  let previous=-step
  window.sample=async({index,board})=>{
    for(let n=last+1;n<=index;n++){
      const base=n/fps,cut=base>=takeOff?ramp(base-takeOff):0
      for(let k=0;k<taps.length;k++){
        const t=base+taps[k]*step,dt=t-previous
        previous=t
        if(base<walkIn)apartment(t,dt)
        else if(base<takeOff)walk(t-walkIn,dt)
        else flight(t-takeOff,cut)
        if(n!==index||board&&k!==1)continue
        studio.draw(voyage.instrumentsPass)
        if(gl.isContextLost())throw Error('Lost GL context')
        if(!board)capture(k)
      }
      last=n
    }
    const report={i:index,time:index/fps,phase:state,view,distance,flight:fluidTime,progress:code.progress,peaks}
    if(board)return {...report,image:gl.canvas.toDataURL('image/jpeg',.95).split(',')[1]}
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Failed to read frame '+index)
    if(index>=11*fps){
      const pixels=new Uint32Array(raw.buffer)
      for(let i=0;i<pixels.length;i+=61){
        const v=pixels[i]
        if((v^(v>>>8))&65535)throw Error('Non-neutral pixels in frame '+index)
      }
    }
    // Retry the same pixels after a local connection reset. Never tick the
    // simulation again when only the transport needs to recover.
    for(let attempt=0;;attempt++){
      const sent=await fetch(endpoint+index,{method:'POST',body:raw}).catch(()=>null)
      if(sent?.ok)break
      if(attempt===4||sent&&sent.status!==503)throw Error('Failed to write frame '+index)
      await new Promise(done=>setTimeout(done,250*(attempt+1)))
    }
    return report
  }
  return {frames:(takeOff+knots.at(-1)[0])*fps}
}
