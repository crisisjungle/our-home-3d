// Hóp, behind the western shingle. Use the existing 1.4 m shelf, not the
// surrounding sea plane. All open water is on the unmodified shelf.
import * as T from 'three'
import {inflateMap} from './decode.js'
import {shared} from './light.js'
import area from './hop.json'

const h=1.4
function chart(){
  const {width,height}=area,packed=inflateMap(area.chart),flood=inflateMap(area.flood)
  if(packed.length!==2*width*height||flood.length!==width*height)throw Error('Invalid Hóp chart')
  const bytes=new Uint8Array(width*height*4)
  for(let i=0;i<bytes.length/4;i++){
    const t=packed[i*2+1]
    bytes[i*4]=packed[i*2]
    bytes[i*4+1]=(t&15)*17
    bytes[i*4+2]=(t>>4)*17
    bytes[i*4+3]=flood[i]
  }
  const m=new T.DataTexture(bytes,width,height)
  m.generateMipmaps=true
  m.magFilter=T.LinearFilter
  m.minFilter=T.LinearMipmapLinearFilter
  m.anisotropy=4
  m.needsUpdate=true
  return m
}
const vertex=`
  varying vec3 p;
  varying vec3 N;
  varying vec2 local;
  void main(){
    p=position;
    N=normal;
    local=vec2(1.-uv.x,uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fragment=shared+`
  varying vec2 local;
  uniform sampler2D chart,mirror,waves;
  uniform mat4 mirrorView;
  uniform float amount;
  void main(){
    vec3 ray=p-cameraPosition;
    float dist=length(ray);
    ray/=dist;
    vec4 field=texture2D(chart,local,-.38);
    vec2 ground=p.xz;
    float soil=fbm(.126*ground)-.49;
    float grit=noise(1.51*ground)-.5;
    float grass=noise(ground*vec2(4.56,.89))-.5;
    float m=(field.r*255.-128.)/6.;
    // Keep the five-date edge outside the July preset. Alpha holds
    // only the positive distance increment to the summer shoreline.
    float season=clamp(july,0.,1.);
    m+=season*field.a*(255./6.);
    float knife=noise(ground*vec2(.27,.132)+1.331*soil)-.5;
    float shore=m+clamp(1.31*soil+.54*grit+.14*grass+.98*knife,-.83,.83);
    float footprint=length(fwidth(ground));
    float edge=.123+min(2.56,.219*footprint);
    float wet=smoothstep(-edge,edge,shore)*smoothstep(.016,.164,field.g);
    float patches=clamp(.54+.37*field.b+1.23*soil+.22*grit+.115*grass,.07,1.);
    float fringe=field.g*(1.-smoothstep(1.,3.,shore))*patches;
    float tips=smoothstep(2562.,2608.,p.z)+1.-smoothstep(2443.,2461.,p.z);
    fringe=mix(fringe,sqrt(fringe),season*tips*.73);
    float bankNoise=noise(ground*vec2(.139,.091)+1.931*soil)-.5;
    float strands=smoothstep(.18,.52,bankNoise+.73*knife+soil+.34*grass);
    float grains=(1.-smoothstep(3.6,8.,shore))*(1.-smoothstep(.54,1.32,footprint));
    float mulch=strands*grains;
    wet*=1.-.79*mulch*(1.-smoothstep(.06,1.35,shore));
    fringe*=.89+.11*mulch;
    float cover=mix(fringe,1.,wet);
    if(cover<.006)discard;
    // The lower reaches retain open water in every observation. In the
    // north the fen dries into narrow patches of peat and bare silt.
    float lee=smoothstep(.4,4.3,shore)*(1.-smoothstep(12.,22.,shore));
    vec2 uv=ground+vec2(.202,.058)*seconds;
    vec2 across=mat2(.865,.50,-.50,.865)*ground+vec2(-.084,.031)*seconds;
    vec2 small=texture2D(waves,uv*.11).rg-.5;
    vec2 ripple=texture2D(waves,across*.327).rg-.5;
    float breeze=noise(.067*uv-.046*seconds);
    vec2 slope=(.211*small+.169*ripple)*(.46+.81*breeze);
    slope*=.69+.31*smoothstep(.03,5.,shore);
    vec3 normal=normalize(vec3(slope.x,1.,slope.y));
    vec3 ref=reflect(ray,normal);
    float steep=max(0.,-dot(ray,normal));
    float glancing=pow(max(0.,1.-steep),3.8);
    float cloud=fbm(.021*ground+seconds*vec2(.003,-.002));
    float rip=clamp(.948+.32*(cloud-.48)-.082*lee+.28*(breeze-.5),.71,1.22);
    vec3 sky=mist(ref)*(.589+.141*ref.y)*rip;
    sky*=vec3(.86,.978,1.);
    float occlusion=1.-smoothstep(.012,.126,ref.y);
    sky*=1.-.67*occlusion;
    if(amount>.001){
      vec4 q=mirrorView*vec4(p,1.);
      vec2 tap=q.xy*.5/max(.04,q.w)+.5+vec2(.096,.203)*slope;
      float room=smoothstep(.002,.041,min(min(tap.x,1.-tap.x),min(tap.y,1.-tap.y)));
      vec3 reflection=texture2D(mirror,clamp(tap,.001,.999)).rgb;
      sky=mix(sky,min(reflection,vec3(2.)),amount*room*step(.02,q.w));
    }
    float peat=clamp(.57+.37*(field.b-.51)+1.85*soil+.37*grit+.201*grass,0.,1.);
    vec3 loam=mix(vec3(.029,.024,.017),vec3(.094,.095,.042),peat);
    float shoal=1.-smoothstep(.25,6.,shore+.63*soil);
    vec3 bed=mix(vec3(.019,.042,.044),loam,.117+.67*shoal);
    vec3 silt=surface(mix(loam,bed,wet),normal,.76);
    float rim=smoothstep(-.62,.67,shore)*(1.-smoothstep(.1,1.23,shore));
    float bank=smoothstep(-1.06,.14,shore+.58*soil);
    float peatEdge=smoothstep(-10.7,-.38,shore+3.*knife+1.18*soil);
    float sward=clamp(.72*mulch+1.21*soil+.21*grit+.19*grass,0.,1.);
    float dab=smoothstep(.63,.84,.78*field.b+.31*grit+.24*knife+.21*grass+.81*soil+.41*bankNoise);
    float gleam=(.042+.43*glancing)*(.19+.81*dab)*(1.-.9*mulch);
    float damp=.005+.013*bank+.016*glancing+gleam*(.57+.43*peatEdge);
    // Variable mud flats stay separate from the connected water.
    float reach=season*smoothstep(.035,.35,field.g)*(1.-smoothstep(-.51,2.,shore));
    float ooze=smoothstep(.24,.79,.71*field.b+.48*knife+.51*bankNoise+.63*soil+.22*grit);
    damp+=reach*(.103+.214*tips+.34*glancing)*(.28+.72*ooze)*(1.-.76*mulch);
    float sheen=damp*clamp(.38+.74*peat+.54*soil,.06,1.);
    sheen+=reach*tips*(.034+.061*ooze)*(1.-mulch);
    float fresnel=(.245+.521*glancing)*(.976-.27*shoal)*(.971+.09*cloud);
    float reflectance=mix(sheen,fresnel,wet);
    silt*=.73+.29*peat+.598*knife+.19*grit+.37*bankNoise;
    silt*=1.-.65*strands*(1.-smoothstep(-.06,3.,shore));
    silt+=vec3(.019,.016,.008)*sward*(1.-wet)*lightMix.x*(1.-.79*autumn);
    silt+=vec3(.023,.020,.009)*season*(1.-wet)*smoothstep(.07,.63,field.g)*sward;
    vec3 lake=mix(silt,sky,reflectance)*(.99-.32*rim);
    vec3 radiance=air(lake,ray,dist);
    gl_FragColor=vec4(radiance,clamp(cover,0.,1.));
    #include <colorspace_fragment>
  }
`

export function meadowLake(scene,uniforms,waves){
  const {width,height,east,north}=area
  const x=-east-(width-1)*.5,z=north-(height-1)*.5
  const geometry=new T.PlaneGeometry(width,height).rotateX(-Math.PI/2)
  geometry.translate(x,h,z)
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true})
  const matrix=new T.Matrix4(),weight={value:0},bank=chart()
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,chart:{value:bank},mirror:{value:rt.texture},mirrorView:{value:matrix},amount:weight,waves:{value:waves}},
    vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Hóp · 湖与湿岸'
  mesh.renderOrder=-35
  scene.add(mesh)
  const bounds=new T.Box3(new T.Vector3(x-width*.5,h-.5,z-height*.5),new T.Vector3(x+width*.5,h+.5,z+height*.5))
  return {rt,matrix,weight,h,bounds,mesh,bank,near:91,far:217}
}
