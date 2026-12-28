// Wind-blown tufts above the ditch, the cuttings and the upper armour.
// All individual plants are inferred. Stationing only constrains the
// visible bands of vegetation and the breaks at the abutments.
import * as T from 'three'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import {roadside,ditchEdge,turf} from './road-profile.js'
import {roadWidth} from './causeway.js'
import {vergeStems} from './rill.js'
import {paddockEN,trackOffset,stableTrack} from './saebol-track.js'
import {drains,hallFoot,paddockSurface} from './saebol-court.js'

const stem=`
  attribute vec4 root,aspect,form;
  uniform float seconds;
  varying vec3 p,N,leaf;
  void main(){
    float angle=aspect.z+form.x;
    vec2 outwards=vec2(cos(angle),sin(angle));
    vec2 side=vec2(-outwards.y,outwards.x);
    vec2 base=form.y*outwards;
    float apart=distance(cameraPosition,root.xyz);
    float fade=1.-smoothstep(21.,55.,apart);
    if(form.w<0.){
      vec2 offset=position.x*outwards+position.z*side*aspect.x;
      p=root.xyz+vec3(offset.x,position.y*aspect.y,offset.y)*root.w*fade;
      N=normalize(vec3(offset.x,position.y/aspect.y,offset.y));
      leaf=vec3(position.y,aspect.w,-1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      return;
    }
    float wave=sin(.813*root.x-.97*root.z+1.93*seconds)+.31*sin(2.48*root.z+2.9*seconds);
    vec2 drift=vec2(.17,.343)+wave*vec2(.068,.153);
    if(aspect.w<-.5)drift-=.75*aspect.xy;
    float h=position.y;
    vec2 sweep=side*position.x+outwards*position.z+(drift+outwards*form.z)*root.w*h*h;
    float rise=fade*root.w*h+dot(base,aspect.xy)-.022;
    p=root.xyz+vec3(base.x,rise,base.y);
    p.xz+=fade*sweep;
    N=normalize(vec3(outwards.x*.44-aspect.x,1.,outwards.y*.44-aspect.y));
    leaf=vec3(h,aspect.w,form.w);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const tuft=shared+`
  varying vec3 leaf;
  uniform vec3 craft;
  uniform float flying;
  void main(){
    vec3 ray=p-cameraPosition;
    float d=length(ray);ray/=d;
    float tip=min(1.,leaf.x);
    float straw=smoothstep(.64,1.16,.95*leaf.y+.55*leaf.z);
    vec3 c=mix(vec3(.107,.132,.031),vec3(.254,.208,.073),straw);
    c*=.58+.51*tip+.18*leaf.z+.21*leaf.y;
    if(leaf.z>1.2)c=vec3(.313,.284,.101);
    if(leaf.y<-.5)c=vec3(.092,.122,.031)*(.24+.96*tip+.36*(leaf.y+1.)+.17*leaf.z);
    vec3 albedo=pastureTint(c),n=normalize(N);
    if(leaf.z<0.){
      n=normalize(mix(n,normalize(cross(dFdx(p),dFdy(p))),.74));
      albedo=mix(vec3(.044,.038,.027),vec3(.247,.202,.151),leaf.y);
      albedo*=.73+.43*noise(p.xz*67.81);
    }
    vec3 color=surface(albedo,n,.92);
    color*=shipShadow(p,craft,flying)*(.78+.22*tip);
    gl_FragColor=vec4(air(color,ray,d),1.);
    #include <colorspace_fragment>
  }
`
function bladeModel(){
  const rand=random(64537),position=[],form=[],ix=[]
  for(let i=0;i<11;i++){
    const angle=i*2.4+.13*rand(),radius=.091*Math.sqrt(rand())
    const bow=i?.19+.79*rand():.059
    const reach=i?.56+.51*rand():1.25
    const color=.82*rand(),width=i?.0032+.0048*rand():.0021
    function point(x,h,z=0,tint=color){
      position.push(x,h*reach,z);form.push(angle,radius,bow,tint)
      return position.length/3-1
    }
    const a=point(-width,0)
    point(width,0);point(-.57*width,.59);point(.57*width,.59);point(0,1)
    ix.push(a,a+1,a+2,a+1,a+3,a+2,a+2,a+3,a+4)
    if(i===0){
      const b=point(0,.87,0,2)
      point(-.005,.94,0,2);point(.005,.95,0,2);point(.001,1.054,0,2)
      ix.push(b,b+1,b+2,b+1,b+2,b+3)
    }
  }
  return {position:new T.Float32BufferAttribute(position,3),form:new T.Float32BufferAttribute(form,4),ix}
}

// Dark chips and larger fragments wash into the drainage cut. Use a
// single shared shape with independently varied proportions and bearing.
function chipModel(){
  const src=new T.IcosahedronGeometry(1,0)
  const position=src.attributes.position.clone(),form=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    position.setY(i,position.getY(i)+.162*x-.105*z+.17*x*z)
    form.push(0,0,0,-1)
  }
  src.dispose()
  return {position,form:new T.Float32BufferAttribute(form,4)}
}

function patch(scene,material,model,name,verge=false){
  const root=[],aspect=[],box=new T.Box3(),point=new T.Vector3()
  return {
    add(x,y,z,height,dx,dz,angle,tone){
      root.push(x,y,z,height)
      aspect.push(dx,dz,angle,tone)
      box.expandByPoint(point.set(x,y,z))
    },
    finish(){
      if(!root.length)return
      const g=new T.InstancedBufferGeometry()
      g.setAttribute('position',model.position)
      g.setAttribute('form',model.form)
      g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(root),4))
      g.setAttribute('aspect',new T.InstancedBufferAttribute(new Float32Array(aspect),4))
      if(model.ix)g.setIndex(model.ix)
      g.instanceCount=root.length/4
      box.expandByScalar(1.09)
      g.boundingSphere=box.getBoundingSphere(new T.Sphere())
      const m=new T.Mesh(g,material)
      m.name=(verge?'山脚 · ':'54 号公路 · ')+name
      m.onBeforeRender=(_,scene,camera)=>{
        g.instanceCount=(verge&&camera.position.y<0)||box.distanceToPoint(camera.position)>55?0:g.attributes.root.count
      }
      scene.add(m)
    }
  }
}

// Repeat the same strips of foliage in both the main and water cameras.
// Cull by patch, so the hidden approaches cost no grass triangles.
export function roadGrass(scene,uniforms,ground){
  const rand=random(4082019),stone=random(2855610),blade=bladeModel(),grit=chipModel(),h=ground.elevation
  const sod=random(2855351)
  const material=new T.ShaderMaterial({uniforms,vertexShader:stem,fragmentShader:tuft,side:T.DoubleSide})
  const bankGrass=patch(scene,material,blade,'沟坎草簇',true)
  vergeStems(scene,bankGrass.add)
  bankGrass.finish()
  eastVerge(scene,material,blade,grit,h)
  paddockGrass(scene,material,blade,grit,h)
  for(const [from,to] of [[-1162,-950],[-471,-302],[-159,-5.73],[6.1,35]]){
    const bank=from> -200,west=from< -900
    const step=bank?.124:.191
    for(let start=from;start<to;start+=54){
      const leaves=patch(scene,material,blade,'路肩草丛')
      const gravel=patch(scene,material,grit,'排水沟砾石')
      function slope(e,n){
        const dx=(h(e-.079,n)-h(e+.079,n))/.158
        const dz=(h(e,n+.079)-h(e,n-.079))/.158
        return Math.hypot(dx,dz)<=1.28?[dx,dz]:null
      }
      for(let s=start;s<Math.min(to,start+54);s+=step)for(const side of [-1,1]){
        const width=bank?roadWidth(s):3.6
        const far=bank?5.69:west?9.87:7.85
        for(let d=width+.391;d<far;d+=step){
          const t=s+step*rand(),r=side*(d+step*rand())
          const [e,n]=roadside(t,r)
          const wind=.5+.215*Math.sin(e*1.21+n*.31)+.164*Math.sin(e*1.57-n*2.27)+.117*Math.sin(t*4.6+d*6.1)
          const cut=west&&side<0&&d>4.81&&d<8.82
          const lip=cut&&d>7.85
          if(cut||d<width+.873){
            const amount=cut?.37+.53*wind:.094
            if(stone()<amount){
              const size=.029+(lip?.213-.147*turf(t):cut?.077:.055)*stone()**2.43
              const y=h(e,n)-.08*size
              gravel.add(-e,y,n,size,.57+.78*stone(),.28+.53*stone(),6.28*stone(),stone()**1.43)
            }
          }
          let density=bank?1.69*wind-.242:.16+.82*wind
          if(cut)density*=lip?.4:.091
          if(!bank&&d>5.02)density*=lip?1.26:.28
          if(d<width+.561)density*=.36
          const mound=side>0&&Math.abs(t+6.48)<.973&&d>3.97&&d<5.04||
            side<0&&Math.abs(t+456)<.74&&d<4.67
          if(!mound&&rand()>density)continue
          const y=h(e,n)
          if(bank&&y<2.37)continue
          const gradient=slope(e,n)
          if(!gradient)continue
          const rise=(.063+.197*wind+.079*rand())*(lip?1.43:bank?1.12:d>5.28?.52:.74)
          const tone=.55*rand()+.38*(1-wind)+(lip?-.16:bank?0:.201)
          leaves.add(-e,y,n,mound?.243+.167*rand():rise,...gradient,6.28*rand(),tone)
        }
      }
      // A sward of longer grass overhangs the broken outer lip of the cut.
      if(west)for(let t=start;t<Math.min(to,start+54);t+=.14)for(let r=0;r<1.48;r+=.14){
        const s=t+.14*sod(),d=8.07+ditchEdge(s,1)+r+.14*sod()
        const clump=.58+.22*Math.sin(s*1.48+d*2.15)+.22*Math.cos(s*3.2-d*1.47)
        if(sod()>turf(s)*(.22+clump))continue
        const [e,n]=roadside(s,-d),gradient=slope(e,n)
        if(!gradient)continue
        leaves.add(-e,h(e,n),n,.13+.273*clump+.083*sod(),...gradient,6.28*sod(),.42*sod()-1.)
      }
      leaves.finish()
      gravel.finish()
    }
  }
}

// East of the bridge the shoulder is narrower and gradually becomes a
// low embankment. The pool and the armoured part are bare, as are the
// splayed junctions, both gravel aprons and the path climbing inland.
function eastVerge(scene,material,blade,grit,h){
  const rand=random(2855610445)
  for(let start=143;start<1136;start+=51){
    const tops=patch(scene,material,blade,'海湾坡草')
    const base=patch(scene,material,grit,'堤岸砾石')
    for(let t=start;t<Math.min(start+51,1136);t+=.193)for(const side of [-1,1]){
      if(side>0&&t>340&&t<822||side<0&&t>412&&t<649)continue
      if(side>0&&t>1026&&t<1086||side<0&&t>883&&t<901)continue
      const margin=side>0?6.77:8.2
      for(let d=3.981;d<margin;d+=.19){
        const s=t+.19*rand(),r=d+.19*rand()
        if(side<0&&Math.abs(s-1035.11+.596*(r-3.6))<2.46)continue
        const [e,n]=roadside(s,side*r)
        const y=h(e,n)
        if(y<1.8)continue
        const upslope=.5+.194*Math.sin(.617*s+1.16*r)+.168*Math.sin(1.46*s-2.74*r)+.12*Math.sin(4.231*s+.17*r)
        const rim=4.535+.263*Math.sin(.541*s)+.148*Math.cos(1.61*s)
        if(r<rim+.32&&rand()<.41+.27*upslope){
          const size=.024+.093*rand()**2.9
          base.add(-e,y-.09*size,n,size,.71+.61*rand(),.27+.48*rand(),6.28*rand(),.82*rand()**1.46)
        }
        if(r<rim||rand()>(.25+.83*upslope)*(r>6.1?.492:1.))continue
        const dx=(h(e-.087,n)-h(e+.087,n))/.174
        const dz=(h(e,n+.087)-h(e,n-.087))/.174
        if(dx*dx+dz*dz>1.08)continue
        const size=(.043+.163*upslope+.089*rand())*Math.min(1.,.41+(r-rim)*.49)
        tops.add(-e,y,n,size,dx,dz,6.28*rand(),.62*rand()+.35*(1-upslope))
      }
    }
    tops.finish()
    base.finish()
  }
}

function paddockGrass(scene,mat,blade,grit,h){
  const rand=random(223927315),wash=random(10971642),bins=new Map()
  function scatter(e,n,size,leaf,tone){
    const cell=Math.floor(e/43)+97*Math.floor(n/43)
    if(!bins.has(cell))bins.set(cell,[patch(scene,mat,grit,'马场碎石',true),patch(scene,mat,blade,'沟沿草丛',true)])
    const b=bins.get(cell)[+leaf],y=h(e,n)
    if(leaf){
      const dx=(h(e-.087,n)-h(e+.087,n))/.174
      const dz=(h(e,n+.087)-h(e,n-.087))/.174
      b.add(-e,y,n,size,dx,dz,6.28*rand(),tone)
    }else{
      // Even a discarded fragment consumes its original three draws.
      const w=.56+.66*rand(),d=.36+.44*rand(),a=6.28*rand()
      if(size>0)b.add(-e,y-.08*size,n,size,w,d,a,tone)
    }
  }
  function sample(path,pitch,emit){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,b]=path[i],l=Math.hypot(a-x,b-z)
      const c=(a-x)/l,s=(b-z)/l
      for(let t=pitch*rand();t<l;t+=pitch)emit(x+c*t,z+s*t,c,s,t)
    }
  }
  sample(stableTrack.coords,.102,(x,z,c,s,t)=>{
    const lift=.173*Math.sin(x+.61*z)+.134*Math.cos(t*.471)
    for(const side of [-1,1]){
      const d=(1.91+.35*rand())*side
      scatter(x-s*d,z+c*d,.014+.049*rand()**2,false,.51*rand())
      for(let i=0;i<3;i++){
        const r=side*(2.19+.57*rand()+lift)
        if(side<0&&(Math.abs((x-1530)*.359-(z+590)*.933+75)<4||rand()<.54))continue
        scatter(x-s*r,z+c*r,.061+.112*rand(),true,.74*rand()+.16)
      }
    }
  })
  for(const line of drains)sample(line,.241,(u,v,c,s,t)=>{
    const off=1.13+.19*Math.sin(t*1.34)
    if(Math.abs(trackOffset(u,v))<3.94||paddockSurface(u,v)[0]<1.84)return
    const randKey=.44+.19*Math.cos(u*.738-v*1.25)+.22*Math.sin(u*1.25+v*.61)
    for(let i=0;i<5;i++){
      const d=(rand()-.5)*3.7
      const [e,n]=paddockEN(u-d*s,v+d*c)
      if(Math.abs(d)<off-.235){
        if(rand()<.38+randKey*.48){
          let size=.031+.142*rand()**2
          if(line===hallFoot&&u>54&&u<133){
            const patch=.48+.32*Math.cos(u*.64+1.12*d)+.16*Math.sin(u*1.65-.9*d)
            size*=wash()<patch ? .45+.82*wash()**1.65 : 0
          }
          scatter(e,n,size,false,.46*rand())
        }
      }else if(rand()<.61+randKey)scatter(e,n,.118+.22*randKey+.051*rand(),true,.43*rand()+.14)
    }
  })
  for(const b of bins.values())for(const v of b)v.finish()
}

