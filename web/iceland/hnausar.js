import * as T from 'three'
import {batch,random,tau} from '../outside-art.js'
import survey from './map.json'
import {shared} from './light.js'

// Staðfangaskrá 10158570, OSM node 11258135534. Local +Z looks out of the
// middle pane. Approximate bearing from the skyline through the windows
// and the old light sectors. The address is a point, not a surveyed footprint.
const east=759.035,north=2228.391,bearing=52*Math.PI/180
const C=Math.cos(bearing),S=Math.sin(bearing)
const trim=0x3c4146,quartz=0xede6d2,obsidian=0x373c42

const lighting=shared+`
uniform sampler2D reliefShade;
uniform vec3 craft;
uniform float flying;
vec3 illuminate(vec3 linear,vec3 n,float direct){
  vec2 tc=vec2(.5-p.x*.0001,(p.z+3000.)/9000.);
  vec3 vis=hillside(p,texture2D(reliefShade,tc).rg);
  vec3 col=surface(linear,n,direct*dot(lightMix,vec3(vis.xy,1.)));
  return col*vis.z*shipShadow(p,craft,flying);
}
`
const buildingVertex=`
attribute vec3 tint,pattern;
varying vec3 p,N,colorAt,style;
void main(){
  p=position;N=normal;colorAt=tint;style=pattern;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const buildingFragment=lighting+`
varying vec3 colorAt,style;
uniform float plinth;
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  vec3 n=normalize(gl_FrontFacing?N:-N);
  vec2 uv=style.xy;
  float height=p.y-plinth;
  float fine=1.-smoothstep(11.,38.,dist);
  float grit=noise(uv*251.)-.5;
  float age=fbm(uv*vec2(16.,5.))-.5;
  float salt=fbm(uv*vec2(59.,9.))-.5;
  vec3 base=colorAt;
  float opacity=1.;
#ifdef PANE
  // A real aperture behind each pane. The keeper's lamp is out of service.
  vec3 r=reflect(ray,n);
  vec2 st=vec2(atan(r.x,r.z)*(.5/PI),asin(clamp(r.y,0.,1.))*(2./PI));
  vec3 sky=mist(r);
  if(lightMix.x>.001){
    vec3 d=texture2D(daySky,st+vec2(.263+seconds*.000028,0.)).rgb;
    sky=mix(sky,(exp2(d*(255./68.))-1.)*vec3(.47,.52,.56),lightMix.x);
  }
  float grazing=pow(1.-clamp(abs(dot(n,ray)),0.,1.),1.29);
  float rim=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  float stain=(1.-smoothstep(.0,.09,rim))*(.34+.84*salt);
  vec3 glass=mix(illuminate(vec3(.042,.054,.049),vec3(0.,1.,0.),.63),
                 sky,smoothstep(-.07,.09,r.y));
  vec3 col=glass*(.329+1.48*grazing)+mist(ray)*(.014+.054*stain);
  col*=1.+fine*(.129*salt+.097*grit+.089*age);
  opacity=clamp(.378+.73*grazing+(.29*stain+.071*salt+.06*grit)*fine,.24,.96);
#else
  float sheen=.0;
  float shadow=1.;
  if(style.z>.5&&style.z<1.5){
    // Fine horizontal ribs of the restored cladding. Filter the folds and
    // fasteners separately before either becomes smaller than a pixel.
    float row=(height-.56)*(12./.455);
    float resolved=1.-smoothstep(.16,.61,fwidth(row));
    float wave=cos(2.*PI*row);
    float rib=abs(fract(row+.5)-.5);
    float fold=1.-smoothstep(.047,.213,rib);
    n=normalize(n+vec3(.0,.151*wave*resolved,.0));
    vec2 pin=vec2((uv.x-.062)/.696,(row-2.22)/6.);
    vec2 gap=(fract(pin+.5)-.5)*vec2(.696,.2275);
    float bolt=(1.-smoothstep(.0027,.006+fwidth(uv.x),length(gap)))*
               (1.-smoothstep(.004,.014,fwidth(uv.x)));
    base*=1.+resolved*(.043*wave-.166*fold)-.46*bolt;
    base*=1.+fine*(.089*age+.063*grit+.111*salt);
    base*=.66+.34*smoothstep(.0,.16,2.835-height);
    base*=.74+.26*smoothstep(-.26,.47,height+.11*age);
    shadow=smoothstep(.018,.214,2.835-height);
    sheen=.054+.034*wave*resolved;
  }else if(style.z>1.5&&style.z<2.5){
    // Cast concrete on the reveals, plinth, and the sheltered inside.
    base*=.96+fine*(.28*age+.21*grit+.16*salt);
    base*=1.-.26*(1.-smoothstep(.51,.92,height));
    shadow=.19;
  }else if(style.z>2.5&&style.z<4.5){
    // The sash has weathered unlike the newly fitted steel sheets.
    float oxide=smoothstep(-.051,.28,age+.41*grit+.62*salt);
    base=mix(base,vec3(.092,.059,.037),oxide*.77);
    base*=.81+.54*age+.49*grit+.57*salt;
    sheen=.061+.082*oxide;
    shadow=.23;
  }else if(style.z>4.5&&style.z<5.5){
    // Sky reflected by the glass rings of the Fresnel lens.
    float glint=smoothstep(.87,.998,abs(dot(reflect(ray,n),normalize(vec3(-.71,.18,.36)))));
    base*=.24+.51*max(.0,n.y)+.89*glint;
    sheen=.19+.27*glint;
    shadow=.0;
  }else if(style.z>5.5&&style.z<6.5){
    float timber=fbm(uv*vec2(12.1,3.4));
    base*=.63+.89*timber+.264*grit+.25*salt;
    shadow=.31;
  }else if(style.z>7.5){
    // Weathered concrete under the charcoal top coat. A folded drip
    // edge catches light around the outside of the flush roof.
    float wash=fbm(uv*vec2(2.49,1.4));
    float drip=max(abs(uv.x)-1.,max(abs(uv.y)-2.,.7071*(abs(uv.x)+uv.y-2.4)));
    float border=smoothstep(.081,.132,drip);
    base*=.72+.45*wash+.27*age+.246*grit+.19*salt+.26*border;
    base+=vec3(.034,.03,.021)*smoothstep(.57,.93,wash+.31*age+.21*grit);
    sheen=.045+.047*border;
  }else if(style.z>6.5){
    base=pastureTint(base*(.31+1.07*uv.y));
    n=normalize(n*.36+vec3(.0,.87,.0));
  }else{
    base*=1.+fine*(.151*age+.097*grit+.126*salt);
    sheen=.03;
  }
  vec3 col=illuminate(base,n,shadow);
  float edge=pow(1.-clamp(abs(dot(ray,n)),0.,1.),3.);
  vec3 r=reflect(ray,n);
  col+=mist(r)*sheen*(.115+.67*edge)*smoothstep(-.27,.34,r.y);
#endif
  gl_FragColor=vec4(air(col,ray,dist),opacity);
  #include <colorspace_fragment>
}`

// Ground is sloping. The six courses, including the projecting black
// foundation, are level. The 4 x 2 x 3 m concrete shell has two clipped
// corners, with side, diagonal and end panes recessed into the fourth seam.
function lighthouse(group,uniforms,base,h){
  const shell=batch(),glass=batch()
  const eaves=2.835,floor=.56,pitch=.455
  const sill=floor+3*pitch,lintel=sill+pitch
  // Offsetting a 45 degree corner moves its ends by (sqrt(2)-1)*d.
  function plan(d){
    const x=1+d,z=2+d,t=d*(Math.SQRT2-1),cut=1.4+t,tip=.4+t
    return [[-x,-z],[-x,.79],[-x,cut],[-tip,z],[tip,z],[x,cut],[x,.79],[x,-z]]
  }
  const at=([x,z],y)=>[x,y,z]
  const between=([x,z],[u,v],a)=>[x+(u-x)*a,z+(v-z)*a]
  function face(a,b,y,h,color,kind=0,light=1){
    const w=Math.hypot(b[0]-a[0],b[1]-a[1])
    shell.quad(at(a,y),at(b,y),at(b,y+h),at(a,y+h),color,light,w,h,kind)
  }
  function band(r0,y,r1,top,color,light=1){
    const a=plan(r0),b=plan(r1)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      shell.quad(at(a[i],y),at(a[j],y),at(b[j],top),at(b[i],top),color,light,
        Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1]),Math.hypot(top-y,r1-r0))
    }
  }
  function lid(d,y,color,light,kind=0){
    // Leave out the two collinear points at the window starts.
    shell.facet(plan(d).filter((_,i)=>i!==1&&i!==6).map(([x,z])=>[x,y,z,x,z]),color,light,kind)
  }
  const outline=plan(0),inside=plan(-.146),edge=plan(.008),plinth=plan(.082),strip=plan(.091)
  const inner=plan(-.071),clear=plan(-.079)
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    const a=outline[i],b=outline[j],bay=i>=1&&i<=5
    const l=Math.hypot(a[0]-b[0],a[1]-b[1])
    const A=edge[i],B=edge[j]
    face(plinth[i],plinth[j],-.69,1.185,obsidian,1)
    if(i!==1&&i!==6)face(strip[i],between(strip[i],strip[j],.049/l),-.69,1.185,trim)
    if(j!==1&&j!==6)face(between(strip[i],strip[j],1-.049/l),strip[j],-.69,1.185,trim)
    for(let k=0;k<5;k++){
      if(bay&&k===3)continue
      const y=floor+pitch*k,c=k%2?obsidian:quartz
      face(a,b,y,pitch,c,1)
      // Pressed corner flashings cover the ends of each horizontal sheet.
      if(i!==1&&i!==6)face(A,between(A,B,.042/l),y,pitch,c)
      if(j!==1&&j!==6)face(between(A,B,1-.042/l),B,y,pitch,c)
    }
    const L=inside[i],R=inside[j],lime=0x92a8a7
    face(L,R,floor,bay?sill-floor:eaves-floor,lime,2,.51)
    if(!bay)continue
    face(L,R,lintel,eaves-lintel,lime,2,.38)
    // The deep sills, reveals and weathered copper sash are separate from
    // the glass. They occlude the burner as the pilot crosses a mullion.
    for(const y of [sill,lintel]){
      shell.quad(at(A,y),at(B,y),at(R,y),at(L,y),trim,.76,l,.155,2)
      face(A,B,y-.017,.034,trim)
    }
    if(i===1)face(A,L,sill,pitch,trim)
    if(i===5)face(R,B,sill,pitch,trim)
    const u=inner[i],v=inner[j],copper=0x6b5145
    face(u,v,sill,.042,copper,3)
    face(u,v,lintel-.041,.041,copper,3)
    face(u,between(u,v,.038),sill+.042,pitch-.083,copper,3)
    face(between(u,v,.962),v,sill+.042,pitch-.083,copper,3)
    const p=clear[i],q=clear[j]
    glass.quad(at(p,sill),at(q,sill),at(q,lintel),at(p,lintel),0xffffff,1,1,1)
    for(const y of [sill+.033,lintel-.047]){
      const lip=plan(-.064),l=lip[i],r=lip[j]
      face(l,r,y,.011,0x95877a)
      for(const t of [.043,.286,.531,.763,.956]){
        const [x,z]=between(l,r,t)
        shell.pebble(x,y-.014,z,.0052,.0052,.0052,0xb5aa99)
      }
    }
  }
  band(.082,.495,.081,.524,trim)
  band(.081,.524,0,.56,trim)
  lid(-.14,floor,0x8d9392,.61)
  band(0,eaves,.18,eaves+.059,0x252829,.57)
  band(.18,eaves+.059,.18,2.992,trim)
  band(.18,2.992,.157,3,0x4b5155)
  lid(.157,3,0x474b4d,.93,8)
  lid(0,eaves,0x859a98,.34)

  // Landward service hatch, vent above the lintel, hinges and a mortise
  // latch. The rear is visible obliquely in the keeper's earlier picture.
  const box=shell.slab
  box(0,.546,-2.026,.884,1.887,.078,0x756c5e)
  box(0,.584,-2.068,.766,1.79,.024,0x4f4c44)
  for(let i=-3;i<=3;i++)box(i*.105,.592,-2.084,.102,1.769,.012,0x9e8c76,6)
  for(const x of [-.412,.412])box(x,.57,-2.083,.036,1.85,.045,0x776d5d)
  box(0,.537,-2.117,.917,.042,.123,0x777d7e)
  box(0,2.416,-2.062,.933,.025,.161,0x514c42)
  for(const y of [.766,2.105])box(-.281,y,-2.1,.251,.041,.021,0x2e3331)
  for(const y of [.766,2.105]){
    shell.tube(-.401,y-.039,-2.119,.017,.017,.116,0x524939)
    for(const x of [-.334,-.268,-.19])shell.pebble(x,y+.019,-2.111,.007,.007,.007,0xb7aa8e)
  }
  box(.287,1.388,-2.101,.052,.144,.02,0x292a29)
  box(.233,1.476,-2.134,.149,.022,.06,0xb1ada1)
  box(0,2.497,-2.033,.381,.242,.07,0x212422)
  for(let i=0;i<5;i++)box(0,2.506+.045*i,-2.082,.353,.021,.048,0x847d6c)
  for(const z of [-1.09,-.008]){
    shell.tube(-1.036,2.761,z,.046,.025,.063,0x55595a,10)
    shell.tube(-1.036,2.749,z,.047,.046,.013,0xa6a59b,10)
    shell.tube(-1.036,2.746,z,.041,.041,.005,0x1c1a19,10)
  }

  // Surviving acetylene optic, with an oxidised hood and concentric lens
  // edges. Only the sky and shared scene light can brighten these surfaces.
  const lamp=.973,brass=0x8c6647
  box(0,floor,lamp,.236,.941,.236,0x799190)
  function turn(y,r,t,height,color,kind=4){
    const at=(i,d,v)=>[d*Math.cos(i*tau/20),v,lamp+d*Math.sin(i*tau/20)]
    for(let i=0;i<20;i++)shell.quad(at(i,r,y),at(i+1,r,y),at(i+1,t,y+height),
      at(i,t,y+height),color,.93,r*tau/20,height,kind)
  }
  turn(1.5,.032,.028,.162,0x819493)
  turn(1.66,.187,.187,.043,0x604331)
  turn(1.703,.086,.078,.149,0x593028)
  for(const x of [-.132,.132])shell.tube(x,1.701,lamp,.011,.011,.193,brass)
  turn(1.841,.167,.171,.032,brass)
  turn(1.873,.121,.121,.353,0x273338)
  for(let k=0;k<11;k++){
    const y=1.873+.032*k,r=.163-.00071*(k-5)**2
    turn(y,.132,r,.006,0xa4afb1,5)
    turn(y+.006,r,r-.008,.022,0x9babad,5)
    turn(y+.028,r-.008,.132,.004,0x759698,5)
  }
  for(let i=0;i<6;i++)shell.tube(.17*Math.cos(i*tau/6),1.872,lamp+.17*Math.sin(i*tau/6),.007,.007,.356,brass)
  turn(2.224,.179,.179,.065,0x704f3e)
  turn(2.219,.181,.181,.009,0x97806c)
  turn(2.278,.186,.186,.009,0xaf8666)
  turn(2.289,.199,.074,.046,0x553729)
  turn(2.335,.071,.071,.061,0x412d25)
  turn(2.396,.096,.006,.043,0x402820)

  // Short, irregular shelter grass at the foot of the restored siding.
  const rnd=random(10158570)
  for(let i=0;i<226;i++){
    const x=7*rnd()-3.5,z=7.4*rnd()-3.7
    if(Math.abs(x)<1.08&&Math.abs(z)<2.08||z<0&&Math.abs(x)<.82)continue
    const bed=h(east-C*x+S*z,north+S*x+C*z)-base-.028
    const len=.054+.104*rnd()**1.57
    const tint=rnd()<.77?0x767438:0x9e8c57
    for(let j=0;j<6;j++){
      const a=rnd()*tau,u=x+.18*(rnd()-.5),v=z+.18*(rnd()-.5)
      const dx=.0078*Math.cos(a),dz=.0078*Math.sin(a)
      shell.facet([[u-dx,bed,v-dz,0,0],[u+dx,bed,v+dz,1,0],
        [u+.056+dz*6,bed+len*(.58+.81*rnd()),v-dx*8,1,1]],tint,.91,7)
    }
  }
  for(const [builder,pane] of [[shell,false],[glass,true]]){
    const geo=builder.geometry()
    geo.rotateY(-bearing).translate(-east,base,north)
    geo.computeVertexNormals()
    const mat=new T.ShaderMaterial({
      uniforms:{...uniforms,plinth:{value:base}},defines:pane?{PANE:1}:{},
      vertexShader:buildingVertex,fragmentShader:buildingFragment,
      transparent:pane,depthWrite:!pane,side:pane?T.FrontSide:T.DoubleSide
    })
    const obj=new T.Mesh(geo,mat)
    obj.name=pane?'Hnausaviti · 五面玻窗':'Grundarfjarðarviti · 旧灯塔'
    group.add(obj)
  }
}

// Walk clockwise from the north-west corner of the 1991 orthophoto.
// s is distance along the OSM shore, d is metres inland. Keep the measured
// 4 m surface as the elevation reference, including its tidal datum.
function coastline(){
  const way=id=>survey.shores.find(([key])=>key===id)[1].slice().reverse()
  const points=way(947806434).filter(([e,n])=>e>600&&n<=2405).concat(
    way(947806437).slice(1).filter(([,n])=>n>=1730))
  const segments=[]
  let length=0
  for(let i=1;i<points.length;i++){
    const [e,n]=points[i-1],[u,v]=points[i]
    const l=Math.hypot(u-e,v-n)
    segments.push({e,n,l,x:(u-e)/l,z:(v-n)/l,s:length})
    length+=l
  }
  function point(s,d){
    const i=segments.findIndex(a=>a.s+a.l>=s),a=segments[i]
    const t=s-a.s,b=t<a.l*.5?segments[i-1]:segments[i+1]
    const w=b?Math.max(0,.5-Math.min(t,a.l-t)/Math.min(16,a.l)):0
    const x=a.x*(1-w)+(b?.x||0)*w,z=a.z*(1-w)+(b?.z||0)*w
    const r=d/Math.hypot(x,z)
    return [a.e+a.x*t+z*r,a.n+a.z*t-x*r,Math.atan2(z,-x)]
  }
  function station(e,n){
    let best=Infinity,s=0,sign=1
    for(const a of segments){
      const x=e-a.e,z=n-a.n
      const t=T.MathUtils.clamp(x*a.x+z*a.z,0,a.l)
      const d2=(x-t*a.x)**2+(z-t*a.z)**2
      if(d2<best){best=d2;s=a.s+t;sign=x*a.z-z*a.x<0?-1:1}
    }
    return [s,Math.sqrt(best)*sign]
  }
  return {point,station}
}

const rockVertex=`
attribute vec4 block,axes,deposit;
varying vec3 p,N;
varying float root,tone;
uniform float screenHeight;
void main(){
  float dist=length(block.xyz-cameraPosition);
  float extent=max(block.w,axes.w)*screenHeight*projectionMatrix[1][1]/max(1.,dist);
  float amount=smoothstep(.49,1.61,extent);
  vec2 across=axes.xy,along=vec2(-across.y,across.x);
  vec2 local=position.xz;
  local.x+=deposit.w*(.123*position.z-.093*position.y);
  local.y+=deposit.w*(.074*position.x+.069*position.y);
  vec2 stepXZ=across*(local.x*block.w)+along*(local.y*axes.z);
  float rise=axes.w*position.y+dot(stepXZ,deposit.xy);
  p=block.xyz+amount*vec3(stepXZ.x,rise,stepXZ.y);
  vec2 side=across*normal.x/block.w+along*normal.z/axes.z-deposit.xy*normal.y/axes.w;
  N=normalize(vec3(side.x,normal.y/axes.w,side.y));
  tone=deposit.z;root=smoothstep(-.16,.87,position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const rockFragment=lighting+`
uniform sampler2D basalt,joints;
varying float root,tone;
vec3 stoneMap(sampler2D field,vec3 at,vec3 w){
  return texture2D(field,at.zy,-.43).rgb*w.x+
         texture2D(field,at.xz,-.43).rgb*w.y+
         texture2D(field,at.xy,-.43).rgb*w.z;
}
void main(){
  vec3 ray=p-cameraPosition;
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  vec3 w=abs(mix(face,normalize(N),.23));
  w=w*w*w;w/=max(.001,w.x+w.y+w.z);
  vec3 seams=stoneMap(joints,p*.163,w)-.5;
  vec3 chip=stoneMap(basalt,p*.715,w)-.323;
  vec3 n=normalize(mix(face,normalize(N),.49)+.34*seams+.28*chip);
  float wet=1.-smoothstep(.26,2.03,p.y+.46*seams.r);
  float shade=clamp(tone+.39*seams.g+.19*seams.r+.46*chip.g,.092,.676);
  vec3 rock=shade*mix(vec3(1.023,1.,.92),vec3(.78,.81,.84),wet);
  float moss=smoothstep(.54,.85,n.y+.49*seams.g+.25*seams.b+.11*chip.g);
  float crust=smoothstep(.06,.18,seams.b+.36*chip.r);
  vec3 growth=mix(vec3(.29,.23,.119),vec3(.411,.421,.221),smoothstep(1.,5.,p.y));
  rock=mix(rock,growth+.46*seams.r+.18*chip.g,moss*(.26+.32*crust));
  rock+=.145*crust*smoothstep(9.,21.,p.y);
  vec3 lit=illuminate(pastureTint(pow(max(rock,vec3(.012)),vec3(2.17))),n,1.);
  lit*=.41+.65*root;
  gl_FragColor=vec4(air(lit,normalize(ray),length(ray)),1.);
  #include <colorspace_fragment>
}`

// One fractured basalt section, cut down at one end and bevelled at the
// crown. Its axes, shear, rise and inclination vary per block.
function basaltSection(){
  const ring=[[-.86,-.72],[-.97,.36],[-.53,.88],[.66,.79],[.98,-.04],[.57,-.86]]
  const positions=[],indices=[]
  for(const [x,z] of ring)positions.push(x,-1.61,z)
  for(const [x,z] of ring)positions.push(x*.91-.033,.42+.26*x-.12*z,z*.94)
  for(const [x,z] of ring)positions.push(x*.663+.064,.793+.13*x+.057*z,z*.721+.097)
  positions.push(.122,.957,-.082)
  for(let i=0;i<6;i++){
    const j=(i+1)%6
    for(const row of [0,6]){
      const a=i+row,b=j+row
      indices.push(a,b,b+6,a,b+6,a+6)
    }
    indices.push(i+12,j+12,18)
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Exposed clusters read from the north/east views and checked against the
// orthophoto. Each row describes a run, not a continuous retaining wall.
// [start s, end s, start d, end d, approximate half-width, rise]
const outcrops=[
  // Hnausar. A broken pale shoulder, with two grassy chutes below the light.
  [68,104,38,34,1.31,1.18],[109,138,33,29,1.95,1.72],
  [150,193,34,37,1.62,1.36],[208,229,35,31,1.12,1.17],
  [234,269,29,24,1.91,1.88],[289,316,28,33,1.69,1.37],
  [331,348,38,39,1.11,1.14],[376,412,42,44,.84,.97],
  // Short dark breaks at the foot of the upper slope.
  [82,122,17,10,1.18,1.74],[130,152,12,8,1.53,2.03],
  [179,202,13,9,2.09,2.34],[213,247,6,11,1.83,1.94],
  [265,284,7,4,1.27,1.86],[295,344,5,11,1.62,2.13],
  [358,383,6,5,1.29,1.66],[394,419,4,3,1.17,1.21],
  // North edge of Króanes. The turf gives way to dark rock above the
  // pale sand of Bjarkarvík, then opens out into a low irregular point.
  [492,531,3,5,1.13,1.09],[532,561,7,14,1.76,1.43],
  [562,596,13,10,2.11,1.85],[598,625,8,13,1.64,1.54],
  [633,678,11,14,1.97,1.18],[681,712,13,4,1.87,1.35],
  [716,737,6,5,1.43,.99]
]
function fragments(group,uniforms,h,coast){
  const rnd=random(71657),cut=random(83217),data=[]
  const [,width,path]=survey.roads.find(([id])=>id===174192948)
  function onPath(e,n,r){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[u,v]=path[i],x=u-a,z=v-b
      const t=T.MathUtils.clamp(((e-a)*x+(n-b)*z)/(x*x+z*z),0,1)
      if((e-a-t*x)**2+(n-b-t*z)**2<(r+width*.57)**2)return true
    }
    return false
  }
  function stone(e,n,angle,rx,rz,ry,tone,tilt){
    const y=h(e,n)
    if(y<.046||rx<.064)return
    const r=Math.max(.5,rx),t=tilt/(2*r)
    const dx=(h(e-r,n)-h(e+r,n))*t,dz=(h(e,n+r)-h(e,n-r))*t
    const anchor=y-(.128+.22*rnd())*ry,shear=2*rnd()-1
    if(y>5&&onPath(e,n,Math.hypot(rx,rz)))return
    data.push([-e,anchor,n,rx,Math.cos(angle),Math.sin(angle),rz,ry,dx,dz,tone,shear])
  }
  function chip(s,d,r,tone){
    const [e,n,a]=coast.point(s,d)
    stone(e,n,a+2.63*(rnd()-.5),r,r*(.54+.39*rnd()),r*(.44+.62*rnd()),tone,.78)
  }
  for(const [start,end,near,far,width,rise] of outcrops){
    let s=start
    while(s<end){
      const u=(s-start)/(end-start),scale=.62+.38*Math.sin(u*Math.PI)
      const r=width*(.49+1.08*rnd())*scale
      const d=near+u*(far-near)+1.4*Math.sin(s*.282)+rnd()*1.2+width*1.44*Math.sin(.127*s+.71)
      const [e,n,a]=coast.point(s,d)
      const value=(s<425&&d>18?.333:.168)+rnd()*.136
      stone(e,n,a+(rnd()-.5)*.97,r,width*(.47+.76*rnd()),rise*scale*(.53+.74*rnd()),value,.38)
      // Broken, partly buried aprons join the isolated upper blocks to
      // the slope. Keep their long axes tilted along the eroded edge.
      if(cut()>.19){
        const [x,z,angle]=coast.point(s+.53*r,d-width*(.43+.74*cut()))
        stone(x,z,angle+.44*(cut()-.5),r*(1.21+.82*cut()),width*(.91+.68*cut()),
          rise*scale*(.31+.37*cut()),value*.91,.77)
      }
      // Eroded fragments widen into fans below individual outcrops.
      const count=2+Math.floor(rnd()*9)
      for(let k=0;k<count;k++){
        const run=width*(.64+6.7*rnd()**1.92)
        chip(s+(rnd()-.5)*(1.1+run),d-run,(.17+.68*rnd())*width/(1+.18*run),value+.061*rnd())
      }
      s+=r*(.95+1.04*rnd())+(rnd()<.094?2.3:0)
    }
  }
  // At the bay head the steep break starts a few metres seaward of the
  // high-water polyline. Long slabs overlap the newly exposed sand.
  for(let s=488;s<563;s+=.91+1.21*rnd()){
    const d=-2.4+.097*(s-488)+1.31*Math.sin(.237*s)
    const [e,n,a]=coast.point(s,d)
    stone(e,n,a+.73*(rnd()-.5),1.25+1.51*rnd(),1.36+1.27*rnd(),
      1.03+1.35*rnd(),.192+.117*rnd(),.49)
  }
  // The strand at the high cape is narrow. The skerries of Króanes
  // spread across the broad 1.4 m bench. Keep both sandy coves open.
  for(let s=19;s<1054;s+=.88+1.48*rnd()){
    const high=s<427,low=s>519&&s<745,rock=high||low
    if(!rock&&rnd()<.61)continue
    const d=high?rnd()**2*9-.69:low?1+17*rnd():3+11*rnd()
    const span=rock?.21+rnd()**1.41*(low?1.41:1.06):.067+.23*rnd()
    const tone=rock?.179+.168*rnd():.248+.24*rnd()
    const chips=rock?3+Math.floor(rnd()*6):4
    for(let j=0;j<chips;j++){
      const drift=(j+1)*.98
      chip(s+drift*(rnd()-.5),d+drift*(rnd()-.5),span*(j?.18+.62*rnd():1),tone+.079*rnd())
    }
  }
  // Isolated glacial debris on the upper slope, not a border of rocks
  // around the lighthouse. Keep the landing and service door clear.
  for(let i=0;i<294;i++){
    const s=53+351*rnd(),d=18+35*rnd(),[e,n]=coast.point(s,d)
    if(Math.hypot(e-east,n-north)>4.3)chip(s,d,.17+.83*rnd()**2,.311+.193*rnd())
  }
  // Small fragments descend the gaps between the upper and lower beds.
  // Let individual tongues die away well before the water's edge.
  for(const [s,d,length] of [[92,29,14],[146,33,22],[189,36,20],[244,25,16],[308,28,19],[354,35,24]]){
    for(let i=0;i<34;i++){
      const t=rnd(),offset=(rnd()-.5)*(4+11*t)
      chip(s+offset+t*6,d-length*t,.16+(.51-.32*t)*rnd(),.288+.13*rnd())
    }
  }
  // Tide-sorted gravel on the dry side of the sand, in small uneven
  // groups. Keep the open, low central portion predominantly pale.
  for(let i=0;i<59;i++){
    const s=428+103*rnd(),d=-2.3-9.2*rnd()**2
    for(let j=0;j<5;j++)chip(s+3.8*(rnd()-.5),d+1.77*(rnd()-.5),
      .076+.219*rnd()**2,.22+.244*rnd())
  }
  for(const [x,z,r] of [[-2.4,-1.7,.34],[-2.1,2.3,.28],[-1.47,1.42,.18],[2.16,-3.93,.51]]){
    stone(east-C*x+S*z,north+S*x+C*z,z,r,r*.83,r*.86,.459,.81)
  }

  // Big blocks first. Omit whole ranges of subpixel chips from a distant
  // pass, then fade the remaining fragments individually in the vertex pass.
  const extent=b=>Math.max(b[3],b[7])
  data.sort((a,b)=>extent(b)-extent(a))
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(data.flat()),12)
  const geo=basaltSection()
  for(const [i,key] of ['block','axes','deposit'].entries()){
    geo.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,i*4))
  }
  geo.boundingSphere=new T.Sphere(new T.Vector3(-820,15,2070),397)
  geo.instanceCount=data.length
  const mat=new T.ShaderMaterial({uniforms,vertexShader:rockVertex,fragmentShader:rockFragment})
  const obj=new T.Mesh(geo,mat)
  obj.name='Hnausar · 崩积岩与海蚀断面'
  obj.onBeforeRender=(_renderer,_scene,camera)=>{
    const d=geo.boundingSphere.distanceToPoint(camera.position)
    const size=.49*d/(uniforms.screenHeight.value*camera.projectionMatrix.elements[5])
    let i=0,j=buffer.count
    while(i<j){
      const mid=(i+j)>>1,k=12*mid
      if(Math.max(buffer.array[k+3],buffer.array[k+7])>size)i=mid+1
      else j=mid
    }
    geo.instanceCount=i
  }
  group.add(obj)
  return buffer
}

const shoreVertex=`
attribute vec2 strand;
varying vec3 p,N;
varying vec2 coast;
void main(){
  p=position;N=normal;coast=strand;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

// The 1991 aerial resolves a pale fan between the two rocky points.
// The 4 m DEM goes straight from grass to a below-water cell in this
// small cove. Reconstruct the exposed part of the beach at the current
// sea level. This is an inferred grade, not a new bathymetric survey.
function sandBank(group,uniforms,h,coast){
  const west=788,top=2092,nx=125,ny=85
  const points=[],strand=[],index=[],heights=new Float32Array(nx*ny)
  const ramp=T.MathUtils.smoothstep
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const e=west+i,n=top-j,[s,d]=coast.station(e,n)
    const x=e-807,z=n-2025
    const channel=x+.476*z-34.7+2.36*Math.sin(.143*z)+.34*Math.sin(.54*z+.17*x)
    const seam=Math.exp(-((channel/(.62+.024*Math.max(z,0)))**2))
    const rim=2073.5-.313*x+1.76*Math.sin(.109*x)+.37*Math.sin(x*.426)-n
    const run=.029*rim+.033*Math.sin(rim*.56+.28*Math.sin(x*.24))-.081*seam
    // Ease the inner grade into the intact turf, above the stair steps
    // where the old 4 m shore triangles meet the sand. Long-edge wrack
    // and a shallow channel are irregular over the 1 m close-up mesh.
    const head=(1-ramp(s,481,516))*ramp(rim,1,14)
    const shoulder=1.36*ramp(d,-9,4)*head
    const slope=3.24-1.75*ramp(x,28,72)+.184*Math.min(d,0)-.19*seam+shoulder
    const ripple=.048*Math.sin(.82*x+.97*z)+.042*Math.sin(1.56*x-.76*z)
    const edge=Math.min(i,j,nx-1-i,ny-1-j)
    const y=Math.max(run,slope*ramp(rim,0,6))-.45*Math.max(d-1.7-2.43*head,0)
    // Both ends and the landward edge disappear into the solid shore.
    const fade=ramp(edge,0,6)*ramp(rim,-3.,3.)*(1.-ramp(s,521,557))
    const contact=head*ramp(d,.34,5.6)
    const grade=T.MathUtils.lerp(y+ripple*(.25+.75*ramp(d,-14,1)),h(e,n)-.068,contact)
    heights[k]=grade*fade-.61*(1-fade)
    points.push(-e,heights[k],n)
    strand.push(rim,seam)
    if(!i||!j)continue
    const a=k-nx-1,b=k-1,c=k-nx
    if(Math.max(heights[a],heights[b],heights[c],heights[k])>-.21)index.push(a,b,c,c,b,k)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('strand',new T.Float32BufferAttribute(strand,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat=new T.ShaderMaterial({uniforms,vertexShader:shoreVertex,fragmentShader:lighting+`
    uniform sampler2D basalt,lichen,joints,contacts,turf;
    varying vec2 coast;
    void main(){
      if(cameraPosition.y<0.&&p.y<0.)discard;
      vec3 ray=p-cameraPosition;
      vec3 grit=texture2D(basalt,p.xz*.738,-.38).rgb-.328;
      vec3 pebble=texture2D(lichen,p.xz*.216,-.29).rgb-.362;
      vec3 broken=texture2D(joints,p.xz*.32,-.47).rgb-.5;
      float sweep=fbm(p.xz*vec2(.046,.19))-.5;
      float grainy=fbm(p.xz*vec2(.35,1.97))-.5;
      float bar=coast.x+4.78*sweep+2.87*grainy+1.31*broken.r;
      float ridge=(1.-smoothstep(.17,1.07,abs(bar-15.3-3.96*sin(.086*p.x))))*
                  smoothstep(-.26,.214,sweep+.84*broken.g-.41*grainy);
      float seam=coast.y*(.73+1.14*sweep+.65*broken.r);
      float wet=1.-smoothstep(-.036,.46,p.y-.08*seam+.11*sweep+.08*grainy);
      float dark=smoothstep(1.04,2.23,p.y+.38*grainy+.72*sweep+.29*broken.g);
      float wrack=smoothstep(.099,.43,.79*grainy+.86*broken.r+.34*sweep+.58*pebble.g);
      float row=fbm(vec2(.045*p.x,.84*bar))-.5;
      vec3 sand=mix(vec3(.787,.731,.634),vec3(.427,.387,.316),dark);
      sand*=.99+.43*sweep+.34*grainy+.79*grit.r+.46*pebble.r+.29*broken.g;
      sand*=1.-.309*wet-.11*ridge-.19*seam-.31*wrack+.28*row;
      vec2 blades=texture2D(turf,mat2(.084,.051,-.051,.084)*p.xz,-.55).rg-.5;
      float soil=.34*blades.x+.29*blades.y+.19*pebble.r+.09*broken.r;
      float grass=smoothstep(3.18,4.24,p.y+.31*broken.r+1.62*soil);
      sand=mix(sand,vec3(.367,.397,.193)+soil,grass);
      vec3 n=normalize(N+.191*grit+.063*pebble);
      vec3 base=pow(max(sand,vec3(.013)),vec3(2.17));
      vec3 color=illuminate(mix(base,pastureTint(base),grass),n,1.);
      float touch=texture2D(contacts,(vec2(-p.x,p.z)-vec2(560.,1712.))/vec2(512.,704.)).r;
      color*=1.-.53*touch;
      vec3 dir=normalize(ray);
      color+=mist(reflect(dir,n))*wet*(.094+.24*pow(1.-max(.0,-dir.y),3.));
      gl_FragColor=vec4(air(color,dir,length(ray)),1.);
      #include <colorspace_fragment>
    }`})
  const obj=new T.Mesh(geo,mat)
  obj.name='Bjarkarvík · 潮间砂砾坡'
  group.add(obj)
  function height(e,n){
    const x=e-west,z=top-n
    if(x<0||x>=nx-1||z<0||z>=ny-1)return 0
    const i=Math.floor(x),j=Math.floor(z),k=j*nx+i,u=x-i,v=z-j
    if(u+v<1)return heights[k]*(1-u-v)+heights[k+1]*u+heights[k+nx]*v
    return heights[k+1]*(1-v)+heights[k+nx]*(1-u)+heights[k+nx+1]*(u+v-1)
  }
  return height
}

// Rasterise soft contacts at 0.5 m. One red channel belongs to the shore
// material and is freed along with it. Only the imprint is baked, never
// the colour or the direction of the sun.
function contactField(buffer){
  const width=1024,height=1408,field=new Uint8Array(width*height),b=buffer.array
  for(let i=0;i<b.length;i+=12){
    const rx=b[i+3],rz=b[i+6]
    if(Math.max(rx,rz)<.19)continue
    const x=(-b[i]-560)*2-.5,z=(b[i+2]-1712)*2-.5
    const c=b[i+4],s=b[i+5]
    const r=Math.ceil(4.6*Math.max(rx,rz)+1.55)
    for(let y=Math.ceil(z-r);y<=z+r;y++)for(let u=Math.ceil(x-r);u<=x+r;u++){
      const a=(c*(x-u)+s*(y-z))/(2.49*rx+.82)
      const v=(s*(u-x)+c*(y-z))/(2.49*rz+.82)
      const amount=Math.max(0,1-.329*(a*a+v*v))
      const k=y*width+u
      field[k]=Math.min(255,field[k]+Math.min(244,rx*321)*amount*amount)
    }
  }
  const texture=new T.DataTexture(field,width,height,T.RedFormat)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

const shoreFragment=lighting+`
uniform sampler2D basalt,joints,lichen,contacts;
uniform vec3 beacon;
varying vec2 coast;
float footprint(vec2 pt){
  vec2 q=abs(pt);
  return max(max(q.x-1.12,q.y-2.12),(q.x+pt.y-2.58)*.7071);
}
float shadeBelowTower(vec2 offset){
  mat2 axes=mat2(${C.toFixed(7)},-${S.toFixed(7)},${S.toFixed(7)},${C.toFixed(7)});
  vec2 q=axes*offset;
  vec2 dir=axes*sunDir.xz/max(.09,sunDir.y);
  float height=max(.0,beacon.y-p.y);
  float t=clamp(-dot(q,dir)/max(.01,dot(dir,dir)),.0,height);
  float hit=min(footprint(q+dir*t),footprint(q+dir*height));
  float block=1.-smoothstep(-.16,.23,hit);
  float contact=1.-smoothstep(-.051,.57,footprint(q));
  return .41*contact+.46*block*sunlight(p)*(1.-lightMix.z);
}
void main(){
  if(p.y<.002)discard;
  vec3 ray=p-cameraPosition;
  float dist=length(ray);
  float s=coast.x,d=coast.y;
  vec3 n=normalize(N);
  vec2 at=p.xz+.39*p.y;
  vec3 broken=texture2D(joints,at*.137,-.48).rgb-.5;
  vec3 chip=texture2D(basalt,at*.716,-.47).rgb-.319;
  vec3 coarse=texture2D(lichen,at*.232,-.31).rgb-.365;
  float mottle=fbm(at*.078)-.5;
  float drift=fbm(vec2(.056*s,.29*d))-.5;
  float bed=p.y+1.47*mottle+.72*broken.g+.31*chip.r;
  // The pale arc beyond Króanes and the narrow dry part of Bjarkarvík
  // have windrows following the bend, with darker damp sediment between.
  float bay=smoothstep(401.,463.,s)*(1.-smoothstep(489.,535.,s));
  float arc=smoothstep(718.,777.,s);
  float sand=bay+arc;
  float mark=d+1.95*drift+.78*sin(.066*s)+.41*broken.r;
  float bar=mark-6.74-3.18*sin(.047*s)-1.35*sin(.11*s);
  float bank=(1.-smoothstep(.26,1.36,abs(bar)))*smoothstep(-.25,.19,drift+.39*mottle);
  float dry=smoothstep(.12,1.73,bed+.64*drift);
  float fleck=.44*chip.r+.35*coarse.r+.252*broken.g;
  vec3 pale=mix(vec3(.229,.211,.189),vec3(.726,.664,.545),.33+.61*dry+.19*mottle);
  pale*=.951+.315*drift+fleck-.231*bank+.113*mottle;
  float high=1.-smoothstep(381.,441.,s);
  float depth=1.-smoothstep(.45,3.8,bed);
  float steep=1.-smoothstep(.72,.985,n.y+.112*mottle);
  vec3 dark=mix(vec3(.332,.327,.281),vec3(.117,.127,.132),depth*.79+.11);
  dark*=clamp(1.+.88*fleck+.61*broken.g+.43*mottle,.51,1.49);
  float mat=smoothstep(.14,.47,coarse.g+.71*mottle+.41*broken.r);
  dark=mix(dark,vec3(.321,.303,.157)+fleck,.44*mat);
  // High cape: discontinuous scree on steep faces. Low cape: a black
  // toe below the turf, broadening only at the broken seaward point.
  float talus=high*(1.-smoothstep(17.,26.,bed))*steep*
               (.21+.64*smoothstep(-.36,.29,mottle+.42*broken.r));
  float fan=smoothstep(560.,643.,s)*(1.-smoothstep(711.,766.,s));
  float ledge=1.-smoothstep(1.79,4.47,bed-.73*fan+.45*drift);
  float gravel=1.-smoothstep(1.97,3.83,bed-1.13*bay+.67*drift);
  float opacity=mix(max(.913*ledge,talus),.939*gravel,sand);
  opacity*=smoothstep(.016,.34,p.y)*smoothstep(.0,31.,s)*(1.-smoothstep(1018.,1082.,s));
  opacity*=1.-smoothstep(21.+21.*high,29.+29.*high,d);
  vec2 offset=p.xz-beacon.xz;
  float contact=texture2D(contacts,(vec2(-p.x,p.z)-vec2(560.,1712.))/vec2(512.,704.)).r;
  float occlusion=.323*contact;
  if(dot(offset,offset)<900.)occlusion=max(occlusion,shadeBelowTower(offset));
  opacity=max(opacity,contact*.389);
  // A thin, depth-tested layer on the very same DEM triangles. Keep the
  // actual road, turf and shore visible through its irregular inner edge.
  vec3 color=mix(dark,pale,sand);
  n=normalize(n+.32*broken+.39*chip);
  vec3 lit=illuminate(pastureTint(pow(max(vec3(.015),color),vec3(2.17))),n,1.);
  float alpha=opacity+(1.-opacity)*occlusion;
  vec3 result=air(lit,ray/dist,dist)*opacity*(1.-occlusion)/max(alpha,.001);
  gl_FragColor=vec4(result,alpha);
  #include <colorspace_fragment>
}`

function shore(group,uniforms,h,coast,base,buffer){
  // Vertices and the SW-NE diagonal coincide with the underlying 4 m
  // peninsula lattice. No vertical lift and no new land below sea level.
  const vertices=[],normals=[],strand=[],index=[]
  const grid=new Map()
  for(let n=2412;n>=1720;n-=4)for(let e=556;e<=1052;e+=4){
    const [s,d]=coast.station(e,n)
    if(d< -12||d>(s<435?66:37))continue
    const y=h(e,n),i=vertices.length/3,key=n*2048+e
    vertices.push(-e,y,n)
    normals.push(h(e+4,n)-h(e-4,n),8,h(e,n-4)-h(e,n+4))
    strand.push(s,d)
    const a=grid.get(key+8192-4),b=grid.get(key-4),c=grid.get(key+8192)
    if(a!==undefined&&b!==undefined&&c!==undefined)index.push(a,b,c,c,b,i)
    grid.set(key,i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('strand',new T.Float32BufferAttribute(strand,2))
  geo.setIndex(index)
  const contacts=contactField(buffer)
  uniforms.contacts.value=contacts
  const mat=new T.ShaderMaterial({
    uniforms:{...uniforms,beacon:{value:new T.Vector3(-east,base+3,north)}},
    vertexShader:shoreVertex,fragmentShader:shoreFragment,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  })
  mat.addEventListener('dispose',()=>contacts.dispose())
  const obj=new T.Mesh(geo,mat)
  obj.name='Bjarkarvík · 沙湾与弧形砾滩'
  group.add(obj)
}

// A conservative upper envelope in the same block axes used by the
// vertex shader. The pilot queries only the occupied eight-metre cell.
function clearance(buffer,base){
  const cells=new Map(),b=buffer.array
  const key=(e,n)=>Math.floor(e/8)+256*Math.floor(n/8)
  for(let i=0;i<b.length;i+=12){
    const e=-b[i],n=b[i+2],r=Math.hypot(1.23*b[i+3],1.09*b[i+6])
    for(let x=Math.floor((e-r)/8);x<=Math.floor((e+r)/8);x++){
      for(let z=Math.floor((n-r)/8);z<=Math.floor((n+r)/8);z++){
        const k=x+256*z
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(i)
      }
    }
  }
  return (e,n)=>{
    if(e<570||e>1060||n<1700||n>2420)return 0
    const x=east-e,z=n-north
    if(Math.abs(C*x+S*z)<1.25&&Math.abs(C*z-S*x)<2.25)return base+3
    const blocks=cells.get(key(e,n))
    let height=0
    if(blocks)for(const i of blocks){
      const dx=-e-b[i],dz=n-b[i+2],c=b[i+4],s=b[i+5]
      if(Math.abs(c*dx+s*dz)<1.23*b[i+3]&&Math.abs(c*dz-s*dx)<1.09*b[i+6]){
        height=Math.max(height,b[i+1]+b[i+7]+dx*b[i+8]+dz*b[i+9])
      }
    }
    return height
  }
}

export function hnausar(ground,uniforms){
  const h=ground.elevation,base=h(east,north),coast=coastline()
  const mesh=new T.Group()
  mesh.name='Hnausar · Króanes'
  lighthouse(mesh,uniforms,base,h)
  const shoreLight={...uniforms,contacts:{value:null}}
  const beach=sandBank(mesh,shoreLight,h,coast)
  const blocks=fragments(mesh,uniforms,(e,n)=>Math.max(h(e,n),beach(e,n)),coast)
  shore(mesh,shoreLight,h,coast,base,blocks)
  const obstacles=clearance(blocks,base)
  return {mesh,height:(e,n)=>Math.max(beach(e,n),obstacles(e,n))}
}
