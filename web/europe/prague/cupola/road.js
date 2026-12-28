// Terrain-clipped surface courses along the south side of the church.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import street from './street.bin'
import markings from './markings.webp'
import stones from './stones.webp'
import mosaic from './walk.json'
import band from './walk.webp'
import cubes from '../mala/pale.webp'
import kerb from '../mostecka/kerb.webp'
import checker from '../mala/checker.webp'

export async function square(group,state){
  const loader=new T.TextureLoader()
  const all=await Promise.all([stones,kerb,cubes,checker,band,markings].map(async (src,j)=>{
    const m=await loader.loadAsync(src)
    if(j<5)m.wrapT=m.wrapS=T.RepeatWrapping
    if(j<4)m.colorSpace=T.SRGBColorSpace
    m.flipY=false
    m.anisotropy=8
    return m
  }))
  const data=unzlibSync(street)
  let n=0
  for(const [j,name] of ['row','rims','lozenge','border'].entries()){
    const bytes=data.byteOffset+n
    const num=new DataView(data.buffer,bytes).getUint32(0,true)*3
    const p=new Float32Array(data.buffer,bytes+4,num*3)
    const uv=new Float32Array(num*2)
    n+=4+p.byteLength
    for(let i=0;i<num;i++){
      const x=p[3*i]+600,z=p[3*i+2]+140
      const s=x+.081*z,t=z-.081*x
      const u=[s/1.813,s/3.23,s/.74,s/.627]
      const v=[t/.857,(t*.978+p[i*3+1]*.831)/.221,t/.74,t/.627]
      uv[i*2]=u[j]
      uv[i*2+1]=v[j]
      if(j===2){
        const [A,B]=mosaic.inverse,dx=p[3*i]-mosaic.origin[0],dz=p[3*i+2]-mosaic.origin[1]
        const a=A[0]*dx+B[0]*dz,b=A[1]*dx+B[1]*dz
        uv[i*2]=(a+b)*14/12
        uv[i*2+1]=(b-a)*14/12
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({map:all[j],side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-2.2})
    m.customProgramCacheKey=()=>'belfry-court-'+name
    m.onBeforeCompile=q=>{
      q.uniforms.uBlue=state.night
      q.uniforms.courtField={value:j===0?all[5]:all[4]}
      q.vertexShader='varying vec2 courtXZ;\n'+q.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncourtXZ=position.xz;')
      q.fragmentShader='varying vec2 courtXZ; uniform float uBlue; uniform sampler2D courtField;\n'+q.fragmentShader
        .replace('#include <map_fragment>',`
          #include <map_fragment>
          vec2 q=courtXZ+vec2(600.,140.);
          ${j===0?`
            vec2 lookup=((courtXZ+vec2(634.,193.))*40.-vec2(214.5,1895.5))/vec2(3225.,624.);
            float line=texture2D(courtField,lookup).r;
            float l=texture2D(map,vec2(vMapUv.x*1.841+.318,vMapUv.y*2.011)).g;
            float t=texture2D(map,vec2(vMapUv.y*1.14+.371,vMapUv.x*.732)).r;
            diffuseColor.rgb*=vec3(.806,.815,.823)*clamp(.467+2.35*l+.442*t,.644,1.42);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.856,.855,.782)*(.757+.96*l),.912*line);
          `:j===2?`
            // Dark centres of the two staggered rows. Resolve in metres
            // so the pattern stays attached to the survey across facets.
            vec2 lattice=mat2(${mosaic.inverse.flat().join(',')})*
                 (courtXZ-vec2(${mosaic.origin.join(',')}));
            vec2 stone=vec2(lattice.x+lattice.y,lattice.y-lattice.x);
            vec2 cell=(floor(stone*14.)+.5)/14.;
            vec2 centre=vec2(cell.x-cell.y,cell.x+cell.y)*.5;
            float nearStone=1.-smoothstep(.006,.031,fwidth(lattice.x)+fwidth(lattice.y));
            vec2 loc=mix(lattice,centre,.783*nearStone);
            float ink=texture2D(courtField,loc+.5).r;
            float reach=courtXZ.y+145.5625;
            vec3 seams=courtXZ.xxx-vec3(${mosaic.lines.map(a=>a[0]).join(',')})
                       -reach*vec3(${mosaic.lines.map(a=>a[1]).join(',')});
            float feather=clamp(fwidth(courtXZ.x),.007,.235);
            float transverse=min(min(abs(seams.x),abs(seams.y)),abs(seams.z));
            float stripe=1.-smoothstep(.118-feather,.138+feather,transverse);
            float margin=1.-smoothstep(.901,.982,lattice.y);
            float square=smoothstep(.329,.65,ink);
            float field=mix(1.,square,margin);
            field=mix(field,0.,smoothstep(-.057,.023,seams.x));
            vec3 tone=mix(vec3(.157,.146,.135),vec3(.929,.901,.886),max(stripe,field));
            diffuseColor.rgb*=tone;
          `:j===1?'diffuseColor.rgb*=.702;':'diffuseColor.rgb*=.821;'}
        `).replace('#include <opaque_fragment>',`
          vec2 fp=courtXZ+vec2(590.,143.);
          float north=fp.y-.029*fp.x;
          float falloff=smoothstep(-3.31,-.44,north);
          float nightGlow=exp(-.038*north*north);
          float shade=mix(.68,1.,falloff);
          outgoingLight=shade*mix(.737*outgoingLight+.231*diffuseColor.rgb,
            .531*outgoingLight+vec3(.287,.157,.057)*nightGlow*diffuseColor.rgb,uBlue);
          #include <opaque_fragment>
        `)
    }
    const o=new T.Mesh(g,m)
    o.receiveShadow=true
    o.name='Mikuláš · chodník · '+name
    o.renderOrder=2
    group.add(o)
  }
  if(n!==data.byteLength)throw Error('Damaged south pavement')
  return ()=>all.forEach(t=>t.dispose())
}
