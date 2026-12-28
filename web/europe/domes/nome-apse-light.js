// A warm exposure of the high altar. Mattis 005/006 are the daylight
// controls. Fczarnowski fc05 shows a much stronger light on the left,
// a dim altar cloth and lit tapers. Its time of day is unknown. Interpolate
// towards that state as the city darkens, without changing the artwork.
import * as T from 'three'

// Share the six actual wick positions with the brass mounts. Keeping
// the glow in a single depth-tested draw lets the colonnettes occlude it.
function tapersAt(centres,strength){
  const geo=new T.BufferGeometry(),pos=[],uv=[],ids=[]
  for(const centre of centres){
    const i=pos.length/3
    for(const pair of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(...centre)
      uv.push(...pair)
    }
    ids.push(i,i+1,i+2,i,i+2,i+3)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ids)
  const mat=new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    uniforms:{uLit:strength},
    vertexShader:`
      varying vec2 halo;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=uv*.137;
        p.z+=.027;
        halo=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 halo;
      uniform float uLit;
      void main(){
        float d=dot(halo,halo);
        vec3 hot=vec3(1.,.91,.81)*exp(-15.*d);
        vec3 gold=vec3(1.,.53,.24)*(.32*exp(-4.7*d)+.05*exp(-2.9*d));
        gl_FragColor=vec4((hot+gold)*uLit,1.);
      }`,
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='主祭坛前排的六支烛灯'
  mesh.frustumCulled=false
  mesh.visible=false
  return mesh
}

// A source at the centre of one of the three west drum windows. The
// half-size of each pane (2.407 x 5.327 m, roman-drums.js) determines the
// penumbra. The two arches clip the same source at different distances.
const daylight=`
float apseGate(vec3 p,vec3 toWindow,vec4 arch){
  float t=clamp((arch.x-p.x)/toWindow.x,0.,1.);
  vec2 crossSection=p.zy+t*toWindow.zy;
  vec2 spread=vec2(.022)+t*vec2(1.2035,2.6635);
  float r=abs(crossSection.x);
  float y=arch.z+arch.w*sqrt(max(0.,1.-r*r/(arch.y*arch.y)));
  float side=smoothstep(-spread.x,spread.x,arch.y-r);
  return side*smoothstep(-spread.y,spread.y,y-crossSection.y);
}
float apseWindow(vec3 p,vec3 axis,vec3 source){
  vec3 ray=source-p;
  float mouth=apseGate(p,ray,vec4(19.64,2.52,9.12,2.18));
  float inner=apseGate(p,ray,vec4(22.772,2.12,7.407,2.047));
  // There is no secondary arch in front of the nave or the vestibule.
  float transmission=mix(1.,mouth,smoothstep(19.64,19.97,p.x))
    *mix(1.,inner,smoothstep(22.772,22.99,p.x));
  float incidence=abs(dot(axis,normalize(ray)));
  return transmission*(.34+.66*incidence)*clamp(426./dot(ray,ray),.45,1.18);
}
`

export function apseLighting(room,tapers){
  const strength={value:0}
  const seen=new Set()
  for(const mesh of room.group.children){
    const m=mesh.material
    if(!m||seen.has(m)||!m.isMeshBasicMaterial)continue
    const dedicated=m.name.endsWith(' · nomeApse')
    if(!dedicated&&!m.name.endsWith(' · atlasNomeInside'))continue
    seen.add(m)
    m.customProgramCacheKey=()=>dedicated?'nome.gilt':'nome.chancel'
    m.onBeforeCompile=shader=>{
      shader.uniforms.uNomeLight=strength
      const coords='varying vec3 vNomePosition; varying vec3 vNomeAxis;\n'
      shader.vertexShader=coords+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nvNomePosition=position; vNomeAxis=normal;')
      shader.fragmentShader=coords+daylight+'uniform float uNomeLight;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
          #include <color_fragment>
          vec3 p=vNomePosition;
          float local=smoothstep(19.67,20.74,p.x)*(1.-smoothstep(2.47,2.93,abs(p.z)));
          float radius=abs(p.z);
          if(p.x>18.41&&radius<4.42&&p.y<13.23){
            float flank=smoothstep(18.41,19.31,p.x)*(1.-smoothstep(4.,4.42,radius));
            float archFoot=1.-smoothstep(19.81,21.12,p.x);
            // The giant pink shafts are in front of the smaller green
            // order. Light reflected from the marble pavement is cooler.
            vec3 stone=mix(vec3(1.),vec3(.934,1.006,1.107),archFoot*flank);
            if(local>.001&&uNomeLight<1.){
              float sun=.44*apseWindow(p,vNomeAxis,vec3(4.86,19.024,0.))
                +.29*apseWindow(p,vNomeAxis,vec3(7.071,19.024,-5.523))
                +.27*apseWindow(p,vNomeAxis,vec3(7.071,19.024,5.523));
              // The canopy, the two ledges and the gilded rays screen
              // the upper relief. The open front is brightest beneath it.
              float screen=smoothstep(4.71,6.38,p.y)*(1.-smoothstep(7.12,7.79,p.y));
              float edge=smoothstep(1.74,2.32,radius);
              float ledge=smoothstep(5.44,6.78,p.y)*(1.-smoothstep(6.86,7.37,p.y));
              float returnShade=1.-edge*(.236+.29*ledge);
              float penumbra=(1.-.665*screen)*(1.-smoothstep(6.1,7.3,p.y));
              float diffuse=penumbra*sun;
              vec3 sky=mix(vec3(1.),vec3(.989,1.,1.044),penumbra)
                +vec3(.334,.318,.315)*diffuse;
              stone*=mix(vec3(1.),returnShade*sky,local);
            }
            // At night fc05 shows deep blue shade on the entrance piers,
            // low light on the marble behind the candelabra and an
            // isolated pool of light on the left side of the conch.
            float lamps=smoothstep(1.39,2.595,radius)*(1.-smoothstep(6.86,7.57,p.y));
            vec3 dim=mix(vec3(1.),vec3(.714,.568,.476),lamps);
            float nearPier=max(archFoot,1.-smoothstep(19.87,21.47,p.x));
            dim=mix(dim,vec3(.081,.083,.144),nearPier);
            float dark=smoothstep(.002,.47,p.y)*(1.-smoothstep(12.56,13.23,p.y));
            diffuseColor.rgb*=mix(stone,mix(vec3(1.),dim,flank*dark),uNomeLight);
          }
          // The pale west arch also returns daylight to the vault.
          // The small ambient floor keeps the deep recess legible when
          // all six lamps are off. There is no camera-dependent exposure.
          float bounce=smoothstep(6.92,7.73,p.y)*(1.-smoothstep(9.,9.7,p.y));
          float power=local*mix(.014*bounce,1.,uNomeLight);
          if(power>.0001){
            vec3 gain=vec3(1.);
            float side=1.-smoothstep(-1.86,1.42,p.z);
            float mantle=smoothstep(6.89,7.91,p.y)*(1.-smoothstep(9.88,10.71,p.y));
            float wide=1.-smoothstep(.78,1.65,abs(p.z));
            float aisle=smoothstep(21.78,22.66,p.x);
            float capital=1.-smoothstep(6.54,7.04,p.y);
            float cloth=1.-smoothstep(1.68,2.06,p.y);
            float icon=(1.-smoothstep(.37,.61,abs(p.z)))
              *(1.-smoothstep(.54,.92,abs(p.y-4.13)));
            gain=mix(vec3(.78,.53,.45),vec3(.872,.613,.546),capital);
            gain=mix(gain,vec3(.947,.663,.591),wide*capital);
            gain=mix(gain,vec3(1.996,1.403,1.7),icon);
            gain=mix(gain,vec3(.095,.065,.094),cloth);
            vec3 lit=mix(vec3(7.49,5.15,4.98),vec3(8.92,6.23,5.44),side);
            float axial=exp(-p.z*p.z*2.3);
            lit+=vec3(1.94,1.16,.92)*axial;
            lit+=vec3(6.9,4.2,3.1)*exp(-pow(abs(p.z+1.21)*2.84,2.));
            lit*=mix(vec3(1.),vec3(.67,.64,.62),smoothstep(1.36,1.94,-p.z));
            // fc05 shows a pool of warm uplight from the left impost,
            // strongest below the first rosette. The right is in shade.
            vec2 delta=(p.zy-vec2(-1.77,7.658))*vec2(1.48,1.625);
            float upward=exp(-dot(delta,delta));
            lit*=vec3(1.)+vec3(2.94,3.12,3.51)*upward;
            // The plaster behind the crown receives most of the reflected
            // light. The polished metal retains some unlit facets.
            float crown=(1.-smoothstep(7.99,8.51,p.y))*wide;
            lit=mix(lit,mix(vec3(1.59,.98,.87),vec3(3.14,1.74,1.73),side),crown);
            float gleam=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
            lit=mix(lit,vec3(1.12,.91,.83),smoothstep(.028,.304,gleam));
            gain=mix(gain,lit,max(mantle,upward*smoothstep(7.30,7.545,p.y))*aisle);
            gain=mix(gain,vec3(1.62,1.05,.81),smoothstep(9.87,10.72,p.y));
            diffuseColor.rgb*=mix(vec3(1.),gain,power);
          }`)
    }
  }
  const light=tapersAt(tapers,strength)
  room.group.add(light)
  const {update,dispose}=room
  room.dispose=()=>{
    light.geometry.dispose()
    light.material.dispose()
    dispose()
  }
  room.update=(t,n=0,camera)=>{
    light.visible=n>.001
    strength.value=n
    update(t,n,camera)
  }
}
