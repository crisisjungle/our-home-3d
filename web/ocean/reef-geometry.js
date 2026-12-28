import * as T from 'three'

const {sin,cos,PI}=Math
export const turn=PI*2
export const point=(x,y,z)=>new T.Vector3(x,y,z)
export const tint=(hex,gain=1)=>new T.Color(hex).multiplyScalar(gain)

// The normal, pigment and motion of each part survive batching. A whole colony
// (including all its growing tips) is one indexed mesh, in metres.
export class Surface {
  positions=[]
  colours=[]
  detail=[]
  indices=[]
  get count(){return this.positions.length/3}
  vertex(p,c,gain=1,weight=0,phase=0,uv=0){
    this.positions.push(p.x,p.y,p.z)
    this.colours.push(c.r*gain,c.g*gain,c.b*gain)
    this.detail.push(weight,phase,uv)
  }
  join(n,close=true){
    const k=this.count-n
    for(let i=0;i<n-(close?0:1);i++){
      const a=k+i,b=k+(i+1)%n
      this.indices.push(a-n,b-n,a,b-n,b,a)
    }
  }
  // Use one shared pole at the end of a stem or dome. Overlapping rings
  // of coincident vertices leave dark radial seams and zero-area triangles.
  cap(n,p,c,gain=1,bend=0,phase=0,uv=0){
    const top=this.count
    this.vertex(p,c,gain,bend,phase,uv)
    for(let i=0;i<n;i++)this.indices.push(top-n+i,top-n+(i+1)%n,top)
  }
  start(n){
    const pole=this.count-n-1
    for(let i=0;i<n;i++)this.indices.push(pole,pole+1+(i+1)%n,pole+1+i)
  }
  // Rows are [centre, radius, colour, bend weight, phase]. Parallel
  // transport keeps the seam on the same side around curved branches.
  stem(rows,sides=6){
    const N=point(0,0,0),U=point(1,0,0),V=point(0,0,0),P=point(0,0,0)
    for(let i=0;i<rows.length;i++){
      const [p,r,c,w,h]=rows[i]
      if(r===0&&i===rows.length-1){this.cap(sides,p,c,1,w,h);break}
      N.subVectors(rows[Math.min(i+1,rows.length-1)][0],rows[Math.max(i-1,0)][0]).normalize()
      if(Math.abs(N.dot(U))>.94)U.set(0,0,1)
      if(Math.abs(N.dot(U))>.94)U.set(0,1,0)
      V.crossVectors(N,U).normalize()
      U.crossVectors(V,N)
      for(let j=0;j<sides;j++){
        const a=j*turn/sides
        P.copy(p).addScaledVector(U,r*cos(a)).addScaledVector(V,r*sin(a))
        this.vertex(P,c,1,w,h)
      }
      if(i)this.join(sides)
    }
  }
  // A distorted ellipsoid with separate polar radii and pigmented ridges.
  oval(p,rx,ry,rz,c,n=10,m=6,rough=0,bend=0,phase=0){
    const P=point(0,0,0),k=p.x*1.83+p.z*5.5
    const ripple=rough*Math.min(1,n/18)
    for(let j=0;j<=m;j++){
      const y=-cos(PI*j/m),r=sin(PI*j/m)
      for(let i=0;i<(j===0||j===m?1:n);i++){
        const a=turn*i/n,x=r*cos(a),z=-r*sin(a)
        const u=rough?sin(2.7*x+1.8*y+k)*cos(3.1*z-1.8*x)+.43*cos(4*y+3*z+k)+.22*cos(6*x-3*z+k)*sin(6*z+4*y):0
        const v=1+u*ripple
        P.set(p.x+x*rx*v,p.y+y*ry*v,p.z+z*rz*v)
        const value=(.76+.24*y)*(1+.87*ripple*u)
        if(j===m)this.cap(n,P,c,value,bend,phase)
        else this.vertex(P,c,value,bend,phase)
      }
      if(j===1)this.start(n)
      else if(j&&j<m)this.join(n)
    }
  }
  geometry(){
    if(!this.count)return
    const g=new T.BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3))
    g.setAttribute('reefDetail',new T.Float32BufferAttribute(this.detail,3))
    if(this.mouths)g.setAttribute('reefMouth',new T.Float32BufferAttribute(this.mouths,3))
    if(this.bulbs)g.setAttribute('reefBulb',new T.Float32BufferAttribute(this.bulbs,3))
    g.computeVertexNormals()
    // All attributes now own typed buffers. Drop the much larger temporary
    // number arrays before the next habitat is built.
    this.positions=[];this.colours=[];this.detail=[];this.indices=[]
    this.mouths=this.bulbs=null
    return g
  }
  attach(root,name,material){
    if(!this.count)return
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.name=name
    root.add(mesh)
    return mesh
  }
}

// Close-ups use solid rock alone. A local index finds the exact upper
// triangle. During free swimming the pilot also clears the colony crests.
export function rockSurface(mesh,bed){
  const p=mesh.geometry.attributes.position.array,index=mesh.geometry.index.array
  const n=128,bins=new Array(n*n)
  const cell=v=>Math.floor(n/2+v*4)
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
    const x0=Math.max(0,cell(Math.min(p[a],p[b],p[c])))
    const z0=Math.max(0,cell(Math.min(p[a+2],p[b+2],p[c+2])))
    const x1=Math.min(n-1,cell(Math.max(p[a],p[b],p[c])))
    const z1=Math.min(n-1,cell(Math.max(p[a+2],p[b+2],p[c+2])))
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const k=x+z*n
      if(!bins[k])bins[k]=[]
      bins[k].push(i)
    }
  }
  return (x,z)=>{
    let y=bed(x,z)
    const x0=cell(x),z0=cell(z)
    if(x0<0||z0<0||x0>=n||z0>=n)return y
    const list=bins[x0+n*z0]
    if(!list)return y
    for(const i of list){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
      const dx=x-p[a],dz=z-p[a+2]
      const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vz=p[c+2]-p[a+2]
      const det=ux*vz-uz*vx
      if(Math.abs(det)<1e-13)continue
      const u=(dx*vz-dz*vx)/det,v=(dz*ux-dx*uz)/det
      if(u>=0&&v>=0&&u+v<=1)y=Math.max(y,p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v)
    }
    return y
  }
}

// Bake a local sky-visibility estimate into the vertex colours. The two
// heights distinguish tight seams from broad overhangs, so sand and rock
// sit in shadow beneath shelves even when the searchlight is turned off.
export function shadeBed(arrays,overhangs=[],continuous=false){
  const side=continuous?416:256,h=new Float32Array(side*side).fill(-50)
  const column=v=>side/2+Math.floor(v*16)
  for(const s of [...arrays,...overhangs]){
    const p=s.positions
    for(let i=0;i<p.length;i+=3){
      const x=column(p[i]),z=column(p[i+2])
      if(x<1||x>=side-1||z<1||z>=side-1)continue
      const a=x+z*side
      if(h[a]<p[i+1])h[a]=p[i+1]
    }
  }
  for(const s of arrays){
    const p=s.positions,c=s.colours
    for(let i=0;i<p.length;i+=3){
      const x=column(p[i]),z=column(p[i+2])
      if(x<3||x>=side-3||z<3||z>=side-3)continue
      const y=p[i+1],a=x+z*side
      let shade=0
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const b=j+k*side
        shade+=Math.max(0,Math.min(1,(h[a+b]-y-.025)*5))
        shade+=.37*Math.max(0,Math.min(1,(h[a+b*3]-y-.065)*3))
      }
      const v=1-.053*shade
      c[i]*=v*v;c[i+1]*=v;c[i+2]*=.18+.82*v
    }
  }
  if(continuous)return reefCrests(h,side)
}

// Reuse the measured tops of the colonies to steer clear of overhanging
// plates and branch tips. A two-pass distance transform rounds the climb
// towards each crest. A narrow fish can still swim down a gap between them.
function reefCrests(h,side){
  const step=.104,diag=step*Math.SQRT2
  for(const k of [1,-1]){
    for(let y=1;y<side-1;y++)for(let x=1;x<side-1;x++){
      const j=x+side*y,i=k>0?j:h.length-1-j,b=i-k*side
      h[i]=Math.max(h[i],h[i-k]-step,h[b]-step,h[b+1]-diag,h[b-1]-diag)
    }
  }
  return (x,z)=>{
    const u=x*16+side/2-.5,v=z*16+side/2-.5
    const i=Math.floor(u),j=Math.floor(v)
    if(i<0||i>=side-1||j<0||j>=side-1)return -Infinity
    const a=i+j*side,b=a+side
    const near=h[a]+(u-i)*(h[a+1]-h[a])
    const far=h[b]+(u-i)*(h[b+1]-h[b])
    return near+(v-j)*(far-near)+.092
  }
}

const wave={
  worms:`
    // Collapse both crowns toward the tube axis before pulling them inside.
    float wake=mod(reefSeconds+dot(reefDetail,vec3(1.4,3.,-.7)),29.);
    float fold=smoothstep(14.,14.105,wake)*(1.-smoothstep(17.55,19.1,wake));
    float retreat=smoothstep(14.07,14.22,wake)*(1.-smoothstep(15.3,18.5,wake));
    vec3 localCrown=position-reefMouth;
    float h=dot(localCrown,reefDetail);
    vec3 sideCrown=localCrown-h*reefDetail;
    transformed-=.972*fold*sideCrown+.046*retreat*reefDetail;
    transformed.x+=.046*h*(1.-fold)*sin(2.3*reefSeconds+52.*h+reefMouth.z*4.);
  `,
  anemone:`
    float bend=reefDetail.x;
    float wave=reefSeconds*1.75+dot(reefBulb.xz,vec2(8.2,3.3))-.82;
    vec2 flow=vec2(.024*sin(wave)+.008*sin(wave*1.63+reefDetail.y),
      .011*cos(.70*wave)+.007*sin(reefDetail.y-wave));
    transformed.xz+=flow*bend;
    transformed.y-=bend*dot(flow,flow)*2.;
    // One contact point per bulb prevents opposite sides of a tentacle
    // spreading into a sheet when a fish passes right over its axis.
    vec3 gap=reefBulb+vec3(flow.x,0.,flow.y)*.88-reefClown;
    float along=clamp(dot(gap,reefAxis),-.022,.023);
    vec3 delta=gap-along*reefAxis;
    float space=length(delta.xz);
    float contact=(1.-smoothstep(.006,.046,space))*smoothstep(-.044,-.011,delta.y);
    transformed.xz+=delta.xz*(1.62*contact*bend);
    transformed.y-=clamp(delta.y+.036,0.,.054)*contact*sqrt(bend);
  `,
  fan:`
    float bend=reefDetail.x;
    float wave=reefSeconds*.93+position.x*1.51-position.y*1.28;
    transformed.z+=bend*(.073*sin(wave)+.021*sin(wave*2.+position.y*4.));
    transformed.x+=bend*.026*cos(wave*1.3);
  `,
  kelp:`
    float wave=.71*reefSeconds+.34*position.x+.37*position.z-.54*position.y;
    float h=clamp((position.y+.95)*.22,0.,1.);
    float across=smoothstep(.66,1.29,abs(position.x));
    transformed.x+=h*across*(.19*sin(wave)+.093*cos(1.52*wave+.24*position.y));
    transformed.z+=h*(.08*cos(.82*wave)+.052*sin(2.2*wave));
    float flutter=2.1*reefSeconds+reefDetail.y-4.4*reefDetail.x;
    transformed.xz+=reefDetail.x*.084*vec2(across*sin(flutter),cos(flutter*.81));
    transformed.y+=.044*reefDetail.x*sin(flutter*.96);
  `
}

export const reefNoiseGLSL=`
  float reefHash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float reefNoise(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(mix(reefHash(i),reefHash(i+vec3(1,0,0)),f.x),
      mix(reefHash(i+vec3(0,1,0)),reefHash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(reefHash(i+vec3(0,0,1)),reefHash(i+vec3(1,0,1)),f.x),
      mix(reefHash(i+vec3(0,1,1)),reefHash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
`

// Frequencies are in cycles/metre, and are attenuated once a pixel covers
// several corallites. The pattern stays attached to the undeformed tissue.
const calyx=`
  float reefBud(vec2 uv){
    uv.x+=.5*mod(floor(uv.y),2.);
    vec2 square=floor(uv);
    vec2 offset=vec2(reefHash(vec3(square,.27)),reefHash(vec3(square,1.3)))-.5;
    vec2 centre=fract(uv)-.5-.195*offset;
    float r=length(centre)*(1.+.24*offset.y);
    float rim=exp(-114.*(r-.273)*(r-.273));
    float cup=1.-smoothstep(.074,.23,r);
    float angle=atan(centre.y,centre.x);
    return .49*rim-.87*cup+.31*sin(angle*12.)*rim;
  }
`
const skin={
  worms:`
    diffuseColor.rgb*=.98+.061*reefHash(floor(reefP*4333.));
  `,
  sand:`
    float sandWave=reefP.z*24.+2.2*sin(reefP.x*2.74+reefP.z)+.7*cos(reefP.z*4.3+reefP.x);
    float wave=sin(sandWave)+.25*sin(2.*sandWave);
    float grain=reefNoise(reefP*442.);
    float mottles=reefNoise(1.8*reefP)+.44*reefNoise(25.*reefP);
    diffuseColor.rgb*=.68+.10*wave+.43*mottles;
    diffuseColor.rgb*=1.+(.63*grain-.315)*fine;
    reefHeight=.0021*wave+.0018*mottles+.0019*grain*fine;
    diffuseColor.rgb+=vec3(.063,.042,.028)*smoothstep(.92,.98,grain)*fine;
  `,
  stone:`
    // Encode the duller igneous skin and the pale rock around the anemone
    // on the vertex, allowing the whole reef to stay in one draw call.
    float algae=1.-.86*smoothstep(.12,.94,-reefUV.z);
    float strata=reefNoise(reefP*vec3(6.,21.,6.));
    float minerals=reefNoise(reefP*15.7+.48*strata);
    vec3 local=mat3(.8,.36,-.48,0.,.8,.6,.6,-.48,.64)*reefP;
    float grain=reefNoise(local*63.+1.27*minerals);
    float pores=reefNoise(local*249.+.52*grain);
    float scale=1.-smoothstep(.007,.024,reefFoot);
    float crust=reefNoise(reefP*4.68-.39*minerals);
    float growth=.51*crust+.21*grain+.18*minerals+.10*strata;
    float purple=algae*smoothstep(.578,.646,growth);
    float ochre=algae*(1.-smoothstep(.307,.41,growth));
    float border=algae*(1.-smoothstep(.004,.034,abs(growth-.623)));
    float rim=smoothstep(.55,.72,grain)*(1.-smoothstep(.72,.89,grain));
    float pit=smoothstep(.646,.879,.7*grain+.3*minerals);
    float pore=fine*(pores-.5);
    vec3 tint=mix(vec3(.67,.58,.53),vec3(1.32,1.39,1.2),strata);
    tint=mix(tint,vec3(1.93,.59,1.04),purple);
    tint=mix(tint,vec3(1.38,1.2,.45),ochre);
    tint+=border*vec3(.37,.19,.14)+.16*rim;
    float exposure=.83+.23*clamp(.4+.6*reefN.y,0.,1.);
    float scaleTone=max(.12,.42+1.14*minerals+.67*(grain-.43)+.64*pore);
    diffuseColor.rgb*=tint*exposure*scaleTone*(1.-.69*pit);
    reefHeight=.017*strata+.014*minerals+.0037*purple
      +(.0048*grain+.00069*rim-.0058*pit)*scale+.00132*pore;
  `,
  living:`
    float f=reefNoise(reefP*14.);
    float nodules=reefNoise(reefP*68.+.41*f);
    float pores=reefNoise(reefP*252.);
    vec3 weight=pow(abs(reefN),vec3(5.));
    weight/=max(.00001,weight.x+weight.y+weight.z);
    vec3 cells=reefP*161.+.38*sin(reefP.yzx*59.+1.5*f)+vec3(.37*nodules);
    float colony=0.;
    if(reefUV.z>.5){
      vec2 disc=reefUV.xy*165.+.41*sin(reefUV.yx*61.+1.5*f)+.16*nodules;
      colony=reefBud(disc);
    }else if(reefUV.z>-.5){
      colony=dot(vec3(reefBud(cells.yz),reefBud(cells.zx),reefBud(cells.xy)),weight);
    }
    float pits=0.;
    if(reefUV.z<-0.5&&reefUV.z>-1.7){
      vec3 offset=reefP*327.+vec3(.72*nodules,.51*f,.49*pores);
      pits=smoothstep(.625,.826,.65*pores+.35*reefNoise(offset));
    }
    diffuseColor.rgb*=.55+.7*f+.36*nodules+fine*(.34*colony+.23*(pores-.5)-.57*pits);
    reefHeight=.005*f+.0022*nodules+.0011*fine*(colony+.29*pores-pits*.65);
  `,
  anemone:`
    float freckles=reefNoise(reefP*299.);
    diffuseColor.rgb*=.87+.22*freckles;
    reefHeight=.00012*freckles;
  `,
  fan:`
    float polyps=reefNoise(reefP*343.);
    diffuseColor.rgb*=.73+.54*polyps;
    reefHeight=.0005*polyps;
  `,
  kelp:`
    float span=abs(reefUV.z);
    float rib=1.-smoothstep(.025,.22,span);
    float veins=sin(41.*span+1.7*sin(reefUV.x*14.));
    float mottling=reefNoise(reefP*10.);
    diffuseColor.rgb*=.43+.77*mottling+.38*rib+.072*veins+.14*span;
    reefHeight=.003*mottling+.00019*veins;
  `
}

// A broad penumbra follows the denser parts of the school over sand, rock
// and coral. The gap to the fish controls the spread of the penumbra.
const shade=`
  uniform vec3 reefShoal[4];
  float shoalShade(vec3 p){
    float shadow=0.;
    for(int i=0;i<4;++i){
      vec3 gap=reefShoal[i]-p;
      float h=max(0.,gap.y);
      vec2 d=(gap.xz+vec2(.17,-.09)*h)/(vec2(1.1,.57)+h*.19);
      shadow+=(i==3?.15:.38)*smoothstep(0.,.56,h)*exp(-dot(d,d));
    }
    return max(.29,1.-shadow);
  }
`

export function finish(style,clock,contact){
  const wet=style==='anemone'
  const shoal=contact?.shoalShadow
  const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
    specular:wet?0x8c6661:0x1a2528,shininess:wet?65:21})
  m.customProgramCacheKey=()=>'reef-'+style+(shoal?'-shoal':'')
  m.onBeforeCompile=shader=>{
    shader.uniforms.reefSeconds=clock
    if(shoal)shader.uniforms.reefShoal={value:shoal}
    if(wet){
      shader.uniforms.reefClown={value:contact.clown}
      shader.uniforms.reefAxis={value:contact.clownAxis}
    }
    shader.vertexShader=`
      uniform float reefSeconds;
      attribute vec3 reefDetail;
      ${style==='worms'?'attribute vec3 reefMouth;':''}
      ${wet?'uniform vec3 reefClown,reefAxis; attribute vec3 reefBulb;':''}
      varying vec3 reefP,reefUV,reefN;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      reefP=position;reefUV=reefDetail;reefN=normal;
      #ifdef USE_INSTANCING
        // The approaches reuse a small number of instanced shapes. Vary the
        // crust for each origin while keeping the noise at its metric scale.
        reefP=mat3(instanceMatrix)*position+mod(instanceMatrix[3].xzz,31.);
      #endif
      ${wave[style]||''}
    `)
    shader.fragmentShader='varying vec3 reefP,reefUV,reefN;\n'+reefNoiseGLSL+(style==='living'?calyx:'')+(shoal?shade:'')+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float reefHeight=0.;
        float reefFoot=length(fwidth(reefP));
        float fine=1.-smoothstep(.0015,.0075,reefFoot);
        ${skin[style]}
        ${shoal?'diffuseColor.rgb*=shoalShade(reefP);':''}
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Convert millimetre-scale relief to the local surface frame. No
        // separate UV seams at the tips or across the side of a boulder.
        vec3 dx=-dFdx(vViewPosition);
        vec3 dy=-dFdy(vViewPosition);
        vec3 sideX=cross(dy,normal);
        vec3 sideY=cross(normal,dx);
        float d=dot(dx,sideX);
        vec3 slope=(sideX*dFdx(reefHeight)+sideY*dFdy(reefHeight))*sign(d);
        normal=normalize(normal-slope/max(1e-12,max(abs(d),1.27*length(slope))));
      `)
      .replace('#include <opaque_fragment>',`
        ${style==='kelp'||wet?`
          float rim=1.-abs(dot(normal,normalize(vViewPosition)));
          outgoingLight+=diffuseColor.rgb*(.081+.34*rim*rim);
        `:''}
        #include <opaque_fragment>
      `)
  }
  return m
}
