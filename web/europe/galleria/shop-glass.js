// Project onto the transom and full-height glazed panels below the Rinascente
// canopy. Clip at its exterior face so the stockrooms cannot appear in
// the mirror. The reflected camera never becomes the navigation camera.
import * as T from 'three'
import {display,displayPlane} from './rinascente.js'

export function shopGlass(mesh,night){
  const view=new T.Frustum(),camera=new T.PerspectiveCamera()
  const plane=new T.Plane(),local=new T.Plane()
  const [[x,z],[u,v]]=display
  local.setFromNormalAndCoplanarPoint(new T.Vector3(z-v,0,u-x).normalize(),new T.Vector3(x,0,z))
  local.constant-=displayPlane
  const clip=new T.Vector4(),q=new T.Vector4(),sz=new T.Vector2(),dir=new T.Vector3()
  const pv=new T.Matrix4(),mirror=new T.Matrix4(),bounds=new T.Box3()
  const strength={value:0},map={value:null}
  const used=mesh.material=new T.MeshBasicMaterial({color:0x433c37,side:T.DoubleSide})
  used.name='Via San Raffaele · 百货商店橱窗倒影'
  used.onBeforeCompile=s=>{
    s.uniforms.uMirror={value:mirror}
    s.uniforms.uWeight=strength
    s.uniforms.uImage=map
    s.uniforms.uNight=night
    s.vertexShader='uniform mat4 uMirror; varying vec4 vGlass; varying vec3 vWorld;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        vGlass=uMirror*vec4(vWorld,1.);`)
    s.fragmentShader='varying vec4 vGlass; varying vec3 vWorld; uniform sampler2D uImage; uniform float uWeight,uNight;\n'+
      s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=vGlass.xy/max(.0001,vGlass.w)*.5+.5;
        float edge=smoothstep(0.,.031,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
        vec3 r=texture2D(uImage,clamp(q,0.,1.)).rgb;
        float n=abs(dot(normalize(vWorld-cameraPosition),vec3(-.994583,0.,.103921)));
        float film=mix(.635,.243,smoothstep(.08,.869,n));
        vec3 ambient=mix(vec3(.027,.026,.023),vec3(.068,.037,.019),uNight);
        outgoingLight=mix(ambient,ambient*.248+r*film*vec3(.931,.972,1.),edge*uWeight);
        #include <opaque_fragment>`)
  }
  let last=-1,target=null
  function renderShop(scene,renderer,eye,t,low,force){
    mesh.updateWorldMatrix(true,false)
    plane.copy(local).applyMatrix4(mesh.matrixWorld)
    const distance=plane.distanceToPoint(eye.position)
    if(distance<.031||distance>23){strength.value=0;return}
    view.setFromProjectionMatrix(pv.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    if(!view.intersectsObject(mesh)||bounds.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).distanceToPoint(eye.position)>24){
      strength.value=0;return
    }
    if(!force&&strength.value>0&&t>=last&&t-last<(low?.079:.034))return
    last=t
    if(!target){
      target=new T.WebGLRenderTarget(2,2)
      map.value=target.texture
    }
    renderer.getDrawingBufferSize(sz)
    const scale=Math.min(.64,(low?448:824)/Math.max(sz.x,sz.y))
    target.setSize(Math.max(2,Math.round(sz.x*scale)),Math.max(2,Math.round(sz.y*scale)))
    camera.copy(eye)
    camera.position.addScaledVector(plane.normal,-2*distance)
    camera.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(plane.normal)
    eye.getWorldDirection(dir).reflect(plane.normal)
    camera.lookAt(dir.add(camera.position))
    camera.updateMatrixWorld()
    const m=camera.projectionMatrix.elements
    m[0]*=.949;m[5]*=.943;m[8]*=-.949;m[9]*=.943
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    plane.constant+=.025
    plane.applyMatrix4(camera.matrixWorldInverse)
    clip.set(...plane.normal,plane.constant)
    q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
    if(clip.dot(q)<.001){strength.value=0;return}
    clip.multiplyScalar(2/clip.dot(q))
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    mirror.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const old=renderer.getRenderTarget(),visible=mesh.visible
    mesh.visible=false
    try{
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene,camera)
      strength.value=1
    }finally{
      mesh.visible=visible
      renderer.setRenderTarget(old)
    }
  }
  return {renderShop,dispose(){used.dispose();target?.dispose()}}
}
