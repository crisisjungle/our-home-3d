import upper from './cihelna/canopy.json'
import * as THREE from 'three'

// The underlying measured mesh keeps the volume of the canopy. These points
// restore its observed crown edges. Each point samples an actual position,
// height and colour. The alpha silhouette is from a Kampa aerial image.
export function foliage(cloud, texture, state) {
  const g = new THREE.BufferGeometry()
  const offset=cloud.positions.length
  const positions=new Float32Array(offset+upper.points.length/2)
  const colours=new Uint8Array(positions.length)
  positions.set(cloud.positions)
  colours.set(cloud.colours)
  for(let i=0;i<upper.points.length;i+=6){
    for(let k=0;k<3;k++){
      positions[offset+i/2+k]=upper.points[i+k]*.01
      colours[offset+i/2+k]=upper.points[i+3+k]
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(positions,3))
  g.setAttribute('color', new THREE.BufferAttribute(colours,3,true))
  const uniforms = {
    night: state.night,
    original: state.original,
    april: state.april,
    barePark: state.barePark,
    bareCourt: state.bareCourt,
    replacement: { value: state.mask },
    canopyImage: { value: texture },
    heightPx: { value: 720 },
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    fog: true,
    vertexColors: true,
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      uniform float heightPx;
      uniform float night;
      uniform bool original;
      uniform bool april;
      uniform bool barePark;
      uniform bool bareCourt;
      uniform sampler2D replacement;
      varying vec3 shade;
      varying vec2 angle;
      void main(){
        vec4 mvPosition = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mvPosition;
        vec2 pattern = fract(position.xz * vec2(.4689,.39359));
        float a = dot(pattern,vec2(4.673,5.561));
        angle = vec2(cos(a),sin(a));
        gl_PointSize = clamp(heightPx*.5*(3.34+pattern.x*.98)*projectionMatrix[1][1]/max(1.,-mvPosition.z),1.,298.);
        if (!original && textureLod(replacement,position.xz/vec2(2560.,1600.)+.5,0.).r>.1) gl_Position=vec4(2.,2.,2.,1.);
        if(bareCourt && all(lessThan(abs(position.xz-vec2(-97.,-171.)),vec2(5.2,5.2))))
          gl_Position=vec4(2.,2.,2.,1.);
        if(barePark && all(lessThan(abs(position.xz-vec2(-34.,-282.)),vec2(34.,56.))))
          gl_Position=vec4(2.,2.,2.,1.);
        if(april && all(lessThan(abs(position.xz-vec2(-525.,-212.)),vec2(10.5,10.5))))
          gl_Position=vec4(2.,2.,2.,1.);
        shade=pow(color.rgb,vec3(2.2))*mix(vec3(2.15,2.34,2.13),vec3(.16,.23,.34),night);
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D canopyImage;
      varying vec3 shade;
      varying vec2 angle;
      void main(){
        vec2 uv=mat2(angle,vec2(-angle.y,angle.x))*(gl_PointCoord-.5)+.5;
        vec4 leaf=texture2D(canopyImage,uv);
        if(leaf.a<.54)discard;
        gl_FragColor=vec4(leaf.rgb*shade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  })
  Object.assign(mat.uniforms,uniforms)
  const points = new THREE.Points(g,mat)
  points.name = 'Praha · Canopy survey'
  const viewport = new THREE.Vector4()
  points.onBeforeRender = renderer => {
    renderer.getCurrentViewport(viewport)
    uniforms.heightPx.value = viewport.w
  }
  return points
}
