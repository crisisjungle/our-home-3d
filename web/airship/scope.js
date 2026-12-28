import * as T from 'three'

// A second, upward-looking camera on the actual rig. It shares the live
// instance buffers (including each loose string) and the existing GL context.
// Draw straight into a small scissor after the main pass without a readback.
export function roofScope(group,rig,light){
  const canopy=rig.group
  const eye=new T.PerspectiveCamera(54,1,.15,140)
  const tint=new T.Color(),old=new T.Color()
  const day=new T.Color(0x88c3e4),evening=new T.Color(0xf6b197)
  const scissor=new T.Vector4(),viewport=new T.Vector4()
  function draw(renderer,frame,motion,code){
    if(!frame||!frame.offsetWidth)return
    const {left,bottom,width,height}=frame.getBoundingClientRect()
    const x=Math.round(left),y=Math.round(innerHeight-bottom)
    const w=Math.ceil(width),h=Math.ceil(height)
    if(!w||!h||w<95||h<50)return
    const useScissor=renderer.getScissorTest(),dirty=renderer.shadowMap.needsUpdate
    const alpha=renderer.getClearAlpha(),wasVisible=canopy.visible
    renderer.getScissor(scissor);renderer.getViewport(viewport);renderer.getClearColor(old)
    eye.aspect=w/h
    // Match the release recoil. Keep some space above and aft of the
    // canopy until the loose tails have passed the fixed roof camera.
    const release=motion?.release||0
    eye.fov=54+10*release
    eye.position.set(6.7,12.26,-22.4-7.3*release)
    eye.lookAt(2.7,21.04+3.35*release,-.5-3.1*release)
    eye.updateProjectionMatrix()
    tint.lerpColors(day,evening,light.lightMix.value.y)
    try{
      renderer.shadowMap.needsUpdate=false
      renderer.setScissorTest(true)
      renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h)
      renderer.setClearColor(tint,1)
      canopy.visible=true
      rig.sort(eye,h*renderer.getPixelRatio())
      if(code?.active)code.inset(group,eye,w,h)
      else renderer.render(group,eye)
    }finally{
      canopy.visible=wasVisible
      renderer.setClearColor(old,alpha)
      renderer.setScissor(scissor);renderer.setScissorTest(useScissor);renderer.setViewport(viewport)
      renderer.shadowMap.needsUpdate=dirty
    }
  }
  return draw
}
