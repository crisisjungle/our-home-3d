import * as T from 'three'
import {Surface,point,tint,rockSurface,reefNoiseGLSL} from './reef-geometry.js'
import {footprints,outcrop} from './reef-stone.js'
const {PI,sin,cos,abs,pow,hypot,max}=Math
const TAU=2*PI
const smooth=T.MathUtils.smoothstep
const ventField=[[-.64,-2.37,.255,1.61],[-.31,-2.4,.17,1.06],[-1.01,-2.46,.23,1.18],
  [1.88,-4.2,.39,1.98],[-3.64,-5.38,.58,2.85],[2.1,-8.7,.74,3.7]]

export function sediment(id){
  return (x,z)=>{
    const distance=hypot(x,z+.85)
    const mask=smooth(distance,.52,2.77),steep=smooth(distance,2,11)
    const mass= .48*sin(z*.83+x*.22)+.71*sin(x*1.21-z*.31)+.31*cos(z*1.4+x*1.61)
    const detail=.031*sin(x*5.2-z*2.5)+.019*cos(z*7.3+x)+.014*sin(x*9.1+z*6.1)
    const size=id===19?.84:id===21?.48:id===22?.34:.17
    return -.5+mask*(mass*size+detail+.12*steep)+(id===13?.041*x*mask:0)
  }
}

function material(kind){
  const m=new T.MeshPhongMaterial({vertexColors:true,specular:kind==='silt'?0x090a0b:0x242c30,shininess:19})
  m.customProgramCacheKey=()=>'bottom-'+kind
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 bedLocation;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        bedLocation=(instanceMatrix*vec4(position,1.)).xyz;
      #else
        bedLocation=position;
      #endif
    `)
    shader.fragmentShader=`
      varying vec3 bedLocation;
      ${reefNoiseGLSL}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=bedLocation;
      float coarse=reefNoise(q*4.1);
      float pebbles=reefNoise(q*53.7+coarse*.48);
      float dust=reefNoise(q*382.);
      float gravel=reefNoise(q*2120.);
      float detail=1.-smoothstep(.001,.004,length(fwidth(q)));
      float grain=.81+.17*pebbles+.19*coarse+.22*(dust-.5)+.44*(gravel-.5)*detail;
      grain-=.24*smoothstep(.77,.91,pebbles);
      grain+=.32*smoothstep(.81,.96,dust);
      ${kind!=='silt'?`
        float seam=reefNoise(q*vec3(9.2,22.7,7.6)+coarse);
        float bloom=smoothstep(.49,.83,.51*seam+.36*pebbles+.13*dust);
        float pit=smoothstep(.68,.91,.61*pebbles+.39*dust);
        vec3 salt=vec3(1.18,1.12,1.07);
        diffuseColor.rgb*=mix(vec3(.79,.84,.91),salt,bloom)*(1.-.58*pit);
        grain+=.54*(seam-.5);
        float relief=.0055*seam+.0029*pebbles+.00059*dust-.0023*pit;
      `:''}
      diffuseColor.rgb*=grain;
    `).replace('#include <normal_fragment_maps>',kind==='silt'?'#include <normal_fragment_maps>':`
      #include <normal_fragment_maps>
      vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
      vec3 u=cross(dy,normal),v=cross(normal,dx);
      float det=dot(dx,u);
      vec3 slope=(u*dFdx(relief)+v*dFdy(relief))*sign(det);
      normal=normalize(normal-slope/max(1.e-12,max(abs(det),length(slope)*1.8)));
    `)
  }
  return m
}

function floor(root,ground,id,random,shade){
  const silt=new T.PlaneGeometry(2,2,157,157)
  const a=silt.attributes.position,colours=[]
  const axis=t=>t*(2.2+9.37*t**4+30*t**12)
  const clay=new T.Color(({13:0xab967d,19:0x716353,20:0xaf9a7f,21:0x878575,22:0x9e8567,23:0x877c63})[id])
  for(let i=0;i<a.count;i++){
    const x=axis(a.getX(i)),z=-axis(a.getY(i))-.85
    let h=ground(x,z),v=.78+.12*sin(x*4.1+z*7.1)+.097*sin(z*5.31-2.1*x)+.11*random()
    v*=shade(x,z)
    a.setXYZ(i,x,h,z);colours.push(v*clay.r,v*clay.g,v*clay.b)
  }
  silt.setAttribute('color',new T.Float32BufferAttribute(colours,3));silt.computeVertexNormals()
  const bank=new T.Mesh(silt,material('silt'));bank.name='深海沉积物 · 软泥与细砂';root.add(bank)
}

function topography(root,ground,id,random,continuous){
  const shadow=footprints()
  if(id===19)for(const [x,z,r] of ventField)shadow.add(x,z,2.2*r,2.2*r,.84)
  const stones=[]
  const amt=id===19?170:id===20?12:id===23?17:70
  for(let i=0;i<amt;i++){
    const u=(i+random())*TAU/amt,d=.76+pow(random(),1.4)*9
    const x=d*cos(u),z=d*sin(u)-.82,y=ground(x,z)
    const r=(id===19||id===21?.095:.022)*(.5+5*random()**2)*(1+smooth(d,1,5))
    stones.push({x,y,z,r})
    shadow.add(x,z,r,r,.77)
  }
  if(continuous){
    // Reserve the silt colour sequence, keeping the vent growth reproducible.
    for(let i=0;i<158*158;i++)random()
  }else floor(root,ground,id,random,shadow.sample)
  const lava=new Surface(),shingle=new Surface()
  // Coarse stones are individually sculpted and sampled by the pilot.
  // Millimetric fragments share one smooth indexed mesh and draw call.
  shingle.oval(point(0,0,0),1,1,1,tint(0xfff5e5),id===21?10:8,id===21?4:3,.19)
  const pebbles=id===21?1780:540
  const rubble=new T.InstancedMesh(shingle.geometry(),material('gravel'),pebbles)
  const pose=new T.Object3D(),stone=new T.Color()
  for(let i=0;i<amt+pebbles;i++){
    const b=stones[i],k=random(),x=b?.x??(random()-.5)*5,z=b?.z??(random()*4-3.7)
    const r=b?.r??(id===21?.019+.061*k**2:.0008+.019*k**7)
    const away=id===21?1-smooth(Math.abs(z+.86),.02,.16):0
    pose.position.set(x,ground(x,z)-(.13+.76*away)*r,z)
    pose.rotation.set(.16*random(),random()*TAU,.35*random())
    pose.scale.set(r,(.3+.53*random())*r,r*(.47+random()*.43))
    stone.setHex(id===21?(i<amt?0x5f6051:0x414333):i>=amt&&random()<.4?0xdaccb2:id===19?0x4a4340:0x786656)
    stone.multiplyScalar(.47+.81*random())
    if(b){
      const d=hypot(x,z),lod=r>.12&&d<3.3?1:r<.09?-1:0
      outcrop(lava,x,b.y-.074*r,z,r,pose.scale.y,pose.scale.z,stone,pose.rotation.y,lod,true,ground)
    }else{
      pose.updateMatrix();rubble.setMatrixAt(i-amt,pose.matrix)
      rubble.setColorAt(i-amt,stone)
    }
  }
  rubble.name='岩砾与贝屑';root.add(rubble)
  const basalt=lava.attach(root,'磨蚀岩块与沉积壳',material('basalt'))
  return {ground:rockSurface(basalt,ground),shade:shadow.sample}
}

function landingLeg(root){
  // Only part of the lander's rail is visible. There are deliberately no
  // invented calibration marks on the equipment.
  const frame=new T.Group()
  frame.position.set(.37,-.455,-.739)
  frame.rotation.y=-1.125
  const bar=new T.Mesh(new T.BoxGeometry(.054,.084,1.18),new T.MeshPhongMaterial({color:0xa6a5a2,specular:0x767576}))
  const lip=new T.Mesh(new T.BoxGeometry(.058,.006,1.18),new T.MeshPhongMaterial({color:0xe5e5de,specular:0x9a9182}))
  lip.position.y=.042
  frame.add(bar,lip)
  const nut=new T.MeshPhongMaterial({color:0x141822})
  const bore=new T.CylinderGeometry(.012,.012,.0552,24)
  for(let i=0;i<4;i++){
    const ring=new T.Mesh(bore,nut)
    ring.rotation.z=PI*.5
    ring.position.set(0,.004,-.302+.204*i);frame.add(ring)
  }
  frame.name='海沟着陆器 · 侧轨';root.add(frame)
}

function chimneys(root,ground,random){
  const rock=new Surface(),ends=[],crust=[],pose=new T.Object3D()
  const focus=new T.Object3D()
  function stack(x,y,z,r,h,bleach,plume){
    const distance=hypot(x,z)
    const factor=1-.58*smooth(distance,2.7,7.7)
    const detail=(r>.145?1:r>.083?.72:.47)*factor
    const cols=max(12,Math.round(42*detail)),rows=max(11,Math.round(42*detail))
    const seed=TAU*random(),basalt=tint(0x483e3b),salt=tint(0xe5c9a6)
    const c=new T.Color(),P=point()
    const offset=v=>.27*r*sin(6.5*v+seed)
    // Follow the conduit upwards, roll out over the lip, then descend
    // to the base. All rings deform along the same profile, so a nodule
    // on the outer wall cannot cut through the inside of the opening.
    const rim=[[.36,-.86],[.55,-.18],[.64,-.052],[.77,.015],[.91,.009],[1,-.042]]
    for(let row=0;row<rows+rim.length;row++){
      const v=1-max(0,row-rim.length+1)/rows
      const [scale,cut]=rim[row]||[1,0]
      for(let i=0;i<cols;i++){
        const a=i*TAU/cols,u=cos(a),w=sin(a)
        const strata=cos(41*v+seed+.64*w+.38*sin(8*u+3*w))
        const knot=sin(8*u+13*v+seed)*cos(7*w+v*9)
        const f=1.078+.146*sin(5.1*u+3*w+v*12)+.147*cos(17*v+seed+.31*w)
          +detail*(.068*strata+.063*sin(9*u-5*w+v*27)+.087*knot+.022*random())
        const width=r*scale*(1.32-.69*v)*(f-.17*smooth(v,.927,1))
        const lip=.077*sin(3*a+seed)+.049*sin(6*a+seed)+detail*.019*cos(9*a+1.2)
        P.set(x+u*width+offset(v),y+h*v+.023*(1-v)*sin(6.7*u+v)+r*(cut+lip*v**6),z+width*w)
        const tone=smooth(sin(seed+w*4.7+v*17+.83*cos(u*3.1))+.76*random()+v*.67,-.53,1.98)
        c.copy(basalt).lerp(salt,(row===3||row===4?.96:tone)*bleach)
        const level=(.65+.32*random()+.14*strata)*(row<2?.087:row===2?.38:1)
        rock.vertex(P,c,level)
        if(row>2&&v>.23&&tone>.47&&(13*i+row*17)%22===0)crust.push([P.x,P.y,P.z])
      }
      if(row)rock.join(cols)
    }
    if(plume)ends.push([x+offset(1),y+h,z,r])
  }
  for(const [x,z,r,h] of ventField){
    const y=ground(x,z)-.24
    stack(x,y,z,r,h,.93,true)
    for(let i=0;i<13;i++){
      const b=random()*TAU,d=r*(.61+random()*.48),start=.59*random()
      stack(x+cos(b)*d,y+h*start,z+sin(b)*d,r*(.21+random()*.47),h*(.18+.31*random()),.68+random()*.32,i===1)
    }
  }
  focus.position.set(-.6,.45,-2.38);root.add(focus)
  rock.attach(root,'热泉 · 硫化物烟囱',material('sulfide'))
  const salt=new Surface()
  salt.oval(point(0,0,0),1,1,1,tint(0xe9ddbd),7,3,.08)
  const shells=new T.InstancedMesh(salt.geometry(),new T.MeshPhongMaterial({vertexColors:true}),crust.length)
  shells.name='烟囱 · 矿物结壳'
  crust.forEach(([x,y,z],i)=>{
    const r=.003+.014*random()**1.8
    pose.position.set(x,y,z);pose.rotation.set(random(),random(),random())
    pose.scale.set(r,.6*r,.83*r);pose.updateMatrix();shells.setMatrixAt(i,pose.matrix)
  })
  root.add(shells)
  const g=new T.BufferGeometry(),origins=[],phases=[]
  ends.forEach(([x,y,z,r])=>{
    for(let i=0;i<175;i++){
      origins.push(x,y-.034,z);phases.push((i+random())/175,TAU*random(),r,random())
    }
  })
  g.setAttribute('position',new T.Float32BufferAttribute(origins,3))
  g.setAttribute('plume',new T.Float32BufferAttribute(phases,4))
  const clock={value:0},resolution={value:720}
  const fluid=new T.Points(g,new T.ShaderMaterial({
    uniforms:{clock,resolution},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,resolution;
      attribute vec4 plume;
      varying float alpha,angle;
      void main(){
        float u=fract(plume.x+clock*(.137+.031*plume.w));
        float h=u*4.5;
        float spin=clock*.47-position.x*1.4;
        float width=plume.z*(.08+1.94*u)*(.22+.73*plume.w);
        angle=plume.y+u*7.81+.53*sin(h*4.-clock*1.83);
        vec2 sweep=h*vec2(.31*h/(1.+h)+.081*sin(h*2.43-spin),.055*sin(h*1.4-spin));
        vec3 p=position+vec3(sweep.x+width*cos(angle),h,sweep.y+width*sin(angle));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        alpha=(1.-smoothstep(.12,.94,u))*(.144-.055*u)*(1.-smoothstep(4.,14.,length(mv.xyz)));
        gl_Position=projectionMatrix*mv;
        float radius=(.49*plume.z+u*.23)*(.82+.33*plume.w);
        gl_PointSize=min(310.,resolution*projectionMatrix[1][1]*radius/max(.06,-mv.z));
      }`,
    fragmentShader:`
      varying float alpha,angle;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float n=1.12+.16*sin(18.*q.x-angle)*cos(q.y*24.+angle);
        float curl=.19*sin(34.*q.y+2.*angle+3.9*cos(q.x*23.));
        float a=alpha*(1.-smoothstep(.025,.46,length(q)*n));
        gl_FragColor=vec4(vec3(.025,.059,.088)+.012*sin(angle+15.*q.x),a*(.89+curl));
      }`
  }))
  const viewport=new T.Vector4()
  fluid.onBeforeRender=renderer=>{resolution.value=renderer.getCurrentViewport(viewport).w}
  fluid.frustumCulled=false;root.add(fluid)
  return {focus,radius:1.09,label:'热泉与烟羽',tick:t=>{clock.value=t}}
}

export function makeBottom(root,id,random,options={}){
  const ground=sediment(id)
  const bank=topography(root,ground,id,random,options.continuous===true)
  if(id===23)landingLeg(root)
  const vent=id===19?chimneys(root,ground,random):null
  return {...bank,tick(t){vent?.tick(t)},extras:vent?[vent]:[]}
}
