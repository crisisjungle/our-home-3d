// High relief on the pitched cover, V02. The view-dependent foreshortening
// comes from the mesh itself. No archival photograph is shipped with it.
import * as T from 'three'
import {reliefShadows,penumbra} from './ottone-shadow.js'
import samples from './ottone.bin'
import {sites} from './register.js'
import {lidSection,viscontiUV,supports} from './visconti.js'

export function installOttone(group,materials){
  const {back,ridge,eave,front,width,x:mid}=lidSection
  const {x:x0,z:z0,dx,oz}=sites.find(s=>s.n===2)
  const run=front-back,fall=ridge-eave,len=Math.hypot(run,fall)
  const a=run/len,b=fall/len
  const bytes=new DataView(samples.buffer,samples.byteOffset,samples.length)
  const n=bytes.getUint16(4,true),faces=bytes.getUint16(6,true)
  if(bytes.getUint32(0)!==0x56303241||samples.length!==8+10*n+6*faces)
    throw Error('Milan V02 · incompatible lid measurements')
  const g=new T.BufferGeometry(),xyz=new Float32Array(n*3),uv=new Float32Array(n*2)
  const rgb=new Float32Array(n*3),normals=new Float32Array(n*3)
  let i=8
  for(let j=0;j<n;j++,i+=10){
    const u=bytes.getUint16(i,true)/1024,v=bytes.getUint16(i+2,true)/208
    const relief=bytes.getUint16(i+4,true)/1e6
    const across=bytes.getInt8(i+6)/126,along=bytes.getInt8(i+7)/126
    const up=Math.sqrt(Math.max(0,1-across**2-along**2))
    const gain=2.16*Math.pow(bytes.getUint8(i+8)/163,2.57)
    const [U,V]=viscontiUV('breccia',Math.abs(2*u-1),v)
    xyz[3*j]=x0+dx*(mid+width*(u-.5))
    xyz[3*j+1]=ridge-v*fall+a*relief
    xyz[3*j+2]=z0+oz*(back+v*run+b*relief)
    normals[3*j]=dx*across
    normals[3*j+1]=a*up-b*along
    normals[3*j+2]=oz*(b*up+a*along)
    uv[2*j]=U
    uv[2*j+1]=V
    rgb[j*3]=gain*.87
    rgb[j*3+1]=gain*.922
    rgb[j*3+2]=gain*1.02
  }
  const index=new Uint16Array(faces*3)
  for(let j=0;j<faces*3;j++)index[j]=bytes.getUint16(i+2*j,true)
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(new T.BufferAttribute(index,1))
  const base=materials.visconti.clone()
  base.emissive.set(0x3d302a)
  const mesh=new T.Mesh(g,base)
  mesh.name='南侧廊 · 红石棺斜盖'
  group.add(mesh)
  return fillLights(materials,group,base)
}

// The hard glints on 6926 and 3303 look like near-axis light. The
// exposure and positions are estimates, not recorded flash settings.
// Keep the case, capitals and base in ambient light during free flight.
function fillLights(mats,group,relief){
  const [east,west]=supports
  const [u,v]=viscontiUV('breccia',.025,.045),[s,t]=viscontiUV('breccia',.975,.955)
  const swatch=[u,v,s-u,t-v].join(',')
  const axis=pt=>'vec2('+pt[0]+','+pt[1]+')'
  const mode={value:0},stone={value:null}
  // The lid is a separate material without the aisle's compiled
  // illumination. Give it the same receiver coordinates.
  relief.customProgramCacheKey=()=>'V02-lid'
  relief.onBeforeCompile=shader=>{
    shader.uniforms.v02Lamp=mode
    shader.uniforms.v02Stone=stone
    shader.vertexShader='varying vec3 vLid;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      'vLid=vec3(16.-position.x,position.y,28.8-position.z);\n#include <project_vertex>')
    shader.fragmentShader='varying vec3 vLid; uniform float v02Lamp;\n'+penumbra+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(v02Lamp>.5&&v02Lamp<2.5){
        outgoingLight*=1.-.748*occluded(vLid);
      }
      #include <opaque_fragment>`)
  }
  for(const name of ['visconti','stone','lowerWall','ashlar']){
    const material=mats[name]
    const previous=material.onBeforeCompile
    const tag=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>tag+'-V02'
    material.onBeforeCompile=(shader,renderer)=>{
      previous.call(material,shader,renderer)
      shader.uniforms.v02Lamp=mode
      shader.uniforms.v02Stone=stone
      shader.fragmentShader='uniform float v02Lamp;\n'+penumbra+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        if(church.z>27.27&&abs(church.x-16.)<3.87&&church.y<9.9){
          vec3 delta=cameraPosition-church;
          vec3 vEye=normalize(delta);
          vec3 hv=normalize(inverseTransformDirection(normal,viewMatrix));
          float x=16.-church.x;
          float y=church.y;
          float depth=28.8-church.z;
          ${name==='visconti'?`
            if(y>.157&&y<2.716){
              // Polished cylinder. Evaluate the highlight around the
              // axis so a glint can travel across facet boundaries.
              vec2 off=vec2(x,depth)-(x<0.?${axis(east)}:${axis(west)});
              vec2 view=normalize(-delta.xz);
              vec2 shaft=normalize(off);
              float direct=max(0.,dot(view,shaft));
              vec2 beam=normalize(view+vec2(-.77,.975));
              float gleam=max(0.,dot(beam,shaft));
              float broad=exp(-2.2*(y-1.537)*(y-1.537));
              float glare=pow(direct,166.)*(.012+1.66*pow(broad,4.1))+
                pow(direct,19.)*(.011+.147*broad);
              float gloss=pow(gleam,95.)*.037;
              outgoingLight+=vec3(1.,.91,.81)*(gloss+(v02Lamp==1.?glare:0.));
            }
            if(y>4.069&&y<4.7&&depth>.63){
              float hood=smoothstep(.954,1.067,abs(x-.04));
              float closeBy=1.-smoothstep(2.1,5.3,length(delta));
              if(v02Lamp<.5&&hood>0.&&closeBy>0.){
                // Read the grain of the inscription's blank border at
                // its own scale. Reflect the tile at the seams and turn
                // it round the flanks to keep the cuts free of streaks.
                vec3 axis=hv*hv;
                vec3 q=abs(fract(church*vec3(1.44,5.87,1.44))*2.-1.);
                vec4 band=vec4(${swatch});
                float bx=texture2D(map,band.xy+band.zw*q.zy).r;
                float by=texture2D(map,band.xy+band.zw*q.xz).r;
                float bz=texture2D(map,band.xy+band.zw*q.xy).r;
                float grain=clamp(dot(axis,vec3(bx,by,bz))-.192,-.047,.051);
                vec3 key=normalize(vec3(.64,.67,-.51));
                float direct=dot(hv,key);
                float up=clamp(.49+.4*direct+.19*hv.y,.0,1.);
                float fresnel=pow(1.-clamp(dot(vEye,hv),0.,1.),3.);
                vec3 halfVector=normalize(key+vEye);
                float glint=pow(max(0.,dot(hv,halfVector)),21.);
                float profile=smoothstep(1.262,1.294,x)*smoothstep(4.427,4.47,y);
                vec3 base=mix(outgoingLight,vec3(.098,.047,.03),.45-.43*profile);
                base*=.364+1.19*up+grain*6.4;
                base+=vec3(.132,.092,.075)*(glint+.28*fresnel);
                outgoingLight=mix(outgoingLight,base,hood*closeBy);
              }else outgoingLight*=1.-.22*hood;
              outgoingLight+=vec3(.05,.036,.022)*pow(max(0.,dot(hv,
                normalize(vEye+normalize(vec3(-.51,.52,-.97))))),42.);
            }
          `:` `}
          if(v02Lamp>.5){
            float d2=max(dot(delta,delta),1.);
            float nv=clamp(dot(hv,vEye),0.,1.);
            float spot=pow(max(normalize(vViewPosition).z,0.),8.);
            float focal=1.-smoothstep(2.89,3.87,abs(x));
            ${name==='visconti'?`
              float flank=smoothstep(.09,.35,depth);
              if(v02Lamp==1.){
                float upper=smoothstep(3.78,4.105,y);
                float face=smoothstep(3.114,3.19,y)*flank;
                outgoingLight*=mix(vec3(.893,.922,.97),vec3(.65,.71,.775),face);
                outgoingLight*=mix(vec3(1.),vec3(.663,.773,.805),upper*flank);
                outgoingLight+=diffuseColor.rgb*nv*spot*1.48/d2;
                float left=1.-smoothstep(-1.275,-.65,x);
                outgoingLight*=1.+upper*flank*(-.247+.633*left);
                outgoingLight+=vec3(.042,.023,.014)*(1.-smoothstep(.17,.315,y))+
                  vec3(.192,.148,.123)*pow(nv,33.)*(1.-smoothstep(.266,.341,y));
              }else if(v02Lamp==2.){
                float centre=exp(-1.18*(x-.087)*(x-.087)-.77*(y-3.53)*(y-3.53));
                float ends=smoothstep(3.875,4.286,y)*flank;
                outgoingLight*=vec3(1.03,1.12,1.17)+vec3(.21,.27,.282)*centre;
                outgoingLight+=diffuseColor.rgb*nv*spot*(1.92+2.86*ends)/d2;
                outgoingLight+=vec3(.151,.098,.061)*centre*pow(nv,28.)+
                  vec3(.088,.063,.043)*pow(nv,8.)*ends;
                if(y>4.097&&depth>.63)outgoingLight=mix(outgoingLight,
                  vec3(.171,.093,.042),.287*smoothstep(1.,1.13,abs(x-.04)));
              }else{
                float carving=smoothstep(3.114,3.2,y);
                outgoingLight*=mix(vec3(1.31,1.433,1.55),vec3(.77,.815,.84),carving);
              }
            `:`
              float high=smoothstep(2.6,5.12,y);
              float shadow=(v02Lamp==2.)?.696:.189;
              outgoingLight*=mix(vec3(1.),vec3(.334,.396,.358),
                (shadow+(.99-shadow)*high)*focal);
              float jamb=smoothstep(4.6,5.31,y)*(1.-smoothstep(1.97,2.21,abs(x)));
              outgoingLight+=jamb*vec3(.008,.008,.007);
              if(v02Lamp==2.)outgoingLight*=1.-.78*smoothstep(4.56,5.44,y)*
                smoothstep(1.96,2.38,abs(x))*focal;
            `}
            if(v02Lamp<2.5&&y>4.035&&y<6.25){
              float contact=occluded(vec3(x,y,depth));
              outgoingLight*=1.-mix(.55,.92,1.-smoothstep(.29,.91,depth))*contact;
            }
          }
        }
        #include <opaque_fragment>
      `)
    }
  }
  return camera=>{
    const key=camera?.userData.proofKey
    mode.value=key==='south2'?1:key==='ottone3303'?2:key==='ottone6927'?3:0
    if(!stone.value&&mode.value>0&&mode.value<3)stone.value=reliefShadows(group,mats.visconti)
    if(mode.value===1)mats.lowGlass2.color.setScalar(1.12*11.8)
    if(mode.value===2)mats.lowGlass2.color.setScalar(1.12*.824)
  }
}
