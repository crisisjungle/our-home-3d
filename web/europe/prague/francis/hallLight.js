import * as T from 'three'
import {sheets} from './inside/index.js'

// The colour images already contain skylight and part of the ambient
// occlusion. Do not illuminate them twice. The second and third colour
// channels identify actual panes and local warm uplighting respectively.
const hues={
  cream:0xead8bd,plaster:0xf5ebd4,ochre:0xc09a6e,brown:0x634333,
  bruno:0x403634,black:0x291e1c,niche:0x352721,trim:0x4c3c37,
  gold:0xa5864e,gilt:0xc7a772,bronze:0x87765d,silver:0xb0b3ad,white:0xfff6dc,
  wax:0xf2e3c6,seat:0x4f311f,red:0x872729,wall:0xe4d8c3,
  flame:0xffdc8a,steel:0x524b44,green:0x333c38,
}
function prepare(key,night,map=null){
  const metal=['gold','gilt','silver','bronze','steel'].includes(key)
  const flags=key==='tiles'
  const m=new T.MeshPhongMaterial({map,color:hues[key]??0xffffff,side:T.DoubleSide,vertexColors:true,
    flatShading:key!=='statues',shininess:flags?38:metal?29:11,
    specular:flags?0x242022:metal?0x5b5144:0x0c0b09})
  const type=key==='flame'?'lamp':metal?'metal':flags?'flags':
    ['inscription','cornice','panels','judgement','statues'].includes(key)?'image':'solid'
  m.customProgramCacheKey=()=>'francis-interior-'+type
  m.defaultAttributeValues={windowAccess:[0]}
  m.onBeforeCompile=shader=>{
    shader.uniforms.francisNight=night
    shader.vertexShader='attribute float windowAccess; varying float accessFactor; varying vec3 roomPosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nroomPosition=position; accessFactor=windowAccess;')
    shader.fragmentShader='uniform float francisNight; varying float accessFactor; varying vec3 roomPosition;\n'+shader.fragmentShader
    // Image colour overrides are [exposure, window mask, local light].
    if(type==='image')shader.fragmentShader=shader.fragmentShader.replace(
      '#include <color_fragment>','diffuseColor.rgb*=vColor.r;')
    let light=`
      vec3 p=roomPosition;
      float n=francisNight;
      float upper=smoothstep(8.,23.,p.y);
      float chancel=smoothstep(19.,28.,p.x);
      float low=1.-smoothstep(1.58,5.6,p.y);
      float side=smoothstep(3.15,9.82,abs(p.z));
      float shaded=1.-low*(.16*side+.14*(1.-chancel));
      float halo=exp(-.33*length(vec3(18.77,3.7,-3.46)-p));
      float rim=exp(-.44*length(vec3(29.6,5.9,.0)-p));
      float access=.49+.29*upper+.13*chancel-.12*low*side+.9*accessFactor;
      vec3 daylight=mix(vec3(.922,.983,1.139),vec3(1.084,1.014,.953),min(1.,upper+.4*chancel));
      vec3 dusk=vec3(.127,.112,.114)+vec3(.955,.581,.3)*(.224+.414*chancel+.383*halo+.357*rim+.245*upper);
      vec3 surface=diffuseColor.rgb;
      vec3 keyLight=mix(daylight*access,dusk,n);
    `
    if(type==='image')light+=`
      float w=abs(vColor.r-vColor.g)<.0001?0.:clamp(vColor.g/max(vColor.r,.001),0.,1.);
      float e=abs(vColor.r-vColor.b)<.0001?0.:vColor.b;
      vec3 whiteSky=surface*vec3(.82,.857,.977)+vec3(.061,.073,.084);
      vec3 blueSky=surface*vec3(.068,.089,.159)+vec3(.018,.024,.047);
      vec3 ambient=mix(.47*daylight+.308*keyLight,dusk+vec3(.927,.529,.186)*e,n);
      outgoingLight=(outgoingLight*.224+ambient*surface)*shaded;
      outgoingLight=mix(outgoingLight,mix(whiteSky,blueSky,n),w);
    `
    else if(type==='lamp')light='outgoingLight=vec3(1.23,.828,.389);'
    else {
      light+=`
        outgoingLight*=mix(vec3(.607,.656,.738),vec3(.573,.501,.429),n);
        outgoingLight+=surface*keyLight*(.319+.255*n);
        outgoingLight*=1.-.26*smoothstep(17.44,21.69,p.y);
        outgoingLight*=shaded;
      `
      if(type==='flags')light+=`
        float groove=abs(p.z);
        float along=min(max(5.73-p.x,p.x-11.51),max(17.94-p.x,p.x-21.34));
        float seat=max(along,max(1.218-groove,groove-3.44));
        float edge=min(1.,.41+.59*smoothstep(-.07,.48,seat));
        float cover=smoothstep(3.3,8.17,abs(p.z));
        outgoingLight*=edge*(1.-.35*cover);
        outgoingLight+=surface*vec3(.182,.212,.248)*(1.-n)*edge;
      `
      if(type==='metal')light+=`
        outgoingLight+=surface*vec3(.199,.166,.126)*(1.+n*.43);
      `
    }
    if(type!=='lamp')light+=`
      // I33 shows warm light rising from the foot of the recess.
      // Localise it to the statue and shell. The slab stays dark.
      vec2 bay=abs(p.xz-vec2(13.495,-.034))-vec2(5.411,4.739);
      vec2 arm=vec2(p.x-16.925,abs(p.z+.034)-8.3015);
      float rr=min(dot(bay,bay),dot(arm,arm));
      float wash=(1.-smoothstep(.282,1.032,rr))*smoothstep(2.641,2.816,p.y)
        *(1.-smoothstep(3.595,5.463,p.y))*(.036+.964*n);
      outgoingLight+=surface*vec3(.736,.362,.093)*wash;
    `
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
  }
  return m
}

export async function finishes(){
  const m={},night={value:0},loader=new T.TextureLoader(),tasks=sheets.slice()
  const batch=async()=>{
    while(tasks.length){
      const [key,url,repeat]=tasks.shift()
      const map=await loader.loadAsync(url)
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=key==='tiles'?12:6
      if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
      m[key]=prepare(key,night,map)
    }
  }
  await Promise.all([batch(),batch()])
  for(const key of Object.keys(hues))m[key]=prepare(key,night)
  return {m,night}
}

export function illuminate(group,night){
  const sky=new T.HemisphereLight(0xf0f4ff,0x9a7967,1.22)
  const beam=new T.DirectionalLight(0xfff6e6,1.53)
  beam.position.set(14.3,18.,-6.89)
  beam.target.position.set(11.54,1.7,2.11)
  const side=new T.DirectionalLight(0xffe5bf,.49)
  side.position.set(17.,7.2,8.)
  side.target.position.set(23.,5.,.1)
  group.add(sky,beam,beam.target,side,side.target)
  const spots=[
    [13.49,18.57,0,0xfff1e3,36,18.2,22],[26.94,4.55,0,0xffd196,21,32,10.4],
    [16.3,5.3,-3.21,0xffd592,8,16,7.9],[13.5,5.11,6.321,0xffd599,5,15,9.1],
  ].map(([x,y,z,c,a,b,d])=>{
    const lamp=new T.PointLight(c,a,d,1.54)
    lamp.position.set(x,y,z)
    group.add(lamp)
    return [lamp,a,b]
  })
  return (time,n=0)=>{
    night.value=n
    sky.intensity=1.38-1.11*n
    beam.intensity=1.627-1.462*n
    side.intensity=.667-.448*n
    for(const [lamp,a,b] of spots)lamp.intensity=a+(b-a)*n
  }
}
