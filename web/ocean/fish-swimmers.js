import * as T from 'three'
import {form,sample,turn,skinNoise,swim} from './fish-form.js'
import {waveHeight} from './horizon.js'

const {sin,cos,sqrt,abs}=Math
const {lerp}=T.MathUtils

function skin(g,label,clock,colour,motion='',extra=.3){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x353f42,shininess:25})
  mat.customProgramCacheKey=()=>`lagoon-swimmer-${label}`
  mat.onBeforeCompile=shader=>{
    shader.uniforms.flipperTime=clock
    shader.vertexShader=`
      uniform float flipperTime;
      attribute vec4 partUV;
      varying vec3 animalSkin;
      varying vec4 animalPart;
      ${motion}
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      animalSkin=position;animalPart=partUV;
      ${motion?'transformed=paddle(position,partUV,flipperTime);':''}
    `).replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      ${motion?`
        vec3 guide=abs(objectNormal.y)>.92?vec3(0.,0.,1.):vec3(0.,1.,0.);
        vec3 t1=normalize(cross(objectNormal,guide));
        vec3 t2=cross(objectNormal,t1);
        vec3 orig=paddle(position,partUV,flipperTime);
        objectNormal=normalize(cross(
          paddle(position+.001*t1,partUV,flipperTime)-orig,
          paddle(position+.001*t2,partUV,flipperTime)-orig));
      `:''}
    `)
    shader.fragmentShader=`
      varying vec3 animalSkin;
      varying vec4 animalPart;
      ${skinNoise}
      ${colour}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=skinDye(diffuseColor.rgb,animalSkin,animalPart);
    `)
  }
  const focus=new T.Mesh(g.geometry(extra),mat)
  focus.name=label
  return focus
}

function profile(g,rows,dye,part,n=32,m=20){
  const slices=Array.from({length:n+1},(_,i)=>sample(rows,lerp(rows[0][0],rows.at(-1)[0],i/n)))
  g.patch(n,m,(u,v)=>{
    const [x,a,b,w]=slices[Math.round(u*n)]
    return [x,(a+b+(a-b)*sin(turn*v))*.5,w*cos(turn*v),dye,part,u,v,0]
  })
}

// Each stroke swivels about the shoulder, sweeps back, then feathers the
// trailing edge during recovery. The trailing quarter lags the leading edge.
const turtleStroke=`
  mat2 finRotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 paddle(vec3 p,vec4 attr,float t){
    float s=sign(p.z);
    if(attr.x==2.){
      vec3 a=p-vec3(.194,-.043,.176*s);
      float span=smoothstep(0.,.49,abs(a.z));
      float beat=t*1.66-.58*span+.36*sin(.72*t);
      float angle=.55*sin(beat)+.13*sin(2.*beat-.6)-.057;
      a.xy=finRotate(.32*span*cos(beat+.4))*a.xy;
      a.xz=finRotate(s*(.19+.28*cos(beat-.62)))*a.xz;
      a.zy=finRotate(s*angle)*a.zy;
      p=a+vec3(.194,-.043,.176*s);
    }
    if(attr.x==3.){
      float tip=smoothstep(.13,.33,abs(p.z));
      p.y+=.041*tip*sin(.92*t-.5*s);
      p.x+=.012*tip*cos(t*.76+.34*s);
    }
    return p;
  }
`

const shell=`
  // Head scales and flipper plates are independent mosaics. The returned
  // value is the distance between the closest two cell boundaries.
  vec2 scutes(vec2 q){
    vec2 base=floor(q),p=fract(q);
    float nearest=10.,second=10.,value=.0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 b=vec2(float(i),float(j));
      vec2 off=vec2(fleck(base+b),fleck(9.+base+b));
      vec2 r=b+.17+.66*off-p;
      float d=dot(r,r);
      if(d<nearest){second=nearest;nearest=d;value=off.x;}
      else second=min(second,d);
    }
    return vec2(second-nearest,value);
  }
  vec3 skinDye(vec3 c,vec3 p,vec4 part){
    float kind=floor(part.x+.5);
    if(kind<1.5){
      vec2 q=vec2((p.x+.095)/.455,p.z/.342);
      q.y/=1.+.135*q.x;
      float r=length(q);
      float grain=dapple(q*78.);
      float x=q.x+.011*(grain-.5),z=abs(q.y);
      if(kind==0.){
        // Five vertebral plates, four paired costal plates, then the rim.
        float scale=(x+.865)*2.93;
        float border=.303-.14*x*x-.085*abs(cos(scale*3.14159));
        float vertebra=abs(fract(scale+.23*z)-.5);
        float costal=abs(fract((x+.81)*2.5-.31*z+.63)-.5);
        float dist=z<border?(.5-vertebra)/2.93:(.5-costal)/2.5;
        float ridge=min(abs(z-border),dist);
        float edge=abs(r-.866);
        float theta=atan(q.y,q.x);
        if(r>.866)ridge=abs(fract(theta*3.5)-.5)*.27;
        float seam=min(edge,ridge);
        vec2 hub=vec2(z<border?(fract(scale+.23*z)-.5)/2.93:(fract((x+.81)*2.5-.31*z+.63)-.5)/2.5,z-(z<border?.02:.485));
        float spokes=sin(atan(hub.y,hub.x)*23.+grain*3.4+38.*length(hub));
        float paint=.495*dapple(q*5.)+.24*dapple(q*19.)+.19*grain+.065*spokes;
        c=mix(vec3(.048,.05,.025),vec3(.45,.263,.075),smoothstep(.33,.66,paint));
        c*=.63+.49*smoothstep(.003,.061,seam);
        c=mix(c,vec3(.64,.53,.265),lineMask(seam,.004)*.78);
        c=mix(c,vec3(.69,.57,.312),smoothstep(.973,1.,r));
      }else{
        float stripe=min(abs(p.z),abs(fract(6.*p.x+.4*z)-.5)*.16);
        c=mix(vec3(.86,.704,.465),vec3(.51,.385,.203),lineMask(stripe,.002));
        c*=.815+.24*grain;
      }
    }else if(kind==2.||kind==3.||kind==4.){
      bool head=kind==4.;
      // Wrap under the chin to keep the seam away from the visible cheek.
      // Coarser shields over the crown, smaller plates along the flippers.
      float theta=fract(part.z+.25)-.5;
      vec2 q=head?vec2(p.x*23.,theta*13.6):vec2(p.x*28.-abs(p.z)*12.,abs(p.z)*26.);
      q+=vec2(.19*sin(3.4*q.y+q.x),.11*cos(q.x*1.86))+.065*vec2(dapple(q*4.),dapple(q.yx*5.));
      vec2 scale=scutes(q);
      float line=smoothstep(.016,.135,scale.x+.025*dapple(q*23.));
      vec3 olive=mix(vec3(.028,.032,.017),vec3(.176,.152,.075),scale.y);
      float underside=head?1.-smoothstep(-.6,-.07,sin(6.283185*part.z)):1.-smoothstep(-.58,.12,sin(6.283185*part.z));
      c=mix(vec3(.83,.689,.422),olive,line*(1.-.826*underside));
      c*=.68+.27*dapple(q*7.)+.23*dapple(q*48.);
      if(head){
        float neck=1.-smoothstep(.29,.418,p.x);
        float crease=sin(439.*p.x+1.68*sin(31.*theta)+1.3*dapple(q*5.));
        c=mix(c,vec3(.559,.476,.32)*(.86+.12*crease+.17*dapple(q*17.)),neck);
      }
    }
    return c;
  }
`

export function turtle(root,clock){
  const g=form()
  // Taper the posterior end of the ovoid and scallop the marginal scutes.
  for(const side of [-1,1]){
    g.patch(128,36,(u,v)=>{
      const a=u*turn,h=v*Math.PI*.5
      const r=sin(h)*(1-.012*abs(sin(11*a))*v**7)
      const x=r*cos(a),z=r*sin(a)*(1+.135*x)
      const y=side>0?.208*cos(h)*(1+.068*x):-.014-.107*cos(h)
      return [-.095+x*.455,y+.006*cos(a*6)*r**12,z*.342,0xb0925f,side>0?0:1,u,v,0]
    },side<0)
  }
  g.patch(128,4,(u,v)=>{
    const a=u*turn,r=1-.012*abs(sin(11*a))
    const x=r*cos(a),z=r*sin(a)*(1+.135*x)
    return [-.095+x*.455,-.014*v+.006*cos(a*6),z*.342,0xbfa878,5]
  })
  // Neck and low, blunt beak.
  profile(g,[[.102,.037,-.096,.056],[.261,.038,-.092,.084],[.349,.063,-.073,.073],
    [.398,.098,-.068,.091],[.461,.132,-.061,.101],[.521,.13,-.051,.097],
    [.583,.085,-.041,.073],[.618,.049,-.012,.034],[.625,.033,.024,.008]],0x877548,4,64,48)
  profile(g,[[-.598,-.045,-.05,.001],[-.52,-.018,-.067,.018],[-.424,-.023,-.088,.046]],0x87734a,5)
  for(const s of [-1,1]){
    // Hydrofoil sections, swept back at the tips. The rear pair steers.
    for(const front of [true,false]){
      const rows=front?[
        [0,.286,-.029,.027,-.043],[.129,.306,.018,.049,-.037],[.211,.285,.068,.044,-.025],
        [.317,.218,.015,.036,-.032],[.431,.123,-.072,.028,-.046],[.53,-.019,-.129,.019,-.052],
        [.576,-.109,-.149,.01,-.043],[.588,-.151,-.152,.001,-.043]
      ]:[
        [0,-.224,-.466,.023,-.054],[.081,-.283,-.508,.039,-.052],
        [.179,-.339,-.573,.028,-.047],[.229,-.384,-.516,.019,-.043],[.247,-.426,-.428,.001,-.034]
      ]
      const spans=Array.from({length:41},(_,i)=>sample(rows,rows.at(-1)[0]*i/40))
      g.patch(40,24,(u,v)=>{
        const [span,edge,back,d,y]=spans[Math.round(u*40)],a=v*turn
        const chord=.5+.5*cos(a)
        return [lerp(back,edge,chord),y+sin(a)*d+d*(chord-.31)*.63,s*((front?.176:.076)+span),0x8d7c54,front?2:3,u,v,s]
      },s>0)
    }
    g.ellipsoid(.521,.067,s*.086,.023,.021,.009,0x312714,5,20)
    g.ellipsoid(.523,.067,s*.09,.017,.016,.011,0x11100c,5,20)
    g.ellipsoid(.53,.074,s*.099,.004,.003,.002,0xf2cf92,5,12)
    g.ellipsoid(.602,.072,s*.025,.007,.004,.005,0x241c0f,5,14)
    g.rod([[.624,.019,0,.003],[.615,.009,s*.039,.0027],[.59,-.004,s*.065,.0025],
      [.568,.003,s*.084,.0018],[.557,.008,s*.088,.001]],0x483224)
  }
  const focus=skin(g,'绿海龟',clock,shell,turtleStroke)
  root.add(focus)
  return {focus,label:focus.name,radius:.735,tick(t){
    const a=.171*t-.053
    swim(focus,1.899*sin(a),-.29+.183*sin(2*a)-.032*cos(1.66*t),-3.65+1.34*cos(a),
      1.899*cos(a),.279*cos(2*a),-1.34*sin(a),.132+.165*cos(.332*t))
  }}
}

// A ray moves the edge of the disc in a travelling wave. Near the cranium
// and eyes this displacement vanishes, then the tail follows more slowly.
const finWave=`
  vec3 paddle(vec3 p,vec4 attr,float t){
    float x=p.x,z=abs(p.z),a=t*1.81;
    float flexible=smoothstep(.137,.625,z);
    p.y+=flexible*(.169*sin(a+x*5.47-z*.66)+.027*sin(2.*a+x*8.04));
    p.z+=sign(p.z)*flexible*.028*cos(2.*a+x*8.);
    float lag=max(0.,-.42-x);
    p.z+=lag*lag*.203*sin(x*4.14+t*.67);
    p.y+=lag*(.052*sin(x*3.36+t*.87)-.029);
    return p;
  }
`
const marbling=`
  vec3 skinDye(vec3 c,vec3 p,vec4 part){
    if(part.x<.5){
      vec2 q=p.xz*vec2(1.,1.13);
      float pigment=.39*dapple(q*6.)+.37*dapple(q*17.)+.24*dapple(q*67.);
      float spots=smoothstep(.537,.65,pigment);
      c=mix(vec3(.31,.296,.253),vec3(.049,.038,.032),spots);
      c*=.84+.34*dapple(q*106.);
      c*=1.-.75*smoothstep(.73,.91,dapple(q*70.));
      c*=.48+.52*smoothstep(-.65,-.383,p.x);
      c+=vec3(.078,.067,.047)*smoothstep(.68,.89,dapple(q*47.));
      c*=1.-.37*smoothstep(.895,.991,part.z);
    }else if(part.x<1.5){
      c*=.83+.28*dapple(p.xz*21.);
    }
    return c;
  }
`
export function ray(root,clock){
  const g=form()
  for(const side of [-1,1]){
    g.patch(112,38,(u,v)=>{
      const a=u*turn,f=v*Math.PI*.5,r=sin(f)
      const x=r*cos(a)*(.551-.035*cos(4*a))+.042*cos(a)*r
      const z=.66*r*sin(a)*(1+.068*cos(a))
      const core=.093*Math.exp(-((z/.18)**2))*(1+.26*x)
      const y=side>0?(.041+core)*cos(f):-.053*cos(f)
      return [x,y+.022*r*r*cos(3*a),z,side>0?0x6f6757:0xe9dbc3,side>0?0:1,u,r,0]
    },side<0)
    g.ellipsoid(.297,.118,side*.078,.064,.034,.037,0x554c3c,5,20)
    g.ellipsoid(.306,.137,side*.089,.028,.019,.024,0x342e21,5,16)
    g.ellipsoid(.305,.147,side*.098,.019,.009,.015,0x0f1519,5,14)
    g.ellipsoid(.231,.126,side*.082,.042,.012,.026,0x251e1b,5,14)
    for(let i=0;i<5;i++){
      const x=.177-i*.047
      g.rod([[x,-.047,side*.092,.003],[x-.007,-.052,side*.13,.005],[x-.022,-.045,side*.162,.002]],0x584b42)
    }
    g.ellipsoid(.386,-.026,side*.044,.019,.014,.008,0x3f3731,5,12)
  }
  g.rod([[.355,-.038,-.074,.001],[.338,-.041,-.04,.005],[.337,-.043,0,.006],
    [.338,-.041,.04,.005],[.355,-.038,.074,.001]],0x4d3021)
  profile(g,[[-1.683,-.074,-.074,0],[-1.546,-.068,-.073,.004],[-1.122,-.027,-.046,.008],
    [-.888,-.002,-.038,.012],[-.692,.013,-.045,.028],[-.543,.035,-.064,.057],[-.373,.05,-.042,.086]],0x342a23,0,64,12)
  g.patch(36,3,(u,v)=>[-.547-.634*u,-.03-.076*v*sin(u*Math.PI),.003,0x292827,5])
  const disc=skin(g,'斑纹鳐',clock,marbling,finWave)
  const focus=new T.Object3D()
  focus.name=disc.name;focus.position.x=-.331
  disc.add(focus);root.add(disc)
  return {focus,label:focus.name,radius:1.056,azimuth:-.35,tick(t){
    const a=.173*t-.431
    swim(disc,1.532+1.074*sin(a),-.169+.136*cos(2*a),-3.94+1.29*cos(a),
      1.074*cos(a),-.16*sin(2*a),-1.29*sin(a),.259+.163*cos(a+.51))
  }}
}

const otterFur=`
  vec3 skinDye(vec3 c,vec3 p,vec4 part){
    if(part.x<4.5){
      vec2 q=vec2(p.x,p.z*.63+p.y);
      vec2 curl=vec2(dapple(q*18.),dapple(q*18.+2.));
      vec2 fibre=q*vec2(132.,451.)+curl*2.15;
      float wave=.22+.83*dapple(fibre)+.39*dapple(q*216.);
      c*=wave*.84+.32*dapple(q*57.);
      if(part.x==0.)c+=vec3(.046,.033,.023)*smoothstep(.1,.43,p.x);
      if(part.x==1.)c*=.83+.31*smoothstep(.03,.129,p.y);
      c+=vec3(.066,.061,.043)*smoothstep(.74,.94,dapple(fibre));
    }
    return c;
  }
`

function seaOtterHead(clock){
  const g=form()
  g.ellipsoid(0,.0,0,.123,.121,.116,0xb99872,1,40)
  for(const s of [-1,1]){
    g.ellipsoid(s*.101,.008,-.041,.032,.036,.024,0x7b5740,1,18)
    g.ellipsoid(s*.112,.011,-.023,.017,.021,.013,0x412b22,5,14)
    g.ellipsoid(s*.047,.018,.101,.022,.019,.015,0x35271e,5,20)
    g.ellipsoid(s*.047,.018,.11,.014,.014,.012,0x101215,5,18)
    g.ellipsoid(s*.041,.023,.121,.004,.003,.002,0xf4ecd9,5,12)
    g.ellipsoid(s*.024,-.031,.117,.042,.033,.037,0xe1c192,1,24)
    for(let i=0;i<12;i++){
      const h=-.042+i*.0029,f=.154+.008*sin(i*2.39)
      const z=.117+.022*cos(i*2.53)
      g.rod([[s*.033,h,z,.0011],[s*.063,h+.008,.154,.00086],
        [s*.105,h+.015+.006*sin(i*2.87),f,.00072],[s*(.128+.017*sin(i)),h+.019+.012*sin(i),f-.007,.00023]],0xe5d4ab,5,4)
    }
  }
  g.ellipsoid(0,-.056,.097,.05,.025,.029,0xa67c52,1,18)
  g.ellipsoid(0,-.007,.141,.039,.025,.019,0x2f251d,5,24)
  g.ellipsoid(0,-.019,.15,.021,.016,.014,0x201d1a,5,14)
  for(const s of [-1,1])g.ellipsoid(s*.02,-.007,.157,.011,.006,.004,0x080807,5,12)
  return skin(g,'海獭 · 须吻',clock,otterFur,'',0)
}

// The otter rests belly-up in the surface. A shallow, broken reflection
// stays level with the water even as the body rolls and the head turns.
function meniscus(clock){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{waveTime:clock},
    vertexShader:`
      varying vec2 locus;
      void main(){
        locus=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 locus;
      uniform float waveTime;
      ${skinNoise}
      void main(){
        float t=waveTime;
        vec2 p=locus;
        float tide=dapple(p*vec2(6.,19.)+vec2(-t*.49,.8*t));
        float noise=dapple(p*vec2(29.,83.)+vec2(t*.32,t*.085));
        float wake=length(vec2(max(abs(p.x)-.352,0.),p.y))-.084;
        wake+=.047*(tide-.5)+.009*(noise-.5);
        float spread=1.-smoothstep(.027,.42,wake);
        float glint=pow(max(0.,sin(wake*57.-t*2.74)),5.);
        float edge=lineMask(wake,.014);
        float amount=(.27*glint+.51*edge+.084)*tide*spread;
        gl_FragColor=vec4(mix(vec3(.059,.221,.188),vec3(.79,1.,.963),tide+edge*.26),amount);
        #include <colorspace_fragment>
      }
    `
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(1.86,1.12).rotateX(-Math.PI/2),mat)
  mesh.name='海獭 · 水面微波'
  return mesh
}

export function otter(root,clock){
  const g=form()
  profile(g,[[-.668,-.012,-.022,.002],[-.619,-.019,-.075,.044],[-.53,.004,-.093,.073],
    [-.336,.071,-.092,.134],[-.12,.114,-.122,.148],[.071,.132,-.141,.149],
    [.264,.117,-.127,.142],[.379,.105,-.076,.118],[.462,.063,.041,.041]],0x493026,0,64,42)
  for(const s of [-1,1]){
    // A pair of short forepaws across the chest. The hind feet float up.
    g.rod([[.232,.006,s*.102,.046],[.21,.088,s*.13,.045],[.158,.139,s*.114,.038],[.125,.154,s*.067,.03]],0x3c271d,0,14)
    g.ellipsoid(.125,.153,s*.054,.047,.028,.044,0x503529,0,20)
    for(let i=0;i<5;i++)g.ellipsoid(.097+.015*i,.165,s*(.021+.004*((i-2)**2)),.009,.012,.023,0x39251c,0,12)
    g.rod([[-.231,.011,s*.089,.065],[-.302,.046,s*.095,.059],[-.399,.086,s*.111,.042]],0x38251e,0,14)
    g.ellipsoid(-.441,.117,s*.115,.089,.026,.061,0x392c23,0,20,-.81)
    for(let i=0;i<5;i++)g.ellipsoid(-.485,.157+.007*i,s*(.075+.021*i),.038,.012,.0135,0x2e231e,0,10,-.81)
  }
  const focus=new T.Group(),head=seaOtterHead(clock),body=skin(g,'海獭 · 仰浮',clock,otterFur,'',0)
  focus.name='海獭';head.position.set(.389,.099,0)
  const ripple=meniscus(clock)
  focus.add(body,head);root.add(focus,ripple)
  return {focus,label:focus.name,radius:.646,surface:true,elevation:.53,azimuth:.26,tick(t){
    const x=.47*sin(.063*t),z=-3.35+.311*cos(.081*t)
    const sample=(dx,dz)=>waveHeight(root.position.x+x+dx,root.position.z+z+dz,t)
    const swell=.56*sample(0,0)+.22*(sample(-.36,0)+sample(.36,0))
    const tilt=sample(.49,0)-sample(-.49,0)
    focus.position.set(x,6+swell-.034+.011*sin(.89*t),z)
    focus.rotation.set(.067*sin(.814*t),-.041+.165*sin(.16*t),.031*cos(.76*t)+.91*tilt,'YZX')
    head.rotation.set(-.37+.338*cos(.395*t),-.59+.322*cos(.407*t),.161+.19*sin(.49*t),'YXZ')
    ripple.rotation.set(0,focus.rotation.y,tilt,'YZX')
    ripple.position.copy(focus.position);ripple.position.y=6+swell+.006
  }}
}
