import * as T from 'three'
import {form,turn} from './fish-form.js'

const {sin,cos,PI}=Math
const {smoothstep}=T.MathUtils

// The partUV attribute carries the tissue, its two surface coordinates and
// the amount of trailing motion. All dimensions are relative to the mantle.
function bell(fine){
  const g=form()
  // 0HOLuxkHArQ and 9W7TpikX8Lw in evidence.js: a low translucent disc,
  // then a deeper hood with an inner stomach and a scalloped outer margin.
  g.patch(fine?72:24,fine?14:7,(u,v)=>{
    const a=u*turn,b=v*1.76
    const r=.495*sin(b)*(1.+.035*cos(12*a)*v*v)
    return [r*cos(a),.31*cos(b)+.019*cos(12*a)*v**4,r*sin(a),0xc6d9ff,0,u,v,0]
  })
  g.ellipsoid(0,.066,0,.094,.161,.096,0xffb174,1,fine?18:8)
  for(let j=0;j<8;j++){
    const a=(j+.5)*turn/8
    // Radial organs seen through the clear dome. Their bases connect to
    // the stomach, while the rounded tips end just inside the margin.
    g.patch(fine?5:3,fine?8:3,(u,v)=>{
      const q=.028*Math.sqrt(sin(v*PI)),r=.064+.232*v
      const w=q*cos(u*turn)
      return [r*cos(a)-w*sin(a),.059+.087*sin(v*PI)+q*sin(u*turn),
        r*sin(a)+w*cos(a),0xff995c,1,u,v,0]
    })
  }
  for(let j=0;j<12;j++){
    const a=j*turn/12,reach=.47+.46*(.5+.5*cos(j*14.15))
    g.patch(fine?4:3,fine?18:6,(u,v)=>{
      const b=a+.143*sin(4*v+j)*v,r=.502+.164*sin(v*2.98)+.044*v
      const width=(.013-.009*v)*(1.+.89*smoothstep(v,.87,1))
      return [r*cos(b)+width*cos(u*turn),-.043-reach*v+.106*sin(v*5.6),
        r*sin(b)+width*sin(u*turn),0xc7ddff,2,u,v,v]
    })
  }
  return g.geometry(.3)
}

function comb(fine){
  const g=form()
  // Draw the internal canal before the translucent mantle, allowing all
  // eight comb rows to stay visible over the much darker central tissue.
  g.patch(fine?16:8,fine?14:7,(u,v)=>{
    const a=u*turn,b=v*PI,r=.176*sin(b)**.81*(.92+.14*cos(b)-.16*cos(3*b))
    return [r*cos(a),.024+.338*cos(b),.84*r*sin(a),0x660925,4,u,v,0]
  })
  if(fine)for(const x of [-1,1])for(const z of [-1,1]){
    g.rod(Array.from({length:13},(_,i)=>{
      const v=i/12
      return [x*(.063+.172*sin(2.79*v)),.259-.596*v,z*.105*cos(3.41*v),.014-.008*v]
    }),0x921531,4,4)
  }
  // 6luG9mDaGgw: eight rows run from one tapered pole to two rounded
  // lobes. A depression between the oral lobes is visible in silhouette.
  g.patch(fine?48:16,fine?24:10,(u,v)=>{
    const a=u*turn,h=sin(v*PI),lobe=smoothstep(v,.43,.82)
    const r=.405*h**.72*(.56+.81*v+.029*cos(8*a))
    const notch=lobe*Math.exp(-95*(r*cos(a))**2)
    return [r*cos(a),.51*cos(v*PI)+.186*notch,
      .87*r*sin(a)*(1-.54*notch),0x611027,3,u,v,lobe]
  })
  return g.geometry(.1)
}

function chain(long=false){
  const g=form()
  // jnJE37twrzk / rm8oit09pGs: short open arcs of a colony, not separate
  // beads. The spacing changes along the common, slightly buckled stem.
  // Longer individuals carry additional feeding units; a zooid stays
  // the same size along either colony. See rm8oit09pGs at 0:04–0:09.
  const steps=long?96:34,part=long?8:5
  function stem(v){
    const a=(long?7.81:5.45)*v,r=(.167+.339*v+.013*sin(16.5*v))*(long?2.22:1)
    return [cos(a)*r,.079*sin(4*a)-.062*v,r*sin(a)]
  }
  g.rod(Array.from({length:steps+1},(_,i)=>[...stem(i/steps),.0084]),0xc6def4,part,4)
  for(let i=0;i<steps;i++){
    const v=(i+.28+.22*sin(i*5.4))/steps
    const [x,y,z]=stem(v),a=v*(long?7.81:5.45)+.31*sin(i*2.79),s=i%2?1:-1
    const n=.04+.042*(.5+.5*cos(1.4*i))
    g.patch(4,4,(u,w)=>{
      const r=.014*sin(PI*w)**.6,arm=.025*w*s
      return [x+arm*cos(a)+r*cos(u*turn),y-n*w,z+arm*sin(a)+r*sin(u*turn),0xf8dcc5,part+1,v,w,w]
    })
    if(i%3===0)g.patch(1,5,(u,w)=>{
      const r=.0027*(2*u-1)+.035*sin(4*w)*s
      return [x+r*cos(a),y-.145*w,z+r*sin(a),0xb7e4ec,part+2,v,w,w]
    })
  }
  return g.geometry(.18)
}

const vertex=`
  attribute vec4 partUV;
  attribute vec3 drift;
  uniform float swimTime;
  varying vec4 surface;
  varying vec3 pigment;
  varying float cycle;
`
const movement=`
  #include <begin_vertex>
  surface=partUV;
  pigment=drift;
  float kind=partUV.x;
  float weight=partUV.w;
  cycle=swimTime*(1.2+.58*drift.x)+6.283185*drift.x;
  if(kind<2.5){
    float squeeze=pow(.5+.5*sin(cycle-.51*weight),2.);
    float edge=1.-smoothstep(-.08,.31,position.y);
    transformed.xz*=1.-.175*squeeze*edge;
    transformed.y=position.y*(.66+.92*drift.z+.22*squeeze);
    if(kind>1.5){
      transformed.x+=weight*(.37+.103*sin(cycle-weight*4.));
      transformed.z+=weight*(.16+.091*cos(cycle-weight*3.1));
    }
  }else if(kind<4.5){
    transformed.x*=1.+.06*weight*sin(cycle*.85);
    transformed.z+=.054*weight*cos(cycle*.77+weight*2.5);
  }else{
    // Coiled and extended colonies share the same stem and attachment
    // coordinates, so the attached zooids follow the bend of the stem.
    float v=partUV.y;
    float extent=kind>7.5?2.22:1.;
    float a=(kind>7.5?7.81:5.45)*v;
    float r=extent*(.167+.339*v+.013*sin(16.5*v));
    vec2 axis=r*vec2(cos(a),sin(a));
    vec2 uncoiled=extent*vec2(.17*cos(7.1*v+.27*cycle),1.31*v-.64);
    transformed.xz+=(uncoiled-axis)*smoothstep(.12,.86,drift.x);
    transformed.y+=.049*sin(5.*position.z+cycle*.55);
    transformed.x+=.037*weight*sin(cycle-weight*2.);
  }
`
const tissue=`
  float kind=surface.x;
  if(kind>7.5)kind-=3.;
  float u=surface.y, v=surface.z;
  float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
  float lamp=beamGain*pow(max(0.,dot(mat3(viewMatrix)*spotAxis,-normalize(vViewPosition))),7.);
  float alpha=.63;
  vec3 glow=vec3(0.);
  float warm=pigment.z;
  if(kind<.5){
    float vein=pow(abs(cos(25.13274*u)),42.)*smoothstep(.16,.44,v);
    float lip=smoothstep(.87,.98,v);
    float groove=1.-smoothstep(.018,.045,abs(v-.76));
    alpha=.26+.44*rim+.33*vein+.37*lip+.20*groove;
    outgoingLight*=mix(vec3(.84,.93,1.),vec3(1.5,.27,.18),warm);
    float fibres=.5+.5*sin(276.46*u+1.2*cos(v*5.4));
    glow=mix(vec3(.20,.42,.72),vec3(.86,.129,.047),warm)*(.26+rim+.49*vein+.27*lip*(.7+.3*fibres));
  }else if(kind<1.5){
    outgoingLight*=mix(vec3(.94,.86,1.6),vec3(.71,.114,.09),warm);
    glow=mix(vec3(.36,.19,.32),vec3(.47,.035,.013),warm);
  }else if(kind<2.5){
    glow=vec3(.24,.39,.59)*(.62+rim);
    alpha=.76-.145*v;
  }else if(kind<3.5){
    // Rows carry a travelling succession of fine comb plates. Reduce
    // modulation below pixel scale to avoid blinking at a distance.
    float row=abs(fract(u*8.+.5+.071*sin(v*4.3))-.5);
    float ridge=(1.-smoothstep(.027,.076+min(.19,4.*fwidth(u)),row))*
                smoothstep(.11,.21,v)*(1.-smoothstep(.81,.94,v));
    float wave=v*28.-cycle*.73;
    float glint=.5+.5*cos(wave*6.283185);
    glint=mix(glint,.5,smoothstep(.17,.64,fwidth(wave)));
    vec3 spectrum=.47+.5*cos(21.*v-1.47*cycle+vec3(.1,2.19,4.28)+2.4*u);
    alpha=.59+.17*rim+.32*ridge;
    glow=vec3(.13,.014,.044)*(.46+rim)+ridge*(.55+glint)*(spectrum+vec3(.18,.41,.55));
  }else if(kind<4.5){
    alpha=.74;
    outgoingLight*=.18;
    glow=vec3(.106,.002,.018)*(.8+.39*sin(17.*u+3.*v));
  }else{
    alpha=kind>6.5?.49:.69;
    glow=mix(vec3(.15,.25,.37),vec3(.24,.155,.102),pigment.x)*(.85+.38*sin(cycle-14.*u));
  }
  // The ship's actual searchlight picks out transparent folds. The
  // background light alone cannot make a chain glow across the frame.
  outgoingLight*=1.+.36*lamp+.21*fillLevel;
  outgoingLight+=glow*(.48+.78*fillLevel+1.78*lamp);
  diffuseColor.a*=min(.99,alpha*(1.+.33*lamp))*pigment.y;
  #include <opaque_fragment>
`

export function plankton(type,clock,fine){
  const geometry={bell,comb,chain,train:()=>chain(true)}[type](fine)
  const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x94bbd9,shininess:36,
    side:T.DoubleSide,transparent:true,depthWrite:false})
  material.forceSinglePass=true
  material.customProgramCacheKey=()=>'pelagic-plankton'
  material.onBeforeCompile=shader=>{
    shader.uniforms.swimTime=clock
    shader.vertexShader=vertex+shader.vertexShader.replace('#include <begin_vertex>',movement)
    shader.fragmentShader=`
      varying vec4 surface;
      varying vec3 pigment;
      varying float cycle;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',tissue)
  }
  return {geometry,material}
}
