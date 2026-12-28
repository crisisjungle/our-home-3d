import * as T from 'three'

// Project the same skinned vertices onto the local ground plane. Stencil
// accumulation shades the paving only once where limbs or travellers overlap.
export function cast(mesh,uniforms,rig='',pose='vec3 transformed=position;',poses){
  const g=mesh.geometry
  g.setAttribute('slope',new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    stencilWrite:true,stencilRef:0,stencilFunc:T.EqualStencilFunc,stencilZPass:T.IncrementWrapStencilOp,
    uniforms:poses?{...uniforms,poses:{value:poses}}:uniforms,
    vertexShader:rig+`
      attribute vec3 slope;
      uniform vec3 sun;
      varying float dist;
      void main(){
        ${pose}
        vec3 relative=mat3(instanceMatrix)*transformed;
        vec3 loc=instanceMatrix[3].xyz;
        // Intersect the sun ray with the inclined slab under the scan.
        float above=relative.y-slope.z*dot(relative.xz,slope.xy);
        float up=max(.29,sun.y-slope.z*dot(sun.xz,slope.xy));
        vec2 q=relative.xz-sun.xz*above/up;
        loc+=vec3(q.x,dot(q,slope.xy)+.005,q.y);
        vec4 p=viewMatrix*vec4(loc,1.);
        dist=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float opacity;
      varying float dist;
      void main(){gl_FragColor=vec4(.005,.01,.021,opacity*(1.-smoothstep(70.,155.,dist)));}
    `
  })
  const shade=new T.InstancedMesh(g,mat,0)
  shade.instanceMatrix=mesh.instanceMatrix
  shade.frustumCulled=false;shade.renderOrder=2;shade.name='日光 · 行人投影'
  shade.visible=false;shade.layers.set(1)
  return shade
}
