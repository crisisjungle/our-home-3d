// Upper pool, south return. The terrain height field cannot represent
// its undercut and daylight recess at the corner. See alcove.py for the
// cameras, coverage, dimensional priors and provenance of the two assets.
import * as T from 'three'
import {cliffCeiling} from './cliff-ceiling.js'
import {inflateMap} from './decode.js'
import chart from './alcove.json'
import light from './overlook-shade.json'
import {shared} from './light.js'
import {scatter} from './terrace.js'
import {shoulder} from './terrace-material.js'
import {dryJoint} from './pool-skin.js'

const vertex=`
attribute vec2 contact;
attribute vec3 cover;
varying vec2 sampleAt,wear;
varying vec3 shelter;
varying vec3 p,N;
void main(){
  p=position;N=normal;sampleAt=uv;wear=contact;shelter=cover;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment=shared+`
uniform vec3 craft;
uniform float flying;
uniform sampler2D alcovePhoto,basalt,lichen,turf,joints,bankPhoto,sill;
${dryJoint}
${shoulder()}
varying vec2 sampleAt,wear;
varying vec3 shelter;
void main(){
  vec3 eye=p-cameraPosition;
  float d=length(eye);
  vec3 ray=eye/max(d,.00001);
  vec3 n=normalize(gl_FrontFacing?N:-N);
  vec3 tri=pow(abs(n),vec3(3.));
  tri/=max(.0001,tri.x+tri.y+tri.z);
  vec3 q=p+.11*noise(p.xz+p.y*vec2(.096,.86));
  vec3 rock=texture2D(basalt,q.zy*.351,-.31).rgb*tri.x
           +texture2D(basalt,q.xz*.351,-.31).rgb*tri.y
           +texture2D(basalt,q.xy*.351,-.31).rgb*tri.z;
  vec2 face=vec2(.707107*(-p.x-p.z),p.y);
  vec3 joint=texture2D(joints,face*.226+.03*p.xz,-.29).rgb;
  vec3 micro=texture2D(joints,1.32*face+.28*p.xz).rgb;
  vec3 moss=texture2D(lichen,.334*q.xy+vec2(.31,-.114)*q.z,-.18).rgb;
  vec3 grass=texture2D(turf,.31*q.xz+.162*q.xy,-.21).rgb;
  float top=clamp(wear.y,0.,1.);
  float green=smoothstep(.21,.81,n.y-.17*joint.b+.36*moss.g);
  float jacket=smoothstep(.41,.89,top+.21*green+.34*(moss.g-.37));
  float tufts=smoothstep(.19,.74,.59*green+.54*top+.21*joint.b);
  float grain=dot(rock,vec3(.35,.47,.18));
  float cavity=1.-.41*smoothstep(.33,.67,joint.r)*(1.-green);
  vec3 stone=vec3(.074,.072,.066)*(.21+.94*grain+.85*joint.b+.26*(micro.r-.53))*cavity;
  vec3 growth=mix(vec3(.131,.125,.035),vec3(.119,.153,.021),jacket);
  vec3 aged=growth*(.21+moss.g+.61*grass.g+.41*(grain-.36));
  vec2 detritus=vec2(.62*p.z-.37*p.x+.17*p.y,.96*p.y-.32*p.x)+.084*(joint.rg-.5);
  vec2 bedUV=(vec2(3.03,4.)+vec2(1.6,1.5)*sin(.59*detritus+micro.xy*.02))/vec2(13.2,8.);
  vec4 bed=texture2D(sill,bedUV,-.26);
  vec3 fleck=bed.rgb-textureLod(sill,bedUV,3.6).rgb;
  stone*=clamp(1.+1.97*(grain-.217)+1.64*(joint.g-.47),.17,2.45);
  stone+=smoothstep(.21,.71,bed.a)*fleck*.33+.059*(joint.b-.5);
  vec3 color=mix(max(vec3(.004),stone),aged,tufts);
  vec2 en=vec2(-p.x,p.z);
  vec4 aerial=texture2D(bankPhoto,bankUV(en),-.41);
  vec2 stalk=texture2D(turf,p.xz*.129+.061*joint.bg,-.44).gr-.5;
  float stem=texture2D(turf,p.xz*.51+.03*rock.gb,-.45).g-.5;
  float mat=fbm(p.xz*.96+vec2(.18*grain,.53*joint.b))-.5;
  vec3 cap=mix(vec3(.38,.363,.217),aerial.rgb,smoothstep(.04,.72,aerial.a));
  cap=pow(clamp(cap*(1.+.79*stalk.x+.56*stalk.y+.48*stem+.47*mat+.47*(moss.g-.31)),
                      vec3(.044),vec3(.84)),vec3(2.17));
  float shoulder=smoothstep(.18,.81,n.y+.16*mat+.14*stem)*smoothstep(.2,.89,top);
  color=mix(color,cap,shoulder);
  vec4 field=texture2D(alcovePhoto,sampleAt,-.46);
  float valid=smoothstep(.075,.875,field.a)*(1.-smoothstep(.992,1.002,sampleAt.y));
  vec3 sampleRGB=field.rgb;
  float tawny=smoothstep(.015,.135,min(sampleRGB.r,sampleRGB.g)-sampleRGB.b);
  vec3 cured=sampleRGB*vec3(.84,1.021,.66);
  sampleRGB=mix(sampleRGB,cured,tawny*(.85-.63*autumn));
  vec3 mineral=pow(clamp(sampleRGB,vec3(.046),vec3(.84)),vec3(2.16));
  float detail=smoothstep(.01,.24,3.7/max(1.,d));
  mineral*=1.045+(.31*(micro.r-.46)+.28*(grain-.32)+.32*stem)*detail;
  color=mix(color,mineral,mix(.91,.985,valid)*valid);
  float depth;
  vec4 soil=landingSurface(p,n,depth);
  float path=soil.w*max(top,smoothstep(.32,.79,n.y)*.79)*(1.-.89*valid);
  color=mix(color,pow(soil.rgb,vec3(2.17)),path);
  float wet=(1.-smoothstep(12.8,16.69,p.y+.49*(grain-.5)))*(1.-jacket);
  float side=smoothstep(-21.33,-18.17,p.z)*(1.-smoothstep(4.5,6.,-p.x));
  if(side>.001){
    float crown=smoothstep(18.96,20.55,p.y);
    float cover=clamp(.08+.29*crown+.35*jacket+.14*moss.g,0.,1.);
    vec3 mineral=jointStone(p,n,wet,cover);
    float detail=side*(1.-.9*path)*(1.-.91*shoulder);
    float blind=(1.-smoothstep(14.64,16.11,p.y))*(1.-smoothstep(-18.97,-17.52,p.z));
    float fade=max(1.-smoothstep(.06,.76,valid),blind);
    color=mix(color,mineral,detail*(.059+.87*fade));
  }
  float ao=(.88+.12*smoothstep(.062,.71,wear.x))*(.71+.29*smoothstep(11.17,17.45,p.y));
  n=normalize(n+.16*(micro-.5)+.16*(joint-.5));
  n=landingNormal(p,n,depth*path);
  vec3 r=reflect(ray,n);
  vec3 lit=pastureTint(max(color,vec3(.0025)));
  float shade=dot(shelter.xy,lightMix.xy);
  vec3 col=surface(lit,n,(.92-.34*wet)*(1.-.86*shade));
  col=mix(col,surface(lit,vec3(0.,1.,0.),.23),.22*(1.-shoulder)*valid);
  col*=ao*(1.+.17*valid)*(1.-.68*shelter.z)*(1.-.32*shade);
  float gloss=pow(1.-clamp(-dot(n,ray),0.,1.),3.);
  col=mix(col,.74*col+(.014+.066*gloss)*mist(r),wet);
  col*=shipShadow(p,craft,flying);
  gl_FragColor=vec4(air(col,ray,d),1.);
  #include <colorspace_fragment>
}`

const collision=(xyz,ix)=>cliffCeiling(xyz,ix,-3,-34,160,192)

export function returnGrid(ground){
  const {nx,ny,start,step,scale,front}=chart
  const bytes=inflateMap(chart.vh)
  const packed=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
  if(packed.length!==nx*ny*2||nx*ny>65535)throw Error('Invalid upper return')
  const position=new Float32Array(3*nx*ny),uv=new Float32Array(2*nx*ny)
  const contact=new Float32Array(2*nx*ny)
  const ix=new Uint16Array(6*(nx-1)*(ny-1))
  for(let i=2*nx;i<packed.length;i++)packed[i]+=packed[i-2*nx]
  let k=0
  for(let j=0;j<ny;j++){
    let d=0,h=0
    for(let i=0;i<nx;i++){
      const m=j*nx+i
      d+=packed[2*m];h+=packed[2*m+1]
      const u=start+step*i,v=d*scale
      const e=6+(u+v)*Math.SQRT1_2,n=-22+(v-u)*Math.SQRT1_2
      position[3*m]=-e;position[3*m+1]=h*scale;position[3*m+2]=n
      uv[2*m]=i/(nx-1);uv[2*m+1]=j/front
      contact[2*m]=h*scale-ground.elevation(e,n)
      contact[2*m+1]=T.MathUtils.smoothstep(j,front-5,front+6)
      if(i===nx-1||j===ny-1)continue
      ix[k++]=m;ix[k++]=m+nx;ix[k++]=m+1
      ix[k++]=m+nx;ix[k++]=m+nx+1;ix[k++]=m+1
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(ix,1))
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('contact',new T.BufferAttribute(contact,2))
  g.computeVertexNormals()
  return g
}

export function rockReturn(scene,uniforms,ground){
  const g=returnGrid(ground)
  const shade=inflateMap(light.alcove)
  if(shade.length!==g.attributes.position.count*3)throw Error('Mismatched upper return lighting')
  g.setAttribute('cover',new T.BufferAttribute(shade,3,true))
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,
    fragmentShader:fragment,side:T.DoubleSide}))
  mesh.name='上潭 · 南岸玄武岩'
  mesh.userData.riverCaster=true
  scene.add(mesh)
  const {xyz,stones}=scatter(scene,uniforms)
  const wall=collision(g.attributes.position.array,g.index.array)
  const pile=collision(xyz,stones)
  return (e,n)=>Math.max(wall(e,n),pile(e,n))
}
