// The interior has no distance culling. Keep the pavement in its own
// batch even where stone or an atlas is shared with a wall or the choir.
export const marbleLevel=3
const varying='varying vec3 vPaving; varying vec3 vPavingEye;\n'

// Local coordinates in metres. Project onto the side walls and the west
// return along the reflected view ray. A soft aperture represents polished,
// uneven stone. No screen-space positions or photographic backplates.
const light=`
uniform vec4 uAisles; // start, bay spacing, pier Z, side wall Z
uniform float uMandorla, uMarbleDay;

float pierOffset(float x){
  float d=(x-uAisles.x)/uAisles.y;
  return abs(d-clamp(floor(d+.5),0.,4.))*uAisles.y;
}
float octagon(vec2 p){
  p=abs(p);
  return max(max(p.x,p.y),dot(p,vec2(.707107)));
}
float glass(vec2 uv,vec2 halfSize,float spread){
  vec2 dist=max(abs(uv)-halfSize,vec2(0.))/spread;
  return exp2(-dot(dist,dist));
}
float openArcade(vec2 p,vec2 hit,float z){
  if(abs(hit.y-p.y)<.001)return 1.;
  float s=(z-p.y)/(hit.y-p.y);
  if(s<0.||s>1.)return 1.;
  return smoothstep(1.24,2.18,pierOffset(mix(p.x,hit.x,s)));
}
vec3 marbleLight(vec3 base){
  vec2 p=vPaving.xz;
  float dz=abs(p.y),dx=pierOffset(p.x);
  float radius=min(octagon(vec2(dx,dz-uAisles.z)),
                   octagon(vec2(dx,dz-uAisles.w-.617)));
  float shade=mix(.55,1.,smoothstep(1.61,4.13,radius))
             *mix(.64,1.,smoothstep(.1,3.48,uAisles.w-dz));
  // Shadow of the collection vessel. Its glazed body has its own finish.
  float urn=length(p-vec2(uAisles.x+1.5*uAisles.y,0.));
  shade*=mix(.28,1.,smoothstep(.17,.68,urn));
  // The fourth-bay stone already carries fine contact at the individual
  // kneelers. The two banks also screen a wider patch of sky at the ends.
  vec2 toSeats=abs(vec2(p.x-uAisles.x-3.11*uAisles.y-5.895,dz-4.76));
  float seats=length(max(toSeats-vec2(6.15,2.725),vec2(0.)));
  shade*=mix(.62,1.,smoothstep(.08,2.38,seats));
  float east=smoothstep(uAisles.x+1.7*uAisles.y,uAisles.x+3.4*uAisles.y,p.x);
  float aisle=smoothstep(3.8,9.6,dz);
  float sideLight=smoothstep(2.*uAisles.y,2.5*uAisles.y,p.x);
  // Only bays III and IV admit light through the full-height lancets.
  vec3 diffuse=mix(vec3(.485,.372,.265),vec3(.492,.481,.472),aisle);
  diffuse=mix(diffuse,vec3(.506,.531,.558),sideLight*aisle);
  diffuse+=east*vec3(.061,.068,.072);
  diffuse*=mix(.70,1.,uMarbleDay);
  // Ease into the existing crossing instead of abruptly changing the
  // response at the final pavement joint.
  float eastEdge=smoothstep(uAisles.x+3.82*uAisles.y,uAisles.x+4.*uAisles.y,p.x);
  diffuse=mix(diffuse,vec3(1.),eastEdge);
  vec3 outStone=base*diffuse*shade;
  vec3 ray=normalize(vec3(-vPavingEye.x,abs(vPavingEye.y),-vPavingEye.z));
  vec3 glint=vec3(0.);
  if(abs(ray.z)>.11){
    float t=(sign(ray.z)*uAisles.w-p.y)/ray.z;
    vec3 hit=vec3(p.x,0.,p.y)+t*ray;
    float blur=.36+.041*t;
    float through=openArcade(p,hit.xz,uAisles.z)*openArcade(p,hit.xz,-uAisles.z);
    float north=step(ray.z,0.);
    float third=glass(hit.xy-vec2(uAisles.x+2.5*uAisles.y,14.36),vec2(1.25,4.87),blur);
    vec2 fourth=hit.xy-vec2(uAisles.x+3.5*uAisles.y,14.36+1.29*north);
    float lancet=glass(fourth,vec2(1.25,4.87),blur);
    float scatter=glass(fourth,vec2(1.25,4.87),4.3*blur)*smoothstep(4.,13.,hit.y);
    // The existing third-bay stone records its own diffuse reflection.
    // Keep the narrow, moving glint strongest on the fourth-bay crossing.
    float polish=mix(.074,1.,smoothstep(2.91,3.26,(p.x-uAisles.x)/uAisles.y));
    float sky=.006*third+polish*(.12*lancet+.031*scatter);
    // The narrow glazed pair is 2.57 m inside the north wall.
    if(north>.5){
      vec2 slot=hit.xy+2.57*ray.xy/ray.z-vec2(uMandorla,1.328);
      slot.x=abs(slot.x)-.526;
      float portal=glass(slot,vec2(.352,.78),.21+.022*t);
      glint+=vec3(.23,.222,.21)*portal;
      sky+=polish*(.093*lancet+.106*scatter);
    }
    glint=(glint+sky*vec3(.55,.835,1.12))*through;
  }
  if(ray.x<-.11){
    // c0_2 shows the pair of bright panes at the north end of the
    // counterfacade. Their spread is estimated from the reflected streak.
    float t=(uAisles.x+.15-p.x)/ray.x;
    vec2 hit=vec2(p.y,0.)+t*ray.zy;
    vec2 aperture=hit-vec2(-14.263,3.18);
    float west=glass(aperture*vec2(1.,.46),vec2(.64,.39),.16+.024*t);
    float through=openArcade(p,vec2(uAisles.x,hit.x),uAisles.z)
                 *openArcade(p,vec2(uAisles.x,hit.x),-uAisles.z);
    glint+=vec3(.188,.304,.402)*west*through;
  }
  float grazing=.6+.58*pow(1.-ray.y,3.);
  return outStone+glint*shade*grazing*uMarbleDay;
}
`

export function polishNave(model,{start,bay,zPier,zWall,door}){
  const day={value:1},surfaces=[]
  for(const mesh of model.group.children){
    if(!mesh.isMesh||mesh.userData.level!==marbleLevel)continue
    const src=mesh.material,mat=src.clone()
    surfaces.push(mat)
    mesh.material=mat
    mat.customProgramCacheKey=()=>src.customProgramCacheKey()+' / Fiore pavement'
    mat.onBeforeCompile=(s,renderer)=>{
      src.onBeforeCompile(s,renderer)
      s.uniforms.uMarbleDay=day
      s.uniforms.uAisles={value:[start,bay,zPier,zWall]}
      s.uniforms.uMandorla={value:door}
      s.vertexShader=varying+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vPaving=position;
        vPavingEye=-mvPosition.xyz*mat3(modelViewMatrix);
      `)
      s.fragmentShader=varying+light+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(vPaving.y<.005) outgoingLight=marbleLight(outgoingLight);
        else if(vPaving.y>2.6) outgoingLight*=mix(.095,1.,uMarbleDay);
        #include <opaque_fragment>
      `)
    }
  }
  const {update,dispose}=model
  model.update=(time,night=0,camera)=>{
    day.value=1-Math.min(1,Math.max(0,night))
    update(time,night,camera)
  }
  model.dispose=()=>{
    for(const mat of surfaces)mat.dispose()
    dispose()
  }
  return model
}
