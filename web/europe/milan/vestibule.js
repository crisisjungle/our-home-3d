// View through the open bronze leaves at the west end. The street and
// the nave have separate scene graphs and use the same local metre. An
// asymmetric frustum starts just beyond the inner oak at x=2.056. Clip
// the street pass against the *actual* leaves, handles, sill and lintel.
// No photograph of the aisle or copy of its geometry is needed.
import * as T from 'three'
import {stoneSamples} from './vein.js'
import {gates} from './threshold.js'

const {clamp,smoothstep}=T.MathUtils
const lip=1.348,inner=2.215,half=.841,height=3.747,sill=.0055
const forward=new T.Vector3(1,0,0)

// The render target covers just the open interval in the back of the
// vestibule. Moving sideways changes both off-axis shifts, without yaw.
export function frameOpening(eye,camera,axis){
  const dx=inner-eye.x,dz=axis-eye.z
  camera.position.copy(eye)
  camera.near=dx
  camera.far=224
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(.5*height/dx))
  camera.aspect=2*half/height
  camera.lookAt(eye.clone().add(forward))
  camera.projectionMatrix.makePerspective(dz-half,dz+half,height-eye.y,-eye.y,dx,camera.far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  return (lip-eye.x)/dx
}

// Bridge the space from the surveyed sill to the oak lining. Ray/plane
// intersections preserve the height of the marble and the depth of the
// reveals when looking sharply down. The thickness between the two door
// models is an estimate, using the outer floor's measured grain and bond.
function aperture(target,marble){
  return new T.ShaderMaterial({
    uniforms:{interior:{value:target.texture},vein:{value:marble},viewer:{value:new T.Vector3()},
      axis:{value:0},exposure:{value:1},sun:{value:1}},
    vertexShader:`
      varying vec2 atLip;
      void main(){
        atLip=vec2(position.x,position.y+${height*.5});
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D interior,vein;
      uniform vec3 viewer;
      uniform float axis,exposure,sun;
      varying vec2 atLip;
      ${stoneSamples}
      void main(){
        const float lip=${lip},exitX=${inner},span=${half},high=${height};
        vec2 origin=vec2(viewer.z-axis,viewer.y);
        vec2 d=(atLip-origin)/(lip-viewer.x);
        vec2 end=atLip+d*(exitX-lip);
        vec2 tex=vec2(.5+end.x/(2.*span),end.y/high);
        vec3 nave=texture2D(interior,clamp(tex,0.,1.)).rgb;
        // Find the first edge touched before the inner opening. Positive
        // denominators and an explicit sense keep axial views finite.
        vec2 wall=vec2(d.x>0.?span:-span,d.y>0.?high:0.);
        vec2 hit=abs(wall-atLip)/max(vec2(.000001),abs(d));
        float t=min(exitX-lip,min(hit.x,hit.y));
        vec2 pt=atLip+d*t;
        vec2 q=vec2(lip+t,pt.x+axis)/vec2(1.093,.454);
        q.x+=mod(floor(q.y),2.)*.5;
        vec3 floorStone=mineral(vein,q,.925);
        floorStone*=1.-.44*iJoint(q,vec2(.004,.012));
        vec3 c=nave*exposure;
        float depth=t/(exitX-lip);
        if(min(hit.x,hit.y)<exitX-lip){
          float stepDown=1.-smoothstep(-.15,1.,depth);
          if(hit.y<hit.x&&d.y<0.){
            float rim=.69+.31*smoothstep(.0,.16,span-abs(pt.x));
            c=floorStone*vec3(.241,.199,.162)*(.311+.819*stepDown)*rim*sun;
          }else{
            vec3 oak=vec3(.081,.039,.025)*(.23+.462*stepDown);
            float edge=1.-smoothstep(.007,.019,min(abs(t-.058),abs(t-.772)));
            c=oak*(1.-.57*edge)*sun;
          }
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}

export function vestibule(renderer,site,room,people,low){
  const camera=new T.PerspectiveCamera()
  camera.layers.enable(1)
  const target=new T.WebGLRenderTarget(low?216:448,low?480:992,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:true
  })
  const opening=new T.Mesh(new T.PlaneGeometry(half*2,height),
    aperture(target,site.output.marbleAtlas))
  opening.name='Duomo · veduta della navata laterale'
  opening.rotation.y=-Math.PI/2
  opening.visible=false
  site.output.group.add(opening)
  const eye=new T.Vector3(),dir=new T.Vector3(),prev=new T.Vector3()
  let current=null,loading=false,oldTime=-Infinity,oldAxis=0,oldLight=-1
  function update(view,t,night,light,force,active){
    opening.visible=false
    if(!active||view.view?.enabled||view.userData.plateNear)return
    eye.copy(view.position).sub(site.output.group.position)
    eye.y-=sill
    if(eye.x< -14.52||eye.x>.855||eye.y<.33||eye.y>4.68)return
    const gate=gates.find(q=>Math.abs(q.axis-eye.z)<4.4)
    if(!gate)return
    if(!current&&!loading){
      loading=true
      room('milan').then(r=>{current=r},()=>{loading=false})
    }
    if(!current||eye.x< -9.23||eye.y>3.56)return
    const {axis}=gate
    const width=Math.abs(eye.z-axis)
    const gain=(1-smoothstep(width,1.29,3.47))*smoothstep(eye.x,-9.23,-5.82)
    if(gain<=0||view.getWorldDirection(dir).x<-.24)return
    frameOpening(eye,camera,axis)
    opening.position.set(lip,sill+height*.5,axis)
    const uniforms=opening.material.uniforms
    uniforms.viewer.value.copy(eye)
    uniforms.axis.value=axis
    uniforms.exposure.value=gain*clamp(.157+.489*smoothstep(eye.x,-6.23,.77)+.398*night,.105,1.01)
    uniforms.sun.value=gain*(1.-.71*night)
    opening.visible=true
    const pause=low?.122:.081
    if(!force&&axis===oldAxis&&Math.abs(oldLight-night)<.022&&Math.abs(oldTime-t)<pause&&
        prev.distanceToSquared(eye)<.000036)return
    const old=renderer.getRenderTarget(),refresh=renderer.shadowMap.needsUpdate
    const polished=current.polished.value,parent=people.group.parent
    try{
      renderer.shadowMap.needsUpdate=false
      current.polished.value=0
      current.scene.add(people.group)
      people.update(t,camera,false,light,current)
      current.update(t,night,camera)
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(current.scene,camera)
      oldTime=t;oldAxis=axis;oldLight=night;prev.copy(eye)
    }finally{
      current.polished.value=polished
      parent.add(people.group)
      renderer.setRenderTarget(old)
      renderer.shadowMap.needsUpdate=refresh
    }
  }
  return {opening,update,prepared(model){current=model}}
}
