// Embedded stones and wind-swept grasses on the upper landing and at
// the foot of its return. Root positions were computed *after* the
// three surface patches meet. Re-bake with overlook_light.py on edits.
import * as T from 'three'
import {random} from '../outside-art.js'
import {inflateMap} from './decode.js'
import {shared} from './light.js'
import light from './overlook-shade.json'

export function scatterGeometry(roots,bake=false){
  const rng=random(332041)
  const verts=[],indices=[],param=[],root=[]
  const probes=new Float32Array(roots.length/7*6)
  const {sin,cos,PI}=Math
  let firstTuft=0
  for(let i=0;i<roots.length;i+=7){
    const x=roots[i]*.001,y=roots[i+1]*.001,z=roots[i+2]*.001
    const r=roots[i+3]*.001,nx=roots[i+4]*.0001,nz=roots[i+5]*.0001
    const type=roots[i+6],angle=2*PI*rng(),id=i/7
    const ny=Math.sqrt(Math.max(.00001,1-nx*nx-nz*nz))
    const probe=type===2?.015:.61*r
    probes.set([x+nx*probe,y+ny*probe,z+nz*probe,nx,ny,nz],6*id)
    const tint=rng()
    if(type===2){
      if(!firstTuft)firstTuft=indices.length
      if(bake)continue
      const levels=Math.floor(11+5*rng())
      // Along the lip the seed sits on the rock, but the foot of
      // each blade is offset from it. Follow the local tangent there.
      const brow=x< -2.35&&x> -4.75&&z< -12.3&&z> -17.61&&y>19.3||x< -45&&ny>.48
      const spread=brow?.089:.21
      const gust=.18+.36*rng()+.125*sin(x*4.5+.88*z)
      for(let k=0;k<levels;k++){
        const j=verts.length/3,a=angle+2.39996*k
        const length=r*(.44+.89*rng()),w=.0016+.018*length
        const d=spread*r*rng(),u=x+cos(a)*d,v=z+sin(a)*d
        const dx=length*(gust+.79*cos(a)),dz=length*(.31+.81*sin(a))
        const bx=w*cos(a+1.17),bz=w*sin(a+1.17)
        const h=length*(.86-.21*Math.cos(a-.14))
        const t=tint*.53+rng()*.47
        // Each blade has a rooted base and a leaning, curved tip.
        const foot=brow?y-.028-(nx*(u-x)+nz*(v-z))/ny:y-.021
        const tilt=brow?(nx*bx+nz*bz)/ny:0
        verts.push(u+bx,foot-tilt,v+bz,u-bx,foot+tilt,v-bz,
          u+.29*dx+.69*bx,y+h*.66,v+.32*dz+.69*bz,
          u+.29*dx-.69*bx,y+h*.66,v+.32*dz-.69*bz,u+dx,y+h,v+dz)
        param.push(2,0,t,2,0,t,2,.57,t,2,.57,t,2,1,t)
        root.push(id,id,id,id,id)
        indices.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)
      }
      continue
    }
    const sides=type===1?5:8,levels=type===1?1:3
    const sx=r*(.86+.37*rng()),sz=r*(.54+.38*rng())
    const h=r*((type===1?.24:.37)+.31*rng())
    const origin=verts.length/3
    // Local east and north in the tangent plane (rotation from up to n).
    const k=1/(1+ny),a=1-k*nx*nx,b=1-k*nz*nz,c=-k*nx*nz
    const dx=cos(angle),dz=sin(angle)
    function vertex(u,v,depth){
      const l=u*dx-v*dz,m=u*dz+v*dx
      depth-=r*(type===3?.149:.134+.056*type)
      verts.push(x+a*l+c*m+depth*nx,y-nx*l-nz*m+depth*ny,z+c*l+b*m+depth*nz)
      param.push(type,Math.min(1,Math.max(0,depth/h)),tint)
      root.push(id)
    }
    vertex(0,0,-.72*r)
    const twist=.11+.25*rng(),tilt=rng()-.5
    for(let j=0;j<levels;j++)for(let s=0;s<sides;s++){
      const f=(s+.27*rng())*2*PI/sides+twist*j
      const width=(j===2?.69:1)*(.72+.46*rng())
      const u=cos(f)*width,v=sin(f)*width
      const offset=type===1?.03*r:(j===0?-.56*r:j===1?.21*h:.74*h)
      vertex(sx*u,sz*v,offset+h*(.23*tilt*u+.26*(rng()-.5)))
      const left=origin+1+s+j*sides,right=origin+1+(s+1)%sides+j*sides
      if(!j)indices.push(origin,left,right)
      else indices.push(left-sides,left,right,left-sides,right,right-sides)
      if(j===levels-1)indices.push(origin+1+sides*levels,right,left)
    }
    vertex(.08*sx,-.126*sz,.916*h)
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('style',new T.Float32BufferAttribute(param,3))
  g.computeVertexNormals()
  return {geometry:g,probes,firstTuft,root}
}

const vertex=`
attribute vec3 style,cover;
uniform float seconds;
varying vec3 p,N,detail,vis;
void main(){
  p=position;
  if(abs(style.x-2.)<.5){
    float wind=.014*sin(seconds*2.83+p.x*.76-p.z*2.03)+.009*sin(seconds*4.15+p.x*.28+p.z*4.);
    p.xz+=vec2(1.,.47)*wind*style.y*style.y;
  }
  N=normal;detail=style;vis=cover;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment=shared+`
uniform sampler2D basalt,lichen,turf,joints;
uniform vec3 craft;
uniform float flying;
varying vec3 detail,vis;
void main(){
  vec3 v=p-cameraPosition;
  float d=length(v);
  v/=max(.0001,d);
  vec3 n=normalize(N);
  vec3 tint;
  float tip=detail.y,m=detail.z;
  float shadow=dot(vis.xy,lightMix.xy);
  float damp=p.x< -45.?1.-smoothstep(4.19,6.39,p.y):1.-smoothstep(12.2,17.31,p.y);
  vec3 dx=dFdx(p),dy=dFdy(p);
  if(abs(detail.x-2.)<.5){
    n=normalize(vec3(.12,.73,.09)+.32*n);
    float meadow=noise(p.xz*2.85)+.47*m;
    vec3 summer=mix(vec3(.282,.292,.112),vec3(.397,.471,.141),smoothstep(.19,.73,meadow-.41*m));
    tint=mix(summer,vec3(.527,.446,.26),.52*m+.15*smoothstep(18.,21.,p.y));
    tint*=.41+.61*tip+.22*(m-.5);
    tint+=vec3(.117,.11,.051)*tip*tip;
    shadow*=1.-.19*tip;
  }else{
    n=normalize(mix(n,normalize(cross(dx,dy)),.63));
    vec2 uv=p.xz+.68*p.y*vec2(.46,.99);
    vec3 rock=texture2D(basalt,.81*uv,-.36).rgb;
    vec3 chip=texture2D(joints,.46*uv,-.34).rgb;
    vec3 moss=texture2D(lichen,.69*uv,-.36).rgb;
    float pores=noise(uv*132.)-.5;
    float soil=texture2D(turf,.39*p.xz).b-.5;
    float wet=p.x< -45.?damp:1.-smoothstep(11.6,13.,p.y+.51*pores);
    float fleck=smoothstep(.41,.74,chip.b+.52*(rock.r-.33)+.24*pores);
    vec3 green=vec3(.287,.307,.156)*(1.+1.37*(moss.r-.32)+.46*soil);
    float tuft=smoothstep(.49,.87,.56*moss.g+.26*chip.b+.17*n.y+.18*soil+.29*m-.41*wet);
    tint=mix(vec3(.194,.192,.188),vec3(.371,.352,.312),m);
    tint*=.62+.69*rock.g+.52*(chip.b-.21)+.27*pores+.47*soil;
    tint=mix(tint+.174*fleck,green,tuft*(1.-min(1.,detail.x)*.8));
    if(detail.x>2.5){
      vec3 fuzz=texture2D(turf,.73*uv,-.48).rgb;
      n=normalize(mix(n,vec3(-.09,.895,.14),.42));
      float plush=clamp(.81+.36*tip+.25*(m-.5)+.86*(moss.g-.32)
                         +.71*(fuzz.g-.4)+.47*pores,.56,1.45);
      tint=vec3(.295,.314,.121)*plush;
    }
    if(detail.x<2.5)tint*=mix(.63,1.098,smoothstep(.0,.61,tip))*(1.-.34*wet);
    if(p.x< -45.&&detail.x<1.5)tint=mix(tint,vec3(.336,.32,.274),.48);
  }
  vec3 base=pastureTint(pow(clamp(tint,.034,.862),vec3(2.17)));
  vec3 lit=surface(base,n,.91-.79*shadow);
  lit*=(1.-.66*vis.z)*(1.-.29*shadow)*(1.-.12*damp);
  gl_FragColor=vec4(air(lit*shipShadow(p,craft,flying),v,d),1.);
  #include <colorspace_fragment>
}`

export function scatterMaterial(uniforms){
  return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
}

export function scatter(scene,uniforms){
  const read=s=>inflateMap(s)
  const roots=new Int16Array(read(light.seeds).buffer),shade=read(light.scatter)
  if(!roots.length||roots.length*3!==shade.length*7)throw Error('Rim lighting / seed count mismatch')
  const {geometry:g,root,firstTuft}=scatterGeometry(roots)
  const cover=new Uint8Array(3*root.length)
  for(let i=0;i<root.length;i++)cover.set(shade.subarray(3*root[i],3*root[i]+3),3*i)
  g.setAttribute('cover',new T.BufferAttribute(cover,3,true))
  const material=scatterMaterial(uniforms)
  const mesh=new T.Mesh(g,material)
  mesh.name='南岸 · 石屑与发草'
  mesh.userData.riverReceiver=true
  const centre=new T.Vector3(-5.3,18.6,-21)
  mesh.onBeforeRender=(_,__,eye)=>{
    const reach=eye.projectionMatrix.elements[5]*uniforms.screenHeight.value/900
    g.setDrawRange(0,eye.position.distanceTo(centre)>14+47*reach?firstTuft:Infinity)
  }
  scene.add(mesh)
  return {xyz:g.attributes.position.array,stones:g.index.array.subarray(0,firstTuft)}
}
