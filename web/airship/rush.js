import * as T from 'three'

const {smoothstep,damp,clamp}=T.MathUtils

// A short optical push on throttle engagement, followed by the much
// smaller steady widening from speed. All times are simulation seconds.
export function thrust(){
  let held=false,age=10,power=0,previous=0
  function update(dt,speed,fast,limit){
    const v=Math.abs(speed)/limit
    const on=fast&&v>.03&&(held||v>previous)
    if(on&&!held)age=dt
    else age+=dt
    held=on;previous=v
    const hit=age>=1.7?0:smoothstep(age,0,.13)*Math.exp(-Math.max(0,age-.13)*3.9)
    const steady=smoothstep(v,limit<35 ? .59 : .39,.94)
    power=damp(power,steady,steady>power?12:6,dt)
    return {power,hit}
  }
  return {update}
}

// Sample only the current frame. This runs between the outside view and
// the physical instrument pass, so neither controls nor dials get smeared.
export function radialPass(){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const size=new T.Vector2()
  const u={image:{value:null},aspect:{value:1},amount:{value:0},mask:{value:0},
    direction:{value:new T.Vector2()},time:{value:0},mist:{value:0},light:{value:new T.Vector3(1,0,0)}}
  const material=new T.ShaderMaterial({
    uniforms:u,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D image;
      uniform float aspect,amount,mask,time,mist;
      uniform vec2 direction;
      uniform vec3 light;
      varying vec2 coord;
      float hash(vec2 v){
        vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float cloud(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f*=f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=coord-.5;
        float edge=smoothstep(.16,.64,length(p));
        // Protect the hull, rigging and canopy even when the camera is
        // directly behind them and the balloons reach the top of frame.
        if(mask>0.){
          vec2 q=vec2(p.x*aspect,max(0.,abs(p.y)-mask*.7));
          edge*=smoothstep(mask,mask*1.6,length(q));
        }
        float strength=amount*edge;
        if(strength<.002)discard;
        vec2 path=p-direction;
        float jitter=hash(gl_FragCoord.xy);
        vec3 col=vec3(0.);
        float total=0.;
        for(int i=0;i<10;i++){
          float f=(float(i)+jitter)*.1;
          float weight=1.-.71*f;
          col+=texture2D(image,coord-path*(.174*strength*f)).rgb*weight;
          total+=weight;
        }
        col/=total;
        if(mist>.01){
          vec2 wind=path*vec2(aspect,1.)*4.3;
          vec2 uv=wind/(.27+length(wind))+vec2(-.16*time,time*.73);
          uv*=vec2(3.6,2.8);
          uv+=vec2(.53*length(wind),-.96*length(wind));
          float vapor=cloud(uv)+.54*cloud(uv*2.62)+.18*cloud(uv*6.48);
          vec3 haze=light.x*vec3(.955,.99,1.)+light.y*vec3(1.,.768,.606)+light.z*vec3(.26,.4,.59);
          col=mix(col,haze,.57*strength*mist*smoothstep(.65,1.21,vapor));
        }
        // image is the display-space framebuffer. Leave unprocessed pixels
        // and its transfer function unchanged.
        gl_FragColor=vec4(col,1.);
      }`
  })
  const geometry=new T.PlaneGeometry(2,2)
  const quad=new T.Mesh(geometry,material)
  quad.frustumCulled=false
  scene.add(quad)
  const axis=new T.Vector3(),center=new T.Vector3(2.7,11,-.5)
  function draw(renderer,cam,f,light){
    if(renderer.getRenderTarget())return
    renderer.getDrawingBufferSize(size)
    let frame=u.image.value
    if(!frame||frame.image.width!==size.x||frame.image.height!==size.y){
      frame?.dispose()
      frame=u.image.value=new T.FramebufferTexture(size.x,size.y)
      frame.magFilter=frame.minFilter=T.LinearFilter
    }
    const m=f.motion
    if(f.velocity)axis.copy(f.velocity)
    else axis.set(-m.windX,m.vertical,f.speed-m.windZ)
    axis.transformDirection(cam.matrixWorldInverse)
    u.aspect.value=cam.aspect
    u.mask.value=f.mask??(f.cockpit?0:clamp(5.72/(Math.tan(cam.fov*Math.PI/360)*cam.position.distanceTo(center)),.125,.53))
    u.direction.value.set(axis.x*.27/cam.aspect,axis.y*.24).clampScalar(-.21,.21)
    u.amount.value=m.rush*(f.cockpit?.69:1)
    u.time.value=m.time
    u.mist.value=m.cloud
    if(light)u.light.value.copy(light)
    const auto=renderer.autoClear,dirty=renderer.shadowMap.needsUpdate
    try{
      renderer.copyFramebufferToTexture(frame)
      renderer.autoClear=false;renderer.shadowMap.needsUpdate=false
      renderer.render(scene,camera)
    }finally{
      renderer.shadowMap.needsUpdate=dirty
      renderer.autoClear=auto
    }
  }
  function dispose(){u.image.value?.dispose();material.dispose();geometry.dispose()}
  return {draw,dispose}
}

export function flightRush(){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let effect=null,state=null,rig=null
  function update(dt,cam,f,fast,limit){
    const m=f.motion
    if(rig!==m){rig=m;state=thrust()}
    const {power,hit}=state.update(m.frozen?0:dt,f.speed,fast,limit)
    if(!f.external||reduced?.matches||m.frozen||m.sightseeing){
      m.rush=0
      return
    }
    m.rush=Math.min(1,.86*power+.79*hit)
    // The chase and helm controllers restore their own base lens each frame.
    const push=(5.3*power+7.8*hit)*(f.cockpit?.36:1)
    if(push>.01){
      cam.fov+=push
      cam.updateProjectionMatrix()
    }
  }
  function draw(renderer,cam,f,light){
    if(!f.external||!(f.motion?.rush>=.055))return
    if(!effect)effect=radialPass()
    effect.draw(renderer,cam,f,light)
  }
  function dispose(){effect?.dispose();effect=state=rig=null}
  return {update,draw,dispose}
}

