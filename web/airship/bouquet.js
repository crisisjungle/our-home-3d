import * as T from 'three'
import {aerostat,strand,tie,ties,canopyCapacity,radius} from './lift.js'
import {suspension} from './balloon-wind.js'
import {freeFlight,driftCapacity,tailSegments} from './balloon-drift.js'
import {anchor} from './cottage.js'
import {skyRadiance} from '../iceland/craft-light.js'
import {envelope,envelopeIndices} from './envelope.js'

// Bake each neighbour list into offsets into the shared (x,y,z,r) buffer.
// Contacts and shading read the same moving poses without chasing objects.
function adjacency(rows){
  const offsets=new Uint32Array(rows.length+1)
  for(let i=0;i<rows.length;i++)offsets[i+1]=offsets[i]+rows[i].length
  const links=new Uint32Array(offsets[rows.length])
  for(let i=0;i<rows.length;i++)links.set(rows[i],offsets[i])
  return {offsets,links}
}

// The rest grid bounds the search. Shading uses the actual swaying
// envelopes, including part-filled balloons and gaps left by a cut.
const shadeReach=3.4*radius
function neighbours({slots,columns}){
  const pairs=slots.map(()=>[]),contacts=slots.map(()=>[])
  // Cull entire lines before comparing heights. A contact is solved once,
  // while both balloons need the other's silhouette for lighting.
  const reach=4*radius
  for(let i=0;i<columns.length;i++){
    const a=columns[i]
    for(let j=0;j<=i;j++){
      const b=columns[j],d2=(a.x-b.x)**2+(a.z-b.z)**2
      if(d2>reach*reach)continue
      const dy=Math.sqrt(reach*reach-d2)
      for(const x of a.levels)for(const y of b.levels){
        if(y.y>x.y+dy||a===b&&x===y)break
        if(y.y<x.y-dy)continue
        pairs[x.index].push(4*y.index);pairs[y.index].push(4*x.index)
        if(a!==b){
          if(x.index>y.index)contacts[x.index].push(4*y.index)
          else contacts[y.index].push(4*x.index)
        }
      }
    }
  }
  return {pairs:adjacency(pairs),contacts:adjacency(contacts),pose:new Float64Array(4*slots.length)}
}
// Integrate local sky coverage and the partial shadows of the neighbours
// facing the sun. Project each disc perpendicular to the sun ray and carry
// its first moment to the GPU so a moving shadow rolls over the membrane.
function shade(slot,{pairs,pose},axis,coverage,shadow,i){
  const {offsets,links}=pairs,id=slot.index,pos=4*id
  const x0=pose[pos],y0=pose[pos+1],z0=pose[pos+2],r0=pose[pos+3]
  let nx=0,ny=0,nz=0,sky=0,sx=0,sy=0,sz=0,sun=0
  for(let j=offsets[id],end=offsets[id+1];j<end;j++){
    const b=links[j],r=pose[b+3]
    if(!r)continue
    const x=pose[b]-x0,y=pose[b+1]-y0,z=pose[b+2]-z0
    const d2=x*x+y*y+z*z
    if(d2>=shadeReach**2||d2<.0001)continue
    const a=4.7*(1/d2-1/shadeReach**2)*r*r,k=a/Math.sqrt(d2)
    nx+=x*k;ny+=y*k;nz+=z*k;sky+=a
    const t=axis.x*x+axis.y*y+axis.z*z
    if(t<=0)continue
    const span=r+r0
    const overlap=1-(d2-t*t)/(span*span)
    if(overlap<=0)continue
    const w=Math.min(1,a*3)*overlap*Math.min(t/(2*radius),1)
    sun+=w*overlap
    sx+=w*(x-t*axis.x);sy+=w*(y-t*axis.y);sz+=w*(z-t*axis.z)
  }
  coverage.setXYZW(i,nx,ny,nz,sky)
  shadow.setXYZW(i,sx,sy,sz,sun)
}
function latex(light,axis,size,drift=false){
  const geometry=new T.InstancedBufferGeometry()
  geometry.instanceCount=0
  const segments=drift?16:24,model=envelope(segments)
  const {indices,full,coarse,far}=envelopeIndices(model,segments)
  geometry.setIndex(indices)
  geometry.setDrawRange(0,full)
  geometry.setAttribute('position',model.attributes.position)
  geometry.setAttribute('normal',model.attributes.normal)
  model.dispose()
  const center=new T.InstancedBufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
  const color=new T.InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const coverage=new T.InstancedBufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
  const detail=new T.InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const shadow=drift?null:new T.InstancedBufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
  if(shadow)geometry.setAttribute('penumbra',shadow)
  geometry.setAttribute(drift?'exposure':'stem',detail)
  geometry.setAttribute('offset',center);geometry.setAttribute('dye',color)
  geometry.setAttribute(drift?'flight':'neighbours',coverage)
  const material=new T.ShaderMaterial({
    defines:drift?{DRIFT:1}:{},transparent:true,
    uniforms:{...light,axis:{value:axis},width:{value:7},top:{value:19}},
    vertexShader:`
    attribute vec4 offset;
    #ifdef DRIFT
    attribute vec4 flight;
    attribute vec3 exposure;
    #else
    attribute vec3 stem;
    attribute vec4 neighbours,penumbra;
    #endif
    attribute vec3 dye;
    uniform float width,top;
    uniform vec3 axis;
    varying vec3 N,E,rgb;
    varying float lit,edge,access,alpha,neck,film;
    vec3 rotateBall(vec3 v,vec3 up){
      vec3 k=vec3(up.z,0.,-up.x);
      return v+cross(k,v)+cross(k,cross(k,v))/max(.001,1.+up.y);
    }
    void main(){
      neck=1.-smoothstep(-1.21,-.78,position.y);
      film=fract(dot(dye,vec3(1.367,6.754,4.183)));
      #ifdef DRIFT
      vec3 up=flight.xyz;
      lit=exposure.x;edge=exposure.y;access=exposure.z;
      #else
      vec3 up=stem;
      vec3 d=offset.xyz-vec3(0.,(2.8+top)*.5,0.);
      vec3 localN=rotateBall(normal,up);
      vec3 outer=normalize(d+localN*.72);
      edge=smoothstep(.53,.98,length(d/vec3(width,(top-2.8)*.5,width)));
      lit=(.09+.91*smoothstep(-.48,.83,dot(outer,axis)))*(.26+.74*edge);
      float occlusion=penumbra.w+1.36*dot(localN,penumbra.xyz);
      lit*=1.-.83*smoothstep(.04,1.07,occlusion);
      access=clamp(1.-.33*(dot(localN,neighbours.xyz)+.54*neighbours.w),.37,1.);
      #endif
      vec3 pos=offset.xyz+rotateBall(position,up)*offset.w;
      N=normalMatrix*rotateBall(normal,up);
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      E=-mv.xyz;rgb=dye;
      #ifdef DRIFT
      alpha=flight.w*smoothstep(1.45,4.,length(E));
      #else
      alpha=1.;
      #endif
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`
    varying vec3 N,E,rgb;
    varying float lit,edge,access,alpha,neck,film;
    uniform vec3 sun,lightMix;
    uniform float top;
    uniform vec2 veil;
    ${skyRadiance}
    void main(){
      #ifdef DRIFT
      if(alpha<=.001)discard;
      #endif
      vec3 n=normalize(N),v=normalize(E),l=mat3(viewMatrix)*sun;
      float lam=dot(l,n),eye=clamp(dot(n,v),0.,1.),rim=1.-eye;
      // A dyed membrane has a diffuse body, a transmitted lobe on the far
      // side and a clear surface. The lower neck is thicker and less clear.
      float back=smoothstep(-.35,.94,-dot(v,l));
      float wrap=pow(max(.0,.75*lam+.25),1.35);
      float thin=1.-eye*eye;
      float skyLight=.5+.5*dot(n,mat3(viewMatrix)*vec3(0.,1.,0.));
      float openSky=.21+.36*edge+.43*lit;
      vec3 fill,beam;
      if(overIceland){
        float sky=sunlight(craft+vec3(0.,${anchor[1]}+(top+2.8)*.5,0.));
        fill=incidentLight(craft,sky,0.);
        beam=incidentLight(craft,sky,1.)-fill;
        fill+=lightMix.z*vec3(.01,.031,.035);
      }else{
        fill=mix(vec3(.36,.48,.76),vec3(.51,.31,.41),lightMix.y);
        beam=mix(vec3(1.62,1.48,1.24),vec3(1.69,.72,.32),lightMix.y);
        fill*=mix(vec3(1.),vec3(.23,.33,.51),lightMix.z);
        beam*=1.-lightMix.z*.86;
      }
      vec3 bounce=fill*(.42+.94*skyLight)*openSky;
      float through=(.047+.5*back)*(.31+.69*thin)*edge;
      float diffuse=.82*wrap*lit+.06*wrap+through;
      vec3 c=rgb*(bounce+beam*diffuse);
      // Multiple scattering fills the core with cool, coloured shadows.
      c+=(sqrt(rgb)*.087+vec3(.024,.014,.055)) * fill * (1.08-.49*openSky);
      c*=mix(access,sqrt(access),.32)*(1.-neck*.48);
      // Light traverses more pigment through the curved sides. Preserve
      // a narrow cool outline reflected from the sky at grazing angles.
      c*=1.-.29*smoothstep(.32,.98,thin);
      vec3 reflectDir=reflect(-v,n);
      vec3 skyAxis=mat3(viewMatrix)*vec3(0.,1.,0.);
      float skyArc=dot(reflectDir,skyAxis);
      float glint=max(0.,dot(reflectDir,l));
      float shine=pow(glint,76.+74.*film);
      float haze=pow(glint,13.)*.073;
      float silk=smoothstep(.37,.98,skyArc)*(.32+.68*skyLight);
      float band=smoothstep(.16,.57,skyArc)*(1.-smoothstep(.62,.94,skyArc));
      float fresnel=pow(rim,2.05);
      vec3 reflected=fill*(.12*silk+.093*band*skyLight+(.27+1.17*skyLight)*fresnel);
      reflected+=beam*((.34+.56*film)*shine+haze)*lit;
      c+=reflected*(.36+.64*edge)*access*(1.-neck*.7);
      c+=rgb*beam*(.25+.28*back)*thin*lit*smoothstep(-.48,.57,lam);
      // Ease the shoulder of the highlight without clipping red or yellow.
      vec3 excess=max(c-.75,vec3(0.));
      c=min(c,vec3(.75))+excess/(1.+3.2*excess);
      // Keep the silhouette denser at grazing angles. Sorted front faces
      // expose real colours and silhouettes through the thinner centre.
      float opacity=mix(.789+.117*film-.065*back,.99,max(neck,rim));
      opacity=mix(opacity,1.,.72*shine);
      vec3 fog=mix(vec3(.77,.84,1.),vec3(.91,.53,.45),lightMix.y);
      gl_FragColor=vec4(mix(c,fog,veil.y),alpha*opacity);
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='手系彩球 · 乳胶、珠光和扎口';mesh.frustumCulled=false
  // Sort draw slots only. Slot numbers, the tie graph and the order in
  // which the player releases a bundle must be independent of the camera.
  const order=new Uint16Array(size),distances=new Float32Array(size),eye=new T.Vector3()
  const streams=[center,color,detail,coverage,shadow].filter(Boolean).map(a=>({
    attribute:a,source:a.array,sorted:new Float32Array(a.array.length)
  }))
  function sort(camera,viewHeight){
    const n=geometry.instanceCount
    if(!n)return
    mesh.worldToLocal(camera.getWorldPosition(eye))
    let nearest=Infinity
    for(let i=0;i<n;i++){
      order[i]=i
      const src=streams[0].source,j=i*4
      const x=src[j]-eye.x,y=src[j+1]-eye.y,z=src[j+2]-eye.z
      distances[i]=x*x+y*y+z*z
      nearest=Math.min(nearest,distances[i])
    }
    // Use the nearest projected diameter. A small hysteresis keeps a
    // lightly bobbing camera from switching levels on consecutive frames.
    const pixels=viewHeight*camera.projectionMatrix.elements[5]*radius/Math.sqrt(nearest)
    const current=geometry.drawRange.start
    if(pixels<(current>full?21:18))geometry.setDrawRange(full+coarse,far)
    else if(pixels>(current===0?39:44))geometry.setDrawRange(0,full)
    else geometry.setDrawRange(full,coarse)
    const draws=order.subarray(0,n)
    draws.sort((a,b)=>distances[b]-distances[a])
    for(const {attribute:a,source,sorted} of streams){
      const stride=a.itemSize
      for(let i=0;i<n;i++){
        const read=draws[i]*stride,write=i*stride
        for(let j=0;j<stride;j++)sorted[write+j]=source[read+j]
      }
      a.array=sorted
      update(a,n)
    }
  }
  let count=0
  function put(slot,x,y,z,radius,near,air){
    if(!count)for(const s of streams)s.attribute.array=s.source
    center.setXYZW(count,x,y,z,radius)
    if(air){
      const shade=1-T.MathUtils.smoothstep(air.age,.02,.94)
      detail.setXYZ(count,1-shade*(1-air.sun),1-shade*(1-air.edge),1-shade*(.35-.28*air.edge))
    }else detail.setXYZ(count,slot.ux,slot.uy,slot.uz)
    const {r,g,b}=slot.color
    color.setXYZ(count,r,g,b)
    if(air)coverage.setXYZW(count,air.up.x,air.up.y,air.up.z,air.opacity)
    else shade(slot,near,axis,coverage,shadow,count)
    count++
  }
  function flush(r,h){
    material.uniforms.width.value=r;material.uniforms.top.value=h
    geometry.instanceCount=count
    for(const s of streams)update(s.attribute,count)
    count=0
  }
  return {mesh,put,flush,sort,dispose(){geometry.dispose();material.dispose()}}
}
function update(attribute,n){
  attribute.clearUpdateRanges()
  attribute.addUpdateRange(0,n*attribute.itemSize)
  attribute.needsUpdate=true
}

const segments=7
function leads(light,capacity,opacity){
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(capacity*6),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(capacity*8),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pos);g.setAttribute('color',color)
  g.setDrawRange(0,0)
  const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity,depthWrite:false})
  const mesh=new T.LineSegments(g,mat)
  mesh.name='承力索 · 每列一根';mesh.frustumCulled=false
  mesh.onBeforeRender=()=>{
    mat.opacity=opacity*(1.-.5*(light.veil.value.x+light.veil.value.y))
    const mix=light.lightMix.value
    if(light.overIceland.value)mat.color.setRGB(.64*mix.x+.41*mix.y+.087*mix.z,
      .68*mix.x+.29*mix.y+.125*mix.z,.71*mix.x+.24*mix.y+.17*mix.z)
    else mat.color.setScalar(1)
  }
  let n=0
  function line(x,y,z,X,Y,Z,c,alpha){
    pos.setXYZ(n,x,y,z);pos.setXYZ(n+1,X,Y,Z)
    color.setXYZW(n,c.r,c.g,c.b,alpha);color.setXYZW(n+1,c.r,c.g,c.b,alpha)
    n+=2
  }
  function connect(lo,hi,b,s){
    const top=1.12*b.size*b.scale,bottom=tie*s.size*s.scale
    line(b.px+top*b.ux,lo,b.pz+top*b.uz,s.px-bottom*s.ux,hi,s.pz-bottom*s.uz,s.column.twine,Math.min(1,s.scale*3))
  }
  const node=[0,0,0]
  function fan(c,up){
    const s=c.levels[0]
    if(s.scale<=.001)return
    let x=s.x*.032,y=0,z=s.z*.032
    for(let j=1;j<=segments;j++){
      const [X,Y,Z]=strand(s,j/segments,node,up)
      line(x,y,z,X,Y,Z,c.twine,c.weight*Math.min(1,s.scale*2.6))
      x=X;y=Y;z=Z
    }
    ties(c,connect)
  }
  function flush(dirty){
    g.setDrawRange(0,n)
    update(pos,n)
    if(dirty)update(color,n)
    n=0
  }
  return {mesh,line,fan,flush,dispose(){g.dispose();mat.dispose()}}
}

export function bouquet(light){
  const drift=freeFlight(),physics=aerostat(release),sling=suspension()
  physics.drifting=drift.drifting
  const group=new T.Group(),axis=new T.Vector3(),free=new T.Group()
  const balls=latex(light,axis,canopyCapacity),rope=leads(light,physics.columns.length*segments+canopyCapacity,.337)
  const released=latex(light,axis,driftCapacity,true),tail=leads(light,driftCapacity*tailSegments,.415)
  const rack=neighbours(physics)
  free.name='剪绳 · 自由升空气球';tail.mesh.name='剪下的尾绳'
  free.add(released.mesh,tail.mesh);free.visible=false
  group.add(rope.mesh,balls.mesh,free);group.position.set(...anchor)
  group.name='迎风球簇'
  for(const [i,s] of physics.slots.entries()){
    s.color=new T.Color(s.dye).multiplyScalar(.885+.115*Math.sin(i*7))
  }
  for(const [i,c] of physics.columns.entries()){
    c.twine=new T.Color([0xf2ebdf,0xfff3d5,0xd1c2b6,0x645a68,0xdde2ed][i%5])
    // Let the long peripheral strings recede against the coloured skin.
    c.weight=1.45-1.26*T.MathUtils.smoothstep(c.levels[0].y,4,9.5)
  }
  // Preserve the canopy's shade at the cut, then admit the direct sun as
  // each balloon emerges. Otherwise a cut flashes an entire layer bright.
  const radial=new T.Vector3()
  function release(s,serial){
    const a=drift.cut(s,serial)
    const {width,top}=balls.mesh.material.uniforms
    const y=s.py-(top.value+2.8)*.5
    const distance=Math.hypot(s.px/width.value,y/((top.value-2.8)*.5),s.pz/width.value)
    a.edge=T.MathUtils.smoothstep(distance,.53,.98)
    const cosine=radial.set(s.px,y,s.pz).normalize().dot(axis)
    a.sun=(.09+.91*T.MathUtils.smoothstep(cosine,-.48,.83))*(.26+.74*a.edge)
  }
  function streamLoose(r,h){
    free.visible=drift.drifting.length>0
    if(!free.visible)return
    // Cancel the complete suspension transform. Instance buffers now use
    // north-aligned metre offsets about the craft to retain GPU precision.
    free.quaternion.copy(drift.attitude).invert()
    free.position.copy(drift.arm).negate().applyQuaternion(free.quaternion)
    const {x,y,z}=drift.craft
    for(const a of drift.drifting){
      const {p,points:s}=a
      released.put(a.s,p.x-x,p.y-y,p.z-z,a.radius,null,a)
      for(let i=0;i<a.n*6;i+=6)tail.line(s[i]-x,s[i+1]-y,s[i+2]-z,
        s[i+6]-x,s[i+7]-y,s[i+8]-z,a.s.column.twine,a.opacity)
    }
    released.flush(r,h);tail.flush(true)
  }
  let last=-1,dirty=true
  function reset(){
    last=-1;dirty=true;free.visible=false
    sling.reset();drift.reset();physics.reset();group.quaternion.identity()
    balls.mesh.geometry.instanceCount=released.mesh.geometry.instanceCount=0
    rope.mesh.geometry.setDrawRange(0,0);tail.mesh.geometry.setDrawRange(0,0)
  }
  const turn=new T.Quaternion(),up=new T.Vector3()
  function tick(dt,f){
    const n=f.balloons,m=f.motion
    if(m?.frozen)dt=0
    const change=last<0?0:n-last
    if(last!==n){
      physics.setLift(n,last<0)
      dirty=true;last=n
    }
    const count=physics.tick(dt)
    sling.step(group,physics,dt,f,light.overIceland.value,change,rack)
    drift.frame(dt,f,group)
    drift.step(dt,physics)
    axis.copy(light.sun.value)
    if(group.parent)axis.applyQuaternion(turn.copy(group.parent.quaternion).invert())
    turn.copy(group.quaternion).invert()
    axis.applyQuaternion(turn)
    const scale=Math.cbrt(n/18),r=7.92*scale,h=2.55+20.42*scale
    // The roof scope sees layer 0. Detached balloons stay in the outside
    // view (layer 4) even when looking up from the pilot's seat.
    for(const mesh of [rope.mesh,balls.mesh]){
      if(f.cockpit)mesh.layers.disable(4)
      else mesh.layers.enable(4)
    }
    if(!(m?.showCanopy??f.external)){
      balls.mesh.material.uniforms.width.value=r
      balls.mesh.material.uniforms.top.value=h
      if(f.cockpit)streamLoose(r,h)
      return
    }
    for(let i=0;i<physics.total;i++){
      const s=physics.slots[i]
      if(s.scale>.001)balls.put(s,s.px,s.py,s.pz,s.size*s.scale,rack)
    }
    up.set(0,1,0).applyQuaternion(turn)
    for(const c of physics.columns)rope.fan(c,up)
    balls.flush(r,h);rope.flush(dirty);streamLoose(r,h)
    dirty=count!==physics.total
  }
  function sort(camera,viewHeight=900){
    if(camera.layers.test(balls.mesh.layers))balls.sort(camera,viewHeight)
    if(free.visible)released.sort(camera,viewHeight)
  }
  return {group,tick,reset,sort,physics,cords:rope.mesh,dispose(){
    for(const part of [rope,balls,tail,released])part.dispose()
    reset()
  }}
}
