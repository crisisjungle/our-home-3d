import * as T from 'three'
import {inflateMap} from './decode.js'
import field from './rock-field.json'
import elbow from './elbow-field.json'
import basin from './pier-field.json'
import nose from './nose-field.json'
import throat from './throat-field.json'
import sod from './sod-field.json'
import survey from './survey-field.json'
import {shared} from './light.js'
import {southVertex} from './bench.js'

// A surface-constrained subset of the colour 3DGS fit. Each gaussian has
// a world-space centre, a measured orientation, three independently fitted
// scales, colour and opacity. Project all three axes with the local camera
// Jacobian. A Cholesky factor of the 2D covariance maps the unit disk to
// its screen ellipse, including the camera-dependent change of aspect.
const vertex=`
${southVertex}
attribute float primitive;
uniform sampler2D lobes;
uniform float screenHeight;
varying vec3 p,N;
varying vec2 disk;
varying vec4 pigment;
vec4 row(int i){
  return texelFetch(lobes,ivec2(i%1024,i/1024),0);
}
void main(){
  int i=int(primitive)*4;
  vec4 center=row(i);
  p=center.xyz;
  bedSignal=southAt(p);
  N=row(i+1).xyz;
  vec4 paint=row(i+2);
  vec3 scales=row(i+3).xyz;
  #ifdef SURVEY_PATCH
  // These covariance frames were fitted with the first axis along
  // geographic east in the local tangent plane. ENU -> (-E, U, N).
  vec3 across=normalize(vec3(-N.y,N.x,0.));
  #else
  vec3 across=normalize(vec3(N.z,0.,-N.x)+vec3(1e-6,0.,0.));
  #endif
  mat3 axes=mat3(across,cross(N,across),N);
  mat3 orient=mat3(viewMatrix)*axes;
  vec3 eye=(viewMatrix*vec4(p,1.)).xyz;
  float dist=length(eye),z=-eye.z;
  vec3 view=normalize(cameraPosition-p);
  float facing=dot(view,N);
  #ifdef SURVEY_PATCH
  float strength=smoothstep(.17,.56,facing)*smoothstep(12.,38.,dist)*(1.-smoothstep(795.,1200.,dist));
  #elif defined(POOL_FACE)
  float strength=smoothstep(.08,.49,facing)*(1.-smoothstep(64.,115.,dist));
  #ifdef PIER_FACE
  // Downstream stereo sees the blind sides of the waterfall only
  // obliquely. Prefer their surveyed deck when flying over the lip.
  strength*=smoothstep(.37,.89,-view.x)*(1.-smoothstep(.26,.69,view.y));
  strength*=1.-.92*smoothstep(.13,.41,view.z);
  #elif defined(SOD_FACE)
  // The diagonal bank is shared by three east-facing stations. The
  // aerial texture has more coverage on top and on the blind return.
  strength*=smoothstep(.14,.72,-view.x)*(1.-smoothstep(.21,.75,abs(view.y)));
  strength*=1.-.8*smoothstep(.54,.94,abs(view.z));
  #elif defined(OUTER_FACE)
  // Seen nearly edge-on from the bridge. At that incidence the measured
  // texture retains narrower vertical fractures than a projected ellipse.
  strength*=smoothstep(-.91,-.58,view.z)*smoothstep(.11,.54,-view.x);
  strength*=1.-smoothstep(.33,.76,view.y);
  strength*=1.-smoothstep(.13,.63,view.z);
  #elif defined(ISLAND_FACE)
  // The island was seen from the south and downstream. The return
  // facing the footbridge and the top are outside that observation.
  strength*=smoothstep(.018,.48,-view.x)*(1.-smoothstep(.3,.86,view.y));
  strength*=1.-.81*smoothstep(.11,.76,view.z);
  #else
  // Close, highly oblique southern views have a much sharper texel
  // footprint than these ellipses. Above the lip and in the recess
  // the opposite is true. Cross-fade as the actual azimuth changes.
  strength*=mix(.072,1.,smoothstep(-.754,-.204,view.z));
  // First-order directional luminance fitted on the overhanging bank.
  // Three signed coefficients share the free channels in the DC table.
  vec3 lobe=vec3(row(i+1).w,paint.w,row(i+3).w);
  float fitted=smoothstep(-.142,.32,-view.x)*(1.-smoothstep(.29,.67,abs(view.y)));
  // Limit extrapolation under the lip, where the sensors disagree.
  fitted*=1.-.81*smoothstep(.045,.28,-view.y);
  float shade=dot(lobe,vec3(-view.x,view.z,view.y));
  paint.rgb=clamp(paint.rgb+vec3(shade*fitted),vec3(.006),vec3(.99));
  #endif
  #else
  float strength=smoothstep(.11,.62,facing)*smoothstep(5.,24.,dist)*(1.-smoothstep(1380.,2300.,dist));
  // Appearance is most reliable around the directions actually observed.
  // A sunlit aerial should not inherit all the deep shade of a ground-
  // level view. Influence falls continuously, never swapping geometry.
  vec3 source=vec3(row(i+1).w,paint.w,row(i+3).w);
  strength*=mix(.19,1.,smoothstep(.56,.976,dot(source,view)));
  #endif
  if(z<1.||strength<.01){
    gl_Position=vec4(2.,2.,2.,1.);
    disk=vec2(4.);pigment=vec4(0.);return;
  }
  float focal=.5*screenHeight*projectionMatrix[1][1];
  vec3 dx=(vec3(1.,0.,eye.x/z)*orient)*scales*(focal/z);
  vec3 dy=(vec3(0.,1.,eye.y/z)*orient)*scales*(focal/z);
  float xx=dot(dx,dx),xy=dot(dx,dy),yy=dot(dy,dy);
  float det=max(.000001,xx*yy-xy*xy);
  float filterVariance=.103;
  float a=sqrt(xx+filterVariance);
  float b=xy/a;
  float c=sqrt(max(.00001,yy+filterVariance-b*b));
  float coverage=min(1.,sqrt(det)/(a*c));
  // A sub-metre sample becomes fuzzy at arm's length. As its angular
  // footprint grows, smoothly give priority back to the jointed rock.
  float angle=sqrt(max(xx,yy))*900./screenHeight;
  #ifdef SURVEY_PATCH
  strength*=1.-smoothstep(3.5,9.,angle);
  #elif defined(POOL_FACE)
  strength*=1.-smoothstep(2.61,6.15,angle);
  #else
  strength*=1.-.993*smoothstep(.65,2.72,angle);
  #endif
  disk=position.xy*2.83;
  vec2 offset=vec2(a*disk.x,b*disk.x+c*disk.y);
  // Conditional mean depth across the ellipse keeps a steep patch on
  // the rock instead of slicing it in half with a camera-aligned quad.
  float ry=disk.y/c,rx=(disk.x-b*ry)/a;
  vec3 dz=vec3(0.,0.,1.)*orient*scales;
  vec3 projected=dx*rx+dy*ry;
  float shift=dot(projected,dz);
  p+=axes*(scales*projected);
  vec3 v=eye*((z-shift)/z);
  v.xy+=offset*(z-shift)/focal;
  gl_Position=projectionMatrix*vec4(v,1.);
  pigment=vec4(paint.rgb,center.w*strength*coverage);
}`

const fragment='#define SOUTH_DUSK\n'+shared+`
varying vec2 disk;
varying vec4 pigment;
uniform sampler2D reliefShade;
uniform sampler2D basalt;
uniform vec3 craft;
uniform float flying;
uniform float fieldAmount;
void main(){
  float r2=dot(disk,disk);
  if(r2>7.98)discard;
  #ifdef SURVEY_PATCH
  // A neutral film response must leave the framebuffer unchanged. Use
  // DstColor + OneMinusSrcAlpha with a premultiplied *relative* factor.
  // This preserves grass colour, cloud shadow and the changing sky.
  float weight=pigment.a*exp(-.5*r2)*fieldAmount;
  gl_FragColor=vec4(vec3((1.+(pigment.r-.5)*.78)*weight),weight);
  #else
  vec3 toEye=p-cameraPosition;
  float d=length(toEye);
  vec3 ray=toEye/d;
  #ifdef POOL_FACE
  vec3 albedo=pow(max(pigment.rgb,vec3(.017)),vec3(2.16));
  #ifndef SOD_FACE
  albedo*=springBasalt(p,normalize(N));
  #endif
  #ifdef SOD_FACE
  vec3 rgb=pigment.rgb;
  float plant=smoothstep(.018,.13,min(rgb.r,rgb.g)-rgb.b);
  rgb*=mix(vec3(1.),vec3(.914,.98,.82),plant*(1.-.63*autumn));
  // The field was optimised against shaded images. Restore a little
  // of the indirect light when relighting the shadowed basalt in game.
  float rock=(1.-plant)*(1.-smoothstep(.11,.27,pigment.g));
  rgb+=vec3(.043,.039,.035)*(1.-smoothstep(.068,.264,pigment.g));
  rgb+=vec3(.025,.023,.019)*rock;
  vec3 paint=pastureTint(pow(rgb,vec3(2.13))*1.11);
  vec3 radiance=mix(surface(paint,normalize(N),.84),surface(paint,vec3(0.,1.,0.),.17),.17+.24*rock);
  radiance*=.87+.31*smoothstep(2.53,6.77,p.y);
  #elif defined(PIER_FACE)
  float dark=1.-smoothstep(2.43,6.85,p.y);
  vec3 paint=pastureTint(albedo*(1.02-.18*dark));
  vec3 radiance=mix(surface(paint,normalize(N),.87),surface(paint,vec3(0.,1.,0.),.42),.18);
  #else
  vec3 paint=pastureTint(1.11*albedo);
  vec3 radiance=mix(surface(paint,normalize(N),.94),surface(paint,vec3(0.,1.,0.),.34),.24);
  #endif
  #else
  vec2 tc=vec2(.5-p.x*.0001,(p.z+3000.)/9000.);
  vec3 visibility=hillside(p,texture2D(reliefShade,tc).rg);
  float fleck=texture2D(basalt,p.xy*.21+p.z*vec2(.12,.087),-.27).g-.26;
  vec3 albedo=pow(max(pigment.rgb,vec3(.012)),vec3(2.17));
  albedo*=1.+1.37*fleck*(1.-smoothstep(230.,735.,d));
  vec3 radiance=surface(pastureTint(albedo),normalize(N),dot(lightMix,vec3(visibility.xy,1.)))*visibility.z;
  #endif
  radiance*=shipShadow(p,craft,flying);
  gl_FragColor=vec4(air(radiance,ray,d),min(.98,pigment.a*exp(-.5*r2)*fieldAmount));
  #include <colorspace_fragment>
  #endif
}`

const bins=4096
export function rockGaussians(terrain,common){
  const {count:n,bytes,northOrigin=800,northScale=48}=field
  const decoded=inflateMap(bytes)
  const h=Math.ceil(n/256),data=new Float32Array(h*4096)
  const regions=Object.entries(field.zones),look={
    'face-registered':[19.4,-32.8,20.5],crown:[167,-122,15],north:[1066,4314,24],east:[1865,-50,14],
    terrace:[315,-211,10]
  }
  let start=0
  for(const [key,length] of regions){
    const [e,n,y]=look[key]
    for(let i=start;i<start+length;i++){
      data[16*i+7]=-e;data[16*i+11]=y;data[16*i+15]=n
    }
    start+=length
  }
  for(let i=0;i<n;i++){
    const k=i*16,q=c=>decoded[c*n+i],v=c=>q(c)/255
    const e=(q(0)+q(1)*256)/80-164,north=(q(2)+q(3)*256)/northScale+northOrigin
    data[k]=-e;data[k+1]=terrain.elevation(e,north)+.094+(v(4)-.5)*.4;data[k+2]=north
    data[k+3]=v(8)
    const dx=data[k+7]-data[k],dy=data[k+11]-data[k+1],dz=data[k+15]-data[k+2]
    const inverse=1/Math.sqrt(dx*dx+dy*dy+dz*dz)
    data[k+7]=dx*inverse;data[k+11]=dy*inverse;data[k+15]=dz*inverse
    const az=(v(9)-.5)*Math.PI*2,up=v(10),r=Math.sqrt(1-up*up)
    data[k+4]=-Math.cos(az)*r;data[k+5]=up;data[k+6]=Math.sin(az)*r
    for(let j=0;j<3;j++){
      data[k+8+j]=v(5+j)
      data[k+12+j]=2**(v(11+j)*5.5-4)
    }
  }
  return drawField(common,data,n,new T.Vector3(-232,229,1330),994,3294,2)
}

// Small metric patch. Unlike the hill the stone is an overhang. Each
// primitive stores all three coordinates rather than a ground offset.
// Origin of the half-millimetre grid, bounding sphere, cull distance
// and scale of the back-to-front sort for each local field.
const sites={
  elbow:[elbow,[0,-22,10],[-3.1,17.1,-14.81],6.35,124,286],
  basin:[basin,[46,-5,0],[-57,6.7,5.4],10.23,128,189],
  nose:[nose,[-2,-5,9],[-2.65,16.4,1.2],6.36,124,286],
  throat:[throat,[0,5,9],[-5.4,16.47,12.51],8.2,122,286],
  sod:[sod,[54,-12,0],[-64.6,5.7,-4.3],5.1,122,320]
}
export function poolGaussians(common,zone='elbow'){
  const [{count:n,bytes,luma1},[e,north,h],center,radius,reach,scale]=sites[zone]
  const directional=luma1?new Int8Array(inflateMap(luma1).buffer):null
  if(directional&&directional.length!==3*n)throw Error('Bank harmonic table size')
  const decoded=inflateMap(bytes)
  if(decoded.length!==15*n)throw Error('Pool splat record size')
  const data=new Float32Array(Math.ceil(n/256)*4096)
  for(let row=0;row<6;row++){
    for(let k=row*n+1;k<(row+1)*n;k++)decoded[k]+=decoded[k-1]
  }
  for(let i=0;i<n;i++){
    const k=i*16,q=r=>decoded[i+r*n],f=r=>q(r)/255
    const az=(f(10)-.5)*Math.PI*2,up=f(11)*2-1,l=Math.sqrt(1-up*up)
    const x=-Math.cos(az)*l,z=Math.sin(az)*l
    data[k+4]=x;data[k+5]=up;data[k+6]=z
    // A few millimetres of bias leave the splats above their support
    // triangles and inside the independently depth-tested water sheets.
    data[k]=-(q(0)+256*q(1))/2000-e+.006*x
    data[k+1]=(q(4)+256*q(5))/2000+h+.006*up
    data[k+2]=(q(2)+256*q(3))/2000+north+.006*z
    data[k+3]=f(9)
    for(let j=0;j<3;j++){
      if(directional)data[k+7+4*j]=directional[i+j*n]/384
      data[k+8+j]=f(6+j)
      data[k+12+j]=2**(f(12+j)*6-10)
    }
  }
  return drawField(common,data,n,new T.Vector3(...center),radius,reach,scale,zone)
}

export function surveyGaussians(terrain,common){
  return survey.patches.map(({name,e,n,width,height,count,bytes})=>{
    const b=inflateMap(bytes)
    if(b.length!==12*count)throw Error('Invalid southern film patch')
    const data=new Float32Array(Math.ceil(count/256)*4096)
    let lo=Infinity,hi=-Infinity
    for(let i=0,k=0;i<count;i++,k+=16){
      const x=e+(b[i]+256*b[count+i])/128,z=n+(b[2*count+i]+256*b[3*count+i])/128
      // Preserve the fitted relief on the *rendered* face. Limit depth
      // separation so an uncertain flight line cannot hang above a trail.
      const y=terrain.elevation(x,z)+.112+Math.max(-.086,Math.min(.156,(b[4*count+i]/127.5-1)*.38))
      data[k]=-x;data[k+1]=y;data[k+2]=z;data[k+3]=b[6*count+i]/255
      lo=Math.min(lo,y);hi=Math.max(hi,y)
      const dx=b[7*count+i]/127.5-1,dz=b[8*count+i]/127.5-1
      data[k+4]=-dx;data[k+5]=Math.sqrt(Math.max(0,1-dx*dx-dz*dz));data[k+6]=dz
      data[k+8]=b[5*count+i]/255
      data[k+12]=b[9*count+i]*1.12/255;data[k+13]=b[10*count+i]*1.12/255
      data[k+14]=b[11*count+i]*.375/255
    }
    const target=new T.Vector3(-e-width*.5,(lo+hi)*.5,n+height*.5)
    const r=.5*Math.hypot(width,height,hi-lo)+4
    const layer=drawField(common,data,count,target,r,1200+r,0,'survey')
    if(name==='braes')layer.mesh.userData.prepareTurn=true
    layer.mesh.name='南谷 · 航片高斯 · '+name
    return layer
  })
}

function drawField(common,data,n,target,radius,reach,scale,zone='hill'){
  const film=zone==='survey',pool=zone!=='hill'&&!film,lower=zone==='basin',island=zone==='nose',outer=zone==='throat'
  const ids=new Float32Array(n),code=film?null:new Uint16Array(n),bucket=film?null:new Int32Array(bins)
  const h=data.length/4096
  for(let i=0;i<n;i++)ids[i]=i
  const tex=new T.DataTexture(data,1024,h,T.RGBAFormat,T.FloatType)
  tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true
  const geo=new T.InstancedBufferGeometry()
  const order=new T.InstancedBufferAttribute(ids,1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('primitive',order)
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  geo.instanceCount=n
  geo.boundingSphere=new T.Sphere(target,radius)
  const uniforms={...common,lobes:{value:tex},fieldAmount:{value:lower?.48:island?.76:outer?.71:pool?.94:.7}}
  const defines=pool?{POOL_FACE:1}:{}
  if(film)defines.SURVEY_PATCH=1
  if(lower)defines.PIER_FACE=1
  if(island)defines.ISLAND_FACE=1
  if(outer)defines.OUTER_FACE=1
  if(zone==='sod'){
    defines.SOD_FACE=1
    uniforms.fieldAmount.value=.78
  }
  const mat=new T.ShaderMaterial({uniforms,defines,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthTest:true,depthWrite:false,side:T.FrontSide})
  if(film){
    mat.blending=T.CustomBlending
    mat.blendSrc=T.DstColorFactor;mat.blendDst=T.OneMinusSrcAlphaFactor
    mat.blendSrcAlpha=T.OneFactor;mat.blendDstAlpha=T.OneMinusSrcAlphaFactor
  }
  const mesh=new T.Mesh(geo,mat)
  // The north wall first enters the frustum during the turn on the
  // stairs. Draw one splat during scene preparation to prime this variant.
  if(outer)mesh.userData.prepareArrival=true
  mesh.name=zone==='sod'?'下瀑南岸 · 岩壁高斯':lower?'下潭 · 岩壁高斯':island?'分水岩 · 岩壁高斯':outer?'北崖 · 岩壁高斯':pool?'上潭 · 岩壁高斯':'实景高斯'
  if(pool)mesh.userData.riverReceiver=true
  mesh.renderOrder=pool?-3:1
  const axis=new T.Vector3(),last=new T.Vector3()
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  // Four banks have a one-sided angular mask. Use the decoded centres,
  // including their surface offset, just like "view" in the vertex shader.
  // Reject only when the entire box is on the zero side of a smoothstep.
  const sided=lower||island||outer||zone==='sod'
  const bounds=new T.Box3()
  if(sided){
    const point=new T.Vector3()
    for(let i=0;i<n;i++)bounds.expandByPoint(point.fromArray(data,i*16))
  }
  function behind(eye){
    const {min,max}=bounds
    if(eye.x>=max.x+.001)return true
    if(!outer||eye.z>=min.z)return false
    const x=Math.max(max.x-eye.x,eye.x-min.x)
    const y=Math.max(max.y-eye.y,eye.y-min.y)
    const z=min.z-eye.z
    // Even the most oblique ray has view.z < -.91 on the outer face.
    return z*z>.911**2*(x*x+y*y+z*z)
  }
  function update(camera){
    mesh.visible=camera.position.distanceToSquared(target)<reach*reach&&uniforms.fieldAmount.value>.001&&
      !(sided&&behind(camera.position))
    if((pool||film)&&mesh.visible){
      // Three will cull the draw too. Skip sorting an entire bank when
      // turning the house away from it or looking through another window.
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      mesh.visible=frustum.setFromProjectionMatrix(projection).intersectsSphere(geo.boundingSphere)
    }
    // The product of relative intensities is independent of draw order.
    if(!mesh.visible||film)return
    camera.getWorldDirection(axis)
    if(last.dot(axis)>.99998)return
    last.copy(axis)
    // Sorting depends on orientation only. Reuse all buffers when turning
    // and quantise along the view axis in site-specific buckets.
    bucket.fill(0)
    const bias=bins*.5-scale*axis.dot(target)
    const x=scale*axis.x,y=scale*axis.y,z=scale*axis.z
    for(let i=0,k=0;i<n;i++,k+=16){
      const d=Math.min(bins-1,Math.max(0,(bias+x*data[k]+y*data[k+1]+z*data[k+2])|0))
      code[i]=d;bucket[d]++
    }
    let sum=0
    for(let i=bins-1;i>=0;i--){const count=bucket[i];bucket[i]=sum;sum+=count}
    for(let i=0;i<n;i++)ids[bucket[code[i]]++]=i
    order.needsUpdate=true
  }
  return {mesh,update,dispose:()=>tex.dispose()}
}
