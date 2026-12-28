import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {riverHeight} from './falls.js'
import {shared} from './light.js'
import field from './fen.json'
import shore from './shore.json'
import {hillStand} from './ascent.js'
import {overlookMask} from './overlook.js'

const {size,side,west,south}=field
const cell=size/side
// R repeats over every hill as before. GBA are cover, age and relative
// brightness at a single surveyed site. Both the CPU and the shader use
// the same coordinates and the same cover. Never bind a 17th sampler.
export function valleySurvey(){
  const bytes=inflateMap(field.planes)
  const length=size*size
  if(size!==768||side!==512||bytes.length!==length*3)throw Error('Invalid meadow survey')
  const data=new Uint8Array(length*4)
  for(let i=0;i<length;i++){
    const stand=bytes[length+i],tone=bytes[2*length+i]
    data[4*i]=bytes[i]
    data[4*i+1]=17*(stand&15)
    data[4*i+2]=17*(stand>>4)
    data[4*i+3]=Math.round(128+((tone&31)*255/31-128)*(tone>>5)/7)
  }
  // The original cover predates the platforms. Check the entire texel,
  // including the path's downhill turn east of the lowest landing.
  const pad=Math.SQRT1_2/cell
  for(let j=Math.floor((-37-south)*cell);j<(-4-south)*cell;j++){
    for(let i=Math.floor((-13-west)*cell);i<(55-west)*cell;i++){
      if(overlookMask(west+(i+.5)/cell,south+(j+.5)/cell,pad))data[(j*size+i)*4+1]=0
    }
  }
  const tex=new T.DataTexture(data,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

const vertex=`
  attribute vec4 root,tilt,form;
  attribute vec2 swath;
  varying vec2 sampleAt;
  uniform float seconds;
  varying vec3 p,N;
  varying vec4 stand;
  void main(){
    float angle=tilt.z+form.x;
    vec2 axis=vec2(cos(angle),sin(angle));
    vec2 across=vec2(-axis.y,axis.x);
    vec2 base=axis*form.y;
    float distanceToEye=distance(cameraPosition,root.xyz);
    #ifdef TUFT_BASE
      float fade=1.-smoothstep(6.,15.8,distanceToEye);
    #else
      float fade=1.-.76*smoothstep(31.,62.,distanceToEye);
    #endif
    // The mountain's short blades disappear before the moving cache edge.
    if(root.z>748. && root.y>34. && (-root.x>248.||root.z>1890.))
      fade*=1.-smoothstep(17.,34.,distanceToEye);
    float variance=fract(tilt.z*5.671);
    float h=position.y;
    float breeze=sin(.813*root.x-.97*root.z+1.93*seconds)+.31*sin(2.48*root.z+2.9*seconds);
    vec2 wind=vec2(-.324,.325)+breeze*vec2(-.093,.094);
    // Tilt stiff panicles less than the thin blades below them.
    vec2 tip=wind+axis*form.z;
    vec2 bow=tip*root.w*h*h;
    float gain=1.+.27*smoothstep(7.,33.,distanceToEye);
    float cut=0.;
    if(form.w<0.){
      gain=1.;
      cut=dot(position.x*across+position.z*axis,tilt.xy);
      float row=floor(4.*fract(.97*tilt.z+form.x*.137));
      sampleAt=vec2(swath.x,(.023+.965*swath.y+row)*.25);
    }else sampleAt=vec2(0.);
    vec2 away=position.x*gain*across+position.z*axis+bow;
    #ifdef TUFT_BASE
      cut+=dot(bow,tilt.xy);
    #endif
    p=root.xyz+vec3(base.x,dot(base,tilt.xy)+fade*cut-.027,base.y);
    p+=fade*vec3(away.x,h*root.w,away.y);
    N=normalize(vec3(.49*axis.x-tilt.x,1.,.49*axis.y-tilt.y));
    stand=vec4(h,tilt.w,variance,form.w);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragment=shared+`
  varying vec4 stand;
  varying vec2 sampleAt;
  uniform sampler2D sedge;
  uniform vec3 craft;
  uniform float flying;
  void main(){
    float tip=smoothstep(.12,.96,stand.x);
    vec3 n=normalize(N),ray=p-cameraPosition;
    float d=length(ray);
    float opacity=1.,shade=stand.w<0.?.5:stand.w;
    float seed=step(1.2,stand.w);
    if(stand.w<0.){
      vec3 q=texture2D(sedge,sampleAt,-.56).rgb;
      if(q.r<.141)discard;
      opacity=smoothstep(.114,.951,q.r);
      float fringe=smoothstep(.04,.28,stand.x)*smoothstep(.03,.215,.5-abs(sampleAt.x-.5));
      opacity*=fringe*(.7+.3*smoothstep(1.,5.,d));
      shade=q.g/q.r;
      seed=q.b/q.r;
    }
    float age=smoothstep(.326,.96,stand.y+.42*(shade-.62));
    vec3 c=mix(vec3(.048,.095,.006),vec3(.152,.111,.037),age);
    c*=.16+.41*tip+.34*stand.z+1.22*min(1.,shade);
    c*=.84+.43*noise(p.xz*4.6);
    #ifdef TUFT_BASE
      c=c*1.15+vec3(.029,.032,.01);
    #endif
    float pale=smoothstep(.571,.925,stand.y+.23*(stand.z-.54));
    vec3 husk=mix(vec3(.103,.132,.032),vec3(.417,.344,.182),pale);
    if(stand.z<.025&&stand.w>1.2)husk=vec3(.92,.618,.032);
    c=mix(c,husk,seed*(1.-.467*smoothstep(16.,52.,d)));
    opacity*=1.-smoothstep(34.,61.,d);
    if(opacity<.066)discard;
    float shootShade=.96;
    if(p.z>748. && p.y>34. && (-p.x>248.||p.z>1890.)){
      vec4 vis=hillCover(p,vec2(1.));
      shootShade=dot(lightMix,vec3(vis.xy,1.));
      c*=vec3(1.213,1.09,1.051);
    }
    vec3 col=surface(pastureTint(c),n,shootShade);
    col*=shipShadow(p,craft,flying)*(.69+.31*tip);
    gl_FragColor=vec4(air(col,ray/d,d),opacity);
    #include <colorspace_fragment>
  }
`
// One small indexed clump. Two panicles at different heights give a
// broken silhouette from every side, including a steep downward look.
function model(low){
  const rnd=random(63216),position=[],form=[],index=[],uv=[]
  for(let i=0;i<8;i++){
    const a=i*2.4+.182*rnd(),r=(low?.077:.112)*Math.sqrt(rnd())
    const tall=!low&&i===0,reach=tall?.88+.18*rnd():.48+.49*rnd()
    const bow=tall?.068+.126*rnd():.29+.81*rnd()
    const width=tall?.0018:low?.0021+.00295*rnd():.0028+.0034*rnd()
    const tone=.91*rnd()
    function pt(w,h,d=0,t=tone){
      position.push(w,h*reach,d);form.push(a,r,bow,t);uv.push(0,0)
      return position.length/3-1
    }
    const k=pt(-width,0)
    pt(width,0);pt(-.58*width,.623);pt(.58*width,.623);pt(0,1)
    index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
    if(tall){
      const b=pt(0,.82,0,2)
      pt(-.006,.913,0,2);pt(.006,.935,0,2);pt(.0004,1.03,.002,2)
      pt(0,.967,-.0049,2);pt(.002,.91,.0049,2)
      index.push(b,b+1,b+2,b+1,b+2,b+3,b,b+4,b+5,b+3,b+4,b+5)
    }
  }
  for(let i=0;i<(low?2:3);i++){
    const a=i*2.0944+.13*rnd()
    const start=position.length/3
    // Vary the bend and angle across both axes of each little stand.
    for(let j=0;j<=2;j++)for(let k=0;k<=2;k++){
      const x=k-1
      position.push((low?.135:.331)*x,.579*j,(low?-.024:-.058)*x*x)
      uv.push(.5*k,.5*j)
      form.push(a,low?.013:.069,.145,-1)
      if(j*k){
        const q=start+j*3+k
        index.push(q,q-1,q-4,q,q-4,q-3)
      }
    }
  }
  return {position:new T.Float32BufferAttribute(position,3),uv:new T.Float32BufferAttribute(uv,2),
    form:new T.Float32BufferAttribute(form,4),index:new T.Uint16BufferAttribute(index,1)}
}

const extent=4,diameter=2*extent+1
function patch(src,material,steps){
  const geo=new T.InstancedBufferGeometry()
  geo.setIndex(src.index)
  geo.setAttribute('form',src.form)
  geo.setAttribute('swath',src.uv)
  geo.setAttribute('position',src.position)
  for(const key of ['root','tilt']){
    const attr=new T.InstancedBufferAttribute(new Float32Array(4*steps*steps),4)
    geo.setAttribute(key,attr.setUsage(T.DynamicDrawUsage))
  }
  geo.instanceCount=0
  geo.boundingSphere=new T.Sphere()
  const mesh=new T.Mesh(geo,material)
  mesh.name='山溪草甸 · 羊茅与浅色穗'
  mesh.visible=false
  return {mesh,box:new T.Box3()}
}
// Short wind-scoured tussocks inferred from the slope. Reuse the valley's
// bounded ring. Each root sits on the same rendered terrain triangle.
function roughGrass(e,n){
  const smooth=T.MathUtils.smoothstep
  const east=smooth(e,248,353)*(1-smooth(e,679,752))*smooth(n,748,906)*(1-smooth(n,1948,2113))
  const north=smooth(e,-123,-87)*(1-smooth(e,249,389))*smooth(n,1890,1960)*(1-smooth(n,2210,2315))
  const patch=.34*Math.sin(.161*e+.304*n)+.32*Math.cos(.651*e-.341*n)+.34*Math.cos(1.41*e+1.318*n)
  return Math.max(east,north)*(.032+.314*smooth(patch,-.214,.644))
}
function fill(slot,u,v,data,h,span,steps,low,fields){
  slot.u=u;slot.v=v
  const {mesh,box}=slot,geo=mesh.geometry
  const {root,tilt}=geo.attributes
  box.makeEmpty()
  mesh.visible=false
  geo.instanceCount=0
  const e0=u*span,n0=v*span
  const hill=n0+span>392&&n0<656&&e0+span>-24&&e0<161
  const pasture=n0+span>788&&fields?.some(t=>e0+span>t.e&&e0<t.east&&n0+span>t.south&&n0<t.n)
  const cone=(e0+span>248&&e0<752&&n0+span>748&&n0<2113)||
    (e0+span>-123&&e0<389&&n0+span>1890&&n0<2315)
  slot.cone=cone&&!hill&&!pasture
  if(!cone&&!hill&&!pasture&&(e0+span<=west||n0+span<=south||e0>=west+side||n0>=south+side))return
  const rnd=random(Math.imul(u+(low?113:317),73856093)^Math.imul(v-457,19349663))
  const point=new T.Vector3()
  const verge=shore.verge
  for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){
    const e=e0+(i+rnd())*span/steps,n=n0+(j+rnd())*span/steps
    // The near side of the lower drop has its own 12.5 cm survey.
    if(e>=verge.west&&e<verge.west+verge.pitch*verge.nx&&
       n<=verge.north&&n>verge.north-verge.pitch*verge.ny)continue
    const col=Math.floor((e-west)*cell),row=Math.floor((n-south)*cell)
    // A 16 m cache slot can straddle both fields and the gap between them.
    let plot
    if(pasture){
      for(const field of fields)if(field.contains(e,n)){plot=field;break}
      if(!plot)continue
    }
    const local=slot.cone&&!plot
    if(!local&&!plot&&!hill&&(col<0||row<0||col>=size||row>=size))continue
    const t=4*(col+size*row)
    const cover=local?roughGrass(e,n):plot?plot.vegetation(e,n):hill?hillStand(e,n):data[t+1]/255
    if(!cover||rnd()>(low?Math.sqrt(cover):cover))continue
    const y=h(e,n)
    if(local){
      if(y<38||y>198||rnd()>T.MathUtils.smoothstep(y,38,61)*(1-T.MathUtils.smoothstep(y,163,198)))continue
    }else if(y<.74||y<riverHeight(e,n)+.12)continue
    const dx=(h(e-.09,n)-h(e+.09,n))/.18
    const dz=(h(e,n+.09)-h(e,n-.09))/.18
    const slope=dx*dx+dz*dz
    if(local?slope>.93||rnd()<T.MathUtils.smoothstep(slope,.326,.93):slope>.819)continue
    const rise=.51+.24*Math.sin(e*.92+n*1.97)+.16*Math.cos(n*1.14-e*.56)+.09*Math.cos(e*4.26+n*2.41)
    const height=(local?.955:plot?1.08:1)*(low?.094+.095*rnd()+.069*rise:.092+.147*rnd()+.148*rise)*(.64+.36*cover)
    const streak=.35*Math.sin(e*.84+n*1.14)+.4*Math.cos(n*.53-e*.25)+.25*Math.cos(e*2.23-n*.98)
    const age=local?.314+.345*(1.-cover):plot?plot.age(e,n):hill?.458+.228*Math.sin(.423*n-.337*e):.873*data[t+2]/255
    const dry=T.MathUtils.clamp(age+.38*streak+.21*(rnd()-.49),0,1)
    const k=geo.instanceCount++
    root.setXYZW(k,-e,y,n,height)
    tilt.setXYZW(k,dx,dz,2*Math.PI*rnd(),dry)
    box.expandByPoint(point.set(-e,y,n))
  }
  if(!geo.instanceCount)return
  box.expandByScalar(1.14)
  box.getBoundingSphere(geo.boundingSphere)
  for(const attr of [root,tilt]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,geo.instanceCount*4)
    attr.needsUpdate=true
  }
}

// Fixed-size cache. The outer ring is beyond the last vertex's fade
// distance, so a complete turn, reverse or a teleport needs no history.
function ring(parent,uniforms,terrain,low){
  const span=low?4:16,steps=low?25:36
  const material=new T.ShaderMaterial({uniforms,defines:low?{TUFT_BASE:1}:{},
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,transparent:true,forceSinglePass:true})
  const data=uniforms.grass.value.image.data
  const src=model(low),group=new T.Group()
  group.name=low?'溪谷 · 根叶':'溪谷 · 草穗'
  const slots=Array.from({length:diameter*diameter},()=>{
    const slot=patch(src,material,steps)
    group.add(slot.mesh)
    return slot
  })
  parent.add(group)
  const mod=i=>(i%diameter+diameter)%diameter
  return pos=>{
    const e=-pos.x,n=pos.z
    group.visible=!low||pos.y-terrain.elevation(e,n)<33
    if(!group.visible)return
    const u=Math.floor(e/span),v=Math.floor(n/span)
    for(let j=v-extent;j<=v+extent;j++)for(let i=u-extent;i<=u+extent;i++){
      const slot=slots[mod(i)+diameter*mod(j)]
      if(slot.u!==i||slot.v!==j)fill(slot,i,j,data,terrain.elevation,span,steps,low,terrain.fields)
      slot.mesh.visible=slot.mesh.geometry.instanceCount>0&&slot.box.distanceToPoint(pos)<(slot.cone&&!low?34:extent*span)
    }
  }
}
export function meadow(scene,uniforms,terrain){
  const group=new T.Group()
  group.name='教会山溪谷 · 草甸'
  const heads=ring(group,uniforms,terrain,false)
  const roots=ring(group,uniforms,terrain,true)
  scene.add(group)
  function update(eye){
    const {x,y,z}=eye.position
    const gate=-x>-88&&-x<225&&z>328&&z<720
    const plots=z>724&&terrain.fields?.some(t=>-x>t.e-64&&-x<t.east+64&&z>t.south-64&&z<t.n+64)
    const cone=(-x>185&&-x<816&&z>684&&z<2177)||(-x>-187&&-x<453&&z>1826&&z<2379)
    const lowlands=gate||(-x>west-64&&-x<west+side+64&&z>south-64&&z<south+side+64)
    const slope=cone&&y<236&&y>3
    group.visible=slope||plots?y-terrain.elevation(-x,z)<75:y<122&&lowlands
    if(!group.visible)return
    heads(eye.position)
    roots(eye.position)
  }
  return {group,update}
}
