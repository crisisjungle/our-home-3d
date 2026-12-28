// East side of the bay, local ENU metres. The two 1 m grids share E684.
// No camera image is displayed. See reconstruction/bight31 for sampling.
import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import table from './bight.json'

const {field}=table
export const bayPatches=table.tiles
const {nx,ny}=field
const cover=inflateMap(field.cells)
if(cover.length!==4*nx*ny)throw Error('Invalid survey of the eastern shore')
function cell(e,n){
  const i=Math.round(e-field.e),j=Math.round(field.n-n)
  return i<0||j<0||i>=nx||j>=ny?-1:4*(j*nx+i)
}

// Both grids sample the same parent on their dry edge. Use centred
// differences on their common 1 m edge even if the camera sees only one.
export function joinBight(grid,positions,normals,tiles){
  const [south,north]=tiles
  for(let k=0;k<positions.length;k+=3){
    const z=positions[k+2]
    if(positions[k]!==-684||z<=608||z>=748)continue
    const dx=north.sample(685,z)-south.sample(683,z)
    const dz=grid.sample(684,z-1)-grid.sample(684,z+1)
    const r=1/Math.sqrt(4+dx*dx+dz*dz)
    normals[k]=r*dx;normals[k+1]=2*r;normals[k+2]=r*dz
  }
}

const face=`
  if(max(bight.r,max(bight.g,bight.b))>.002){
    // Light above the tide, dark where black particles remain saturated.
    // Lift the cut in a separate coordinate so grass cannot hang vertically.
    vec2 bank=mat2(.83,.557,-.557,.83)*(en+vec2(-.59,.29)*pos.y);
    float granule=noise(bank*9.13)-.5,gritEdge=noise(bank*22.21)-.5;
    float clusters=noise(bank*.53)-.5;
    float faceMark=texture2D(basalt,bank*.154).g-.31;
    float shortMark=texture2D(crags,bank*.42).g-.4;
    float post=bight.a-.516;
    float rolloff=1.-smoothstep(34.,157.,dist);
    float gritMix=gritEdge*.49+granule*.58+shortMark*.61;
    float pebbles=0.;
    float gritLight=0.;
    // A shallow elliptical facet and its lee, resolved only when the
    // camera sees individual thumb-size fragments of the strand.
    vec2 site=mat2(.76,-.65,.65,.76)*bank*vec2(8.42,11.14);
    float pixels=1.-smoothstep(.13,.71,max(fwidth(site.x),fwidth(site.y)));
    if(pixels>.005){
      vec2 grid=floor(site),v=fract(site)-.5;
      vec3 seed=fract(grid.xyx*vec3(.1493,.1569,.1973));
      seed+=dot(seed.zxy,seed.yxz+16.51);
      seed=fract((seed.xxx+seed.yyz)*seed.zyx);
      v+=(seed.xy-.5)*.45;
      float r=.09+.277*seed.z;
      float cap=1.-smoothstep(.47*r,r,dot(v,v)*3.2);
      float shadow=1.-smoothstep(.2*r,r,dot(v-vec2(.07,.12),v-vec2(.07,.12))*2.3);
      pebbles=pixels*(.38+.57*noise(bank*.651))*(1.-smoothstep(.56,.79,seed.z));
      gritLight=cap*(.09+.45*seed.y-.96*v.y-.7*v.x)-.64*shadow;
    }
    float coastValue=clamp(.51*post+.49*faceMark+.24*clusters+.52*gritMix*rolloff,-.54,.53);
    float clump=noise(bank*.129+5.1)-.5;
    float wetHeight=.159+.25*clusters+.23*gritMix+.39*clump+.056*sin(.73*en.y-seconds*1.25);
    float wet=1.-smoothstep(wetHeight-.18,wetHeight+.27,pos.y);
    float iron=smoothstep(-.098,.32,shortMark+.69*clusters+.51*post);
    vec3 flood=mix(vec3(.196,.185,.183),vec3(.269,.273,.282),iron);
    vec3 dry=mix(vec3(.563,.523,.469),vec3(.392,.354,.309),iron);
    dry*=1.+(.09+.186*july)*smoothstep(101.,654.,dist);
    float darkGrit=smoothstep(.091,.419,.76*clump+.14*clusters+.37*faceMark+.66*post);
    dry=mix(dry,.81*flood,darkGrit*(.72-.19*july));
    vec3 ballast=mix(dry,flood,wet);
    ballast*=max(.46,1.+coastValue+rolloff*.18*gritMix);
    float edgeRough=smoothstep(.081,.77,bight.r+.184*clusters+.198*post+.113*gritMix);
    float soot=smoothstep(.197,.472,-granule*.45-.53*gritEdge-.19*noise(bank*32.19));
    ballast*=1.-.65*rolloff*soot+.91*pebbles*gritLight;
    float grassBreak=smoothstep(.17,.72,bight.b+.18*post+.15*gritMix);
    float meadow=grassBreak*(.97-.87*harvest)*(1.-.79*autumn);
    float lush=noise(en*vec2(.23,.19))-.5;
    vec3 fieldColour=albedo*vec3(.78,.967,.889);
    fieldColour*=.97+.21*lush+.25*post;
    albedo=mix(albedo,fieldColour,.82*meadow);
    vec3 apron=mix(vec3(.32,.314,.236),vec3(.437,.451,.222),.53+.61*clusters);
    apron*=clamp(1.+.73*post+.22*shortMark+.34*clusters,.51,1.46);
    albedo=mix(albedo,apron,.36*grassBreak*bight.b);
    albedo=mix(albedo,ballast,edgeRough);
    float cap=smoothstep(.062,.717,bight.g+.13*post+.16*clusters+.061*gritMix);
    float cut=cap*(.61+.39*smoothstep(.076,.36,1.-norm.y+.23*faceMark));
    float seamBreak=smoothstep(.28,.72,cap+gritMix*.19+.47*clusters+.28*post);
    cut=clamp(cut*(.57+.84*seamBreak),0.,1.);
    float ledge=sin(9.3*pos.y+.41*bank.x+3.5*clusters+2.34*shortMark+1.21*gritMix);
    float seam=smoothstep(.53,.94,ledge)*smoothstep(.01,.26,faceMark+.56*clusters+.41*post);
    vec3 earth=mix(vec3(.253,.212,.172),vec3(.452,.369,.293),iron);
    earth*=clamp(.96+.63*post+.45*faceMark+.37*gritMix-.234*seam,.38,1.37);
    earth*=1.+.64*pebbles*gritLight;
    albedo=mix(albedo,earth,cut);
    cavity*=1.-.19*cut-.15*cap*seam;
    float rockAmount=max(cut,edgeRough);
    n=normalize(mix(n,norm+vec3(.45*faceMark+.43*gritMix,0.,.18*clusters+.54*shortMark),
      rockAmount*(.49+.4*rolloff)));
  }
`
export function bightFinish(mat){
  let shore
  return mesh=>{
    const geo=mesh.geometry,p=geo.attributes.position
    let bands
    for(let k=0;k<p.count;k++){
      const h=p.getY(k)
      if(h>18||h< -1)continue
      const i=cell(-p.getX(k),p.getZ(k))
      if(i<0||!(cover[i]|cover[i+1]|cover[i+2]))continue
      if(!bands)bands=new Uint8Array(p.count*4)
      for(let j=0;j<4;j++)bands[4*k+j]=cover[i+j]
    }
    if(!bands)return
    geo.setAttribute('mineral',new T.BufferAttribute(bands,4))
    if(!mat?.isShaderMaterial||!mat.vertexShader.includes('p=position;'))return
    if(!shore)shore=new T.ShaderMaterial({
      uniforms:mat.uniforms,defines:{...mat.defines},
      vertexShader:'attribute vec4 mineral;varying vec4 bight;\n'+mat.vertexShader.replace('p=position;','bight=mineral/31.;p=position;'),
      fragmentShader:'varying vec4 bight;\n'+mat.fragmentShader.replace('vec3 diffuse=pastureTint(',face+'\n  vec3 diffuse=pastureTint(')
    })
    mesh.material=shore
  }
}

// An occasional group of cobbles grows from a deposit or the base of
// the turf cut. Their individual positions are inferred. No row inland.
export function bightRocks(elevation,uniforms){
  const rnd=random(76547655),xyz=[],axes=[],colour=[]
  const locations=new Map()
  function taken(e,z,r){
    const key=Math.floor(e)+1024*Math.floor(z)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const near=locations.get(key+i+1024*j)
      if(near?.some(([a,b,s])=>(a-e)**2+(b-z)**2<.65*(s+r)**2))return true
    }
    if(!locations.has(key))locations.set(key,[])
    locations.get(key).push([e,z,r])
    return false
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=4*(j*nx+i)
    if(cover[k]<12&&cover[k+1]<16)continue
    const u=i+field.e+.64*rnd()-.32,v=field.n-j+.64*rnd()-.32
    const depth=elevation(u,v)
    if(u<395||u>784||depth<.14||depth>4.35)continue
    const root=cover[k+1]/31,grain=cover[k+3]/31
    const chance=.058+.136*root+.046*(1.-grain)+.023*Math.sin(v*.043+u*.126)
    if(rnd()>chance)continue
    const n=3+Math.floor(rnd()*10)
    for(let l=0;l<n;l++){
      const angle=2*Math.PI*rnd(),span=l?.22+1.31*rnd():0
      const e=u+Math.cos(angle)*span,z=v+Math.sin(angle)*span
      const y=elevation(e,z)
      const loc=cell(e,z)
      if(y<.038||y>4.67||loc<0||Math.max(cover[loc],cover[loc+1])<8)continue
      const r=.045+(.138+.202*root)*Math.pow(rnd(),1.7)*(l?.74:1.)
      if(taken(e,z,r))continue
      xyz.push(-e,y+.047*r,z,rnd())
      axes.push(r,r*(.32+.51*rnd()),r*(.45+.46*rnd()),rnd()*Math.PI)
      const tone=(.067+.287*rnd())*(y<.49?.39:1.)
      colour.push(tone,tone*(.84+.16*rnd()),tone*(.69+.33*rnd()))
    }
  }
  const g=new T.InstancedBufferGeometry(),base=new T.IcosahedronGeometry(1)
  g.setAttribute('position',base.attributes.position)
  g.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(xyz),4))
  g.setAttribute('scaleRock',new T.InstancedBufferAttribute(new Float32Array(axes),4))
  g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(colour),3))
  g.instanceCount=xyz.length/4
  g.boundingSphere=new T.Sphere(new T.Vector3(-587,2,615),377)
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    attribute vec4 anchor,scaleRock;
    attribute vec3 tint;
    varying vec3 p,N,chip;
    void main(){
      vec3 a=position;
      a*=1.+.14*sin(dot(a,vec3(1.86,3.41,.84))+anchor.w*19.);
      a.y=min(a.y+.18*a.x,.816-.37*anchor.w);
      vec3 d=a*scaleRock.xyz;
      float t=scaleRock.w;
      mat2 turn=mat2(cos(t),sin(t),-sin(t),cos(t));
      d.xz=turn*d.xz;
      p=anchor.xyz+d;
      p.y-=1.41*scaleRock.y*smoothstep(92.,243.,distance(cameraPosition,anchor.xyz));
      N=normalize(a/scaleRock.xyz);N.xz=turn*N.xz;
      chip=tint*mix(.31,1.,smoothstep(-.07,.68,position.y));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:shared+`
    varying vec3 chip;
    void main(){
      if(cameraPosition.y<0.&&p.y<0.)discard;
      vec3 eye=p-cameraPosition;
      float d=length(eye);
      vec3 plane=normalize(cross(dFdx(p),dFdy(p)));
      vec3 n=normalize(mix(N,plane,.74));
      vec3 c=surface(chip*(.67+.59*noise(p.xz*72.+p.y*8.)),n,.88);
      gl_FragColor=vec4(air(c,eye/d,d),1.);
      #include <colorspace_fragment>
    }`})
  const mesh=new T.Mesh(g,material)
  mesh.name='教会山 · 潮间石块'
  return mesh
}

// The existing sampler stores the western stream mouth in R. Put
// depths from the eastern flight surface in G, in a second local UV.
export function tideChart(map,terrain){
  const {width,height,data}=map.image
  const bytes=new Uint8ClampedArray(width*height*2)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const k=j*width+i
    bytes[2*k]=data[k]
    bytes[2*k+1]=128+48*terrain.elevation(366+i,328+j*2.1)
  }
  map.image={width,height,data:new Uint8Array(bytes.buffer)}
  map.format=T.RGFormat
  map.needsUpdate=true
  return map
}
export const washLight=`
float bightReach(vec2 en){
  vec2 rim=min(en-vec2(380.,331.),vec2(790.,909.)-en);
  return smoothstep(.5,16.,min(rim.x,rim.y));
}
float bightBed(vec2 en){
  vec2 uv=(vec2(en.x-366.,(en.y-328.)/2.1)+.5)/vec2(441.,281.);
  return (255.*texture2D(mouthDepth,uv).g-128.)/48.;
}
vec3 lipWash(vec3 c,vec2 en,float bed,vec3 normal,float wave,float chip,float roller,float dist,float pixel){
  float reach=1.-smoothstep(227.,824.,dist);
  float fade=1.-smoothstep(.33,1.5,pixel);
  float u=seconds;
  // Incoming diagonal wavelets die in the lee of the low gravel bars.
  float pocket=noise(en*.028+vec2(.014,-.003)*u);
  float push=.54*wave+.63*chip+.81*roller;
  float streak=noise(en*.26-vec2(.057,.14)*u);
  float curl=noise(en*vec2(1.73,1.34)+vec2(.07,.21)*u);
  float lather=noise(en*vec2(5.86,6.51)+vec2(.19,.46)*u);
  float cycle=fract(.241*u-.011*en.y-.006*en.x+.081*streak);
  float gate=smoothstep(.445,.707,pocket+.26*streak+.21*push-.122);
  float swash=1.-smoothstep(.074,.277,abs(bed+1.16*(1.-cycle)+.082*push));
  swash*=smoothstep(.05,.26,cycle)*(1.-smoothstep(.86,.997,cycle));
  float lace=smoothstep(.38,.76,.55*curl+.26*streak+.34*lather+.28*chip);
  float rinse=1.-smoothstep(.023,.226,abs(bed+.069+.072*cos(5.*en.y+2.1*u)));
  float airFrac=gate*(.11+.89*fade)*(.154+.846*lace)*(swash*.67+rinse*.43);
  airFrac*=reach*(.57+.49*streak)*(.54+.79*lather);
  float shoal=smoothstep(-1.82,-.17,bed)*(.43+.43*pocket);
  vec3 dim=mix(c,c*vec3(.68,.84,.81)+vec3(.009,.012,.007),shoal*(.37+.41*reach));
  vec3 bubbles=surface(vec3(.57,.632,.628),normal,1.);
  return mix(dim,bubbles,clamp(airFrac,0.,.72));
}
`
