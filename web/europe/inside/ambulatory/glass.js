import * as T from 'three'

// A cabinet is a rectangular window seen from the mirrored eye. An
// asymmetric perspective with the display as near plane means no part of
// the church behind the case can leak into its reflection. The projected
// image is tied to a fixed 3D rectangle, not the main camera's crop.
const a=.739896981,cn=Math.cos(a),sn=Math.sin(a)
const panels=[
  ['silkVeil',1,-.09378,.47973+.113,2*(1.41946-.108),3.80406-.226,.2027],
  ['crossVeil',-1,.0749,1.3651,2*1.0678,2.9675,.173]
]
const V=T.Vector3,vertical=new V(0,1,0)
function cabinet([name,side,u,b,w,h,d],mats){
  const tangent=new V(-cn*side,0,sn),normal=new V(-sn,0,-cn*side)
  const centre=new V(144.724,b+h*.5,side*13.6825).addScaledVector(normal,1.28+d).addScaledVector(tangent,u)
  const coating=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false})
  const uni={screenPicture:{value:null},onCabinet:{value:new T.Matrix4()},silvered:{value:0}}
  coating.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uni)
    shader.vertexShader='varying vec3 pointOnGlass;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      pointOnGlass=(modelMatrix*vec4(position,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 pointOnGlass; uniform sampler2D screenPicture; uniform mat4 onCabinet; uniform float silvered;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(cameraPosition-pointOnGlass);
        vec4 r=onCabinet*vec4(pointOnGlass,1.);
        float angle=abs(dot(eye,vec3(${normal.toArray().join(',').replace(',0,',',0.,')})));
        float fresnel=.037+.321*pow(1.-angle,5.);
        vec3 mirror=vec3(.008,.006,.005);
        if(silvered>.0){
          vec2 uv=clamp(.5+.5*r.xy/max(.001,r.w),.002,.998);
          mirror=texture2D(screenPicture,uv,0.41).rgb;
        }
        outgoingLight=mirror*vec3(.986,1.,1.017);
        diffuseColor.a=mix(.042,fresnel,silvered);
        #include <opaque_fragment>
      `)
  }
  coating.customProgramCacheKey=()=>name
  mats[name]=coating
  return {w,h,normal,tangent,centre,uni,coating}
}

export function caseReflections(mats){
  const cases=panels.map(q=>cabinet(q,mats))
  const mirror=new T.PerspectiveCamera(),frustum=new T.Frustum()
  const bounds=new T.Sphere(),mvp=new T.Matrix4(),offset=new V(),direction=new V()
  const prev=new V(1e5,1e5,1e5)
  let rt,last=-Infinity,used=null
  const size=new T.Vector2()
  return function reflect(renderer,scene,camera,t,low,force){
    for(const {uni} of cases)uni.silvered.value=0
    if(camera.position.x<126||camera.position.y>11.2)return
    camera.updateMatrixWorld()
    mvp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(mvp)
    renderer.getDrawingBufferSize(size)
    let winner=0,selected=null
    for(const pane of cases){
      const {centre,normal,w,h}=pane
      const eye=offset.subVectors(camera.position,centre)
      const d=eye.dot(normal),r=eye.length()
      if(d<.212||r>17.7||d/r<.118)continue
      bounds.set(centre,.5*Math.hypot(w,h))
      if(!frustum.intersectsSphere(bounds))continue
      const area=w*h*d/(r*r*r)
      if(area>winner){winner=area;selected=pane}
    }
    if(!selected)return
    const {w,h,normal,tangent,centre,uni}=selected
    // A stationary glance does not require a redraw every frame. Moving
    // visitors are sampled more often than in the polished stone.
    const H=low?257:Math.min(650,Math.max(280,Math.ceil(.59*size.y/20)*20))
    const W=Math.round(H*w/h)
    if(!rt){
      rt=new T.WebGLRenderTarget(W,H,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
      rt.texture.name='后殿 · 展柜上的倒影'
    }
    uni.screenPicture.value=rt.texture
    uni.silvered.value=1
    if(!force&&W===rt.width&&H===rt.height&&used===selected&&Math.abs(t-last)<(low?.127:.075)&&
      prev.distanceToSquared(camera.position)<(low?.01:.0012))return
    if(W!==rt.width||H!==rt.height)rt.setSize(W,H)
    used=selected;last=t;prev.copy(camera.position)
    offset.subVectors(camera.position,centre)
    const d=offset.dot(normal),x=offset.dot(tangent),y=offset.y
    mirror.position.copy(camera.position).addScaledVector(normal,-2*d)
    mirror.up.copy(vertical)
    mirror.lookAt(direction.copy(mirror.position).add(normal))
    mirror.updateMatrixWorld()
    const n=d+.024,s=n/d
    mirror.near=n;mirror.far=182
    mirror.projectionMatrix.makePerspective((x-w*.5)*s,(x+w*.5)*s,(h*.5-y)*s,(-h*.5-y)*s,n,mirror.far)
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    uni.onCabinet.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const old=renderer.getRenderTarget()
    for(const {coating} of cases)coating.visible=false
    try{
      renderer.setRenderTarget(rt)
      renderer.clear()
      renderer.render(scene,mirror)
    }finally{
      renderer.setRenderTarget(old)
      for(const {coating} of cases)coating.visible=true
    }
  }
}
