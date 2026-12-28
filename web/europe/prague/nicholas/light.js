import * as T from 'three'
import {art} from './data/index.js'
import {banks} from './plan.js'

const tones={
  buff:[0xf0d9b4,'scagliola'],cream:[0xf0e6d1,'scagliola'],ivory:[0xfff6de],
  lime:[0xead5bc,'scagliola'],baluster:[0xfffbdc,'scagliola'],
  oldGold:[0xb88449],brass:[0xc39e59],gilt:[0xe3b672],goldDust:[0xf4d696,'corinthian'],
  walnut:[0x563729],seat:[0x482f23],metalTray:[0x3c342d],votiveWax:[0xf58a56],wick:[0xffebbe],
}

function lightMap(material,kind,night) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.nicholasNight=night
    shader.vertexShader='attribute float windowAccess; varying float received; varying vec3 pointInChurch;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\npointInChurch=position; received=windowAccess;')
    shader.fragmentShader='uniform float nicholasNight; varying float received; varying vec3 pointInChurch;\n'+shader.fragmentShader
    let lighting=`
      vec3 p=pointInChurch;
      float day=1.-nicholasNight;
      float light=clamp(received,0.,1.);
      float windowIrradiance=light*light;
      vec3 wall=diffuseColor.rgb;
      float side=smoothstep(4.,9.,abs(p.z));
      float high=smoothstep(5.,30.,p.y);
      float choir=smoothstep(36.,52.,p.x);
      float amber=high*.65+choir*.18;
      vec3 sunColour=mix(vec3(.936,.958,1.02),vec3(1.09,.977,.861),amber);
      vec3 candles=vec3(.436,.253,.152);
      outgoingLight*=mix(vec3(.97,.748,.541),vec3(.94,.938,.926),day);
      outgoingLight+=wall*day*sunColour*(.189+windowIrradiance*1.29+.031*side);
      outgoingLight+=wall*candles*(.12+nicholasNight*(.2+choir*.46));
    `
    if(['paint','drum','image','cut','high'].includes(kind))lighting+=`
      // Baked photographs include their own contrast and bounce light.
      // Blend with directional lighting instead of double-exposing them.
      outgoingLight*=.44;
      outgoingLight+=wall*(.732*day*sunColour+(.15+.57*nicholasNight)*candles);
    `
    // A highlight on white sculpture or a gilded edge is not glass.
    // Gate the mask by the actual openings measured in elevation.
    if(kind==='drum'||kind==='high')lighting+=`
      float beam=0.;
      if(p.y>29.9) {
        float a=atan(p.z,p.x-48.5)*1.27323954474;
        float offset=abs(fract(a+.5)-.5);
        float crown=36.73+1.1*sqrt(max(0.,1.-pow(offset/.174,2.)));
        beam=(1.-smoothstep(.145,.205,offset))*smoothstep(31.13,31.51,p.y)
             *(1.-smoothstep(crown-.22,crown+.27,p.y));
      } else if(p.x<6.) {
        beam=(1.-smoothstep(2.16,2.71,abs(p.z)))*smoothstep(10.11,11.24,p.y)
             *(1.-smoothstep(18.89,20.09,p.y));
      } else if(p.x>56.) {
        beam=1.-smoothstep(1.3,2.07,length(vec2(p.z,p.y-18.66)));
      } else {
        float middle=abs(p.x-48.5);
        beam=(1.-smoothstep(1.218,1.679,middle))*smoothstep(14.01,14.91,p.y);
        beam=max(beam,1.-smoothstep(.619,.862,length(vec2(middle,p.y-13.824))));
      }
      float holes=beam*smoothstep(.59,.937,min(min(wall.r,wall.b),wall.g));
      outgoingLight+=vec3(.48,.521,.562)*holes*day;
      // The central light behind the positive has a much wider halo
      // in the west-facing view than any of the surrounding stone.
      if(p.x<6.)outgoingLight+=vec3(.49,.482,.427)*day*beam;
      vec3 duskGlass=wall*vec3(.083,.132,.197)+vec3(.022,.026,.034);
      outgoingLight=mix(outgoingLight,duskGlass,holes*nicholasNight);
    `
    if(kind==='metal')lighting+=`
      outgoingLight+=wall*vec3(.288,.164,.102);
      outgoingLight*=mix(vec3(1.),vec3(.869,.738,.654),day);
    `
    if(kind==='wood')lighting+=`
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float readingEdge=smoothstep(.821,.898,p.y)*(1.-smoothstep(.98,1.16,p.y))*max(0.,wn.y);
      outgoingLight*=.324+.32*readingEdge;
      outgoingLight+=vec3(.026,.017,.011)*readingEdge*day;
      outgoingLight+=vec3(.0022,.0015,.0009);
    `
    if(kind==='stone')lighting+=`
      float heightProfile=.85+.053*smoothstep(1.9,9.,p.y);
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float turn=.74+.41*pow(max(0.,dot(wn,normalize(vec3(-.55,.18,.8)))),2.);
      outgoingLight*=heightProfile*turn;
      outgoingLight+=wall*vec3(.129,.149,.131)*day*abs(wn.x);
      // Keep the upward view into the clerestory luminous and the
      // lower shaded reveals warmer than white, sun-facing marble.
      float reveal=smoothstep(7.05,8.28,abs(p.z));
      float low=1.-smoothstep(5.35,8.86,p.y);
      float portico=1.-smoothstep(9.64,16.05,p.x);
      outgoingLight*=mix(vec3(1.),vec3(.982,.874,.701),reveal*(.43+.5*low));
      outgoingLight*=1.-.511*portico;
      outgoingLight+=vec3(.091,.081,.041)*reveal*day*high;
      outgoingLight+=vec3(.032,.039,.042)*(1.-reveal)*day*smoothstep(2.54,5.07,p.y);
    `
    if(kind==='floor')lighting+=`
      // Project the sightline onto the real three side apertures.
      vec3 v=normalize(p-cameraPosition);
      vec3 reflected=vec3(v.x,-v.y,v.z);
      vec3 atPane=p+reflected*(13.5-sign(v.z)*p.z)/max(.015,abs(v.z));
      float phase=abs(fract((atPane.x-17.01)/8.5+.5)-.5);
      float line=1.-smoothstep(.16,.25,phase);
      float inBays=smoothstep(10.,15.,atPane.x)*(1.-smoothstep(36.,41.,atPane.x));
      float hi=smoothstep(9.,12.,atPane.y)*(1.-smoothstep(15.,20.,atPane.y));
      float lo=smoothstep(1.,4.,atPane.y)*(1.-smoothstep(8.,11.,atPane.y))*mix(.64,1.,step(0.,v.z));
      vec3 end=p+reflected*(v.x>0.?62.-p.x:p.x-3.)/max(.012,abs(v.x));
      float axial=exp(-abs(end.z)*.34)*smoothstep(3.,14.,end.y)*(1.-smoothstep(18.,27.,end.y));
      // The worn paving blurs the opening over a finite cone.
      // Its footprint broadens with distance towards the west gallery.
      float spread=max(.1,p.x-3.)*.218;
      float glare=exp(-.5*((end.y-14.23)*(end.y-14.23)+3.*end.z*end.z)/(spread*spread+1.));
      glare*=1.-smoothstep(-.32,-.05,v.x);
      float axialGlass=mix(1.26,.48,smoothstep(-.07,.07,v.x));
      float reflection=day*(line*inBays*(hi+lo)+axial*axialGlass+glare*2.81)*smoothstep(.21,.946,1.-abs(v.y));
      outgoingLight+=reflection*vec3(.157,.193,.232);
      outgoingLight*=1.-.181*day*smoothstep(.18,.82,v.x);
      float entranceShade=1.-smoothstep(6.6,16.41,p.x);
      outgoingLight*=1.-entranceShade*.379;
      outgoingLight=outgoingLight*vec3(.69,.665,.659)+vec3(.014,.011,.01)*day;
    `
    if(kind!=='glass')lighting+=`
      // Under the lower gallery the light falls off behind the arcades.
      // The visible nave and the side rooms have separate window access.
      float sheltered=smoothstep(7.42,10.18,abs(p.z))*(1.-smoothstep(7.11,10.35,p.y))
                     *(1.-smoothstep(35.29,39.43,p.x));
      outgoingLight*=1.-.496*sheltered*day;
      float shade=smoothstep(51.,60.,p.x)*(1.-smoothstep(11.33,16.57,p.y));
      outgoingLight*=mix(vec3(1.),vec3(.611,.536,.441),shade*day);
    `
    if(kind==='paint')lighting+=`
      float naveMural=1.-smoothstep(35.84,40.28,p.x);
      outgoingLight*=mix(vec3(1.),vec3(.887,.838,.688),day*naveMural);
    `
    if(kind==='drum')lighting+=`
      outgoingLight*=1.+.139*day;
    `
    if(kind==='glass')lighting=`
      outgoingLight*=mix(vec3(1.26,1.33,1.42),vec3(.096,.157,.237),nicholasNight);
    `
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',lighting+'\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey=()=>'malastrana-'+kind
}

export async function materials(){
  const m={},night={value:0},maps={}
  const loader=new T.TextureLoader()
  const keys=Object.keys(art)
  // Avoid decoding every full-resolution fresco at once on room entry.
  const batch=async()=>{
    while(keys.length){
      const name=keys.shift()
      const [url,kind]=art[name]
      const map=await loader.loadAsync(url)
      map.colorSpace=T.SRGBColorSpace
      if(['stone','floor','wood','metal'].includes(kind)||name==='corinthian')map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=kind==='floor'?12:6
      maps[name]=map
    }
  }
  await Promise.all([batch(),batch()])
  const shared={side:T.DoubleSide,vertexColors:true}
  for(const [name,[,kind]] of Object.entries(art)){
    const params={...shared,map:maps[name]}
    if(kind==='cut')params.alphaTest=.49
    if(kind==='glass')m[name]=new T.MeshBasicMaterial(params)
    else if(kind==='floor')m[name]=new T.MeshPhongMaterial({...params,shininess:27,specular:0x38312c})
    else m[name]=new T.MeshLambertMaterial(params)
    const imageAperture=['joseph','visitation','eastLight','westUpper'].includes(name)
    lightMap(m[name],imageAperture?'high':kind,night)
  }
  for(const [name,[color,tex]]of Object.entries(tones)){
    const metal=['oldGold','brass','gilt','goldDust'].includes(name)
    const wood=name==='walnut'||name==='seat'
    const params={...shared,map:maps[tex]||null,color}
    m[name]=metal||wood?new T.MeshPhongMaterial({...params,shininess:metal?46:31,specular:metal?0x9e7450:0x40352d}):
      name==='wick'?new T.MeshBasicMaterial(params):new T.MeshLambertMaterial(params)
    if(name==='wick')m[name].color.setRGB(2.87,1.77,.621)
    else lightMap(m[name],metal?'metal':wood?'wood':'stone',night)
  }
  return {m,night}
}

export function lights(group){
  const sky=new T.HemisphereLight(0xfffbf3,0xdfc2a9,1.47)
  const south=new T.DirectionalLight(0xffedce,.87)
  const north=new T.DirectionalLight(0xe4f1ff,.41)
  south.position.set(-13,17,23)
  north.position.set(9,22,-22)
  group.add(sky,north,south)
  const list=[]
  for(const [x,y,z,color,day,warm]of [
    [banks[0][0]-.46,1.008,2.48,0xff8e46,.527,.831],
    [48.5,24,-1,0xffefdb,135,61],[23,13,5.2,0xfff3d6,55,25],
    [57,5.24,0,0xffd195,46,81],[14,12,-4.2,0xffecd5,46,11],
    [30,8.1,-6.3,0xffedd8,28,43],[38,11.2,5.3,0xffe5cb,28,37],
  ]){
    const point=new T.PointLight(color,day,y<2?1.83:24,1.69)
    point.position.set(x,y,z)
    group.add(point)
    list.push([point,day,warm])
  }
  return night=>{
    sky.intensity=1.23-.87*night
    south.intensity=.89-.79*night
    north.intensity=.57-.45*night
    for(const [light,day,dusk]of list)light.intensity=day+(dusk-day)*night
  }
}
