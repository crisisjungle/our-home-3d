import * as T from 'three'
import {codeWorld} from './world.js'

// The two stand-alone viewers do not use studio(). Keep their own camera,
// clock and input handlers. The extra target is only needed underwater.
export function standalone(renderer,camera,busy=()=>false){
  const code=codeWorld(renderer,camera)
  const size=new T.Vector2()
  let rt=null
  function begin(){
    if(!code.active)return
    rt??=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),
      type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
    renderer.getDrawingBufferSize(size)
    rt.setSize(size.x,size.y)
    renderer.setRenderTarget(rt)
  }
  function update(dt,subject={external:true},environment){
    code.update(dt,subject,environment)
    if(!code.active&&rt){rt.dispose();rt=null}
  }
  addEventListener('keydown',e=>{
    if(!['Digit0','Numpad0'].includes(e.code)||e.repeat||e.ctrlKey||e.altKey||e.metaKey||busy())return
    if(e.composedPath()[0]?.closest?.('input,textarea,select,[contenteditable]'))return
    code.toggle()
  })
  const initial=new URLSearchParams(location.search).get('code')
  if(initial==='1')code.set(1)
  else if(initial==='')code.toggle(true,1.2)
  return {code,begin,update,save:()=>code.remember(rt,camera),end:(view=camera)=>code.finish(rt,view)}
}
