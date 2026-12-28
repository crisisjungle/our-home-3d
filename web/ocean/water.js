import * as T from 'three'

// A tileable noise field sampled at several scales by the water and plume shaders.
export function noiseMap(random){
  const n=256,data=new Uint8Array(n*n)
  for(let scale=64;scale>=1;scale/=2){
    const size=n/scale,values=Array.from({length:size*size},random)
    const at=(x,y)=>values[(y%size)*size+x%size]
    for(let i=0;i<data.length;i++){
      let x=i%n/scale,y=Math.floor(i/n)/scale,u=Math.floor(x),v=Math.floor(y)
      x=T.MathUtils.smoothstep(x-u,0,1);y=T.MathUtils.smoothstep(y-v,0,1)
      data[i]+=((1-y)*((1-x)*at(u,v)+x*at(u+1,v))+y*((1-x)*at(u,v+1)+x*at(u+1,v+1)))*36
    }
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

const waterColor=`
      uniform float t;
      uniform sampler2D field;
      float n(vec2 u){return texture2D(field,u).r;}
      vec3 waterColor(vec3 ray){
        vec3 d=normalize(ray);
        float h=-cameraPosition.y;
        float day=exp(-.028*max(0.,h-9.))*(1.-smoothstep(35.,94.,h));
        vec3 sun=normalize(vec3(.32,.62,-1.));
        float s=max(0.,dot(d,sun));
        float up=smoothstep(-.68,1.,d.y);
        vec3 c=mix(vec3(.004,.028,.065),vec3(.01,.15,.255),up);
        c+=day*(mix(vec3(.0,.025,.065),vec3(.015,.65,.71),up)+vec3(.16,.34,.27)*pow(s,6.));
        // Project the moving surface along the light direction. Layers of
        // suspended particles pick out different slices along the sightline.
        vec2 axis=d.xz-d.y*sun.xz/sun.y;
        vec2 a=axis/(length(axis)+.09);
        vec2 offset=(cameraPosition.xz+h*sun.xz/sun.y)*.013;
        float shafts=0.;
        for(int i=0;i<4;i++){
          float f=float(i)+1.;
          vec2 q=offset+a*(.23+.39*f)+t*vec2(.011,-.005)*f;
          shafts+=pow(max(0.,n(q)+.24*n(q*3.3)-.49),2.)*.73;
        }
        c+=vec3(.53,.94,.99)*shafts*(.2+.8*s)*day;
        if(d.y>.02 && h<82.){
          vec2 p=(cameraPosition.xz+h*d.xz/d.y)*vec2(.071,.18);
          vec2 ripple=vec2(n(p*.53+t*.024),n(p*.49-t*.02));
          float wave=n(p+.43*ripple+t*.034)+.56*n(2.4*p-ripple-t*.042)+.28*n(6.2*p+t*.07);
          float visible=smoothstep(.075,.64,d.y)*exp(-h*.017)*(1.-smoothstep(35.,82.,h));
          c+=visible*vec3(.59,.87,1.)*((wave-.87)*1.5+smoothstep(1.06,1.38,wave)*(.28+2.*pow(s,4.)));
          c+=vec3(1.,1.,.91)*(1.2*pow(s,220.)+.43*pow(s,38.))*day*(.26+.77*wave);
        }
        c+=.014*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
        return c;
      }
`

// The last row of terrain must disappear into exactly the same column of
// water as the sky. A single flat fog color leaves a visible horizon seam.
export function submerge(scene,noise,clock){
  const seen=new Set()
  scene.traverse(mesh=>{
    const m=mesh.material
    if(!m?.isMeshStandardMaterial&&!m?.isMeshPhongMaterial||seen.has(m))return
    seen.add(m)
    const modify=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-water'
    m.onBeforeCompile=(shader,renderer)=>{
      modify.call(m,shader,renderer)
      shader.uniforms.field={value:noise};shader.uniforms.t=clock
      shader.fragmentShader=waterColor+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
        // Roll off the torch highlight before output conversion. Keep hue
        // and preserve dim areas when the light is grazing a wall.
        float peak=max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b);
        if(peak>.36){
          float excess=peak-.36;
          gl_FragColor.rgb*=(.36+.64*excess/(.64+excess))/peak;
        }
        #include <tonemapping_fragment>
      `).replace('#include <fog_fragment>',`
        vec3 direction=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float dist=length(direction);
        float absorb=dist*fogDensity;
        float haze=max(smoothstep(26.,48.,dist),1.-exp(-absorb*absorb));
        vec3 scatter=waterColor(direction);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,scatter,haze);
      `)
    }
  })
}

export function water(scene,noise,random,clock){
  const sky=new T.Mesh(new T.SphereGeometry(280,48,28),
    new T.ShaderMaterial({uniforms:{field:{value:noise},t:clock},side:T.BackSide,depthWrite:false,
      vertexShader:`
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
      varying vec3 ray;
      ${waterColor}
      void main(){
        gl_FragColor=vec4(waterColor(ray),1.);

      }`
    }))
  sky.renderOrder=-100
  scene.add(sky)
  // World-anchored falling motes recycle outside the visible volume.
  const g=new T.BufferGeometry(),xyz=[]
  for(let i=0;i<6200;i++)xyz.push(random()*46,random()*46,random()*46)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  const snow=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{t:clock},vertexShader:`
      uniform float t;
      varying float strength,glow;
      void main(){
        float k=fract(position.x*123.);
        vec3 p=position+vec3(.45*sin(t*.28+position.y)+t*.055,-t*(.05+k*.19),.28*cos(t*.49+position.x));
        vec3 v=mod(p-cameraPosition+23.,46.)-23.;
        vec4 mv=viewMatrix*vec4(v+cameraPosition,1.);
        float r=length(v);
        glow=step(.951,k)*(.56+.44*cos(t*1.9+position.z));
        strength=(1.-smoothstep(7.,22.,r))*smoothstep(.18,1.5,r)*(.13+.55*k*k);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((14.+21.*glow)*(.4+k)/max(.3,-mv.z),1.,22.);
      }`,fragmentShader:`
      varying float strength,glow;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(mix(vec3(.55,.76,.87),vec3(.05,.94,1.),glow),strength*(1.-smoothstep(0.,.48,r)));
      }`
  }))
  snow.frustumCulled=false;snow.renderOrder=15;scene.add(snow)
  const bright=new T.Color(0x075878),dark=new T.Color(0x031226)
  scene.fog=new T.FogExp2(0, .022)
  return (t,camera)=>{
    clock.value=t;sky.position.copy(camera.position)
    const day=Math.exp(-.026*Math.max(0,-camera.position.y-14))
    scene.fog.color.copy(dark).lerp(bright,day)
    scene.fog.density=.033-.012*day
    return day
  }
}
