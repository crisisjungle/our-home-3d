import * as T from 'three'

// Hold a slow shutter only after the player has framed the falls and
// stopped moving. Accumulate actual frames in linear light, before tone
// mapping and UI. The equivalent sample count at 30 Hz is about ten.
export function slowShutter(){
  let film,last,weather,water
  const pose=new T.Matrix4(),lens=new T.Matrix4()
  const uniforms={frame:{value:null},weight:{value:1}}
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,transparent:true,toneMapped:false,
    vertexShader:`varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 at;uniform sampler2D frame;uniform float weight;
      void main(){gl_FragColor=vec4(texture2D(frame,at).rgb,weight);}`
  }))
  plane.name='观景台 · 慢快门'
  plane.frustumCulled=false
  function still(matrix,previous){
    for(let i=0;i<16;i++){
      const eps=i>=12&&i<=14 ? .00008 : .000004
      if(Math.abs(matrix.elements[i]-previous.elements[i])>eps)return false
    }
    return true
  }
  function clear(){
    if(!film)return
    film.dispose()
    uniforms.frame.value=null
    film=last=undefined
  }
  function dispose(){
    clear()
    plane.geometry.dispose()
    plane.material.dispose()
  }
  function sample(renderer,source,screen,eye,t,sky,stage){
    if(!film){
      film=new T.WebGLRenderTarget(source.width,source.height,{type:source.texture.type,depthBuffer:false})
    }
    const dt=t-last
    const same=dt>=0&&dt<.18&&sky===weather&&stage===water&&
      film.width===source.width&&film.height===source.height&&
      still(eye.matrixWorld,pose)&&still(eye.projectionMatrix,lens)
    if(!same){
      pose.copy(eye.matrixWorld);lens.copy(eye.projectionMatrix)
      film.setSize(source.width,source.height)
      weather=sky;water=stage
    }else if(dt===0)return film.texture
    uniforms.frame.value=source.texture
    uniforms.weight.value=same?1-Math.exp(-dt/.17):1
    const clear=renderer.autoClear,prior=renderer.getRenderTarget()
    try{
      // A failed draw cannot be blended into a subsequent photograph.
      last=undefined
      renderer.setRenderTarget(film)
      renderer.autoClear=false
      renderer.render(plane,screen)
      last=t
      return film.texture
    }finally{
      renderer.setRenderTarget(prior)
      renderer.autoClear=clear
    }
  }
  return {sample,plane,clear,dispose}
}
