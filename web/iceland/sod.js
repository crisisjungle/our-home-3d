// The lower fall cuts into its south bank beneath the grass. The tilted
// chart keeps the lip and its dark underside in the same reconstruction.
// See scripts/iceland/reconstruction/southbank34 for masks and fit.
import * as T from 'three'
import {random} from '../outside-art.js'
import {inflateMap} from './decode.js'
import {cliffCeiling} from './cliff-ceiling.js'
import {outerBlocks,riverBrow} from './bank-rim.js'
import {shared} from './light.js'
import {dryJoint} from './pool-skin.js'
import {scatterGeometry,scatterMaterial} from './terrace.js'
import sod from './sod.json'
import cover from './sod-cover.json'
import meadow from './terrace35.json'

const {rows,start,toe,extent,slope}=sod
const q=Math.SQRT1_2,step=extent/(rows-1)
const {smoothstep,lerp}=T.MathUtils

let chart,bounds,back,blocks,hill,brow,outer
function radii(){
  if(chart)return chart
  const bytes=inflateMap(sod.mm)
  const packed=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
  if(packed.length!==rows*rows||packed.length>65535)throw Error('Invalid lower bank')
  chart=new Float32Array(packed.length)
  for(let j=0;j<rows;j++){
    let d=0
    for(let i=0;i<rows;i++){
      const m=j*rows+i
      d+=packed[m]
      chart[m]=d*.001
    }
  }
  return chart
}

// Shrink the old coarse support along the same oblique ray. Its far
// edge still meets the submerged bed and the rapid's buried side.
export function seatBank(e,n,h){
  const r=q*(e-63+n+3),s=q*(e-63-n-3),v=h-slope*r
  const u=(s-start)/step,w=(v-toe)/step
  if(u<=0||u>=rows-1||w<=0||w>=rows-1)return [e,n,h]
  const a=Math.floor(u),b=Math.floor(w),t=a+b*rows,c=radii()
  const lip=lerp(lerp(c[t],c[t+1],u-a),lerp(c[t+rows],c[t+rows+1],u-a),w-b)
  const edge=smoothstep(s,-1.28,-.93)*(1-smoothstep(s,4.87,5.62))
  const joint=smoothstep(e,61.28,62.01)*smoothstep(v,2.68,3.37)*(1-smoothstep(v,8.2,9.08))
  const cut=Math.min(1.36,Math.max(0,r-lip+.164))*edge*joint
  return [e-q*cut,n-q*cut,h-slope*cut]
}

export function sodGrid(){
  const f=radii(),position=new Float32Array(3*f.length),uv=new Float32Array(2*f.length)
  const indices=new Uint16Array(6*(rows-1)**2)
  let k=0
  for(let j=0;j<rows;j++){
    const v=toe+j*step
    for(let i=0;i<rows;i++){
      const m=j*rows+i,s=start+i*step,r=f[m]
      position[3*m]=-63-q*(r+s)
      position[3*m+1]=v+slope*r
      position[3*m+2]=-3+q*(r-s)
      uv[2*m]=i/(rows-1)
      uv[2*m+1]=j/(rows-1)
      if(i>0&&j>0){
        indices[k++]=m-1-rows;indices[k++]=m-1;indices[k++]=m-rows
        indices[k++]=m-rows;indices[k++]=m-1;indices[k++]=m
      }
    }
  }
  return {position,uv,indices}
}

export function sodFloor(e,n){
  if(e<44||e>=73||n< -14||n>=0)return 0
  if(!hill&&e<64&&n< -4)meadowGrid()
  const shoulder=Math.max(hill?.(e,n)||0,blocks?.(e,n)||0,brow?.(e,n)||0,outer?.(e,n)||0)
  if(e<54||n< -12)return shoulder
  if(!bounds){
    const {position,indices}=sodGrid()
    bounds=cliffCeiling(position,indices,54,-12,120,80)
  }
  return Math.max(bounds(e,n),back?.(e,n)||0,shoulder)
}

// The rounded shoulder beside the top two steps. Heights and vegetation
// come from separate observations. Keep the same triangles when sampling
// the flight ceiling. West/east texture borders follow plan coordinates.
export function meadowGrid(){
  const {w,h,e,n,pitch}=meadow
  const l=inflateMap(meadow.mm),raw=inflateMap(meadow.cover)
  const delta=new Int16Array(l.buffer,l.byteOffset,w*h)
  const cells=new Uint16Array(raw.buffer,raw.byteOffset,w*h)
  if(w*h>=65536||l.byteLength!==2*w*h||l.byteLength!==raw.byteLength)
    throw Error('Missing lower meadow columns')
  const position=new Float32Array(w*h*3),uv=new Float32Array(w*h*2)
  const indices=new Uint16Array(6*(w-1)*(h-1))
  let k=0
  for(let j=0;j<h;j++){
    let height=0
    for(let i=0;i<w;i++){
      const m=j*w+i
      height+=delta[m]
      position[m*3]=-e-i/pitch
      position[m*3+1]=height*.001
      position[m*3+2]=n+j/pitch
      uv[m*2]=-2;uv[m*2+1]=(cells[m]>>9)/15
      if(i&&j){
        indices[k++]=m-w-1;indices[k++]=m-w;indices[k++]=m-1
        indices[k++]=m-1;indices[k++]=m-w;indices[k++]=m
      }
    }
  }
  if(!hill)hill=cliffCeiling(position,indices,44,-14,160,88)
  return {position,uv,indices,cells}
}

// Decimetre-scale clumps on the dry bank. All four margins and inactive
// cells are tucked beneath the unmodified terrain. The sparse mask comes
// from the original nadir mosaic, not the front-facing cliff images.
export function bankMantle(ground){
  const {w,h}=cover,cells=w*h
  const position=new Float32Array(3*cells),uv=new Float32Array(2*cells)
  const indices=new Uint16Array(6*(w-1)*(h-1))
  const land=inflateMap(cover.cover),rng=random(1807218)
  if(land.length!==3*cells||cells>=65536)throw Error('Lower bank cover size')
  let k=0
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const m=j*w+i,t=3*m
    const moss=land[t]/255,soil=land[t+1]/255,quality=land[t+2]/255
    const e=56+i/16,n=-1-j/16
    const margin=Math.min(i,j,w-1-i,h-1-j)
    const wet=smoothstep(n,-7.58,-3.59)*(1-smoothstep(e,60.84,62.78))
    const cap=ground.elevation(e,n)
    const high=smoothstep(cap,3.22+2.8*wet,4.91+1.89*wet)
    // Nadir samples carry no lateral information on near-vertical rock.
    // Test the support before adding micro-relief, at a wider baseline
    // than the 6.25 cm spacing of the ground detail.
    const dx=ground.elevation(e+.28,n)-ground.elevation(e-.28,n)
    const dz=ground.elevation(e,n+.28)-ground.elevation(e,n-.28)
    const normalY=.56/Math.hypot(dx,dz,.56)
    const dry=smoothstep(normalY,.41,.69)*smoothstep(cap,5.23,6.93)
    const apron=smoothstep(margin,0,8)*smoothstep(quality,.036,.73)*high*dry
    const root=.019+.098*moss+.033*soil+.029*(rng()-.5)
    const hummock=.51+.25*Math.sin(e*8.29+4.9*n)+.24*Math.cos(e*3.22-n*8.8)
    const height=cap+lerp(-.13,root+.122*moss*hummock,apron)
    position[t]=-e;position[t+1]=height;position[t+2]=n
    uv[m*2]=-1;uv[m*2+1]=apron
    if(i>0&&j>0){
      indices[k++]=m-1-w;indices[k++]=m-1;indices[k++]=m-w
      indices[k++]=m-w;indices[k++]=m-1;indices[k++]=m
    }
  }
  return {position,uv,indices,land}
}

const vertexShader=`
varying vec2 at;
varying vec3 p,N;
void main(){
  p=position;N=normal;at=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

const fragmentShader=shared+`
uniform vec3 craft;
uniform float flying;
uniform sampler2D sodPhoto,sodGroundPhoto,bankMeadowPhoto,basalt,lichen,turf,joints;
${dryJoint}
varying vec2 at;
void main(){
  vec3 v=p-cameraPosition;
  float d=length(v);
  vec3 ray=v/max(.00001,d);
  vec3 n=normalize(gl_FrontFacing?N:-N);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  n=normalize(mix(n,face,.37));
  vec2 st=vec2(.707107*(-p.x-p.z),p.y+.05*p.x);
  vec3 weight=n*n;weight*=weight;
  weight/=max(.001,dot(weight,vec3(1.)));
  vec3 rock=texture2D(basalt,.39*p.zy,-.38).rgb*weight.x
           +texture2D(basalt,.39*p.xz,-.38).rgb*weight.y
           +texture2D(basalt,.39*p.xy,-.38).rgb*weight.z;
  vec3 joint=texture2D(joints,st*.243+.018*p.xz,-.58).rgb;
  vec3 micro=texture2D(joints,st*1.42+p.xz*.45,-.41).rgb;
  vec3 moss=texture2D(lichen,st*.373+p.xz*.127,-.48).rgb;
  vec3 grass=texture2D(turf,.31*p.xz+.147*p.xy,-.35).rgb;
  float veil=dot(grass,vec3(.31,.56,.13));
  float breaks=dot(rock,vec3(.38,.46,.16));
  float grain=.41*joint.b+.46*breaks+.32*micro.g;
  float rise=smoothstep(.14,.86,n.y+.64*(moss.g-.34)+.34*(veil-.42));
  float growth=smoothstep(5.38,7.11,p.y+.72*(moss.r-.48));
  float top=growth*(.32+.68*rise);
  bool apron=at.x<-.5;
  vec4 site=texture2D(sodPhoto,at,-.52);
  if(apron)site=vec4(0.);
  vec2 bank=vec2(-p.x-56.,p.z+10.)/vec2(14.,9.);
  vec4 survey=texture2D(sodGroundPhoto,bank,-.48);
  if(at.x< -1.5)survey=texture2D(bankMeadowPhoto,vec2(-p.x-45.,p.z+13.5)/vec2(18.,9.),-.42);
  float valid=smoothstep(.04,.87,site.a);
  float cap=smoothstep(.24,.71,top+.41*(joint.r-.38));
  vec3 stone=vec3(.036,.034,.032)*max(.19,.29+1.34*grain-.46*joint.r);
  float recess=1.-smoothstep(4.16,6.62,p.y);
  vec3 jointed=jointStone(p,n,.97,.11);
  stone=mix(stone,.25*stone+.35*jointed,recess);
  vec3 cover=mix(vec3(.052,.047,.014),vec3(.086,.09,.035),rise);
  cover*=max(.23,.11+1.24*veil+.54*moss.g+.31*joint.b);
  vec3 albedo=mix(stone,cover,cap);
  float plant=smoothstep(.018,.13,min(site.r,site.g)-site.b);
  float near=1.-smoothstep(5.2,23.,d);
  vec3 tone=site.rgb*mix(vec3(1.),vec3(.914,.98,.82),plant*(1.-.63*autumn));
  // Recover the joint detail of the rock under the brow. The photo
  // already contains the deep shadow of that overhang.
  float undercut=(1.-plant)*(1.-smoothstep(.116,.312,site.g));
  tone+=vec3(.044,.041,.036)*(1.-smoothstep(.068,.264,site.g));
  tone+=vec3(.044,.041,.039)*undercut;
  vec3 film=pow(clamp(tone,vec3(.034),vec3(.86)),vec3(2.13));
  float tooth=.44*(micro.r-.49)+.67*(breaks-.31)+.18*(joint.g-.42);
  film*=max(.39,1.06+near*(tooth+.52*plant*(veil-.42)));
  albedo=mix(albedo,film,valid*.988);
  albedo=mix(albedo,.56*albedo+.28*jointed,.35*recess);
  float gravel=smoothstep(.06,.19,survey.r-survey.b);
  float green=smoothstep(.064,.23,survey.g-survey.b)*smoothstep(-.09,.02,survey.g-survey.r);
  float coarse=smoothstep(.11,.74,n.y+.15*grain)*smoothstep(5.36,6.95,p.y);
  float evidence=smoothstep(.03,.82,survey.a);
  bool shoulder=at.x< -1.5;
  float earth=evidence*(apron?smoothstep(.19,.87,at.y):coarse*(1.-.94*valid));
  vec3 earthTone=survey.rgb*mix(vec3(.89,.92,.99),vec3(.93,1.01,.93),green);
  float soil=.41*(micro.r-.43)+.46*(joint.b-.38)+.28*(breaks-.36);
  float fuzz=.82*(veil-.41)+.64*(grass.r-.45)+.56*(moss.g-.34);
  float fleck=smoothstep(.49,.8,micro.g+.51*joint.b-.42*grass.b);
  vec3 land=pow(max(earthTone,vec3(.04)),vec3(2.17));
  land*=clamp(.88+near*mix(soil,fuzz,green),.28,1.74);
  land+=.014*fleck*gravel*(1.-green);
  if(shoulder){
    // A steep face needs texture in elevation as well as plan. Avoid
    // carrying individual blades of the overhead image down the scarp.
    vec2 rockUV=vec2(p.x+.63*p.z,p.y+.35*p.z);
    vec3 chips=texture2D(joints,1.08*rockUV+.07*p.xz,-.51).rgb;
    vec3 blades=texture2D(turf,.27*rockUV+.22*p.xz,-.43).rgb;
    float roots=smoothstep(.23,.72,n.y+.18*(blades.g-.4));
    float flecks=dot(chips,vec3(.46,.32,.22));
    float speck=noise(p.xz*105.+rockUV*49.)-.5;
    float grassland=smoothstep(.025,.184,survey.g-survey.b)*smoothstep(-.15,-.01,survey.g-survey.r);
    float fine=mix(.73*(flecks-.38)+.84*speck,
      .81*(blades.b-.45)+.56*(moss.g-.31)+.64*speck,grassland);
    land*=vec3(1.15,1.06,.91)*clamp(1.02+near*fine,.52,1.77);
    vec3 rootTint=max(.16,1.91*flecks+1.96*breaks-.63)*vec3(.093,.077,.04);
    float shade=smoothstep(.12,.25,survey.g);
    land=mix(.27*land+.46*rootTint+.31*jointed,land,roots*(.36+.64*shade));
    n=normalize(n+near*(.28*(chips-.44)+.26*(blades-.45))+.056*green);
  }
  albedo=mix(albedo,land,earth);
  float damp=(1.-smoothstep(3.7,6.84,p.y+.36*(micro.g-.49)))*(1.-cap);
  if(at.x< -2.5){
    float speck=noise(p.xz*97.+st*46.)-.5;
    float soft=at.y+.54*(moss.g-.32)+.58*(veil-.42)+.33*speck;
    float cushion=smoothstep(.18,.69,soft+.24*n.y);
    float rough=clamp(.4+.91*grain+.42*speck+.59*(joint.g-.46),.26,1.61);
    vec3 faceRock=mix(vec3(.037,.033,.03)*rough,jointed*.77,.32);
    vec3 felt=vec3(.097,.11,.024)*clamp(.37+1.97*moss.g+.73*(veil-.44)+.54*speck,.34,1.66);
    albedo=mix(faceRock,felt,cushion);
    damp=1.-.86*cushion;
    if(at.x> -4.5){
      float seam=clamp(-at.x-3.,0.,1.);
      float mat=smoothstep(.16,.86,seam+.51*(moss.g-.31)+.34*speck);
      vec3 soilTint=vec3(.112,.091,.048)*rough;
      vec3 ground=mix(soilTint,land,smoothstep(.0,.68,survey.a));
      albedo=mix(albedo,ground,.85*mat);
      damp*=1.-mat;
    }else{
      float angle=clamp(n.y,0.,1.);
      vec2 grainUV=vec2(p.x-.19*p.z,p.y-.17*p.z+.049*p.x);
      vec3 chip=texture2D(fissures,.226*grainUV+.014*joint.rg,-.47).rgb;
      float streak=smoothstep(.16,.43,chip.g+.29*(joint.b-.4)+.14*speck);
      float depth=clamp(-at.x-5.,0.,1.);
      float seam=clamp(.074+.83*depth+.27*streak,.09,1.19);
      vec3 faceTint=pow(max(chip,vec3(.07)),vec3(2.19));
      faceTint=seam*(faceTint*vec3(.54,.46,.38)+.35*jointed);
      vec3 stem=texture2D(turf,grainUV*.376+.021*joint.rg,-.29).rgb;
      float coat=smoothstep(.28,.79,at.y+.5*(moss.g-.34)+.38*(stem.g-.49)+.21*angle+.18*seam);
      float shade=.54+.66*angle+.66*(moss.g-.32);
      vec3 mossSkin=vec3(.077,.085,.028)*clamp(1.+.87*(stem.r-.48)+1.8*(moss.g-.31)+.52*speck,.26,1.83);
      albedo=mix(faceTint,mossSkin*shade,coat);
      damp=.43*(1.-angle);
      n=normalize(n+.31*(chip-.28)+.17*(stem-.46));
    }
    n=normalize(n+.29*(joint-.41));
  }
  albedo=pastureTint(max(albedo,vec3(.0013)));
  n=normalize(n+.18*(micro-.48)+.12*(joint-.43));
  vec3 col=surface(albedo,n,1.-.41*damp);
  col=mix(col,surface(albedo,vec3(0.,1.,0.),.17),(.17+.32*undercut)*valid);
  float light=.73+.27*smoothstep(2.53,6.77,p.y);
  col*=light*(.94+.24*valid);
  vec3 r=reflect(ray,n);
  float gloss=pow(1.-clamp(-dot(n,ray),0.,1.),3.);
  col=mix(col,.85*col+(.004+.019*gloss)*mist(r),damp);
  col*=shipShadow(p,craft,flying);
  gl_FragColor=vec4(air(col,ray,d),1.);
  #include <colorspace_fragment>
}`

function addBank(scene,material,{position,uv,indices},name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.name='Kirkjufellsfoss · '+name
  mesh.userData.riverCaster=true
  scene.add(mesh)
  return g
}

// Keep each root on its own triangle. Long stalks and loose gravel
// cannot cling to a vertical face. Only low cushions grow on the edge.
function fringe(scene,uniforms,face,mantle,mask,meadowMesh,cells){
  const brow=inflateMap(cover.brow)
  const rng=random(704319),solids=[],stems=[]
  if(brow.length!==2*rows*rows)throw Error('Lower bank colour mask')
  for(const geom of [face,mantle,meadowMesh]){
    const front=geom===face,upper=geom===meadowMesh
    const {position:p,normal:n,uv}=geom.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
      if(y<4.4||ny<.12||(!upper&&x> -57.14))continue
      const a=(z+x+66)*-q
      const on=front?brow[2*i+1]/255:uv.getY(i)
      if(on<.81||!front&&y<6.57)continue
      const green=front?brow[2*i]/255:upper?(cells[i]&31)/31:mask[3*i]/255
      const r=q*(-x-63+z+3)
      if(!front&&r>-.86&&a<5.55&&a>-.98&&x< -61.72)continue
      function set(type,radius){
        const seeds=type===2?stems:solids
        // Move each cluster within its own triangle. Interpolating before
        // packing avoids both a visible grid and hovering stones on slopes.
        let a=x,b=y,c=z
        if(upper&&i+meadow.w<p.count&&i%meadow.w<meadow.w-1){
          const s=Math.sqrt(rng()),t=s*rng()
          a-=t/meadow.pitch
          b+=(p.getY(i+1)-y)*t+(p.getY(i+meadow.w)-y)*(s-t)
          c+=(s-t)/meadow.pitch
        }
        seeds.push(Math.round(a*1000),Math.round(b*1000),Math.round(c*1000),
          Math.round(radius*1000),Math.round(nx*1e4),Math.round(nz*1e4),type)
      }
      if(green>(upper?.16:.22)){
        const vein=.48+.27*Math.sin(7.04*x+3.19*z)+.32*Math.cos(x*3.97-z*6.26)
        const clump=smoothstep(vein,.24,.79)
        const chance=green*(front?.75:upper?.12+.96*clump:.29)
        if(ny>.23&&rng()<chance*(upper?.26:.69))set(3,upper?.024+.061*rng()**1.69:.023+.043*rng()**1.92)
        if(ny>.51&&rng()<chance*.96)set(2,upper?.051+.11*rng()**1.41:.033+.096*rng()**1.56)
      }else if(ny>.68&&r<.1&&rng()<.29){
        const size=upper?.011+.038*rng()**2:.012+.061*rng()**3
        set(size>.063?0:1,size)
      }
    }
  }
  const {geometry:g,root,firstTuft}=scatterGeometry(solids.concat(stems))
  const vis=new Uint8Array(3*root.length)
  for(let i=0;i<root.length;i++)vis[i*3+2]=16
  g.setAttribute('cover',new T.BufferAttribute(vis,3,true))
  const mesh=new T.Mesh(g,scatterMaterial({...uniforms}))
  mesh.name='下瀑南岸 · 苔团、石屑和草丛'
  mesh.userData.riverReceiver=true
  mesh.userData.stones=solids.length/7
  mesh.userData.stems=stems.length/7
  const center=new T.Vector3(-64,6.7,-5.3)
  mesh.onBeforeRender=(_,__,eye)=>{
    const reach=eye.projectionMatrix.elements[5]*(uniforms.screenHeight?.value||900)/900
    g.setDrawRange(0,eye.position.distanceTo(center)>9+36*reach?firstTuft:Infinity)
  }
  blocks=cliffCeiling(g.attributes.position.array,g.index.array,44,-14,216,112)
  scene.add(mesh)
}

export function bankSod(scene,uniforms,ground,course){
  const face=sodGrid(),apron=bankMantle(ground)
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms},vertexShader,fragmentShader,side:T.DoubleSide
  })
  const a=addBank(scene,material,face,'下瀑南岸岩檐')
  const b=addBank(scene,material,apron,'下瀑南岸草甸')
  const hillock=meadowGrid()
  const c=addBank(scene,material,hillock,'下瀑南岸草丘')
  const ledge=riverBrow(ground,course)
  addBank(scene,material,ledge,'下瀑南岸弯道')
  brow=cliffCeiling(ledge.position,ledge.indices,44,-14,168,128)
  const shoulder=outerBlocks(ground)
  addBank(scene,material,shoulder,'下瀑南岸侧岩')
  outer=cliffCeiling(shoulder.position,shoulder.indices,66,-9,56,56)
  fringe(scene,uniforms,a,b,apron.land,c,hillock.cells)
  if(!bounds)bounds=cliffCeiling(face.position,face.indices,54,-12,120,80)
  back=cliffCeiling(apron.position,apron.indices,55,-11,128,88)
}

