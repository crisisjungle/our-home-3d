import * as T from 'three'
import {art as original} from './data/index.js'
import {westPlates} from './west/index.js'

import {piersPlates} from './piers/index.js'
import {northPlates} from './north/index.js'

const art={...original,...westPlates,...northPlates,...piersPlates}

// Source photographs contribute the local stone and glazing colours. A
// soft falloff along the ribs keeps the high-level windows luminous while
// the central floor stays in partial shade. AO is applied in vertex space.
const STONE = {
  grenBody: [0x25222b],
  grenLouvre: [0x383944],
  grenWood: [0x965537],
  grenAmber: [0xff9f5a],
  trim: [0xefe9e0,'column'],
  rib: [0xd9d3c8,'column'],
  shaft: [0xc8c6c5,'column'],
  block: [0xcec9c0,'ashlar'],
  marble: [0x8d7161,'ashlar'],
  limestone: [0xfffbf3,'ashlar'],
  red: [0x81202b],
  altarStone: [0xf0dcc1,'ashlar'],
  ivory: [0xfff5dc],
  iron: [0x2f2a26],
  shadow: [0x41352f],
  cable: [0x786345],
  oakDark: [0x9c8a76,'oak'],
  gildedOak: [0xb18339],
  brass: [0x95703e],
  gilt: [0xeebd65],
  silverMetal: [0x99918a],
  tin: [0x86827e],
}

function shader(mat,type,night) {
  const glow=type==='glass'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stVitusNight=night
    shader.vertexShader='attribute float windowAccess; varying float illumination; varying vec3 churchPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n churchPoint = position; illumination = windowAccess;')
    shader.fragmentShader='uniform float stVitusNight; varying float illumination; varying vec3 churchPoint;\n'+shader.fragmentShader
    const extra=glow?`
      float y=churchPoint.y;
      float bright = smoothstep(0.06,0.72,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
      outgoingLight *= mix(vec3(1.08,1.02,1.01),vec3(0.26,0.27,0.35),stVitusNight);
      outgoingLight += (1.0-.92*stVitusNight)*vec3(.018,.019,.024)*bright;
    `:`
      vec3 p=churchPoint;
      float high=smoothstep(7.5,28.,p.y);
      float aisles=smoothstep(6.4,15.0,abs(p.z));
      float choir=smoothstep(42.,97.,p.x);
      float daylight=1.-stVitusNight;
      float higher = high*.63 + .34*choir;
      float pass = .97+smoothstep(24.,42.,p.x)*.25;
      float level = .14+high*.164+choir*.31;
      // With multisampling the interpolation point at a partially covered
      // pixel can lie outside a triangle, even for normalized attributes.
      float paneFlux = clamp(illumination,0.,1.);
      float receive = paneFlux*paneFlux;
      float halo = pow(paneFlux,1.22);
      float atFloor=.44+.56*smoothstep(-.1,1.76,p.y);
      float forwardSky = .64+.36*smoothstep(0.,12.,p.y);
      float ambient = level+.081*aisles+.063*forwardSky;
      vec3 cold=vec3(.82,.91,1.02);
      vec3 warm=vec3(1.063,1.012,.733);
      vec3 stone=mix(cold,warm,smoothstep(6.,19.,p.y)+.24*choir);
      vec3 albedo = diffuseColor.rgb;
      outgoingLight *= (ambient+.17*stVitusNight)*mix(atFloor,1.,.65)*stone;
      outgoingLight += albedo*stone*vec3(1.0,1.01,1.04)*(.024+.039*daylight);
      vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
      float frontPier=exp(-.035 * pow(abs(p.x-30.),2.0));
      vec3 southRay=normalize(vec3(-.51,.46,.81));
      float catches=max(.0,dot(worldNormal,southRay));
      float reverse=max(.0,dot(worldNormal,normalize(vec3(-.47,.37,-.82))));
      outgoingLight += albedo*vec3(.96,1.17,1.26)*frontPier*daylight*(pow(catches,2.2)+.88*pow(reverse,2.2));
      // Light from the choir falls across the deep splays of the
      // eastern crossing piers. Keep the darker lee sides visible.
      float turning = max(.0,dot(worldNormal,normalize(vec3(.72,.15,-sign(p.z)))));
      outgoingLight += albedo*vec3(.834,.741,.406)*choir*daylight*(1.-.64*high)*(.36+turning);
      outgoingLight += albedo*vec3(.97,.85,.551)*daylight*(.22*turning+.15*catches)*smoothstep(31.,66.,p.x);
      outgoingLight += albedo*daylight*mix(vec3(.96,1.,1.04),vec3(1.16,1.12,.79),smoothstep(7.,18.,p.y))*pass*(halo*.48+receive*3.62);
      outgoingLight += albedo*vec3(.128,.123,.076)*higher*daylight;
    `
    let detailed=extra
    if(type==='vault')detailed+=`
      float centre=1.-smoothstep(39.,72.,p.x);
      outgoingLight *= vec3(.637,.682,.709)+.14*centre;
    `
    if(type==='floor')detailed+=`
      // Broad reflected strips follow the actual side windows. Polished
      // paving scatters the transmitted light at low grazing angles.
      vec3 view=normalize(churchPoint-cameraPosition);
      vec3 reflected=reflect(view,vec3(0.,1.,0.));
      float t=(sign(reflected.z)*7.24-p.z)/(reflected.z+.00001);
      vec3 at=p+reflected*t;
      float bay=at.x<57.0?(at.x-7.84)/7.42:(at.x-62.65)/7.07;
      float upperPane = smoothstep(11.,20.,at.y)*(1.-smoothstep(27.,35.,at.y));
      upperPane*=smoothstep(0.,.31,.5-abs(fract(bay)-.5));
      upperPane*=smoothstep(0.,6.,t)*(1.-smoothstep(104.,116.,at.x));
      float choirRay=(104.9-p.x)/(reflected.x+.00001);
      vec3 end=p+reflected*choirRay;
      float eastPane = smoothstep(0.,6.,choirRay)*(1.-smoothstep(4.,12.,abs(end.z)));
      eastPane *= smoothstep(8.,19.,end.y)*(1.-smoothstep(26.,37.,end.y));
      outgoingLight += daylight*vec3(.112,.119,.134)*(upperPane+eastPane)*pow(max(.00001,1.-abs(view.y)),2.);
      outgoingLight += albedo*vec3(.152,.142,.136);
    `
    if(type==='oak')detailed+=`
      outgoingLight += vec3(.0066,.0049,.0037)*(.26+.74*daylight)+albedo*vec3(.66,.57,.52)*(.32+.68*daylight);
    `
    if(type==='metal')detailed+=`
      outgoingLight += diffuseColor.rgb*vec3(.64,.52,.42)*(.28+.72*daylight);
    `
    if(type==='column')detailed+=`
      float crossing=smoothstep(47.,69.,p.x);
      float course=p.y/.58+.071;
      float sf=max(.006,fwidth(course));
      float ring=abs(fract(course)-.5);
      float seam=1.-smoothstep(.002,.011+sf*.41,ring);
      float patina=.98+.052*cos(floor(course+.5)*3.723);
      outgoingLight *= patina*(1.-seam*.31*(1.-smoothstep(.06,.21,sf)));
      outgoingLight *= vec3(.997,1.001,1.02);
      float west=clamp(-worldNormal.x,0.,1.);
      float crest=pow(west,2.93)+.86*pow(turning,3.38);
      // Separate the shaded and light-facing flutes in the west
      // nave. Keep the choir and the night exposure on the same scale.
      outgoingLight *= mix(.256+.947*crest,.053+1.506*crest,daylight*(1.-crossing));
      outgoingLight *= .813+.178*frontPier+.43*crossing;
      outgoingLight += daylight*albedo*vec3(.21,.19,.136)*crossing*(1.-aisles)*(.41+.65*crest);
    `
    if(type==='pipe')detailed+=`
      float edge=1.-abs(dot(worldNormal,normalize(cameraPosition-p)));
      float daylightReflection=.37+.63*daylight;
      outgoingLight *= .82;
      outgoingLight += diffuseColor.rgb*vec3(.876,.923,1.)*(1.43+.33*edge)*daylightReflection;
    `
    if(type==='image')detailed+=`
      outgoingLight += diffuseColor.rgb*vec3(.468,.437,.399)*(.57+.43*daylight);
    `
    if(['stone','column','vault'].includes(type))detailed+=`
      // Indirect light across the west tower piers. Both hanging lamps
      // are visible in the portal photographs, one by each bronze plaque.
      float endBay=1.-smoothstep(8.2,17.2,p.x);
      float wash=endBay*smoothstep(4.6,6.1,abs(p.z))*smoothstep(4.8,16.1,p.y);
      float arch=exp(-.7*pow(abs(p.x-7.5),2.))*(1.-smoothstep(5.7,6.9,abs(p.z)));
      arch*=smoothstep(1.7,9.7,p.y)*(1.-smoothstep(11.45,12.3,p.y));
      float faceLight=max(.0,dot(worldNormal,normalize(vec3(.824,.424,-.35*sign(p.z)))));
      outgoingLight+=albedo*vec3(1.35,1.19,.96)*daylight*wash*(.37+1.68*faceLight);
      outgoingLight+=albedo*vec3(.9,.591,.416)*(.28+.72*daylight)*arch*(.31+1.32*faceLight);
      vec3 plaque=vec3(p.x,p.y-4.34,abs(p.z)-3.44);
      float pendant=exp(-dot(plaque,plaque)*.37);
      outgoingLight+=albedo*vec3(1.48,.63,.19)*pendant;
      float gallery=(1.-smoothstep(6.5,8.8,abs(p.x-55.53)))*smoothstep(8.1,13.4,-p.z);
      float under=1.-smoothstep(10.5,22.,p.y);
      float pierLight=clamp(dot(worldNormal,normalize(vec3(-.47,.31,.74))),0.,1.);
      outgoingLight+=gallery*albedo*daylight*vec3(1.09,1.,.87)*(.21+.68*pierLight)*(.58+.42*under);
      // Warm upper limestone and shadowed shafts, limited to the western
      // additions. Eastward highlights in the nave are left untouched.
      float pier=(1.-smoothstep(1.1,2.58,abs(p.x-48.55)))*(1.-smoothstep(1.39,2.77,abs(abs(p.z)-7.15)));
      float flank=clamp(dot(worldNormal,normalize(vec3(.867,.31,-.388))),0.,1.);
      outgoingLight+=pier*daylight*albedo*vec3(1.876,1.409,.893)*(.27+1.86*flank*flank);
      float returnWall=1.-smoothstep(34.,46.,p.x);
      float east=clamp(worldNormal.x,0.,1.);
      float westTint=returnWall*(.24+.76*east);
      outgoingLight*=mix(vec3(1.),vec3(.87,.708,.627),westTint*daylight);
    `
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',detailed+'\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey=()=>'vitus-lit-'+type
}

export async function materials() {
  const loader=new T.TextureLoader(),maps={},m={},night={value:0}
  const panes=[]
  await Promise.all(Object.entries(art).map(async ([name,[url,type]])=>{
    const image=await loader.loadAsync(url)
    image.colorSpace=T.SRGBColorSpace
    if(type==='stone'||type==='floor')image.wrapS=image.wrapT=T.RepeatWrapping
    image.anisotropy=type==='floor'?12:6
    maps[name]=image
  }))
  const params={side:T.DoubleSide,vertexColors:true}
  for(const [key,[,type]] of Object.entries(art)) {
    if(type==='glass') {
      m[key]=new T.MeshBasicMaterial({...params,map:maps[key]})
      panes.push(m[key])
    }else if(type==='pipe'){
      m[key]=new T.MeshPhongMaterial({...params,map:maps[key],shininess:67,specular:0x8da5be})
    }else if(type==='floor') {
      m[key]=new T.MeshPhongMaterial({...params,map:maps[key],shininess:35,specular:0x594a39})
    }else{
      m[key]=new T.MeshLambertMaterial({...params,map:maps[key]})
    }
    if(['altar','altarSouth','organ'].includes(key))m[key].alphaTest=.44
    const kind=key==='lime'?'vault':key==='column'?'column':key==='oak'||key==='pew'?'oak':key.startsWith('adalbert')?'metal':type
    shader(m[key],kind,night)
  }
  for(const [key,[color,map]] of Object.entries(STONE)) {
    const metal=['gilt','brass','silverMetal','gildedOak'].includes(key)
    m[key]=metal?new T.MeshPhongMaterial({...params,color,shininess:49,specular:0x766545}):
      new T.MeshLambertMaterial({...params,color,map:maps[map]||null})
    shader(m[key],key==='oakDark'?'oak':key.startsWith('gren')?'image':key==='shaft'?'column':metal?'metal':'stone',night)
  }
  m.candle=new T.MeshBasicMaterial({...params,color:0xffdead})
  return {m,update(value){
    night.value=value
    for(const g of panes)g.color.setScalar(1.71-.88*value)
  }}
}

export function lighting(group) {
  const sky=new T.HemisphereLight(0xfff6ea,0xd5c3b9,1.26)
  const south=new T.DirectionalLight(0xffe9ca,.92)
  south.position.set(-12,17,27)
  const north=new T.DirectionalLight(0xd9e4ff,.51)
  north.position.set(8,16,-23)
  group.add(sky,north,south)
  const lights=[]
  for(const [x,y,z,i,r,c] of [
    [94.5,7,0,59,22,0xffd8a2],[29,16,8,111,31,0xffefdb],
    [62,13,-10,77,28,0xe0eeff],[64.7,6.1,20.7,39,13,0xffc479],
    [45,8.5,0,46,25,0xffe6be],[12,11,-2,46,23,0xffefd7],
  ]){
    const light=new T.PointLight(c,i,r,1.58)
    light.position.set(x,y,z)
    lights.push([light,i,x===64.7||x===94.5])
    group.add(light)
  }
  return night=>{
    sky.intensity=1.063-.59*night
    south.intensity=.98-.86*night
    north.intensity=.59-.49*night
    for(const [o,p,warm] of lights)o.intensity=p*(warm?1+.18*night:1-.62*night)
  }
}
