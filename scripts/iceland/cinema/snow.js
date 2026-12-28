import * as T from 'three'

// A frozen volume in world space. Recycle flakes only beyond the distance
// fade, never against the near plane or the edges of a particular frame.
export function flurries(land){
 const count=29500,data=new Float32Array(count*3)
 let seed=61591
 for(let i=0;i<data.length;i++){
    seed=Math.imul(seed,1664525)+1013904223>>>0
    data[i]=seed/4294967296
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(data,3))
 const uniforms={
    seconds:{value:0},amount:{value:0},viewport:{value:0},mixes:{value:land.lightMix},center:{value:land.eye.position}
 }
 const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:true,transparent:true,
    vertexShader:`
    uniform float seconds,amount,viewport;
    uniform vec3 mixes,center;
    varying float opacity;
    varying vec3 tint;
    void main(){
      float speed=fract(dot(position,vec3(11.17,21.26,37.54)));
      float size=fract(dot(position,vec3(6.14,47.17,9.56)));
      float phase=6.283*speed;
      float side=mix(23.,82.,step(.34,position.y));
      vec3 particle=position*side;
      particle.x+=seconds*(1.82+.83*speed)+.48*sin(.57*seconds+4.*phase);
      particle.y-=seconds*(.84+.94*speed)+.25*cos(.97*seconds+2.*phase);
      particle.z+=seconds*(.31-.65*size)+.21*sin(seconds+phase);
      vec3 delta=mod(particle-center,side)-side*.5;
      vec4 mv=viewMatrix*vec4(center+delta,1.);
      float d=length(delta),fade=(1.-smoothstep(.33,.488,d/side))*smoothstep(.71,3.24,d);
      float diameter=(.0045+.0136*size*size)*viewport*projectionMatrix[1][1]/max(.9,-mv.z);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(diameter,1.6,viewport*.0115);
      opacity=amount*fade*min(1.,diameter*.72)*(.18+.56*speed);
      if(cameraPosition.y<.0)opacity=0.;
      tint=mixes.x*vec3(.946,.967,1.09)+mixes.y*vec3(.708,.612,.643)+mixes.z*vec3(.117,.189,.228);
    }`,
    fragmentShader:`
    varying float opacity;
    varying vec3 tint;
    void main(){
      vec2 xy=gl_PointCoord-.5;
      float a=opacity*(1.-smoothstep(.061,.257,dot(xy,xy)));
      gl_FragColor=vec4(tint,a);
    }`
 })
 const points=new T.Points(geo,mat)
 points.frustumCulled=false;points.renderOrder=538;points.name='飘雪';points.visible=false
 points.onBeforeRender=renderer=>{uniforms.viewport.value=renderer.domElement.height}
 land.scene.add(points)
 return s=>{
   points.visible=s.flakes>.00001
   uniforms.seconds.value=s.windTime??(15+s.t)
   uniforms.amount.value=s.flakes||0
 }
}
