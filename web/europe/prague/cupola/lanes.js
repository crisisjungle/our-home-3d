// City kerbs and paving beneath the three outward walls of 75652.
// Coordinate axes are those of the public terrain, metres, z south.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import grade from './lane_grade.json'
import data from './lanes.bin'
import cover from './cover.webp'
import fan from './fan.webp'
import inset from './inset.webp'
import woven from './woven.webp'
import refuge from './refuge.webp'
import kerb from '../mostecka/kerb.webp'
import pale from '../mala/pale.webp'
import cobble from '../mala/setts.webp'
import court from './court.webp'

export function streetLevels(meshes){
  const p=meshes.terrain.position
  const n=grade.map(()=>0)
  for(let i=0;i<p.length;i+=3){
    if(p[i]<-643||p[i]>-638||p[i+2]<-184||p[i+2]>-130)continue
    for(let j=0;j<grade.length;j++){
      const [x,z,y,h]=grade[j]
      if(p[i]===Math.fround(x)&&p[i+2]===Math.fround(z)&&p[i+1]===Math.fround(y)){
        p[i+1]=h
        n[j]++
      }
    }
  }
  // Four shared points occur in 3 / 4 / 5 / 4 terrain facets. All
  // occurrences must agree or the collision plane splits at the kerb.
  const copies=[1,1,1,1,1,1,1,3,4,5,4]
  if(n.length!==copies.length||n.some((v,i)=>v!==copies[i]))throw Error('Recheck the street levels in Malá Strana '+n)
  meshes.terrain.geometry.attributes.position.needsUpdate=true
}

export const sheetNames=['road','pavement','walk','court','rims','inlay','thread']
export function laneMesh(bytes=data){
  const raw=unzlibSync(bytes)
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  let n=0
  const pieces=sheetNames.map((key,k)=>{
    const count=view.getUint32(n,true)*3
    const p=new Float32Array(raw.buffer,raw.byteOffset+n+4,count*3)
    const uv=new Float32Array(count*2)
    n+=4+p.byteLength
    for(let j=0;j<count;j++){
      const x=p[3*j],y=p[3*j+1],z=p[3*j+2]
      const u=x+640+.014*(z+204),v=z+204-.014*(x+640)
      let s,t
      if(k===0){
        // Align the physical grain with the diagonal fan in Q30.
        s=((z+235)*50-132)/140
        t=((x+671)*50-139)/114
      }else if(k===4){
        s=(u+v*.971)/3.73
        t=(u*.718-v*.728+y*.667)/.311
      }else if(k===1||k===3||k===5){
        s=-(z+191.242-.01334*(x+558.979))/.55
        t=(x+558.979+.01334*(z+191.242))/1.583
      }else{
        s=u/.627
        t=v/.627
      }
      uv[j*2]=s;uv[j*2+1]=t
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(p,3))
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    geo.computeVertexNormals()
    return {key,geo}
  })
  if(n!==raw.length)throw Error('Truncated western street')
  return pieces
}

const effects={
  road:`
    vec2 lid=(vec2(q.y,q.x)-vec2(161.,266.))/53.;
    vec2 p=courtXZ+vec2(665.12632,231.20704);
    float d=length(p);
    float aa=clamp(fwidth(d),.002,.088);
    float rough=texture2D(hood,lid).r;
    vec3 iron=vec3(.063,.057,.051)+rough*.43;
    // Q30's double rim and its transverse divider. Retain the measured
    // bearing of the latter, independently of the paving UV direction.
    float rim=min(abs(d-.33719),abs(d-.24489));
    float slot=abs(dot(p,vec2(-.24937,.96841)));
    float metal=min(rim,slot+max(0.,d-.304));
    float line0=1.-smoothstep(.006,.017+aa,metal);
    float shadow=1.-smoothstep(.019,.039+aa,metal);
    iron=iron*(1.-.471*shadow)+vec3(.237,.212,.179)*line0*(.621+rough*2.92);
    iron=mix(iron,texture2D(hood,lid).rgb,.311);
    float grain=texture2D(localRock,q.xy*vec2(.0091,.0112)).r;
    vec3 slab=mix(diffuseColor.rgb,texture2D(map,vMapUv.yx*vec2(.839,.961)+vec2(.37,.92)).rgb,.245);
    slab*=clamp(.661+grain*2.51,.62,1.63);
    slab=mix(slab,iron,1.-smoothstep(.362,.384+aa,d));
    vec2 paintUV=px/vec2(1840.,3590.);
    float line=texture2D(detail,paintUV).r;
    // Keep the western paint atlas inside its actual geographic limits.
    if(px.y>=3589.||px.x>=1839.||px.x<0.)line=0.;
    // Seven surviving dashes south of the church (IPR 2023, 40 px/m).
    vec2 strip=(courtXZ+vec2(675.,149.))*40.;
    if(strip.y>412.&&strip.y<492.&&strip.x>1490.&&strip.x<1794.){
      vec2 q=strip-vec2(1521.,465.);
      float dx=abs(mod(q.x+19.4,38.8)-19.4);
      float dz=abs(q.y+.066*q.x);
      line=max(line,(1.-smoothstep(8.,13.,dx))*(1.-smoothstep(2.,6.,dz))*smoothstep(.1,.76,slab.r+.307));
    }
    float bus=float(px.x<848.&&px.y>959.&&px.y<1120.);
    vec3 chalk=mix(vec3(.764,.751,.664),vec3(.872,.599,.154),bus);
    diffuseColor.rgb=mix(slab*vec3(.81,.799,.785),chalk*(.574+slab.r*1.82),line*.886);
  `,
  pavement:`
    float f=texture2D(localRock,vMapUv.yx*.641).r;
    diffuseColor.rgb*=vec3(.807,.933,1.036)*(.648+.968*f);
  `,
  walk:`
    vec2 a=px-vec2(2077.,1380.);
    vec2 uv=vec2(a.x-.010*a.y,a.y+.014*a.x)/vec2(102.5,257.);
    float l=texture2D(detail,uv).r;
    // A second, offset reading of the same two diamonds reduces local
    // aliasing along the high-contrast light return.
    l=mix(l,texture2D(detail,uv+vec2(.5,.4)).r,.24);
    float soil=texture2D(localRock,vMapUv*.163).r;
    vec3 band=mix(vec3(.196,.188,.187),vec3(.917,.925,.896),smoothstep(.125,.875,l));
    diffuseColor.rgb*=band*(.653+soil*.71);
  `,
  court:`
    float chip=texture2D(localRock,vMapUv.yx*1.16).r;
    float b=texture2D(map,vMapUv.yx*.927+vec2(.367,.668)).r;
    diffuseColor.rgb=vec3(.876,.981,1.063)*(.83*diffuseColor.rgb+.17*b)*(.736+chip*.89);
  `,
  rims:'diffuseColor.rgb*=.674;',
  inlay:`
    vec2 pos=(px-vec2(1223.5,1816.5))/vec2(334.,254.);
    float line=texture2D(detail,pos).r;
    diffuseColor.rgb*=mix(vec3(.173,.203,.251),vec3(2.68,2.557,2.372),smoothstep(.188,.794,line));
  `,
  thread:'diffuseColor.rgb*=vec3(1.098,1.027,.942);'
}

export async function lanes(group,state){
  const loader=new T.TextureLoader()
  const sources=[fan,cover,refuge,woven,inset,kerb,pale,cobble,court]
  const images=await Promise.all(sources.map(async (src,i)=>{
    const map=await loader.loadAsync(src)
    map.flipY=false
    if(i<2||i>=5)map.colorSpace=T.SRGBColorSpace
    if(i===0||i===8)map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    if(i===3||i>=5&&i<8)map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=8
    return map
  }))
  const parts=laneMesh()
  for(const [i,{key,geo}] of parts.entries()){
    const mat=new T.MeshLambertMaterial({map:images[[0,8,6,8,5,8,6][i]],side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-1.02,polygonOffsetUnits:-1.32})
    mat.customProgramCacheKey=()=>'professed-court-'+key
    mat.onBeforeCompile=q=>{
      q.uniforms.uNight=state.night
      q.uniforms.hood={value:images[1]}
      q.uniforms.detail={value:images[i===0?2:i===2?3:4]}
      q.uniforms.localRock={value:images[i===0?7:6]}
      q.vertexShader='varying vec2 courtXZ;\n'+q.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncourtXZ=position.xz;')
      q.fragmentShader=`varying vec2 courtXZ;
        uniform float uNight;
        uniform sampler2D hood,detail,localRock;
      `+q.fragmentShader
      q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 px=(courtXZ+vec2(682.,242.))*40.+.5;
        vec2 q=(courtXZ+vec2(671.,235.))*50.;
        ${effects[key]}
      `).replace('#include <opaque_fragment>',`
        vec2 loc=courtXZ+vec2(593.3,204.);
        vec2 fd=abs(loc)-vec2(32.6,22.7);
        fd.x+=loc.x>0.?-.014*loc.y:.015*loc.y;
        fd.y+=loc.x<0.?-1.35:.035*loc.x;
        float dt=length(max(vec2(0.),fd));
        float shade=mix(.49,1.,smoothstep(0.,1.11,dt));
        vec2 dx=courtXZ+vec2(647.16,199.91);
        shade*=mix(.521,1.,smoothstep(3.52,5.011,length(dx)));
        if(abs(dx.x)<5.81 && abs(dx.y)<31.73){
          float pin=min(min(distance(dx,vec2(-2.357,5.192)),distance(dx,vec2(2.006,5.358))),
            min(distance(dx,vec2(4.882,.248)),distance(dx,vec2(2.595,-4.552))));
          pin=min(pin,min(distance(dx,vec2(-2.221,-4.77)),distance(dx,vec2(-4.911,-.134))));
          pin=min(pin,min(distance(dx,vec2(.403,30.721)),distance(dx,vec2(.044,-12.894)))*.736);
          shade*=.31+.69*smoothstep(.123,.51,pin);
        }
        vec2 arc=courtXZ+vec2(560.53,188.82);
        shade*=1.-.38*(1.-smoothstep(.55,3.1,abs(arc.y)))*(1.-smoothstep(-.1,1.2,arc.x));
        float warmth=exp(-.061*dt*dt);
        outgoingLight=shade*mix(.718*outgoingLight+.168*diffuseColor.rgb,
          .632*outgoingLight+vec3(.248,.116,.048)*warmth*diffuseColor.rgb,uNight);
        #include <opaque_fragment>
      `)
    }
    const piece=new T.Mesh(geo,mat)
    piece.receiveShadow=true
    piece.name='Malostranské náměstí · '+key
    piece.renderOrder=2
    group.add(piece)
  }
  return ()=>images.forEach(m=>m.dispose())
}
