// LivioAndronico c4_2 (6 Jan 2017, 15:37) and c4_3 (12 Mar 2017, 19:27).
// The earlier daylight plate resolves the fresco and the actual inscription.
// At dusk the inner eye becomes dark, stucco is lit from below, and the
// drum reads as eight bright openings. Keep the pigment in the same place.
import * as T from 'three'
import { regions } from './photos.js'

const vec=v=>'vec'+v.length+'('+v.map(x=>x.toFixed(9)).join(',')+')'
const mask=(name)=>{
  const [,l,t,w,h]=regions[name]
  return 'all(lessThan(abs(vMapUv-'+vec([l+w*.5,t+h*.5])+'),'+vec([w*.5+.0001,h*.5+.0001])+'))'
}

function radial(name,expression){
  const vals=name==='glory'?[
    // Radius on c4_3 (960 x 602) and estimated evening / day RGB ratio.
    [0,.087,.119,.169],[10.6,.101,.124,.172],[12.8,.581,.507,.557],
    [17,.656,.525,.539],[20.6,1.005,.619,.521],[35,1.031,.634,.523],
    [53,.899,.544,.401],[69,.843,.481,.343],[90,.611,.318,.209],[103,.574,.299,.196],
  ]:[
    [98,.512,.279,.167],[110,.853,.491,.301],[122,.839,.488,.277],
    [132,.609,.39,.291],[142,.464,.361,.336],[152,.447,.369,.346],
    [165,.361,.313,.371],[176,.348,.312,.391],[188,.462,.418,.514],
  ]
  const q=v=>v.toFixed(4)
  const terms=vals.slice(1).map(([r,...v],i)=>
    'a=mix(a,'+vec(v)+',smoothstep('+q(vals[i][0])+','+q(r)+',d));')
  return 'vec2 p='+expression+'; float d=length(p); vec3 a='+vec(vals[0].slice(1))+';'+terms.join('')
}

function bind(material,id,time,code){
  material.customProgramCacheKey=()=>id
  material.onBeforeCompile=shader=>{
    shader.uniforms.agneseEvening=time
    shader.fragmentShader='uniform float agneseEvening;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+code)
  }
}

// The two windows in c4_3 are still white. A second exposure applied to
// the marble would wash out the blue sill. Use the aperture coordinates
// on each individual plate, so the light stays on the glass as one walks.
function lunette(left){
  const name=left?'gaSebastian':'gaSAgnes'
  const [,l,t,w,h]=regions[name]
  const center=left?[l+w*(63.5-34)/448,t+h*(596-305)/590]:
    [l+w*(897.5-478)/448,t+h*(596-307)/590]
  return `if(${mask(name)}){
    vec2 p=(vMapUv-${vec(center)})*${vec([(left?448:-448)/(41*w),590/(79*h)])};
    float r=length(p);
    vec3 stone=mix(${vec(left?[.78,.828,.961]:[.792,.795,.808])},
                   ${vec(left?[.9,.956,1.26]:[.865,.931,1.105])},smoothstep(1.11,1.42,r));
    vec3 sill=${vec(left?[1.04,.988,.889]:[1.18,.874,.769])};
    vec3 glass=vec3(1.16,1.19,1.22);
    vec3 lit=mix(stone,glass,1.-smoothstep(.96,1.045,r));
    lit=mix(sill,lit,smoothstep(-.03,.01,p.x));
    gain=mix(lit,vec3(${left?'.744':'.644'}),smoothstep(1.48,2.22,r));
  }`
}

export function eveningExposure(b){
  const time={value:0},sheets=b.muralDetails
  const [page,l,t,w,h]=regions.glory
  const base=vec([l+w*(475-209)/533,t+h*(762-494)/534])
  const size=vec([533*.404/w,534*.404/h])
  sheets[page]={map:page,attach:m=>bind(m,'agnese.painted',time,`
    if(agneseEvening>0.&&${mask('glory')}){
      ${radial('glory','(vMapUv-'+base+')*'+size)}
      diffuseColor.rgb*=mix(vec3(1.),a,agneseEvening);
    }`)}
  sheets.drumA={map:'drumA',attach:m=>bind(m,'agnese.octagon',time,`
    if(agneseEvening>0.){
      ${radial('drumA','(vMapUv*942.-vec2(470.,471.))*.404')}
      float pane=smoothstep(.30,.66,cos(8.*atan(p.x,p.y)))*
        smoothstep(126.,137.,d)*(1.-smoothstep(151.,158.,d));
      a=mix(a,vec3(.994,.977,.957),pane);
      diffuseColor.rgb*=mix(vec3(1.),a,agneseEvening);
    }`)}
  // The glass, frame and sill have their own local exposure.
  const vaults=sheets.atlasNavonaVaults,attach=vaults.attach
  vaults.attach=(m,map)=>{
    attach(m,map)
    const detail=m.onBeforeCompile
    m.customProgramCacheKey=()=>'agnese.arch-lights'
    m.onBeforeCompile=shader=>{
      detail(shader)
      shader.uniforms.agneseEvening=time
      shader.fragmentShader='uniform float agneseEvening;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(agneseEvening>0.){
          vec3 gain=vec3(1.);
          ${lunette(true)}
          ${lunette(false)}
          if(${mask('gaSanctuary')})gain=vec3(.837);
          if(${mask('gaOrgan')})gain=vec3(.865);
          diffuseColor.rgb*=mix(vec3(1.),gain,agneseEvening);
        }`)
    }
  }
  return time
}

// Each bracket carries a downward-facing light. Only these four fixtures
// have a visible glow in the wide photograph. At width 960 their white
// cores extend about four pixels. The outer falloff was sampled to 24 px.
// Use one transparent draw with depth testing so columns can occlude them.
export function addFloodlights(room,time,bases){
  const geometry=new T.BufferGeometry(),vertices=[],offsets=[],indices=[]
  for(const p of bases){
    const first=vertices.length/3
    for(const [u,v]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      vertices.push(...p);offsets.push(u,v)
    }
    for(const j of [0,1,2,0,2,3])indices.push(first+j)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(offsets,2))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{evening:time},
    vertexShader:`
      varying vec2 radial; varying float facing;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 ray=position-cameraPosition;
        facing=smoothstep(.04,.69,ray.y/length(ray));
        p.xy+=uv*1.093; radial=uv*31.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 radial; varying float facing;
      uniform float evening;
      void main(){
        float d=dot(radial,radial);
        vec3 hue=vec3(1.,.873,.552);
        vec3 core=vec3(.87,.85,.79)*exp(-.087*d);
        vec3 glow=hue*(.665*exp(-.0116*d)+.199*exp(-.0049*d));
        gl_FragColor=vec4((core+glow)*facing*evening,1.);
      }`,
  })
  const light=new T.Mesh(geometry,material)
  light.name='穹隅下的四盏射灯';light.frustumCulled=false;light.visible=false
  room.group.add(light)
  const {update,dispose}=room
  room.update=(t,n=0,camera)=>{
    time.value=n
    light.visible=n>.001
    update(t,n,camera)
  }
  room.dispose=()=>{
    geometry.dispose()
    material.dispose()
    dispose()
  }
}
