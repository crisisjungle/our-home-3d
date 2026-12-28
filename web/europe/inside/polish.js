import {caseReflections} from './ambulatory/glass.js'
import * as T from 'three'

// The nave has a common marble datum. Render the actual lower hemisphere
// through that plane so the glazing, moving visitors and rows of benches
// remain in the right place as the observer crouches or changes direction.
export function polish(materials){
  const mirror=new T.PerspectiveCamera()
  const matrix=new T.Matrix4(),size=new T.Vector2(),view=new T.Vector3()
  const last=new T.Vector3(1e4,1e4,1e4),q=new T.Quaternion()
  const uniforms={reflected:{value:null},onMarble:{value:matrix},polished:{value:0}}
  let rt,lastTick=-Infinity,lastFov=0
  function reflect(renderer,scene,camera,t,low,force){
    camera.getWorldDirection(view)
    const threshold=Math.sin(camera.fov*Math.PI/360)
    if(view.y>threshold+.013||camera.position.y>12||camera.position.y<.12){
      uniforms.polished.value=0;return
    }
    renderer.getDrawingBufferSize(size)
    const scale=Math.min(.60,(low?415:800)/Math.max(size.x,size.y))
    const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale))
    if(!rt){
      rt=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
      rt.texture.name='侧廊与中殿 · 大理石反光'
      uniforms.reflected.value=rt.texture
    }
    uniforms.polished.value=1
    if(!force&&w===rt.width&&h===rt.height&&Math.abs(lastFov-camera.fov)<.001&&
       Math.abs(t-lastTick)<(low?.15:.08)&&last.distanceToSquared(camera.position)<.00004&&q.angleTo(camera.quaternion)<.001)return
    if(w!==rt.width||h!==rt.height)rt.setSize(w,h)
    lastTick=t;last.copy(camera.position);lastFov=camera.fov;q.copy(camera.quaternion)
    mirror.position.copy(camera.position);mirror.position.y*=-1
    view.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion)
    mirror.up.y*=-1;mirror.lookAt(view.add(mirror.position))
    mirror.near=camera.near;mirror.far=camera.far
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    mirror.updateMatrixWorld()
    matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const old=renderer.getRenderTarget()
    materials.floor.visible=materials.runner.visible=materials.stemmi.visible=materials.archinto.visible=materials.dialStone.visible=materials.acanthus.visible=materials.bottola.visible=false
    try{
      renderer.setRenderTarget(rt)
      renderer.clear()
      renderer.render(scene,mirror)
    }finally{
      renderer.setRenderTarget(old)
      materials.floor.visible=materials.runner.visible=materials.stemmi.visible=materials.archinto.visible=materials.dialStone.visible=materials.acanthus.visible=materials.bottola.visible=true
    }
  }
  const cabinets=caseReflections(materials)
  return {uniforms,reflect(renderer,scene,camera,t,low,force){
    // Keep the two reflection passes independent, even when the marble
    // reflection was cached or when the viewer only sees one of them.
    uniforms.polished.value=0
    cabinets(renderer,scene,camera,t,low,force)
    reflect(renderer,scene,camera,t,low,force)
  }}
}
