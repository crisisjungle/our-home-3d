import * as T from 'three'

// Flip both the world and camera's local Y to preserve view handedness.
// The extra viewing angle accommodates the waves near the edges.
export function mirror(w,h,level,scale){
 const reflected=new T.PerspectiveCamera(),vp=new T.Matrix4()
 const rt=new T.WebGLRenderTarget(Math.round(w*scale),Math.round(h*scale),{
    type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const flip=new T.Matrix4().makeScale(1,-1,1),lake=flip.clone().setPosition(0,2*level,0)
 return {
   uniforms:{mirror:{value:rt.texture},mirrorVP:{value:vp}},
   capture(r,cam,draw){
     reflected.copy(cam,false)
     reflected.matrix.multiplyMatrices(lake,cam.matrixWorld).multiply(flip)
     reflected.matrix.decompose(reflected.position,reflected.quaternion,reflected.scale)
     reflected.clearViewOffset();reflected.fov=cam.fov*1.34
     reflected.updateProjectionMatrix();reflected.updateMatrixWorld()
     vp.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
     const previous=r.getRenderTarget(),alpha=r.getClearAlpha()
     r.setRenderTarget(rt);r.setClearAlpha(0);r.clear()
     draw(reflected)
     r.setClearAlpha(alpha);r.setRenderTarget(previous)
   }
 }
}
