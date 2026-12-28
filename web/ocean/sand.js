import * as T from 'three'
import {seafloor} from './shelf.js'

const {floor,abs,min,max,round,imul}=Math

// Wet carbonate sand breaks up into ochre rubble on steep slopes. In the
// dark, volcanic crusts give way to fine sediment on the abyssal plain.
// A world-locked grain field keeps the surface still as the mesh refines.
function groundMaterial(origin){
  const mat=new T.MeshPhongMaterial({specular:0x121a1c,shininess:14})
  mat.customProgramCacheKey=()=>'shelf-silt-v1'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.bedOrigin={value:origin}
    const shared='varying vec3 mud;uniform vec3 bedOrigin;varying float contact;\n'
    shader.vertexShader=shared+'attribute float shade;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        mud=position;contact=shade;
      `)
    shader.fragmentShader=shared+`
      float flecks(vec2 p){
        p=mod(p,512.);
        vec3 q=fract(vec3(p.xyx)*vec3(.1137,.1373,.1031));
        q+=dot(q,q.yzx+17.3);return fract((q.x+q.y)*q.z);
      }
      float grain(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(flecks(i),flecks(i+vec2(1.,0.)),f.x),
          mix(flecks(i+vec2(0.,1.)),flecks(i+1.),f.x),f.y);
      }
      // Sample both sides of the cliff. A planar sand projection can
      // collapse to a single line when its axis grazes a steep surface.
      float flank(vec2 p,vec2 base,float scale){
        return grain(p*scale+mod(base*scale,512.));
      }
      float seams(vec3 p,vec3 base,float scale,float k){
        return mix(flank(p.xy,base.xy,scale),flank(p.zy,base.zy,scale),k);
      }
    `+shader.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      // Never interpolate kilometre-sized coordinates across the screen
      // to shade a millimetre. Carry the grid's phase into each noise band.
      vec2 q=(mud.xz+vec2(.51,-.37)*mud.y);
      vec2 base=bedOrigin.xz+vec2(.51,-.37)*bedOrigin.y;
      float bedY=mud.y+bedOrigin.y;
      float scale=length(fwidth(q));
      float nearG=1.-smoothstep(.002,.013,scale);
      float mid=1.-smoothstep(.012,.092,scale);
      float a=seaN(q*.028+fract(.028*base)),b=seaN(q*.156+fract(.156*base)+vec2(.7,.18)),
        c=seaN(q*.81+fract(.81*base)),d=seaN(q*2.1+fract(2.1*base));
      float v=2.13*a+.81*b+.46*c+.39*d;
      float fine=nearG>.001?grain(q*270.+mod(270.*base,512.)):.5;
      float chips=mid>.001?grain(q*45.+mod(45.*base,512.)):.5;
      float grit=1.-smoothstep(.00012,.0012,scale);
      float silt=grit>.001?grain(q*1931.+mod(1931.*base,512.))-.5:0.;
      float encrust=smoothstep(1.48,2.19,v);
      float shards=mid*smoothstep(.65,.91,chips+.19*c)*smoothstep(.3,.59,b);
      float deep=smoothstep(36.,236.,-bedY);
      float abyss=smoothstep(2440.,4300.,-bedY);
      vec3 nrm=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
      float rock=smoothstep(.058,.42,1.-nrm.y+.18*(v-1.92));
      float ridge=1.87*sin((mud.x+bedOrigin.x)*3.71+(mud.z+bedOrigin.z)*.61)+4.3*a+8.2*b+(mud.z+bedOrigin.z)*(25.+deep*2.);
      float ripple=mid*sin(ridge+.42*sin(2.*ridge))*(.82-.32*abyss);
      vec3 dust=mix(vec3(.84,.703,.454),vec3(.396,.324,.211),encrust);
      vec3 clay=mix(vec3(.24,.265,.26),vec3(.472,.394,.323),abyss);
      vec3 grainColor=mix(dust,clay*(.76+.38*encrust),deep);
      vec3 hard=mix(vec3(.118,.108,.097),vec3(.392,.26,.185),encrust);
      hard*=mix(vec3(1.),vec3(.73,.82,.95),deep);
      float cavity=smoothstep(.03,.21,abs(b+.42*c-.71));
      hard*=.63+.53*cavity;
      diffuseColor.rgb=mix(grainColor,hard,rock)*contact;
      diffuseColor.rgb*=max(.26,.49+.27*v+.23*(c+d-1.)+ripple*.081+
          .43*(fine-.5)*nearG+.26*(chips-.5)*mid-.44*shards+.43*grit*silt);
      diffuseColor.rgb+=vec3(.48,.36,.21)*shards*smoothstep(.68,.94,fine);
      float grains=.0015*nearG*fine+.0018*mid*chips+.005*ripple+.00017*grit*silt+
        .008*c+.022*rock*(b+cavity)+.004*shards;
      float steep=1.-smoothstep(.49,.88,abs(nrm.y));
      if(steep>.0001){
        float k=smoothstep(-.42,.42,abs(nrm.x)-abs(nrm.z));
        float pixel=length(fwidth(mud));
        float blocks=seams(mud,bedOrigin,1.37,k);
        float chips=seams(mud,bedOrigin,5.2,k);
        float grainsA=seams(mud,bedOrigin,24.,k)-.5;
        float pores=seams(mud,bedOrigin,139.,k)-.5;
        float okA=1.-smoothstep(.012,.055,pixel);
        float okB=1.-smoothstep(.0015,.014,pixel);
        float fold=bedY*8.4+5.2*blocks+2.6*chips+grainsA*.38;
        float shelf=smoothstep(.04,.88,.5+.5*sin(fold))*(1.-smoothstep(.07,.3,pixel));
        float crack=1.-smoothstep(.01,.13,abs(chips+.15*grainsA*okA-.44));
        vec3 basalt=mix(vec3(.096,.084,.071),vec3(.42,.324,.228),blocks);
        basalt=mix(basalt,basalt*vec3(.69,.84,.98),deep);
        vec3 face=basalt*(.56+.38*chips+.34*shelf-.19*crack+.46*grainsA*okA+.49*pores*okB);
        diffuseColor.rgb=mix(diffuseColor.rgb,face*contact,steep);
        grains=mix(grains,.072*blocks+.042*chips+.021*shelf-.009*crack+.006*grainsA*okA+.0013*pores*okB,steep);
      }
    `)
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dS=dFdx(-vViewPosition),dT=dFdy(-vViewPosition);
      vec3 su=cross(dT,normal),sv=cross(normal,dS);
      float area=dot(dS,su);
      vec3 bump=sign(area)*(su*dFdx(grains)+sv*dFdy(grains));
      normal=normalize(max(.00000000001,abs(area))*normal-.76*bump);
    `)
  }
  return mat
}

// A single conforming grid. Both axes are uniform near the vehicle and
// progressively sparser in the distance. Every column shares its edges with
// its neighbours. Samples are on a fixed global lattice, even after a snap.
function lattice(bounds){
  const arr=[]
  let x=0
  for(const [end,step] of bounds)while(x<end){x+=step;arr.push(x)}
  return [...arr.map(v=>-v).reverse(),0,...arr]
}
function grid(bounds){
  const axis=lattice(bounds)
  const n=axis.length,triangles=[],g=new T.BufferGeometry()
  for(let z=0;z<n-1;z++)for(let x=0;x<n-1;x++){
    const a=x+z*n,b=a+n
    triangles.push(a,b,a+1,a+1,b,b+1)
  }
  g.setIndex(triangles)
  const position=new T.BufferAttribute(new Float32Array(n*n*3),3).setUsage(T.DynamicDrawUsage)
  const shade=new T.BufferAttribute(new Float32Array(n*n),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',position)
  g.setAttribute('shade',shade)
  return {g,axis,position,shade}
}

export function sands(scene,sea,patches,shoals){
  const slow=grid([[4,.125],[8,.25],[16,.5],[25,1],[41,2],[81,4]])
  const fast=grid([[6,.375],[18,1],[42,2],[82,4]])
  const origin=new T.Vector3()
  const floorMesh=new T.Mesh(slow.g,groundMaterial(origin))
  floorMesh.frustumCulled=false;floorMesh.name='大陆架、陆坡、深海平原与海沟'
  scene.add(floorMesh)
  sea.coat(floorMesh)
  const shaded=patches.filter(a=>a.shade)
  // A bounded direct-mapped height cache avoids resampling the continental
  // profile or coral shadows each time the eye crosses a grid cell.
  const n=1<<18
  const keys=new Float64Array(n).fill(NaN),heights=new Float32Array(n),ao=new Float32Array(n)
  function contact(x,y,z){
    let f=shoals.shade(x,z)
    for(const p of shaded){
      const a=x-p.mark.x,b=z-p.mark.z
      if(abs(a)>13||abs(b)>13)continue
      f=min(f,p.shade(a,b,y-p.mark.y))
    }
    return f
  }
  let lastX=Infinity,lastZ=0
  function update(p,speed=0){
    const detour=speed>44
    const {g,axis,position,shade}=detour?fast:slow
    const step=detour?3:1
    const cx=round(p.x/step)*step,cz=round(p.z/step)*step
    // Skip the entire grid when swimming high above the shelf. Include the
    // uphill reach, so approaching steep walls never causes a late reveal.
    floorMesh.visible=p.y-seafloor(p.x,p.z)<260
    if(!floorMesh.visible||cx===lastX&&cz===lastZ&&g===floorMesh.geometry)return
    floorMesh.geometry=g
    lastX=cx;lastZ=cz
    const cy=round(p.y)
    floorMesh.position.set(cx,cy,cz)
    origin.copy(floorMesh.position)
    let k=0
    for(let j=0;j<axis.length;j++){
      const z=cz+axis[j],w=z*8
      for(let i=0;i<axis.length;i++){
        const x=cx+axis[i],u=x*8
        const key=u+w*0x4000000
        const h=(imul(u,2654435761)^imul(w,553164737))&(n-1)
        if(keys[h]!==key){
          const y=seafloor(x,z)
          keys[h]=key;heights[h]=y
          ao[h]=abs(y-p.y)>150?1:contact(x,y,z)
        }
        position.setXYZ(k,x-cx,heights[h]-cy,z-cz)
        shade.setX(k,ao[h])
        k++
      }
    }
    position.needsUpdate=shade.needsUpdate=true
    g.computeVertexNormals()
  }
  return {update,mesh:floorMesh}
}

