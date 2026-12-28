import * as T from 'three'
import {type} from './letters.js'
import {depthGLSL,front} from './surface.js'

// A very small depth snapshot at the start of the shot gives each thread
// a permanent destination on the actual furniture. It remains in the
// same place if the observer walks past it while it is still forming.
const vertex=/*glsl*/`
uniform sampler2D anchors;
uniform mat4 birth,viewProjection;
uniform vec4 glass;
uniform vec2 px;
uniform float reveal;
varying vec4 symbol;
${type}
${depthGLSL}
${front}
void main(){
  int lane=gl_VertexID/5;
  float k=float(gl_VertexID%5);
  vec2 seed=vec2(float(lane),19.3);
  vec2 uv=(floor(vec2(dice(seed),dice(seed+7.77))*vec2(144.,96.))+.5)/vec2(144.,96.);
  float d=unpackRGBAToDepth(textureLod(anchors,uv,0.));
  float z=distanceZ(d,glass.xy);
  vec3 p=(birth*vec4((2.*uv-1.)*glass.zw*z,-z,1.)).xyz;
  bool lamp=paper(p);
  float a=dice(seed+17.2),b=dice(seed+5.8);
  float age=reveal-roomFront(p,lamp)-.044*(a-.5)-.006*k;
  if(z<.26||z>10.||age<-.106||age>.05){
    gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
  }
  float flight=1.-smoothstep(-.134,.018,age);
  float turn=b*6.283+flight*2.6;
  vec3 axis=normalize(birth[3].xyz-p);
  vec3 curl=vec3(sin(turn),.21*sin(2.*turn),cos(turn));
  vec3 offset=axis*(.22+.26*b)+curl*(.13+.17*a)+vec3(0.,.29+.6*a,0.);
  if(lamp)offset=.46*normalize(p-vec3(3.431,1.812,4.15))+.35*curl+vec3(0.,.31,0.);
  p+=flight*offset*min(z*.6,1.);
  gl_Position=viewProjection*vec4(p,1.);
  float size=(.024+.022*b)/max(.03,gl_Position.w*2.*glass.w*px.y);
  gl_PointSize=clamp(size,1.6,.043/px.y);
  float gain=smoothstep(-.106,-.048,age)*(1.-smoothstep(-.009,.05,age));
  gain*=(.28+.63*b)*(1.-.162*k)*smoothstep(.5,1.,gl_Position.w);
  symbol=vec4(gl_Position.w,gain,floor(dice(seed+k*.434)*64.),gl_PointSize);
}`
const fragment=/*glsl*/`
uniform vec2 px;
varying vec4 symbol;
${type}
${depthGLSL}
void main(){
  if(readZ(gl_FragCoord.xy*px)<symbol.x-.008)discard;
  vec2 at=(vec2(gl_PointCoord.x,1.-gl_PointCoord.y)-.5)*vec2(1.4,1.)+.5;
  float m=letter(symbol.z,at,log2(37./symbol.w));
  gl_FragColor=vec4(symbol.y*m);
}`
export function formation(u){
  const anchors=new T.WebGLRenderTarget(144,96,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const birth=new T.Matrix4(),glass=new T.Vector4(),viewProjection=new T.Matrix4()
  const material=new T.ShaderMaterial({
    uniforms:{...u,anchors:{value:anchors.texture},birth:{value:birth},glass:{value:glass},viewProjection:{value:viewProjection}},
    vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*5*1420),3))
  const points=new T.Points(geo,material)
  points.frustumCulled=false
  let captured=false
  function prepare(draw){
    if(captured)return
    birth.copy(u.nearEye.value)
    glass.set(u.range.value.x,u.range.value.y,u.lenses.value.x,u.lenses.value.y)
    draw(0,anchors)
    captured=true
  }
  function draw(renderer,eye){
    viewProjection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    const auto=renderer.autoClear
    renderer.autoClear=false
    try{renderer.render(points,eye)}finally{renderer.autoClear=auto}
  }
  return {prepare,draw,dispose(){anchors.dispose();geo.dispose();material.dispose()}}
}
