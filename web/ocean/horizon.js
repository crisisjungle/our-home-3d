import * as T from 'three'
import {whaleMirror,mirrorLight} from './mirror.js'
import {seeded} from './chart.js'
import {seafloor} from './shelf.js'
import {impactField,impactColor,impacts} from './impact.js'

const {PI,cos,sin,exp,round,sqrt}=Math
const tau=PI*2

// Amplitude, wavelength (metres), heading and phase. The pilot, lens and
// displaced mesh share one clock and one deep-water dispersion relation.
const waves=[
  [.087,6.8,.38,1.4],[.049,3.65,-.57,2.4],[.028,2.17,.87,.3],
  [.018,1.28,-.29,1.1],[.011,.85,1.84,2.5],[.006,.49,.49,5.6]
].map(([a,l,dir,phase])=>{
  const k=tau/l
  return {a,x:k*sin(dir),z:k*cos(dir),speed:sqrt(9.81*k),phase}
})

export function waveHeight(x,z,t){
  let h=0
  for(const w of waves)h+=w.a*sin(x*w.x+z*w.z+w.phase-t*w.speed)
  return h
}

// The domain follows the eye. Sampling in world space prevents the waves or
// their highlights moving with the observer. Rings have centimetre spacing at
// the waterline, then stretch all the way out to the horizon.
function waterGrid(){
  const steps=192,close=110,far=42,xyz=[],index=[]
  for(let i=0;i<=close+far;i++){
    const r=i<=close ? .19*(Math.pow(87,i/close)-1):16.34*Math.pow(100,(i-close)/far)
    for(let j=0;j<steps;j++){
      const a=j*tau/steps
      xyz.push(r*cos(a),0,r*sin(a))
      if(i){
        const b=(i-1)*steps+j,c=(i-1)*steps+(j+1)%steps
        index.push(b,c,b+steps,b+steps,c,c+steps)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex(index)
  return g
}

// Store analytic slopes and height together so very short waves can be
// filtered to a flat normal in the distance. Alpha carries a cloud/foam field.
function windMap(){
  const random=seeded(8402),n=256,pixels=n*n,rgba=new Uint8Array(pixels*4)
  const table=Float32Array.from({length:n},(_,i)=>sin(tau*i/n))
  const values=new Float32Array(pixels*4)
  for(let i=0;i<42;i++){
    const angle=(random()-.5)*2.9,r=3+random()**1.4*23
    const dx=round(sin(angle)*r),dy=round(cos(angle)*r),phase=round(random()*n)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const j=(y*n+x)*4,p=dx*x+dy*y+phase,gradient=table[(p+64)&255]/r
      values[j]+=gradient*dx
      values[j+1]+=gradient*dy
      values[j+2]+=table[p&255]
    }
  }
  for(let size=4;size<=256;size*=2){
    const grid=Float32Array.from({length:size*size},()=>random()-.5)
    const at=(x,y)=>grid[y%size*size+x%size]
    const gain=.85*Math.pow(4/size,.72)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*size/n,v=y*size/n,a=Math.floor(u),b=Math.floor(v)
      const s=T.MathUtils.smoothstep(u-a,0,1),t=T.MathUtils.smoothstep(v-b,0,1)
      values[(y*n+x)*4+3]+=gain*((1-t)*((1-s)*at(a,b)+s*at(a+1,b))+t*((1-s)*at(a,b+1)+s*at(a+1,b+1)))
    }
  }
  for(let j=0;j<rgba.length;j++)rgba[j]=T.MathUtils.clamp(round(127.5+values[j]*(j%4===3?255:9)),0,255)
  const tex=new T.DataTexture(rgba,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}

const skyLight=`
  uniform sampler2D wind;
  uniform float seconds;
  uniform vec3 sun;
  uniform samplerCube flightSky;
  uniform mat3 toFlight;
  uniform float linkedSky,evening;
  const vec3 warm=vec3(1.,.846,.59);
  const vec3 haze=vec3(.611,.791,.901);
  float n(vec2 uv){return texture2D(wind,uv).a;}
  float cloud(vec2 uv){
    return n(uv)+.37*n(uv*2.3)+.13*n(uv*6.1)+.067*n(uv*13.7);
  }
  vec3 atmosphere(vec3 d,bool reflected){
    if(linkedSky>.5){
      vec3 ray=toFlight*d;
      return textureCube(flightSky,ray).rgb;
    }
    float a=clamp(d.y,0.,1.);
    float light=max(0.,dot(d,sun));
    float glow=pow(light,9.);
    vec3 horizon=mix(haze,vec3(1.03,.818,.576),glow);
    vec3 zenith=mix(vec3(.049,.317,.764),vec3(.005,.083,.365),sqrt(a));
    vec3 c=mix(zenith,horizon,exp(-a*6.2));
    c+=vec3(.79,.776,.68)*(.084*glow+.35*pow(light,105.));
    vec2 plane=(cameraPosition.xz+seconds*vec2(-3.,-.46))*.000093;
    vec2 uv=plane+d.xz*(.233/(a+.104));
    if(!reflected){
      float mist=n(uv*vec2(.38,1.24)+.31)+.33*n(uv*3.2);
      c+=vec3(.19,.22,.22)*smoothstep(.78,1.24,mist)*smoothstep(.09,.62,a);
      float cover=cloud(uv)+.096*n(uv*.31)-.29*a;
      float edge=cloud(uv+.021*sun.xz+vec2(-.004,.001));
      float shape=smoothstep(.748,.922,cover)*smoothstep(.021,.103,a);
      float lit=smoothstep(-.13,.16,cover-edge+.076);
      vec3 cloudLight=mix(vec3(.329,.499,.719),vec3(1.13,1.071,.96),lit);
      cloudLight+=glow*vec3(.24,.19,.13);
      c=mix(c,cloudLight,shape*.91);
      c+=warm*(.41*pow(light,930.)+3.7*pow(light,13200.));
    }else{
      float cover=smoothstep(.6,.905,n(uv)+.3*n(uv*2.3));
      c=mix(c,vec3(.783,.9,.986),cover*.66*smoothstep(.035,.19,a));
    }
    if(a<.16){
      // Distant headlands on either side, leaving a clear open passage.
      vec2 axis=normalize(d.xz+vec2(.00001));
      float land=smoothstep(.954,.999,dot(axis,vec2(.76,-.65)));
      land+=.74*smoothstep(.947,.997,dot(axis,vec2(-.925,-.38)));
      land*=(1.-smoothstep(140.,890.,-cameraPosition.z))*(1.-smoothstep(8.,43.,cameraPosition.y));
      float height=land*(.014+.044*n(4.2*axis)+.012*n(16.7*axis)+.007*n(73.*axis));
      float silhouette=smoothstep(.0,.004,height-a);
      vec3 cliffs=mix(vec3(.2,.416,.554),vec3(.5,.662,.789),.35+.4*n((axis+d.y)*5.));
      c=mix(c,cliffs,silhouette);
    }
    return c;
  }
  // Close the sea below the tangent even when the viewer flies higher
  // than the 1.63 km water grid's angular footprint. The sea, sky and
  // headland fade to this same distant air/water column.
  vec3 seascape(vec3 d){
    float height=max(cameraPosition.y,0.);
    vec3 tangent=normalize(vec3(d.x,.00001,d.z));
    vec3 air=atmosphere(tangent,true);
    float a=max(0.,-d.y);
    float shine=max(0.,dot(sun,vec3(d.x,a,d.z)));
    float glancing=pow(1.-a,4.);
    vec3 sea=mix(vec3(.013,.115,.193),vec3(.195,.38,.53),glancing);
    sea+=warm*(.29*pow(shine,14.)+.34*pow(shine,61.));
    float column=1.-exp(-a*3100./(height+9.));
    return mix(air,sea,column);
  }
`
// Damp displaced geometry beyond the mesh's sampling limit. Use exactly the
// same elevation for the lens, the shore foam and the surface vertices.
const waveParams=impactField+`
  uniform vec4 wave[${waves.length}];
  float undisturbed(vec2 p){
    float r=length(p),h=0.;
    for(int i=0;i<${waves.length};i++){
      vec4 w=wave[i];
      h+=w.w*sin(dot(p,w.xy)+w.z)*(1.-smoothstep(14.,46.,r*length(w.xy)));
    }
    return h;
  }
  float elevation(vec2 p){
    return undisturbed(p)+disturbed(p);
  }
`
const lens=waveParams+`
  uniform float gap,lensRange;
  // At the surface the world is observed through a small air dome. Evaluate
  // which portion of that dome is submerged, rather than switching all pixels
  // from sea to sky at the same instant as the optical centre crosses a wave.
  const float radius=.16;
  float clearance(vec3 d){
    if(abs(gap)>lensRange)return gap;
    return cameraPosition.y+radius*d.y-elevation(radius*d.xz);
  }
`
const contactFragment=skyLight+lens+`
  varying vec3 direction;
  void main(){
    vec3 d=normalize(direction);
    float h=clearance(d);
    if(abs(h)>.014)discard;
    float angle=atan(d.x,d.z);
    vec2 uv=vec2(1.8*angle,66.*h);
    float film=n(uv*.6+.2*seconds)+.4*n(uv*2.6-.7*seconds);
    float wet=exp(-abs(h)*328.);
    float glint=exp(-abs(h+.0009)*1230.)*(.67+.44*film);
    vec3 rim=mix(vec3(.004,.147,.205),vec3(.88,1.,.985),glint);
    gl_FragColor=vec4(rim,wet*(.59+.39*film));
    #include <colorspace_fragment>
  }
`
const domeVertex=`
  varying vec3 direction;
  void main(){
    direction=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z=gl_Position.w;
  }
`
const skyFragment=skyLight+lens+`
  varying vec3 direction;
  void main(){
    vec3 d=normalize(direction);
    if(d.y< -max(.002,cameraPosition.y*.00082)||clearance(d)<0.)discard;
    vec3 color=d.y<0.?seascape(d):atmosphere(d,false);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`

const surfaceVertex=waveParams+`
  varying vec3 delta;
  varying float swellHeight;
  void main(){
    swellHeight=undisturbed(position.xz);
    delta=vec3(position.x,swellHeight+disturbed(position.xz)-cameraPosition.y,position.z);
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*delta,1.);
  }
`
const surfaceFragment=skyLight+lens+impactColor+`
  uniform sampler2D reef;
  uniform vec2 texel;
  uniform float depthFade,grabbed;
  ${mirrorLight}
  varying vec3 delta;
  varying float swellHeight;
  void main(){
    float distanceToEye=length(delta);
    if(distanceToEye<radius)discard;
    vec3 ray=delta/distanceToEye;
    float climb=smoothstep(4.,57.,cameraPosition.y);
    float farWater=mix(1190.,544.,climb);
    if(gl_FrontFacing&&distanceToEye>=farWater){
      gl_FragColor=vec4(seascape(ray),1.);
      #include <colorspace_fragment>
      return;
    }
    vec3 p=delta+cameraPosition;
    vec2 slope=vec2(0.);
    float variance=0.;
    vec2 pixelX=dFdx(delta.xz),pixelY=dFdy(delta.xz);
    for(int i=0;i<${waves.length};i++){
      vec4 w=wave[i];
      float phase=dot(delta.xz,w.xy)+w.z;
      float rate=abs(dot(pixelX,w.xy))+abs(dot(pixelY,w.xy));
      float visible=(1.-smoothstep(.64,3.27,rate))*(1.-smoothstep(320.,1500.,distanceToEye*length(w.xy)));
      slope+=cos(phase)*w.w*w.xy*visible;
      variance+=1.-visible;
    }
    vec2 uv=p.xz+vec2(.13,-.45)*seconds;
    vec3 a=texture2D(wind,uv*.34+.018*slope).rgb-.5;
    vec3 b=texture2D(wind,p.zx*vec2(.45,-.49)+seconds*vec2(-.19,.11)+.01*a.xy).grb-.5;
    vec3 c=texture2D(wind,p.xz*1.43-.37*seconds+.11*a.xy).rgb-.5;
    vec2 ripples=.45*a.xy+.33*b.xy+.29*c.xy;
    float distant=smoothstep(12.,71.,distanceToEye);
    if(distant>0.){
      // At altitude the two largest sinusoidal waves would read as a grid.
      // Resolve the distributed swell spectrum instead, anchored in metres.
      vec2 swell=p.xz*.0091+seconds*vec2(.003,-.011);
      vec2 chop=(texture2D(wind,swell).rg-.5)*.41;
      chop+=(texture2D(wind,3.74*swell+.47*chop).rg-.5)*.63;
      chop+=(texture2D(wind,vec2(6.4,-4.5)*swell+.17*chop).rg-.5)*.34;
      slope=mix(slope,chop,distant*.92);
    }
    float surge=whiteWater(delta.xz,slope,ripples);
    vec3 normal=normalize(vec3(-slope.x-ripples.x,1.,-slope.y-ripples.y));
    float faces=clamp(abs(dot(ray,normal)),.001,1.);
    float reflection=.021+.979*pow(1.-faces,5.);
    vec3 r=reflect(ray,normal);
    vec3 color;
    float alpha=1.;
    if(gl_FrontFacing){
      // Refraction samples the actual fish and reef in the current frame,
      // with a simple alpha-transmission fallback for render targets.
      float shallows=smoothstep(-68.,25.,p.z);
      float crest=smoothstep(-.14,.19,p.y+.055*a.z+.03*b.z);
      float transmission=(.24+.76*crest)*(.36+.64*max(0.,dot(ray,sun)));
      vec3 deep=mix(vec3(.001,.051,.122),vec3(.001,.144,.195),shallows);
      vec3 water=deep+transmission*mix(vec3(.002,.126,.19),vec3(.018,.379,.299),shallows);
      if(climb>0.){
        // Sunlit sandbars, reef patches and the shadows of passing clouds.
        vec2 shore=p.xz*vec2(.0039,.0065);
        float lagoon=n(shore)+.43*n(shore*2.4)+.17*n(7.4*shore);
        float shoal=smoothstep(-136.,36.,p.z+91.*(lagoon-.86));
        shoal*=1.-smoothstep(227.,381.,p.z-73.*(lagoon-.86));
        float sand=shoal*smoothstep(.67,1.25,lagoon);
        float shade=n(p.xz*.00155-seconds*vec2(.0031,.00046));
        vec3 aerial=mix(vec3(.003,.054,.12),vec3(.009,.332,.34),shoal);
        aerial+=vec3(.098,.267,.168)*sand;
        aerial*=.55+.74*smoothstep(.09,.85,shade);
        water=mix(water,aerial,.91*climb);
      }
      float clearWater=(.26+.63*shallows)*smoothstep(.115,.73,-ray.y)*exp(-.036*distanceToEye);
      clearWater*=1.-smoothstep(57.,121.,cameraPosition.y);
      if(grabbed>.5&&clearWater>.001){
        vec2 screen=gl_FragCoord.xy*texel;
        vec2 guard=min(screen,1.-screen);
        vec3 refraction=refract(ray,normal,.75)-refract(ray,vec3(0.,1.,0.),.75);
        vec2 bend=(mat3(viewMatrix)*refraction).xy;
        bend*=vec2(texel.x/texel.y,1.)*.32*smoothstep(.0,.09,min(guard.x,guard.y));
        vec3 seabed=sRGBTransferEOTF(texture2D(reef,screen+bend)).rgb;
        water=mix(water,seabed*vec3(.87,1.,1.),clearWater);
      }else{
        alpha=1.-clearWater*(1.-reflection);
      }
      vec3 sky=atmosphere(vec3(r.x,max(.025,r.y),r.z),true);
      sky=mix(sky,vec3(.058,.133,.15),smoothstep(-455.,-13.,cameraPosition.z)*smoothstep(.58,.96,r.z)*(1.-smoothstep(.04,.31,r.y)));
      float cover=0.;
      if(mirrorOn>.5&&grabbed>.5&&distanceToEye<55.){
        vec4 body=whaleLight(ray,r,distanceToEye);
        cover=body.a;
        sky=sky*(1.-cover)+body.rgb;
        reflection+=cover*.09*(1.-reflection);
      }
      if(linkedSky>.5){
        water*=mix(vec3(.84,.75,.82),vec3(.76,.42,.56),evening);
        reflection=mix(reflection,1.,.17*smoothstep(1.,48.,distanceToEye));
      }
      color=mix(water,sky,reflection);
      float shine=max(dot(r,sun),0.);
      float rough=.03+.2*(1.-exp(-distanceToEye*.016))+.085*variance;
      float highlight=exp((shine-1.)*2./(rough*rough))/(rough*rough);
      color+=warm*(.086*highlight+.23*pow(shine,47.))*(.52+.71*reflection)*(1.-cover)
        *mix(1.,smoothstep(.16,.8,sky.r),linkedSky);
      float lace=n(.29*p.xz+seconds*vec2(.03,-.14))+.45*n(1.13*uv);
      float foam=smoothstep(.113,.191,swellHeight+.091*a.z+.057*b.z+.06*c.z)*smoothstep(.64,.96,lace);
      if(p.z>18.&&p.z<41.){
        float edge=34.+3.4*sin(.032*p.x)+1.9*cos(.111*p.x-.019*p.z)-p.z;
        float pulse=cos(1.34*edge+1.88*seconds+1.84*n(.071*p.xz));
        float breaker=smoothstep(.49,1.35,lace+.31*pulse);
        float shoal=(1.-smoothstep(1.,10.,edge))*smoothstep(-1.,0.,edge);
        foam+=shoal*(.12+.68*breaker);
        color+=shoal*vec3(.011,.105,.071);
      }
      color=mix(color,vec3(.85,.971,.976),min(1.,max(foam,surge)));
      alpha=mix(alpha,1.,surge);
      color=mix(color,haze*.715,(.48-.34*climb)*(1.-exp(-distanceToEye*.004)));
      if(distanceToEye>245.){
        float fade=smoothstep(245.,farWater,distanceToEye);
        color=mix(color,seascape(ray),fade);
      }
    }else{
      // Snell's window in a locally sloping interface. Outside the
      // critical angle only reflected blue-green water is visible.
      vec3 thru=refract(ray,-normal,1.333);
      float disk=smoothstep(.638,.693,faces);
      vec3 inside=mix(vec3(.005,.08,.119),vec3(.039,.469,.555),smoothstep(-.55,.118,r.y));
      float sunPath=max(0.,dot(ray,normalize(vec3(-.33,.755,-.746))));
      inside+=vec3(.071,.251,.29)*(.58+a.z+b.z)*(.46+pow(sunPath,4.));
      vec3 sky=atmosphere(thru,true)+warm*(.74*pow(max(0.,dot(thru,sun)),15.)+7.*pow(max(0.,dot(thru,sun)),420.));
      sky=mix(sky,vec3(.12,.73,.77),.23);
      color=mix(inside,sky,disk);
      color=mix(color,vec3(.19,.69,.81)*(.86+.41*a.z+.33*b.z),surge*.81);
      alpha=depthFade*(1.-smoothstep(8.,46.,distanceToEye))*(.82+.18*disk);
    }
    gl_FragColor=vec4(color,alpha);
    #include <colorspace_fragment>
  }
`


// Extend the bathymetry above the strandline. The beach follows the same
// coordinates as the hull clearance test. Distant ridges never replace the
// traversable shelf. Neighbouring strips sample the exact same end column.
const coastWidth=192
const coastRows=101
function headland(cell,detailed){
  const random=seeded(40188^Math.imul(cell,107417)),xyz=[],kind=[],indices=[]
  const origin=cell*coastWidth
  function land(x,z){
    const base=seafloor(x,z)+.07
    const coast=T.MathUtils.smoothstep(z,41+3*sin(.22*x),86)
    const thicket=T.MathUtils.smoothstep(base,.84,2.7)
    const peak=(u,v,r,s)=>exp(-(((x-u)/r)**2+((z-v)/s)**2))
    const folds=.6*sin(.106*x+.042*z)+.26*cos(.249*x-.08*z+sin(.13*z))+.14*sin(.71*x)
    const head=T.MathUtils.smoothstep(Math.abs(x),83,146)
    const crag=.62+.25*cos(.043*x+sin(.015*x))+.16*sin(.097*x+.035*z)
    const outcrop=head*crag*exp(-(((z-122-14*sin(.036*x))/38)**2))
    const face=peak(-33,122,29,30)+.92*peak(51,107,37,30)+outcrop
    const scarp=T.MathUtils.smoothstep(face+.13*folds,.39,.62)
    const erosion=.52*sin(.683*x-.046*z+folds)+.29*cos(1.014*x-.061*z)+.19*sin(x*2.4+z)
    const ridge=12*peak(13,166,43,49)+face*9+scarp*(11+3*erosion)
    const canopy=1.02+.29*cos(.86*x+.68*z+folds*2.13)+.22*cos(x-1.2*z+erosion)+.17*sin(2.4*x+.43*z)
    const inland=base+thicket*canopy+coast*((1.+.18*folds)*ridge+2.6+5*folds)
    const bay=22*sin(.025*x)+13*cos(.067*x)+6*folds
    return T.MathUtils.lerp(inland,-2,T.MathUtils.smoothstep(z,166+bay,235+bay))
  }
  function point(x,y,z,type=0,u=0,v=0){
    xyz.push(x,y,z)
    kind.push(type,u,v)
  }
  function quad(a,b,c,d){indices.push(a,c,b,b,c,d)}
  const step=detailed?1:6,width=coastWidth/step+1
  for(let k=0;k<=coastRows;k++){
    const z=24+k+.005*Math.max(0,k-34)**2.46
    for(let i=0;i<width;i++){
      const j=i-(width-1)/2
      const x=origin+j*step
      point(x,land(x,z),z)
      if(k&&i){
        const b=k*width+i
        quad(b-width-1,b-width,b-1,b)
      }
    }
  }
  const terrain=indices.length
  for(let i=0;detailed&&i<67;i++){
    const x=origin+(random()-.5)*172,z=41.4+4*sin(x*.076)+random()*9.
    const bottom=land(x,z)-1.04
    if(bottom<-.74)continue
    const h=4.8+5.3*random(),dx=4.*(random()-.53),dz=-.37-2*random()
    for(let j=0;j<=6;j++){
      const f=j/6,r=(.167-.072*f)*(1.+.12*sin(9*f))
      for(let k=0;k<6;k++){
        const a=k*tau/6,b=xyz.length/3
        point(x+dx*f*f+r*cos(a),bottom+h*f,z+dz*f*f+r*sin(a),1,f,0)
        if(j)quad(b-6,b-6+(k<5?1:-5),b,b+(k<5?1:-5))
      }
    }
    for(let j=0;j<12;j++){
      const a=j*2.41+i,r=(.21+.16*random())*h,droop=1.38+2.13*random()
      for(let k=0;k<=7;k++){
        const f=k/7,s=.024+.32*sin(PI*f)**.8,b=xyz.length/3
        const y=bottom+h+r*(1.48*f-droop*f*f*.62)
        for(const side of [-1,1])point(x+dx+r*f*cos(a)-s*side*sin(a),y,z+dz+r*f*sin(a)+s*side*cos(a),2,side,f)
        if(k)quad(b-2,b-1,b,b+1)
      }
    }
  }
  // Overlapping shrub canopies break up the tree line. The same terrain
  // sample seats each crown and palm trunk on the beach.
  for(let i=0;detailed&&i<512;i++){
    const x=origin+(random()-.5)*193,z=42.1+random()**1.45*22,y=land(x,z)
    if(y<1.76)continue
    const h=.72+random()*1.29,r=h*(.54+random()*.57)
    for(let j=0;j<=3;j++){
      const f=j/3,rad=r*cos(PI*f*.5)
      for(let k=0;k<6;k++){
        const a=i+k*tau/6,b=xyz.length/3
        const size=rad*(.84+.35*random())
        point(x+size*cos(a),y-.74+h*sin(PI*f*.5),z+size*sin(a),3,f,0)
        if(j)quad(b-6,b-6+(k<5?1:-5),b,b+(k<5?1:-5))
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('kind',new T.Float32BufferAttribute(kind,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return {geometry,terrain}
}
function coastMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float seconds;
      attribute vec3 kind;
      varying vec3 world,slope,leaf;
      void main(){
        world=position;
        if(kind.x>1.5&&kind.x<2.5){
          world.x+=kind.z*kind.z*.18*sin(seconds*2.+position.x*.31);
          world.y+=kind.z*kind.z*.11*cos(seconds*2.2+position.z*.69);
        }
        slope=normal;
        leaf=kind;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:skyLight+lens+`
      varying vec3 world,slope,leaf;
      void main(){
        vec3 q=world-cameraPosition;
        if(world.y<-.076||clearance(normalize(q))<0.)discard;
        vec3 color;
        vec3 normal=normalize(slope);
        if(leaf.x>2.5){
          vec2 p=world.xz+world.y*vec2(.13,.65);
          float leaves=n(.54*p)+.77*n(2.51*p);
          float openSky=.34+leaf.y*.47+.19*max(0.,-dot(normal,sun))+.69*leaves;
          color=mix(vec3(.008,.043,.008),vec3(.132,.264,.025),smoothstep(.82,1.63,openSky));
          color*=.59+.43*leaf.y;
        }else if(leaf.x>1.5){
          float rib=leaf.z*21.-abs(leaf.y)*.68;
          if(fwidth(rib)<.54&&fract(rib)>.94-.25*abs(leaf.y))discard;
          float lit=.5+.5*dot(normal,sun);
          color=mix(vec3(.006,.031,.014),vec3(.137,.24,.042),lit*lit);
          color*=1.-.27*abs(leaf.y);
        }else if(leaf.x>.5){
          color=vec3(.095,.062,.031)*(.86+.14*cos(leaf.y*193.))*smoothstep(.01,.24,leaf.y);
        }else{
          vec2 p=world.xz+world.y*vec2(.2,.36);
          float mottling=.54*n(.081*p)+.77*n(.414*p)+.59*n(1.38*p);
          float beach=1.-smoothstep(.61,1.54,world.y+.84*mottling-.78);
          float front=max(0.,dot(normal,normalize(sun+vec3(0.,.59,0.))));
          color=mix(vec3(.004,.023,.017),vec3(.089,.207,.036),smoothstep(.53,1.41,mottling));
          vec2 wall=world.xy+vec2(.094*world.z+.13*world.y,.14*world.x);
          float streaks=n(wall*vec2(.213,.026))+.47*n(wall*vec2(.42,.15));
          vec3 stone=mix(vec3(.072,.068,.06),vec3(.438,.398,.321),streaks*.83);
          color=mix(color,stone*mottling,1.-smoothstep(.47,.75,normal.y+.084*mottling));
          color*=.24+front*1.07;
          color*=.47+.94*n(.007*p+.09*mottling);
          vec3 sand=vec3(.897,.706,.395)*(.8+.2*mottling)*mix(.49,1.,smoothstep(.055,.29,world.y));
          if(world.y<.37){
            vec2 drift=p-vec2(.11,.55)*seconds;
            float wash=world.y-elevation(q.xz);
            float foam=n(.43*drift)+.59*n(1.29*drift)+.34*n(3.14*drift);
            float lace=smoothstep(.43,1.13,foam-1.8*wash);
            sand=mix(sand,vec3(.923,.987,.958),lace*(1.-smoothstep(.023,.176,wash)));
          }
          color=mix(color,sand,beach);
        }
        float mist=1.-exp(-.00285*max(0.,length(q)-21.));
        color=mix(color,vec3(.27,.456,.62),mist);
        if(length(q)>315.)color=mix(color,seascape(normalize(q)),smoothstep(315.,540.,length(q)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
}

// Keep a bounded neighbourhood even on very long swims along the shore.
// Build one nearby strip per frame before surfacing, with coarse silhouettes
// farther away. Small hysteresis avoids reallocating at sector boundaries.
function shoreline(root,uniforms){
  const tiles=new Map(),material=coastMaterial(uniforms)
  const cone=new T.Frustum(),matrix=new T.Matrix4()
  let sector=Infinity,close=false
  function release(tile){
    tile.mesh?.removeFromParent()
    tile.mesh?.geometry.dispose()
    tiles.delete(tile.cell)
  }
  function clear(){
    for(const tile of tiles.values())release(tile)
  }
  function update(camera,visible){
    const eye=camera.position
    if(eye.y< -6||eye.z< -522){
      if(eye.y< -15||eye.z< -565)clear()
      else for(const tile of tiles.values())if(tile.mesh)tile.mesh.visible=false
      return
    }
    if(Math.abs(eye.x-sector*coastWidth)>coastWidth*.59)sector=round(eye.x/coastWidth)
    close=eye.z>(close?-231:-181)
    const detailed=i=>close&&Math.abs(i-sector)<=1
    for(const tile of tiles.values()){
      if(Math.abs(tile.cell-sector)>3||tile.detailed!==detailed(tile.cell))release(tile)
    }
    matrix.makeRotationFromQuaternion(camera.quaternion).setPosition(eye).invert()
    cone.setFromProjectionMatrix(matrix.premultiply(camera.projectionMatrix))
    let made=false
    for(const offset of [0,-1,1,-2,2,-3,3]){
      const cell=sector+offset,x=cell*coastWidth
      let tile=tiles.get(cell)
      if(!tile){
        const bounds=new T.Box3(new T.Vector3(x-102,-3,22),new T.Vector3(x+102,62,291))
        const trees=bounds.clone()
        trees.max.z=70
        tile={cell,bounds,trees,detailed:detailed(cell)}
        tiles.set(cell,tile)
      }
      const shown=visible&&cone.intersectsBox(tile.bounds)
      if(!tile.mesh&&(shown||!made&&tile.detailed)){
        const {geometry,terrain}=headland(cell,tile.detailed)
        const mesh=tile.mesh=new T.Mesh(geometry,material)
        tile.terrain=terrain
        mesh.name='岛岸沙滩与椰林'
        mesh.frustumCulled=false
        root.add(mesh)
        made=true
      }
      if(!tile.mesh)continue
      tile.mesh.visible=shown
      if(shown)tile.mesh.geometry.setDrawRange(0,cone.intersectsBox(tile.trees)?Infinity:tile.terrain)
    }
  }
  return {update,clear,dispose(){clear();material.dispose()}}
}

export function horizon(scene){
  const root=new T.Group(),wind=windMap(),size=new T.Vector2()
  root.name='浪尖与海岸'
  const u={
    seconds:{value:0},gap:{value:0},lensRange:{value:.21},depthFade:{value:1},wind:{value:wind},
    sun:{value:new T.Vector3(-.39,.37,-.91).normalize()},flightSky:{value:null},
    toFlight:{value:new T.Matrix3()},linkedSky:{value:0},evening:{value:0},
    reef:{value:null},texel:{value:new T.Vector2()},grabbed:{value:0},
    wave:{value:waves.map(w=>new T.Vector4(w.x,w.z,w.phase,w.a))}
  }
  function setSky(sky,yaw){
    u.flightSky.value?.dispose()
    u.flightSky.value=null;u.linkedSky.value=0;u.evening.value=0
    u.sun.value.set(-.39,.37,-.91).normalize()
    if(!sky)return
    const {size,faces,light,dusk}=sky
    const texture=new T.CubeTexture(faces.map(data=>new T.DataTexture(data,size,size)))
    texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true
    // The ocean faces -Z and the flight faces +Z. Both keep world up.
    const angle=yaw+PI,c=cos(angle),s=sin(angle)
    u.toFlight.value.set(c,0,s,0,1,0,-s,0,c)
    u.sun.value.fromArray(light).applyAxisAngle(new T.Vector3(0,1,0),-angle)
    u.flightSky.value=texture;u.linkedSky.value=1;u.evening.value=dusk
  }
  const mirror=whaleMirror(u)
  const dome=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:domeVertex,fragmentShader:skyFragment
  }))
  dome.name='晴空与积云'
  dome.renderOrder=-90
  dome.frustumCulled=false
  const sea=new T.Mesh(waterGrid(),new T.ShaderMaterial({
    uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:surfaceVertex,fragmentShader:surfaceFragment
  }))
  sea.name='海水折射与波光'
  sea.renderOrder=11
  sea.frustumCulled=false
  sea.onBeforeRender=(renderer,_,camera)=>{
    u.grabbed.value=0
    if(u.gap.value< -u.lensRange.value||camera.position.y>=121||renderer.getRenderTarget()||renderer.outputColorSpace!==T.SRGBColorSpace)return
    renderer.getDrawingBufferSize(size)
    let frame=u.reef.value
    if(!frame||frame.image.width!==size.x||frame.image.height!==size.y){
      frame?.dispose()
      frame=u.reef.value=new T.FramebufferTexture(size.x,size.y)
      frame.minFilter=frame.magFilter=T.LinearFilter
      u.texel.value.set(1/size.x,1/size.y)
    }
    renderer.copyFramebufferToTexture(frame)
    u.grabbed.value=1
  }
  const contact=new T.Mesh(dome.geometry,new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:domeVertex,fragmentShader:contactFragment
  }))
  contact.name='水线'
  contact.renderOrder=12
  contact.frustumCulled=false
  const coast=shoreline(root,u)
  const wakes=impacts(root,u,waveParams,waveHeight)
  const front=new T.Vector3()
  root.add(dome,sea,contact)
  scene.add(root)
  function update(t,camera,dt){
    const eye=camera.position
    wakes.update(t,eye,dt)
    root.visible=eye.y>-39
    if(eye.y< -6&&u.reef.value){
      u.reef.value.dispose()
      u.reef.value=null
    }
    if(!root.visible){coast.clear();return}
    const gap=u.gap.value=eye.y-wakes.height(eye.x,eye.z,t)
    // A breaking crest is steeper than the ambient swell. Keep both
    // hemispheres until the whole camera dome clears the disturbed water.
    const active=u.collisionCount.value>0
    const range=u.lensRange.value=active?.36:.21
    // Reject the entire coast when even the corner rays face open water.
    const proj=camera.projectionMatrix.elements
    const edge=Math.sqrt(1.-1./(1.+1./(proj[0]**2)+1./(proj[5]**2)))
    front.set(0,0,-1).applyQuaternion(camera.quaternion)
    dome.visible=gap> -range
    coast.update(camera,dome.visible&&(eye.z>=24||front.z>-edge))
    sea.visible=Math.abs(eye.y)<(active?1.1:.21)||front.y*Math.sign(gap)<edge
    contact.visible=Math.abs(gap)<range
    u.seconds.value=t
    u.depthFade.value=1-T.MathUtils.smoothstep(-eye.y,14,39)
    waves.forEach((w,i)=>{
      u.wave.value[i].z=(eye.x*w.x+eye.z*w.z+w.phase-t*w.speed)%tau
    })
  }
  function dispose(){
    root.removeFromParent()
    coast.dispose()
    root.traverse(o=>{if(o!==contact)o.geometry?.dispose();o.material?.dispose()})
    mirror.dispose()
    u.flightSky.value?.dispose()
    wind.dispose()
    u.reef.value?.dispose()
  }
  const surface={update,setSky,get linked(){return !!u.linkedSky.value},reflect:mirror.reflect,get reflecting(){return !!u.mirrorOn.value},height:wakes.height,clearImpacts:wakes.clear,dispose,
    impact(e){if(wakes.impact(e))surface.onContact?.(e)}}
  return surface
}
