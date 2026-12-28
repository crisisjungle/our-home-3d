import {Tissue,group,profile,TAU,mud} from './deep-anatomy.js'
import {FrontSide,Mesh,PlaneGeometry,ShaderMaterial} from 'three'
const {sin,cos,PI,abs,pow}=Math

// Each row spans a single section of the body. The fish faces +X. The
// top and bottom surfaces are independent at the mouth and caudal peduncle.
function trunk(skin,stations,shade) {
  const section=profile(stations),x0=stations[0][0],x1=stations.at(-1)[0]
  let width,top,base
  skin.grid(74,112,(u,v)=>{
    const x=x0+v*(x1-x0),a=TAU*u
    if(u===0)[width,top,base]=section(x)
    const y=(top+base+sin(a)*(top-base))*.5,z=cos(a)*width
    return [x,y,z,...shade(x,sin(a),a)]
  })
}

// Rays fan out from a short base, not from one point. Ridges add relief to
// the membrane even when viewed from a grazing angle.
function membrane(tissue,count,curve,color,density=1) {
  tissue.grid(count*5,16,(u,v)=>{
    const rib=pow(.5+.5*cos(TAU*count*u),4)
    return [...curve(u,v,rib),color,density*(.68+rib*.57+.21*v)]
  },false)
}
const iridescence=`
  float brightLine=pow(fresnel,2.);
  outgoingLight+=vec3(.028,.055,.062)*brightLine;
`

function greenLenses(fish) {
  const lenses=[]
  for(const s of [-1,1]) {
    const eye=group(fish,'管状眼',.319,-.063,s*.057)
    const tube=new Tissue(),lens=new Tissue()
    // The lens looks up through the dome. The two dark pits near the
    // rostrum are olfactory organs, deliberately separate from these eyes.
    tube.grid(48,18,(u,v)=>{
      const a=TAU*u,r=.044+.009*pow(sin(PI*v*.64),.76)
      return [r*cos(a)-.028*(1-v),.116*v+.005*cos(a),r*sin(a),0x2c313e,.69+.38*v+.044*cos(24*a)]
    })
    tube.grid(48,7,(u,v)=>{
      const a=TAU*u,b=v*TAU,r=.049+.0027*cos(b)
      return [r*cos(a),.115+.005*cos(a)+.0029*sin(b),r*sin(a),0x869489,.51+.33*sin(a)]
    })
    tube.oval([0,.042,0],[.043,.06,.041],0x1b2131,26)
    lens.grid(56,28,(u,v)=>{
      const a=TAU*u,b=v*PI*.5,r=.048*cos(b)
      return [r*cos(a),.114+.031*sin(b)+.005*cos(a)*cos(b),r*sin(a),0x548836,.25+.09*sin(a*8)*cos(b)+.63*v]
    })
    tube.mesh(eye,'反射层与眼杯',{shine:58,pattern:'diffuseColor.rgb*=.7+.68*pigment(p*65.);'})
    lens.mesh(eye,'黄绿色晶状体',{shine:134,specular:0x557653,soft:.18,
      pattern:'diffuseColor.rgb*=.53+.59*pigment(p*55.);',
      finish:'outgoingLight+=vec3(.02,.043,.045)*fresnel;'})
    lenses.push(eye)
  }
  return t=>{
    const dip=.37*pow(.5+.5*cos(.51*t+1.3),7)
    for(const eye of lenses)eye.rotation.z=-.10-dip
  }
}

export function barreleye(root) {
  const label='管眼鱼',L=.131,focus=group(root,label,0,0,-.50,L)
  const flesh=new Tissue(),dome=new Tissue(),fins=new Tissue(),snout=new Tissue()
  const time={value:0}
  trunk(flesh,[
    [-.346,0,.014,.014],[-.334,.012,.055,-.024],[-.28,.025,.057,-.043],[-.22,.057,.083,-.076],
    [-.126,.093,.116,-.108],[.02,.129,.149,-.139],[.118,.141,.157,-.151],
    [.16,.142,.153,-.153],[.178,.14,.139,-.152],[.2,.139,.082,-.149],
    [.234,.134,-.019,-.147],[.278,.128,-.065,-.139],[.337,.117,-.069,-.131],
    [.386,.096,-.066,-.116],[.441,.064,-.066,-.107],[.479,.032,-.069,-.094],[.489,0,-.077,-.079]
  ],(x,s)=>[0x382e2f,.31+.39*(s+1)])
  const moveTail=`
    float weight=clamp((.045-p.x)/.545,0.,1.);
    float phase=5.10*bioTime-5.2*weight;
    p.z+=.056*weight*weight*sin(phase)*(.65+.35*cos(.58*bioTime));
    p.x+=.005*weight*weight*cos(phase);
  `
  flesh.mesh(focus,'黑褐色鳞被和银色下颌',{time,flex:moveTail,shine:27,soft:.07,
    pattern:`
      float boundary=p.x+.042*p.y+.042*(pigment(p*18.)-.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.114,.105),smoothstep(.093,.213,boundary));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.175,.19,.212),smoothstep(.208,.30,boundary));
      float scaleRow=sin(167.*p.y+4.*p.x);
      float fleck=pow(.5+.5*cos(186.*p.x+2.65*scaleRow-21.*p.y),6.);
      float dist=pigment(p*32.);
      diffuseColor.rgb*=(.74+.51*dist)*(.72+.46*pigment(p*198.));
      diffuseColor.rgb+=vec3(.004,.004,.007)*fleck*(1.-smoothstep(.10,.23,p.x));
    `})
  trunk(dome,[
    [.135,.08,.134,-.036],[.172,.135,.155,-.091],[.249,.144,.145,-.113],
    [.305,.146,.132,-.139],[.378,.136,.109,-.129],[.428,.113,.072,-.117],
    [.467,.078,.022,-.105],[.49,.036,-.039,-.096],[.495,0,-.067,-.067]
  ],(_,s)=>[0xa6d7f1,.72+.15*s])
  dome.mesh(focus,'透明头罩',{shine:88,specular:0xb9d6ee,side:FrontSide,opacity:.20,order:5,
    finish:`
      vec3 watch=normalize(vViewPosition);
      vec3 R=reflect(-watch,normal);
      float stripe=pow(max(0.,dot(R,normalize(vec3(-.36,.83,.36)))),25.);
      float cloud=.47+.65*pigment(p*28.)+.25*pigment(p*82.);
      float cheek=1.-smoothstep(-.034,.053,p.y+.055*abs(p.z)-.029*cloud);
      float glare=exp(-1550.*abs((p.y+.037)*(p.y+.037)))*(1.-smoothstep(.355,.442,p.x));
      outgoingLight*=vec3(.165,.17,.204)*cloud;
      outgoingLight+=vec3(.059,.11,.145)*pow(fresnel,1.5)+vec3(.62,.89,.96)*stripe;
      outgoingLight+=vec3(.026,.034,.047)*cheek*(.69+.53*pigment(p*62.));
      outgoingLight+=vec3(.045,.054,.066)*glare*cloud;
      diffuseColor.a=clamp(.19+.36*fresnel*fresnel+.39*stripe+.53*cheek,.08,.90)*cloud;
    `})
  const scan=greenLenses(focus)
  snout.oval([.47,-.075,0],[.029,.008,.037],0x9c9288,24)
  snout.oval([.47,-.086,0],[.029,.005,.037],0x877468,24)
  snout.strand([[.478,-.082,-.037],[.496,-.081,-.026],[.499,-.081,0],[.496,-.081,.026],[.478,-.082,.037]],.002,0x393d45)
  snout.strand([[.171,.146,0],[.253,.082,0],[.31,.032,0],[.4,-.009,0],[.474,-.06,0]],
    [.002,.001,.001,.002,.003],0x404854)
  for(const s of [-1,1]) {
    // Recessed olfactory pit on a sloping bed of tissue at the anterior edge.
    snout.oval([.43,-.040,.077*s],[.035,.027,.018],0x505863,24,-.21,.65*s)
    snout.oval([.444,-.036,.089*s],[.019,.016,.008],0x131424,22,-.21,.68*s)
    snout.strand([[.155,.10,.083*s],[.209,.079,.068*s],[.246,.024,.053*s],[.273,-.017,.042*s]],
      [.0016,.001,.001,.001],0x535b60)
    snout.strand([[.135,.078,.121*s],[.166,-.021,.143*s],[.178,-.098,.119*s],[.136,-.147,.034*s]],
      [.002,.003,.003,.001],0x302c2e)
  }
  snout.mesh(focus,'唇缘、嗅窝与头罩隔膜',{soft:.09,specular:0x1b1d24})
  membrane(fins,24,(u,v,rib)=>{
    const k=u*2-1
    return [-.29-v*(.147+.069*pow(abs(k),1.1)-.038*pow(k,10)),k*(.032+.122*v)+.011,.003*finRipple(k,v,rib)]
  },0x728ea4)
  membrane(fins,14,(u,v,rib)=>[
    -.06-.14*u-.086*v*sin(PI*u),.109-.05*u+v*(.025+.084*pow(sin(PI*u),.78)),.0025*finRipple(u,v,rib)
  ],0x56403c)
  membrane(fins,18,(u,v,rib)=>[
    -.018-.157*u-.103*v,-.09+.011*u-v*(.055+.064*sin(PI*u)),.003*finRipple(u,v,rib)
  ],0x654e46)
  fins.mesh(focus,'分叶尾鳍、背鳍和臀鳍',{time,flex:moveTail,shine:49,soft:.25,finish:iridescence,opacity:.6,
    pattern:'diffuseColor.rgb*=.53+.53*pigment(p*41.);'})
  const fans=[]
  for(const side of [-1,1]) {
    const hinge=group(focus,'胸鳍根',.12,-.034,side*.123)
    const fin=new Tissue()
    membrane(fin,17,(u,v,rib)=>{
      const a=.04+u*1.34,w=.087+.082*pow(sin(PI*u),.64)
      return [-w*cos(a)*v-.024*(1-u),-.028*v+.021*sin(PI*u)*v+.003*finRipple(u,v,rib),
        side*(w*sin(a)*v-.002)]
    },0x6f665e)
    fin.mesh(hinge,'胸鳍条',{opacity:.76,soft:.23,finish:iridescence})
    fans.push([hinge,side])
    const pelvic=new Tissue()
    membrane(pelvic,20,(u,v,rib)=>{
      const r=.11+.155*pow(sin(PI*u),.68)
      const angle=.1+1.53*u
      return [.016-.027*u-v*(.062+r*cos(angle)), -.107-v*(.055+.067*sin(PI*u)+.026*u)+.004*finRipple(u,v,rib),
        side*(.026+.85*r*v*sin(angle))]
    },0x6b6351)
    pelvic.mesh(focus,'展开的腹鳍',{time,flex:moveTail+'p.y+=.042*sin(2.4*bioTime+10.*p.x)*smoothstep(.08,.20,abs(p.z));',
      opacity:.82,soft:.22,finish:iridescence})
  }
  function tick(t) {
    time.value=t
    scan(t)
    for(const [hinge,s] of fans)hinge.rotation.x=s*(.16+.36*sin(2.65*t+s*.16)+.07*sin(5.3*t))
    focus.rotation.set(.074*sin(.38*t),-.957+.694*sin(.29*t+.17),-.131+.089*sin(.43*t-.12),'YZX')
    focus.position.set(.039*sin(.34*t),.012+.016*sin(.48*t+.17),-.5+.023*sin(.34*t+.5))
  }
  return {tick,focus,radius:L*.55,label,elevation:.32,azimuth:-.08}
}

function finRipple(u,v,rib) {
  return v*(rib+1.5*sin(u*5+v*1.8))
}

// Project a soft outline onto the flat sediment in the lander's footprint.
// The displaced tail uses the *same* deformation as the swimming membranes.
// No projected grid, textures or shadow map spanning kilometres are needed.
function projectedFry(root,time,wave,L){
  const mat=new ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    uniforms:{bioTime:time},
    vertexShader:`
      uniform float bioTime;
      varying vec2 fish;
      void main(){
        vec3 p=vec3(position.x,0.,-position.y);
        fish=p.xz;
        ${wave}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 fish;
      void main(){
        float x=fish.x,y=abs(fish.y);
        float head=length(vec2(x-.24,y*1.68))-.216;
        float stem=y-.022-.106*smoothstep(-.43,.18,x);
        float vane=y-.042+.11*abs(x+.48);
        float fins=length(vec2(x-.105,y-.127))-.054;
        float d=min(min(head,fins),max(min(stem,vane),max(-.51-x,x-.195)));
        float umbra=1.-smoothstep(-.044,.033,d);
        float penumbra=1.-smoothstep(-.066,.118,d);
        gl_FragColor=vec4(.009,.018,.033,.69*umbra+.23*penumbra);
      }`
  })
  const patch=new Mesh(new PlaneGeometry(1.31,.65,48,1),mat)
  patch.name='着陆器光下的摆尾投影'
  patch.scale.setScalar(L*1.08)
  patch.position.y=mud+.00085
  patch.renderOrder=-2
  root.add(patch)
  return patch
}

export function snailfish(root) {
  const label='海沟狮子鱼科幼鱼',L=.100,focus=group(root,label,0,-.39,-.85,L)
  const skin=new Tissue(),fold=new Tissue(),features=new Tissue()
  const time={value:0}
  const sections=[
    [-.427,0,.001,.001],[-.414,.004,.023,-.019],[-.306,.013,.035,-.023],[-.18,.029,.051,-.032],
    [-.065,.053,.069,-.052],[.04,.082,.089,-.077],[.122,.097,.106,-.102],
    [.247,.112,.115,-.108],[.344,.096,.092,-.086],[.409,.068,.057,-.072],
    [.441,.044,.035,-.051],[.452,0,-.016,-.017]
  ]
  const frame=profile(sections)
  trunk(skin,sections,(x,s)=>[0xc4c4dc,.71+.10*s])
  const wave=`
    float d=clamp((.21-p.x)/.721,0.,1.);
    float f=4.3*bioTime-6.2*d;
    p.z+=d*d*sin(f)*(.090+.034*sin(.35*bioTime));
    p.x+=d*d*.037*(1.-.69*cos(2.*f));
  `
  skin.mesh(focus,'粉白头部和收细的尾柄',{time,flex:wave,shine:21,soft:.41,
    pattern:`
      float flank=exp(-abs(p.y+.008)*48.)*(1.-smoothstep(.02,.18,p.x));
      diffuseColor.rgb*=mix(vec3(1.,.81,.92),vec3(.72,.84,1.12),smoothstep(-.05,.09,p.y));
      diffuseColor.rgb=mix(vec3(.151,.199,.511),diffuseColor.rgb,smoothstep(-.37,.22,p.x));
      diffuseColor.rgb*=.84+.36*smoothstep(.18,.40,p.x);
      diffuseColor.rgb*=.77+.24*pigment(p*18.)+.088*pigment(p*172.);
      diffuseColor.rgb+=vec3(.07,-.022,-.015)*flank;
    `})
  for(const s of [-1,1]) {
    features.oval([.343,.041,.082*s],[.020,.018,.011],0x85909f,18,0,-s*.30)
    features.oval([.348,.042,.087*s],[.013,.012,.010],0x242235,16)
    features.oval([.351,.046,.096*s],[.003,.003,.002],0x90a6b6,10)
    features.strand([[.253,.02,s*.109],[.233,-.026,s*.109],[.242,-.065,s*.087],[.272,-.086,s*.062]],
      [.0015,.005,.004,.001],0xc48080)
    // Each paired fin has a rounded upper and a longer, separated lower lobe.
    membrane(fold,24,(u,v,rib)=>{
      const a=.06+1.24*u
      const w=.080+.151*pow(sin(PI*u),.68)-.047*Math.exp(-((u-.6)**2)*115)
      return [.239-v*w*cos(a),-.005-.036*u-v*w*(.08+.51*u)+rib*.0025,
        s*(.088+.70*v*w*sin(a)+.009*v*sin(7*u))]
    },0xcaccdd)
    membrane(fold,46,(u,v,rib)=>{
      const x=.16-.559*u,[,top,bottom]=frame(x)
      const h=.89*(s===1?top:bottom)
      const tip=s*(.093-.068*u+.047*pow(sin(PI*u),.61))
      return [x-.056*v,h+(tip-h)*v,.003*finRipple(u,v,rib)]
    },0x9eb3db)
  }
  membrane(fold,14,(u,v,rib)=>[-.373-.14*v*(.62+.42*sin(u*PI)),(2*u-1)*(.015+.032*v),.002*finRipple(u,v,rib)],0x9eaed1)
  features.strand([[.397,-.031,.076],[.442,-.026,.04],[.453,-.022,0],[.442,-.026,-.04],[.397,-.031,-.076]],
    [.001,.0026,.003,.0026,.001],0xad7375)
  features.mesh(focus,'细小深色眼、鳃缝与吻部',{shine:65})
  fold.mesh(focus,'连续鳍褶和扇形胸鳍',{time,opacity:.63,soft:.14,flex:wave+`
    p.y+=smoothstep(.10,.205,abs(p.z))*.030*sin(5.4*bioTime+8.*p.x);
  `})
  const patch=projectedFry(root,time,wave,L)
  function tick(t) {
    time.value=t
    // Opening traverse from left to right like the 8,336 m lander shot.
    // Continue around a narrow ellipse to keep the subject within reach.
    const a=.206*t-.914
    focus.position.set(.126*sin(a),-.422+.011*sin(.57*t),-.89+.049*cos(a))
    const heading=Math.atan2(.049*sin(a),.126*cos(a))
    focus.rotation.set(.08*cos(a),heading,.057*cos(.57*t),'YZX')
    patch.rotation.y=heading
    patch.position.x=focus.position.x+.016
    patch.position.z=focus.position.z-.029
  }
  return {tick,focus,radius:.057,label,elevation:.24}
}
